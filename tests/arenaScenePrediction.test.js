'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createArena}=require('../src/engines/ironArenaEngine');
const {create,createScene,stepScene,smoothAwayFromContact}=require('../public/ironarena/scene-prediction');
const {create:createInput}=require('../public/ironarena/input-prediction');
const {createTimeline}=require('../public/ironarena/motion-timeline');
const pair=[{id:'a'},{id:'b'}],dt=1000/60;
const neutral={kind:'direction',x:0,y:0};
function fixture(){const e=createArena({participants:pair,mode:'timed',durationSeconds:180,randomInteger:()=>750000});return {e,geometry:e.snapshot().players,walls:e.snapshot().walls};}
function clearance(s){return Math.min(...s.players.filter(p=>p.alive).map(p=>Math.hypot(p.x-s.ball.x,p.y-s.ball.y)));}
test('predicción usa barrido relativo: ficha móvil golpea pelota y reproduce física del servidor',()=>{
 const {e,geometry,walls}=fixture();for(let i=0;i<70;i++)e.step();
 const frame=e.motionFrame(),s=createScene(frame,null,geometry,0);let contacts=0;
 for(let i=0;i<30;i++){
  const input={kind:'target',x:450,y:380};e.input('a',{...input,seq:i+1});e.step();stepScene(s,input,0,walls);
  const f=e.motionFrame();assert.ok(clearance(s)>=29.95);assert.ok(Math.hypot(s.ball.x-f.b[0],s.ball.y-f.b[1])<.4,JSON.stringify({i,visual:s.ball,server:f.b}));
  contacts+=e.drainEvents().filter(x=>x.kind==='paddle').length;
 }
 assert.ok(contacts>0);assert.ok(s.contacts>0);assert.ok(s.ball.vy>0);
});
test('corrección de ficha no puede cruzar la pelota ni ocultar un contacto',()=>{
 const {geometry,walls}=fixture();const p={...geometry[0],x:360,y:230},ball={x:450,y:230},smooth={...p,x:540};assert.equal(smoothAwayFromContact(p,smooth,ball,walls),p);
 const near={...p,x:415};assert.equal(smoothAwayFromContact(near,{...near,x:350},ball,walls),near);
});
test('predicción se detiene ante un gol posible, sin marcar gol ni reiniciar saque',()=>{
 const {e,geometry,walls}=fixture();const f=e.motionFrame();const w=walls.find(w=>w.owner===0);f.d=0;f.b=[w.mid.x+w.nx*12,w.mid.y+w.ny*12,-w.nx*1000,-w.ny*1000];const s=createScene(f,null,geometry,0);stepScene(s,neutral,0,walls);assert.equal(s.goalPending,true);assert.equal(s.players[0].goals,0);assert.equal(s.ball.vx,0);assert.equal(s.ball.vy,0);const b={...s.ball};stepScene(s,neutral,0,walls);assert.deepEqual(s.ball,b);
});
test('replay incremental y reconciliación reconstruyen desde nueva autoridad sin mutar el frame',()=>{
 const {e,geometry,walls}=fixture(),f=e.motionFrame(),original=JSON.stringify(f),p=create();const input={kind:'direction',x:1,y:0};const args={frame:f,previous:null,geometry,index:0,walls,ageMs:20};
 const cmds=Array.from({length:15},(_,i)=>({seq:i+1,input}));const a=p.sample({...args,pending:cmds.slice(0,5)});assert.equal(a.steps,5);const b=p.sample({...args,pending:cmds});assert.equal(a,b);assert.equal(b.steps,15);const c=create().sample({...args,pending:cmds});assert.deepEqual(b,c);assert.equal(JSON.stringify(f),original);
 e.input('a',{...input,seq:1});e.step();const next=e.motionFrame();assert.equal(p.sample({...args,frame:next,previous:f,pending:cmds.slice(1)}).steps,14);
});
test('dos clientes con 329 y 160 ms RTT, pérdida y jitter: escenas sin penetraciones y choques móviles reales',()=>{
 const {e,geometry,walls}=fixture();const initial=e.motionFrame(),clients=geometry.map((player,i)=>({input:createInput(),scene:create(),tl:createTimeline({delayTicks:2}),seq:0,contacts:0,moved:0,rtt:i?160:329}));
 for(let i=0;i<2;i++){const c=clients[i];c.tl.push([initial],0);c.input.reconcile({player:geometry[i],frame:initial,index:i,walls,now:0});}
 let previous=initial,serverHits=0,maxPending=0,checks=0,legacyOverlap=0;const toServer=[],toClient=[];
 for(let k=1;k<=1800;k++){
  const now=k*dt;
  for(let j=toServer.length-1;j>=0;j--)if(toServer[j].at<=now){const v=toServer.splice(j,1)[0];e.input(pair[v.i].id,v.cmd);}
  e.step();const f=e.motionFrame();serverHits+=e.drainEvents().filter(x=>x.kind==='paddle').length;
  if(k%2===0)for(let i=0;i<2;i++)if((k+i*2)%26!==0)toClient.push({i,at:now+clients[i].rtt/2+Math.sin(k*1.19+i)*15,batch:[previous,f]});previous=f;
  for(let j=toClient.length-1;j>=0;j--)if(toClient[j].at<=now){const v=toClient.splice(j,1)[0],c=clients[v.i];c.tl.push(v.batch,now);c.input.reconcile({player:geometry[v.i],frame:c.tl.latest(),index:v.i,walls,now});}
  for(let i=0;i<2;i++){
   const c=clients[i],input={kind:'target',x:450+Math.sin(k*.035+i)*110,y:i?400+Math.cos(k*.017)*85:310-Math.cos(k*.023)*85},seq=++c.seq;
   if((k+i)%31!==0)toServer.push({i,at:now+c.rtt/2+Math.sin(k*1.8+i)*15,cmd:{...input,seq}});
   c.input.command({player:geometry[i],input,seq,walls,now});const latest=c.tl.latest(),old=c.tl.sample(now),pending=c.input.commands();maxPending=Math.max(maxPending,pending.length);
   const s=c.scene.sample({frame:latest,previous:c.tl.previous(),geometry,index:i,walls,pending,ageMs:c.tl.age(now)});if(!s)continue;
   const smooth=c.input.sample({player:{...geometry[i],x:old.p[i][0],y:old.p[i][1]},walls,dt:1/60,ageMs:c.tl.age(now)});if(Math.hypot(smooth.x-old.b[0],smooth.y-old.b[1])<29.7)legacyOverlap++;
   const visual=smoothAwayFromContact(s.players[i],smooth,s.ball,walls);assert.ok(Math.hypot(visual.x-s.ball.x,visual.y-s.ball.y)>=29.9,`client ${i}, tick ${k}`);assert.ok(clearance(s)>=29.9,`scene ${i}, tick ${k}`);assert.ok(s.steps<=30);if(s.contacts)c.contacts++;checks++;
  }
 }
 assert.ok(serverHits>0);assert.ok(clients.every(c=>c.contacts>0));assert.ok(checks>3000);console.log(JSON.stringify({checks,serverHits,visualContactFrames:clients.map(c=>c.contacts),maxPending,legacyOverlap}));
});
