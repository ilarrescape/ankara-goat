'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createArena}=require('../src/engines/ironArenaEngine');
const {create,createRemotePresentation,smoothAwayFromContact}=require('../public/ironarena/scene-prediction');
const {create:createInput}=require('../public/ironarena/input-prediction');
const {createTimeline}=require('../public/ironarena/motion-timeline');
const M=require('../public/ironarena/arena-movement');
const dt=1/60, ms=1000*dt, pair=[{id:'a'},{id:'b'}];
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function fixture(){const e=createArena({participants:pair,mode:'timed',durationSeconds:180,randomInteger:()=>750000});const s=e.snapshot();return {e,geometry:s.players,walls:s.walls};}
test('remote smoothing preserves the local pose and physics scene, smooths snapshot corrections',()=>{
 const {geometry,walls}=fixture(),r=createRemotePresentation();const a=geometry[0],b=geometry[1];
 const ball={x:450,y:355};const scene={players:[{...a},{...b}],ball};
 const sample=()=>r.sample({scene,index:0,walls,dt,ageMs:10,serveId:1});
 const first=sample();scene.players[1]={...b,...M.movePosition(b,{kind:'target',x:b.x+60,y:b.y},.08,walls)};
 const raw=JSON.stringify(scene),next=sample();assert.equal(next[0],scene.players[0]);assert.equal(JSON.stringify(scene),raw);
 const jump=gap(first[1],scene.players[1]);assert.ok(jump>10);assert.ok(gap(first[1],next[1])<jump*.5);
 let last=next[1];for(let i=0;i<25;i++){const now=sample()[1];assert.ok(gap(now,scene.players[1])<=gap(last,scene.players[1])+1e-6);last=now;}assert.ok(gap(last,scene.players[1])<.01);
});
test('near a contact, on disconnect, serve reset or stale state, use physics pose immediately',()=>{
 const {geometry,walls}=fixture(),r=createRemotePresentation(),a=geometry[0],b=geometry[1],scene={players:[a,b],ball:{x:450,y:355}};
 const sample=(serveId=1,ageMs=10)=>r.sample({scene,index:0,walls,dt,ageMs,serveId});sample();
 scene.players[1]={...b,x:b.x+35};scene.ball={x:b.x+65.2,y:b.y};assert.equal(sample()[1],scene.players[1]);
 scene.ball={x:450,y:355};scene.players[1]={...b,connected:false};assert.equal(sample()[1],scene.players[1]);
 scene.players[1]={...b};assert.equal(sample()[1],scene.players[1]);scene.players[1]={...b,x:b.x+45};assert.equal(sample(2)[1],scene.players[1]);scene.players[1]={...b};assert.equal(sample(2,300)[1],scene.players[1]);
});
test('two remote presentations under jitter and loss: fewer velocity changes, no overlaps or changed local movement',()=>{
 const {e,geometry,walls}=fixture(),initial=e.motionFrame();
 const clients=geometry.map((player,i)=>({input:createInput(),scene:create(),remote:createRemotePresentation(),tl:createTimeline({delayTicks:2}),seq:0,rtt:i?160:329,last:null,rawJerk:0,smoothJerk:0,rawVel:0,smoothVel:0,counts:0}));
 for(let i=0;i<2;i++){const c=clients[i];c.tl.push([initial],0);c.input.reconcile({player:geometry[i],frame:initial,index:i,walls,now:0});}
 let prev=initial,checks=0,near=0,hits=0;const toServer=[],toClient=[];
 for(let k=1;k<=1800;k++){
  const now=k*ms;
  for(let j=toServer.length-1;j>=0;j--)if(toServer[j].at<=now){const v=toServer.splice(j,1)[0];e.input(pair[v.i].id,v.cmd);}
  e.step();const f=e.motionFrame();hits+=e.drainEvents().filter(x=>x.kind==='paddle').length;
  if(k%2===0)for(let i=0;i<2;i++)if((k+i*2)%26!==0)toClient.push({i,at:now+clients[i].rtt/2+Math.sin(k*1.19+i)*15,batch:[prev,f]});prev=f;
  for(let j=toClient.length-1;j>=0;j--)if(toClient[j].at<=now){const v=toClient.splice(j,1)[0],c=clients[v.i];c.tl.push(v.batch,now);c.input.reconcile({player:geometry[v.i],frame:c.tl.latest(),index:v.i,walls,now});}
  for(let i=0;i<2;i++){
   const c=clients[i],input={kind:'target',x:450+Math.sin(k*.035+i)*110,y:i?400+Math.cos(k*.017)*85:310-Math.cos(k*.023)*85},seq=++c.seq;
   if((k+i)%31!==0)toServer.push({i,at:now+c.rtt/2+Math.sin(k*1.8+i)*15,cmd:{...input,seq}});
   c.input.command({player:geometry[i],input,seq,walls,now});const latest=c.tl.latest(),old=c.tl.sample(now),age=c.tl.age(now);
   const s=c.scene.sample({frame:latest,previous:c.tl.previous(),geometry,index:i,walls,pending:c.input.commands(),ageMs:age});if(!s){c.remote.clear();c.last=null;continue;}
   const vis=c.remote.sample({scene:s,index:i,walls,dt,ageMs:age,serveId:latest.s});assert.equal(vis[i],s.players[i]);
   const own=smoothAwayFromContact(s.players[i],c.input.sample({player:{...geometry[i],x:old.p[i][0],y:old.p[i][1]},walls,dt,ageMs:age}),s.ball,walls);assert.ok(gap(own,s.ball)>=29.9);
   const raw=s.players[1-i],smoothed=vis[1-i];assert.ok(gap(smoothed,s.ball)>=29.9);
   if(gap(raw,s.ball)<65){assert.equal(raw,smoothed);near++;}
   const far=gap(raw,s.ball)>90&&gap(smoothed,s.ball)>90;
   if(far&&c.last?.far&&c.last.serve===latest.s){const rv=gap(raw,c.last.raw),sv=gap(smoothed,c.last.smooth);if(c.last.valid){c.rawJerk+=Math.abs(rv-c.rawVel);c.smoothJerk+=Math.abs(sv-c.smoothVel);c.counts++;}c.rawVel=rv;c.smoothVel=sv;c.last.valid=true;}else if(c.last)c.last.valid=false;
   c.last={raw:{...raw},smooth:{...smoothed},far,serve:latest.s,valid:c.last?.valid??false};checks++;
  }
 }
 assert.ok(hits>0&&near>0&&checks>3000);for(const c of clients){assert.ok(c.counts>200);assert.ok(c.smoothJerk<c.rawJerk*.8,JSON.stringify(c));}
 console.log(JSON.stringify({checks,near,hits,remoteVelocityVariation:clients.map(c=>({rtt:c.rtt,samples:c.counts,old:c.rawJerk,new:c.smoothJerk,ratio:c.smoothJerk/c.rawJerk}))}));
});
