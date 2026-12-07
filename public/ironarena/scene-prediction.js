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
// Presentation of remote paddles only. The predictive physics scene is never
// modified. Smooth snapshot corrections away from contacts, not the impacts.
function createRemotePresentation(){
 let poses=[],lastBall=null,lastServe=null;
 function clear(){poses=[];lastBall=null;lastServe=null;}
 return {clear,sample({scene,index,walls,dt,ageMs,serveId}){
  const {players,ball}=scene;
  const step=Math.min(.05,Math.max(0,Number.isFinite(dt)?dt:0));
  if(lastServe!==serveId||ageMs>250){clear();lastServe=serveId;}
  const next=players.map((p,i)=>{
   const old=poses[i];
   if(i===index||!p.alive||!p.connected||!old?.alive||!old?.connected||old.identity!==p.identity)return p;
   // More than one physics step of clearance even at maximum relative speed.
   // Use the physical pose exactly at contacts and on sudden corrections that
   // would cross the ball. Smoothing must never create a second collision model.
   const margin=R+35;
   if(gap(p,ball)<margin||gap(old,ball)<margin||
    (lastBall&&(gap(old,lastBall)<margin||gap(p,lastBall)<margin)))return p;
   const error=gap(old,p);
   if(error>120)return p; // discontinuity: do not chase stale positions
   const alpha=1-Math.exp(-step/.045),fraction=error>0?Math.min(alpha,900*step/error):0;
   const candidate=M.allowedPosition(p,{x:old.x+(p.x-old.x)*fraction,y:old.y+(p.y-old.y)*fraction},walls);
   if(gap(candidate,ball)<margin||gap(M.safeVisualMove(p,candidate,ball),candidate)>.01||gap(M.safeVisualMove(old,candidate,ball),candidate)>.01)return p;
   // Check the relative sweep between successive rendered ball/paddle poses.
   // If there is a possible contact, draw the unmodified physical scene.
   if(lastBall&&P.sweptCircleTime(old.x-lastBall.x,old.y-lastBall.y,
     candidate.x-old.x-(ball.x-lastBall.x),candidate.y-old.y-(ball.y-lastBall.y),R+.2,1)!==null)return p;
   return {...p,...candidate};
  });
  poses=next.map(p=>({x:p.x,y:p.y,identity:p.identity,alive:p.alive,connected:p.connected}));
  lastBall={x:ball.x,y:ball.y};return next;
 }};
}
return {create,createScene,stepScene,smoothAwayFromContact,createRemotePresentation};
});
