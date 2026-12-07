/* Shared time base for every moving object. No extrapolation across contacts. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaMotion=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const lerp=(a,b,t)=>a+(b-a)*t;
 function fromState(s){return {t:s.tickNo,e:s.elapsed,s:s.serveId??0,d:s.serveDelay,a:Number(s.playing),z:Number(s.ended),b:[s.ball.x,s.ball.y,s.ball.vx,s.ball.vy],p:s.players.map(p=>[p.x,p.y,Number(p.alive),Number(p.connected),p.goals,p.remainingLives,Number(p.abandoned)]),q:s.inputAcks,k:[],star:s.star?[s.star.x,s.star.y,s.star.radius]:null,r:s.roulette,result:s.result};}
 function interpolate(a,b,t){
  if(t<=0||a.t===b.t)return a;
  if(t>=1)return b;
  // No blending across goals/serves or any missing samples around a reset.
  const missingContact=b.t>a.t+1&&(Math.hypot(a.b[2]-b.b[2],a.b[3]-b.b[3])>100||b.k?.length);
  const nextBall=a.s!==b.s||missingContact?a.b.slice():a.b.map((v,i)=>lerp(v,b.b[i],t));
  if(a.s===b.s&&b.t===a.t+1&&b.k?.length){
   let prev=[0,a.b[0],a.b[1]],next=[1,b.b[0],b.b[1]];
   for(const contact of b.k){if(contact[0]>=t){next=contact;break;}prev=contact;}
   const f=next[0]>prev[0]?(t-prev[0])/(next[0]-prev[0]):1;
   nextBall[0]=lerp(prev[1],next[1],f);nextBall[1]=lerp(prev[2],next[2],f);
  }
  return {...a,t:lerp(a.t,b.t,t),b:nextBall,p:a.p.map((p,i)=>{const q=b.p[i];return q&&p[2]&&q[2]?[lerp(p[0],q[0],t),lerp(p[1],q[1],t),...p.slice(2)]:p;})};
 }
 function createTimeline({delayTicks=5,maxFrames=48}={}){
  let frames=[],prior=null,arrival=0,cursor=null,lastSample=null,jitter=0,delay=delayTicks;
  return {
   clear(){frames=[];prior=null;arrival=0;cursor=null;lastSample=null;jitter=0;delay=delayTicks;},
   push(batch,now){const previous=frames.at(-1);let accepted=false;for(const f of batch){if(!Number.isSafeInteger(f.t)||!Array.isArray(f.b)||!Array.isArray(f.p))continue;if(frames.length&&f.t<=frames.at(-1).t){if(f.t===frames.at(-1).t&&f.z)frames[frames.length-1]=f;continue;}prior=frames.at(-1)||null;frames.push(f);accepted=true;}if(accepted){if(previous&&frames.at(-1).t>previous.t){const ideal=(frames.at(-1).t-previous.t)*1000/60;const variation=Math.abs(now-arrival-ideal);jitter=jitter*.9+Math.min(150,variation)*.1;delay=Math.max(delayTicks,Math.min(6,delayTicks+jitter*.06));}arrival=now;if(frames.length>maxFrames)frames.splice(0,frames.length-maxFrames);}},
   latest(){return frames.at(-1);},
   previous(){return prior;},
   age(now){return frames.length?Math.max(0,now-arrival):Infinity;},
   sample(now){if(!frames.length)return null;const newest=frames.at(-1),first=frames[0];const target=Math.max(first.t,Math.min(newest.t,newest.t-delay+Math.max(0,now-arrival)*.06));if(cursor===null||cursor<first.t||target-cursor>15){cursor=target;}else{const dt=Math.max(0,now-(lastSample??now))*.06;const rate=Math.max(.85,Math.min(1.15,1+(target-cursor-dt)*.12));cursor=Math.max(cursor,Math.min(newest.t,cursor+dt*rate));}lastSample=now;while(frames.length>2&&frames[1].t<=cursor)frames.shift();const a=frames[0],b=frames[1];if(!b||cursor>=b.t)return b||a;return interpolate(a,b,(cursor-a.t)/(b.t-a.t));}
  };
 }
 return {createTimeline,interpolate,fromState};
});
