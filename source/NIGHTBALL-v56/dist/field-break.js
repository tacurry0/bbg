import {parkPlay} from './park-play.js?v=405.6';
import {controls,names,actions} from './field-controls.js?v=412';
import {dances,walking,linked,gap,validRoom,referee,formation,directions} from './field-games.js?v=412';
import {drawBreak} from './field-stage.js?v=412';

// Presentation and controls only. No movement is written to the match simulation.
const contact=1.35;
const duration=180000;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function constrain(p,park){
 p.y=Math.max(-3,p.y);
 // Reach the dugout rail along each foul line.
 const margin=14;
 p.x=clamp(p.x,-p.y-margin,p.y+margin);
 const radius=Math.hypot(p.x,p.y);
 if(radius<7)return;
 const edge=NightPlayers.wallDistance(park,clamp(Math.atan2(p.x,p.y),-Math.PI/4,Math.PI/4))-2;
 if(p.stands)return;
 if(radius>edge){p.x*=edge/radius;p.y*=edge/radius;return true;}
}
// Slide along the other player's circle. Subdivide delayed remote updates
// so interpolation cannot take a shortcut straight through the local actor.
function advance(p,x,y,other,park){
 const n=Math.max(1,Math.ceil(Math.hypot(x,y)/.35));
 let wall=false;
 for(let i=0;i<n;i++){
  const oldX=p.x,oldY=p.y;
  p.x+=x/n;p.y+=y/n;wall=constrain(p,park)||wall;
  if(!other)continue;
  const rx=p.x-other.x,ry=p.y-other.y,d=Math.hypot(rx,ry);
  if(d>=contact)continue;
  if(d>.0001){
   p.x=other.x+rx*contact/d;p.y=other.y+ry*contact/d;
   constrain(p,park);
   if(Math.hypot(p.x-other.x,p.y-other.y)>=contact-1e-6)continue;
  }
  p.x=oldX;p.y=oldY;
 }
 return wall;
}
function walker(pitcher,g){
 return {x:pitcher?0:g.battingHand==='L'?1.65:-1.65,y:pitcher?18.4:0,a:pitcher?Math.PI:0,running:false,emote:0,at:-Infinity,serial:0,active:false,move:'',low:false,dash:false,size:1,until:0,moveAt:0,span:0};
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
   },turn.delay||850)};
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

const lasts=i=>dances(i)||[16,18,19].includes(i);
const durations={jump:820,glide:1720,slide:930,dive:1380,brake:530,hit:1150,wall:870,
 pose:2100,sit:Infinity,tail:1700,punch:930,groom:2150,hiss:1500,stretch:1700,roll:1350,puff:2000};
const specials={momonga:['glide','tail'],mie:['punch','groom','hiss'],mochi:['stretch','roll','puff']};
const validTime=t=>Number.isFinite(t)&&t>=0&&t<=Number.MAX_SAFE_INTEGER;
const distanceTo=(p,x,y)=>Math.hypot(p.x-x,p.y-y);
const onBench=p=>Math.hypot(Math.abs(p.x)-20,p.y-12)<4.2||Math.hypot(Math.abs(p.x)-25,p.y-16)<3.5;
const onMound=p=>distanceTo(p,0,18.4)<2.25;

