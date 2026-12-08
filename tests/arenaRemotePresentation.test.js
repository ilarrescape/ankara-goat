'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createArena}=require('../src/engines/ironArenaEngine');
const {createPresentationScene}=require('../public/ironarena/scene-prediction');
const {create:createInput}=require('../public/ironarena/input-prediction');
const {createTimeline,interpolate}=require('../public/ironarena/motion-timeline');
const dt=1/60,ms=1000*dt;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fixture=(count=2)=>{const pair=Array.from({length:count},(_,i)=>({id:String(i)})),e=createArena({participants:pair,mode:'timed',durationSeconds:180,randomInteger:()=>750000});const s=e.snapshot();return {e,geometry:s.players,walls:s.walls,pair};};
const clearance=s=>Math.min(...s.players.filter(p=>p.alive).map(p=>gap(p,s.ball)));
const pose=v=>({x:v[0],y:v[1]});
test('la escena persiste entre paquetes; un salto de 80 unidades del rival no se dibuja en un solo cuadro',()=>{
 const {e,geometry,walls}=fixture(),presentation=createPresentationScene(),f=e.motionFrame(),args={geometry,walls,index:0,local:null,dt};
 f.d=0;f.b=[450,355,0,0];const initial=presentation.sample({...args,frame:f});const old={...initial.players[1]};const next=structuredClone(f);next.t=12;next.p[1][0]+=80;
 const first=presentation.sample({...args,frame:next});assert.equal(first,initial);assert.ok(gap(old,first.players[1])>0&&gap(old,first.players[1])<=11.01);
 const original=JSON.stringify(next);let prev={...first.players[1]};for(let i=0;i<20;i++){const s=presentation.sample({...args,frame:next});assert.ok(gap(prev,s.players[1])<=11.01);assert.ok(clearance(s)>=29.9);prev={...s.players[1]};}assert.ok(gap(prev,pose(next.p[1]))<.02);assert.equal(JSON.stringify(next),original);
});
test('la ficha propia reacciona y golpea la pelota sin otro snapshot; no se inventan puntos',()=>{
 const {e,geometry,walls}=fixture(),presentation=createPresentationScene(),f=e.motionFrame();f.d=0;f.p[0][0]=450;f.p[0][1]=280;f.b=[450,320,0,0];
 const args={geometry,walls,index:0,dt,frame:f};let s=presentation.sample({...args,local:{x:450,y:280}});const y=s.players[0].y;let hit=false;
 for(let i=0;i<12;i++){s=presentation.sample({...args,local:{x:450,y:355}});if(i===0)assert.ok(s.players[0].y>y+5);assert.ok(clearance(s)>=29.9);if(s.contacts>0&&s.ball.vy>0)hit=true;assert.equal(s.players[1].goals,0);}
 assert.ok(hit);assert.equal(e.motionFrame().p[1][4],0);
});
test('saque confirmado conserva la pose no conflictiva y pausa ignora entradas locales',()=>{
 const {e,geometry,walls}=fixture(),p=createPresentationScene(),f=e.motionFrame(),args={geometry,walls,index:0,dt};f.d=0;f.b=[450,355,0,0];let s=p.sample({...args,frame:f,local:{x:530,y:220}});for(let i=0;i<10;i++)s=p.sample({...args,frame:f,local:{x:530,y:220}});const old={...s.players[0]};
 const reset=structuredClone(f);reset.s++;reset.d=1.15;reset.b=[450,355,0,305];s=p.sample({...args,frame:reset,local:old});assert.ok(gap(old,s.players[0])<.01);assert.equal(s.ball.x,450);assert.equal(s.serve,1.15);
 reset.a=0;reset.p[0][0]=old.x;reset.p[0][1]=old.y;const paused=p.sample({...args,frame:reset,local:{x:200,y:220}});assert.ok(gap(old,paused.players[0])<.01);assert.ok(clearance(paused)>=29.9);
});
test('Hermite acotada en huecos: no pasa de los extremos en una inversión ni anticipa desconexión',()=>{
 const {e}=fixture(),a=e.motionFrame(),f=(t,x,connected=1)=>{const z=structuredClone(a);z.t=t;z.p[1][0]=x;z.p[1][3]=connected;return z;};
 const left=f(0,300),start=f(1,310),end=f(5,350),right=f(6,340);let last=310;
 for(let i=0;i<=100;i++){const x=interpolate(start,end,i/100,left,right).p[1][0];assert.ok(x>=last-1e-8&&x<=350);last=x;}assert.equal(interpolate(end,f(7,350,0),.9).p[1][3],1);
});
test('reloj adaptativo: monotónico, acotado y contabiliza huecos sin confundirlos con pérdida IP',()=>{
 const {e}=fixture(),tl=createTimeline({delayTicks:4});tl.push([e.motionFrame()],0);let frames=[],prev=0;
 for(let k=1;k<=300;k++){e.step();frames.push(e.motionFrame());if(k%2===0){if(k%14!==0)tl.push(frames,k*ms+Math.sin(k)*12);frames=[];}const frame=tl.sample(k*ms);assert.ok(frame.t>=prev&&frame.t<=tl.latest().t);prev=frame.t;}
 const s=tl.stats(300*ms);assert.ok(s.bufferMs>=4*ms&&s.bufferMs<=200.00001);assert.ok(s.jitterMs>0&&s.missing>0&&s.missingPct>0);assert.ok(s.sampleHz>0&&s.sampleHz<61);tl.clear();assert.equal(tl.stats(5000).missing,0);assert.equal(tl.latest(),undefined);
});
function simulate(rtts,jitter,loss,count=2){
 const {e,geometry,walls,pair}=fixture(count),initial=e.motionFrame(),clients=geometry.map((player,i)=>({input:createInput(),tl:createTimeline({delayTicks:4}),presentation:createPresentationScene(),seq:0,rtt:rtts[i%rtts.length],last:null,vel:null,jerk:0,maxJump:0,checks:0,contacts:0}));
 for(let i=0;i<count;i++){const c=clients[i];c.tl.push([initial],0);c.input.reconcile({player:geometry[i],frame:initial,index:i,walls,now:0});}
 let previous=initial,hits=0,minGap=Infinity;const toServer=[],toClient=[];
 for(let k=1;k<=1800;k++){
  const now=k*ms;
  for(let j=toServer.length-1;j>=0;j--)if(toServer[j].at<=now){const v=toServer.splice(j,1)[0];e.input(pair[v.i].id,v.cmd);}
  e.step();const f=e.motionFrame();hits+=e.drainEvents().filter(x=>x.kind==='paddle').length;
  if(k%2===0)for(let i=0;i<count;i++)if(!loss||(k+i*2)%loss!==0)toClient.push({i,at:now+Math.max(0,clients[i].rtt/2+Math.sin(k*1.19+i)*jitter),batch:[previous,f]});previous=f;
  for(let j=toClient.length-1;j>=0;j--)if(toClient[j].at<=now){const v=toClient.splice(j,1)[0],c=clients[v.i];c.tl.push(v.batch,now);c.input.reconcile({player:geometry[v.i],frame:c.tl.latest(),index:v.i,walls,now});}
  for(let i=0;i<count;i++){
   const c=clients[i],input={kind:'target',x:450+Math.sin(k*.035+i)*110,y:i%2?400+Math.cos(k*.017)*85:310-Math.cos(k*.023)*85},seq=++c.seq;
   if(!loss||(k+i)%31!==0)toServer.push({i,at:now+Math.max(0,c.rtt/2+Math.sin(k*1.8+i)*jitter),cmd:{...input,seq}});
   c.input.command({player:geometry[i],input,seq,walls,now});const f=c.tl.sample(now),age=c.tl.age(now),v=f.p[i];
   const local=c.input.sample({player:{...geometry[i],x:v[0],y:v[1]},walls,dt,ageMs:age});const s=c.presentation.sample({frame:f,geometry,index:i,walls,local,dt});
   minGap=Math.min(minGap,clearance(s));assert.ok(clearance(s)>=29.9,`tick ${k} cliente ${i} clearance ${clearance(s)}`);assert.ok(s.ball.x>=0&&s.ball.x<=900&&s.ball.y>=0&&s.ball.y<=710);assert.equal(s.players[i].goals,f.p[i][4]);c.contacts=s.contacts;
   const rival={...s.players[(i+1)%count]},last=c.last;if(last&&last.serve===f.s&&rival.alive&&last.alive){const vel={x:rival.x-last.x,y:rival.y-last.y},jump=Math.hypot(vel.x,vel.y);assert.ok(jump<=11.02,`salto ${jump}`);c.maxJump=Math.max(c.maxJump,jump);if(c.vel)c.jerk+=gap(vel,c.vel);c.vel=vel;}else c.vel=null;
   c.last={...rival,serve:f.s};c.checks++;
  }
 }
 assert.ok(hits>0&&clients.every(c=>c.checks===1800));return {rtts,count,hits,minGap,clients:clients.map(c=>({rtt:c.rtt,maxJump:c.maxJump,jerk:c.jerk,contacts:c.contacts,stats:c.tl.stats(1800*ms)}))};
}
for(const [rtts,jitter,loss,count] of [[[20,80],5,0,2],[[160,329],15,26,2],[[250,400],25,20,2],[[40,160,329,400],15,26,4]])test(`escena persistente: ${count} jugadores, RTT ${rtts.join('/')} ms`,()=>console.log(JSON.stringify(simulate(rtts,jitter,loss,count))));
