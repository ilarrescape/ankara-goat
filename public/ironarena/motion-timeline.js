/* Authoritative snapshot history. One monotonic playback clock, independent of packet arrival. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaMotion=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const MS=1000/60,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function fromState(s){return {t:s.tickNo,e:s.elapsed,s:s.serveId??0,d:s.serveDelay,a:Number(s.playing),z:Number(s.ended),b:[s.ball.x,s.ball.y,s.ball.vx,s.ball.vy],p:s.players.map(p=>[p.x,p.y,Number(p.alive),Number(p.connected),p.goals,p.remainingLives,Number(p.abandoned)]),q:s.inputAcks,k:[],star:s.star?[s.star.x,s.star.y,s.star.radius]:null,r:s.roulette,result:s.result};}
 // For a missing sample, estimate tangents from adjacent real positions. Limit
 // both tangents to monotone slopes: no overshoot on stops or reversals.
 function axisHermite(a,b,left,right,h,hl,hr,t){
  const slope=(b-a)/h;if(Math.abs(slope)<1e-8)return a;
  const tangent=(s)=>s*slope>0?Math.sign(slope)*Math.min(Math.abs(s),3*Math.abs(slope)):0;
  let m0=tangent(hl>0?(a-left)/hl:slope),m1=tangent(hr>0?(right-b)/hr:slope);
  const norm=Math.hypot(m0/slope,m1/slope);if(norm>3){m0*=3/norm;m1*=3/norm;}
  const t2=t*t,t3=t2*t;
  return clamp((2*t3-3*t2+1)*a+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*b+(t3-t2)*h*m1,Math.min(a,b),Math.max(a,b));
 }
 function interpolate(a,b,t,left=null,right=null){
  if(t<=0||a.t===b.t)return a;if(t>=1)return b;
  const missingContact=b.t>a.t+1&&(Math.hypot(a.b[2]-b.b[2],a.b[3]-b.b[3])>100||b.k?.length);
  const nextBall=a.s!==b.s||missingContact?a.b.slice():a.b.map((v,i)=>lerp(v,b.b[i],t));
  if(a.s===b.s&&b.t===a.t+1&&b.k?.length){
   let prev=[0,a.b[0],a.b[1]],next=[1,b.b[0],b.b[1]];
   for(const contact of b.k){if(contact[0]>=t){next=contact;break;}prev=contact;}
   const f=next[0]>prev[0]?(t-prev[0])/(next[0]-prev[0]):1;
   nextBall[0]=lerp(prev[1],next[1],f);nextBall[1]=lerp(prev[2],next[2],f);
  }
  const h=b.t-a.t;
  return {...a,t:lerp(a.t,b.t,t),b:nextBall,p:a.p.map((p,i)=>{
   const q=b.p[i];if(!q||!p[2]||!q[2]||p[3]!==q[3])return p;
   const l=left?.p[i],r=right?.p[i],hl=l?.[2]&&l[3]===p[3]?a.t-left.t:0,hr=r?.[2]&&r[3]===q[3]?right.t-b.t:0;
   const axis=j=>h>1&&(hl||hr)?axisHermite(p[j],q[j],l?.[j],r?.[j],h,hl,hr,t):lerp(p[j],q[j],t);
   return [axis(0),axis(1),...p.slice(2)];
  })};
 }
 function createTimeline({delayTicks=4,maxFrames=96}={}){
  let frames=[],arrival=0,cursor=null,lastSample=null,jitter=0,delay=delayTicks,offset=null,received=0,missing=0,batches=0,underruns=0,under=false,window=[];
  function clear(){frames=[];arrival=0;cursor=null;lastSample=null;jitter=0;delay=delayTicks;offset=null;received=missing=batches=underruns=0;under=false;window=[];}
  function trim(now){while(window.length&&now-window[0].at>3000)window.shift();}
  return {clear,
   push(batch,now){
    const previous=frames.at(-1);let count=0,lost=0;
    for(const f of batch){
     if(!Number.isSafeInteger(f.t)||!Array.isArray(f.b)||!Array.isArray(f.p))continue;
     const last=frames.at(-1);if(last&&f.t<=last.t){if(f.t===last.t&&f.z)frames[frames.length-1]=f;continue;}
     if(last)lost+=Math.max(0,f.t-last.t-1);frames.push(f);count++;
    }
    if(!count)return;
    const newest=frames.at(-1),observed=newest.t-now/MS;
    if(offset===null)offset=observed;
    else if(previous){
     const variation=Math.abs(now-arrival-(newest.t-previous.t)*MS);
     jitter=.88*jitter+.12*Math.min(250,variation);
     // The clock tracks server ticks, not the last network packet. A packet
     // burst cannot reset playback phase. Adapt fast upward, slowly downward.
     offset+=clamp(observed-offset,-6,6)*.05;
     const desired=clamp(delayTicks+2*jitter/MS+(lost?1:0),delayTicks,12);
     delay+=(desired-delay)*(desired>delay?.28:.025);
    }
    arrival=now;received+=count;missing+=lost;batches++;window.push({at:now,count,lost});trim(now);
    if(frames.length>maxFrames)frames.splice(0,frames.length-maxFrames);
   },
   latest(){return frames.at(-1);},previous(){return frames.at(-2);},
   velocityReference(){const newest=frames.at(-1);if(!newest)return null;for(let i=frames.length-2;i>=0;i--){const n=newest.t-frames[i].t;if(n>=3)return n<=6?frames[i]:frames.at(-2);}return frames.at(-2);},
   age(now){return frames.length?Math.max(0,now-arrival):Infinity;},
   stats(now){trim(now);const duration=window.length>1?Math.max(MS,now-window[0].at):0;const sampleCount=window.slice(1).reduce((n,x)=>n+x.count,0);return {jitterMs:jitter,bufferMs:delay*MS,missing,received,batches,underruns,sampleHz:duration?sampleCount*1000/duration:0,packetHz:duration?(window.length-1)*1000/duration:0,missingPct:received+missing?100*missing/(received+missing):0};},
   sample(now){
    if(!frames.length)return null;const newest=frames.at(-1),first=frames[0];
    const target=clamp(now/MS+offset-delay,first.t,newest.t),delta=lastSample===null?0:Math.max(0,now-lastSample);
    if(cursor===null||cursor<first.t||delta>250){cursor=Math.max(cursor??first.t,target);}
    else{const dt=delta/MS,error=target-cursor-dt;const rate=clamp(1+error*.035,.90,1.10);cursor=Math.max(cursor,Math.min(newest.t,cursor+dt*rate));}
    cursor=Math.min(newest.t,cursor);lastSample=now;
    const exhausted=cursor>=newest.t-1e-6&&now-arrival>MS;if(exhausted&&!under)underruns++;under=exhausted;
    // Keep at least one predecessor for Hermite and the latest 6 ticks for
    // estimating remote velocity. Prune by tick, not by network packet.
    while(frames.length>8&&frames[2].t<=cursor&&frames[1].t<newest.t-6)frames.shift();
    let j=0;while(j+1<frames.length&&frames[j+1].t<=cursor)j++;
    const a=frames[j],b=frames[j+1];return b?interpolate(a,b,(cursor-a.t)/(b.t-a.t),frames[j-1],frames[j+2]):a;
   }
  };
 }
 return {createTimeline,interpolate,fromState};
});
