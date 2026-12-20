import {pose} from './field-stage.js?v=405.2';
const sides=['home','away'],other=s=>s==='home'?'away':'home';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const key=p=>JSON.stringify([p.side,p.pitch,p.id]);
const list=(g,s,p)=>p?g.pitchingStaff[s]:g.teams[s].batters;
const index=(g,s)=>s===g.userSide?'homePitcherIndex':'awayPitcherIndex';
const used=(g,s)=>s===g.userSide?g.usedPitchers:g.usedCpuPitchers;
function weaken(p){
 if(p.shaken)return p;
 const q={...p,shaken:true,name:p.name+' ↓'};
 for(const k of ['contact','power','run','field','arm','control','movement','stamina'])
  if(Number.isFinite(p[k]))q[k]=Math.round(p[k]*(['power','run','arm'].includes(k)?.85:.8));
 if(p.velocity)q.velocity-=5;
 if(p.pitchDetails)q.pitchDetails=Object.fromEntries(Object.entries(p.pitchDetails).map(([k,d])=>[k,d?.speed?{...d,speed:d.speed-5}:d]));
 return q;
}
// Keep club data immutable. Rebuild guest profiles before the lineup delta is read.
export function profiles(g,log){
 if(!log)return;
 if(g._seenIncident===log.events.length){g.incidents=log;return;}
 g.incidents=log;g._seenIncident=log.events.length;
 g.teams={...g.teams};g.pitchingStaff={...g.pitchingStaff};
 for(const side of sides){
  const club=g.teams[side]={...g.teams[side]};
  for(const pitch of [false,true]){
   const changed=p=>log.events.some(e=>e.target.side===side&&e.target.pitch===pitch&&e.target.id===p.id)?weaken(p):p;
   const arr=list(g,side,pitch).map(changed);
   for(const e of log.events)if(e.extra&&e.actor.side===side&&e.actor.pitch===pitch&&!arr.some(p=>p.id===e.extra.id))arr.push(changed(e.extra));
   if(pitch)club.pitchers=g.pitchingStaff[side]=arr;
   else{club.batters=arr;g.lineups[side]=g.lineups[side].map(changed);}
  }
 }
 g._mirrorLineupWire=null;
}
export function sanction(g,actor,target){
 const log=g.incidents,side=actor.side;
 if(side===target.side||log.events.some(e=>key(e.actor)===key(actor)||key(e.actor)===key(target)||key(e.target)===key(target))||
    log.events.filter(e=>e.actor.side===side).length>=2)return false;
 const {pitch,id}=actor,slot=g.lineups[side].findIndex(p=>p.id===id);
 const staff=g.pitchingStaff[side],i=staff.findIndex(p=>p.id===id),active=pitch?g[index(g,side)]===i:slot>=0;
 let sub=pitch?staff.find((p,j)=>j!==i&&!used(g,side).includes(j)):g.bench(side)[0];
 const e={actor,target};
 if(active&&!sub){
  const old=pitch?staff[i]:g.lineups[side][slot];
  sub=e.extra={...old,id:'emergency-'+side+'-'+log.events.length,name:'緊急出場',contact:35,power:35,field:35,arm:35,run:35,velocity:115,control:35,movement:35,stamina:35,pitchDetails:{}};
 }
 log.events.push(e);profiles(g,log);
 if(pitch){
  const history=used(g,side);
  if(!history.includes(i))history.push(i);
  if(active){
   const j=g.pitchingStaff[side].findIndex(p=>p.id===sub.id);
   g[index(g,side)]=j;history.push(j);
   if(g.side!==side){g.stamina=100;g.pitchHistory=[];g.pitchType='fast';}
   g.substitutions.push({type:'pitch',inning:g.inning,half:g.half,side,outId:id,inId:sub.id,outName:actor.name,inName:sub.name});
  }
 }else if(active){
  const b=g.side===side?g.baseIds.indexOf(id):-1;
  g.replaceBatter(slot,sub,b<0?'hit':'run',b<0?null:b,side);
 }else g.removedPlayers[side].push(id);
 if(active)e.sub=sub.name;
 return true;
}
export function summary(log){
 return log?'乱闘 '+log.starts.length+'回　'+log.events.map(e=>'退場 '+e.actor.name+(e.sub?' → '+e.sub:'')+'　能力↓ '+e.target.name).join(' ／ '):'';
}
export function ready(g){
 return g.phase==='result'&&g.phaseTime>620&&!g.homeRunCelebrationPending&&
  (g.phaseTime>=18000||!g.field?.runners?.some(r=>!r.out&&Math.abs(r.progress-(r.target??r.start))>.01));
}
export function setup(g,side,base){
 const log=g.incidents??={starts:[],events:[]};
 log.starts.push(side);
 const center=g.field?.outcome==='hr'?{x:0,y:1}:g.baseCoords?.[base]||{x:0,y:g.hit?.kind==='out'?9:18.4};
 const players=[];
 for(const s of sides){
  const staff=g.pitchingStaff[s],i=g[index(g,s)];
  const group=[[staff[i],true],...g.lineups[s].map(p=>[p,false]),...g.bench(s).map(p=>[p,false]),...staff.flatMap((p,j)=>j!==i&&!used(g,s).includes(j)?[[p,true]]:[])];
  for(const [p,pitch] of group){
   if(!p)continue;
   const a={side:s,id:p.id,name:p.name,pitch};
   if(!players.some(b=>key(b)===key(a)))players.push(a);
  }
 }
 return {center,players,bat:g.batter.id,attack:g.side,dance:Math.random()<.045};
}
const actions=['胸を叩く','指をさす','かかってこい','帽子を投げる','腕まくり','睨む','土下座','泣きまね','死んだふり','逃げ回る','集団ダンス','見て見ぬふり','両手を広げる','羽交い締め','落ち着け','肩を抱く','握手','抱き合う'];
const moves=[21,32,17,33,34,10,16,9,18,6,31,11,37,37,4,15,5,15];
export function arena(g,o,finish,sound,voice){
 const {id,menu}=o.sync.lock,{players,center,attack,bat,dance}=menu;
 const local=g.userSide,host=o.role==='host',start=performance.now(),epoch=o.sync.epoch;
 const packet={t:'break-pose',id,epoch};
 const ps=players.map((p,i)=>{
  const sign=p.side==='home'?1:-1;
  const lead=p.side===attack?!p.pitch&&p.id===bat:p.pitch&&players.find(q=>q.side===p.side&&q.pitch)===p;
  const profile=list(g,p.side,p.pitch).find(q=>q.id===p.id)||p;
  const bench=!p.pitch&&!g.lineups[p.side].some(q=>q.id===p.id);
  const base=g.side===p.side?g.baseIds.indexOf(p.id):-1;
  const pos=lead?{x:center.x+sign*1.6,y:center.y}:base>=0?g.baseCoords[base+1]:
   p.pitch?{x:sign*47,y:56+i%4}:bench||p.side===attack?{x:sign*(17+i%5),y:11+i%6}:
   {x:Math.sin(i*2.4)*24,y:15+i%6*6};
  return {...pos,lead,profile,i,a:0,at:-5000,act:-1,until:0,run:5+(profile.run||55)/20,sign};
 });
 const teams={},gone=i=>g.incidents.events.some(e=>key(e.actor)===key(players[i]));
 for(const s of sides)teams[s]={me:ps.find(p=>p.lead&&players[p.i].side===s)?.i??players.findIndex(p=>p.side===s),x:0,y:0};
 for(const s of sides)teams[s].target=teams[other(s)].me;
 const mine=teams[local],panel=document.createElement('div');
 panel.id='field-incident';
 panel.innerHTML=`<style>
 #game:has(#field-incident)>:not(#stage):not(#field-incident),#stage:has(~ #field-incident)>:not(#game-canvas):not(#rain-overlay){visibility:hidden!important;pointer-events:none!important}
 #field-incident.arena{position:fixed;inset:0;z-index:10000;color:white;touch-action:none;user-select:none;font:bold 13px system-ui;background:linear-gradient(#00172990,transparent 25%,transparent 70%,#00172999)}
 .arena .bar,.arena .pad,.arena .stick,.arena .msg,.arena [hidden]{display:none!important} .arena .ring{position:absolute}
 .arena .bar,.arena .pad{display:flex;gap:5px;flex-wrap:wrap;justify-content:center}
 .arena .bar{top:max(9px,env(safe-area-inset-top));left:2%;right:2%;align-items:center}
 .arena button,.arena select,.arena b,.arena .msg{border:1px solid #ffffff57;background:#061b35ec;color:white;border-radius:12px;padding:9px;font:bold 13px system-ui;max-width:44vw}
 .arena button:active,.arena .on{background:#086e77}
 .arena .pad{right:12px;bottom:max(14px,env(safe-area-inset-bottom));width:min(57vw,320px);justify-content:flex-end}
 .arena .pad button{min-height:42px}
 .arena .pad .hit{background:#aa2838}
 .arena .stick{bottom:18px;left:14px;width:clamp(85px,24vw,116px);aspect-ratio:1;border:2px solid #fff7;background:#10294288;border-radius:50%;display:grid;place-items:center}
 .arena .stick i{background:#bff9ffce;width:38%;height:38%;border-radius:50%}
 .arena .msg{top:25%;left:50%;transform:translateX(-50%);max-width:84%;text-align:center;white-space:pre-line;pointer-events:none}
 .arena [hidden]{display:none!important} .arena .ring{border:3px solid #ff394f;width:56px;height:20px;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none}
 </style><div class="bar"><b></b><select aria-label="操作選手"></select><select aria-label="相手選手"></select><button data-k="end">終了</button></div>
 <div class="stick"><i></i></div><div class="pad"><select aria-label="アクション"><option>エモート</option></select><button data-k="dash">走る</button><button data-k="follow">追跡</button><button data-k="push">押す</button><button data-k="calm">仲裁</button><button data-k="taunt">挑発</button><button class="hit" data-k="hit">叩く 長押し</button></div><div class="msg"></div><div class="ring"></div>`;
 panel.className='arena';document.getElementById('game').append(panel);
 const [own,opp,emo]=panel.querySelectorAll('select'),find=q=>panel.querySelector(q);
 players.forEach((p,i)=>(p.side===local?own:opp).add(new Option((p.side===local?'自 ':'敵 ')+p.name,i)));
 actions.forEach((a,i)=>emo.add(new Option(a,i)));
 let now=0,last=start,sent=-500,yaw=0,pitch=.55,ended=0,closed=false,tip='',until=0,focus=-1,seen=g.incidents.events.length;
 const tags=['操作中','相手','審判'].map((label,i)=>{
  const tag=document.createElement('span');panel.append(tag);
  tag.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-100%);white-space:nowrap;background:#061832db;border-radius:8px;padding:4px 7px;color:'+['#67ffe3','#ff959c','#fff'][i];
  return tag;
 });
 function announce(line){
  if(voice&&globalThis.speechSynthesis&&!speechSynthesis.speaking){
   const u=new SpeechSynthesisUtterance(line);u.lang='ja-JP';speechSynthesis.speak(u);
  }
 }
 const say=(s,n=1500)=>{tip=s;until=now+n;};
 const send=data=>o.session.send({...packet,...data});
 function act(p,k,n=1500){p.at=now;p.act=k;p.until=now+n;}
 function input(side,k,v){
  if(ended)return;
  const c=teams[side],p=ps[c.me],q=ps[c.target];
  if(k==='end'){c.done=true;return;}
  if(k==='me'||k==='target'){
   if(Number.isInteger(v)&&players[v]?.side===(k==='me'?side:other(side))&&!gone(v)){c[k]=v;c.follow=false;}
   return;
  }
  if(k==='follow'){c.follow=!c.follow;return;}
  if(now<(c.cool||0)||gone(c.me))return;
  if(k==='emo'&&Number.isInteger(v)&&actions[v]){
   act(p,v,2300);if(v===10)ps.forEach(a=>{if(!gone(a.i))act(a,10,3800);});
  }else if(k==='taunt')act(p,2);
  else if(k==='calm'){
   act(p,12);for(const a of ps)if(a!==p&&distance(a,p)<4&&!gone(a.i))act(a,21,900);
  }else if(q&&!gone(q.i)&&distance(p,q)<=2.65){
   p.a=Math.atan2(q.x-p.x,q.y-p.y);
   if(k==='push'){q.a=p.a+Math.PI;act(p,18,600);act(q,21,900);}
   if(k==='hit'&&sanction(g,players[p.i],players[q.i])){
    q.a=p.a+Math.PI;act(p,19,900);act(q,20,1700);c.follow=false;
    c.me=ps.find(a=>players[a.i].side===side&&!gone(a.i)).i;
    if(teams[other(side)].target===p.i)teams[other(side)].target=c.me;
   }
  }
  c.cool=now+450;
 }
 function command(k,v){
  if(k==='hit'||k==='push'){
   if(distance(ps[mine.me],ps[mine.target])>2.65)return say('追跡で相手に近づいてください');
   if(k==='hit'&&g.incidents.events.filter(e=>e.actor.side===local).length>=2)return say('この試合の上限です');
   if(k==='hit'&&g.incidents.events.some(e=>key(e.target)===key(players[mine.target])))return say('すでに能力低下中です');
  }
  if(host)input(local,k,v);else send({k,v});
 }
 own.onchange=()=>command('me',+own.value);opp.onchange=()=>command('target',+opp.value);
 emo.onchange=()=>{command('emo',+emo.value);emo.selectedIndex=0;};
 let dx=0,dy=0,drag,stick,hold,dash=false;
 const pad=find('.stick'),knob=find('i');
 function move(e){
  if(e.pointerId===stick){
   const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(b.width*.32,Math.hypot(x,y));
   dx=x/d;dy=-y/d;knob.style.transform='translate('+dx*30+'px,'+(-dy*30)+'px)';
  }else if(drag?.id===e.pointerId){
   yaw=drag.yaw+(e.clientX-drag.x)*.009;pitch=clamp(drag.pitch+(e.clientY-drag.y)*.005,.18,1.24);
  }
 }
 panel.onpointerdown=e=>{
  if(e.target.closest('select'))return;
  const k=e.target.dataset.k;
  if(k==='hit'){
   const from=mine.me,to=mine.target;
   clearTimeout(hold);hold=setTimeout(()=>{if(from===mine.me&&to===mine.target)command('hit');},500);
  }else if(k==='dash')dash=true;
  else if(k)command(k);
  else if(pad.contains(e.target))stick=e.pointerId;
  else drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,pitch};
  e.target.setPointerCapture(e.pointerId);move(e);
 };
 panel.onpointermove=move;
 panel.onpointerup=panel.onpointercancel=e=>{
  if(e.target.dataset.k==='hit')clearTimeout(hold);
  if(e.target.dataset.k==='dash')dash=false;
  if(stick===e.pointerId){stick=null;dx=dy=0;knob.style.transform='';}
  if(drag?.id===e.pointerId){
   if(e.type==='pointerup'&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10){
    const a=ps.filter(a=>a.point&&!gone(a.i)&&players[a.i].side!==local).sort((a,b)=>distance(a.point,drag)-distance(b.point,drag))[0];
    if(a&&distance(a.point,drag)<50)command('target',a.i);
   }
   drag=null;
  }
 };
 function simulate(dt){
  const scrum={x:center.x+2*Math.sin(now/2600),y:center.y+Math.sin(now/1800)};
  for(const p of ps){
   const c=teams[players[p.i].side],human=c.me===p.i&&(!o.solo||c===mine),q=ps[c.target];
   const t=now/1000+p.i*2.4,role=p.i%8,active=p.until>now;
   let x=0,y=0,speed=p.run;
   function seek(a,d=.4){
    const n=distance(p,a);
    if(n>d){x=(a.x-p.x)/n;y=(a.y-p.y)/n;}
   }
   if(gone(p.i)){
    if(!active)seek(now-p.at<1550?scrum:{x:p.sign*23,y:13});
   }else if(active&&[20,21].includes(p.act)){
    x=Math.sin(p.a+Math.PI);y=Math.cos(p.a+Math.PI);speed=3;
   }else if(active&&p.act===9){x=p.sign;y=.5;}
   else if(human){
    if(Math.hypot(c.x,c.y)>.1){x=c.x;y=c.y;c.follow=false;}
    else if(c.follow)seek(q,1.6);
    speed=c.dash?12:6;
   }else if(now>350+p.i%5*150){
    const radius=[1,2,2,3,2,9,6,5][role],a=t*.55;
    let goal={x:scrum.x+radius*Math.sin(a),y:scrum.y+radius*Math.cos(a)};
    if(role===3||role===4)goal=ps[c.me];
    if(role===1||p.lead)goal=ps[teams[other(players[p.i].side)].me];
    if(role<2&&now>18000&&now%20000<9000)goal={x:center.x+8,y:center.y+5};
    seek(goal,role===3?1.4:1);
    if(!active&&distance(p,goal)<2.5)act(p,[18,2,12,13,14,11,4,10][role],1200);
   }
   p.running=Math.hypot(x,y)>.1;
   if(p.running){p.a=Math.atan2(x,y);p.x+=x*speed*dt;p.y+=y*speed*dt;}
   else if(!active)p.a=Math.atan2(q.x-p.x,q.y-p.y);
  }
  for(const a of ps)for(const b of ps){
   if(a.i>=b.i||gone(a.i)||gone(b.i))continue;
   const d=distance(a,b);if(d>1.28)continue;
   const x=(d?(a.x-b.x)/d:1)*(1.28-d)/2,y=d?(a.y-b.y)/d*(1.28-d)/2:0;
   a.x+=x;a.y+=y;b.x-=x;b.y-=y;
  }
  for(const p of ps){p.y=clamp(p.y,-2,78);p.x=clamp(p.x,-p.y-9,p.y+9);}
 }
 function receive(m){
  if(m.id!==id||m.epoch!==epoch)return;
  if(host){
   const s=other(local);
   if(m.k)input(s,m.k,m.v);
   if(Number.isFinite(m.x)&&Number.isFinite(m.y)&&Math.hypot(m.x,m.y)<=1.01)Object.assign(teams[s],{x:m.x,y:m.y,dash:!!m.dash,stamp:now});
  }else if(m.rows?.length===ps.length){
   Object.assign(mine,m.control);
   ps.forEach((p,i)=>{const [x,y,a,running,act,age,left]=m.rows[i];Object.assign(p,{x,y,a,running,act,at:now-age,until:now+left});});
   if(m.done&&!ended)ended=now||1;
  }
 }
 function step(t){
  now=t-start;const dt=clamp(t-last,0,80)/1000;last=t;
  const x=dx*Math.cos(yaw)+dy*Math.sin(yaw),y=dy*Math.cos(yaw)-dx*Math.sin(yaw);
  if(host){
   Object.assign(mine,{x,y,dash});
   const c=teams[other(local)];if(now-c.stamp>500)c.x=c.y=0;
   if(!ended&&(now>=60000||mine.done&&(o.solo||c.done)))ended=now||1;
   if(!ended)simulate(dt);
   if(dance&&now>8000&&!mine.party){mine.party=true;input(local,'emo',10);}
   if(!o.solo&&t-sent>90&&o.session.canSendState()){
    send({control:c,done:!!ended,rows:ps.map(p=>[+p.x.toFixed(2),+p.y.toFixed(2),+p.a.toFixed(2),p.running,p.act,Math.round(now-p.at),Math.round(p.until-now)])});sent=t;
   }
  }else if(t-sent>65){send({x,y,dash});sent=t;}
  if(seen!==g.incidents.events.length){
   seen=g.incidents.events.length;const e=g.incidents.events.at(-1);
   focus=players.findIndex(p=>key(p)===key(e.actor));say('退場！ '+e.actor.name+'\n'+e.target.name+'　能力低下',2300);sound('out');announce(e.actor.name+'、退場です！');
  }
  if(!until){say('両軍が飛び出しました！',1800);sound('great');announce('両軍の選手が一斉に飛び出しました！');}
  own.value=mine.me;opp.value=mine.target;
  for(const opt of [...own.options,...opp.options])opt.disabled=gone(+opt.value);
  find('b').textContent=Math.max(0,Math.ceil((60000-now)/1000))+'秒  '+distance(ps[mine.me],ps[mine.target]).toFixed(1)+' m';
  find('[data-k=follow]').classList.toggle('on',!!mine.follow);
  const msg=find('.msg');msg.hidden=!ended&&now>until&&!mine.done;
  msg.textContent=ended?'両軍に警告\n'+summary(g.incidents):now<until?tip:'相手の終了を待っています';
  if(!closed&&(host&&ended&&now-ended>3400||now>66500)){closed=true;finish(id);}
 }
 function draw(r,t){
  const cam=r.camera,me=ps[mine.me],p=focus>=0&&now<until?ps[focus]:me;
  const rad=(p===me?13:7)+Math.max(0,15-now/130),back=rad*Math.cos(pitch);
  cam.clearViewOffset();cam.fov=54;
  cam.position.set(p.x-Math.sin(yaw)*back,1.6+rad*Math.sin(pitch),Math.cos(yaw)*back-p.y);
  r.cameraFocus.set(p.x,1.6,-p.y);cam.lookAt(r.cameraFocus);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  r.ball.visible=r.ballHalo.visible=r.ballShadow.visible=r.trail.visible=r.landing.visible=r.landingInner.visible=false;
  const pool=r.incidentPool??=[],rect=r.canvas.getBoundingClientRect(),undo=[];
  const ring=find('.ring');ring.hidden=true;
  function label(i,a,name){
   const top=r.project(a.x,3.7,a.y),el=tags[i];
   el.hidden=(a.x-p.x)*Math.sin(yaw)+(a.y-p.y)*Math.cos(yaw)<-back||top.y<10;
   el.textContent=name;el.style.left=rect.left+top.x+'px';el.style.top=rect.top+top.y+'px';
  }
  const extras=r.incidentCaps??=[];
  try{
   for(const a of ps){
    if(gone(a.i)&&now-a.at>6500)continue;
    const actor=pool[a.i]??=r.makeVarietyFielder(a.i+1);
    r.resetActorPresentation(actor);r.styleGamePlayer(actor,g,players[a.i].side,a.profile);
    r.animatePlayer(actor,a.x,a.y,a.a,t,a.running,0,1);
    if(actor.glove)actor.glove.visible=false;
    if(a.i===mine.me)label(0,a,players[a.i].name);
    if(a.i===mine.target)label(1,a,players[a.i].name);
    if(a.act===3||a.act===20){
     const crown=actor.head.getObjectByName('cloth-cap');
     if(crown){
      if(!extras[a.i]){extras[a.i]=crown.clone();r.scene.add(extras[a.i]);}
      const cap=extras[a.i],u=clamp((now-a.at)/1100,0,1);
      cap.visible=true;cap.position.set(a.x+u*2,Math.max(.12,2.4*(1-u)+Math.sin(Math.PI*u)*3),-a.y-u);
      cap.rotation.x=u*6.28;
      const shown=crown.visible;crown.visible=false;undo.push(()=>crown.visible=shown);
     }
    }
    if(a.until>now){
     const k=a.act,move=k===19?'punch':k>=20?'hit':'';
     pose(r,actor,{...a,active:k<18,emote:moves[k],move,moveAt:a.at,span:a.until-a.at}, {kind:k===17||k===13?'hug':k===15?'arm':k===16?'five':'',lead:0,at:a.at},0,now,undo);
    }
    const u=r.project(a.x,1.55,a.y);a.point={x:rect.left+u.x,y:rect.top+u.y};
    if(a.i===mine.target){
     const f=r.project(a.x,.1,a.y);ring.hidden=false;ring.style.left=rect.left+f.x+'px';ring.style.top=rect.top+f.y+'px';
    }
   }
   const ump=pool[ps.length]??=r.makeVarietyFielder(0);
   r.resetActorPresentation(ump);
   const ref=focus>=0&&now<until?ps[focus]:center;
   const judge={x:ref.x+Math.cos(now/700)*1.7,y:ref.y+2.4};
   r.animatePlayer(ump,judge.x,judge.y,Math.PI,t,true,0,.75);
   if(ump.glove)ump.glove.visible=false;
   ump.capMat?.color.set(0x121722);
   pose(r,ump,{active:true,emote:ref===center?37:36,at:now-500,moveAt:0},{kind:'',at:0,lead:0},0,now,undo);
   label(2,judge,ref===center?'審判':'退場！');
   r.renderScene(g);
  }finally{
   for(const f of undo)f();
   for(const cap of extras)if(cap)cap.visible=false;
   for(const a of pool)if(a)a.root.visible=a.shadow.visible=false;
  }
 }
 return {game:g,id,step,draw,receive,close(){clearTimeout(hold);panel.remove();}};
}
