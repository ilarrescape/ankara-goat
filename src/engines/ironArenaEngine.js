'use strict';
// Física portada del IronArena V31 suministrado: geometría, colisiones y estrellas (sin tribunas ni escombros).
// Instancia sin DOM. El transporte de red y la persistencia se implementan aparte.
const { randomInt } = require('node:crypto');
const {sweptCircleTime}=require('./arenaCollision');
const {goalSize,scoreMatch,timedGroups,survivalGroups}=require('../services/ironArenaRules');
function createArena({participants,mode='survival',durationSeconds=180,lives=5,powerUps=false,goalConfig={},trivia=false,randomInteger=randomInt}={}){
 if(!Array.isArray(participants)||participants.length<2||participants.length>4||participants.some(p=>p.id==null)||new Set(participants.map(p=>p.id)).size!==participants.length)throw Error('Participantes inválidos');
 if(!['survival','timed','sudden_death'].includes(mode)||!Number.isInteger(lives)||lives<1||lives>20||!Number.isFinite(durationSeconds)||durationSeconds<=0)throw Error('Configuración inválida');
 if(mode==='sudden_death'){lives=1;trivia=false;}
 powerUps=Boolean(powerUps&&mode==='survival');
 let star=null,starPhase='hidden',starCountdown=20,lastTouch=null,roulette=null;
 const STAR_VISIBLE_SECONDS=6,STAR_HIDDEN_SECONDS=20;
 let players=[],ball={x:450,y:355,vx:0,vy:0},serveDelay=0,serveId=0,ballPath=[];
 let playing=true,ended=false,elapsed=0,clock=0,tickNo=0,result=null,eliminations=[],events=[];
 const emit=(type,data={})=>{if(events.length>=100)events.shift();events.push({type,tick:tickNo,...data});};
 // El mismo evento cosmético de audio transporta el impacto visual; sin mensajes extra.
 const playBounceSound=(kind,speed,nx,ny,shakeSpeed)=>emit('impact',{kind,speed,nx:Math.round(nx*1000)/1000,ny:Math.round(ny*1000)/1000,shakeSpeed:Math.round(shakeSpeed)});
const C={x:450,y:355},R=345,COLS=['#68deff','#ff6896','#ffd060','#bd99ff'],NAMES=['P1','P2','P3','P4'];
const BALL_R=9,STRIKER_R=21,SPRING_BOOST=1.16,MAX_BALL_SPEED=1100;
// Volvemos al esquema rectangular de las primeras versiones: un área prohibida
// centrada frente a cada arco, con profundidad fija y borde sutil de color.
const RECT_AREA_DEPTH=82;
const RECT_AREA_WIDTH_FACTOR=.62;
const AREA_RADIUS_PADDING=STRIKER_R+0.6;
const verts=Array.from({length:8},(_,i)=>{let a=-Math.PI*5/8+i*Math.PI/4;return{x:C.x+R*Math.cos(a),y:C.y+R*Math.sin(a)};});
const walls=Array.from({length:8},(_,i)=>{let a=verts[i],b=verts[(i+1)%8],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};let nx=(C.x-mid.x),ny=(C.y-mid.y),nlen=Math.hypot(nx,ny);return{a,b,len,tx:dx/len,ty:dy/len,mid,nx:nx/nlen,ny:ny/nlen,owner:-1};});
// La caja en coordenadas locales s (paralela a la pared) y h (hacia el centro)
// es el ÚNICO origen de verdad para la pintura y el bloqueo de las fichas.
function clipHalfPlane(poly,normal,keepPositive){
 const signed=v=>(normal.x*(v.x-C.x)+normal.y*(v.y-C.y))*(keepPositive?1:-1);
 let out=[];
 for(let i=0;i<poly.length;i++){
  let a=poly[i],b=poly[(i+1)%poly.length],fa=signed(a),fb=signed(b);
  if(fa>=-1e-6)out.push(a);
  if((fa<0&&fb>0)||(fa>0&&fb<0)){
   let t=fa/(fa-fb);out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  }
 }
 return out;
}
function sectorPolygon(mid,half){
 let s=mid-half,e=mid+half,from={x:Math.cos(s),y:Math.sin(s)},to={x:Math.cos(e),y:Math.sin(e)};
 // cross(from, point) >= 0 y cross(to, point) <= 0.
 let poly=clipHalfPlane(verts,{x:-from.y,y:from.x},true);
 return clipHalfPlane(poly,{x:-to.y,y:to.x},false);
}
function assignPlayers(count){
 players=[];walls.forEach(w=>w.owner=-1);
 // Arcos equidistantes: 2 -> opuestos; 3 -> 3 paredes repartidas; 4 -> alternadas.
 const goalWalls={2:[0,4],3:[0,3,5],4:[0,2,4,6]}[count];
 const sectorCenter=goalWalls.map(i=>Math.atan2(walls[i].mid.y-C.y,walls[i].mid.x-C.x));
 // Límites a mitad de camino entre los centros de los arcos consecutivos.
 for(let i=0;i<count;i++){
  const wallIndex=goalWalls[i];walls[wallIndex].owner=i;
  const current=sectorCenter[i];
  let prev=sectorCenter[(i+count-1)%count],next=sectorCenter[(i+1)%count];
  while(prev>=current)prev-=2*Math.PI;
  while(next<=current)next+=2*Math.PI;
  let start=(prev+current)/2,end=(current+next)/2,poly=sectorPolygon((start+end)/2,(end-start)/2);
  let center={x:poly.reduce((sum,v)=>sum+v.x,0)/poly.length,y:poly.reduce((sum,v)=>sum+v.y,0)/poly.length};
  players.push({id:i,owned:[wallIndex],poly,start,end,x:C.x+(center.x-C.x)*.75,y:C.y+(center.y-C.y)*.75,goals:0,alive:true,color:COLS[i],label:NAMES[i]});
 }

}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function insidePoly(p,poly){let sign=0;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],cross=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);if(Math.abs(cross)<.00001)continue;if(sign===0)sign=Math.sign(cross);else if(sign*Math.sign(cross)<0)return false;}return true;}
const sectorEdges=new WeakMap();
function keepInsideSector(point,poly){
 let edges=sectorEdges.get(poly);
 if(!edges){const signedArea=poly.reduce((sum,a,i)=>{const b=poly[(i+1)%poly.length];return sum+a.x*b.y-a.y*b.x;},0);const orientation=signedArea>=0?1:-1;edges=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ex=b.x-a.x,ey=b.y-a.y,length=Math.hypot(ex,ey);if(length>=1e-5)edges.push({x:a.x,y:a.y,nx:-ey/length*orientation,ny:ex/length*orientation});}sectorEdges.set(poly,edges);}
 let out={x:point.x,y:point.y};
 for(let pass=0;pass<10;pass++){
  let maxPush=0;
  for(const a of edges){
   const {nx,ny}=a;
   const distance=(out.x-a.x)*nx+(out.y-a.y)*ny;
   if(distance<STRIKER_R){
    const push=STRIKER_R-distance;
    out.x+=nx*push;out.y+=ny*push;
    maxPush=Math.max(maxPush,push);
   }
  }
  if(maxPush<.002)break;
 }
 return out;
}
function keepOutsideMarkedAreas(point){
 const radius=AREA_RADIUS_PADDING;
 let out={x:point.x,y:point.y};
 // Un área por jugador, frente a su arco: las paredes de resorte no
 // crean bloqueos extra en los sectores. Solo afecta a las fichas.
 for(let pass=0;pass<3;pass++){
  let altered=false;
  for(const w of walls){
   if(w.owner<0)continue;
   const a={half:w.len*RECT_AREA_WIDTH_FACTOR/2,depth:RECT_AREA_DEPTH};
   const relX=out.x-w.mid.x, relY=out.y-w.mid.y;
   const s=relX*w.tx+relY*w.ty,h=relX*w.nx+relY*w.ny;
   const closestS=clamp(s,-a.half,a.half),closestH=clamp(h,0,a.depth);
   const deltaS=s-closestS,deltaH=h-closestH;
   const dist=Math.hypot(deltaS,deltaH);
   if(dist>=radius-1e-5)continue;
   let shiftS=0,shiftH=0;
   if(dist>1e-5){
    // Contacto exterior: separar el círculo de la cara o esquina más cercana.
    const shift=radius-dist;
    shiftS=deltaS/dist*shift;shiftH=deltaH/dist*shift;
   }else{
    // Dentro del rectángulo: salir por la cara más próxima, salvo la pared
    // exterior, que no es una dirección válida de movimiento.
    const left=s+a.half+radius,right=a.half-s+radius,front=a.depth-h+radius;
    if(front<=left&&front<=right) shiftH=front;
    else if(left<right)shiftS=-left;
    else shiftS=right;
   }
   out.x+=w.tx*shiftS+w.nx*shiftH;
   out.y+=w.ty*shiftS+w.ny*shiftH;
   altered=true;
  }
  if(!altered)break;
 }
 return out;
}
function allowedPosition(p,point){
 let out=keepInsideSector(point,p.poly);
 // Repetir permite respetar simultáneamente los arcos próximos a los límites
 // angulares sin hacer que las fichas queden detenidas por los escombros.
 for(let i=0;i<20;i++){
  const prev={...out};
  out=keepOutsideMarkedAreas(out);
  out=keepInsideSector(out,p.poly);
  if(Math.hypot(out.x-prev.x,out.y-prev.y)<.01)break;
 }
 return out;
}
const CONTACT_RADIUS=BALL_R+STRIKER_R;
function clearOfPaddles(point,margin=0){return players.every(p=>!p.alive||Math.hypot(point.x-p.x,point.y-p.y)>=CONTACT_RADIUS+margin);}
function serveSpot(angle){
 if(clearOfPaddles(C,.3))return C;
 // Only when the exact centre is occupied, find the closest free serve spot.
 // The ball never starts inside a striker; no new permanent forbidden zone.
 for(let radius=6;radius<=120;radius+=6)for(let i=0;i<24;i++){
  const a=angle+i*Math.PI/12,point={x:C.x+Math.cos(a)*radius,y:C.y+Math.sin(a)*radius};
  if(clearOfPaddles(point,2))return point;
 }
 return C;
}
function resetBall(){serveId++;ballPath=[];const angle=randomInteger(0,1000000)/1000000*Math.PI*2,speed=305,spot=serveSpot(angle);ball={x:spot.x,y:spot.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed};lastTouch=null;serveDelay=1.15;}
function wallDistance(point,w){return (point.x-w.mid.x)*w.nx+(point.y-w.mid.y)*w.ny;}
function goalSafeAt(w,point){
 const p=w.owner>=0?players[w.owner]:null;
 if(!p||!p.alive)return false;
 const along=(point.x-w.mid.x)*w.tx+(point.y-w.mid.y)*w.ty;
 return Math.abs(along)<=p.goalWidth/2-BALL_R-0.5;
}
function bounceWall(w){
 const dot=ball.vx*w.nx+ball.vy*w.ny;
 const p=w.owner>=0?players[w.owner]:null;
 const isSpring=!p||!p.alive;
 if(dot<0){playBounceSound('wall',-dot*(isSpring?1.08:1),w.nx,w.ny,-dot*(isSpring?1.12:1));}
 if(dot<0){ball.vx-=2*dot*w.nx;ball.vy-=2*dot*w.ny;}
 if(isSpring){
  const speed=Math.min(MAX_BALL_SPEED,Math.hypot(ball.vx,ball.vy)*SPRING_BOOST);
  const magnitude=Math.hypot(ball.vx,ball.vy)||1;
  ball.vx=ball.vx/magnitude*speed;ball.vy=ball.vy/magnitude*speed;
 }
}
function containBall(){
 for(let n=0;n<5;n++){
  let adjusted=false;
  for(const w of walls){
   const d=wallDistance(ball,w);
   if(d<=0&&goalSafeAt(w,ball)){
    scoreGoal(w.owner);
    return true;
   }
   if(goalSafeAt(w,ball)&&d>=0)continue;
   if(d<BALL_R+.15){
    ball.x+=w.nx*(BALL_R+.15-d);
    ball.y+=w.ny*(BALL_R+.15-d);
    bounceWall(w);
    adjusted=true;
   }
  }
  if(!adjusted)break;
 }
 // Si se corrompieran las coordenadas, volver al centro antes de salir
 // visualmente de la pista. No suma ni quita ninguna vida.
 if(!Number.isFinite(ball.x)||!Number.isFinite(ball.y)||!insidePoly(ball,verts)){
  resetBall();return true;
 }
 return false;
}
// Both players and ball advance on the same continuous interval. A collision
// is resolved at its time of impact, before a later wall/goal/striker contact.
function advanceBall(dt,motion){
 let remaining=dt,elapsedInTick=0;
 const touch=BALL_R+STRIKER_R;
 for(let collision=0;collision<24&&remaining>1e-7;collision++){
  let first=null;
  const consider=(t,type,extra)=>{if(t!==null&&t<=remaining+1e-7&&(!first||t<first.t))first={t:Math.max(0,t),type,...extra};};
  for(const w of walls){
   const vn=ball.vx*w.nx+ball.vy*w.ny;
   if(vn>=-1e-7)continue;
   const distance=wallDistance(ball,w),tWall=Math.max(0,(distance-BALL_R)/-vn);
   if(tWall>remaining+1e-7)continue;
   const tGoal=Math.max(0,distance/-vn);
   const open=distance>=-.1&&goalSafeAt(w,{x:ball.x+ball.vx*tWall,y:ball.y+ball.vy*tWall})&&goalSafeAt(w,{x:ball.x+ball.vx*tGoal,y:ball.y+ball.vy*tGoal});
   consider(open?tGoal:tWall,open?'goal':'wall',{wall:w});
  }
  for(const m of motion){
   if(!m.p.alive)continue;
   const x=m.x+m.vx*elapsedInTick,y=m.y+m.vy*elapsedInTick;
   consider(sweptCircleTime(ball.x-x,ball.y-y,ball.vx-m.vx,ball.vy-m.vy,touch,remaining),'paddle',{m});
  }
  if(star)consider(sweptCircleTime(ball.x-star.x,ball.y-star.y,ball.vx,ball.vy,BALL_R+star.radius,remaining),'star',{});
  const t=first?first.t:remaining;
  ball.x+=ball.vx*t;ball.y+=ball.vy*t;remaining-=t;elapsedInTick+=t;
  if(!first)break;
  if(first.type==='goal'){scoreGoal(first.wall.owner);return true;}
  if(first.type==='star'){star=null;if(lastTouch!==null&&players[lastTouch]?.alive){for(const m of motion){m.p.x=m.x+m.vx*elapsedInTick;m.p.y=m.y+m.vy*elapsedInTick;}openRoulette(lastTouch);remaining=0;break;}continue;}
  if(first.type==='wall'){
   const w=first.wall,d=wallDistance(ball,w);ball.x+=w.nx*(BALL_R+.2-d);ball.y+=w.ny*(BALL_R+.2-d);bounceWall(w);
  }else{
   const m=first.m,x=m.x+m.vx*elapsedInTick,y=m.y+m.vy*elapsedInTick;
   const dx=ball.x-x,dy=ball.y-y,d=Math.hypot(dx,dy);
   const nx=d>.0001?dx/d:1,ny=d>.0001?dy/d:0;
   ball.x=x+nx*(touch+.15);ball.y=y+ny*(touch+.15);
   const relative=(ball.vx-m.vx)*nx+(ball.vy-m.vy)*ny;
   if(relative<0){
    playBounceSound('paddle',Math.max(180,-relative),nx,ny,-relative*1.12);
    // Reflect in the paddle frame, keeping a separating normal velocity even
    // when a moving paddle catches the ball from behind.
    let vx=ball.vx-2*relative*nx+nx*75,vy=ball.vy-2*relative*ny+ny*75;
    const speed=clamp(Math.hypot(ball.vx,ball.vy)*1.025,310,590);
    const mag=Math.hypot(vx,vy)||1;vx=vx/mag*speed;vy=vy/mag*speed;
    const normal=vx*nx+vy*ny,minimum=Math.max(80,m.vx*nx+m.vy*ny+35);
    if(normal<minimum){vx+=(minimum-normal)*nx;vy+=(minimum-normal)*ny;}
    const capped=Math.hypot(vx,vy);if(capped>MAX_BALL_SPEED){vx*=MAX_BALL_SPEED/capped;vy*=MAX_BALL_SPEED/capped;}
    ball.vx=vx;ball.vy=vy;lastTouch=m.p.id;
   }
  }
  ballPath.push([elapsedInTick/dt,ball.x,ball.y]);
 }
 if(remaining>1e-7)return false;
 if(containBall())return true;
 return clearOfPaddles(ball,-.03);
}
function physics(dt){
 if(!playing)return;
 const motion=players.map(p=>({p,x:p.x,y:p.y,vx:0,vy:0}));
 movePlayers(dt);
 for(const m of motion){m.vx=(m.p.x-m.x)/dt;m.vy=(m.p.y-m.y)/dt;}
 if(serveDelay>0){serveDelay=Math.max(0,serveDelay-dt);return;}
 if(powerUps)updateStarCycle(dt);
 const before={...ball},touchBefore=lastTouch,starBefore=star,playingBefore=playing,rouletteBefore=roulette,eventCount=events.length;
 if(advanceBall(dt,motion))return;
 // When simultaneous contacts leave no space (e.g. against a solid wall),
 // reject the conflicting striker movements for this tick and retry the ball
 // with stationary strikers. Never advance through a striker or award a goal
 // from an unresolved solver state.
 const rollback=()=>{ball={...before};lastTouch=touchBefore;star=starBefore;playing=playingBefore;roulette=rouletteBefore;ballPath=[];events.length=eventCount;for(const m of motion){m.p.x=m.x;m.p.y=m.y;m.vx=m.vy=0;}};
 rollback();if(advanceBall(dt,motion))return;
 rollback();
 // An exceptional closed pocket: hold the last valid position and choose a
 // separating direction for the next tick, rather than jumping through a disc.
 const speed=Math.max(305,Math.hypot(ball.vx,ball.vy)),angle=Math.atan2(ball.vy,ball.vx);
 let best=-Infinity,bestAngle=angle;
 for(let i=0;i<16;i++){const a=angle+i*Math.PI/8,q={x:ball.x+Math.cos(a)*2,y:ball.y+Math.sin(a)*2};let clearance=Math.min(...walls.map(w=>wallDistance(q,w)-BALL_R));for(const p of players)if(p.alive)clearance=Math.min(clearance,Math.hypot(q.x-p.x,q.y-p.y)-CONTACT_RADIUS);if(clearance>best){best=clearance;bestAngle=a;}}
 ball.vx=Math.cos(bestAngle)*speed;ball.vy=Math.sin(bestAngle)*speed;
}
function startStarCycle(){
 starPhase='visible';
 starCountdown=STAR_VISIBLE_SECONDS;
 spawnStar();
}
function updateStarCycle(dt){
 starCountdown-=dt;
 if(starCountdown>0)return;
 if(starPhase==='visible'){
  star=null;
  starPhase='hidden';
  starCountdown+=STAR_HIDDEN_SECONDS;
  
 }else{
  starPhase='visible';
  starCountdown+=STAR_VISIBLE_SECONDS;
  spawnStar();
 }
}
function spawnStar(){
 for(let attempt=0;attempt<100;attempt++){
  const pt={x:C.x+(Math.random()-.5)*430,y:C.y+(Math.random()-.5)*430};
  if(!insidePoly(pt,verts)||Math.hypot(pt.x-ball.x,pt.y-ball.y)<70||players.some(p=>p.alive&&Math.hypot(pt.x-p.x,pt.y-p.y)<60))continue;
  star={...pt,radius:20};return;
 }
}
 function finish(){
  if(ended)return;
  ended=true;playing=false;star=null;roulette=null;
  const ids=players.map(p=>p.identity);
  const groups=mode==='timed'?timedGroups(players.map(p=>({id:p.identity,status:p.abandoned?'abandoned':'completed',goals:p.goals,correct:p.correct,abandonedAt:p.abandonedAt})),trivia).groups:survivalGroups(players.filter(p=>p.alive).map(p=>p.identity),eliminations);
  result=scoreMatch(ids,groups).map(r=>{const p=players.find(x=>x.identity===r.id);return {...r,goals:p.goals,correct:trivia?p.correct:null,abandoned:p.abandoned};});
  emit('finished');
 }
 function checkFinish(){const active=players.filter(p=>p.alive);if(active.length===0||(active.length===1&&active[0].connected))finish();}
 function eliminate(batch,abandoned=false){const affected=batch.filter(p=>p.alive);if(!affected.length)return;for(const p of affected){p.alive=false;p.abandoned=abandoned;if(abandoned)p.abandonedAt=clock;p.input=null;}eliminations.push(affected.map(p=>p.identity));if(roulette&&affected.some(p=>p.id===roulette.owner)){roulette=null;playing=true;}checkFinish();}
 function scoreGoal(owner){const p=players[owner];if(!p?.alive)return;p.goals++;if(mode!=='timed'){p.remainingLives--;if(p.remainingLives<=0)eliminate([p]);}emit('goal',{id:p.identity});if(!ended)resetBall();}
 function movePlayers(dt){for(const p of players){if(!p.alive||!p.connected||!p.input)continue;const i=p.input;let target,speed;if(i.kind==='direction'){speed=375;const length=Math.max(1,Math.hypot(i.x,i.y));target={x:p.x+i.x/length*speed*dt,y:p.y+i.y/length*speed*dt};}else{speed=660;target=i;}target=allowedPosition(p,target);const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);if(d>0.001){const step=Math.min(d,speed*dt);const next=allowedPosition(p,{x:p.x+dx/d*step,y:p.y+dy/d*step});if(Math.hypot(next.x-p.x,next.y-p.y)<=speed*dt+.01){
 // During the serve countdown the stationary ball is an obstacle too.
 // Stop at its edge instead of letting a striker occupy the launch point.
 if(serveDelay>0){const vx=(next.x-p.x)/dt,vy=(next.y-p.y)/dt,t=sweptCircleTime(p.x-ball.x,p.y-ball.y,vx,vy,CONTACT_RADIUS+.15,dt);if(t!==null){const f=Math.max(0,t-.0001);p.x+=vx*f;p.y+=vy*f;continue;}}
 p.x=next.x;p.y=next.y;}}}}
 function openRoulette(owner){if(!powerUps||!players[owner]?.alive)return;playing=false;roulette={owner,deadline:clock+8};emit('roulette',{owner:players[owner].identity});}
 function choosePowerUp(identity,target){if(!roulette||players[roulette.owner].identity!==identity)throw Error('Ruleta no autorizada');const p=players.find(x=>x.identity===target&&x.alive);if(!p)throw Error('Objetivo inválido');const values=[1,-1,2,-2,3,-3,4,-4,5,-5];const delta=values[randomInteger(values.length)];roulette=null;playing=true;p.remainingLives=clamp(p.remainingLives+delta,0,lives);emit('powerup',{target,delta,remainingLives:p.remainingLives});if(p.remainingLives===0)eliminate([p]);if(!ended)resetBall();return delta;}
 function input(identity,data){const p=players.find(x=>x.identity===identity);if(ended||!p?.alive||!p.connected||!data||!['direction','target'].includes(data.kind)||!Number.isSafeInteger(data.seq)||data.seq<=p.lastSeq||!Number.isFinite(data.x)||!Number.isFinite(data.y))return false;const max=data.kind==='direction'?1:2000;if(Math.abs(data.x)>max||Math.abs(data.y)>max)return false;p.lastSeq=data.seq;p.input={kind:data.kind,x:data.x,y:data.y};return true;}
 function clearInput(identity){const p=players.find(x=>x.identity===identity);if(p)p.input=null;}
 function setConnected(identity,connected){const p=players.find(x=>x.identity===identity);if(!p||!p.alive||ended)return false;p.connected=Boolean(connected);p.input=null;if(connected)p.lastSeq=-1;return true;}
 function abandon(identity){const p=players.find(x=>x.identity===identity);if(!p||!p.alive||ended)return false;eliminate([p],true);return true;}
 function step(){if(ended)return;ballPath=[];const dt=1/60;tickNo++;clock=tickNo/60;const expired=[];for(const p of players){if(p.alive&&!p.connected){p.disconnectTicks++;if(p.disconnectTicks>=3600)expired.push(p);}}if(expired.length)eliminate(expired,true);if(ended)return;if(roulette&&clock>=roulette.deadline){const p=players[roulette.owner];if(p?.alive)choosePowerUp(p.identity,p.identity);}if(ended)return;if(playing){elapsed+=dt;physics(dt);}if(mode==='timed'&&elapsed+1e-7>=durationSeconds)finish();}
 function snapshot(){return structuredClone({mode,elapsed,clock,tickNo,ended,playing,ball,serveDelay,serveId,players:players.map(({input,lastSeq,...p})=>p),walls,stands:[],fallingDebris:[],arenaDebris:[],star,roulette,result});}
 // Estado visual autocontenido: evita clonar datos físicos internos y enviar
 // geometría fija de paredes o trayectorias privadas de escombros en cada paquete.
 // Small, geometry-free frame; two consecutive 60 Hz frames per 30 Hz packet.
 function motionFrame(){
  const n=v=>Math.round(v*100)/100;
  return {t:tickNo,e:n(elapsed),s:serveId,d:n(serveDelay),a:playing?1:0,z:ended?1:0,
   b:[n(ball.x),n(ball.y),n(ball.vx),n(ball.vy)],
   p:players.map(p=>[n(p.x),n(p.y),p.alive?1:0,p.connected?1:0,p.goals,p.remainingLives,p.abandoned?1:0]),
   k:ballPath.map(([t,x,y])=>[Math.round(t*10000)/10000,n(x),n(y)]),
   star:star?[n(star.x),n(star.y),star.radius]:null,r:roulette?{...roulette}:null,
   ...(ended?{result}:{} )};
 }
 function networkSnapshot(){
  const n=v=>Math.round(v*100)/100;
  return {mode,elapsed:n(elapsed),clock:n(clock),tickNo,ended,playing,serveDelay:n(serveDelay),serveId,
   ball:{x:n(ball.x),y:n(ball.y),vx:n(ball.vx),vy:n(ball.vy)},
   players:players.map(p=>({id:p.id,identity:p.identity,label:p.label,color:p.color,owned:p.owned.slice(),poly:p.poly.map(v=>({...v})),start:p.start,end:p.end,x:n(p.x),y:n(p.y),goals:p.goals,goalWidth:p.goalWidth,remainingLives:p.remainingLives,alive:p.alive,connected:p.connected,abandoned:p.abandoned,correct:p.correct})),
   walls:walls.map(w=>({owner:w.owner})),stands:[],fallingDebris:[],arenaDebris:[],
   star:star?{...star}:null,roulette:roulette?{...roulette}:null,result:result?result.map(r=>({...r})):null};
 }

 assignPlayers(participants.length);
 for(const [i,p] of players.entries()){const entry=participants[i];p.identity=entry.id;p.label=String(entry.name??NAMES[i]).slice(0,60);p.correct=trivia?Number(entry.correct??0):0;p.goalWidth=goalSize(trivia?Number(entry.errors??0):0,goalConfig);if(p.goalWidth>walls[p.owned[0]].len-2*BALL_R)throw Error('Arco excede geometría');p.remainingLives=lives;p.connected=true;p.disconnectTicks=Math.min(3599,Math.max(0,Math.floor(Number(entry.disconnectTicks??0))));p.abandoned=false;p.input=null;p.lastSeq=-1;}
 for(const p of players){const position=allowedPosition(p,p);p.x=position.x;p.y=position.y;}
 resetBall();if(powerUps)startStarCycle();
 return {step,input,clearInput,setConnected,abandon,choosePowerUp,snapshot,networkSnapshot,motionFrame,drainEvents:()=>events.splice(0)};
}
module.exports={createArena};
