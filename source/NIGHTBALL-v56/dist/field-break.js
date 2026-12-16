// Presentation and controls only. No movement is written to the match simulation.
const moves=['🙌','🌀','🙇','💃'];
const duration=60000;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function constrain(p,park){
 p.y=Math.max(-3,p.y);
 p.x=clamp(p.x,-p.y-6,p.y+6);
 const radius=Math.hypot(p.x,p.y);
 if(radius<7)return;
 const edge=NightPlayers.wallDistance(park,clamp(Math.atan2(p.x,p.y),-Math.PI/4,Math.PI/4))-2;
 if(radius>edge){p.x*=edge/radius;p.y*=edge/radius;}
}
function walker(pitcher,g){
 return {x:pitcher?0:g.battingHand==='L'?1.65:-1.65,y:pitcher?18.4:0,a:pitcher?Math.PI:0,running:false,emote:0,at:-Infinity,serial:0};
}
export function bindNameHold(getTurn,request){
 let hold=null,consumed=null;
 const cancel=()=>{clearTimeout(hold?.timer);hold=null;};
 for(const id of ['player-card','pitcher-card']){
  const card=document.getElementById(id);
  card.addEventListener('pointerdown',e=>{
   consumed=null;
   const turn=getTurn();
   if(!turn||turn.card!==card||e.button!==0||!e.isPrimary)return;
   const name=card.querySelector('.hud-name')?.getBoundingClientRect();
   if(!name||e.clientX<name.left||e.clientX>name.right||e.clientY<name.top||e.clientY>name.bottom)return;
   hold={id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
    consumed=card;
    cancel();
    if(getTurn()?.key===turn.key)request();
   },850)};
  });
  card.addEventListener('contextmenu',e=>{if(hold||consumed===card)e.preventDefault();});
  card.addEventListener('click',e=>{
   if(consumed===card&&e.detail){consumed=null;e.preventDefault();e.stopImmediatePropagation();}
  },true);
 }
 window.addEventListener('pointerdown',cancel,true);
 window.addEventListener('pointermove',e=>{
  if(hold&&hold.id===e.pointerId&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>12)cancel();
 },true);
 for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,cancel,true);
 document.addEventListener('visibilitychange',cancel);
}

