'use strict';
// Continuous circle contact in relative coordinates. Returns seconds until
// first contact (including an existing overlap), or null if paths miss.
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
module.exports={sweptCircleTime};
