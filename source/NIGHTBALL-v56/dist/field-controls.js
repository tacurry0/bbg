import {games,needsNear,activeDance,throws,walking,linked,directions,arrows} from './field-games.js?v=412';

export const names=[
 'ジャンプ','回転','おじぎ','ダンス','手を振る','拍手','ふらふら','回転ジャンプ',
 '大笑い','号泣','激怒','照れる','驚く','落ち込む','ドヤ顔','ハート',
 '土下座','挑発','死んだふり','寝転ぶ','駄々をこねる','筋肉自慢','変顔','敬礼',
 '盆踊り','ロボット','ムーンウォーク','ブレイクダンス','腰振り','左右ステップ','くねくね','ラインダンス',
 '確信歩き','バット投げ','ガッツポーズ','空振り三振','アウト','セーフ','投球練習','ホームラン'
];
export const icons=Array.from('🙌🌀🙇💃👋👏😵🚀😂😭😡😊😲😞😏💗🧎😜💀💤😫💪🤪🫡🏮🤖🌙🤸🍑🎵〰🕺🚶🏏✊💨👊👐⚾🎆');
const categories=['基本','感情','ネタ','ダンス','野球'];
const labels={jump:'ジャンプ',slide:'スライディング',dive:'ヘッドスライド',crouch:'しゃがむ',follow:'追いかける',
 brake:'急停止',pose:'マウンド決め',sit:'腰掛ける',tail:'しっぽ回し',punch:'猫パンチ',groom:'毛づくろい',
 hiss:'威嚇',stretch:'もちもち',roll:'転がる',puff:'ほっぺ',glide:'滑空'};
