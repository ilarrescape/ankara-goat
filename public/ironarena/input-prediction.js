/* Client-only prediction. No predicted goal, ball movement or result is sent. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./arena-movement'));else root.ArenaInputPrediction=factory(root.ArenaMovement);})(typeof globalThis!=='undefined'?globalThis:this,function(M){
'use strict';
const DT=1/60, MAX_PENDING=30, MAX_AGE=500;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function create(){
 let pending=[],pred=null,offset={x:0,y:0},tick=-1,ack=-1,lastAckMs=null,lastAckAt=null,active=false,overflow=false;
 function clear(){pending=[];pred=null;offset={x:0,y:0};tick=-1;ack=-1;lastAckMs=null;lastAckAt=null;active=false;overflow=false;}
 function advance(player,input,walls){return M.movePosition({...player,...pred},input,DT,walls);}
 return {clear,
  // Acknowledge only once per new authoritative simulation tick. Rebuild from
  // its pose, replaying the fixed steps not yet applied on the server.
  reconcile({player,frame,index,walls,now}){
   const v=frame?.p?.[index],confirmed=frame?.q?.[index];
   if(!v||!Number.isSafeInteger(confirmed))return false;
   if(frame.t<=tick)return active;
   tick=frame.t;
   if(confirmed>ack){const acknowledged=pending.find(p=>p.seq===confirmed);if(acknowledged)lastAckMs=Math.max(0,now-acknowledged.at);ack=confirmed;lastAckAt=now;}
   pending=pending.filter(p=>p.seq>ack);
   const base={x:v[0],y:v[1]};
   if(!v[2]||!v[3]||!frame.a||frame.z){pred=base;pending=[];offset={x:0,y:0};active=false;overflow=false;return false;}
   const before=pred;pred=base;
   for(const cmd of pending)pred=advance(player,cmd.input,walls);
   if(before&&active){offset.x+=before.x-pred.x;offset.y+=before.y-pred.y;const length=Math.hypot(offset.x,offset.y);if(length>180){offset.x*=180/length;offset.y*=180/length;}}
   else offset={x:0,y:0};
   active=true;overflow=false;return true;
  },
  // One command corresponds to one local fixed step. Never replay a backlog of
  // old mouse targets after a browser stall; the latest state wins on server.
  command({player,input,seq,walls,now}){
   if(!active||!pred||seq<=ack)return;
   if(pending.length>=MAX_PENDING){overflow=true;return;}
   pending.push({seq,input:{...input},at:now});pred=advance(player,input,walls);
  },
  sample({player,walls,dt,input,ageMs}){
   if(!active||!pred||!player.alive||!player.connected)return player;
   if(ageMs>MAX_AGE)return {...player,...M.allowedPosition(player,{x:pred.x+offset.x,y:pred.y+offset.y},walls)};
   // Decay only the error from new authority, never drag the disc toward an
   // old snapshot each frame. Cap correction speed so it cannot overpower
   // normal sustained controls. No gate against a delayed, remote ball.
   const step=clamp(dt,0,.05),len=Math.hypot(offset.x,offset.y);
   if(len>0){const amount=Math.min(len*(1-Math.exp(-9*step)),160*step);offset.x*=1-amount/len;offset.y*=1-amount/len;}
   const pos=M.allowedPosition(player,{x:pred.x+offset.x,y:pred.y+offset.y},walls);
   return {...player,...pos};
  },
  commands(){return pending.slice();},
  stats(now){return {pending:pending.length,ack,ackMs:lastAckMs,ackAgeMs:lastAckAt===null?null:now-lastAckAt,overflow};}
 };
}
return {create,DT,MAX_PENDING};
});
