'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/services/arenaCompetition');
const {scoreMatch}=require('../src/services/ironArenaRules');
const ids=['a','b','c','d'];
const cfg=(extra={})=>R.config({name:'Prueba',format:'league_1v1',capacity:4,...extra});
function doc(c=cfg(),players=ids){return {config:c,players:players.map(id=>({id})),...R.initialize(c,players),ties:[],status:'running'};}
const finish=(d,m,order,absent=[])=>{m.status='playing';R.complete(d,m,scoreMatch(m.participants,order,absent));};
test('configuración oficial exacta y no personalizable',()=>{assert.equal(cfg({official:true}).official,true);assert.equal(cfg({official:true,lives:6}).official,false);assert.equal(cfg({official:true,theme:'custom'}).official,false);assert.equal(cfg({mode:'timed',powerUps:true}).game.powerUps,false);});
test('cupo y formatos originales, grupos iguales',()=>{assert.throws(()=>cfg({capacity:3}));assert.throws(()=>cfg({format:'group_knockout',capacity:12,groupCount:3}));const c=cfg({format:'group_knockout',capacity:12,groupCount:4,qualifiersPerGroup:2});const d=doc(c,Array.from({length:12},(_,i)=>String(i)));assert.deepEqual(d.groups.map(g=>g.length),[3,3,3,3]);});
test('banco valida duplicados, índice y equivalencia',()=>{const q=i=>({enunciado:'Pregunta '+i,opciones:['A','B'],respuesta_correcta:1,categoria:'POO',dificultad:'media',tiempo_segundos:10});const bank=R.normalizeBank(Array.from({length:8},(_,i)=>q(i)));assert.equal(R.sequenceFor(bank,2,4).length,2);assert.throws(()=>R.sequenceFor(bank,3,4),/insuficiente/);assert.throws(()=>R.normalizeBank([q(1),q(1)]),/duplicada/);assert.throws(()=>R.normalizeBank([{...q(1),respuesta_correcta:2}]));});
test('inscripciones completas y series permitidas',()=>{assert.throws(()=>R.initialize(cfg(),ids.slice(1)));assert.throws(()=>R.initialize(cfg({series:2}),ids));});
test('liga puntúa y finaliza sin recalcular resultados',()=>{const d=doc();for(const m of d.matches)finish(d,m,ids.map(id=>[id]));R.progress(d);assert.equal(d.status,'finished');assert.equal(d.champion,'a');assert.deepEqual(d.finalRanks.map(r=>r.points),[9,6,3,0]);assert.equal(d.finalRanks[0].scheduled,3);assert.equal(d.finalRanks[0].played,3);});
test('incomparecencias de todos finalizan sin campeón',()=>{const d=doc();for(const m of d.matches){m.status='calling';R.complete(d,m,R.administrative(ids,[]));}R.progress(d);assert.equal(d.status,'finished_no_champion');assert.equal(d.champion,null);assert.ok(d.finalRanks.every(r=>r.points===0&&r.absences===3&&r.played===0));});
test('desempate relevante se genera una sola vez y no cambia puntos',()=>{const d=doc();for(const m of d.matches)finish(d,m,[ids]);R.progress(d);const tie=d.matches.at(-1);assert.equal(tie.stage,'tiebreak');R.progress(d);assert.equal(d.ties.length,1);finish(d,tie,ids.map(id=>[id]));R.progress(d);assert.equal(d.champion,'a');assert.ok(d.finalRanks.every(r=>r.points===4.5));});
test('serie al mejor de tres termina tras dos victorias',()=>{const d=doc(cfg({format:'cup',series:3}));R.progress(d);const m=d.matches.find(x=>x.participants.length===2);const [a,b]=m.participants;finish(d,m,[[a],[b]]);assert.equal(m.status,'pending');finish(d,m,[[a],[b]]);assert.equal(m.status,'done');assert.equal(m.winner,a);assert.equal(m.games.length,2);});
test('empate de serie activa muerte súbita sin contar juego extra',()=>{const d=doc(cfg({format:'cup',series:1}));R.progress(d);const m=d.matches.find(x=>x.participants.length===2);const [a,b]=m.participants;finish(d,m,[[a,b]]);assert.equal(m.sudden,true);finish(d,m,[[a],[b]]);assert.equal(m.status,'done');assert.equal(m.winner,a);assert.equal(m.games.filter(g=>!g.sudden).length,1);});
test('final con ambos ausentes no da campeón',()=>{const d=doc(cfg({format:'cup'}));R.progress(d);for(const m of d.matches.filter(x=>x.stage==='semifinal'))finish(d,m,[[m.participants[0]],[m.participants[1]]]);R.progress(d);const final=d.matches.find(m=>m.stage==='final');final.status='calling';R.complete(d,final,R.administrative(final.participants,[]));R.progress(d);assert.equal(d.status,'finished_no_champion');});
test('resultado duplicado es rechazado',()=>{const d=doc(),m=d.matches[0];finish(d,m,ids.map(id=>[id]));assert.throws(()=>R.complete(d,m,m.result),/no activa/);});

