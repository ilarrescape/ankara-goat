const test=require('node:test');const assert=require('node:assert/strict');
const {createArena}=require('../src/engines/ironArenaEngine');
const participants=[{id:'a'},{id:'b'},{id:'c'},{id:'d'}];
test('motor independiente, arco limitado por errores propios',()=>{const a=createArena({participants:[{id:'a',errors:5},{id:'b',errors:0}],trivia:true});assert.deepEqual(a.snapshot().players.map(p=>p.goalWidth),[210,100]);const b=createArena({participants});assert.ok(b.snapshot().players.every(p=>p.goalWidth===100));});
test('entrada validada y movimiento por servidor',()=>{const a=createArena({participants});const before=a.snapshot().players[0];assert.equal(a.input('a',{kind:'target',x:450,y:355,seq:1}),true);assert.equal(a.input('a',{kind:'direction',x:100,y:0,seq:2}),false);assert.equal(a.input('a',{kind:'target',x:450,y:355,seq:1}),false);assert.equal(a.input('other',{kind:'target',x:450,y:355,seq:1}),false);for(let i=0;i<15;i++)a.step();const after=a.snapshot().players[0];assert.ok(Math.hypot(after.x-before.x,after.y-before.y)<=660*15/60+1);assert.notDeepEqual([after.x,after.y],[before.x,before.y]);});
test('abandono conserva orden de eliminación',()=>{const a=createArena({participants});a.abandon('d');a.abandon('c');a.abandon('b');assert.deepEqual(a.snapshot().result.map(p=>[p.id,p.position]),[['a',1],['b',2],['c',3],['d',4]]);});
test('tiempo sin power-ups, abandono inferior',()=>{const a=createArena({participants,mode:'timed',durationSeconds:2,powerUps:true});a.abandon('a');for(let i=0;i<120;i++)a.step();const r=a.snapshot();assert.equal(r.ended,true);assert.equal(r.star,null);assert.equal(r.result.at(-1).id,'a');assert.equal(r.result.at(-1).points,0);});
test('desconexión acumulada e inmovilidad',()=>{const a=createArena({participants,mode:'timed',durationSeconds:1000});a.setConnected('a',false);for(let i=0;i<1800;i++)a.step();a.setConnected('a',true);for(let i=0;i<60;i++)a.step();a.setConnected('a',false);for(let i=0;i<1800;i++)a.step();assert.equal(a.snapshot().players[0].abandoned,true);});
test('muerte súbita sin trivia ni estrellas',()=>{const a=createArena({participants,trivia:true,powerUps:true,mode:'sudden_death'});assert.ok(a.snapshot().players.every(p=>p.remainingLives===1&&p.goalWidth===100));assert.equal(a.snapshot().star,null);});
test('paquete visual autocontenido, compacto y aislado de la física',()=>{
 const a=createArena({participants,powerUps:true});
 for(let i=0;i<180;i++)a.step();
 const full=a.snapshot(),wire=a.networkSnapshot();
 assert.ok(Buffer.byteLength(JSON.stringify(wire))<Buffer.byteLength(JSON.stringify(full))*.7);
 assert.deepEqual(wire.walls.map(w=>w.owner),full.walls.map(w=>w.owner));
 assert.deepEqual(wire.stands.map(s=>s.segments),full.stands.map(s=>s.segments));
 assert.ok(wire.players.every((p,i)=>Math.abs(p.x-full.players[i].x)<=.0051&&p.poly.length===full.players[i].poly.length&&!('input' in p)&&!('lastSeq' in p)));
 wire.players[0].poly[0].x=-1;wire.stands.push({segments:[[99]]});
 assert.notEqual(a.snapshot().players[0].poly[0].x,-1);assert.deepEqual(a.snapshot().stands,[]);
 a.abandon('d');a.abandon('c');a.abandon('b');assert.deepEqual(a.networkSnapshot().result,a.snapshot().result);
});
test('neutralizar control conserva secuencia e inmoviliza sin desconexión',()=>{
 const a=createArena({participants});a.input('a',{kind:'target',x:450,y:355,seq:5});for(let i=0;i<10;i++)a.step();a.clearInput('a');const before=a.snapshot().players[0];for(let i=0;i<10;i++)a.step();const after=a.snapshot().players[0];assert.equal(after.x,before.x);assert.equal(after.y,before.y);assert.equal(after.connected,true);assert.equal(a.input('a',{kind:'target',x:450,y:355,seq:5}),false);assert.equal(a.input('a',{kind:'target',x:450,y:355,seq:6}),true);
});

test('sin tribunas, roturas ni escombros incluso con rebotes prolongados',()=>{const a=createArena({participants,mode:'timed',durationSeconds:300});for(let i=0;i<12000;i++){a.step();if(i%300===0){const s=a.networkSnapshot();assert.deepEqual(s.stands,[]);assert.deepEqual(s.fallingDebris,[]);assert.deepEqual(s.arenaDebris,[]);assert.ok(Number.isFinite(s.ball.x)&&Number.isFinite(s.ball.y));}}assert.ok(a.drainEvents().every(e=>e.type!=='shake')); /* No hay paquetes adicionales de tambaleo. */});

test('rebotes transportan dirección e intensidad visual sin eventos adicionales',()=>{
 const a=createArena({participants,mode:'timed',durationSeconds:300});let impacts=0;
 for(let i=0;i<6000;i++){a.step();for(const e of a.drainEvents()){
  assert.notEqual(e.type,'shake');
  if(e.type!=='impact')continue;impacts++;
  assert.ok(Number.isFinite(e.nx)&&Number.isFinite(e.ny)&&Math.abs(Math.hypot(e.nx,e.ny)-1)<.002);
  assert.ok(Number.isFinite(e.shakeSpeed)&&e.shakeSpeed>=0);
 }}assert.ok(impacts>0);
});
