'use strict';
// Física portada del IronArena V31 suministrado: geometría, colisiones, escombros y estrellas.
// Instancia sin DOM. El transporte de red y la persistencia se implementan aparte.
const { randomInt } = require('node:crypto');
const {goalSize,scoreMatch,timedGroups,survivalGroups}=require('../services/ironArenaRules');
function createArena({participants,mode='survival',durationSeconds=180,lives=5,powerUps=false,goalConfig={},trivia=false}={}){
 if(!Array.isArray(participants)||participants.length<2||participants.length>4||participants.some(p=>p.id==null)||new Set(participants.map(p=>p.id)).size!==participants.length)throw Error('Participantes inválidos');
 if(!['survival','timed','sudden_death'].includes(mode)||!Number.isInteger(lives)||lives<1||lives>20||!Number.isFinite(durationSeconds)||durationSeconds<=0)throw Error('Configuración inválida');
 if(mode==='sudden_death'){lives=1;trivia=false;}
 powerUps=Boolean(powerUps&&mode==='survival');
 let star=null,starPhase='hidden',starCountdown=20,lastTouch=null,roulette=null;
 const STAR_VISIBLE_SECONDS=6,STAR_HIDDEN_SECONDS=20;
 let players=[],ball={x:450,y:355,vx:0,vy:0},serveDelay=0,springFlash={x:0,y:0,time:0},fallingDebris=[],arenaDebris=[],stands=[];
 let playing=true,ended=false,elapsed=0,clock=0,tickNo=0,result=null,eliminations=[],events=[];
 const emit=(type,data={})=>{if(events.length>=100)events.shift();events.push({type,tick:tickNo,...data});};
 const setStatus=()=>{};
 const triggerPlatformShake=(speed,nx,ny)=>emit('shake',{speed,nx,ny});
 const playBounceSound=(kind,speed)=>emit('impact',{kind,speed});
 const spawnImpactSparks=()=>{};
const C={x:450,y:355},R=345,COLS=['#68deff','#ff6896','#ffd060','#bd99ff'],NAMES=['P1','P2','P3','P4'];
const BALL_R=9,STRIKER_R=21,BASE_GOAL=100,GOAL_STEP=30,SPRING_BOOST=1.16,MAX_BALL_SPEED=1100;
// Volvemos al esquema rectangular de las primeras versiones: un área prohibida
// centrada frente a cada arco, con profundidad fija y borde sutil de color.
const RECT_AREA_DEPTH=82;
const RECT_AREA_WIDTH_FACTOR=.62;
const RECT_AREA_COLORS=['#68deff','#ff78b6','#f6d65f','#b99bff'];
const AREA_RADIUS_PADDING=STRIKER_R+0.6;
const STAND_FLOORS=4,STAND_COLUMNS=6,STAND_DAMAGE_SPEED=430,MAX_ARENA_DEBRIS=18;
const verts=Array.from({length:8},(_,i)=>{let a=-Math.PI*5/8+i*Math.PI/4;return{x:C.x+R*Math.cos(a),y:C.y+R*Math.sin(a)};});
const walls=Array.from({length:8},(_,i)=>{let a=verts[i],b=verts[(i+1)%8],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};let nx=(C.x-mid.x),ny=(C.y-mid.y),nlen=Math.hypot(nx,ny);return{a,b,len,tx:dx/len,ty:dy/len,mid,nx:nx/nlen,ny:ny/nlen,owner:-1};});
// La caja en coordenadas locales s (paralela a la pared) y h (hacia el centro)
// es el ÚNICO origen de verdad para la pintura y el bloqueo de las fichas.
function getRectAreaForWall(w){
 const half=w.len*RECT_AREA_WIDTH_FACTOR/2;
 const depth=RECT_AREA_DEPTH;
 const local=(s,h)=>({x:w.mid.x+w.tx*s+w.nx*h,y:w.mid.y+w.ty*s+w.ny*h});
 return {
  half,depth,
  p1:local(-half,0),p2:local(half,0),
  p3:local(half,depth),p4:local(-half,depth),
  color:(w.owner>=0&&players[w.owner]?players[w.owner].color:'#68deff')
 };
}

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
  players.push({id:i,owned:[wallIndex],poly,start,end,x:C.x+(center.x-C.x)*.75,y:C.y+(center.y-C.y)*.75,goals:0,misses:0,alive:true,color:COLS[i],label:NAMES[i],target:{...center}});
 }

}
function initStands(){
 stands=walls.map((w,wi)=>({wall:wi,segments:Array.from({length:STAND_FLOORS},()=>Array.from({length:STAND_COLUMNS},()=>1)),damageCooldown:0}));
 fallingDebris=[]; arenaDebris=[];
}
function standCenterForSegment(w,floor,col){
 const colStep=w.len/STAND_COLUMNS;
 const offset=(col+.5)*colStep-w.len/2;
 const depth=32+floor*21;
 return {x:w.mid.x+w.tx*offset-w.nx*depth,y:w.mid.y+w.ty*offset-w.ny*depth,z:28+floor*18};
}
function spawnStandDebris(w,floor,col,pieces=2){
 const base=standCenterForSegment(w,floor,col);
 for(let i=0;i<pieces;i++){
  const jitter=(Math.random()-.5)*12;
  const size=8+Math.random()*7;
  const landDepth=38+Math.random()*90;
  const landOffset=(Math.random()-.5)*(w.len*.52);
  const land={x:w.mid.x+w.tx*landOffset+w.nx*landDepth,y:w.mid.y+w.ty*landOffset+w.ny*landDepth};
  const travelTime=.65+Math.random()*.35;
  fallingDebris.push({
   x:base.x+w.tx*jitter,
   y:base.y+w.ty*jitter,
   z:base.z+12+Math.random()*12,
   startX:base.x+w.tx*jitter,
   startY:base.y+w.ty*jitter,
   startZ:base.z+12,
   landX:land.x,
   landY:land.y,
   totalTime:travelTime,
   t:0,
   size,spin:(Math.random()-.5)*2.2,rot:Math.random()*Math.PI*2,color:'#97b0c4',glow:'#e7f2ff'
  });
 }
}
function damageStand(wallIndex,impactSpeed){
 if(impactSpeed<STAND_DAMAGE_SPEED)return;
 const stand=stands[wallIndex]; if(!stand) return;
 const hits=impactSpeed>700?2:1;
 for(let n=0;n<hits;n++){
  const candidates=[];
  for(let f=STAND_FLOORS-1;f>=0;f--)for(let c=0;c<STAND_COLUMNS;c++)if(stand.segments[f][c])candidates.push([f,c]);
  if(!candidates.length)break;
  const pick=candidates[Math.floor(Math.random()*Math.min(candidates.length,Math.max(2,Math.ceil(candidates.length*.55))))];
  const [f,c]=pick; stand.segments[f][c]=0; spawnStandDebris(walls[wallIndex],f,c,2+(impactSpeed>760?1:0));
 }
}
function collideBallDebris(){
 for(let i=arenaDebris.length-1;i>=0;i--){
  const d=arenaDebris[i];
  const dx=ball.x-d.x,dy=ball.y-d.y,limit=BALL_R+d.radius,dist=Math.hypot(dx,dy)||.0001;
  if(dist<limit){
   const nx=dx/dist,ny=dy/dist;
   ball.x=d.x+nx*(limit+.55); ball.y=d.y+ny*(limit+.55);
   const dot=ball.vx*nx+ball.vy*ny;
   if(dot<0){ ball.vx-=2*dot*nx; ball.vy-=2*dot*ny; }
   ball.vx*=0.978; ball.vy*=0.978;
   if(dot<-5 && (d.hitCooldown||0)<=0){
    d.rot+=0.12;
    d.hits=(d.hits||0)+1;
    d.flash=.22;
    d.hitCooldown=.14;
    playBounceSound('debris',-dot);
    if(d.hits>=2) arenaDebris.splice(i,1);
    else d.shade='#d9534f';
    triggerPlatformShake(Math.abs(dot)*.7,nx,ny);
   }
  }
 }
}
function updateDebris(dt){
 for(let i=fallingDebris.length-1;i>=0;i--){
  const d=fallingDebris[i];
  d.t=Math.min(d.totalTime,d.t+dt);
  const u=d.t/d.totalTime;
  d.x=d.startX+(d.landX-d.startX)*u;
  d.y=d.startY+(d.landY-d.startY)*u;
  const apex=Math.max(42,d.startZ+48);
  d.z=(1-u)*(1-u)*d.startZ + 2*(1-u)*u*apex + u*u*2;
  d.rot+=d.spin*dt;
  if(u>=1){
   const pt={x:d.landX,y:d.landY};
   if(insidePoly(pt,verts) && !arenaDebris.some(a=>Math.hypot(a.x-pt.x,a.y-pt.y)<a.radius+12) && arenaDebris.length<MAX_ARENA_DEBRIS){
     arenaDebris.push({x:pt.x,y:pt.y,radius:clamp(d.size*.76,7,15),rot:d.rot,shade:'#7f95a8',hits:0,flash:0,hitCooldown:0});
   }
   fallingDebris.splice(i,1);
  }
 }
 for(const d of arenaDebris){if(d.flash>0)d.flash=Math.max(0,d.flash-dt);if(d.hitCooldown>0)d.hitCooldown=Math.max(0,d.hitCooldown-dt);}
 for(const s of stands) if(s.damageCooldown>0)s.damageCooldown=Math.max(0,s.damageCooldown-dt);
}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function closestOnSegment(p,a,b){let dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy),0,1);return{x:a.x+dx*t,y:a.y+dy*t,t};}
function insidePoly(p,poly){let sign=0;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],cross=(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);if(Math.abs(cross)<.00001)continue;if(sign===0)sign=Math.sign(cross);else if(sign*Math.sign(cross)<0)return false;}return true;}
function keepInsideSector(point,poly){
 const signedArea=poly.reduce((sum,a,i)=>{
  const b=poly[(i+1)%poly.length];return sum+a.x*b.y-a.y*b.x;
 },0);
 const orientation=signedArea>=0?1:-1;
 let out={x:point.x,y:point.y};
 for(let pass=0;pass<10;pass++){
  let maxPush=0;
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length];
   const ex=b.x-a.x,ey=b.y-a.y,length=Math.hypot(ex,ey);
   if(length<1e-5)continue;
   const nx=-ey/length*orientation,ny=ex/length*orientation;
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
   const a=getRectAreaForWall(w);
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
function resetBall(){let angle=randomInt(0,1000000)/1000000*Math.PI*2,speed=305;ball={x:C.x,y:C.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed};lastTouch=null;serveDelay=1.15;}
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
 if(dot<0){triggerPlatformShake(-dot*(isSpring?1.12:1),w.nx,w.ny);playBounceSound('wall',-dot*(isSpring?1.08:1));spawnImpactSparks(ball.x-w.nx*BALL_R,ball.y-w.ny*BALL_R,w.nx,w.ny,-dot);}
 if(dot<0 && -dot>STAND_DAMAGE_SPEED)damageStand(walls.indexOf(w),-dot*(isSpring?1.08:1));
 if(dot<0){ball.vx-=2*dot*w.nx;ball.vy-=2*dot*w.ny;}
 if(isSpring){
  const speed=Math.min(MAX_BALL_SPEED,Math.hypot(ball.vx,ball.vy)*SPRING_BOOST);
  const magnitude=Math.hypot(ball.vx,ball.vy)||1;
  ball.vx=ball.vx/magnitude*speed;ball.vy=ball.vy/magnitude*speed;
  springFlash={x:w.mid.x,y:w.mid.y,time:.22};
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
  resetBall();setStatus('Pelota recuperada dentro de la arena.');return true;
 }
 return false;
}
function advanceBall(dt){
 let remaining=dt;
 for(let collision=0;collision<14&&remaining>1e-7;collision++){
  let first=null;
  for(const w of walls){
   const vn=ball.vx*w.nx+ball.vy*w.ny;
   if(vn>=-1e-7)continue; // Solo paredes hacia las que avanza.
   const distance=wallDistance(ball,w);
   const tWall=Math.max(0,(distance-BALL_R)/-vn);
   if(tWall>remaining+1e-7)continue;
   const atWall={x:ball.x+ball.vx*tWall,y:ball.y+ball.vy*tWall};
   const tGoal=Math.max(0,distance/-vn);
   const atGoal={x:ball.x+ball.vx*tGoal,y:ball.y+ball.vy*tGoal};
   const open=goalSafeAt(w,atWall)&&goalSafeAt(w,atGoal)&&distance>=-0.1;
   // El centro de la pelota debe cruzar el plano de un arco para contar gol.
   // El hueco se reduce por el radio de la pelota: los postes son sólidos.
   if(open){
    if(tGoal>remaining+1e-7)continue;
    if(!first||tGoal<first.t)first={t:Math.max(0,tGoal),type:'goal',wall:w};
   }else if(!first||tWall<first.t){
    first={t:tWall,type:'bounce',wall:w};
   }
  }
  if(!first){
   ball.x+=ball.vx*remaining;ball.y+=ball.vy*remaining;
   remaining=0;break;
  }
  ball.x+=ball.vx*first.t;ball.y+=ball.vy*first.t;
  remaining=Math.max(0,remaining-first.t);
  if(first.type==='goal'){
   scoreGoal(first.wall.owner);
   return true;
  }
  // Reubicar la esfera en el interior antes de cambiar su trayectoria.
  const d=wallDistance(ball,first.wall);
  ball.x+=first.wall.nx*(BALL_R+.2-d);
  ball.y+=first.wall.ny*(BALL_R+.2-d);
  bounceWall(first.wall);
 }
 return containBall();
}
function physics(dt){

 if(springFlash.time>0)springFlash.time-=dt;
 updateDebris(dt);
 if(!playing)return;
 movePlayers(dt);
 if(serveDelay>0){serveDelay-=dt;return;}
 if(powerUps)updateStarCycle(dt);
 // Pasos cortos para choques entre pelota y fichas, con barrido continuo
 // independiente para paredes. Cubrimos hasta la velocidad máxima (1100 px/s).
 const steps=Math.max(1,Math.ceil(dt/Math.min(.006,BALL_R*.46/MAX_BALL_SPEED)));
 const sub=dt/steps;
 for(let j=0;j<steps;j++){
  if(advanceBall(sub))break;
  for(const p of players){
   if(!p.alive)continue;
   let dx=ball.x-p.x,dy=ball.y-p.y,d=Math.hypot(dx,dy),touch=BALL_R+STRIKER_R;
   if(d<touch){
    let nx=d<.001?1:dx/d,ny=d<.001?0:dy/d;
    ball.x=p.x+nx*(touch+.5);ball.y=p.y+ny*(touch+.5);
    let dot=ball.vx*nx+ball.vy*ny;
    if(dot<80){
     // El impacto de una ficha también hace oscilar la plataforma según su potencia.
     if(dot<0)triggerPlatformShake(-dot*1.12,nx,ny);
     playBounceSound('paddle',Math.max(180,-dot));
     let speed=Math.min(590,Math.max(310,Math.hypot(ball.vx,ball.vy)*1.025));
     let vx=ball.vx-2*Math.min(0,dot)*nx,vy=ball.vy-2*Math.min(0,dot)*ny;
     vx+=nx*75;vy+=ny*75;
     let mag=Math.hypot(vx,vy)||1;
     ball.vx=vx/mag*speed;ball.vy=vy/mag*speed;lastTouch=p.id;
    }
   }
  }
  collideBallDebris();
  if(containBall())break;
  if(star&&Math.hypot(ball.x-star.x,ball.y-star.y)<BALL_R+star.radius){
   star=null;
   if(lastTouch!==null&&players[lastTouch]?.alive){openRoulette(lastTouch);break;}
  }
 }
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
  setStatus('★ La estrella desapareció. Próxima aparición dentro de 20 segundos de juego.');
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
  star={...pt,radius:20};setStatus('★ ¡Apareció una estrella! Golpeá la pelota hacia ella para activar la ruleta.');return;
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
 function checkFinish(){if(mode!=='timed'){const active=players.filter(p=>p.alive);if(active.length===0||(active.length===1&&active[0].connected))finish();}else{const active=players.filter(p=>p.alive);if(active.length===0||(active.length===1&&active[0].connected))finish();}}
 function eliminate(batch,abandoned=false){const affected=batch.filter(p=>p.alive);if(!affected.length)return;for(const p of affected){p.alive=false;p.abandoned=abandoned;if(abandoned)p.abandonedAt=clock;p.input=null;}eliminations.push(affected.map(p=>p.identity));if(roulette&&affected.some(p=>p.id===roulette.owner)){roulette=null;playing=true;}checkFinish();}
 function scoreGoal(owner){const p=players[owner];if(!p?.alive)return;p.goals++;if(mode!=='timed'){p.remainingLives--;if(p.remainingLives<=0)eliminate([p]);}emit('goal',{id:p.identity});if(!ended)resetBall();}
 function movePlayers(dt){for(const p of players){if(!p.alive||!p.connected||!p.input)continue;const i=p.input;let target,speed;if(i.kind==='direction'){speed=375;const length=Math.max(1,Math.hypot(i.x,i.y));target={x:p.x+i.x/length*speed*dt,y:p.y+i.y/length*speed*dt};}else{speed=660;target=i;}target=allowedPosition(p,target);const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);if(d>0.001){const step=Math.min(d,speed*dt);const next=allowedPosition(p,{x:p.x+dx/d*step,y:p.y+dy/d*step});p.x=next.x;p.y=next.y;}}}
 function openRoulette(owner){if(!powerUps||!players[owner]?.alive)return;playing=false;roulette={owner,deadline:clock+8};emit('roulette',{owner:players[owner].identity});}
 function choosePowerUp(identity,target){if(!roulette||players[roulette.owner].identity!==identity)throw Error('Ruleta no autorizada');const p=players.find(x=>x.identity===target&&x.alive);if(!p)throw Error('Objetivo inválido');const values=[1,-1,2,-2,3,-3,4,-4,5,-5];const delta=values[randomInt(values.length)];roulette=null;playing=true;p.remainingLives=clamp(p.remainingLives+delta,0,lives);emit('powerup',{target,delta,remainingLives:p.remainingLives});if(p.remainingLives===0)eliminate([p]);if(!ended)resetBall();return delta;}
 function input(identity,data){const p=players.find(x=>x.identity===identity);if(ended||!p?.alive||!p.connected||!data||!['direction','target'].includes(data.kind)||!Number.isSafeInteger(data.seq)||data.seq<=p.lastSeq||!Number.isFinite(data.x)||!Number.isFinite(data.y))return false;const max=data.kind==='direction'?1:2000;if(Math.abs(data.x)>max||Math.abs(data.y)>max)return false;p.lastSeq=data.seq;p.input={kind:data.kind,x:data.x,y:data.y};return true;}
 function setConnected(identity,connected){const p=players.find(x=>x.identity===identity);if(!p||!p.alive||ended)return false;p.connected=Boolean(connected);p.input=null;if(connected)p.lastSeq=-1;return true;}
 function abandon(identity){const p=players.find(x=>x.identity===identity);if(!p||!p.alive||ended)return false;eliminate([p],true);return true;}
 function step(){if(ended)return;const dt=1/60;tickNo++;clock=tickNo/60;const expired=[];for(const p of players){if(p.alive&&!p.connected){p.disconnectTicks++;if(p.disconnectTicks>=3600)expired.push(p);}}if(expired.length)eliminate(expired,true);if(ended)return;if(roulette&&clock>=roulette.deadline){const p=players[roulette.owner];if(p?.alive)choosePowerUp(p.identity,p.identity);}if(ended)return;if(playing){elapsed+=dt;physics(dt);}if(mode==='timed'&&elapsed+1e-7>=durationSeconds)finish();}
 function snapshot(){return structuredClone({mode,elapsed,clock,tickNo,ended,playing,ball,serveDelay,players:players.map(({input,lastSeq,...p})=>p),walls,stands,fallingDebris,arenaDebris,star,roulette,result});}
 assignPlayers(participants.length);
 for(const [i,p] of players.entries()){const entry=participants[i];p.identity=entry.id;p.label=String(entry.name??NAMES[i]).slice(0,60);p.correct=trivia?Number(entry.correct??0):0;p.goalWidth=goalSize(trivia?Number(entry.errors??0):0,goalConfig);if(p.goalWidth>walls[p.owned[0]].len-2*BALL_R)throw Error('Arco excede geometría');p.remainingLives=lives;p.connected=true;p.disconnectTicks=Math.min(3599,Math.max(0,Math.floor(Number(entry.disconnectTicks??0))));p.abandoned=false;p.input=null;p.lastSeq=-1;}
 initStands();resetBall();if(powerUps)startStarCycle();
 return {step,input,setConnected,abandon,choosePowerUp,snapshot,drainEvents:()=>events.splice(0)};
}
module.exports={createArena};
