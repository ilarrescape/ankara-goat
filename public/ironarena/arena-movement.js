/* Shared movement constraints. Client uses these solely for visual prediction. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaMovement=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const STRIKER_R=21, RECT_AREA_DEPTH=82, RECT_AREA_WIDTH_FACTOR=.62, AREA_RADIUS_PADDING=STRIKER_R+.6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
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
function keepOutsideMarkedAreas(point,walls){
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
function allowedPosition(p,point,walls){
 let out=keepInsideSector(point,p.poly);
 // Repetir permite respetar simultáneamente los arcos próximos a los límites
 // angulares sin hacer que las fichas queden detenidas por los escombros.
 for(let i=0;i<20;i++){
  const prev={...out};
  out=keepOutsideMarkedAreas(out,walls);
  out=keepInsideSector(out,p.poly);
  if(Math.hypot(out.x-prev.x,out.y-prev.y)<.01)break;
 }
 return out;
}

function movePosition(p,i,dt,walls){
 if(!i||dt<=0)return {x:p.x,y:p.y};
 let target,speed;
 if(i.kind==='direction'){speed=375;const length=Math.max(1,Math.hypot(i.x,i.y));target={x:p.x+i.x/length*speed*dt,y:p.y+i.y/length*speed*dt};}else{speed=660;target=i;}
 target=allowedPosition(p,target,walls);
 const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);
 if(d<=.001)return {x:p.x,y:p.y};
 const step=Math.min(d,speed*dt),next=allowedPosition(p,{x:p.x+dx/d*step,y:p.y+dy/d*step},walls);
 return Math.hypot(next.x-p.x,next.y-p.y)<=speed*dt+.01?next:{x:p.x,y:p.y};
}
// Limit visual prediction to the safe side of the displayed ball. The server's
// continuous collision solver remains the sole authority for any real contact.
function safeVisualMove(from,to,ball){
 if(!ball)return to;
 const dx=to.x-from.x,dy=to.y-from.y,rx=from.x-ball.x,ry=from.y-ball.y,r=30.2;
 const a=dx*dx+dy*dy,c=rx*rx+ry*ry-r*r,b=rx*dx+ry*dy;
 if(c<0)return (Math.hypot(to.x-ball.x,to.y-ball.y)>Math.hypot(rx,ry)&&b>=0)?to:from;
 if(a<1e-9||b>=0||b*b-a*c<0)return to;
 const t=(-b-Math.sqrt(b*b-a*c))/a;
 if(t<0||t>1)return to;
 const f=Math.max(0,t-.002);return {x:from.x+dx*f,y:from.y+dy*f};
}
function createLocalPredictor(){
 let pos=null;
 return {clear(){pos=null;},sample({player,latest,input,dt,walls,ball,ageMs,rttMs,active}){
  if(!active||!player.alive||!player.connected||!latest?.[2]||!latest?.[3]||ageMs>200){pos=null;return player;}
  const anchor={...player,x:latest[0],y:latest[1]};
  if(!pos||Math.hypot(pos.x-anchor.x,pos.y-anchor.y)>125)pos={x:player.x,y:player.y};
  const step=Math.min(.035,Math.max(0,dt));
  // A bounded visual lead, not a second ball simulation. Integrate current
  // controls immediately, then gently reconcile to a recent authoritative pose.
  const projected=movePosition(anchor,input,Math.min(.10,(Math.max(0,ageMs)+Math.min(150,rttMs)/2+18)/1000),walls);
  const next=movePosition({...player,...pos},input,step,walls);
  const alpha=1-Math.exp(-12*step);
  let candidate=allowedPosition(player,{x:next.x+(projected.x-next.x)*alpha,y:next.y+(projected.y-next.y)*alpha},walls);
  // Do not let a locally predicted striker move through a rendered ball.
  // Near contacts reduce the speculative lead and favor the synchronized pose.
  const near=ball?clamp((Math.min(Math.hypot(candidate.x-ball.x,candidate.y-ball.y),Math.hypot(player.x-ball.x,player.y-ball.y))-34)/60,0,1):1;
  candidate=allowedPosition(player,{x:player.x+(candidate.x-player.x)*near,y:player.y+(candidate.y-player.y)*near},walls);
  const dx=candidate.x-anchor.x,dy=candidate.y-anchor.y,d=Math.hypot(dx,dy);
  if(d>76)candidate=allowedPosition(player,{x:anchor.x+dx*76/d,y:anchor.y+dy*76/d},walls);
  const safe=safeVisualMove(player,candidate,ball);
  pos=allowedPosition(player,safe,walls);
  return {...player,...pos};
 }};
}
return {allowedPosition,movePosition,createLocalPredictor,safeVisualMove};
});
