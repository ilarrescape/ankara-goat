'use strict';
// Allow a small burst of normally spaced 60Hz controls arriving together due
// to network jitter. The engine still applies at most one control per tick.
function createInputRate({rate=90,burst=8}={}){
 let tokens=burst,last=null,lastNeutral=-Infinity;
 return function allow(now,neutral=false){
  if(last!==null)tokens=Math.min(burst,tokens+Math.max(0,now-last)*rate/1000);
  last=now;
  if(tokens<1){if(neutral&&now-lastNeutral>=100){lastNeutral=now;return true;}return false;}
  tokens--;if(neutral)lastNeutral=now;return true;
 };
}
module.exports={createInputRate};
