'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createArena}=require('../src/engines/ironArenaEngine');
const {sweptCircleTime}=require('../src/engines/arenaCollision');
const {createTimeline,interpolate,fromState}=require('../public/ironarena/motion-timeline');
const pair=[{id:'a'},{id:'b'}];
const frame=(t,x,s=1)=>({t,e:t/60,s,d:0,a:1,z:0,b:[x,0,100,0],p:[[x+30,0,1,1,0,5,0]],k:[],star:null,r:null});
test('barrido continuo detecta contacto aunque la pelota ya haya cruzado la ficha al final',()=>{
 assert.equal(sweptCircleTime(-100,0,1000,0,30,.2),.07);
 assert.equal(sweptCircleTime(-100,31,1000,0,30,.2),null);
 assert.equal(sweptCircleTime(-100,0,1500,0,30,.1),70/1500);
 assert.equal(sweptCircleTime(-30,0,-100,0,30,.2),null);
 assert.equal(sweptCircleTime(-25,0,-100,0,30,.2),0);
});
test('motor: pelota dirigida al defensor rebota en contacto real, no lo atraviesa',()=>{
 const a=createArena({participants:pair,randomInteger:()=>750000});let impact=false;
 for(let i=0;i<180;i++){a.step();const events=a.drainEvents();if(events.some(e=>e.type==='impact'&&e.kind==='paddle')){const f=a.motionFrame();assert.ok(f.b[3]>0);assert.ok(f.k.length>0);assert.equal(f.p[0][4],0);impact=true;break;}}
 assert.ok(impact);
});
test('motor: fichas móviles no exceden velocidad máxima y no reciben NaN',()=>{
 for(const count of [2,3,4]){const players=Array.from({length:count},(_,i)=>({id:String(i)}));const a=createArena({participants:players,mode:'timed',durationSeconds:180,randomInteger:()=>750000});let prev=a.motionFrame();for(let i=0;i<2400;i++){
  if(i%30===0)for(let j=0;j<count;j++)a.input(String(j),{kind:'target',seq:i+1,x:450+Math.sin(i*.06+j)*420,y:355+Math.cos(i*.07+j)*420});
  a.step();const f=a.motionFrame();assert.ok(f.b.every(Number.isFinite));for(let j=0;j<count;j++)assert.ok(Math.hypot(f.p[j][0]-prev.p[j][0],f.p[j][1]-prev.p[j][1])<=11.03);prev=f;
 }}
});
test('timeline interpola ficha y pelota en el mismo instante, sin extrapolar',()=>{
 const a=frame(0,0),b=frame(1,10);const mid=interpolate(a,b,.5);assert.equal(mid.b[0],5);assert.equal(mid.p[0][0],35);
 const tl=createTimeline({delayTicks:1});tl.push([a,b,frame(2,20)],100);assert.equal(tl.sample(100).t,1);assert.equal(tl.sample(1000).t,2);
 tl.push([frame(1,10)],1100);assert.equal(tl.latest().t,2);
});
test('timeline respeta punto de impacto entre dos muestras y no interpola un saque',()=>{
 const a=frame(10,0),b=frame(11,0);b.k=[[.5,10,0]];assert.equal(interpolate(a,b,.25).b[0],5);assert.equal(interpolate(a,b,.5).b[0],10);assert.equal(interpolate(a,b,.75).b[0],5);
 const reset=frame(11,450,2);assert.equal(interpolate(a,reset,.9).b[0],0);assert.equal(interpolate(a,reset,1).b[0],450);
});
test('timeline no retrocede con llegada irregular ni anticipa eliminación',()=>{
 const tl=createTimeline({delayTicks:2});tl.push([frame(0,0),frame(1,1),frame(2,2),frame(3,3)],100);const first=tl.sample(110).t;tl.push([frame(4,4)],111);assert.ok(tl.sample(111).t>=first);const a=frame(5,5),b=frame(6,6);b.p[0][2]=0;assert.equal(interpolate(a,b,.5).p[0][2],1);assert.equal(interpolate(a,b,1).p[0][2],0);
});
test('paquete dinámico no repite geometría ni identidad y reconstruye estado inicial',()=>{
 const a=createArena({participants:[...pair,{id:'c'},{id:'d'}]});const initial=fromState(a.networkSnapshot());const motion=a.motionFrame();assert.deepEqual(initial.b,motion.b);assert.deepEqual(initial.p,motion.p);const full=Buffer.byteLength(JSON.stringify(a.networkSnapshot())),compact=Buffer.byteLength(JSON.stringify([motion,motion]));assert.ok(compact<full*.45,`${compact} vs ${full}`);assert.ok(!('walls' in motion)&&!('players' in motion));
});
test('pérdida de muestras con cambio de dirección no inventa trayectoria a través de ficha',()=>{
 const a=frame(10,10),b=frame(14,30);b.b[2]=-100;assert.equal(interpolate(a,b,.5).b[0],10);assert.equal(interpolate(a,b,1).b[0],30);
});
test('estrés: cuatro fichas concentradas en el centro no atraviesan la pelota, incluso en saques',()=>{
 let active=0;
 for(let run=0;run<12;run++){
  const players=Array.from({length:4},(_,i)=>({id:String(i)}));const a=createArena({participants:players,mode:'timed',durationSeconds:180,randomInteger:()=>((run*7919+12345)%1000000)});
  for(let i=0;i<3600;i++){
   if(i%5===0)for(let j=0;j<4;j++)a.input(String(j),{kind:'target',seq:i+1,x:450+Math.sin(i*.01+j+run)*40,y:355+Math.cos(i*.013+j+run)*40});
   a.step();const f=a.motionFrame();a.drainEvents();if(f.d===0)active++;
   for(const p of f.p)if(p[2])assert.ok(Math.hypot(p[0]-f.b[0],p[1]-f.b[1])>=29.7,`run ${run}, tick ${i}`);
  }
 }
 assert.ok(active>10000);
});
