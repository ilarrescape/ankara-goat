'use strict';
// Fullscreen nativo en navegadores compatibles; vista inmersiva de todo el viewport como alternativa.
(()=>{
 const button=document.getElementById('arena-fullscreen'),status=document.getElementById('arena-fullscreen-status');if(!button)return;
 const root=document.documentElement;let pending=false;
 const native=()=>document.fullscreenElement||document.webkitFullscreenElement;
 function resize(){if(document.body.classList.contains('arena-immersive')&&window.visualViewport){document.documentElement.style.setProperty('--arena-viewport-height',window.visualViewport.height+'px');}else document.documentElement.style.removeProperty('--arena-viewport-height');}
 function sync(){const immersive=document.body.classList.contains('arena-immersive');button.textContent=native()?'⛶ Salir de pantalla completa':immersive?'⛶ Salir de vista inmersiva':'⛶ Pantalla completa';button.setAttribute('aria-pressed',String(Boolean(native()||immersive)));resize();}
 function fallback(){document.body.classList.add('arena-immersive');if(status)status.textContent='';sync();}
 button.addEventListener('click',async()=>{if(pending)return;pending=true;try{
  if(native()){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);}
  else if(document.body.classList.contains('arena-immersive'))document.body.classList.remove('arena-immersive');
  else {const request=root.requestFullscreen||root.webkitRequestFullscreen;if(request){try{await request.call(root);if(!native())fallback();}catch{fallback();}}else fallback();}
 }finally{pending=false;sync();}});
 for(const e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,sync);
 window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('arena-immersive')){document.body.classList.remove('arena-immersive');sync();}});sync();
})();