export function createBreak(g,o,finish){
 const id=o.sync.lock.id,epoch=o.sync.epoch,started=performance.now();
 const me=walker(g.defending,g),peer=walker(!g.defending,g),target={...peer};
 let direction=g.defending?-1:1;
 let last=started,sent=-Infinity,dx=0,dy=0,pointer=null,closing=false;
 const keys=new Set(),events=new AbortController(),signal=events.signal;
 const panel=document.createElement('section');
 panel.id='field-break';
 panel.innerHTML=`<style>
 #game:has(#field-break) > :not(#stage):not(#field-break),#game #stage:has(~ #field-break)>:not(#game-canvas):not(#rain-overlay){visibility:hidden!important;pointer-events:none!important}
 #field-break{position:fixed;inset:0;z-index:9999;touch-action:none;user-select:none;color:white;font:bold clamp(12px,3.7vw,15px) system-ui;display:flex;flex-direction:column;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top)) 14px calc(20px + env(safe-area-inset-bottom));background:linear-gradient(#00183a70,transparent 20%,transparent 68%,#00183ab0)}
 #field-break div{display:flex;align-items:center;gap:6px;justify-content:space-between}
 #field-break button,#field-break b{font:inherit;color:white;padding:9px clamp(6px,2.6vw,12px);border-radius:24px;border:2px solid white;background:#093967eb;box-shadow:0 3px 0 #062445}
 #field-break button{touch-action:none;min-height:44px}
 #field-break button:first-child{background:linear-gradient(#13aaf5,#0658ba)}
 #field-break aside{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
 #field-break aside button{font-size:23px;padding:5px 11px}
 #field-break i{width:min(112px,32vw);aspect-ratio:1;border:2px solid #fffd;border-radius:50%;background:#03295580;display:grid;place-items:center;touch-action:none}
 #field-break i:before{content:"";width:43%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 20%,white,#51deff 45%,#0072ce);border:2px solid white;transform:var(--stick)}
 #field-break span{position:absolute;transform:translate(-50%,-100%);text-shadow:0 1px 4px black;pointer-events:none;font-size:24px}
 </style><div><button>試合に戻る</button><button class="reverse">視点反転</button><b></b></div><span></span><span></span><div><i aria-label="移動"></i><aside>${moves.map((m,i)=>`<button aria-label="${['ジャンプ','回転','おじぎ','ダンス'][i]}">${m}</button>`).join('')}</aside></div>`;
 document.getElementById('game').append(panel);
 const pad=panel.querySelector('i'),clock=panel.querySelector('b'),tags=panel.querySelectorAll('span');
 function exit(){
  if(closing)return;
  closing=true;finish(id);
 }
 panel.querySelector('button').onclick=exit;
 panel.querySelector('.reverse').onclick=()=>{direction*=-1;stop();};
 function emote(i){
  me.emote=i;me.at=performance.now();me.serial++;sent=-Infinity;
 }
 panel.querySelectorAll('aside button').forEach((b,i)=>b.onclick=()=>emote(i));
 function steer(e){
  if(pointer!==e.pointerId)return;
  const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const scale=Math.max(r.width*.32,Math.hypot(x,y));
  dx=x/scale;dy=-y/scale;pad.style.setProperty('--stick',`translate(${dx*65}%,${-dy*65}%)`);
 }
 function stop(){dx=dy=0;pointer=null;keys.clear();pad.style.removeProperty('--stick');}
 pad.onpointerdown=e=>{if(pointer===null){pointer=e.pointerId;pad.setPointerCapture(pointer);steer(e);}};
 pad.onpointermove=steer;
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(e.pointerId===pointer)stop();};
 window.addEventListener('blur',stop,{signal});
 document.addEventListener('visibilitychange',stop,{signal});
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(e.key==='Tab')return;
  e.stopImmediatePropagation();
  if(e.key==='Enter'||e.key===' ')return;
  e.preventDefault();
  if(type==='keyup'){keys.delete(e.code);return;}
  keys.add(e.code);
  if(e.code==='Escape')exit();
  if(!e.repeat&&/^[1-4]$/.test(e.key))emote(+e.key-1);
 },{signal,capture:true});
 const key=(a,b)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b));
 return {
  id,game:g,
  close(){events.abort();panel.remove();},
  receive(m){
   if(m.epoch!==epoch||m.id!==id||![m.x,m.y,m.a].every(v=>Number.isFinite(v)&&Math.abs(v)<500)||
      !Number.isSafeInteger(m.serial)||!Number.isInteger(m.emote)||!moves[m.emote])return;
   Object.assign(target,{x:m.x,y:m.y,a:m.a,running:!!m.running});constrain(target,g.park);
   if(m.serial>peer.serial)Object.assign(peer,{serial:m.serial,emote:m.emote,at:performance.now()});
  },
  step(now){
   const dt=clamp(now-last,0,80)/1000;last=now;
   const remaining=Math.ceil((duration-now+started)/1000);
   clock.textContent='TIME  '+Math.max(0,remaining)+' s';
   if(remaining<=0||closing){
    exit();
    if(o.role==='guest'&&now-sent>400){o.session.send({t:'sync-done',epoch,id});sent=now;}
    return;
   }
   const x=dx+key('D','Right')-key('A','Left'),y=dy+key('W','Up')-key('S','Down'),len=Math.hypot(x,y);
   me.running=len>.1;
   if(me.running){
    me.a=Math.atan2(direction*x,direction*y);
    me.x+=direction*x*dt*7/Math.max(1,len);me.y+=direction*y*dt*7/Math.max(1,len);constrain(me,g.park);
   }
   if(now-sent>=80&&o.session.canSendState()){
    const {x,y,a,running,emote,serial}=me;
    if(o.session.send({t:'break-pose',epoch,id,x,y,a,running,emote,serial}))sent=now;
   }
   const blend=1-Math.exp(-dt*18);
   peer.x+=(target.x-peer.x)*blend;peer.y+=(target.y-peer.y)*blend;
   peer.a=target.a;peer.running=target.running;
  },
  draw(r,now){
   const c=r.camera;
   c.clearViewOffset();c.fov=54;
   c.position.set(me.x,6,8*direction-me.y);r.cameraFocus.set(me.x,1,-me.y-2*direction);
   c.lookAt(r.cameraFocus);c.updateProjectionMatrix();c.updateMatrixWorld(true);
   r.ball.visible=r.ballHalo.visible=r.ballShadow.visible=r.trail.visible=r.landing.visible=r.landingInner.visible=false;
   const runner=r.runners[3],pitcher=r.fielders[0];
   r.styleGamePlayer(runner,g,g.side,g.batter);
   r.styleGamePlayer(pitcher,g,g.side==='home'?'away':'home',g.pitcher);
   const rect=r.canvas.getBoundingClientRect();
   [me,peer].forEach((p,i)=>{
    const actor=(i===0)===g.defending?pitcher:runner;
    const t=clamp((now-p.at)/1200,0,1),wave=Math.sin(Math.PI*t),spin=p.emote===1?t*Math.PI*2:0;
    r.animatePlayer(actor,p.x,p.y,p.a+spin,now,p.running,0,.84);
    if(t<1&&(p.emote===0||p.emote===3))actor._airborne=true;
    if(p.emote===0)actor.root.position.y+=1.4*wave;
    if(p.emote===2)actor.body.rotation.x+=wave*.95;
    if(p.emote===3){actor.body.rotation.z+=wave*Math.sin(t*22)*.55;actor.root.position.y+=Math.abs(Math.sin(t*Math.PI*4))*.42;}
    const point=r.project(p.x,actor.root.position.y+2.65,p.y),tag=tags[i];
    tag.hidden=(p.y-me.y)*direction < -5||point.x<0||point.x>r.width||point.y<0||point.y>r.height;
    tag.textContent=t<1?moves[p.emote]:i?'🔶':'🔹';
    tag.style.left=rect.left+point.x+'px';tag.style.top=rect.top+point.y+'px';
   });
   r.finishPlayerPresentation(g,now);r.renderScene(g);
  }
 };
}