export const actions=Object.keys(labels);
const button=(key,label)=>`<button data-do="${key}">${label}</button>`;
const css=`
#game:has(#field-break)>:not(#stage):not(#field-break),#game #stage:has(~ #field-break)>:not(#game-canvas):not(#rain-overlay){visibility:hidden!important;pointer-events:none!important}
#field-break{position:fixed;inset:0;z-index:9999;touch-action:none;user-select:none;color:#fff;font:700 clamp(12px,3.5vw,15px)/1.2 system-ui,sans-serif;--ink:#061b35e8;--line:#b5eaff70;--aqua:#70f7de;--safe:max(12px,env(safe-area-inset-bottom));background:linear-gradient(#03153390,transparent 25%,transparent 65%,#04172a85)}
#field-break *{box-sizing:border-box}
#field-break [hidden]{display:none!important}
#field-break button,#field-break b,#field-break output,#field-break .guide{font:inherit;color:white;background:var(--ink);padding:8px 11px;border:1px solid var(--line);border-radius:16px;box-shadow:0 2px 6px #00132b40;white-space:nowrap;letter-spacing:0}
#field-break button{touch-action:none;min-height:44px;cursor:pointer}
#field-break button:active,#field-break .on,#field-break [data-do=accept],#field-break [data-do=join],#field-break [data-do=tap],#field-break [data-do=throw]{background:var(--aqua);color:#072236}
#field-break button:disabled{opacity:.48}
#field-break header,#field-break footer,#field-break nav,#field-break .choices,#field-break .quick{display:flex;align-items:center;gap:6px;justify-content:center}
#field-break header,#field-break footer{position:absolute;left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));justify-content:space-between;z-index:2}
#field-break header{top:calc(8px + env(safe-area-inset-top))}
#field-break header button{font-size:12px;padding:7px 9px}
#field-break .timer{display:flex;align-items:center;background:#061b35e8;border:1px solid var(--line);border-radius:15px;overflow:hidden}
#field-break .timer b{background:none;border:0;min-width:55px;padding:6px;box-shadow:none}
#field-break [data-do=extend]{border:0;border-radius:0;background:#145650;color:#a0ffde;min-height:40px}
#field-break .quick .arrows{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
#field-break .arrows button{min-width:44px;font-size:20px}
@media(max-width:380px){#field-break header button{padding:6px 5px;font-size:11px}#field-break header,#field-break header nav{gap:3px}#field-break .timer b{font-size:15px;min-width:48px;padding:4px}}
@media(max-height:480px){#field-break .quick:has(.arrows){max-width:55%;left:50%}}
#field-break b{font:800 17px ui-monospace,monospace;border-radius:14px;min-width:70px;text-align:center}
#field-break footer{bottom:var(--safe);align-items:flex-end}
#field-break i{display:grid;place-items:center;background:#09244788;border-radius:50%;border:2px solid #ffffffb5;width:clamp(88px,28vw,124px);aspect-ratio:1;box-shadow:inset 0 0 0 12px #d3eaff14}
#field-break i:before{content:'';width:42%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 32% 22%,white,#63eadf 47%,#0798bd);border:2px solid white;transform:var(--stick)}
#field-break .pad{display:grid;grid-template-columns:repeat(2,min(26vw,92px));gap:6px}
#field-break .pad button{padding:4px 2px;min-height:49px;border-radius:19px}
#field-break .pad [data-do=dash]{background:#00786cdd;border-color:var(--aqua)}
#field-break .pad [data-do=dash].on{background:var(--aqua)}
#field-break .pad [data-do=menu]{background:#145cabed}
#field-break .quick,#field-break output,#field-break .guide{position:absolute;left:50%;transform:translateX(-50%);text-align:center}
#field-break .quick{bottom:calc(var(--safe) + 130px);max-width:98%;flex-wrap:wrap;z-index:2}
#field-break output{top:calc(61px + env(safe-area-inset-top));max-width:96%;white-space:normal;pointer-events:none;line-height:1.5;font-size:13px}
#field-break .guide{top:28%;color:var(--aqua);pointer-events:none}
#field-break .sheet{position:absolute;inset:0;display:grid;place-items:center;z-index:7;background:#02132980}
#field-break article{width:min(380px,96vw);max-height:94dvh;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;padding:12px;background:linear-gradient(145deg,#112f50f7,#06162cf7);border:1px solid var(--line);border-radius:26px;box-shadow:0 12px 48px #00142f88;text-align:center}
#field-break article,#field-break article *{touch-action:pan-y}
#field-break:has(.sheet:not([hidden])) .park-tools{visibility:hidden}
#field-break .grid button[data-do=look],#field-break .grid button[data-do=bomb]{background:#144674;border-color:#7bd3ff}
#field-break .grid button[data-do=duet],#field-break .grid button[data-do=spin],#field-break .grid button[data-do=toss],#field-break .grid button[data-do=back]{background:#114b50;border-color:#52e9c4}
@media(max-width:355px){#field-break .grid button{font-size:11px;padding:2px}}
#field-break article nav{margin-bottom:8px;gap:3px}
#field-break article nav button{flex:1;padding:4px;font-size:12px}
#field-break .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
#field-break .grid button{padding:4px;font-size:12px;white-space:normal;border-radius:12px}
#field-break h4{font:inherit;font-size:12px;color:var(--aqua);margin:12px 0 7px}
#field-break aside{width:min(80vw,308px,67dvh);aspect-ratio:1;margin:auto;position:relative;background:radial-gradient(circle,#0d4562 0 22%,transparent 23% 25%,#173d59 26% 51%,transparent 52%);border-radius:50%}
#field-break aside button{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);padding:2px;width:29%;border-radius:15px;font-size:11px;white-space:normal;line-height:1.1}
#field-break aside em{display:block;font:22px/1.25 system-ui}
#field-break aside .center{top:50%;left:50%;width:26%;color:var(--aqua)}
#field-break span,#field-break .fx{position:absolute;transform:translate(-50%,-100%);text-shadow:0 2px 5px #001b31;pointer-events:none;font-size:23px;white-space:nowrap}
#field-break .fx{inset:0;transform:none;width:100%;height:100%}
#field-break.clean{background:none}
#field-break.clean>:not(.fx){visibility:hidden;pointer-events:none}
@media(max-height:480px){#field-break i{width:84px}#field-break .quick{bottom:var(--safe);left:45%;max-width:36%}#field-break .pad button{min-height:42px}#field-break output{top:53px}#field-break aside{aspect-ratio:auto;width:min(90vw,340px);height:min(70dvh,285px)}#field-break aside em{font-size:18px}#field-break article{padding:6px;width:min(480px,96vw)}#field-break .grid{grid-template-columns:repeat(4,1fr)}}
@media(max-height:350px){#field-break aside{height:205px}#field-break aside button{font-size:10px}}
`;

