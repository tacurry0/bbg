// Run with node tests/online-break-v404.cjs. Use separate host and guest globals.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/../dist/'+file+'.js','utf8');
const source=read('app');
const T=require('../dist/vendor/three.module.min.js');
function makeRenderer(){
 const actor=()=>({root:new T.Group(),body:new T.Group(),head:new T.Group(),shadow:{},
  hands:[new T.Group(),new T.Group()],feet:[new T.Group(),new T.Group()]});
 return {camera:new T.PerspectiveCamera(54,.5,.8,750),cameraFocus:new T.Vector3(),width:390,height:800,
  makeVarietyFielder:actor,resetActorPresentation(){},fielders:[actor()],runners:[null,null,null,actor()],canvas:{getBoundingClientRect:()=>({left:0,top:0})},
  poseLeg(){},poseArm(){},actionPivot(){},ball:{position:new T.Vector3(),scale:new T.Vector3()},ballHalo:{},ballShadow:{},trail:{},landing:{},landingInner:{},
  styleGamePlayer(a,g,side,p){a.id=p.id},finishPlayerPresentation(){},renderScene(){},
  project(x,y,z){const v=new T.Vector3(x,y,-z).project(this.camera);assert(Number.isFinite(v.x+v.y));return v},
  animatePlayer(a,x,y){a.root.position.set(x,0,y);a.body.rotation.set(0,0,0)},
  render(g,t,v){this.view=v;v.draw(this,t)}};
}
function section(a,b){
 const start=source.indexOf(a),end=source.indexOf(b,start+1);
 assert(start>=0&&end>start,a);
 return source.slice(start,end);
}
function client(host,home){
 const nodes={},queue=[];
 let now=0,timeout;
 function node(){
  const listeners={};
  return {options:[],add(x){this.options.push(x)},hidden:true,getContext:()=>null,classList:{add(){},toggle(){},contains(){return false}},style:{setProperty(){},removeProperty(){}},append(){},remove(){},
   querySelector:id=>nodes[id]??=node(),querySelectorAll:id=>nodes[id]??=Array.from({length:4},node),
   getBoundingClientRect:()=>({left:0,top:0,right:90,bottom:30,width:90,height:30}),
   addEventListener(type,fn){listeners[type]=fn},fire(type,e){listeners[type]?.(e)}};
 }
 const $=id=>nodes[id]??=node();
 const ctx=vm.createContext({Option:function(t,v){this.value=v},sound(){},settings:{},...node(),$,host,home,console,AbortController,document:{...node(),hidden:false,getElementById:$,createElement:tag=>tag==='nav'?$('parkDock'):$('panel')},
  performance:{now:()=>now},setTimeout:fn=>timeout=fn,clearTimeout:()=>timeout=null,screen:'game',modalKind:'',review:{},playFeedback:{},
  renderPitchDirections:{},updateUI(){},onlineWait(){},renderer:makeRenderer(),
  online:{role:host?'host':'guest',guestBreak:true,started:true,pitchSeq:0,session:{open:true,canSendState:()=>true,send(m){queue.push(JSON.parse(JSON.stringify(m)));return true}}}});
 ctx.window=ctx;
 const run=s=>vm.runInContext(s,ctx);
 for(const file of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pennant','match-polish','play-feel','match-quality','game','online'])run(read(file));
 const bundle=['park-play','field-games','field-controls','field-stage','field-break'].map(name=>
  read(name).replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n');
 const extra=read('field-brawl').replace(/^import .*$/gm,'').replace(/^export /gm,'');
 run(bundle+'\n;Object.assign(window,(()=>{'+extra+';return {ready,profiles,setup,sanction,arena}})());\n'+
  section('const onlineMatchActive=','function onlineWait(')+
  section('function onlineAcquire(','function onlineStartReplay(')+
  section('function onlineSendGameInput(','function onlineRequestSub(')+
  section('function onlineState(','function onlineReceivePose(')+
  section('function onlineHostData(','function applyRemoteSub(')+
  section('function onlineGuestData(','function startOnlineGuestMatch('));
 run(`const game=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:NightTeams.get('owls'),away:NightTeams.get('foxes')},
 homeTeamId:'owls',awayTeamId:'foxes',userHome:window.home,innings:3,conditionSeed:1234,remoteSide:host?(window.home?'away':'home'):null,onlineMatch:true});
 Object.assign(game,{onlineGame:true,mirror:!host,balls:2,strikes:1,outs:1,bases:[true,false,false],baseIds:[game.lineups.away[2].id,null,null],pitch:null});
 game.setPhase('aim');onlineInitSync(online);window.g=game;`);
 const hold=(own=true)=>{$(ctx.g.defending===own?'pitcher-card':'player-card').fire('pointerdown',{button:0,isPrimary:true,clientX:5,clientY:5});};
 return {ctx,queue,run,hold,click(key){
  const el={dataset:{do:key}};el.closest=()=>el;
  $('panel').onclick({target:el});
 },complete(){timeout?.()},tick(ms){now+=ms;run('renderFieldBreak(performance.now())')},receive(m){(host?ctx.onlineHostData:ctx.onlineGuestData)(m)}};
}
for(const home of [true,false]){
 const h=client(true,home),g=client(false,!home);
 function pump(){
  for(let i=0;i<50&&(h.queue.length||g.queue.length);i++){
   while(h.queue.length){
    const m=h.queue.shift();if(m.t==='break-pose'&&m.room)h.lastPose=m;g.receive(m);
   }
   while(g.queue.length){
    const m=g.queue.shift();if(m.t==='break-pose'&&m.play)g.lastPose=m;h.receive(m);
   }
  }
  assert.equal(h.queue.length+g.queue.length,0);
 }
 h.run('onlineTick(game,true)');pump();
 const state=c=>c.run('JSON.stringify([game.phase,game.balls,game.strikes,game.outs,game.baseIds,game.batter.id,game.pitcher.id])');
 const original=state(h);
 assert.equal(original,state(g));
 assert.ok(h.ctx.breakTurn());assert.equal(h.ctx.breakTurn().key,g.ctx.breakTurn().key);
 for(const who of [g,h]){
  who.hold(false);who.complete();pump();assert(!h.ctx.g.paused);
  who.hold();who.ctx.fire('pointerup');who.complete();pump();assert(!h.ctx.g.paused);
  who.hold();who.complete();pump();
  for(const c of [h,g]){assert(c.ctx.g.paused);c.tick(16);assert(c.ctx.renderer.view);assert.equal(c.ctx.renderer.runners[3].id,c.ctx.g.batter.id);assert.equal(c.ctx.renderer.fielders[0].id,c.ctx.g.pitcher.id);}
  pump();
  who.ctx.fire('keydown',{code:'KeyW',key:'w',stopImmediatePropagation(){},preventDefault(){}});
  who.tick(100);assert(who.queue.some(p=>p.t==='break-pose'&&p.running));pump();
  who.ctx.fire('keyup',{code:'KeyW',key:'w',stopImmediatePropagation(){},preventDefault(){}});
  for(let i=0;i<4;i++){who.click('em'+i);who.tick(100);assert(who.queue.some(p=>p.t==='break-pose'&&p.serial===i+1&&p.emote===i));pump();}
  const peer=who===h?g:h;
  peer.tick(100);pump();
  assert.equal(peer.ctx.$('span')[1].textContent,'💃');
  assert(!peer.run('onlineSendGameInput({t:"pitch-decision"})'));
  peer.click('exit');pump();
  for(const c of [h,g]){c.tick(10);assert(!c.ctx.g.paused);assert.equal(state(c),original);}
 }
 // Keep the real sync lock and the two clocks, then exercise the full
 // action path, including guest commands and host-to-guest snapshots.
 h.hold();h.complete();pump();
 function frame(count=1){
  for(let j=0;j<count;j++){h.tick(80);pump();g.tick(80);pump();}
 }
 const room=()=>h.run('fieldBreak')&&h.lastPose.room;
 function agree(key,leader=g){
  const partner=leader===g?h:g;
  leader.click(key);pump();frame();
  assert.equal(room().invite,key);assert.equal(room().kind,'');
  partner.click('accept');pump();frame();
  assert.equal(room().kind,key);assert.equal(room().lead,leader===h?0:1);
 }
 function stop(){g.click('stop');pump();frame();assert.equal(room().kind,'');}
 frame(3);
 h.click('hug');frame();assert.equal(room().invite,'','remote hugs require proximity');
 agree('tag',h);
 h.click('follow');frame(35);
 assert.equal(room().it,1,'touch transfers tag');frame(5);assert.equal(room().it,1,'no instant re-tag');
 stop();
 for(const kind of ['five','hug','arm','ride','head','photo']){
  agree(kind);frame(3);assert.equal(g.ctx.$('output').textContent.includes(h.run('games["'+kind+'"]')),true);
  stop();frame(3);
 }
 for(const key of ['spin','back','toss']){
  agree(key);frame(9);stop();frame(4);
 }
 agree('duet');frame(8);g.click('nextbeat');pump();frame();assert.equal(room().track,25);stop();
 agree('look',h);
 h.click('up');frame();assert.deepEqual(room().show,[-1,-1]);
 g.click('up');pump();frame();assert.deepEqual(room().points,[1,0]);frame(21);
 h.click('left');g.click('right');pump();frame();assert.equal(room().win,0);stop();
 agree('bomb');frame(9);g.click('throw');pump();frame();assert.equal(room().ball,0);
 frame(Math.ceil((room().cool-h.lastPose.time)/80)+1);assert.equal(room().win,1);stop();
 agree('rps');h.click('scissors');frame();assert.deepEqual(room().show,[-1,-1]);
 g.click('rock');pump();frame();assert.equal(room().win,1);frame(30);assert.equal(room().kind,'');
 agree('push');frame(14);for(let j=0;j<10;j++){h.click('tap');frame();}
 assert.equal(room().win,0);stop();
 agree('catch');g.click('throw');pump();frame();assert.equal(room().ball,0);
 assert(room().land>room().fly);frame(9);h.click('throw');frame();assert.equal(room().ball,1);stop();
 h.click('em24');frame(32);assert(h.lastPose.active);
 g.click('join');pump();frame(4);assert.equal(room().kind,'dance');assert.equal(room().track,24);
 stop();
 for(let j=0;j<40;j++){
  h.click('em'+j);frame(2);
  assert.equal(h.lastPose.emote,j);assert.equal(g.ctx.$('span')[1].textContent,h.run('icons['+j+']'));
 }
 h.click('cancel');frame();
 for(const key of ['slide','dive','jump','brake']){
  h.click(key);frame();assert.equal(h.lastPose.move,key);frame(20);
 }
 h.click('exit');pump();frame();h.hold();h.complete();pump();frame(3);
 const press=(code,on)=>h.ctx.fire(on?'keydown':'keyup',{code,key:'',stopImmediatePropagation(){},preventDefault(){}});
 press('KeyD',true);frame(2);
 const x=h.lastPose.x;frame(1);const walk=Math.abs(h.lastPose.x-x);
 press('ShiftLeft',true);const x1=h.lastPose.x;frame(1);
 assert(Math.abs(Math.abs(h.lastPose.x-x1)/walk-1.8)<.001);
 press('KeyD',false);press('ShiftLeft',false);frame();assert.equal(h.lastPose.move,'brake');
 frame(8);h.click('follow');press('ShiftLeft',true);
 let collided=false;
 for(let frameNo=0;frameNo<32;frameNo++){
  frame();
  if(h.lastPose.move==='hit'){
   collided=true;
   assert.equal(g.lastPose.move,'hit');
   break;
  }
 }
 assert(collided,'sprinting into the other player triggers impact');
 press('ShiftLeft',false);frame(18);
 h.click('exit');pump();frame();
 // Approach the outfield at speed. A wall impact must send the avatar back.
 h.hold();h.complete();pump();frame(2);
 if(home)h.click('reverse');
 press('ShiftLeft',true);press('KeyW',true);
 let wall=false;
 for(let n=0;n<165;n++){
  frame();
  if(h.lastPose.move==='wall'){wall=true;break;}
 }
 assert(wall,'outfield impact');
 const wallY=h.lastPose.y;
 press('KeyW',false);press('ShiftLeft',false);frame(5);
 assert(h.lastPose.y<wallY-1,'bounce travels back infield');
 h.click('exit');pump();assert.equal(state(h),original);assert.equal(state(g),original);
 // Home plate fireworks and shared choreography, including invalid input rejection.
 const test=h.run(`(()=>{
  const players=[{x:-1,y:0,active:true,emote:24},{x:1,y:0,active:true,emote:3}];
  const ref=referee(players);
  ref.tick(300);const show=ref.state.boom;
  ref.input(1,'join',400);ref.tick(500);
  return [show,ref.state.kind,ref.state.track,validRoom(ref.state),validRoom({...ref.state,x:Infinity})];
 })()`);
 assert.deepEqual([...test],[300,'dance',24,true,false]);
 h.ctx.online.guestBreak=false;assert(!h.ctx.breakTurn());h.ctx.online.guestBreak=true;
 g.ctx.g._mirrorThrew=true;assert(!g.ctx.breakTurn());g.ctx.g._mirrorThrew=false;
 h.hold();h.complete();pump();h.tick(10);h.tick(60100);pump();assert(g.ctx.g.paused);
 h.tick(119880);pump();assert(g.ctx.g.paused);
 h.tick(20);pump();assert(!g.ctx.g.paused);
 h.hold();h.complete();pump();frame(4);
 g.click('extend');h.click('extend');pump();frame();
 assert.equal(h.lastPose.deadline,360000,'concurrent extensions are counted once');
 h.tick(181000);g.tick(181000);pump();frame();
 assert(g.ctx.g.paused&&h.ctx.g.paused);g.click('extend');pump();frame();
 assert.equal(h.lastPose.deadline,540000);
 h.tick(185000);g.tick(185000);pump();frame();
 agree('duet');frame(4);assert.equal(g.ctx.$('output').textContent.includes('ペアダンス'),true);
 h.tick(175000);pump();assert(!g.ctx.g.paused);assert.equal(state(h),original);
 for(const phase of ['windup','pitch','field','result']){
  h.ctx.g.phase='aim';g.hold();g.complete();h.hold();h.ctx.g.phase=phase;h.complete();pump();assert(!h.ctx.g.paused);assert(!h.ctx.breakTurn());
 }
 h.ctx.g.phase='aim';assert(!h.ctx.online.sync.lock);
}
console.log('PASS field break: both roles, 40 emotes, shared games, impacts, timer and resume');
for(const home of [true,false]){
 const h=client(true,home),g=client(false,!home);
 const pump=()=>{for(let i=0;i<10&&(h.queue.length||g.queue.length);i++){
  while(h.queue.length)g.receive(h.queue.shift());
  while(g.queue.length)h.receive(g.queue.shift());
 }};
 h.run('onlineTick(game,true)');pump();
 for(const c of [h,g]){
  c.run("game.phase='field';game.hit={kind:'live',exitKmh:130};game.field={runners:[]}");
  c.tick(50);
 }
 g.hold(g.ctx.g.defending);g.complete();pump();
 assert(h.run('reserved?.game===game'));assert(!h.ctx.g.paused);
 h.tick(250);assert(!h.ctx.g.paused);
 h.run("game.phase='result';game.phaseTime=950;game.field.runners=[{progress:.7,target:1}]");
 h.tick(80);assert(!h.ctx.g.paused);
 h.run('game.field.runners[0].progress=1');
 assert(h.run('ready(game)'));
 h.run("game.field=null;window.eventRoom=setup(game,reserved.side,1);reserved=null;");
 const a=h.ctx.g,room=h.ctx.eventRoom;
 assert.equal(room.center.x,19.4);
 const batter=room.players.find(p=>p.side===a.side&&!p.pitch&&p.id===a.batter.id);
 const pitcher=room.players.find(p=>p.side!==a.side&&p.pitch);
 const old=a.batter;
 assert(h.ctx.sanction(a,pitcher,batter));assert.notEqual(a.pitcher.id,pitcher.id);
 assert.equal(a.batter.contact,Math.round(old.contact*.8));
 assert(!h.ctx.sanction(a,pitcher,batter));
 const runner=room.players.find(p=>p.side===a.side&&!p.pitch&&p.id===a.baseIds[0]);
 assert(h.ctx.sanction(a,runner,room.players.find(p=>p.side!==a.side&&p.pitch&&p.id===a.pitcher.id)));
 assert.notEqual(a.baseIds[0],runner.id);
 h.run('onlineTick(game,true)');pump();
 assert.equal(g.ctx.g.pitcher.id,a.pitcher.id);
 assert.equal(g.ctx.g.pitcher.velocity,a.pitcher.velocity);
 assert.equal(g.ctx.g.batter.contact,a.batter.contact);
 assert.equal(g.ctx.g.baseIds[0],a.baseIds[0]);
 const solo=client(true,home);
 solo.run("online.started=false;game.onlineGame=false");
 solo.hold();solo.complete();solo.tick(16);
 solo.click('extend');solo.tick(181000);solo.click('duet');solo.tick(16);
 assert(solo.ctx.$('output').textContent.includes('ペアダンス'));
 assert(solo.ctx.g.paused);solo.click('exit');solo.tick(20);assert(!solo.ctx.g.paused);
}
console.log('PASS delayed field request, roster, penalties, mirror and offline resume');

for(const home of [true,false]){
 const h=client(true,home);
 h.run("online.started=false;game.onlineGame=false;game.phase='field';game.hit={kind:'live',exitKmh:130};game.field={runners:[]}");
 h.tick(50);h.hold(h.ctx.g.defending);h.complete();h.tick(500);
 assert(!h.ctx.g.paused);
 h.run("game.phase='result';game.phaseTime=1200;game.field.runners=[{progress:.98,target:1}]");
 h.tick(50);assert(!h.ctx.g.paused);
 h.run("game.field.runners[0].progress=1");
 h.tick(50);assert(h.ctx.g.paused);
 const command=k=>h.ctx.$('panel').onpointerdown({target:{closest:()=>null,dataset:{k},setPointerCapture(){}}});
 command('follow');
 for(let i=0;i<30;i++)h.tick(50);
 command('hit');h.complete();h.tick(50);
 assert.equal(h.ctx.g.incidents.events.length,1);
 for(let i=0;i<110;i++)h.tick(50);
 command('end');h.tick(50);h.tick(3500);assert(!h.ctx.g.paused);
}
console.log('PASS full offline session, pursuit, contact, ejection and exit');
{
 const h=client(true,true),g=client(false,false);
 function pump(){
  for(let i=0;i<10&&(h.queue.length||g.queue.length);i++){
   while(h.queue.length)g.receive(h.queue.shift());
   while(g.queue.length)h.receive(g.queue.shift());
  }
 }
 h.run('onlineTick(game,true)');pump();
 for(const c of [h,g]){
  c.run("game.phase='field';game.hit={kind:'live',exitKmh:130};game.field={runners:[]}");
  c.tick(50);
 }
 g.hold(false);g.complete();pump();assert(!h.ctx.g.paused);
 h.run("game.phase='result';game.phaseTime=1200;game.field=null");
 function frame(){h.tick(50);pump();g.tick(50);pump();}
 frame();assert(g.ctx.g.paused&&h.ctx.g.paused);
 const action=(c,k)=>c.ctx.$('panel').onpointerdown({target:{closest:()=>null,dataset:{k},setPointerCapture(){}}});
 action(g,'follow');pump();for(let i=0;i<15;i++)frame();
 action(g,'hit');g.complete();pump();for(let i=0;i<10;i++)frame();
 assert.equal(h.ctx.g.incidents.events.length,1);assert.equal(g.ctx.g.incidents.events.length,1);
 action(g,'end');pump();frame();assert(h.ctx.g.paused);
 action(h,'end');for(let i=0;i<72;i++)frame();
 assert(!g.ctx.g.paused&&!h.ctx.g.paused);
}
console.log('PASS paired session, guest input, synchronized sanction and joint exit');
{
 const h=client(true,true),panel=h.ctx.$('panel');
 h.run('online.started=false;game.onlineGame=false;game.bench=side=>Array.from({length:35},(_,i)=>({id:side+i,name:"bench"+i}))');
 for(let n=1;n<=2;n++){
  h.run("game.phase='aim'");h.tick(10);
  h.run("game.phase='field';game.hit={kind:'live',exitKmh:105};game.field={runners:[]}");
  h.tick(10);h.hold(true);h.complete();
  h.run("game.phase='result';game.phaseTime=1300");h.tick(20);
  assert(h.ctx.g.paused);assert.equal(h.ctx.g.incidents.starts.length,n);
  const players=h.run('solo.sync.lock.menu.players');
  for(const side of ['home','away'])assert.equal(players.filter(p=>p.side===side).length,20);
  assert(!/\.(bar|stick|pad)[^{}]*\{[^}]*display:\s*none/.test(panel.innerHTML));
  assert.match(panel.querySelector('b').textContent,/^3:00/);
  const [own,opp]=panel.querySelectorAll('select');
  const press=k=>panel.onpointerdown({target:{closest:()=>null,dataset:{k},setPointerCapture(){}},pointerId:2});
  const a=own.value,b=opp.value;
  press('swap');press('next');h.tick(16);
  assert.notEqual(own.value,a);assert.notEqual(opp.value,b);
  press('near');h.tick(16);assert.equal(players[opp.value].side,'away');
  const stick=panel.querySelector('.stick');
  Object.assign(stick,{dataset:{},contains:x=>x===stick,closest:()=>null,setPointerCapture(){}});
  const ev={target:stick,clientX:83,clientY:15,pointerId:1};
  panel.onpointerdown(ev);press('dash');h.tick(40);
  assert.match(panel.querySelector('i').style.transform,/30px/);
  panel.onpointercancel(ev);assert.equal(panel.querySelector('i').style.transform,'');
  h.tick(61000);assert(h.ctx.g.paused);assert.match(panel.querySelector('b').textContent,/^1:59/);
  h.tick(119000);h.tick(3500);assert(!h.ctx.g.paused);
 }
}
console.log('PASS repeat booking, 20 per side, 3 minutes, selection, stick and multi-touch release');

for(const mode of ['walk','arena']){
 const h=client(true,true),g=client(false,false);
 const pump=()=>{for(let n=0;n<12&&(h.queue.length||g.queue.length);n++){
  while(h.queue.length)g.receive(h.queue.shift());
  while(g.queue.length)h.receive(g.queue.shift());
 }};
 const frame=()=>{h.tick(50);pump();g.tick(50);pump();};
 h.run('onlineTick(game,true)');pump();
 if(mode==='walk'){h.hold();h.complete();pump();}
 else{
  for(const c of [h,g]){c.run("game.phase='field';game.hit={kind:'live',exitKmh:130};game.field={runners:[]}");c.tick(50);}
  g.hold(false);g.complete();pump();
  h.run("game.phase='result';game.phaseTime=1200;game.field=null");
 }
 frame();frame();
 const act=k=>g.ctx.$('parkDock').fire('click',{target:{dataset:{park:k}},stopPropagation(){}});
 act('fence');pump();for(let i=0;i<10;i++)frame();
 act('climb');pump();for(let i=0;i<35;i++)frame();
 for(const c of [h,g]){
  const room=c.ctx.renderer.cameraFocus;
  if(c===g)assert(room.y>2&&Math.hypot(room.x,room.z)>70,mode+' guest on terrace');
 }
 act('home');pump();for(let i=0;i<10;i++)frame();
 assert(Math.abs(g.ctx.renderer.cameraFocus.z)<7,mode+' return');
 for(const c of [g,h]){
  const r=c.ctx.renderer;
  for(const a of [...r.runners,...r.fielders,...(r.incidentPool||[])])if(a)a.isMomonga=true;
 }
 for(const c of [h,g]){
  c.ctx.settings={sound:true,characterVoice:true,characterVoiceVolume:60};
  c.ctx.clips=[];
  c.ctx.Audio=class{constructor(src){this.src=src}play(){c.ctx.clips.push([this.src,this.volume]);return Promise.resolve()}pause(){}};
 }
 frame();frame();
 act('power');pump();for(let i=0;i<50;i++)frame();
 assert(g.ctx.renderer.cameraFocus.y>7,mode+' takeoff');
 act('power');pump();for(let i=0;i<25;i++)frame();
 assert(g.ctx.renderer.cameraFocus.y<2,mode+' early landing');
 for(const c of [h,g])assert.deepEqual(c.ctx.clips,[['./assets/audio/momonga-run.mp3',.6]],mode+' once per flight');
 if(mode==='walk'){
  h.ctx.settings.characterVoice=false;
  for(let n=0;n<25;n++)frame();
  g.click('jump');g.click('jump');pump();for(let n=0;n<35;n++)frame();
  assert(g.ctx.renderer.cameraFocus.y>7,'double jump glide');
  assert.equal(g.ctx.clips.length,2);assert.equal(h.ctx.clips.length,1);
 }
}
console.log('PASS guest park menu and synchronized terrace in both modes');
