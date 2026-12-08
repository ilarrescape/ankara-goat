
'use strict';
const canvas=document.getElementById('game');let ctx=canvas.getContext('2d',{alpha:false});
const $=id=>document.getElementById(id);
// El archivo de textura se entrega fuera del HTML: avisar si se pierde la ruta.
$('court-art').addEventListener('error',()=>{
 const status=$('status');
 if(status)status.textContent='No se encontró la textura optimizada de IronArena. Verificá assets/img/base-online.webp.';
});
const C={x:450,y:355},R=345;
const BALL_R=9,STRIKER_R=21;
// Volvemos al esquema rectangular de las primeras versiones: un área prohibida
// centrada frente a cada arco, con profundidad fija y borde sutil de color.
const RECT_AREA_DEPTH=82;
const RECT_AREA_WIDTH_FACTOR=.62;
const verts=Array.from({length:8},(_,i)=>{let a=-Math.PI*5/8+i*Math.PI/4;return{x:C.x+R*Math.cos(a),y:C.y+R*Math.sin(a)};});
const walls=Array.from({length:8},(_,i)=>{let a=verts[i],b=verts[(i+1)%8],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};let nx=(C.x-mid.x),ny=(C.y-mid.y),nlen=Math.hypot(nx,ny);return{a,b,len,tx:dx/len,ty:dy/len,mid,nx:nx/nlen,ny:ny/nlen,owner:-1};});
// La caja en coordenadas locales s (paralela a la pared) y h (hacia el centro)
// es el ÚNICO origen de verdad para la pintura y el bloqueo de las fichas.
function getRectAreaForWall(w){
 const half=w.len*RECT_AREA_WIDTH_FACTOR/2;
 const depth=RECT_AREA_DEPTH;
 const local=(s,h)=>({x:w.mid.x+w.tx*s+w.nx*h,y:w.mid.y+w.ty*s+w.ny*h});
 return {
  half,depth,
  p1:local(-half,0),p2:local(half,0),
  p3:local(half,depth),p4:local(-half,depth),
  color:(w.owner>=0&&players[w.owner]?players[w.owner].color:'#68deff')
 };
}
let players=[],ball={x:C.x,y:C.y,vx:0,vy:0},playing=false,star=null,serveDelay=0,sparks=[],ballTrail=[],mouse={x:C.x,y:C.y,active:false},keys={},last=0;
// Audio: soundtrack provisto por el usuario + efectos arcade generados con Web Audio.
const musicElement=$('bg-music');
const audioState={context:null,sfxMaster:0.65,musicVolume:0.26,enabled:true,last:{wall:-Infinity,paddle:-Infinity,edge:-Infinity}};
// Decode the MP3 once. BufferSource nodes can be started repeatedly after a
// single user gesture; no separate autoplay permissions for four HTML audio voices.
let metalBuffer=null,metalLoading=null;
function loadMetal(ac){
 if(!metalLoading)metalLoading=fetch('/ironarena/assets/audio/metal.mp3').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.arrayBuffer();}).then(b=>ac.decodeAudioData(b)).then(b=>{metalBuffer=b;return b;}).catch(()=>{metalLoading=null;return null;});
 return metalLoading;
}
function playMetalImpact(kind,speed){
 const ac=audioState.context;
 if(!ac||ac.state!=='running'||!metalBuffer||audioState.sfxMaster<=0)return false;
 const now=ac.currentTime;
 if(now-(audioState.last[kind]??-Infinity)<.045)return true;
 audioState.last[kind]=now;
 const voice=ac.createBufferSource(),gain=ac.createGain();voice.buffer=metalBuffer;
 gain.gain.value=Math.min(1,audioState.sfxMaster*(.45+.55*clamp(speed/850,0,1)));
 voice.playbackRate.value=.94+.12*Math.random();voice.connect(gain);gain.connect(ac.destination);
 voice.onended=()=>{voice.disconnect();gain.disconnect();};voice.start();return true;
}
function refreshMusicUi(){
 const btn=$('music-toggle');
 btn.textContent=audioState.enabled?'♫ MÚSICA ON':'♫ MÚSICA OFF';
 btn.setAttribute('aria-pressed',String(audioState.enabled));
 musicElement.volume=audioState.enabled?audioState.musicVolume:0;
}
function ensureAudioContext(){
 const Constructor=window.AudioContext||window.webkitAudioContext;
 if(!Constructor)return null;
 if(!audioState.context){try{audioState.context=new Constructor();}catch(e){return null;}}
 if(audioState.context.state!=='running')audioState.context.resume().catch(()=>{});
 if(!metalBuffer)loadMetal(audioState.context);
 return audioState.context;
}
function startGameAudio(){
 const ac=ensureAudioContext();
 if(ac){const ready=ac.state==='running'?Promise.resolve():ac.resume();ready.then(()=>{if(ac.state==='running'){$('activate-audio').textContent='Audio activo';$('audio-info').textContent='Efectos de metal activos; música y rebotes tienen volumen independiente.';}}).catch(()=>{$('audio-info').textContent='Tocá Activar audio para permitir los sonidos.';});}
 if(audioState.enabled){musicElement.volume=audioState.musicVolume;if(musicElement.paused)musicElement.play().catch(()=>{});}
}
function playBounceSound(kind,impactSpeed){
 if((kind==='wall'||kind==='edge'||kind==='paddle')&&playMetalImpact(kind,impactSpeed))return;
 // Synthesized metallic fallback while the MP3 loads or if decoding fails.
 const ac=audioState.context;
 if(!ac||ac.state!=='running'||audioState.sfxMaster<=0)return;
 const now=ac.currentTime;
 const previous=audioState.last[kind]??-Infinity;
 const minInterval=.05;
 if(now-previous<minInterval)return;
 audioState.last[kind]=now;
 const power=clamp(impactSpeed/950,0,1);
 const paddle=kind==='paddle';
 const amp=audioState.sfxMaster*(paddle?0.19:0.17)*(0.65+0.35*power);
 const base=paddle?390:260;
 const pitch=base+power*(240);
 const duration=paddle?0.19:0.165;
 const gain=ac.createGain();
 gain.gain.setValueAtTime(0.0001,now);
 gain.gain.exponentialRampToValueAtTime(Math.max(0.0001,amp),now+0.008);
 gain.gain.exponentialRampToValueAtTime(0.0001,now+duration);
 gain.connect(ac.destination);
 const osc=ac.createOscillator();
 osc.type=paddle?'square':'triangle';
 osc.frequency.setValueAtTime(pitch*(paddle?1.85:1.43),now);
 osc.frequency.exponentialRampToValueAtTime(Math.max(50,pitch*.72),now+duration*.83);
 osc.connect(gain);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(now);osc.stop(now+duration+.015);
 // Segundo armónico corto: un 'clac' metálico de flipper, más suave en restos.
 {
  const metallic=ac.createOscillator(),g=ac.createGain();
  metallic.type='sine';metallic.frequency.setValueAtTime(pitch*3,now);
  metallic.frequency.exponentialRampToValueAtTime(pitch*1.4,now+0.07);
  g.gain.setValueAtTime(amp*.36,now);
  g.gain.exponentialRampToValueAtTime(.0001,now+.075);
  metallic.connect(g);g.connect(ac.destination);metallic.onended=()=>{metallic.disconnect();g.disconnect();};metallic.start(now);metallic.stop(now+.085);
 }
}
$('music-toggle').addEventListener('click',()=>{
 audioState.enabled=!audioState.enabled;
 if(audioState.enabled)startGameAudio(); else musicElement.pause();
 refreshMusicUi();
});
$('music-volume').addEventListener('input',e=>{audioState.musicVolume=Number(e.target.value)/100;refreshMusicUi();});
$('sfx-volume').addEventListener('input',e=>{audioState.sfxMaster=Number(e.target.value)/100;ensureAudioContext();});
refreshMusicUi();
function updateScore(){const target=$('scoreboard');target.replaceChildren();for(const p of players){const row=document.createElement('div');row.className='score-row';row.style.opacity=p.alive?1:.42;const av=document.createElement('div');av.className='avatar';av.style.background=p.color;av.textContent=p.crest||p.id+1;const details=document.createElement('div');const name=document.createElement('div');name.className='scname';name.textContent=p.label+(p.identity===onlineMe?' · VOS':'')+(p.alive?'':' · ELIMINADO')+(p.connected===false?' · DESCONECTADO':'');const meta=document.createElement('div');meta.className='scmeta';meta.textContent='Arco '+p.goalWidth+' u'+(onlineMode==='timed'?'':' · '+p.remainingLives+' vidas');details.append(name,meta);const count=document.createElement('div');count.className='scorecount';count.style.color=p.color;count.textContent=p.goals;row.append(av,details,count);target.append(row);}}
function setStatus(t){$('status').textContent=t;}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function updateBallTrail(dt=.016){
 const speed=Math.hypot(ball.vx,ball.vy);
 const tailMax=clamp(8+Math.round(speed/70),10,22);
 ballTrail.push({x:ball.x,y:ball.y,speed});
 if(ballTrail.length>tailMax)ballTrail.splice(0,ballTrail.length-tailMax);
}
function fadeBallTrail(){if(ballTrail.length>0)ballTrail.shift();}