test('amistosos de 2, 3 y 4 jugadores: una sola partida sin ELO ni torneo',()=>{
 for(const capacity of [2,3,4]){
  const config=R.config({name:'Amistoso',capacity,theme:'none',official:true,series:5},{friendly:true});
  assert.equal(config.kind,'friendly');assert.equal(config.official,false);assert.equal(config.series,1);
  const ids=Array.from({length:capacity},(_,i)=>'p'+i);const schedule=R.initialize(config,ids);
  assert.equal(schedule.matches.length,1);assert.equal(schedule.matches[0].stage,'friendly');assert.deepEqual(schedule.groups,[]);
  const d={config,...schedule,status:'running',players:ids.map(id=>({id})),ties:[]};const m=d.matches[0];m.status='playing';
  const result=ids.map((id,i)=>({id,position:i+1,points:capacity-i-1,points2:2*(capacity-i-1),goals:i}));R.complete(d,m,result);R.progress(d);
  assert.equal(d.status,'finished');assert.equal(d.champion,ids[0]);assert.equal(d.matches.length,1);assert.equal(d.finalRanks.length,capacity);
 }
});
test('amistoso empatado no inventa campeón ni crea desempate de torneo',()=>{
 const config=R.config({name:'Amistoso',capacity:2,mode:'timed'},{friendly:true});const ids=['a','b'];const d={config,...R.initialize(config,ids),players:ids.map(id=>({id})),status:'running',ties:[]};const m=d.matches[0];m.status='playing';R.complete(d,m,ids.map(id=>({id,position:1,points:.5,points2:1,goals:2})));R.progress(d);assert.equal(d.status,'finished_no_champion');assert.equal(d.champion,null);assert.equal(d.matches.length,1);assert.equal(d.ties.length,0);
});
test('amistoso valida cupos y conserva reglas de torneos',()=>{
 assert.throws(()=>R.config({name:'Amistoso',capacity:5},{friendly:true}));assert.throws(()=>R.config({name:'Amistoso',capacity:1},{friendly:true}));assert.throws(()=>R.config({name:'Torneo',capacity:2,format:'friendly'}));
 assert.equal(R.initialize(R.config({name:'Amistoso',capacity:3},{friendly:true}),['a','b']).matches[0].participants.length,2);
 const c=R.config({name:'Amistoso',capacity:2,mode:'timed',powerUps:true},{friendly:true});assert.equal(c.game.powerUps,false);
});

test('amistoso con cupo cuatro inicia con dos o tres, pero no uno ni cinco',()=>{
 const c=R.config({name:'Amistoso',capacity:4},{friendly:true});
 for(const n of [2,3,4])assert.deepEqual(R.initialize(c,ids.slice(0,n)).matches[0].participants,ids.slice(0,n));
 assert.throws(()=>R.initialize(c,['a']));assert.throws(()=>R.initialize(c,[...ids,'e']));assert.throws(()=>R.initialize(c,['a','a']));
 assert.throws(()=>R.initialize(cfg(),ids.slice(0,2)));
});
test('revancha mantiene código, conserva resultado anterior y crea una partida distinta',()=>{
 const config=R.config({name:'Amistoso',capacity:4},{friendly:true});const d=doc(config,['a','b']);const m=d.matches[0];
 assert.throws(()=>R.reopenFriendly(d));finish(d,m,[['a'],['b']]);R.progress(d);const id=m.id;
 R.reopenFriendly(d);assert.equal(d.status,'open');assert.equal(d.friendlyHistory[0].matches[0].id,id);assert.equal(d.friendlyHistory[0].champion,'a');assert.equal(d.champion,null);assert.equal(d.players.length,2);assert.throws(()=>R.reopenFriendly(d));
 const next=R.initialize(config,['a','b']);assert.notEqual(next.matches[0].id,id);assert.equal(next.matches[0].result,null);
});
