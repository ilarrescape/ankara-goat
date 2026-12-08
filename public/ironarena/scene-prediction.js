/* Speculative rendering only. All goals, lives, stars and results come from the server. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./arena-movement'),require('./arena-ball-physics'));else root.ArenaScenePrediction=factory(root.ArenaMovement,root.ArenaBallPhysics);})(typeof globalThis!=='undefined'?globalThis:this,function(M,P){
'use strict';
const DT=1/60, R=P.BALL_R+P.STRIKER_R, MAX_STEPS=30, REMOTE_STEPS=6;
function gap(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function position(v){return {x:v[0],y:v[1]};}
function goalSafe(w,b,players){return !!players[w.owner]?.alive&&Math.abs((b.x-w.mid.x)*w.tx+(b.y-w.mid.y)*w.ty)<=players[w.owner].goalWidth/2-P.BALL_R-.5;}
function clearOf(ball,players,margin=0){return players.every(p=>!p.alive||gap(ball,p)>=R+margin);}
function createScene(frame,previous,geometry,index){
 const players=geometry.map((p,i)=>({...p,...position(frame.p[i]),alive:Boolean(frame.p[i][2]),connected:Boolean(frame.p[i][3]),goals:frame.p[i][4],remainingLives:frame.p[i][5]}));
 const velocities=players.map((p,i)=>{const v=previous?.p[i],n=frame.t-(previous?.t??frame.t);if(i===index||!p.alive||!p.connected||!v?.[2]||!v?.[3]||n<1||n>6||previous.s!==frame.s)return {x:0,y:0};const x=(p.x-v[0])/n,y=(p.y-v[1])/n,scale=Math.min(1,11/(Math.hypot(x,y)||1));return {x:x*scale,y:y*scale};});
 return {players,velocities,ball:{x:frame.b[0],y:frame.b[1],vx:frame.b[2],vy:frame.b[3]},serve:frame.d,goalPending:false,steps:0,contacts:0};
}
function stepScene(scene,cmd,index,walls){
 const {players,ball,velocities}=scene;
 const motion=players.map(p=>({p,x:p.x,y:p.y,vx:0,vy:0}));
 for(let i=0;i<players.length;i++){
  const p=players[i];if(!p.alive||!p.connected)continue;
  const vel=velocities[i],input=i===index?cmd:scene.steps<REMOTE_STEPS?{kind:'target',x:p.x+vel.x,y:p.y+vel.y}:null;
  if(!input)continue;
  const next=M.movePosition(p,input,DT,walls);
  if(scene.serve>0||scene.goalPending){const vx=(next.x-p.x)/DT,vy=(next.y-p.y)/DT,t=P.sweptCircleTime(p.x-ball.x,p.y-ball.y,vx,vy,R+.15,DT);if(t!==null){const f=Math.max(0,t-.0001);p.x+=vx*f;p.y+=vy*f;continue;}}
  p.x=next.x;p.y=next.y;
 }
 scene.steps++;
 if(scene.goalPending)return;
 if(scene.serve>0){scene.serve=Math.max(0,scene.serve-DT);return;}
 for(const m of motion){m.vx=(m.p.x-m.x)/DT;m.vy=(m.p.y-m.y)/DT;}
 const original={...ball},before=scene.contacts;
 const rollback=()=>{Object.assign(ball,original);scene.contacts=before;scene.goalPending=false;for(const m of motion){m.p.x=m.x;m.p.y=m.y;m.vx=m.vy=0;}};
 function attempt(){return P.advanceBall({dt:DT,motion,ball,walls,star:null,ballPath:[],
  goalSafeAt:(w,q)=>goalSafe(w,q,players),bounceWall:w=>P.reflectWall(ball,w,!players[w.owner]?.alive),
  scoreGoal(wOwner){ // Never show a speculative goal, score or serve. Wait at the goal line.
   const w=walls.find(w=>w.owner===wOwner);if(w){const d=P.wallDistance(ball,w);ball.x+=w.nx*(.2-d);ball.y+=w.ny*(.2-d);}scene.goalPending=true;ball.vx=ball.vy=0;
  },onStar:()=>false,onPaddle:()=>{scene.contacts++;},
  containBall(){for(let pass=0;pass<5;pass++){let changed=false;for(const w of walls){const d=P.wallDistance(ball,w);if(goalSafe(w,ball,players)){if(d<0){ball.x+=w.nx*(.2-d);ball.y+=w.ny*(.2-d);scene.goalPending=true;ball.vx=ball.vy=0;return true;}continue;}if(d<P.BALL_R+.15){ball.x+=w.nx*(P.BALL_R+.15-d);ball.y+=w.ny*(P.BALL_R+.15-d);P.reflectWall(ball,w,!players[w.owner]?.alive);changed=true;}}if(!changed)break;}return false;},
  clearOfPaddles:(q,m)=>clearOf(q,players,m)});}
 if(attempt()&&clearOf(ball,players,-.04))return;
 rollback();if(attempt()&&clearOf(ball,players,-.04))return;
 rollback(); // unresolved simultaneous contact: keep the last valid scene, never cross a disc
}
function create(){
 let scene=null,key='',seq=null,count=0;
 return {clear(){scene=null;key='';seq=null;count=0;},
 sample({frame,previous,geometry,index,walls,pending,ageMs}){
  if(!frame?.a||frame.z||!frame.p[index]?.[2]||!frame.p[index]?.[3]||!Number.isFinite(ageMs))return null;
  const commands=pending.slice(0,MAX_STEPS),base=frame.t+'|'+frame.s+'|'+index;
  // A new authority always rebuilds, but each new input between snapshots needs only one physics step.
  if(!scene||key!==base||count>commands.length||(count&&commands[count-1]?.seq!==seq)){
   scene=createScene(frame,previous,geometry,index);key=base;count=0;seq=null;
  }
  for(;count<commands.length;count++){stepScene(scene,commands[count].input,index,walls);seq=commands[count].seq;}
  return scene;
 }};
}
// Keep the old smooth local pose only far from contact, and only if the entire
// correction segment is clear. Near a hit, show the same paddle used by the ball solver.
function smoothAwayFromContact(p,smooth,ball,walls){
 if(!smooth||gap(p,ball)<R+35||gap(smooth,ball)<R+35)return p;
 const safe=M.safeVisualMove(p,smooth,ball);if(gap(safe,smooth)>.01)return p;
 const next=M.allowedPosition(p,smooth,walls);return gap(next,ball)>=R+35&&gap(M.safeVisualMove(p,next,ball),next)<.01?{...p,...next}:p;
}
// Persistent presentation: interpolate remote poses on one playback clock,
// move the local paddle toward its predicted pose, then sweep the ball against
// those same moving paddles. No server snapshot can replace a moving rival
// with a different speculative pose in a single render frame.
function createPresentationScene(){
 let scene=null,serveId=null,localHold=0,goalHold=0;
 function clear(){scene=null;serveId=null;localHold=goalHold=0;}
 function initialize(frame,geometry){scene=createScene(frame,null,geometry,-1);serveId=frame.s;localHold=goalHold=0;}
 function resetServe(frame){
  const {players,ball}=scene;serveId=frame.s;localHold=goalHold=0;scene.goalPending=false;
  Object.assign(ball,{x:frame.b[0],y:frame.b[1],vx:frame.b[2],vy:frame.b[3]});
  // A goal changes the ball's serve, not the paddle positions. Preserve the
  // visible positions unless the new serve occupies that exact space.
  for(let i=0;i<players.length;i++){const p=players[i],v=frame.p[i];if(p.alive&&gap(p,ball)<R+.15){p.x=v[0];p.y=v[1];}}
 }
 function contain(ball,walls,players,goal){
  for(let pass=0;pass<5;pass++){let changed=false;for(const w of walls){const d=P.wallDistance(ball,w);if(goalSafe(w,ball,players)){if(d<0){goal(w.owner);return true;}continue;}if(d<P.BALL_R+.15){ball.x+=w.nx*(P.BALL_R+.15-d);ball.y+=w.ny*(P.BALL_R+.15-d);P.reflectWall(ball,w,!players[w.owner]?.alive);changed=true;}}if(!changed)break;}return false;
 }
 function advance(frame,geometry,index,walls,local,dt){
  const {players,ball}=scene;
  localHold=Math.max(0,localHold-dt);goalHold=Math.max(0,goalHold-dt);
  const motion=players.map((p,i)=>{
   const v=frame.p[i],before={x:p.x,y:p.y};p.alive=Boolean(v[2]);p.connected=Boolean(v[3]);p.goals=v[4];p.remainingLives=v[5];
   if(!p.alive)return {p,...before,vx:0,vy:0};
   const target=i===index&&local&&p.connected&&frame.a&&!frame.z?local:{x:v[0],y:v[1]};
   const next=M.movePosition(p,{kind:'target',x:target.x,y:target.y},dt,walls);
   p.x=next.x;p.y=next.y;return {p,...before,vx:(p.x-before.x)/dt,vy:(p.y-before.y)/dt};
  });
  scene.serve=frame.d;scene.steps++;
  // The server alone starts a serve. While waiting, the ball is stationary.
  if(frame.d>0||!frame.a||frame.z){
   Object.assign(ball,{x:frame.b[0],y:frame.b[1],vx:frame.b[2],vy:frame.b[3]});
   for(const m of motion)if(m.p.alive){const safe=M.safeVisualMove(m,{x:m.p.x,y:m.p.y},ball);Object.assign(m.p,safe);if(gap(m.p,ball)<R-.04)Object.assign(m.p,{x:frame.p[players.indexOf(m.p)][0],y:frame.p[players.indexOf(m.p)][1]});}
   localHold=goalHold=0;scene.goalPending=false;return;
  }
  const anchor={x:frame.b[0],y:frame.b[1],vx:frame.b[2],vy:frame.b[3]};
  const before={...ball},beforeContacts=scene.contacts,beforeHold=localHold,beforeGoal=goalHold,beforePending=scene.goalPending;
  const dx=anchor.x-ball.x,dy=anchor.y-ball.y,d=Math.hypot(dx,dy);
  // Track the authoritative ball trajectory when possible. If our local
  // predicted paddle actually hits it, keep the immediate physical rebound
  // briefly instead of pulling the ball back through the paddle.
  if(goalHold>0){ball.vx=ball.vy=0;}
  else if(localHold<=0&&d<=1100*dt+.5){ball.vx=dx/dt;ball.vy=dy/dt;}
  else if(localHold<=0){const alpha=1-Math.exp(-8*dt);ball.vx+=(anchor.vx+dx*6-ball.vx)*alpha;ball.vy+=(anchor.vy+dy*6-ball.vy)*alpha;}
  const speed=Math.hypot(ball.vx,ball.vy);if(speed>1100){ball.vx*=1100/speed;ball.vy*=1100/speed;}
  function goal(owner){const w=walls.find(w=>w.owner===owner);if(w){const d=P.wallDistance(ball,w);ball.x+=w.nx*(.2-d);ball.y+=w.ny*(.2-d);}ball.vx=ball.vy=0;goalHold=.12;scene.goalPending=true;}
  function attempt(){return P.advanceBall({dt,motion,ball,walls,star:null,ballPath:[],goalSafeAt:(w,b)=>goalSafe(w,b,players),bounceWall:w=>P.reflectWall(ball,w,!players[w.owner]?.alive),scoreGoal:goal,onStar:()=>false,onPaddle:m=>{scene.contacts++;if(m.p===players[index])localHold=.12;},containBall:()=>contain(ball,walls,players,goal),clearOfPaddles:(q,m)=>clearOf(q,players,m)});}
  if(attempt()&&clearOf(ball,players,-.04))return;
  // An unresolved multi-contact must not allow a disc to pass through the
  // ball. Retry with stationary paddles; never fabricate a score.
  Object.assign(ball,before);scene.contacts=beforeContacts;localHold=beforeHold;goalHold=beforeGoal;scene.goalPending=beforePending;
  for(const m of motion){m.p.x=m.x;m.p.y=m.y;m.vx=m.vy=0;}
  if(attempt()&&clearOf(ball,players,-.04))return;
  Object.assign(ball,before);scene.contacts=beforeContacts;localHold=beforeHold;goalHold=beforeGoal;scene.goalPending=beforePending;
 }
 return {clear,sample({frame,geometry,index,walls,local,dt}){
  if(!frame?.p||!geometry?.length)return null;
  if(!scene||scene.players.length!==geometry.length)initialize(frame,geometry);else if(serveId!==frame.s)resetServe(frame);
  const total=Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0));
  if(total>0){const n=Math.max(1,Math.ceil(total/DT-1e-7));for(let i=0;i<n;i++)advance(frame,geometry,index,walls,local,total/n);}
  return scene;
 }};
}
return {create,createScene,stepScene,smoothAwayFromContact,createPresentationScene};
});
