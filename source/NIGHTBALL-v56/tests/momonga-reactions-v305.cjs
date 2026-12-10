// Exercise the authoritative clip selection and the Web Audio queue.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../dist'),src=f=>fs.readFileSync(path.join(root,f),'utf8');
const store=new Map();Object.assign(globalThis,{window:globalThis,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','festival','derby','real-board','variety','game'])vm.runInThisContext(src(f+'.js'),{filename:f+'.js'});
const ID=NightCustomTeams.MOMONGA_ID,M=NightCustomTeams.get(ID),O=NightTeams.get('npb-g');
function make({bat='home',defense=true,opts={},roll=.1,mirror=false}={}){
 const events=[],mom=defense?(bat==='home'?'away':'home'):bat;
 const g=new NightGame('match','standard',(type,data)=>{if(type==='character-voice')events.push(data);},{clubs:{home:mom==='home'?M:O,away:mom==='away'?M:O},park:'tokyo-dome',manualRunning:false,weather:'clear',wind:0,conditionSeed:'voice-test',...opts});
 g.half=bat==='home'?'bottom':'top';g.mirror=mirror;
 if(roll!==null)g.characterVoiceRoll=()=>roll;
 return {g,events,clips:()=>events.flatMap(e=>e.kinds.map(k=>e.variants?.[k]||k))};
}
for(const bat of ['home','away'])for(const [angle,kind] of [[6,'ground'],[50,'fly']]){
 for(const [roll,expected] of [[0,kind],[.59999,kind],[.6,'oi1'],[.79999,'oi1'],[.8,'oi2'],[.99999,'oi2']]){
  const {g,events,clips}=make({bat,roll});g.startField(32,angle,0,false);
  assert.deepEqual(clips(),[expected]);assert.deepEqual(events[0].kinds,[kind]);assert.equal(events[0].side,bat==='home'?'away':'home');
 }
 for(const hit of ['single','double','triple','hr','buntsingle']){
  const {g,clips}=make({bat,roll:.7});g.startField(32,angle,0,false);
  assert.deepEqual(clips(),['oi1'],'contact is not yet a hit');g.finishBall(hit);g.finishBall(hit);
  assert.deepEqual(clips(),['oi1',...(hit==='hr'?['conceded']:hit==='double'?['hitallowed','pinch']:['hitallowed'])],hit+' only once');
 }
}
{
 const {g,clips}=make({roll:.9});g.startField(26,6,0,false);
 const b=g.field.runners.find(r=>r.batter);b.furthest=1;b.base=1;b.progress=1;b.command=1;g.field.misplay=true;g.field.errorWouldOut=true;g.finishManualPlay();
 assert.equal(g.field.outcome,'error');assert.deepEqual(clips(),['oi2'],'error is not a hit');
}
{
 const {g,clips}=make();g.startField(26,6,1.2,false);g.finishBall('foul');assert.deepEqual(clips(),[]);
}
for(const roll of [.49,.5])for(const bat of ['home','away']){
 const expected=roll<.5?'gue':'out';
 const {g,clips}=make({defense:false,bat,roll});g.strikes=2;g.strike(true);assert.deepEqual(clips(),[expected]);g.addOut('caughtstealing');assert.deepEqual(clips(),[expected,'out']);
 const dp=make({defense:false,bat,roll});dp.g.bases[0]=true;dp.g.baseIds[0]=dp.g.lineups[bat][1].id;dp.g.startField(26,6,0,false);dp.g.finishBall('doubleplay');assert.deepEqual(dp.clips(),[expected]);
 const out=make({defense:false,bat,roll});out.g.startField(26,6,0,false);out.g.finishBall('groundout');assert.deepEqual(out.clips(),['out']);
}
for(const bat of ['home','away']){
 const {g,clips}=make({defense:false,bat,roll:.95});g.pitch={id:'test',name:'test',targetX:g.battingHand==='L'?1.7:-1.7,targetY:0,bx:0,by:0,isStrike:false};g.pitcher.control=30;g.bases=[true,true,true];g.baseIds=g.lineups[bat].slice(1,4).map(p=>p.id);
 const old=Math.random;try{Math.random=()=>0;assert.equal(g.rollHbp(),true);}finally{Math.random=old;}
 assert.deepEqual(clips(),['gue','score']);
}
{
 const {g,clips}=make({roll:null});const old=Math.random;try{
  Math.random=()=>{throw Error('voice must not consume gameplay RNG')};
  for(let i=0;i<10000;i++)g.characterDefenseVoice('ground');
 }finally{Math.random=old;}
 const totals=clips().reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{});
 assert(Math.abs(totals.ground/10000-.6)<.025);assert(Math.abs(totals.oi1/10000-.2)<.025);assert(Math.abs(totals.oi2/10000-.2)<.025);
}
{
 const {g,clips}=make({mirror:true});g.characterDefenseVoice('ground','hitallowed');assert.deepEqual(clips(),[]);
 g.mirror=false;g.fastForward=true;g.characterDefenseVoice('fly','hitallowed');assert.deepEqual(clips(),[]);
}
// v312: reactions are attached to committed results, with independent clip choice.
for(const bat of ['home','away']){
 for(const roll of [.0,.499999,.5,.99999]){
  const {g,clips}=make({bat,roll});g.startField(32,30,0,false);g.finishBall('hr');g.finishBall('hr');
  assert.deepEqual(clips().slice(-1),[roll<.5?'enboo':'conceded']);
  assert(!clips().includes('hitallowed'),'the conceded voice replaces the generic hitallowed call');
  g.outs=g.outsNeeded-1;g.addOut('strikeout');g.characterHalfEnd();g.characterHalfEnd();
  assert.equal(clips().filter(k=>k==='inningEnd').length,1);
 }
 for(const [roll,variant] of [[0,null],[.3333334,'sparkle1'],[.6666667,'sparkle2']]){
  const hit=make({bat,defense:false,roll});hit.g.startField(32,30,0,false);hit.g.finishBall('single');
  assert.equal(hit.clips().at(-1),variant||'success');
  const k=make({bat,roll});k.g.addOut('strikeout');assert.deepEqual(k.clips(),[variant||'praise']);
  k.g.outs=k.g.outsNeeded;k.g.characterHalfEnd();assert(!k.clips().includes('inningEnd'));
 }
 const bb=make({bat});bb.g.bases[0]=true;bb.g.baseIds[0]=bb.g.lineups[bat][1].id;bb.g.walk();
 assert.deepEqual(bb.clips(),['pinch']);bb.g.characterSecondBase(bb.g.baseIds[1]);assert.equal(bb.clips().length,1);
 for(const defense of [true,false])for(const reviewed of [true,false])for(const overturned of [true,false]){
  const {g,clips}=make({bat,defense});
  g.absCall={umpireStrike:!defense,strike:overturned?defense:!defense,cpu:false};
  g.commitCalledPitch=()=>{};g.resolveAbsCall(reviewed);assert.deepEqual(clips(),reviewed&&!overturned?['enboo']:[]);
  g.baseCall={challenger:defense?(bat==='home'?'away':'home'):bat,batSide:bat,truth:overturned?'out':'safe',called:'safe',base:2};
  g.resolvePlayCall(reviewed);assert.equal(clips().length,reviewed&&!overturned?2:0);
 }
}
(async()=>{
 const {BallparkMusic,CHARACTER_SOUNDS,musicSettings}=await import('../dist/music.js'),profile=CHARACTER_SOUNDS[ID];
 for(const [k,name] of [['oi1','oi1'],['oi2','oi2'],['hitallowed','gee'],['gue','gue'],['pinch','pinch'],['enboo','enboo'],['conceded','conceded'],['inningEnd','inning-end'],['sparkle1','sparkle1'],['sparkle2','sparkle2']]){
  const file='assets/audio/momonga-'+name+'.mp3';assert(profile[k]);assert(fs.statSync(path.join(root,file)).size>1000);assert(src('sw.js').includes('./'+file));assert(src('music.js').includes('momonga-'+name+'.mp3'));
 }
 class Gain{gain={value:0,setValueAtTime:v=>this.gain.value=v,setTargetAtTime:v=>this.gain.value=v};connect(){}disconnect(){}}
 class Source{connect(){}disconnect(){}start(){}stop(){this.stopped=true;this.onended?.();}}
 const buffer={numberOfChannels:1,duration:1,getChannelData:()=>new Float32Array([.1,.1])},audio={master:{},context:{currentTime:1,createGain:()=>new Gain(),createBufferSource:()=>new Source()}};
 const mixer=new BallparkMusic(audio,{});mixer.buffer=async()=>buffer;
 const {g,events}=make({roll:.9});g.startField(26,6,0,false);g.finishBall('single');g.phase='result';
 const cfg=musicSettings(),tick=async()=>{for(let i=0;i<15;i++)await Promise.resolve();};
 mixer.update(g,cfg,true,true,true,80);
 // Simulate host events passing through JSON, exactly as a guest receives them.
 mixer.characterVoice(g,JSON.parse(JSON.stringify(events[0])));await tick();assert.equal(mixer.slots.character.id,profile.oi2);
 const first=mixer.slots.character.source;mixer.characterVoice(g,JSON.parse(JSON.stringify(events[1])));await tick();assert.equal(mixer.slots.character.source,first);
 mixer.update(g,cfg,true,false,true,80,{replay:true,announcing:true});assert(!first.stopped);
 first.onended();await tick();assert.equal(mixer.slots.character.id,profile.hitallowed);mixer.slots.character.source.onended();await tick();
 mixer.update(g,cfg,true,true,true,80);
 mixer.characterVoice(g,{side:'away',clubId:ID,kinds:['fly'],variants:{fly:'invalid'}});await tick();assert.equal(mixer.slots.character.id,profile.fly);mixer.slots.character.source.onended();await tick();
 mixer.characterVoice(g,{side:'away',clubId:ID,kinds:['out'],variants:{out:'gue'}});await tick();assert.equal(mixer.slots.character.id,profile.gue);mixer.slots.character.source.onended();await tick();
 mixer.characterVoice(g,{side:'away',clubId:ID,kinds:['gue']});await tick();assert.equal(mixer.slots.character.id,profile.gue);
 mixer.update(g,cfg,true,true,false,80);assert(!mixer.slots.character);
 // Menu voices honor the same settings, replace rather than pile up, and stop on departure.
 mixer.update(null,cfg,true,false,true,80,{menu:true});
 mixer.menuCharacterVoice('sparkle1');await tick();assert.equal(mixer.slots.character.id,profile.sparkle1);
 const menuFirst=mixer.slots.character.source;mixer.menuCharacterVoice('enboo');await tick();assert(menuFirst.stopped);assert.equal(mixer.slots.character.id,profile.enboo);assert.equal(mixer.voiceQueue.length,0);
 mixer.update(null,cfg,true,false,true,80,{menu:false});assert(!mixer.slots.character);
 mixer.menuCharacterVoice('conceded');await tick();assert(!mixer.slots.character);
 mixer.update(null,cfg,true,false,false,80,{menu:true});mixer.menuCharacterVoice('sparkle2');await tick();assert(!mixer.slots.character);
 mixer.update(g,cfg,true,true,true,80);
 for(const [kind,variant] of [['conceded','enboo'],['praise','sparkle1'],['success','sparkle2']]){
  mixer.characterVoice(g,{side:'away',clubId:ID,kinds:[kind],variants:{[kind]:variant}});await tick();assert.equal(mixer.slots.character.id,profile[variant]);mixer.slots.character.source.onended();await tick();
 }
 const app=src('app.js');assert(app.includes("t:'character-voice'")&&app.includes("m.t==='character-voice'")&&app.includes('ONLINE_SYNC_VERSION='+fs.readFileSync(path.join(root,'../VERSION'),'utf8').trim()));
 console.log('PASS v305: 60/20/20 contact, 50/50 strikeout/DP, hit/error/foul, HBP/score order, independent RNG, mirror/simulation, audio queue/replay and assets');
})().catch(e=>{console.error(e);process.exitCode=1});
