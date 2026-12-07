'use strict';
// Position-only traffic can be dropped under backpressure. Never separate an
// impact from the frame which establishes it: use one reliable emission.
function sendMotion(channel,frames,events=[]){
 if(!channel||!frames.length)return;
 if(frames.at(-1).z||events.length)channel.emit('frames',frames,events);
 else channel.volatile.emit('frames',frames);
}
module.exports={sendMotion};