function spawnImpactSparks(x,y,nx,ny,speed,isPaddle=false){
 const count=Math.min(24,Math.max(8,Math.round(speed/64)));
 for(let i=0;i<count;i++){
  const angle=Math.atan2(ny,nx)+(Math.random()-.5)*2.45;
  const vel=(70+Math.random()*160)*(0.65+Math.min(speed,1050)/1050);
  const life=.18+Math.random()*.30;
  sparks.push({x,y,z:isPaddle?28:20,vx:Math.cos(angle)*vel,vy:Math.sin(angle)*vel,vz:25+Math.random()*90,life,maxLife:life,size:1+Math.random()*2.2,color:Math.random()<.68?'#ffd88b':'#fff7dc'});
 }
 const cap=lowFx()?48:110;if(sparks.length>cap)sparks.splice(0,sparks.length-cap);
}
function updateSparks(dt){
 for(const sp of sparks){sp.x+=sp.vx*dt;sp.y+=sp.vy*dt;sp.z=Math.max(3,sp.z+sp.vz*dt);sp.vz-=340*dt;sp.vx*=Math.max(0,1-1.9*dt);sp.vy*=Math.max(0,1-1.9*dt);sp.life-=dt;}
 sparks=sparks.filter(sp=>sp.life>0);
}
function drawImpactSparks(){
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 for(const sp of sparks){
  const q=proj(sp.x,sp.y,sp.z),tail=proj(sp.x-sp.vx*.018,sp.y-sp.vy*.018,Math.max(0,sp.z-sp.vz*.018));
  ctx.globalAlpha=Math.min(1,sp.life/.15)*(.45+.55*sp.life/sp.maxLife);
  ctx.strokeStyle=sp.color;ctx.lineWidth=sp.size;ctx.shadowColor='#ffae48';ctx.shadowBlur=lowFx()?0:5;
  ctx.beginPath();ctx.moveTo(tail.x,tail.y);ctx.lineTo(q.x,q.y);ctx.stroke();
 }
 ctx.restore();
}
// --- Renderizador de escenario 3D ortográfico (sin descargas ni librerías) ---
// Los objetos tienen altura, volumen y caras propias; la física sigue siendo plana para mantener el Pong preciso.
// Cámara orbital sobre el tablero: azimut, inclinación, zoom y desplazamiento.
// La física permanece en coordenadas de la arena, independiente de la cámara.
// Cámara elástica: el usuario mueve un objetivo y el renderizado lo persigue con amortiguación.
// Los controles no alteran la vista de golpe ni interfieren con mouse/dedo sobre el tablero.
const CAMERA_DEFAULT={yaw:0,pitch:Math.acos(.70),zoom:1.13,panX:0,panY:0};
const CAMERA={...CAMERA_DEFAULT};
const CAMERA_TARGET={...CAMERA_DEFAULT};
const CAMERA_VELOCITY={yaw:0,pitch:0,zoom:0,panX:0,panY:0};
const CAMERA_STORAGE_KEY='ankarag-octa-camera-online-v32';
const CAMERA_KEYS=Object.keys(CAMERA_DEFAULT);
const CAMERA_SPRING=76,CAMERA_DAMPING=17.5;
let activeCameraPress=null;
function loadCameraPreference(){
 try{
  const saved=JSON.parse(localStorage.getItem(CAMERA_STORAGE_KEY)||'null');
  if(!saved)return;
  for(const k of CAMERA_KEYS)if(Number.isFinite(saved[k]))CAMERA_TARGET[k]=saved[k];
  CAMERA_TARGET.pitch=clamp(CAMERA_TARGET.pitch,.10,1.30);
  CAMERA_TARGET.zoom=clamp(CAMERA_TARGET.zoom,.50,1.75);
  CAMERA_TARGET.panX=clamp(CAMERA_TARGET.panX,-330,330);
  CAMERA_TARGET.panY=clamp(CAMERA_TARGET.panY,-260,260);
  Object.assign(CAMERA,CAMERA_TARGET);
 }catch(_err){} // file:// y navegadores sin almacenamiento siguen funcionando.
}
function saveCameraPreference(){try{localStorage.setItem(CAMERA_STORAGE_KEY,JSON.stringify(CAMERA_TARGET));}catch(_err){}}
function camChange(action,amount=1){
 const t=CAMERA_TARGET;
 switch(action){
  case 'cam-left':t.yaw-=Math.PI/10*amount;break;
  case 'cam-right':t.yaw+=Math.PI/10*amount;break;
  case 'cam-up':t.pitch=clamp(t.pitch-.12*amount,.10,1.30);break;
  case 'cam-down':t.pitch=clamp(t.pitch+.12*amount,.10,1.30);break;
  case 'cam-plus':t.zoom=clamp(t.zoom*Math.exp(.145*amount),.50,1.75);break;
  case 'cam-minus':t.zoom=clamp(t.zoom*Math.exp(-.145*amount),.50,1.75);break;
  case 'cam-pan-left':t.panX=clamp(t.panX-32*amount,-330,330);break;
  case 'cam-pan-right':t.panX=clamp(t.panX+32*amount,-330,330);break;
  case 'cam-pan-up':t.panY=clamp(t.panY-32*amount,-260,260);break;
  case 'cam-pan-down':t.panY=clamp(t.panY+32*amount,-260,260);break;
 }
}
function camPreset(preset){
 const values=preset==='cam-preset-top' ? {yaw:0,pitch:.13,zoom:.94,panX:0,panY:0}
 : preset==='cam-preset-low' ? {yaw:-.20,pitch:1.14,zoom:.95,panX:0,panY:0} : {...CAMERA_DEFAULT};
 Object.assign(CAMERA_TARGET,values);
 saveCameraPreference();
}
function updateCamera(dt){
 if(activeCameraPress&&performance.now()-activeCameraPress.started>260){
  // Un toque da un paso exacto; una pulsación mantenida mueve continuamente.
  camChange(activeCameraPress.action,dt*2.6);
 }
 const step=Math.min(.040,dt);
 for(const key of CAMERA_KEYS){
  const error=CAMERA_TARGET[key]-CAMERA[key];
  CAMERA_VELOCITY[key]+=(CAMERA_SPRING*error-CAMERA_DAMPING*CAMERA_VELOCITY[key])*step;
  CAMERA[key]+=CAMERA_VELOCITY[key]*step;
  if(Math.abs(error)<.00008&&Math.abs(CAMERA_VELOCITY[key])<.0003){CAMERA[key]=CAMERA_TARGET[key];CAMERA_VELOCITY[key]=0;}
 }
 camReadout();
}
loadCameraPreference();
// Tambaleo visual desacoplado de la física: el piso gira unos grados sobre
// su centro y se amortigua progresivamente. No mueve fichas ni arcos reales.
const SHAKE={energy:0,age:0,dirX:0,dirY:0,offsetX:0,offsetY:0,tiltX:0,tiltY:0};
const REDUCED_MOTION=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function triggerPlatformShake(impactSpeed,nx,ny){
 if(!Number.isFinite(impactSpeed)||impactSpeed<=0)return;
 const power=clamp(impactSpeed/850,0,1);
 const amplitude=(.19+.81*Math.pow(power,.78))*(REDUCED_MOTION?.23:1);
 SHAKE.energy=clamp(Math.max(SHAKE.energy*.7,amplitude)*1.02,0,1);
 const mag=Math.hypot(nx,ny)||1;
 SHAKE.dirX=nx/mag;SHAKE.dirY=ny/mag;
 SHAKE.age=0;
}
function updatePlatformShake(dt){
 if(SHAKE.energy<.003){SHAKE.energy=0;SHAKE.offsetX=SHAKE.offsetY=SHAKE.tiltX=SHAKE.tiltY=0;return;}
 SHAKE.age+=dt;
 SHAKE.energy*=Math.exp(-4.1*dt);
 const oscillation=Math.sin(SHAKE.age*29)*SHAKE.energy;
 const sideOscillation=Math.sin(SHAKE.age*35)*SHAKE.energy;
 SHAKE.offsetX=SHAKE.dirX*15*oscillation+SHAKE.dirY*3*sideOscillation;
 SHAKE.offsetY=SHAKE.dirY*11*oscillation-SHAKE.dirX*2.4*sideOscillation;
 SHAKE.tiltX=SHAKE.dirX*.075*oscillation;
 SHAKE.tiltY=SHAKE.dirY*.075*oscillation;
}
const VIEW={get cy(){return 385+CAMERA.panY},get squash(){return Math.cos(CAMERA.pitch)*1.08*CAMERA.zoom},get height(){return Math.sin(CAMERA.pitch)*1.50*CAMERA.zoom}};
function proj(x,y,h=0){
 const dx=x-C.x,dy=y-C.y,c=Math.cos(CAMERA.yaw),s=Math.sin(CAMERA.yaw);
 const tiltedHeight=h+dx*SHAKE.tiltX+dy*SHAKE.tiltY;
 return{x:450+CAMERA.panX+(dx*c-dy*s)*1.08*CAMERA.zoom+SHAKE.offsetX,
        y:VIEW.cy+(dx*s+dy*c)*VIEW.squash-tiltedHeight*VIEW.height+SHAKE.offsetY};
}
function unproject(sx,sy){
 // Inversa de la proyección del piso inclinado: el mouse apunta al lugar correcto incluso durante un temblor.
 const c=Math.cos(CAMERA.yaw),s=Math.sin(CAMERA.yaw),sxScale=1.08*CAMERA.zoom;
 const a=c*sxScale,b=-s*sxScale,d=s*VIEW.squash-SHAKE.tiltX*VIEW.height,e=c*VIEW.squash-SHAKE.tiltY*VIEW.height;
 const x=sx-450-CAMERA.panX-SHAKE.offsetX,y=sy-VIEW.cy-SHAKE.offsetY;
 const det=a*e-b*d;
 if(Math.abs(det)<1e-7)return{x:C.x,y:C.y};
 return{x:C.x+(x*e-b*y)/det,y:C.y+(a*y-d*x)/det};
}
function camReadout(){const e=$('cam-readout'),v=`${Math.round(CAMERA.yaw*180/Math.PI)}° · ${CAMERA.zoom.toFixed(2)}×`;if(e&&e.textContent!==v)e.textContent=v;}
function restoreCam(){Object.assign(CAMERA_TARGET,CAMERA_DEFAULT);saveCameraPreference();}
function worldPath(points,h=0){ctx.beginPath();points.forEach((v,i)=>{const q=proj(v.x,v.y,h);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.closePath();}
function polyFill(points,h,color,alpha=1){ctx.save();ctx.globalAlpha=alpha;worldPath(points,h);ctx.fillStyle=color;ctx.fill();ctx.restore();}
function polyStroke3(points,h,color,width=2,glow=0,alpha=1){ctx.save();ctx.globalAlpha=alpha;worldPath(points,h);ctx.lineWidth=width;ctx.strokeStyle=color;if(glow){ctx.shadowBlur=lowFx()?0:glow;ctx.shadowColor=color;}ctx.stroke();ctx.restore();}
// Líneas divisorias BLANCAS de verdad: se renderizan en cada frame, después del piso.
// Los rayos llegan exactamente hasta la pared octogonal y funcionan al girar la cámara.
function rayHitOctagon(angle){
 const d={x:Math.cos(angle),y:Math.sin(angle)};
 let best=Infinity;
 for(let i=0;i<verts.length;i++){
  const a=verts[i],b=verts[(i+1)%verts.length];
  const e={x:b.x-a.x,y:b.y-a.y},rel={x:a.x-C.x,y:a.y-C.y};
  const den=d.x*e.y-d.y*e.x;
  if(Math.abs(den)<1e-8)continue;
  const t=(rel.x*e.y-rel.y*e.x)/den;
  const u=(rel.x*d.y-rel.y*d.x)/den;
  if(t>0&&u>=-1e-6&&u<=1+1e-6)best=Math.min(best,t);
 }
 return{x:C.x+d.x*(Number.isFinite(best)?best:R),y:C.y+d.y*(Number.isFinite(best)?best:R)};
}
function drawSectorGuides(){
 const unique=[];
 for(const p of players){
  for(const a of [p.start,p.end]){
   const t=((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
   if(!unique.some(v=>Math.abs(Math.atan2(Math.sin(v-t),Math.cos(v-t)))<.01))unique.push(t);
  }
 }
 // Mismas divisiones angulares, pero en trazos segmentados como la pintura
 // del piso. Núcleo 20% más fino (2.8 -> 2.24 px), menor brillo y transparencia.
 function dashedNeon(from,to,h,width,alpha,glow){
  const a=proj(from.x,from.y,h),b=proj(to.x,to.y,h);
  ctx.save();
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
  ctx.setLineDash([14,11]);
  ctx.lineCap='butt';ctx.lineWidth=width;
  ctx.strokeStyle='#ffffff';ctx.globalAlpha=alpha;
  if(glow&&!lowFx()){ctx.shadowColor='#d6f7ff';ctx.shadowBlur=glow;}
  ctx.stroke();ctx.restore();
 }
 for(const angle of unique){
  const edge=rayHitOctagon(angle);
  dashedNeon(C,edge,7,12,.12,13);
  dashedNeon(C,edge,8,4.8,.25,8);
  dashedNeon(C,edge,9,2.24,.62,4);
 }
 circle3(C.x,C.y,2.3,10,'rgba(255,255,255,.56)',null,1,6);
}

function line3(a,b,h,color,width=2,glow=0){const v=proj(a.x,a.y,h),w=proj(b.x,b.y,h);ctx.save();ctx.beginPath();ctx.moveTo(v.x,v.y);ctx.lineTo(w.x,w.y);ctx.lineWidth=width;ctx.strokeStyle=color;if(glow){ctx.shadowBlur=lowFx()?0:glow;ctx.shadowColor=color;}ctx.stroke();ctx.restore();}
function drawEmbeddedCourtTexture(){
 // Textura de imagen ORIGINAL sobre el piso, alineada exactamente al octógono.
 // No es un fondo de pantalla: gira, se inclina y se tambalea junto al tablero.
 const img=textureForDrawing();
 if(!img)return false;
 const cosYaw=Math.cos(CAMERA.yaw),sinYaw=Math.sin(CAMERA.yaw);
 const sx=1.08*CAMERA.zoom;
 // A diferencia de la versión anterior, incorporar también la inclinación del tambaleo.
 const a=cosYaw*sx, b=sinYaw*VIEW.squash-SHAKE.tiltX*VIEW.height;
 const c=-sinYaw*sx, d=cosYaw*VIEW.squash-SHAKE.tiltY*VIEW.height;
 const e=450+CAMERA.panX-C.x*a-C.y*c+SHAKE.offsetX;
 const f=VIEW.cy-C.x*b-C.y*d+SHAKE.offsetY;
 // El arte original es cuadrado y su octágono toca los 4 bordes del cuadrado.
 // La geometría del juego tiene un radio a VÉRTICES R; su caja cuadrada tiene
 // semilado R*cos(pi/8), no R. Así se alinean las áreas sin deformar el arte.
 const imgHalf=R*Math.cos(Math.PI/8);
 ctx.save();
 worldPath(verts);
 ctx.clip();
 ctx.transform(a,b,c,d,e,f);
 ctx.globalAlpha=1;
 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='low';
 ctx.drawImage(img,C.x-imgHalf,C.y-imgHalf,imgHalf*2,imgHalf*2);
 ctx.restore();
 return true;
}
function tube3(a,b,color,width=7,height=30){
 const top=[{x:a.x,y:a.y},{x:b.x,y:b.y}];
 const p0=proj(a.x,a.y,0),p1=proj(b.x,b.y,0),t0=proj(a.x,a.y,height),t1=proj(b.x,b.y,height);
 ctx.save();ctx.beginPath();ctx.moveTo(p0.x,p0.y);ctx.lineTo(p1.x,p1.y);ctx.lineTo(t1.x,t1.y);ctx.lineTo(t0.x,t0.y);ctx.closePath();ctx.fillStyle='#071322';ctx.fill();ctx.strokeStyle=color;ctx.globalAlpha=.42;ctx.lineWidth=1;ctx.stroke();ctx.restore();
 line3(top[0],top[1],height,color,width,18);line3(top[0],top[1],2,color,2,5);
}
function circle3(x,y,r,h,color,stroke,width=1,light=0){const q=proj(x,y,h);ctx.save();ctx.beginPath();ctx.ellipse(q.x,q.y,r*1.08*CAMERA.zoom,r*VIEW.squash,0,0,Math.PI*2);ctx.fillStyle=color;if(light){ctx.shadowColor=color;ctx.shadowBlur=lowFx()?0:light;}ctx.fill();if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}ctx.restore();}
function cylinder3(x,y,r,height,color,core){
 const b=proj(x,y,0),top=proj(x,y,height),rx=r*1.08*CAMERA.zoom,ry=r*VIEW.squash;
 ctx.save();ctx.beginPath();ctx.ellipse(b.x,b.y,rx,ry,0,0,Math.PI);ctx.lineTo(top.x-rx,top.y);ctx.ellipse(top.x,top.y,rx,ry,0,Math.PI,0,true);ctx.closePath();const g=ctx.createLinearGradient(b.x-rx,0,b.x+rx,0);g.addColorStop(0,'#071526');g.addColorStop(.5,'#19334f');g.addColorStop(1,'#06101c');ctx.fillStyle=g;ctx.fill();ctx.restore();
 circle3(x,y,r,height,'#071625',color,4,15);circle3(x,y,r*.70,height+1,core,null,1,13);circle3(x,y,r*.43,height+3,'#102033',null,1,0);
}
function drawPlayerAreas(){
 // Pintar exactamente los mismos rectángulos usados en keepOutsideMarkedAreas.
 // Se dibuja una por cada arco asignado a un jugador.
 for(const w of walls){
  if(w.owner<0)continue;
  const area=getRectAreaForWall(w);
  const poly=[area.p1,area.p2,area.p3,area.p4];
  polyFill(poly,2,area.color,.075);
  polyStroke3(poly,5,area.color,1.6,8,.37);
  // Trazo delantero algo más visible que los laterales, sin luces invasivas.
  line3(area.p4,area.p3,8,area.color,1.7,7);
 }
}
function drawBackdrop(){
 const bg=ctx.createLinearGradient(0,0,0,710);bg.addColorStop(0,'#050505');bg.addColorStop(.58,'#090909');bg.addColorStop(1,'#020202');ctx.fillStyle=bg;ctx.fillRect(0,0,900,710);
 // Plataforma exterior elevada con zócalo y cara frontal metálica.
 polyFill(verts, -30,'#080808');for(let i=0;i<8;i++){const a=verts[i],b=verts[(i+1)%8],q0=proj(a.x,a.y,-30),q1=proj(b.x,b.y,-30),t0=proj(a.x,a.y,0),t1=proj(b.x,b.y,0);ctx.beginPath();ctx.moveTo(q0.x,q0.y);ctx.lineTo(q1.x,q1.y);ctx.lineTo(t1.x,t1.y);ctx.lineTo(t0.x,t0.y);ctx.closePath();ctx.fillStyle=i%2?'#141414':'#0d0d0d';ctx.fill();line3(a,b,-28,'#000000',1);}
 polyFill(verts,0,'#181818');
 const applied=drawEmbeddedCourtTexture();
 if(!applied){
  const grd=ctx.createLinearGradient(0,160,0,640);grd.addColorStop(0,'#16354b');grd.addColorStop(.54,'#0a2136');grd.addColorStop(1,'#071425');polyFill(verts,0,grd);
 }
 drawPlayerAreas();
 for(const p of players){if(!p.alive)continue;polyFill(p.poly,2,p.color,.028);}
}
function drawWalls(){
 // Cara trasera primero, del fondo hacia la cámara, para dar profundidad real a las barreras.
 const ordered=[...walls].sort((a,b)=>proj(a.mid.x,a.mid.y).y-proj(b.mid.x,b.mid.y).y);
 for(const w of ordered){const p=w.owner>=0?players[w.owner]:null;const active=p&&p.alive;
  if(!active){tube3(w.a,w.b,'#ff9c42',7,38);for(let t=13;t<w.len-5;t+=25){let at={x:w.a.x+w.tx*t,y:w.a.y+w.ty*t};circle3(at.x,at.y,4,42,'#ffce78',null,1,6);}continue;}
  const size=p.goalWidth,solid=Math.max(0,(w.len-size)/2);
  // Arco oscuro en el suelo, con postes laterales luminosos.
  let l={x:w.mid.x-w.tx*size/2,y:w.mid.y-w.ty*size/2},r={x:w.mid.x+w.tx*size/2,y:w.mid.y+w.ty*size/2};
  polyFill([l,r,{x:r.x-w.nx*18,y:r.y-w.ny*18},{x:l.x-w.nx*18,y:l.y-w.ny*18}],2,'#01070e',.92);
  if(solid>1){let l0={x:w.a.x+w.tx*solid,y:w.a.y+w.ty*solid},r0={x:w.b.x-w.tx*solid,y:w.b.y-w.ty*solid};tube3(w.a,l0,p.color,7,34);tube3(r0,w.b,p.color,7,34);}
  cylinder3(l.x,l.y,5,42,p.color,p.color);cylinder3(r.x,r.y,5,42,p.color,p.color);
  line3(l,r,2,p.color,3,10);
  // La prohibición de movimiento la calculan los rectángulos visibles en drawPlayerAreas().
 }
}
const paddleSprites=new Map();let spriteCamera='';
function drawPaddle(p){
 if(!lowFx()){cylinder3(p.x,p.y,STRIKER_R,28,p.color,p.color);return;}
 const key=CAMERA.pitch.toFixed(4)+'|'+CAMERA.zoom.toFixed(4);
 if(key!==spriteCamera){spriteCamera=key;paddleSprites.clear();}
 let sprite=paddleSprites.get(p.color);
 if(!sprite){
  const image=document.createElement('canvas');image.width=128;image.height=144;
  const screen=ctx;ctx=image.getContext('2d');const origin=proj(C.x,C.y,0);
  ctx.translate(64-origin.x,105-origin.y);
  try{cylinder3(C.x,C.y,STRIKER_R,28,p.color,p.color);}finally{ctx=screen;}
  sprite=image;paddleSprites.set(p.color,sprite);
 }
 const q=proj(p.x,p.y,0);ctx.drawImage(sprite,q.x-64,q.y-105);
}
let ballSprite;
function drawLowBall(b){
 if(!ballSprite){ballSprite=document.createElement('canvas');ballSprite.width=36;ballSprite.height=36;const c=ballSprite.getContext('2d');
  const g=c.createRadialGradient(13,12,1,18,18,13);g.addColorStop(0,'#ffffff');g.addColorStop(.35,'#d4e9ee');g.addColorStop(.7,'#526975');g.addColorStop(1,'#17232c');
  c.fillStyle='#a4ff344d';c.beginPath();c.arc(18,18,15,0,Math.PI*2);c.fill();c.fillStyle=g;c.beginPath();c.arc(18,18,12,0,Math.PI*2);c.fill();c.strokeStyle='#d7ff8d';c.lineWidth=1.2;c.stroke();}
 ctx.drawImage(ballSprite,b.x-18,b.y-18);
}
function drawZoneLabels(){
 // Etiquetas fijas: forman parte del fondo cacheado.
 for(const p of players){if(!p.alive)continue;const w=walls[p.owned[0]],q={x:w.mid.x+w.nx*105,y:w.mid.y+w.ny*105},k=proj(q.x,q.y,2);ctx.save();ctx.textAlign='center';ctx.font='900 12px system-ui';ctx.fillStyle=p.color;ctx.globalAlpha=.8;ctx.shadowColor=p.color;ctx.shadowBlur=0;ctx.fillText(p.identity===onlineMe?'TU ZONA':p.label,k.x,k.y);ctx.restore();}
}
function drawSceneObjects(){
 const now=performance.now();
 if(star){const v=proj(star.x,star.y,43+Math.sin(now/220)*7);ctx.save();ctx.translate(v.x,v.y);ctx.rotate(now/720);ctx.shadowColor='#ffdb64';ctx.shadowBlur=lowFx()?0:14;ctx.fillStyle='#ffe17a';ctx.strokeStyle='#fff4cf';ctx.lineWidth=2;ctx.beginPath();for(let j=0;j<10;j++){let a=j*Math.PI/5-Math.PI/2,rr=j%2?9:23;j?ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();circle3(star.x,star.y,20,1,'#ffc85122',null,1,0);}
 // Ordenar por profundidad permite dibujar bien los drones entre sí.
 for(const p of (visualPlayers||players).filter(p=>p.alive).sort((a,b)=>proj(a.x,a.y).y-proj(b.x,b.y).y)){
  circle3(p.x+5,p.y+7,STRIKER_R+4,2,'#00000055',null,1,0);
  drawPaddle(p);
  const q=proj(p.x,p.y,32);ctx.save();ctx.font='900 15px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#e9fbff';ctx.shadowColor=p.color;ctx.shadowBlur=0;const im=crestImage(p.crestUrl);if(im?.complete&&im.naturalWidth){ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,13,0,Math.PI*2);ctx.clip();ctx.drawImage(im,q.x-13,q.y-13,26,26);ctx.restore();}else ctx.fillText(p.crest||String(p.id+1),q.x,q.y);ctx.restore();
 }
 const speed=Math.hypot(ball.vx,ball.vy);
 if(ballTrail.length>1&&lowFx()){
  const a=proj(ballTrail[0].x,ballTrail[0].y,22),b=proj(ballTrail[ballTrail.length-1].x,ballTrail[ballTrail.length-1].y,22);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(a.x,a.y);for(const pt of ballTrail.slice(1)){const q=proj(pt.x,pt.y,22);ctx.lineTo(q.x,q.y);}const fade=ctx.createLinearGradient(a.x,a.y,b.x+.001,b.y+.001);fade.addColorStop(0,'#baff4300');fade.addColorStop(1,'#baff4399');ctx.strokeStyle=fade;ctx.lineWidth=4;ctx.stroke();ctx.restore();
 }else if(ballTrail.length>1){
  ctx.save();
  ctx.lineCap='round'; ctx.lineJoin='round';
  for(let i=1;i<ballTrail.length;i++){
   const prev=ballTrail[i-1],curr=ballTrail[i];
   const a=proj(prev.x,prev.y,22),bSeg=proj(curr.x,curr.y,22);
   const t=i/(ballTrail.length-1);
   ctx.beginPath();
   ctx.moveTo(a.x,a.y); ctx.lineTo(bSeg.x,bSeg.y);
   const alpha=.05+.42*t;
   ctx.strokeStyle=`rgba(186,255,67,${alpha})`;
   ctx.lineWidth=2.5+4.8*t;
   ctx.shadowColor='rgba(186,255,67,.95)';
   ctx.shadowBlur=lowFx()?0:6+10*t;
   ctx.stroke();
  }
  ctx.restore();
 }
 // Esfera metálica: sombras de acero, franjas de reflexión especular y brillo de borde.
 // El halo y la estela verde fluorescente permanecen independientes del material.
 const b=proj(ball.x,ball.y,24);
 circle3(ball.x,ball.y,BALL_R*1.8,3,'#bafc4c23',null,1,0);
 if(lowFx()){drawLowBall(b);}else{
 ctx.save();ctx.shadowColor='#a9ff44';ctx.shadowBlur=lowFx()?0:14+Math.min(8,speed/75);
 ctx.fillStyle='rgba(164,255,52,.35)';ctx.beginPath();ctx.arc(b.x,b.y,15,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.save();
 const chrome=ctx.createLinearGradient(b.x-12,b.y-12,b.x+12,b.y+13);
 chrome.addColorStop(0,'#f8feff');chrome.addColorStop(.16,'#b9d2da');chrome.addColorStop(.31,'#283c4c');
 chrome.addColorStop(.49,'#e8f6fd');chrome.addColorStop(.58,'#788c9a');chrome.addColorStop(.79,'#1b2837');chrome.addColorStop(1,'#070d18');
 ctx.beginPath();ctx.arc(b.x,b.y,12,0,Math.PI*2);ctx.fillStyle=chrome;ctx.fill();
 ctx.save();ctx.clip();
 const reflection=ctx.createLinearGradient(b.x-11,b.y-6,b.x+10,b.y+6);
 reflection.addColorStop(0,'rgba(255,255,255,.04)');reflection.addColorStop(.25,'rgba(255,255,255,.9)');reflection.addColorStop(.42,'rgba(255,255,255,.07)');reflection.addColorStop(.7,'rgba(211,238,255,.66)');reflection.addColorStop(1,'rgba(255,255,255,0)');
 ctx.translate(b.x,b.y);ctx.rotate(-.35);ctx.fillStyle=reflection;ctx.fillRect(-11,-4,22,6);ctx.restore();
 ctx.lineWidth=1.3;ctx.strokeStyle='#d7ff8d';ctx.shadowColor='#bfff46';ctx.shadowBlur=lowFx()?0:9;ctx.stroke();
 ctx.beginPath();ctx.ellipse(b.x-4,b.y-6,3.5,1.9,-.5,0,Math.PI*2);ctx.fillStyle='rgba(255,255,255,.95)';ctx.fill();
 ctx.restore();
 }
 if(!lowFx())drawImpactSparks();
 if(serveDelay>0&&playing){ctx.textAlign='center';ctx.font='900 51px system-ui';ctx.fillStyle='#defeff';ctx.shadowColor='#21d9ff';ctx.shadowBlur=lowFx()?0:22;ctx.fillText('¡GO!',450,290);ctx.shadowBlur=0;}
}
// Render estático en caché: campo, paredes y sectores; los impactos no invalidan la caché.
const staticCanvas=document.createElement('canvas');staticCanvas.width=900;staticCanvas.height=710;
const staticCtx=staticCanvas.getContext('2d',{alpha:false});
let staticKey='',geometryKey='',texture=null,quality=localStorage.getItem('ironarena_render_quality_v32')||'low';
let frameAvg=16.7,slowFrames=0,fastFrames=0,autoLow=false,lastFrameStats=0;
let renderLow=true;function lowFx(){return renderLow;}
function textureForDrawing(){const img=$('court-art');if(!img.complete||!img.naturalWidth)return null;if(!texture){texture=document.createElement('canvas');const scale=Math.min(1,896/Math.max(img.naturalWidth,img.naturalHeight));texture.width=Math.max(1,Math.round(img.naturalWidth*scale));texture.height=Math.max(1,Math.round(img.naturalHeight*scale));texture.getContext('2d').drawImage(img,0,0,texture.width,texture.height);staticKey='';}return texture;}
// Transformación ligera de la imagen completa de la arena. Se aplica tanto al
// fondo cacheado como a las fichas, sin alterar el HUD, la física ni los controles.
function takePlatformTransform(){
 const x=450+CAMERA.panX,y=VIEW.cy,c=Math.cos(CAMERA.yaw),s=Math.sin(CAMERA.yaw);
 const shear=-VIEW.height*(SHAKE.tiltX*c-SHAKE.tiltY*s)/(1.08*CAMERA.zoom);
 const stretch=-VIEW.height*(SHAKE.tiltX*s+SHAKE.tiltY*c)/Math.max(.1,VIEW.squash);
 const tx=SHAKE.offsetX,ty=SHAKE.offsetY;
 SHAKE.offsetX=SHAKE.offsetY=SHAKE.tiltX=SHAKE.tiltY=0;
 return [1,shear,0,1+stretch,tx,ty-shear*x-stretch*y];
}
function draw(){
 const renderScale=lowFx()?.8:1;const rw=Math.round(900*renderScale),rh=Math.round(710*renderScale);if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh;}ctx.setTransform(renderScale,0,0,renderScale,0,0);
 const transform=takePlatformTransform();
 const key=CAMERA_KEYS.map(k=>CAMERA[k].toFixed(4)).join('|')+'|'+geometryKey+'|'+Boolean(textureForDrawing())+'|'+lowFx();
 if(key!==staticKey){if(staticCanvas.width!==rw||staticCanvas.height!==rh){staticCanvas.width=rw;staticCanvas.height=rh;}const screen=ctx;ctx=staticCtx;ctx.setTransform(renderScale,0,0,renderScale,0,0);try{drawBackdrop();drawSectorGuides();drawWalls();drawZoneLabels();staticKey=key;}finally{ctx=screen;}}
 ctx.fillStyle='#050505';ctx.fillRect(0,0,900,710);
 ctx.save();try{ctx.transform(...transform);ctx.drawImage(staticCanvas,0,0,900,710);drawSceneObjects();}finally{ctx.restore();}
}
let netRtt=80,rttMeasured=false,nextInputAt=0,frameCount=0;
const timeline=ArenaMotion.createTimeline({delayTicks:4});
const predictor=ArenaInputPrediction.create(),presentation=ArenaScenePrediction.createPresentationScene();let visualPlayers=null,lastRenderedBall=null;
let lastVisualTick=-1,lastServeId=null,frameGeometry=null,pendingEffects=[];
function currentInput(){
 const dx=Number(Boolean(keys.arrowright||keys.d))-Number(Boolean(keys.arrowleft||keys.a)),dy=Number(Boolean(keys.arrowdown||keys.s))-Number(Boolean(keys.arrowup||keys.w));
 if(dx||dy){const a=unproject(450+CAMERA.panX,VIEW.cy),b=unproject(450+CAMERA.panX+dx*30,VIEW.cy+dy*30),norm=Math.max(.001,Math.hypot(b.x-a.x,b.y-a.y));return {kind:'direction',x:(b.x-a.x)/norm,y:(b.y-a.y)/norm};}
 return mouse.active?{kind:'target',x:clamp(mouse.x,-2000,2000),y:clamp(mouse.y,-2000,2000)}:{kind:'direction',x:0,y:0};
}
function reconcileInput(now){
 const latest=timeline.latest(),own=players.findIndex(p=>p.identity===onlineMe);
 if(own<0||!latest)return -1;
 predictor.reconcile({player:players[own],frame:latest,index:own,walls,now});
 return own;
}
function sendInput(){
 if(!matchReady||!onlineSocket.connected||document.hidden)return;
 const now=performance.now(),newest=timeline.latest(),index=reconcileInput(now);
 if(index<0||!newest?.p[index]?.[2]||!newest.p[index][3]||newest.z||!newest.a)return;
 // Single 60Hz clock for both input and prediction; event handlers can wake
 // it, but cannot generate extra simulation steps or replay old mouse moves.
 if(nextInputAt&&now+0.5<nextInputAt)return;
 const period=1000/60;
 nextInputAt=nextInputAt&&now-nextInputAt<period?nextInputAt+period:now+period;
 const i=currentInput(),seq=++onlineSeq;
 if(timeline.age(now)<=500)predictor.command({player:players[index],input:i,seq,walls,now});
 // Every packet is the current state, not a queued key event. A missed packet
 // is replaced by the next one, including key releases and pointer stops.
 onlineSocket.volatile.emit('input',{...i,seq});
}
let rafId=0;
function scheduleFrame(){if(!document.hidden&&!rafId)rafId=requestAnimationFrame(loop);}
function loop(t){
 rafId=0;if(document.hidden){last=0;return;}
 const focused=document.hasFocus();
 sendInput();
 const real=last?t-last:16.7,dt=Math.min(.05,real/1000);last=t;frameAvg=frameAvg*.95+Math.min(real,150)*.05;
 if(quality==='auto'){if(frameAvg>26){slowFrames++;fastFrames=0;if(slowFrames>40)autoLow=true;}else if(frameAvg<19){fastFrames++;slowFrames=0;if(fastFrames>240)autoLow=false;}else{slowFrames=0;fastFrames=0;}}
 renderLow=quality==='low'||(quality==='auto'&&autoLow)||!focused;
 if(t-lastFrameStats>1000){const stat=predictor.stats(t),age=timeline.age(t),net=timeline.stats(t);$('net-info').title=`Antigüedad del último estado: ${Number.isFinite(age)?Math.round(age)+' ms':'sin datos'} · Entradas pendientes: ${stat.pending} · Búfer ${Math.round(net.bufferMs)} ms · Estados ${net.sampleHz.toFixed(1)}/s · Paquetes ${net.packetHz.toFixed(1)}/s · Huecos de muestras ${net.missingPct.toFixed(1)}% (${net.missing}) · Agotamientos del búfer ${net.underruns}`;$('net-info').textContent=(onlineSocket.connected?(rttMeasured?'RTT '+Math.round(netRtt)+' ms · ':'Midiendo latencia · ')+(stat.ackMs===null?'':'entrada '+Math.round(stat.ackMs)+' ms · '):'Sin conexión · ')+Math.round(1000/frameAvg)+' FPS · jitter '+Math.round(net.jitterMs)+' ms · '+Math.round(net.sampleHz)+' Hz'+(matchReady&&timeline.age(t)>250?' · red demorada':'');lastFrameStats=t;}
 updateCamera(dt);if(!lowFx())updateSparks(dt);else if(sparks.length)sparks=[];
 const frame=timeline.sample(t);
 if(frame&&frameGeometry){
  if(frame.s!==lastServeId){lastServeId=frame.s;ballTrail=[];}
  const previousTick=lastVisualTick;lastVisualTick=frame.t;
  const own=players.findIndex(p=>p.identity===onlineMe),latest=timeline.latest(),age=timeline.age(t);
  // A single presentation clock for the rival, the ball and confirmed events.
  // The local target still comes from immediate, acknowledged input prediction.
  const authority=latest?.z?latest:frame;
  updateFromFrame(authority);visualPlayers=null;
  const local=own>=0&&matchReady&&onlineSocket.connected&&latest?.p[own]?.[2]&&latest.p[own][3]&&latest.a&&!latest.z?
   predictor.sample({player:{...players[own],alive:true,connected:true},dt,walls,input:currentInput(),ageMs:age}):null;
  const scene=presentation.sample({frame:authority,geometry:frameGeometry,index:own,walls,local,dt});
  if(scene){visualPlayers=scene.players;Object.assign(ball,scene.ball);serveDelay=scene.serve;}
  // Never join two incompatible speculative paths with a trail across a paddle.
  if(lastRenderedBall&&(lastRenderedBall.s!==authority.s||Math.hypot(lastRenderedBall.x-ball.x,lastRenderedBall.y-ball.y)>Math.max(24,1100*dt+8)))ballTrail=[];
  lastRenderedBall={x:ball.x,y:ball.y,s:authority.s};
  while(pendingEffects.length&&pendingEffects[0].tick<=authority.t){const e=pendingEffects.shift();if(authority.t-e.tick<18){if(e.type==='impact'){if(Number.isFinite(e.nx)&&Number.isFinite(e.ny)&&Number.isFinite(e.shakeSpeed))triggerPlatformShake(e.shakeSpeed,e.nx,e.ny);playBounceSound(e.kind,e.speed);if(focused&&!lowFx())spawnImpactSparks(ball.x,ball.y,e.nx,e.ny,e.speed,e.kind==='paddle');}else if(e.type==='powerup')setStatus('Ruleta: '+(players.find(p=>p.identity===e.target)?.label||'Jugador')+' '+(e.delta>0?'+':'')+e.delta+' vidas');}}
  if(frame.t!==previousTick&&playing&&serveDelay<=0){if(frameCount++%2===0){updateBallTrail(dt);if(lowFx()&&ballTrail.length>8)ballTrail.splice(0,ballTrail.length-8);}}else if(!playing||serveDelay>0)fadeBallTrail();
  updatePlatformShake(dt);draw();
 }
 scheduleFrame();
}
// Controles independientes: la cámara SOLO cambia con los botones superiores.
// Mouse: mover el cursor (sin clic) apunta la ficha al lugar correspondiente.
// Dedo: apoyar y arrastrar sobre la arena hace que la ficha persiga ese punto.
// Flechas / WASD mantienen su comportamiento incluso en equipos híbridos.
const activeTouches=new Set();
function screenPos(e){
 const r=canvas.getBoundingClientRect();
 const scale=Math.min(r.width/900,r.height/710),w=900*scale,h=710*scale;return{x:(e.clientX-r.left-(r.width-w)/2)/scale,y:(e.clientY-r.top-(r.height-h)/2)/scale};
}
function cursorInCanvas(pos){return pos.x>=0&&pos.y>=0&&pos.x<=900&&pos.y<=710;}
function aimPlayer(pos){
 if(!cursorInCanvas(pos)){mouse.active=false;sendInput();return;}
 const dest=unproject(pos.x,pos.y);
 mouse.x=dest.x;mouse.y=dest.y;mouse.active=true;sendInput();
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerenter',e=>{
 if(e.pointerType==='mouse')aimPlayer(screenPos(e));
});
canvas.addEventListener('pointerleave',e=>{
 if(e.pointerType==='mouse'&&!activeTouches.size){mouse.active=false;sendInput();}
});
canvas.addEventListener('pointerdown',e=>{
 // Ningún gesto sobre el campo gira, inclina, acerca o desplaza la cámara.
 // En pantallas táctiles capturamos el dedo para recibir todo el arrastre.
 if(e.pointerType==='touch'||e.pointerType==='pen'){
  e.preventDefault();
  if(activeTouches.size===0){
   activeTouches.add(e.pointerId);
   canvas.setPointerCapture(e.pointerId);
   aimPlayer(screenPos(e));
  }
 }else if(e.pointerType==='mouse'&&e.button===0){
  aimPlayer(screenPos(e));
 }
});
canvas.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&!activeTouches.size){
  aimPlayer(screenPos(e));
 }else if(activeTouches.has(e.pointerId)){
  e.preventDefault();
  aimPlayer(screenPos(e));
 }
});
function endPointer(e){
 if(activeTouches.delete(e.pointerId)){
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  // Un toque corto ordena ir al destino; al arrastrar, actualiza el destino.
  // Conservamos la última posición para que una pulsación breve también mueva la ficha.
  if(e.type==='pointercancel'){mouse.active=false;sendInput();}
 }
}
canvas.addEventListener('pointerup',endPointer);
canvas.addEventListener('pointercancel',endPointer);
// La rueda tampoco cambia el zoom: para modificar la perspectiva se usan
// exclusivamente los botones de cámara del encabezado.
// Un toque cambia la vista suavemente. Mantener presionado sigue moviéndola sin saltos.
const cameraStepIds=['cam-left','cam-right','cam-up','cam-down','cam-plus','cam-minus',
 'cam-pan-left','cam-pan-right','cam-pan-up','cam-pan-down'];
