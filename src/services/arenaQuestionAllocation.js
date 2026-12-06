'use strict';
const {shuffle}=require('../utils/random');
const key=q=>JSON.stringify([q.category,q.difficulty,q.timeSeconds]);
// Recibe una versión validada del banco, con IDs únicos y metadatos normalizados.
function allocateQuestions(bank, players, sequence, history=new Map()) {
  if(!Array.isArray(bank)||!Array.isArray(players)||players.length<2||players.length>8||new Set(players).size!==players.length||!Array.isArray(sequence)||!sequence.length)throw new Error('Asignación inválida');
  if(new Set(bank.map(q=>q.id)).size!==bank.length||bank.some(q=>q.id==null||!q.category||!q.difficulty||!Number.isInteger(q.timeSeconds)||q.timeSeconds<=0))throw new Error('Banco inválido');
  const required=new Map();for(const slot of sequence)required.set(key(slot),(required.get(key(slot))||0)+players.length);
  const pools=new Map();for(const q of bank){const k=key(q);if(!pools.has(k))pools.set(k,[]);pools.get(k).push(q);}
  const shortages=[];for(const [k,count] of required){const available=pools.get(k)?.length||0;if(available<count)shortages.push({metadata:JSON.parse(k),available,required:count});}
  if(shortages.length){const e=new Error('Banco insuficiente para preguntas equivalentes');e.shortages=shortages;throw e;}
  const assignments=new Map(players.map(id=>[id,[]]));
  for(const slot of sequence){const pool=pools.get(key(slot));for(const id of shuffle(players)){
    const seen=history.get(id)||new Map();const ordered=shuffle(pool).sort((a,b)=>(seen.get(a.id)??-Infinity)-(seen.get(b.id)??-Infinity));
    const chosen=ordered[0];pool.splice(pool.indexOf(chosen),1);assignments.get(id).push(chosen);
  }}
  return assignments;
}
function publicQuestion(q){return {id:q.id,prompt:q.prompt,options:[...q.options],category:q.category,difficulty:q.difficulty,timeSeconds:q.timeSeconds,media:q.media??null};}
module.exports={allocateQuestions,publicQuestion};
