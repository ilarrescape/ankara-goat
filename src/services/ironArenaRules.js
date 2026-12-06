'use strict';
// Reglas puras: no aceptan resultados directamente desde el cliente.
const { randomInt } = require('node:crypto');
const { buildSchedule, roundRobin } = require('./tournamentService');
const { validateTournamentSettings } = require('./tournamentRules');
function check(ok, message) { if (!ok) throw new Error(message); }
function integer(n, min, max) { return Number.isInteger(n) && n >= min && n <= max; }
function goalSize(errors, {base=100, penalty=30, max=210}={}) {
  check(integer(errors,0,10000) && Number.isFinite(base) && base>0 && Number.isFinite(penalty) && penalty>=0 && Number.isFinite(max) && max>=base,'Configuración de arco inválida');
  return Math.min(max,base+errors*penalty);
}
function scoreMatch(invited, groups, absent=[]) {
  check(Array.isArray(invited)&&integer(invited.length,2,4)&&new Set(invited).size===invited.length,'Convocatoria inválida');
  check(Array.isArray(groups)&&Array.isArray(absent)&&groups.every(g=>Array.isArray(g)&&g.length>0),'Resultado inválido');
  const all=[...groups.flat(),...absent];
  check(all.length===invited.length&&new Set(all).size===all.length&&all.every(id=>invited.includes(id)),'Participantes del resultado inválidos');
  let position=1; const result=[];
  for(const group of groups){
    const points2=2*(invited.length-position)-(group.length-1);
    for(const id of group)result.push({id,position,points2,points:points2/2,absent:false});
    position+=group.length;
  }
  for(const id of absent)result.push({id,position,points2:0,points:0,absent:true});
  return result;
}
function timedGroups(players, trivia) {
  check(Array.isArray(players)&&players.every(p=>p.id!=null&&['completed','abandoned','absent'].includes(p.status))&&new Set(players.map(p=>p.id)).size===players.length,'Participantes inválidos');
  const completed=players.filter(p=>p.status==='completed');
  const abandoned=players.filter(p=>p.status==='abandoned');
  check(completed.every(p=>integer(p.goals,0,Number.MAX_SAFE_INTEGER)&&(!trivia||integer(p.correct,0,Number.MAX_SAFE_INTEGER)))&&abandoned.every(p=>Number.isFinite(p.abandonedAt)),'Estadísticas inválidas');
  const cmp=(a,b)=>a.goals-b.goals||(trivia?b.correct-a.correct:0);
  const cmpAbandoned=(a,b)=>b.abandonedAt-a.abandonedAt;
  const groups=[];
  for(const [items,compare] of [[completed,cmp],[abandoned,cmpAbandoned]]){
    let previous=null;
    for(const p of [...items].sort(compare)){
      if(previous&&compare(previous,p)===0)groups.at(-1).push(p.id);else groups.push([p.id]);
      previous=p;
    }
  }
  return {groups,absent:players.filter(p=>p.status==='absent').map(p=>p.id)};
}
function survivalGroups(activeIds, eliminationBatches) {
  // Batches represent simultaneous eliminations (sporting or abandonment).
  return [...(activeIds.length?[activeIds]:[]),...eliminationBatches.slice().reverse()];
}
function compareStandings(a,b,trivia){
  return b.points2-a.points2||(a.absences+a.abandons)-(b.absences+b.abandons)||(trivia?b.correct-a.correct:0)||a.goals-b.goals;
}
function tieDraw(ids){
  check(Array.isArray(ids)&&ids.length>=2&&new Set(ids).size===ids.length,'Desempate inválido');
  const finalists=[...ids], eliminated=[];
  while(finalists.length>4)eliminated.push(finalists.splice(randomInt(finalists.length),1)[0]);
  return {eliminatedWorstFirst:eliminated,finalists};
}
function eloDeltas(players,k=32){
  check(Array.isArray(players)&&integer(players.length,2,4)&&new Set(players.map(p=>p.id)).size===players.length&&players.every(p=>Number.isFinite(p.rating)&&integer(p.position,1,players.length))&&Number.isFinite(k)&&k>0,'ELO inválido');
  return players.map(p=>({id:p.id,delta:players.filter(q=>q.id!==p.id).reduce((sum,q)=>sum+(p.position<q.position?1:p.position===q.position?0.5:0)-1/(1+10**((q.rating-p.rating)/400)),0)*k/(players.length-1)}));
}
function arenaSchedule(format,ids,settings={}){
  // No introduce nuevos formatos ni cambia los límites originales.
  check(new Set(ids).size===ids.length,'Participantes duplicados');
  const original=validateTournamentSettings(format,ids.length,settings);
  if(format==='shared_board_league'&&ids.length>4){
    const matches=[];const rounds=roundRobin(ids);const maxRound=Math.max(...rounds.map(m=>m.roundNo));
    for(let cycle=0;cycle<original.matchCount;cycle++) for(const m of rounds) matches.push({...m,roundNo:m.roundNo+cycle*maxRound,stage:'shared_league',slot:matches.length+1});
    return {settings:{...original,arenaExecution:'1v1'},matches};
  }
  if(format==='group_knockout'){
    const size=ids.length/original.groupCount;
    // Configuración de grupos pequeños: todos contra todos simultáneamente.
    const small=size<=4;
    return buildSchedule(format,ids,{...settings,groupMode:small?'shared':'1v1',...(small?{groupMatchCount:settings.groupMatchCount||3}:{})});
  }
  if(format==='league_1v1'&&ids.length===4){
    const count=settings.matchCount??3;
    check(integer(count,3,10),'Cantidad de jornadas inválida');
    return {settings:{...original,matchCount:count,arenaExecution:'shared'},matches:Array.from({length:count},(_,i)=>({roundNo:i+1,stage:'league',slot:1,status:'scheduled',participants:[...ids]}))};
  }
  return buildSchedule(format,ids,settings);
}
module.exports={goalSize,scoreMatch,timedGroups,survivalGroups,compareStandings,tieDraw,eloDeltas,arenaSchedule};
