const { Op, Sequelize } = require('sequelize');
const { Question, GameQuestion, Game, Tournament, Match } = require('../models');
const { shuffle } = require('../utils/random');
const { chooseTier, normalizeMode } = require('./questionTiers');
const { allowedQuestionTiers } = require('./tournamentRules');
const { getRedis } = require('../config/redis');

const CANDIDATE_POOL_SIZE = 160;

function publicQuestion(question) {
  const q = question.toJSON ? question.toJSON() : question;
  // Las imágenes de respuesta deben viajar con su opción después del sorteo.
  const order=q.type==='multiple_choice'?shuffle((q.options||[]).map((_,i)=>i)):null;
  const media=q.questionMedia?{...q.questionMedia}:null;
  if(order&&media)media.optionImageUrls=order.map(i=>q.questionMedia?.optionImageUrls?.[i]||null);
  return {
    id: q.id, type: q.type, prompt: q.prompt,
    options: order?order.map(i=>q.options[i]):q.options,
    category: q.category, competition: q.competition, knowledgeArea: q.knowledgeArea,
    questionMedia: media,
    tier: q.tier, difficulty: q.difficulty, ...(q.answerSeconds?{timeSeconds:q.answerSeconds}:{})
  };
}

async function tierUsage(gameId) {
  const rows = await GameQuestion.findAll({
    where: { gameId }, attributes: ['tierSnapshot'], raw: true
  });
  const counts = { 1: 0, 2: 0, 3: 0 };
  rows.forEach(row => { const tier = Number(row.tierSnapshot || 2); counts[tier] = (counts[tier] || 0) + 1; });
  return { counts, total: rows.length };
}

async function usedQuestionIds(gameId) {
  const redis = getRedis();
  const key = `ankara:game:${gameId}:questions`;
  if (redis) {
    const cached = await redis.smembers(key).catch(() => []);
    if (cached.length) return cached.map(Number);
  }
  const rows = await GameQuestion.findAll({ where: { gameId }, attributes: ['questionId'], raw: true });
  const ids = rows.map(r => Number(r.questionId));
  if (redis && ids.length) await redis.sadd(key, ...ids.map(String)).then(() => redis.expire(key, 24 * 3600)).catch(() => {});
  return ids;
}

async function candidateQuestions(where, limit = CANDIDATE_POOL_SIZE) {
  return Question.findAll({
    where,
    order: [
      [Sequelize.literal('last_used_at IS NULL'), 'DESC'],
      ['lastUsedAt', 'ASC'],
      ['timesShown', 'ASC'],
      ['id', 'ASC']
    ],
    limit
  });
}

async function registerQuestionUse(gameId, question, assignedUserId=null) {
  const redis = getRedis();
  await GameQuestion.create({
    gameId, questionId: question.id, tierSnapshot: question.tier,
    difficultySnapshot: question.difficulty,
    knowledgeAreaSnapshot: question.knowledgeArea || question.competition || question.category || 'General',
    questionSnapshot:{id:question.id,version:question.version,type:question.type,options:question.options,
      correctAnswer:question.correctAnswer,prompt:question.prompt,category:question.category,
      questionMedia:question.questionMedia||null, difficulty:question.difficulty, tier:question.tier, answerSeconds:question.answerSeconds, assignedUserId, customTournamentId:question.customTournamentId||null}
  });
  await Question.update({ lastUsedAt: new Date(), timesShown: Sequelize.literal('times_shown + 1') }, { where: { id: question.id } });
  if (redis) {
    const key = `ankara:game:${gameId}:questions`;
    await redis.multi().sadd(key, String(question.id)).expire(key, 24 * 3600).exec().catch(() => {});
  }
}

async function competitiveTierContext(game) {
  if (!game.tournamentId || !game.matchId) return null;
  const settings = game.state?.settings || {};
  if (settings.tournamentFormat && settings.tournamentStage) {
    return { format: settings.tournamentFormat, participantCount: Number(settings.tournamentParticipantCount || 0), stage: settings.tournamentStage };
  }
  const [tournament, match] = await Promise.all([
    Tournament.findByPk(game.tournamentId, { attributes: ['id','format'] }),
    Match.findByPk(game.matchId, { attributes: ['id','stage'] })
  ]);
  if (!tournament || !match) return null;
  return { format: tournament.format, participantCount: Number(settings.tournamentParticipantCount || 0), stage: match.stage };
}

