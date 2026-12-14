/* v277 — pre-rendered action clips, not a second game renderer. */
(()=>{
 'use strict';
 const home=document.getElementById('home'),modal=document.getElementById('modal'),modeDrawer=document.getElementById('home-mode-drawer');
 if(!home)return;
 const root='./assets/menu/motion-v277/';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const videoStates=[...home.querySelectorAll('video[data-home-clip]')].map(video=>{
  const key=video.dataset.homeClip,host=video.parentElement;
  video.muted=true;video.defaultMuted=true;video.playsInline=true;
  const fallback=document.createElement('img');fallback.className='nb-home-clip nb-home-clip-fallback';fallback.alt='';fallback.setAttribute('aria-hidden','true');fallback.decoding='async';host.insertBefore(fallback,video.nextSibling);
  return {video,key,host,fallback,visible:false,enabled:false,mode:'video',loading:false,playing:false,failed:false,url:null,playToken:0,playPending:false,loadEpoch:0,controller:null};
 });
 let disposed=false;
 // Static art is interactive from first paint. Decode just the hero once idle,
 // or one mode highlighted by a mouse/keyboard. A tap never waits for media.
 let featured='hero',ready=false,hoverTimer;
 const reducedNow=()=>globalThis.nightSettings?.graphicsQuality==='low'||globalThis.navigator?.connection?.saveData===true||globalThis.navigator?.onLine===false||globalThis.nightSettings?.reduceMotion===true||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const active=()=>!disposed&&!reducedNow()&&!document.hidden&&!home.hidden&&!modeDrawer?.open&&(!modal||modal.hidden);
 function stopVideo(s){s.playToken++;s.playPending=false;s.playing=false;s.video.pause();}
 function releaseVideo(s){
  ++s.loadEpoch;s.controller?.abort();s.controller=null;s.loading=false;stopVideo(s);
  if(s.url){URL.revokeObjectURL(s.url);s.url=null;s.video.removeAttribute('src');s.video.load();}
  s.video.classList.remove('nb-home-clip-show');s.host.classList.remove('nb-home-motion-ready');
 }
 function fallback(s){
  if(s.mode==='image')return;
  s.mode='image';stopVideo(s);s.video.classList.remove('nb-home-clip-show');s.playing=false;
  if(s.url){URL.revokeObjectURL(s.url);s.url=null;s.video.removeAttribute('src');}
  s.host.classList.remove('nb-home-motion-ready');updateOne(s);
 }
 function showImage(s){
  if(!s.enabled||s.mode!=='image'||s.failed)return;
  const src=root+s.key+'-animated.webp';
  if(s.fallback.getAttribute('src')!==src)s.fallback.src=src;
 }
 function stopImage(s){
  if(!s.fallback.getAttribute('src'))return;
  // Swap to a still or remove the source so off-screen image playback stops.
  if(s.host.classList.contains('nb-home-motion-ready')&&!reducedNow()){
   const src=root+s.key+'.webp';if(s.fallback.getAttribute('src')!==src)s.fallback.src=src;
  }else s.fallback.removeAttribute('src');
 }
 function play(s){
  if(!active()||!s.enabled||!s.visible||s.mode!=='video'||!s.url||s.playPending||!s.video.paused||s.loading)return;
  const token=++s.playToken;s.playPending=true;
  Promise.resolve(s.video.play()).then(()=>{
   if(!active()||!s.enabled||!s.visible)stopVideo(s);
  }).catch(err=>{
   if(token!==s.playToken)return;
   s.playing=false;
   if(active()&&s.enabled&&err?.name!=='AbortError')fallback(s);
  }).finally(()=>{if(token===s.playToken)s.playPending=false;});
 }
 async function load(s){
  if(s.loading||s.url||s.mode!=='video')return;
  if(!s.video.canPlayType('video/mp4; codecs="avc1.4D401E"')){fallback(s);return;}
  s.loading=true;
  const epoch=++s.loadEpoch,controller=s.controller=new AbortController();
  try{
   // Fetch a whole small clip, not a Range request. This uses the normal
   // service-worker cache offline and does not create a second 3D context.
   const response=await fetch(root+s.key+'.mp4',{signal:controller.signal});if(!response.ok)throw Error('clip');
   const blob=await response.blob();
   if(disposed||s.mode!=='video'||epoch!==s.loadEpoch||!active()||!s.enabled)return;
   s.url=URL.createObjectURL(blob);s.video.src=s.url;
  }catch(error){if(!disposed&&epoch===s.loadEpoch&&error?.name!=='AbortError')fallback(s);}
  finally{if(epoch===s.loadEpoch){s.loading=false;s.controller=null;}}
  if(s.enabled&&s.mode==='video')play(s);
 }
 function updateOne(s){
  s.enabled=active()&&ready&&s.visible&&featured===s.key&&
   !(s.key==='hero'&&s.host.dataset?.club);
  if(reducedNow()){
   releaseVideo(s);
   s.fallback.classList.remove('nb-home-clip-show');s.host.classList.remove('nb-home-motion-ready');stopImage(s);return;
  }
  if(!s.enabled){
   if(home.hidden||document.hidden||s.loading)releaseVideo(s);else stopVideo(s);
   s.video.classList.remove('nb-home-clip-show');s.fallback.classList.remove('nb-home-clip-show');
   s.host.classList.remove('nb-home-motion-ready');stopImage(s);return;
  }
  if(s.mode==='image'){showImage(s);return;}
  if(s.url)play(s);else load(s);
 }
 for(const s of videoStates){
  s.video.addEventListener('playing',()=>{
   if(!active()||!s.enabled||!s.visible||s.mode!=='video'){updateOne(s);return;}
   s.playing=true;s.video.classList.add('nb-home-clip-show');s.fallback.classList.remove('nb-home-clip-show');s.host.classList.add('nb-home-motion-ready');
  });
  s.video.addEventListener('play',()=>{if(!active()||!s.enabled||!s.visible)updateOne(s);});
  s.video.addEventListener('error',()=>{if(s.mode==='video'&&s.url)fallback(s);});
  s.fallback.addEventListener('load',()=>{
   if(!s.enabled||s.mode!=='image'||reducedNow())return;
   s.fallback.classList.add('nb-home-clip-show');s.host.classList.add('nb-home-motion-ready');
  });
  s.fallback.addEventListener('error',()=>{s.failed=true;s.fallback.classList.remove('nb-home-clip-show');s.host.classList.remove('nb-home-motion-ready');});
 }
 // Pre-render the actual match model for expressions and horizontal rotation.
 const momonga=home.querySelector('.nb-home-momonga'),momongaImage=momonga?.querySelector('img');
 const reactions={'peace':'peace','victory-smile':'smile','cry':'cry'};
 const voices={peace:[['sparkle1',4700],['sparkle2',3300]],'victory-smile':[['success',2500],['praise',2500]],cry:[['conceded',4000],['enboo',2800],['inningEnd',2500]]};
 const neutral=momongaImage?.getAttribute('src');
 const reactionUrl=key=>'./assets/menu/momonga-v309-'+reactions[key]+'.webp';
 let reactionTimer=null,lastReaction=null,angle=0,gesture=null,inertia=0,suppressClick=false,atlasReady=false;
 const canReact=()=>!disposed&&!document.hidden&&!home.hidden&&!modeDrawer?.open&&(!modal||modal.hidden);
 const emit=(name,detail)=>window.dispatchEvent?.(new CustomEvent(name,{detail}));
 function resetMomonga(){
  clearTimeout(reactionTimer);reactionTimer=null;
  if(momonga?.dataset.reaction){delete momonga.dataset.reaction;momongaImage.src=neutral;}
 }
 function stopInertia(){if(inertia){cancelAnimationFrame(inertia);inertia=0;}}
 function resetTurn(){stopInertia();angle=0;gesture=null;if(momonga)delete momonga.dataset.turnFrame;}
 function turn(delta){
  if(!atlasReady)return;
  angle=((angle+delta)%360+360)%360;
  const frame=Math.round(angle/10)%36;
  momonga.dataset.turnFrame=String(frame);
  momonga.style.setProperty('--momonga-turn-x',((frame%6)*20)+'%');
  momonga.style.setProperty('--momonga-turn-y',(Math.floor(frame/6)*20)+'%');
 }
 if(momongaImage){
  for(const key of Object.keys(reactions)){const image=new Image();image.src=reactionUrl(key);}
  const atlas=new Image();atlas.onload=()=>{atlasReady=true;};atlas.src='./assets/menu/momonga-turntable-v314.webp';
  momongaImage.addEventListener('error',resetMomonga);
  momonga.addEventListener('pointerdown',e=>{
   if(!canReact()||e.isPrimary===false||e.button!==0)return;
   suppressClick=false;stopInertia();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,t:e.timeStamp,v:0,dragged:false};
   momonga.setPointerCapture?.(e.pointerId);
  });
  momonga.addEventListener('pointermove',e=>{
   if(!gesture||gesture.id!==e.pointerId||!canReact())return;
   const g=gesture,dx=e.clientX-g.x,dy=e.clientY-g.y;
   if(!g.dragged){
    if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy))return;
    g.dragged=true;resetMomonga();emit('nightball-momonga-menu-stop');
   }
   const dt=Math.max(1,e.timeStamp-g.t),step=(e.clientX-g.lastX)*3;
   g.v=step/dt;g.t=e.timeStamp;g.lastX=e.clientX;turn(step);
  });
  function finishGesture(e,cancelled=false){
   if(!gesture||gesture.id!==e.pointerId)return;
   const g=gesture;gesture=null;suppressClick=g.dragged||cancelled;
   if(!g.dragged||cancelled||reducedNow()||!atlasReady||e.timeStamp-g.t>100)return;
   let velocity=Math.max(-1.8,Math.min(1.8,g.v)),last=performance.now();
   const glide=now=>{inertia=0;if(!canReact()||reducedNow())return;const dt=Math.min(40,now-last);last=now;turn(velocity*dt);velocity*=Math.pow(.86,dt/16);if(Math.abs(velocity)>.035)inertia=requestAnimationFrame(glide);};
   if(Math.abs(velocity)>.035)inertia=requestAnimationFrame(glide);
  }
  momonga.addEventListener('pointerup',e=>finishGesture(e));
  momonga.addEventListener('pointercancel',e=>finishGesture(e,true));
  momonga.addEventListener('lostpointercapture',e=>{if(gesture)finishGesture(e,true);});
  momonga.addEventListener('click',e=>{
   if(!canReact())return;
   if(suppressClick&&e?.detail!==0){suppressClick=false;return;}
   resetTurn();
   const choices=Object.keys(reactions).filter(key=>key!==lastReaction);
   const key=choices[Math.floor(Math.random()*choices.length)];
   const choicesVoice=voices[key],voice=choicesVoice[Math.floor(Math.random()*choicesVoice.length)];
   lastReaction=key;clearTimeout(reactionTimer);
   momonga.dataset.reaction=key;momongaImage.src=reactionUrl(key);
   emit('nightball-momonga-menu-voice',voice[0]);
   reactionTimer=setTimeout(resetMomonga,voice[1]);
  });
 }
 const sync=()=>{
  if(!canReact()){featured='hero';clearTimeout(hoverTimer);resetMomonga();resetTurn();emit('nightball-momonga-menu-stop');}
  home.classList.toggle('nb-home-motion-paused',!active());
  for(const s of videoStates)updateOne(s);
 };
 const feature=key=>{clearTimeout(hoverTimer);featured=key;sync()};
 for(const s of videoStates)if(s.key!=='hero'){
  s.host.addEventListener('pointerenter',event=>{
   if(event.pointerType==='mouse'){clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>feature(s.key),160);}
  });
  s.host.addEventListener('pointerleave',()=>feature('hero'));
  s.host.addEventListener('focus',()=>{if(s.host.matches(':focus-visible'))feature(s.key)});
  s.host.addEventListener('blur',()=>feature('hero'));
 }
 const readyForMedia=()=>{ready=true;sync()};
 const deferMedia=()=>{
  if(window.requestIdleCallback)window.requestIdleCallback(readyForMedia,{timeout:1100});
  else setTimeout(readyForMedia,350);
 };
 // Wait until the app has restored accessibility and data-saving settings.
 if(videoStates.length){
  if(document.readyState==='complete')deferMedia();
  else window.addEventListener('load',deferMedia,{once:true});
 }
 window.addEventListener('offline',sync);window.addEventListener('online',sync);
 if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>{
   for(const e of entries){const s=videoStates.find(q=>q.host===e.target);if(s)s.visible=e.isIntersecting&&e.intersectionRatio>=.18;}
   sync();
  },{threshold:[0,.18,.6]});
  videoStates.forEach(s=>observer.observe(s.host));
 }else videoStates.forEach(s=>s.visible=true);
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('nightball-display-policy',sync);
 if(reduced.addEventListener)reduced.addEventListener('change',sync);else reduced.addListener?.(sync);
 window.addEventListener('pagehide',e=>{
  resetMomonga();resetTurn();emit('nightball-momonga-menu-stop');
  for(const s of videoStates){releaseVideo(s);stopImage(s);}
  if(!e.persisted)disposed=true;
 });
 window.addEventListener('pageshow',sync);
 // Some WebViews deliver the media-query change asynchronously while
 // resuming a pending play() request. Reconcile only on the visible
 // home screen, not through any per-frame rendering loop.
 let lastReduced=reducedNow();
 const policyTimer=setInterval(()=>{
  if(disposed||document.hidden||home.hidden)return;
  const now=reducedNow();
  if(now!==lastReduced||(now&&videoStates.some(s=>!s.video.paused||s.host.classList.contains('nb-home-motion-ready')))){lastReduced=now;sync();}
 },750);
 window.addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(policyTimer);});

 // Native vector mini-actions: preserve each button's original icon as the
 // reduced-motion fallback, and leave the existing labels and hit areas.
 const bat='<g class="nb-mini-bat"><path d="M14 30 27 8" stroke="#7b461e" stroke-width="5.2" stroke-linecap="round"/><path d="M23 14 29 5" stroke="#dea353" stroke-width="7.2" stroke-linecap="round"/><path d="m13 29-2 4" stroke="#463326" stroke-width="3"/></g>';
 const ball='<circle cx="20" cy="20" r="5" fill="#fffdf4" stroke="#416584" stroke-width="1.2"/><path d="M18 15.5q4 4 0 9m4-9q-4 4 0 9" stroke="#d64954" stroke-width=".8"/>';
 const art={
  practice:'<path d="M5 30h30" stroke="#75a8c5" stroke-width="1.5"/>'+bat+'<g class="nb-mini-hit-ball" transform="translate(-11 3)">'+ball+'</g>',
  derby:bat+'<g class="nb-mini-hr-ball">'+ball+'</g><g class="nb-mini-firework" stroke="#f28a27" stroke-width="2"><path d="M31 3v6m-6-3 4 4m8-4-4 4m-9 2h5m5 0h5"/></g>',
  pitching:'<path d="M5 27h30" stroke="#df7da5" stroke-width="1.5" stroke-dasharray="3 3"/><g class="nb-mini-pitch-ball"><g class="nb-mini-spin">'+ball+'</g></g>',
  bullpen:'<g class="nb-mini-target"><circle cx="28" cy="15" r="10" stroke="#c17725" stroke-width="1.8"/><circle cx="28" cy="15" r="5" stroke="#d78d38" stroke-width="1.8"/><circle cx="28" cy="15" r="1.8" fill="#c17725"/></g><g class="nb-mini-bullpen-ball">'+ball+'</g>',
  apbc:'<g class="nb-mini-flag" style="--flag-delay:0s"><path d="M5 8v23" stroke="#4d6a88" stroke-width="1.8"/><path d="M6 8h13v10H6z" fill="#fff" stroke="#6e93ad" stroke-width=".7"/><circle cx="12.5" cy="13" r="3" fill="#c92c43" stroke="none"/></g><g class="nb-mini-flag" style="--flag-delay:.18s"><path d="M18 5v25" stroke="#4d6a88" stroke-width="1.8"/><path d="M19 5h13v10H19z" fill="#e3484e" stroke="#6e93ad" stroke-width=".7"/><path d="M19 5h6v6h-6z" fill="#214b9c" stroke="none"/><circle cx="22" cy="8" r="1.45" fill="#fff" stroke="none"/></g><g class="nb-mini-flag" style="--flag-delay:.36s"><path d="M25 19v16" stroke="#4d6a88" stroke-width="1.8"/><path d="M26 19h12v9H26z" fill="#fff" stroke="#6e93ad" stroke-width=".7"/><path d="M29 23.5a3 3 0 1 1 6 0" fill="#d44351" stroke="none"/><path d="M29 23.5a3 3 0 1 0 6 0" fill="#2856ad" stroke="none"/><path d="m27 20 1 1m8-1-1 1m-8 5 1-1m8 1-1-1" stroke="#222" stroke-width=".75"/></g>'
 };
 for(const [name,markup] of Object.entries(art)){
  const button=home.querySelector('[data-mode="'+name+'"]'),old=button?.closest('#home-mode-drawer')?null:button?.querySelector('svg');
  if(!old)continue;
  old.classList.add('nb-mini-original');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','nb-mini-action nb-mini-action-'+name);svg.setAttribute('viewBox','0 0 40 40');svg.setAttribute('aria-hidden','true');svg.innerHTML=markup;
  button.insertBefore(svg,old.nextSibling);
 }

 // Slide the artwork with the real release entries instead of adding
 // unrelated glow effects. Existing swipe, arrow and text handlers remain.
 const notice=document.getElementById('notice-card'),title=document.getElementById('notice-title');
 if(notice&&title){
  const picture=document.createElement('span');picture.className='nb-home-notice-art';picture.setAttribute('aria-hidden','true');notice.prepend(picture);
  let current='',previousIndex=0,anim;
  const refresh=()=>{
   const text=title.textContent||'';if(!text||text===current)return;
   const idx=[...home.querySelectorAll('[data-notice-index]')].findIndex(b=>b.getAttribute('aria-current')==='true');
   const key=/オンライン|線上|온라인/i.test(text)?'online':/キャリア|選手|生涯|선수/i.test(text)?'career':/ペナント|聯盟|리그/i.test(text)?'season':/ホーム画面|主畫面|홈 화면/i.test(text)?'hero':'match';
   picture.style.backgroundImage='url("'+root+key+'.webp")';
   anim?.cancel();if(current&&active())anim=picture.animate?.([{transform:'translateX('+((idx>=previousIndex?1:-1)*24)+'px) scale(1.06)',opacity:.2},{transform:'translateX(0) scale(1)',opacity:1}],{duration:180,easing:'cubic-bezier(.2,.7,.2,1)'});
   current=text;previousIndex=idx;
  };
  new MutationObserver(refresh).observe(title,{childList:true,characterData:true,subtree:true});refresh();
 }
 // Short entrance effects for actual menu destinations; never the game.
 const pages=[home,...['utility-page','pennant','career','apbc-cup'].map(id=>document.getElementById(id)).filter(Boolean)];
 let lastPage=pages.find(p=>!p.hidden);
 function screenChanged(){
  sync();
  const next=pages.find(p=>!p.hidden);
  if(next!==lastPage){
   if(next&&!reducedNow()&&(next===home||lastPage===home)){
    const target=next===home?home.querySelector('.menu-content'):next;
    target?.classList.remove('nb-home-page-in');
    if(target){void target.offsetWidth;target.classList.add('nb-home-page-in');}
   }
   lastPage=next;
  }
 }
 const observer=new MutationObserver(screenChanged);
 pages.forEach(p=>observer.observe(p,{attributes:true,attributeFilter:['hidden']}));
 if(modal)observer.observe(modal,{attributes:true,attributeFilter:['hidden']});
 if(modeDrawer)observer.observe(modeDrawer,{attributes:true,attributeFilter:['open']});
 sync();
})();
