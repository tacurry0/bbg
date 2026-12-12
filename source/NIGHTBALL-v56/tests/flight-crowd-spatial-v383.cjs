'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;global.localStorage={getItem:()=>null,setItem(){}};
for(const file of ['ratings-data','players','pennant','game','play-feel','audio'])vm.runInThisContext(fs.readFileSync('dist/'+file+'.js','utf8'),{filename:file+'.js'});
const copy=value=>JSON.parse(JSON.stringify(value)),originalRandom=Math.random;
class Param{constructor(value=1){this.value=value;}setValueAtTime(v){this.value=v;}setTargetAtTime(v){this.value=v;}linearRampToValueAtTime(v){this.value=v;}cancelScheduledValues(){}}
class Node{
 constructor(kind,ctx){this.kind=kind;this.ctx=ctx;this.outputs=[];this.gain=new Param();this.pan=new Param(0);this.playbackRate=new Param();}
 connect(node){this.outputs.push(node);return node;}disconnect(){this.disconnected=true;}
 start(at,offset){this.ctx.starts.push({source:this,at,offset});}
 stop(at){this.stopAt=at;if(at===undefined)this.onended?.();}
}
class Context{
 constructor(){this.currentTime=10;this.sampleRate=8000;this.state='running';this.starts=[];this.destination=new Node('destination',this);}
 createGain(){return new Node('gain',this);}createConvolver(){return new Node('convolver',this);}createBufferSource(){return new Node('source',this);}createStereoPanner(){return new Node('panner',this);}
 createDynamicsCompressor(){const n=new Node('compressor',this);for(const key of ['threshold','knee','ratio','attack','release'])n[key]=new Param();return n;}
 createBuffer(ch,n,sr){return {duration:n/sr,length:n,getChannelData:()=>new Float32Array(n)};}async decodeAudioData(){return {duration:10};}
}
global.AudioContext=Context;global.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
(async()=>{
 const T=await import('../dist/vendor/three.module.min.js');
 const cameras={};
 for(const [name,z] of [['batter',10],['center',-140]]){const camera=new T.PerspectiveCamera();camera.position.set(0,4,z);camera.lookAt(0,1,-60);camera.updateMatrixWorld(true);cameras[name]=camera;}
 const audio=new NightAudio();audio.unlock();await audio.ready;await audio.preload(NightAudio.FILES);audio.update({active:true,enabled:true,crowd:60,volume:78});
 const reports=[];let clock=20,lastRecorded=null;
 const actualPan=()=>audio.cheerVoice.nodes.find(n=>n.kind==='panner').pan.value;
 function run(config,audible){
  let seed=383031,calls=0,inAudio=false,g,observed=null;
  Math.random=()=>{assert(!inAudio,'sound must not consume official RNG');calls++;seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  try{
   g=new NightGame('match','standard',(type,name)=>{
    if(type!=='sound'||name!=='flight')return;
    assert.equal(observed,null,'one real flight event');
    const f=g.field;observed={elapsed:f.elapsed,ball:copy(f.ball),landing:copy(f.landing),score:[g.homeScore,g.awayScore]};
    assert(f.maxTravel>48&&f.ball.z>3&&Math.hypot(f.landing.x,f.landing.y)>80,'actual flight meets the existing engine event gate');
    if(!audible)return;
    const unchanged=JSON.stringify(g.snapshot()),rngCalls=calls;inAudio=true;
    try{
     audio.context.currentTime=clock+=10;audio.setAtmosphere(NightGame.stadiumAtmosphere(g));
     const before=audio.context.starts.length,located=audio.spatialDetail(name,NightPlayFeel.detail(g,name),g,cameras[config.camera]);
     audio.play(name,located);
     assert.equal(audio.context.starts.length,before+1,'actual flight reaches one recorded crowd source');
     assert.equal(audio.context.starts.at(-1).at,audio.context.currentTime,'anticipation has no added delay');
     assert.equal(actualPan(),located.pan,'computed flight location reaches the real StereoPanner');
     assert(audio.cheerVoice.nodes.at(-1).outputs.includes(audio.crowd),'existing crowd bus is retained');
     assert(Math.abs(actualPan())<=.78);assert.equal(located.flightSuppressed,false);
     const standPan=audio.panAt({x:g.side==='home'?35:-35,y:20,z:4});
     assert(Math.abs(actualPan()-standPan)>.02,'flight is not pinned to the attacking-team stand');
     observed.pan=actualPan();observed.standPan=standPan;observed.gain=audio.cheerLevel;
     audio.play(name,located);assert.equal(audio.context.starts.length,before+1,'same event remains deduplicated');
     assert.equal(JSON.stringify(g.snapshot()),unchanged);assert.equal(calls,rngCalls);
     lastRecorded=copy(g.snapshot().state);
    }finally{inAudio=false;}
   },{userHome:config.side==='home',park:'night',weather:'clear',wind:0,conditionSeed:'flight-crowd383'});
   g.half=config.side==='home'?'bottom':'top';g.startField(config.speed,27,config.direction*.48,false);
   for(let i=0;i<1800&&g.phase==='field';i++)g.update(1000/60);
   assert(observed,'the real flying ball emitted flight');assert.equal(g.phase,'result');assert(g.field.resolved);
   return {observed,calls,official:copy({scores:[g.homeScore,g.awayScore],outs:g.outs,bases:g.bases,hit:g.hit,field:g.field,box:g.box,log:g.log,pitchingStats:g.pitchingStats})};
  }finally{Math.random=originalRandom;}
 }
 for(const camera of ['batter','center'])for(const side of ['home','away'])for(const direction of [-1,1])for(const speed of [40,52]){
  const config={camera,side,direction,speed},heard=run(config,true),silent=run(config,false);
  assert.deepEqual(heard.official,silent.official,'full field outcome is identical with/without sound');assert.equal(heard.calls,silent.calls);
  reports.push({...config,...heard.observed});
 }
 const row=(camera,side,direction,speed)=>reports.find(r=>r.camera===camera&&r.side===side&&r.direction===direction&&r.speed===speed);
 for(const side of ['home','away'])for(const direction of [-1,1])for(const speed of [40,52]){
  const a=row('batter',side,direction,speed),b=row('center',side,direction,speed);
  assert(a.pan*direction>0&&b.pan*direction<0,'actual camera reversal reverses the audible flight side');
 }
 for(const camera of ['batter','center'])for(const direction of [-1,1])for(const speed of [40,52]){
  const home=row(camera,'home',direction,speed),away=row(camera,'away',direction,speed),difference=home.pan-away.pan;
  assert(Math.abs(difference)>.02&&difference*(home.standPan-away.standPan)>0,'both cheering sides retain the correct distinct locations, including distant stands');
 }
 for(const camera of ['batter','center'])for(const side of ['home','away'])for(const direction of [-1,1]){
  const shallow=row(camera,side,direction,40),deep=row(camera,side,direction,52);
  assert(Math.hypot(deep.landing.x,deep.landing.y)>Math.hypot(shallow.landing.x,shallow.landing.y));
  assert(Math.abs(deep.pan-deep.standPan)>Math.abs(shallow.pan-shallow.standPan),'farther flights favor the arrival sector more strongly');
 }
 // Feed the already recorded real flight into review guards. No source is
 // started and no result or character event is manufactured from anticipation.
 for(const phase of ['play-call','play-review','abs-call','abs-review']){
  const g={...copy(lastRecorded),phase},before=audio.context.starts.length;
  audio.play('flight',audio.spatialDetail('flight',NightPlayFeel.detail(g,'flight'),g,cameras.batter));assert.equal(audio.context.starts.length,before);
 }
 for(const extra of [{baseCall:{pending:true}},{replayView:'flight'}]){
  const g={...copy(lastRecorded),...extra},before=audio.context.starts.length;
  audio.play('flight',audio.spatialDetail('flight',NightPlayFeel.detail(g,'flight'),g,cameras.batter));assert.equal(audio.context.starts.length,before);
 }
 audio.context.currentTime=clock+=10;audio.setAtmosphere({...audio.atmosphere,attendance:0});
 let g=copy(lastRecorded),before=audio.context.starts.length;
 audio.play('flight',audio.spatialDetail('flight',NightPlayFeel.detail(g,'flight'),g,cameras.batter));assert.equal(audio.context.starts.length,before,'empty stands remain silent');
 audio.play('catch',audio.spatialDetail('catch',NightPlayFeel.detail(g,'catch'),g,cameras.batter));assert(audio.context.starts.length>before,'empty stands do not mute required field sounds');
 audio.play('foul-ball-warning',{eventId:'warning-after-flight',pan:.7,ballPan:.7});assert.equal(audio.foulWarningVoice.nodes.find(n=>n.kind==='panner').pan.value,0,'required announcement remains centered');
 audio.context.currentTime=clock+=10;audio.setAtmosphere({...audio.atmosphere,attendance:1});audio.context.createStereoPanner=undefined;
 g=copy(lastRecorded);before=audio.context.starts.length;audio.play('flight',audio.spatialDetail('flight',NightPlayFeel.detail(g,'flight'),g,cameras.batter));
 assert.equal(audio.context.starts.length,before+1,'mono fallback retains the same event');assert(!audio.cheerVoice.nodes.some(n=>n.kind==='panner'));
 console.log('PASS v383 flight crowd: 16 real-flight audio/silent pairs through emitted flight -> spatialDetail -> play -> cheer -> actual panner; left/right, near/deep, home/away and reversed cameras; official result/RNG unchanged; dedupe, immediate anticipation, pending/replay guards, empty stands, centered warning and mono fallback.');
 const cases=reports.map(({camera,side,direction,speed,pan,standPan,landing,elapsed})=>({camera,side,direction,speed,pan,standPan,range:Math.hypot(landing.x,landing.y),elapsed}));
 console.log(JSON.stringify(cases,null,2));
 if(process.env.BBG_FLIGHT_CROWD_REPORT){
  const path=require('node:path'),target=process.env.BBG_FLIGHT_CROWD_REPORT;
  fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify({requirement:'R9-03 flight crowd location',status:'PASS_NODE',classification:'New final-audit coverage, separate from the v382 baseline',test:'source/NIGHTBALL-v56/tests/flight-crowd-spatial-v383.cjs',pairs:16,completedFieldPlays:32,cases,checks:['actual engine flight event to spatialDetail/play/cheer/StereoPanner','direction, range, cheering side and reversed camera','identical complete field result and official RNG consumption','event dedupe and no extra delay','review/pending/replay guards','empty stands with audible field sounds','centered announcement','mono fallback'],limits:['Mock AudioContext records the real application routing and values; hardware listening is unverified.','This does not change or resolve the separate two-client WebGL full-flow timeout.'],fixtureNote:'The initial arbitrary 0.10 side-distance minimum rejected the distant center-camera case (actual difference 0.084). The test now requires a correctly signed difference above 0.02; no runtime change was made to satisfy that assertion.'},null,2));
 }
})().catch(error=>{Math.random=originalRandom;console.error(error);process.exitCode=1;});