async function drawQuestion(gameId, { preferredQuestionId = null } = {}) {
  const game = await Game.findByPk(gameId, { attributes: ['id','state','tournamentId','matchId'] });
  if (!game) throw new Error('Partida inexistente.');
  const usedIds = await usedQuestionIds(gameId);
  const usedSet = new Set(usedIds);
  const usage = await tierUsage(gameId);
  const mode = normalizeMode(game.state?.settings?.questionMode);
  const desiredTier = chooseTier(mode, usage.counts, usage.total);
  const comp = await competitiveTierContext(game);
  const restrictedTiers = comp && comp.participantCount ? allowedQuestionTiers(comp) : [1,2,3];
  const preferredTiers = restrictedTiers.includes(desiredTier) ? [desiredTier] : restrictedTiers;

  // Aislamiento: una pregunta privada nunca puede aparecer en partidas globales
  // ni en otra Federación. El torneo fija su temática antes del sorteo.
  const tournament=game.tournamentId?await Tournament.findByPk(game.tournamentId,{attributes:['federationId','federationCategory','settings']}):null;
  const federationIds=tournament?.federationId?[tournament.federationId,Number(tournament.settings?.opponentFederationId||0)].filter(Boolean):[];
  const friendly=game.state?.settings?.federationFriendly;
  const poolScope=federationIds.length
    ?{federationId:federationIds.length===1?federationIds[0]:{[Op.in]:federationIds},...(tournament.federationCategory?{category:tournament.federationCategory}:{})}
    :friendly?.federationId?{federationId:Number(friendly.federationId),category:String(friendly.category)}
    :{federationId:null};
  if(tournament?.settings?.knowledgeMode==='custom'){
    const state=game.state||{},player=state.players?.[state.turnIndex],uid=player?.userId;
    if(uid==null)throw new Error('Turno sin participante');
    const all=await GameQuestion.findAll({where:{gameId},order:[['id','ASC']],raw:true});
    const perPlayer=new Map();for(const row of all){const owner=row.questionSnapshot?.assignedUserId;if(owner==null)continue;if(!perPlayer.has(owner))perPlayer.set(owner,[]);perPlayer.get(owner).push(row.questionSnapshot);}
    const ordinal=perPlayer.get(uid)?.length||0;let equivalent=null;for(const items of perPlayer.values())if(items[ordinal]){equivalent=items[ordinal];break;}
    const where={customTournamentId:game.tournamentId,active:true,reviewStatus:'published'};
    if(usedIds.length)where.id={[Op.notIn]:usedIds};
    if(equivalent)Object.assign(where,{category:equivalent.category,difficulty:equivalent.difficulty,answerSeconds:equivalent.answerSeconds});
    let candidates=await Question.findAll({where,order:[['id','ASC']]});
    if(!equivalent){const count=(state.players||[]).length;const pools=new Map();for(const q of candidates){const k=JSON.stringify([q.category,q.difficulty,q.answerSeconds]);if(!pools.has(k))pools.set(k,[]);pools.get(k).push(q);}candidates=[...pools.values()].filter(p=>p.length>=count).flat();}
    if(!candidates.length)throw new Error('Banco privado insuficiente: no quedan preguntas distintas equivalentes. No se sustituirán preguntas por otras categorías.');
    const question=shuffle(candidates)[0];await registerQuestionUse(gameId,question,uid);return {model:question,public:publicQuestion(question),mode:'custom',desiredTier:question.tier,allowedTiers:[question.tier]};
  }
  poolScope.customTournamentId=null;
  const baseWhere = { active: true, reviewStatus: 'published',...poolScope };
  if (usedIds.length) baseWhere.id = { [Op.notIn]: usedIds };
  let question = null;

  if (preferredQuestionId && !usedSet.has(Number(preferredQuestionId))) {
    question = await Question.findOne({ where: { id: Number(preferredQuestionId), active: true, reviewStatus: 'published', tier: { [Op.in]: restrictedTiers },...poolScope } });
  }

  for (const tiers of [preferredTiers, restrictedTiers]) {
    if (question) break;
    const candidates = await candidateQuestions({ ...baseWhere, tier: { [Op.in]: tiers } });
    if (candidates.length) question = candidates[Math.floor(Math.random() * candidates.length)];
  }

  // En fases con restricción competitiva no degradamos el tier: si el pool sin repetir se agotó,
  // repetimos una pregunta válida de esa dificultad antes que introducir una pregunta más fácil.
  if (!question && comp && restrictedTiers.length < 3) {
    const candidates = await candidateQuestions({ active: true, reviewStatus: 'published', tier: { [Op.in]: restrictedTiers },...poolScope });
    if (candidates.length) question = candidates[Math.floor(Math.random() * candidates.length)];
  }

  if (!question) {
    const candidates = await candidateQuestions(baseWhere);
    if (candidates.length) question = candidates[Math.floor(Math.random() * candidates.length)];
  }
  if (!question) throw new Error('No quedan preguntas publicadas disponibles para esta partida.');

  // La constraint game_id + question_id sigue evitando una repetición accidental dentro de partida.
  // La excepción competitiva anterior sólo se alcanza si el pool permitido se agotó; en ese caso se
  // intenta reutilizar la pregunta menos reciente en otra partida, nunca la misma dentro de ésta.
  if (usedSet.has(Number(question.id))) throw new Error('El pool de preguntas permitido para esta fase se agotó dentro de la partida.');

  await registerQuestionUse(gameId, question);
  return { model: question, public: publicQuestion(question), desiredTier, allowedTiers: restrictedTiers, mode, reusedPreferredSlot: Number(question.id) === Number(preferredQuestionId) };
}

function normalize(value) {
  if (typeof value === 'string') return value.trim().toLocaleLowerCase('es');
  if (Array.isArray(value)) return value.map(normalize).sort();
  if (value && typeof value === 'object') return Object.keys(value).sort().reduce((acc, k) => { acc[k] = normalize(value[k]); return acc; }, {});
  return value;
}

function isCorrect(question, submittedAnswer) {
  return JSON.stringify(normalize(submittedAnswer)) === JSON.stringify(normalize(question.correctAnswer));
}

module.exports = { drawQuestion, publicQuestion, isCorrect, tierUsage, usedQuestionIds };