export function controls(signal,command){
 const panel=document.createElement('section');
 panel.id='field-break';
 panel.innerHTML=`<style>${css}</style><canvas class="fx"></canvas><span></span><span></span>
 <header>${button('exit','試合に戻る')}<div class="timer"><b></b>${button('extend','＋3分')}</div><nav>${button('reverse','視点反転')}${button('hide','撮影')}</nav></header>
 <output hidden></output><div class="guide" hidden></div><div class="quick"></div>
 <footer><i aria-label="移動"></i><div class="pad">${button('wheel','エモート')}${button('jump','ジャンプ')}${button('menu','アクション')}${button('dash','ダッシュ')}</div></footer>
 <div class="sheet" hidden><article></article></div>`;
 document.getElementById('game').append(panel);
 const q=x=>panel.querySelector(x),sheet=q('.sheet'),article=q('article'),pad=q('i'),dash=q('[data-do=dash]');
 const input={dx:0,dy:0,dash:false,zoom:10,yaw:0,pitch:.36};
 const keys=new Set(),touches=new Map();
 let pointer=null,runner=null,hold=null,category=0,lastQuick='',context={},press=false;
 function close(){sheet.hidden=true;}
 function wheel(){
  sheet.hidden=false;
  article.innerHTML='<nav>'+categories.map((c,i)=>button('cat'+i,c)).join('')+'</nav><aside>'+
   Array.from({length:8},(_,i)=>{
    const n=category*8+i,a=i*Math.PI/4;
    return `<button style="--x:${50+40*Math.sin(a)}%;--y:${50-40*Math.cos(a)}%" data-do="em${n}" aria-label="${names[n]}"><em>${icons[n]}</em>${names[n]}</button>`;
   }).join('')+'<button class="center" data-do="cancel">解除</button></aside>';
  q('[data-do=cat'+category+']').classList.add('on');
 }
 function menu(){
  const {special=[],near,bench,mound,low,follow,s}=context;
  const list=['slide','dive','crouch','follow','brake'];
  if(!s?.kind)list.push(...special,...(bench?['sit']:[]),...(mound?['pose']:[]));
  sheet.hidden=false;
  article.innerHTML='<nav>'+button('cancel','動作を解除')+button('close','閉じる ×')+'</nav><div class="grid">'+
   list.map(k=>button(k,k==='crouch'&&low?'立ち上がる':k==='follow'&&follow?'追尾をやめる':labels[k])).join('')+
   '</div>'+(s?.kind?'':'<h4>ふたりで遊ぶ'+(near?'　／　相手を誘う':'　／　5.5 m 以内で全て解放')+'</h4><div class="grid">'+
   Object.keys(games).filter(k=>k!=='dance').map(k=>`<button data-do="${k}" ${!near&&needsNear(k)?'disabled':''}>${games[k]}</button>`).join('')+'</div>');
 }
 function click(k){
  if(k==='menu')return menu();
  if(k==='wheel'&&!context.s?.kind)return wheel();
  if(/^cat[0-4]$/.test(k)){category=+k.slice(3);return wheel();}
  close();
  if(k==='hide'){panel.classList.add('clean');return;}
  if(k==='reverse'){input.yaw+=Math.PI;input.pitch=.36;return;}
  if(k!=='close'&&k!=='dash')command(k);
 }
 panel.onclick=e=>{
  if(press){press=false;return;}
  if(e.target===sheet)return close();
  const k=e.target.closest('button')?.dataset.do;
  if(k)click(k);
 };
 const dist=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y);};
 function steer(e){
  const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const scale=Math.max(r.width*.32,Math.hypot(x,y));
  input.dx=x/scale;input.dy=-y/scale;
  pad.style.setProperty('--stick',`translate(${input.dx*65}%,${-input.dy*65}%)`);
 }
 panel.oncontextmenu=e=>e.preventDefault();
 panel.onpointerdown=e=>{
  if(e.button!==0)return;
  press=false;
  if(panel.classList.contains('clean')){panel.classList.remove('clean');press=true;return;}
  if(!sheet.hidden)return;
  const id=e.pointerId;
  if(e.target===pad&&pointer===null){pointer=id;pad.setPointerCapture(id);steer(e);}
  else if(e.target===dash){runner=id;dash.setPointerCapture(id);}
  else if(e.target.dataset.do==='wheel'){
   hold={id,timer:setTimeout(()=>{press=true;wheel();},290)};
  }else if(!e.target.closest('button,i,b')){
   touches.set(id,{x:e.clientX,y:e.clientY});panel.setPointerCapture(id);
  }
 };
 panel.onpointermove=e=>{
  if(e.pointerId===pointer)return steer(e);
  const t=touches.get(e.pointerId);
  if(!t)return;
  const speed=Math.PI/Math.min(panel.clientWidth,panel.clientHeight),two=touches.size===2;
  const before=two?dist():0;
  if(!two){
   input.yaw-=(e.clientX-t.x)*speed;
   input.pitch=Math.min(1.12,Math.max(.10,input.pitch+(e.clientY-t.y)*speed*.55));
  }
  t.x=e.clientX;t.y=e.clientY;
  if(two&&before>1)input.zoom=Math.max(5,Math.min(23,input.zoom*before/Math.max(1,dist())));
 };
 panel.onwheel=e=>{if(sheet.hidden)input.zoom=Math.max(5,Math.min(23,input.zoom+Math.sign(e.deltaY)));};
 function release(id){
  if(id===pointer){pointer=null;input.dx=input.dy=0;pad.style.removeProperty('--stick');}
  if(id===runner)runner=null;
  if(id===hold?.id){clearTimeout(hold.timer);hold=null;}
  touches.delete(id);
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])panel.addEventListener(event,e=>release(e.pointerId));
 function reset(){release(pointer);release(runner);if(hold)release(hold.id);touches.clear();keys.clear();}
 signal.addEventListener('abort',reset);
 window.addEventListener('blur',reset,{signal});
 document.addEventListener('visibilitychange',reset,{signal});
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(e.key==='Tab'||e.key==='Enter')return;
  e.stopImmediatePropagation();e.preventDefault();
  if(type==='keyup'){keys.delete(e.code);return;}
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='Escape'){
   if(panel.classList.contains('clean'))panel.classList.remove('clean');
   else if(!sheet.hidden)close();else click('exit');
   return;
  }
  const k=({Space:'jump',KeyE:'wheel',KeyQ:'menu',KeyC:'crouch',KeyF:'follow',KeyZ:'slide',KeyX:'dive',KeyB:'brake'})[e.code];
  if(k)click(k);
  if(/^[1-8]$/.test(e.key))click('em'+(category*8+Number(e.key)-1));
 },{signal,capture:true});
 const key=(a,b)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b));
 const quick=q('.quick'),out=q('output'),clock=q('b');
 function update(c){
  context=c;
  const {s,side,now,near,peer,remaining,notice,lap,low,follow,bench,mound,active}=c;
  let info='',html='';
  if(s.kind){
   info=games[s.kind];
   if(s.kind==='tag')info+=(s.it===side?'　あなたが鬼':'　逃げろ！')+(s.cool>now?'　交代まで '+Math.ceil((s.cool-now)/1000)+'秒':'');
   if(s.kind==='look'){
    const score=s.points[side]+' − '+s.points[1-side];
    const role=s.it===side?'指をさす':'顔を向ける';
    info=score+'　'+(s.reveal?'指 '+arrows[s.show[s.it]]+'　顔 '+arrows[s.show[1-s.it]]:c.chosen?'相手を待っています':role+'　先に2点');
    if(!c.chosen&&!s.reveal)html='<div class="arrows">'+directions.map((k,j)=>button(k,arrows[j])).join('')+'</div>';
   }
   if(s.kind==='bomb'&&!s.end){
    info='爆弾パス　'+(s.ball===side?'あなた':'相手')+'　'+Math.max(0,(s.cool-now)/1000).toFixed(1)+'秒';
    if(s.ball===side&&now>=s.land)html=button('throw','渡す！');
   }
   if(s.kind==='duet'){info+='　'+names[s.track];html=button('nextbeat','振付を変更');}
   if(s.kind==='rps'){
    if(s.end)info=throws[s.show[side]]+'　対　'+throws[s.show[1-side]];
    else if(c.chosen)info='相手の手を待っています';
    else html=['rock','scissors','paper'].map((k,i)=>button(k,throws[i])).join('');
   }
   if(s.kind==='push'&&!s.end){
    const n=s.meter*(side?-1:1);
    info=now<s.at+1000?'構えて…':'連打！　'+(n>0?'+':'')+n+' / 10　残り '+Math.ceil((s.at+11000-now)/1000)+'秒';
    html=button('tap','押す！');
   }
   if(s.win!==-2)info+='　'+(s.win===-1?'あいこ':s.win===side?'勝ち！':'負け…');
   if(s.kind==='catch'&&s.ball===side&&now>=s.land)html=button('throw','投げる');
   if(['arm','head','ride'].includes(s.kind))info+=s.lead===side?'　移動できます':'　相手が移動中';
   html+=button('stop','やめる');
  }else if(s.invite){
   info=games[s.invite]+(s.from===side?' に誘っています':' のお誘い');
   if(s.from!==side)html=button('accept','参加する');
   html+=button('stop',s.from===side?'取消':'断る');
  }else{
   if(near&&activeDance(peer))html+=button('join','一緒に踊る');
   if(active||low||follow)html+=button('cancel','解除');
   else if(bench)html+=button('sit','ベンチで休む');
   else if(mound)html+=button('pose','決めポーズ');
   info=[follow?'追尾中':'',low?'しゃがみ中':'',lap].filter(Boolean).join('　');
  }
  if(lastQuick!==html){quick.innerHTML=html;lastQuick=html;}
  out.textContent=notice||info;out.hidden=!out.textContent;
  clock.textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
  clock.style.color=remaining<=10?'#ffad94':'';
  const lock=s.kind&&(!walking(s.kind)||linked(s.kind)&&s.lead!==side);
  q('footer').hidden=!!lock;
  q('[data-do=wheel]').disabled=!!s.kind;
  if(!sheet.hidden&&(lock||s.kind&&q('aside')))close();
  if(!sheet.hidden&&q('.grid'))for(const k of Object.keys(games)){
   const b=q('[data-do='+k+']');if(b)b.disabled=!!s.kind||!near&&needsNear(k);
  }
 }
 return {panel,input,update,tags:panel.querySelectorAll('span'),guide:q('.guide'),fx:q('.fx'),
  read(){
   input.dash=runner!==null||keys.has('ShiftLeft')||keys.has('ShiftRight');
   dash.classList.toggle('on',input.dash);
   return [input.dx+key('D','Right')-key('A','Left'),input.dy+key('W','Up')-key('S','Down')];
  }};
}