function stopCameraPress(){
 if(!activeCameraPress)return;
 const id=activeCameraPress.action;
 $(id).classList.remove('is-held');
 activeCameraPress=null;
 saveCameraPreference();
}
for(const id of cameraStepIds){
 const btn=$(id);
 btn.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(activeCameraPress)stopCameraPress();
  e.preventDefault();
  btn.setPointerCapture(e.pointerId);
  activeCameraPress={action:id,started:performance.now()};
  btn.classList.add('is-held');
  camChange(id);
 });
 btn.addEventListener('pointerup',stopCameraPress);
 btn.addEventListener('pointercancel',stopCameraPress);
 btn.addEventListener('lostpointercapture',stopCameraPress);
 // Accesibilidad: también se puede pulsar el botón con Enter o Espacio.
 btn.addEventListener('click',e=>{if(e.detail===0){camChange(id);saveCameraPreference();}});
}
for(const id of ['cam-preset-top','cam-preset-iso','cam-preset-low']) $(id).onclick=()=>camPreset(id);
$('cam-reset').onclick=restoreCam;
window.addEventListener('blur',stopCameraPress);
camReadout();
window.addEventListener('keydown',e=>{if(e.target.closest?.('input,select,textarea'))return;let k=e.key.toLowerCase();if(k===' '&&e.target.closest?.('button'))return;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k))mouse.active=false;keys[k]=true;sendInput();});window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;sendInput();});
const outcomes=[1,-1,2,-2,3,-3,4,-4,5,-5];
function paintWheel(rotation=0){
 const w=$('wheel'),c=w.getContext('2d'),cx=210,cy=210,r=182,sector=2*Math.PI/outcomes.length;
 c.clearRect(0,0,420,420);c.save();c.translate(cx,cy);c.rotate(rotation);
 outcomes.forEach((n,i)=>{const a=-Math.PI/2+i*sector,b=a+sector;c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a,b);c.closePath();c.fillStyle=n>0?(i%4===0?'#307d65':'#16866f'):(i%4===1?'#d34e71':'#af345d');c.fill();c.strokeStyle='#132438';c.lineWidth=3;c.stroke();c.save();c.rotate((a+b)/2);c.translate(r*.67,0);c.rotate(Math.PI/2);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font='900 24px system-ui';c.fillText(`${n>0?'+':''}${n}`,0,-4);c.font='700 10px system-ui';c.fillText(n>0?'VIDAS':'VIDAS',0,14);c.restore();});
 c.restore();c.beginPath();c.arc(cx,cy,38,0,2*Math.PI);c.fillStyle='#101f30';c.fill();c.strokeStyle='#e7c768';c.lineWidth=6;c.stroke();c.fillStyle='#ffdc70';c.textAlign='center';c.textBaseline='middle';c.font='900 27px system-ui';c.fillText('★',cx,cy); 
}
// Online: el renderizador conserva el escenario y efectos del prototipo, pero nunca calcula resultados.
let onlineMe=null,onlineMode='survival',onlineSeq=0,matchReady=false;
const params=new URLSearchParams(location.search),onlineCode=params.get('code'),onlineMatch=params.get('match');
const onlineToken=localStorage.getItem('arena_mode')==='guest'?localStorage.getItem('arena_guest'):localStorage.getItem('ankara_token')||localStorage.getItem('arena_guest');
const crestCache=new Map();function crestImage(url){if(!url||!/^https?:\/\/|^\/(?!\/)/i.test(url))return null;if(!crestCache.has(url)){const im=new Image();im.src=url;crestCache.set(url,im);}return crestCache.get(url);}
const friendly=params.get('friendly')==='1';const resultLobbyUrl='/ironarena/tournaments.html?code='+encodeURIComponent(onlineCode||'')+'&v=20261207-9';
$('return-tournament').textContent=friendly?'← Sala amistosa':'← Torneo';$('return-tournament').href=resultLobbyUrl+'&stay='+encodeURIComponent(onlineMatch||'');
$('settings-toggle').onclick=()=>{const panel=$('match-settings');panel.hidden=!panel.hidden;$('settings-toggle').setAttribute('aria-expanded',String(!panel.hidden));};
$('render-quality').value=['auto','high','low'].includes(quality)?quality:'low';$('render-quality').onchange=e=>{quality=e.target.value;localStorage.setItem('ironarena_render_quality_v32',quality);staticKey='';};
$('phase').textContent='CONECTANDO AL SERVIDOR';setStatus('La física y las posiciones se validan en el servidor.');
const quit=$('quit-match'),audio=$('activate-audio'),resultArea=$('match-result');audio.onclick=startGameAudio;
// A new game page requires its own gesture under browser autoplay policies.
for(const event of ['pointerdown','keydown'])window.addEventListener(event,startGameAudio,{once:true,capture:true});
let scoreboardKey='',resultShown=false,uiTick=-1;
const onlineSocket=io('/arena',{transports:['websocket'],auth:{token:onlineToken}});
const report=r=>{if(!r.ok)setStatus(r.error||'No se pudo realizar la acción');};
function resetTimeline(s){
 timeline.clear();predictor.clear();presentation.clear();visualPlayers=null;lastRenderedBall=null;pendingEffects=[];lastVisualTick=-1;lastServeId=null;uiTick=-1;ballTrail=[];sparks=[];
 frameGeometry=s.players;players=s.players.map(p=>({...p}));s.walls.forEach((w,i)=>walls[i].owner=w.owner);onlineMode=s.mode;
 scoreboardKey='';geometryKey='';staticKey='';timeline.push([ArenaMotion.fromState(s)],performance.now());
}
onlineSocket.on('connect',()=>{
 matchReady=false;onlineSeq=0;nextInputAt=0;rttMeasured=false;
 onlineSocket.emit('watch',{code:onlineCode,recovery:localStorage.getItem('arena_recovery_'+onlineCode)},r=>{
  if(!r.ok)return report(r);
  onlineSocket.emit('match',{matchId:onlineMatch,protocol:4},m=>{if(!m.ok){report(m);return;}if(m.protocol!==4){setStatus('El servidor todavía utiliza una versión anterior. Actualizá el backend y recargá.');return;}onlineMe=m.me;quit.disabled=!onlineMe;if(m.state)resetTimeline(m.state);matchReady=true;sendInput();setStatus(onlineMe?'Conectado · controlá tu ficha':'Modo espectador');});
 });
});
onlineSocket.on('connect_error',e=>setStatus(e.message));onlineSocket.on('disconnect',()=>{matchReady=false;predictor.clear();presentation.clear();visualPlayers=null;lastRenderedBall=null;keys={};mouse.active=false;pendingEffects=[];setStatus('Conexión perdida. Intentando recuperar…');});
function queueEffects(events){if(document.hidden||!matchReady||!Array.isArray(events))return;pendingEffects.push(...events.filter(e=>['impact','powerup'].includes(e.type)));pendingEffects.sort((a,b)=>a.tick-b.tick);if(pendingEffects.length>128)pendingEffects.splice(0,pendingEffects.length-128);}
onlineSocket.on('frames',(batch,events)=>{if(matchReady&&Array.isArray(batch)){const now=performance.now();timeline.push(batch,now);reconcileInput(now);queueEffects(events);}});
onlineSocket.on('effects',queueEffects);
function updateFromFrame(f){
 // Static player metadata lives for the duration of a match. Change only the
 // dynamic fields; positions of the ball and every player share f.t.
 for(let i=0;i<players.length;i++){const p=players[i],v=f.p[i];if(!v)continue;p.x=v[0];p.y=v[1];p.alive=Boolean(v[2]);p.connected=Boolean(v[3]);p.goals=v[4];p.remainingLives=v[5];p.abandoned=Boolean(v[6]);}
 ball.x=f.b[0];ball.y=f.b[1];ball.vx=f.b[2];ball.vy=f.b[3];star=f.star?{x:f.star[0],y:f.star[1],radius:f.star[2]}:null;serveDelay=f.d;playing=Boolean(f.a);
 const tick=Math.floor(f.t);if(tick===uiTick&&!f.z)return;uiTick=tick;
 const g=players.map(p=>Number(p.alive)).join('');if(g!==geometryKey)geometryKey=g;
 const phaseText=f.z?'PARTIDA FINALIZADA':onlineMode==='timed'?'TIEMPO · '+Math.floor(f.e)+' s':'● PARTIDO EN JUEGO',goalText='/ '+players.filter(p=>p.alive).length+' ARCOS ACTIVOS';
 if($('phase').textContent!==phaseText)$('phase').textContent=phaseText;if($('goal-count').textContent!==goalText)$('goal-count').textContent=goalText;
 const scoreKey=players.map(p=>[p.alive,p.connected,p.goals,p.remainingLives].join(':')).join('|');if(scoreKey!==scoreboardKey){scoreboardKey=scoreKey;updateScore();}
 if(f.r&&players[f.r.owner]?.identity===onlineMe){if(!$('roulette-overlay').classList.contains('visible')){const sel=$('roulette-target');sel.replaceChildren();for(const p of players.filter(p=>p.alive)){const opt=document.createElement('option');opt.value=p.identity;opt.textContent=p.label;sel.append(opt);}$('roulette-spin').disabled=false;$('roulette-result').textContent='Elegí un jugador. El servidor sortea el efecto.';$('roulette-overlay').classList.add('visible');}}else $('roulette-overlay').classList.remove('visible');
 if(f.z&&!resultShown){resultShown=true;quit.disabled=true;resultArea.replaceChildren();for(const r of f.result||[]){const div=document.createElement('p');div.textContent=r.position+'º '+(players.find(p=>p.identity===r.id)?.label||r.id)+(r.abandoned?' · abandono':'');resultArea.append(div);}setStatus('Partida finalizada. El servidor guarda el resultado.');const back=document.createElement('a');back.className='bar-link';back.href=resultLobbyUrl;back.textContent=friendly?'Volver a la sala':'Volver a la clasificación';resultArea.append(back);setTimeout(()=>location.replace(resultLobbyUrl),8000);}
}
$('roulette-spin').onclick=()=>{const btn=$('roulette-spin');btn.disabled=true;onlineSocket.emit('powerup',{target:$('roulette-target').value},r=>{report(r);if(!r.ok)btn.disabled=false;});};
quit.onclick=()=>{if(confirm('¿Abandonar esta partida?'))onlineSocket.emit('abandon',{},report);};
setInterval(sendInput,8);
setInterval(()=>{if(!onlineSocket.connected)return;const t=performance.now();onlineSocket.timeout(1500).emit('latency',{},err=>{if(!err){netRtt=performance.now()-t;rttMeasured=true;}});},3000);
function neutralInput(){keys={};mouse.active=false;nextInputAt=0;if(matchReady&&onlineSocket.connected&&onlineMe){const now=performance.now(),index=reconcileInput(now),i={kind:'direction',x:0,y:0},seq=++onlineSeq;if(index>=0)predictor.command({player:players[index],input:i,seq,walls,now});onlineSocket.emit('input',{...i,seq});nextInputAt=now+1000/60;}}
window.addEventListener('blur',neutralInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden){presentation.clear();SHAKE.energy=0;SHAKE.offsetX=SHAKE.offsetY=SHAKE.tiltX=SHAKE.tiltY=0;neutralInput();pendingEffects=[];if(rafId)cancelAnimationFrame(rafId);rafId=0;last=0;}else{last=0;scheduleFrame();}});
paintWheel();scheduleFrame();