export function createBreak(g,o,finish,onGlide){
 const id=o.sync.lock.id,epoch=o.sync.epoch,started=performance.now();
 const side=o.role==='host'?0:1;
 const me=walker(g.defending,g),peer=walker(!g.defending,g),target={...peer};
 const ps=side?[peer,me]:[me,peer],judge=referee(ps);
 let s=judge.state,last=started,sent=-Infinity,closing=false,now=0,offset=0;
 let previousView=null,origin=null;
 let follow=false,chosen=false,rev=0,hit=-Infinity,note='',noteUntil=0,ready=!!o.solo;
 let deadline=duration,lastExtend=-Infinity,round=0;
 let lap=0,lapStart=0,inside=false,kx=0,ky=0,previousDash=false;
 const events=new AbortController(),ui=controls(events.signal,command);
 ui.input.yaw=g.defending?Math.PI:0;
 const base=g.baseCoords||NightGame.BASES;
 const packet={t:'break-pose',epoch,id};
 me.profile=g.defending?g.pitcher:g.batter;peer.profile=g.defending?g.batter:g.pitcher;
 const park=parkPlay({onGlide,g,ps,panel:ui.panel,host:!side,local:()=>side,target:i=>1-i,opponent:(i,j)=>i!==j,
  walk:true,enabled:()=>!s.kind&&!closing,send:k=>o.session.send({...packet,parkKey:k})});
 ui.park=park;
 function exit(){
  if(closing)return;
  closing=true;finish(id);
 }
 function say(str,ms=1500){note=str;noteUntil=now+ms;}
 function clear(){
  me.active=false;me.move='';me.low=false;follow=false;sent=-Infinity;
 }
 function move(k,x=0,y=0){
  me.active=false;me.move=k;me.moveAt=now;me.span=durations[k];me.low=false;
  kx=x;ky=y;sent=-Infinity;
 }
 function sendKey(key){
  if(side)o.session.send({...packet,cmd:key});
  else{
   judge.input(side,key,now);
   if(o.solo&&judge.state.invite)judge.input(1,'accept',now);
  }
  sent=-Infinity;
 }
 // Only the host owns the clock. Requests refer to the observed deadline,
 // making retries and simultaneous presses idempotent.
 function extend(until){
  const elapsed=performance.now()-started;
  if(until!==deadline||elapsed>=deadline||elapsed-lastExtend<650)return;
  lastExtend=elapsed;
  if(side){o.session.send({...packet,more:until});return;}
  deadline+=duration;sent=-Infinity;say('3分延長しました');
 }
 function command(k){
  if(k==='exit')return exit();
  if(closing)return;
  if(k==='extend')return extend(deadline);
  if(park.flying(side)){
   if(['glide','jump','brake','stop','cancel'].includes(k))park.glide();
   return;
  }
  if(!s.kind&&me.model==='momonga'&&(k==='glide'||k==='jump'&&me.move==='jump')){
   clear();park.glide();return;
  }
  if(k==='stop'||k==='cancel'){
   if(s.kind||s.invite)sendKey('stop');
   if(!['hit','wall'].includes(me.move))clear();
   return;
  }
  if(s.kind){
   if(s.kind==='look'&&directions.includes(k)){
    if(chosen||s.reveal||s.end)return;
    chosen=true;return sendKey(k);
   }
   if(s.kind==='duet'&&k==='nextbeat')return sendKey(k);
   if(['rock','scissors','paper'].includes(k))chosen=true;
   if(['rock','scissors','paper','throw','tap'].includes(k))return sendKey(k);
   if(!walking(s.kind)||linked(s.kind)&&s.lead!==side||!['jump','brake','follow','crouch','slide','dive'].includes(k))return;
  }
  if(['hit','wall'].includes(me.move))return;
  if(k.startsWith('em')){
   const i=Number(k.slice(2));if(!names[i])return;
   if(me.active&&me.emote===i){clear();return;}
   clear();me.active=true;me.emote=i;me.at=now;me.serial++;
   if(now>me.until&&Math.random()<.035){
    me.size=Math.random()<.5?1.56:.56;me.until=now+7000;
    say(me.size>1?'巨大化！':'ミニサイズ！');
   }
   return;
  }
  if(k==='follow'){follow=!follow;me.active=false;return;}
  if(k==='crouch'){me.low=!me.low;me.active=false;return;}
  if(k==='jump'){

   if(!me.move)move('jump');
   return;
  }
  if(actions.includes(k)){
   if(k==='pose'&&!onMound(me)||k==='sit'&&!onBench(me))return;
   if(me.move&&me.move!=='sit'&&k!=='brake')return;
   follow=false;move(k);return;
  }
  if(park.flying(1-side))return say('相手が滑空中です');
  if(!ready)return say('相手の接続を確認中です');
  if(k==='tag')follow=false;
  sendKey(k);
 }
 function receive(m){
  if(closing||m.epoch!==epoch||m.id!==id)return;
  if(!side&&m.more!==undefined){extend(m.more);return;}
  if(typeof m.parkKey==='string'){if(!side){park.action(1,m.parkKey);sent=-Infinity;}return;}
  if(typeof m.cmd==='string'){
   if(park.flying(0)||park.flying(1))return;
   if(!side&&m.cmd.length<12){judge.input(1,m.cmd,now);sent=-Infinity;}
   return;
  }
  if(![m.x,m.y,m.a].every(v=>Number.isFinite(v)&&Math.abs(v)<500)||
    !Number.isSafeInteger(m.serial)||!Number.isInteger(m.emote)||!names[m.emote])return;
  if(side&&validRoom(m.room)&&validTime(m.time)){
   if(!Number.isSafeInteger(m.deadline)||m.deadline%duration!==0||m.deadline<deadline||m.time>m.deadline)return;
   if(m.deadline>deadline)say('3分延長しました');
   deadline=m.deadline;s=m.room;park.receive(m.park);
   offset=m.time-(performance.now()-started);
  }
  ready=m.play===1;
  Object.assign(target,{stands:!!park.world().fx[1-side]?.stand,x:m.x,y:m.y,a:m.a,running:!!m.running});constrain(target,g.park);
  Object.assign(peer,{dash:!!m.dash,low:!!m.low,size:[.56,1.56].includes(m.size)?m.size:1});
  if(ready){
   peer.move=Object.hasOwn(durations,m.move)?m.move:'';
   peer.span=durations[peer.move]||0;
   peer.moveAt=validTime(m.moveAt)?m.moveAt:now;
   peer.active=!!m.active;peer.emote=m.emote;peer.at=validTime(m.at)?m.at:now;
  }else if(m.serial>peer.serial){
   Object.assign(peer,{active:true,emote:m.emote,at:now});
  }
  peer.bank=Number.isFinite(m.bank)?clamp(m.bank,-.55,.55):0;
  peer.serial=m.serial;
 }
 function recordLap(){
  const touching=gap(me,base[lap])<1.85;
  if(touching&&!inside){
   if(lap===0){
    lapStart=now;lap=1;
   }else if(lap===4){
    say('一周！ '+((now-lapStart)/1000).toFixed(2)+' 秒',4000);lap=0;
   }else lap++;
  }
  inside=touching;
  // Start the stopwatch on departure, including when spawning at home.
  if(lap===1&&gap(me,base[0])<1.85)lapStart=now;
  if(lap===1&&gap(me,base[0])>5&&gap(me,base[1])>gap(base[0],base[1]))lap=0;
 }
 function travel(dt){
  let [x,y]=ui.read(),len=Math.hypot(x,y);
  if(len>.1)follow=false;
  if(s.kind&&(!walking(s.kind)||linked(s.kind)&&s.lead!==side)){me.dash=false;return;}
  const sin=Math.sin(ui.input.yaw),cos=Math.cos(ui.input.yaw);
  let vx=(cos*x+sin*y)/Math.max(1,len),vy=(cos*y-sin*x)/Math.max(1,len);
  if(park.steer(side,vx,vy,ui.input.dash,dt)){
   me.dash=ui.input.dash;me.low=false;previousDash=false;follow=false;return;
  }
  me.bank=0;
  const d=gap(me,peer);
  if(follow){
   const speed=clamp((d-1.4)*2,0,1)/Math.max(d,.01);
   vx=(peer.x-me.x)*speed;vy=(peer.y-me.y)*speed;len=Math.hypot(vx,vy);
  }
  if(len>.1){
   if(me.active&&![0,7,32,26].includes(me.emote))me.active=false;
   if(me.move==='sit')me.move='';
  }
  me.dash=ui.input.dash&&len>.1&&!me.low&&!me.move;
  if(previousDash&&len<=.1&&!me.move&&!me.active)move('brake');
  previousDash=me.dash;
  let speed=me.low?2.7:me.dash?12.6:7;
  const u=clamp((now-me.moveAt)/(me.span||1),0,1);
  if(['wall','hit'].includes(me.move)){vx=kx;vy=ky;speed=10*(1-u)**2;}
  else if(['slide','dive','roll','brake'].includes(me.move)||me.active&&[32,26].includes(me.emote)){
   vx=Math.sin(me.a);vy=Math.cos(me.a);
   speed=me.active?(me.emote===26?-2:2.4):me.move==='roll'?7:me.move==='brake'?4*(1-u):14*Math.max(0,1-u*(me.move==='dive'?1.8:1));
  }else if(me.move==='glide'){
   if(len>.1)me.a=Math.atan2(vx,vy);
   vx=Math.sin(me.a);vy=Math.cos(me.a);speed=9;
  }else if(me.move&&me.move!=='jump')speed=0;
  else if(len>.1)me.a=Math.atan2(vx,vy);
  else speed=0;
  const ox=me.x,oy=me.y;
  const wall=advance(me,vx*speed*dt,vy*speed*dt,linked(s.kind)||park.free(0)||park.free(1)?null:peer,g.park);
  if(wall&&(me.dash||me.move==='roll'||me.move==='glide')){
   const n=Math.max(1,Math.hypot(me.x,me.y));
   follow=false;move('wall',-me.x/n,-me.y/n);
  }
  me.running=Math.hypot(me.x-ox,me.y-oy)>.00001;
 }
 function step(t){
  const dt=clamp(t-last,0,80)/1000;last=t;
  now=Math.max(0,t-started+offset);
  const remaining=Math.max(0,Math.ceil((deadline-now)/1000));
  if(remaining<=0||closing||t-started>deadline+1000){
   exit();
   if(side&&t-sent>400){o.session.send({t:'sync-done',epoch,id});sent=t;}
   return;
  }
  if(now>=me.until)me.size=1;
  for(const p of ps){
   if(p.move&&now-p.moveAt>=p.span)p.move='';
   if(p.active&&!lasts(p.emote)&&now-p.at>=1800)p.active=false;
  }
  if(!side)s=judge.state;
  if(round!==s.round){chosen=false;round=s.round;}
  if(rev!==s.rev){
   clear();chosen=false;rev=s.rev;previousDash=false;noteUntil=0;
   if(previousView){Object.assign(ui.input,previousView);previousView=null;}
   if(origin){Object.assign(me,origin);origin=null;}
   if(s.kind&&!walking(s.kind)){
    if(['duet','look','bomb'].includes(s.kind))origin={x:me.x,y:me.y,a:me.a};
    const {yaw,pitch,zoom}=ui.input;
    previousView={yaw,pitch,zoom};
    ui.input.yaw=['dance','photo','duet','toss','back'].includes(s.kind)?0:s.a-Math.PI/2;
    ui.input.pitch=.21;
   }
   if(!s.kind&&gap(me,peer)<contact){
    const a=me.a+(side?Math.PI/2:-Math.PI/2);
    me.x+=Math.sin(a)*1.5;me.y+=Math.cos(a)*1.5;constrain(me,g.park);
   }
  }
  if(o.solo){
   const d=gap(me,peer),a=Math.atan2(me.x-peer.x,me.y-peer.y);
   const stride=Math.min(Math.max(0,d-2.8),dt*7);
   target.x=peer.x+Math.sin(a)*stride;target.y=peer.y+Math.cos(a)*stride;
   target.running=stride>0;target.a=a;
   if(s.kind==='rps')judge.input(1,['rock','paper','scissors'][id<0?Math.floor(now/2000)%3:0],now);
   if(s.kind==='push'&&Math.floor(now/250)!==Math.floor((now-dt*1000)/250))judge.input(1,'tap',now);
   if(s.kind==='look'&&!s.reveal&&!s.end)judge.input(1,directions[Math.floor(Math.random()*4)],now);
   if(s.kind==='bomb'&&s.ball===1&&now>s.land+340+(s.fly%480))judge.input(1,'throw',now);
   if(s.kind==='duet'&&now-s.at>5200)judge.input(1,'nextbeat',now);
   if(s.kind==='catch'&&s.ball===1)judge.input(1,'throw',now);
  }
  const blend=o.solo?1:1-Math.exp(-dt*18);
  if(!s.kind||walking(s.kind)&&(!linked(s.kind)||s.lead!==side)){
   advance(peer,(target.x-peer.x)*blend,(target.y-peer.y)*blend,linked(s.kind)||park.free(side)||park.free(1-side)?null:me,g.park);
   peer.a=target.a;peer.running=target.running;
  }
  travel(dt);
  park.tick(now);
  if(park.phase(1-side)&&!park.flying(1-side))Object.assign(target,{x:peer.x,y:peer.y,a:peer.a});
  if(park.phase(side)){follow=false;me.move='';me.active=false;}
  formation(s,ps,now);
  if(!side){if(!park.flying(0)&&!park.flying(1))judge.tick(now);s=judge.state;}
  if(s.hit>=0&&s.hit!==hit&&now-s.hit<1100){
   hit=s.hit;follow=false;
   const d=Math.max(.1,gap(me,peer));move('hit',(me.x-peer.x)/d,(me.y-peer.y)/d);
  }
  if(!park.flying(side)&&(!s.kind||s.kind==='tag'))recordLap();
  else{lap=0;inside=false;}
  if(t-sent>=80&&o.session.canSendState()){
   const {x,y,a,running,emote,serial,move,moveAt,active,low,dash,size}=me;
   if(o.session.send({...packet,play:1,x,y,a,running,emote,serial,move,moveAt,active,at:me.at<0?0:me.at,
    low,dash,size,bank:me.bank||0,...(side?{}:{room:{...s},deadline,park:park.world(),time:now})}))sent=t;
  }
  ui.update({s,side,now,peer,remaining,chosen,low:me.low,follow,active:me.active||me.move==='sit',
   bench:onBench(me),mound:onMound(me),special:specials[me.model]||[],near:gap(me,peer)<=5.5,
   notice:now<noteUntil?note:'',lap:lap&&now-lapStart>100?'走塁 '+((now-lapStart)/1000).toFixed(1)+'秒 → '+['','一塁','二塁','三塁','本塁'][lap]:''});
 }
 return {id,game:g,receive,step,close(){events.abort();park.close();ui.panel.remove();},
  draw(r,t){drawBreak(r,g,ui,ps,s,side,now,t);}};
}