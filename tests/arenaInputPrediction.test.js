'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createArena}=require('../src/engines/ironArenaEngine');
const {create}=require('../public/ironarena/input-prediction');
const {createLocalPredictor}=require('../public/ironarena/arena-movement');
const {createTimeline,fromState}=require('../public/ironarena/motion-timeline');
const {createInputRate}=require('../src/services/arenaInputRate');
const pair=[{id:'a'},{id:'b'}], neutral={kind:'direction',x:0,y:0};
const dir=x=>({kind:'direction',x,y:0});
const dt=1000/60;
function setup(){const engine=createArena({participants:pair,mode:'timed',durationSeconds:180,randomInteger:()=>0});const snap=engine.snapshot(),frame=engine.motionFrame();return {engine,snap,frame};}
test('ack identifica una entrada aplicada, no simplemente recibida; reconexión reinicia secuencia',()=>{
 const {engine}=setup();assert.deepEqual(engine.motionFrame().q,[-1,-1]);engine.input('a',{...dir(1),seq:5});engine.input('b',{...dir(-1),seq:7});assert.deepEqual(engine.motionFrame().q,[-1,-1]);engine.step();assert.deepEqual(engine.motionFrame().q,[5,7]);assert.equal(engine.input('a',{...dir(-1),seq:4}),false);engine.step();assert.equal(engine.motionFrame().q[0],5);engine.setConnected('a',false);engine.setConnected('a',true);assert.equal(engine.motionFrame().q[0],-1);assert.deepEqual(fromState(engine.networkSnapshot()).q,[-1,7]);
});
test('entrada inmediata, incluso junto a la pelota; servidor conserva la autoridad',()=>{
 const {engine,snap,frame}=setup();const p=create(),player=snap.players[0];p.reconcile({player,frame,index:0,walls:snap.walls,now:0});p.command({player,input:dir(1),seq:1,walls:snap.walls,now:1});const visual=p.sample({player,walls:snap.walls,dt:1/60,ageMs:10,ball:{x:player.x+31,y:player.y}});assert.ok(visual.x>player.x+5);assert.equal(engine.motionFrame().p[0][0],frame.p[0][0]);
});
test('snapshot repetido no vuelve a tirar la ficha hacia atrás',()=>{
 const {snap,frame}=setup(),p=create(),player=snap.players[0];p.reconcile({player,frame,index:0,walls:snap.walls,now:0});let last=player.x;
 for(let i=1;i<=12;i++){p.reconcile({player,frame,index:0,walls:snap.walls,now:i*dt});p.command({player,input:dir(1),seq:i,walls:snap.walls,now:i*dt});const v=p.sample({player,walls:snap.walls,dt:1/60,ageMs:i*dt});assert.ok(v.x>=last-.001);last=v.x;}
 assert.ok(last-player.x>50);
});
test('reconciliación elimina entradas confirmadas y alcanza la autoridad tras soltar',()=>{
 const {engine,snap,frame}=setup(),p=create(),player=snap.players[0];p.reconcile({player,frame,index:0,walls:snap.walls,now:0});for(let i=1;i<=10;i++)p.command({player,input:dir(1),seq:i,walls:snap.walls,now:i*dt});engine.input('a',{...neutral,seq:10});engine.step();p.reconcile({player,frame:engine.motionFrame(),index:0,walls:snap.walls,now:200});assert.equal(p.stats(200).pending,0);let v;for(let i=0;i<120;i++)v=p.sample({player,walls:snap.walls,dt:1/60,ageMs:0});assert.ok(Math.abs(v.x-engine.motionFrame().p[0][0])<.01);
});
test('pausa y eliminación no conservan entradas pendientes ni movimiento especulativo',()=>{
 const {snap,frame}=setup(),p=create(),player=snap.players[0];p.reconcile({player,frame,index:0,walls:snap.walls,now:0});p.command({player,input:dir(1),seq:1,walls:snap.walls,now:1});p.reconcile({player,frame:{...frame,t:1,a:0},index:0,walls:snap.walls,now:10});assert.equal(p.stats(10).pending,0);assert.equal(p.sample({player,walls:snap.walls,dt:1/60,ageMs:0}),player);
});
test('pérdida prolongada acota predicción sin retroceso abrupto por vencer el reloj',()=>{
 const {snap,frame}=setup(),p=create(),player=snap.players[0];p.reconcile({player,frame,index:0,walls:snap.walls,now:0});for(let i=1;i<=100;i++)p.command({player,input:dir(1),seq:i,walls:snap.walls,now:i*dt});assert.equal(p.stats(1000).pending,30);const a=p.sample({player,walls:snap.walls,dt:1/60,ageMs:499}),b=p.sample({player,walls:snap.walls,dt:1/60,ageMs:501});assert.equal(a.x,b.x);
});
test('rate limit tolera paquetes agrupados por jitter sin permitir frecuencia ilimitada',()=>{
 const allow=createInputRate();for(let i=0;i<120;i++){assert.ok(allow(Math.floor(i/3)*50));}let accepted=0;for(let i=0;i<1000;i++)if(allow(2100))accepted++;assert.ok(accepted<=8);assert.ok(allow(2200));
});
// Two independently delayed clients; actual shared engine, not mocked physics.
function simulate({rtts=[100,180],jitter=15,loss=0}={}){
 const {engine,snap,frame}=setup();const clients=snap.players.map((player,i)=>({player,p:create(),old:createLocalPredictor(),timeline:createTimeline({delayTicks:3}),latest:frame,seq:0,last:null,oldLast:null,reversals:0,oldReversals:0,displacement:0,oldDisplacement:0,first:null,stopError:null}));const inbound=[],outbound=[];let lastFrame=frame;
 for(const [i,c] of clients.entries()){c.p.reconcile({player:c.player,frame,index:i,walls:snap.walls,now:0});c.timeline.push([frame],0);}
 const fluct=(tick,i,salt)=>Math.sin(tick*2.23+i*3.1+salt)*jitter;
 for(let n=1;n<=180;n++){
  const now=n*dt;
  for(let i=inbound.length-1;i>=0;i--)if(inbound[i].at<=now){const q=inbound.splice(i,1)[0];engine.input(pair[q.i].id,q.input);}
  engine.step();const state=engine.motionFrame();if(n%2===0)for(let i=0;i<2;i++)if(!loss||((n+i*2)%loss!==0))outbound.push({i,at:now+Math.max(0,rtts[i]/2+fluct(n,i,8)),batch:[lastFrame,state]});lastFrame=state;
  for(let i=outbound.length-1;i>=0;i--)if(outbound[i].at<=now){const q=outbound.splice(i,1)[0],c=clients[q.i];c.timeline.push(q.batch,now);c.latest=c.timeline.latest();c.p.reconcile({player:c.player,frame:c.latest,index:q.i,walls:snap.walls,now});}
  for(let i=0;i<2;i++){
   const c=clients[i],sign=i===0?1:-1,input=n>=15&&n<39?dir(sign):n>=60&&n<84?dir(-sign):neutral;const seq=++c.seq;
   if(!loss||((n+i*3)%loss!==0))inbound.push({i,at:now+Math.max(0,rtts[i]/2+fluct(n,i,3)),input:{...input,seq}});
   c.p.command({player:c.player,input,seq,walls:snap.walls,now});
   const f=c.timeline.sample(now),v=f.p[i],p={...c.player,x:v[0],y:v[1]},age=c.timeline.age(now);
   const visual=c.p.sample({player:p,walls:snap.walls,dt:1/60,ageMs:age});
   const old=c.old.sample({player:p,latest:c.latest.p[i],input,dt:1/60,walls:snap.walls,ball:{x:f.b[0],y:f.b[1]},ageMs:age,rttMs:rtts[i],active:true});
   if(n===15){c.first=(visual.x-c.last.x)*sign;c.oldFirst=(old.x-c.oldLast.x)*sign;}
   if(n>=16&&n<35){if((visual.x-c.last.x)*sign<-.2)c.reversals++;if((old.x-c.oldLast.x)*sign<-.2)c.oldReversals++;c.displacement+=(visual.x-c.last.x)*sign;c.oldDisplacement+=(old.x-c.oldLast.x)*sign;}
   c.last=visual;c.oldLast=old;
  }
 }
 for(let i=0;i<2;i++)clients[i].stopError=Math.hypot(clients[i].last.x-engine.motionFrame().p[i][0],clients[i].last.y-engine.motionFrame().p[i][1]);
 return clients.map(({first,oldFirst,reversals,oldReversals,displacement,oldDisplacement,stopError})=>({first,oldFirst,reversals,oldReversals,displacement,oldDisplacement,stopError}));
}
test('dos jugadores con RTT de 100 y 180 ms, jitter y pérdida: reacción inicial y convergencia',()=>{
 const result=simulate({loss:14});for(const r of result){assert.ok(r.first>4,JSON.stringify(r));assert.equal(r.reversals,0,JSON.stringify(r));assert.ok(r.stopError<3,JSON.stringify(r));}console.log('Simulación 2 clientes:',JSON.stringify(result));
});
test('dos jugadores con RTT asimétrico de 40 y 240 ms, sin retrocesos en dirección sostenida',()=>{
 const result=simulate({rtts:[40,240],jitter:25,loss:14});for(const r of result){assert.ok(r.first>4,JSON.stringify(r));assert.equal(r.reversals,0,JSON.stringify(r));assert.ok(r.stopError<3,JSON.stringify(r));}console.log('Simulación RTT asimétrico:',JSON.stringify(result));
});
test('mouse: cambiar el objetivo antes de un ack no reproduce una trayectoria antigua',()=>{
 const {engine,snap,frame}=setup(),p=create(),player=snap.players[0];p.reconcile({player,frame,index:0,walls:snap.walls,now:0});const target=x=>({kind:'target',x:player.x+x,y:player.y});
 for(let i=1;i<=6;i++)p.command({player,input:target(100),seq:i,walls:snap.walls,now:i*dt});
 const forward=p.sample({player,walls:snap.walls,dt:1/60,ageMs:100});
 p.command({player,input:target(-100),seq:7,walls:snap.walls,now:7*dt});const reverse=p.sample({player,walls:snap.walls,dt:1/60,ageMs:116});assert.ok(reverse.x<forward.x-5);
 engine.input('a',{...target(100),seq:1});engine.step();p.reconcile({player,frame:engine.motionFrame(),index:0,walls:snap.walls,now:130});p.command({player,input:target(-100),seq:8,walls:snap.walls,now:140});const next=p.sample({player,walls:snap.walls,dt:1/60,ageMs:0});assert.ok(next.x<reverse.x-5);
});
test('el reloj remoto suaviza un lote tardío sin saltar todos sus ticks en un solo cuadro',()=>{
 const {engine}=setup(),tl=createTimeline({delayTicks:2});tl.push([engine.motionFrame()],0);tl.sample(0);
 const fs=[];for(let i=0;i<8;i++){engine.step();fs.push(engine.motionFrame());}tl.push(fs,100);const first=tl.sample(100).t;
 for(let i=0;i<4;i++){engine.step();fs.push(engine.motionFrame());}tl.push(fs.slice(-4),105);const next=tl.sample(105).t;assert.ok(next>=first&&next-first<.5,`${first} -> ${next}`);
});
test('rate limit también acota mensajes neutrales abusivos',()=>{const allow=createInputRate();let accepted=0;for(let i=0;i<1000;i++)if(allow(0,true))accepted++;assert.equal(accepted,8);});
