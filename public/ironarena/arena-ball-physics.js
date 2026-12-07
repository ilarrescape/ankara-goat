/* Shared continuous collision solver. No network or scoring authority. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaBallPhysics=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const BALL_R=9,STRIKER_R=21,MAX_BALL_SPEED=1100;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function sweptCircleTime(dx,dy,vx,vy,radius,maxTime){
 const c=dx*dx+dy*dy-radius*radius;
 const dot=dx*vx+dy*vy;
 if(c<-1e-7)return 0;
 if(dot>=-1e-8)return null;
 const a=vx*vx+vy*vy;
 if(a<1e-10)return null;
 const disc=dot*dot-a*c;
 if(disc<0)return null;
 const t=(-dot-Math.sqrt(disc))/a;
 return t>=-1e-7&&t<=maxTime+1e-7?Math.max(0,t):null;
}
function reflectPaddle(ball,m,nx,ny,relative){
 let vx=ball.vx-2*relative*nx+nx*75,vy=ball.vy-2*relative*ny+ny*75;
 const speed=clamp(Math.hypot(ball.vx,ball.vy)*1.025,310,590);
 const mag=Math.hypot(vx,vy)||1;vx=vx/mag*speed;vy=vy/mag*speed;
 const normal=vx*nx+vy*ny,minimum=Math.max(80,m.vx*nx+m.vy*ny+35);
 if(normal<minimum){vx+=(minimum-normal)*nx;vy+=(minimum-normal)*ny;}
 const capped=Math.hypot(vx,vy);if(capped>MAX_BALL_SPEED){vx*=MAX_BALL_SPEED/capped;vy*=MAX_BALL_SPEED/capped;}
 return {vx,vy};
}
function reflectWall(ball,w,isSpring){
 const dot=ball.vx*w.nx+ball.vy*w.ny;
 if(dot<0){ball.vx-=2*dot*w.nx;ball.vy-=2*dot*w.ny;}
 if(isSpring){const magnitude=Math.hypot(ball.vx,ball.vy)||1,speed=Math.min(MAX_BALL_SPEED,magnitude*1.16);ball.vx=ball.vx/magnitude*speed;ball.vy=ball.vy/magnitude*speed;}
}
function wallDistance(point,w){return (point.x-w.mid.x)*w.nx+(point.y-w.mid.y)*w.ny;}
function advanceBall({dt,motion,ball,walls,star,goalSafeAt,bounceWall,scoreGoal,onStar,onPaddle,containBall,clearOfPaddles,ballPath}){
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
  if(first.type==='star'){star=null;if(onStar(elapsedInTick,motion)){remaining=0;break;}continue;}
  if(first.type==='wall'){
   const w=first.wall,d=wallDistance(ball,w);ball.x+=w.nx*(BALL_R+.2-d);ball.y+=w.ny*(BALL_R+.2-d);bounceWall(w);
  }else{
   const m=first.m,x=m.x+m.vx*elapsedInTick,y=m.y+m.vy*elapsedInTick;
   const dx=ball.x-x,dy=ball.y-y,d=Math.hypot(dx,dy);
   const nx=d>.0001?dx/d:1,ny=d>.0001?dy/d:0;
   ball.x=x+nx*(touch+.15);ball.y=y+ny*(touch+.15);
   const relative=(ball.vx-m.vx)*nx+(ball.vy-m.vy)*ny;
   if(relative<0){
    onPaddle(m,-relative,nx,ny);
    Object.assign(ball,reflectPaddle(ball,m,nx,ny,relative));
   }
  }
  ballPath.push([elapsedInTick/dt,ball.x,ball.y]);
 }
 if(remaining>1e-7)return false;
 if(containBall())return true;
 return clearOfPaddles(ball,-.03);
}
return {advanceBall,reflectWall,wallDistance,sweptCircleTime,BALL_R,STRIKER_R};
});
