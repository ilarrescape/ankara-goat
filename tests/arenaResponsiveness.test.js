'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createArena}=require('../src/engines/ironArenaEngine');
const {sendMotion}=require('../src/services/arenaMotionTransport');
const {createLocalPredictor,movePosition,safeVisualMove}=require('../public/ironarena/arena-movement');
const {createTimeline}=require('../public/ironarena/motion-timeline');
const pair=[{id:'a'},{id:'b'}];
function scene(){const a=createArena({participants:pair,randomInteger:()=>0});return {a,...a.snapshot()};}
function sample(s,extra={}){return {player:s.players[0],latest:s.a.motionFrame().p[0],input:{kind:'direction',x:1,y:0},dt:1/60,walls:s.walls,ball:null,ageMs:0,rttMs:100,active:true,...extra};}
test('impactos reales contra pared tienen normal y energía y viajan junto al estado por canal fiable',()=>{
 const {a}=scene();let found=false;
 for(let i=0;i<360;i++){a.step();const events=a.drainEvents();const hit=events.find(e=>e.type==='impact'&&e.kind==='wall');if(!hit)continue;
  assert.ok(hit.shakeSpeed>0&&hit.speed>0);assert.ok(Math.abs(Math.hypot(hit.nx,hit.ny)-1)<.002);
  const calls=[],channel={emit:(...args)=>calls.push(['reliable',...args]),volatile:{emit:(...args)=>calls.push(['volatile',...args])}};
  const f=a.motionFrame();sendMotion(channel,[f],events);assert.equal(calls.length,1);assert.equal(calls[0][0],'reliable');assert.equal(calls[0][1],'frames');assert.equal(calls[0][2][0].t,hit.tick);assert.ok(calls[0][3].includes(hit));found=true;break;
 }assert.ok(found);
});
test('tráfico normal sigue siendo volátil y los finales no se descartan',()=>{
 const calls=[],ch={emit:(...x)=>calls.push(['reliable',...x]),volatile:{emit:(...x)=>calls.push(['volatile',...x])}};
 sendMotion(ch,[{t:1,z:0}],[]);sendMotion(ch,[{t:2,z:1}],[]);assert.deepEqual(calls.map(x=>x[0]),['volatile','reliable']);
});
test('predicción responde en el primer frame sin recibir una posición nueva',()=>{
 const s=scene(),p=createLocalPredictor(),before=s.players[0];const v=p.sample(sample(s));assert.ok(v.x>before.x+1);assert.equal(s.a.snapshot().players[0].x,before.x);
});
test('predicción mouse inmediata y acotada incluso con servidor demorado',()=>{
 const s=scene(),p=createLocalPredictor(),before=s.players[0];let v;
 for(let i=0;i<20;i++)v=p.sample(sample(s,{input:{kind:'target',x:before.x+180,y:before.y},ageMs:100,rttMs:300}));
 assert.ok(v.x>before.x+5);assert.ok(Math.hypot(v.x-before.x,v.y-before.y)<=76.1);
 assert.equal(p.sample(sample(s,{ageMs:201})).x,before.x);
});
test('predicción no modifica jugador eliminado o desconectado',()=>{
 const s=scene(),p=createLocalPredictor(),v={...s.players[0],connected:false};assert.equal(p.sample(sample(s,{player:v})),v);
 assert.equal(p.sample(sample(s,{active:false})),s.players[0]);
});
test('predicción no atraviesa una pelota visible',()=>{
 const v=safeVisualMove({x:0,y:0},{x:100,y:0},{x:50,y:0});assert.ok(v.x<20&&v.x>19);const s=scene(),p=createLocalPredictor(),before=s.players[0];const result=p.sample(sample(s,{ball:{x:before.x+31,y:before.y}}));assert.ok(Math.hypot(result.x-before.x,result.y-before.y)<.1);
});
test('las mismas restricciones producen el mismo paso físico y visual durante saque libre',()=>{
 const s=scene(),p=s.players[0],input={kind:'direction',x:1,y:0};const predicted=movePosition(p,input,1/60,s.walls);s.a.input('a',{...input,seq:1});s.a.step();const actual=s.a.snapshot().players[0];assert.ok(Math.hypot(actual.x-predicted.x,actual.y-predicted.y)<1e-8);
});
test('timeline informa antigüedad para detener predicción si desaparece la conexión',()=>{
 const t=createTimeline();assert.equal(t.age(100),Infinity);t.push([{t:1,b:[0,0,0,0],p:[]}],100);assert.equal(t.age(130),30);t.clear();assert.equal(t.age(150),Infinity);
});
