const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
global.window=global;
for(const n of ['ratings-data','players','pennant','game','match-intro','starting-lineup','match-polish','broadcast-visuals','play-feel'])require('../dist/'+n+'.js');
const make=()=>new NightGame('match','standard',()=>{},{userHome:false,park:'school-district-east',conditionSeed:'seven-round-broadcast'});

(async()=>{
 const {PlayReview}=await import('../dist/play-review.js');
 const {replayHighlightsHTML}=await import('../dist/results.js');
 const {liveCameraSubjects}=await import('../dist/field-camera.js');
 for(const [mode,top,bottom] of [['full',34200,29000],['standard',18000,15600],['fast',1200,650]]){
  const g=make();g.presentationMode=mode;
  assert.equal(NightIntro.plan(g).duration,top,mode+' opening');g.half='bottom';assert.equal(NightIntro.plan(g).duration,bottom,mode+' bottom');
  if(mode!=='fast')for(const half of ['top','bottom']){
   g.half=half;const scene=NightIntro.plan(g).scenes.find(s=>s.lineupRole==='defense'),sel=NightStartingLineup.selection({...scene,progress:0,seed:4}),rows=NightStartingLineup.roster(g,scene.lineupSide,'defense');
   assert.equal(rows.length,9);assert(!rows.some(p=>p.pos==='DH'));assert.equal(rows.filter(p=>p.pos==='P').length,1);
   assert.equal(new Set(rows.map((r,i)=>NightStartingLineup.arrivalMotion(sel,i,rows))).size,9);
   assert.equal(NightStartingLineup.arrivalMotion(sel,rows.findIndex(r=>r.pos==='SS'),rows),'backhand');
  }
 }
 const legacy=make();assert.equal(NightIntro.plan(legacy).duration,34200);legacy.presentationMode='fast';legacy.onlineGame=true;assert.equal(NightIntro.plan(legacy).duration,34200,'old peer receives full plan');
 const V=NightBroadcastVisuals;
 for(const phase of ['pitch','miss','field','abs-call','abs-review','play-call','play-review','windup'])assert.equal(V.cutPolicy({phase},'pressure',{},1200).allowed,false,phase+' cannot be interrupted');
 assert.equal(V.cutPolicy({phase:'aim',touch:{}},'batter-intro').allowed,false);
 assert.equal(V.cutPolicy({phase:'result',presentationMode:'fast'},'homer').allowed,false);
 assert(V.cutPolicy({phase:'result',presentationMode:'standard'},'homer',{},2700).duration<1400);
 const historyGame={conditionSeed:'repeat-homer',side:'home',batter:{id:'p'},log:[],homeScore:0,awayScore:0},ordinaryHR={distance:120,runs:1,level:1,variant:'standard'};
 for(let i=0;i<10;i++){
  const plan=V.homerPlan(historyGame,ordinaryHR),recent=historyGame.log.slice(-2).map(row=>row.celebration.director);
  assert(recent.every(old=>old.style!==plan.style&&old.shots[0]!==plan.shots[0]));
  assert.deepEqual(plan,V.homerPlan({...historyGame,mirror:true,userSide:'away'},ordinaryHR));
  historyGame.log.push({en:'HOME RUN',celebration:{director:plan}});historyGame.homeScore++;
 }
 const introduction=make();introduction.setPhase('aim');introduction.pitch=null;introduction.inning=2;const firstIntro=V.batterIntro(introduction);assert(firstIntro?.first&&firstIntro.order>0&&firstIntro.pos);assert(V.batterIntroDetail(firstIntro).includes('0打数 0安打'));
 introduction.box[introduction.batter.id]={pa:1,ab:1,h:1};assert.equal(V.batterIntroDetail(V.batterIntro(introduction)),'1打数 1安打');introduction.presentationMode='standard';assert.equal(V.batterIntro(introduction),null);introduction.presentationMode='fast';assert.equal(V.batterIntro(introduction),null);

 const r=new PlayReview(),g=make();g.setPhase('windup');g.createPitch(NightGame.TYPES[0],{x:0,y:0});g.setPhase('windup');g.time=0;g.phaseTime=0;
 r.capturePitch(g);g.time=300;g.phaseTime=300;r.capturePitch(g);g.setPhase('pitch');g.time=600;g.pitch.progress=0;r.capturePitch(g);
 g.time=950;g.phaseTime=350;g.pitch.progress=.65;r.capturePitch(g);g.time=1140;g.phaseTime=540;g.pitch.progress=1;g.pitch.swung=true;g.swingAge=0;r.capturePitch(g);
 const batterName=g.batter.name,pitcherName=g.pitcher.name;g.startField(54,28,.25,false,true);r.capture(g);
 for(let i=0;i<1400&&!g.field.resolved;i++){g.update(16);r.capture(g);}
 assert(g.field.resolved,'engine completes actual field play');r.capture(g,true);r.captureOutcome(g);
 const clips=r.highlights(g);assert.equal(clips.length,1);assert(r.library[0].leadIn.samples.length>=4);assert(!('game' in r.library[0]));
 const original={home:g.homeScore,away:g.awayScore,kind:g.field.outcome,hit:g.hit.kind};g.homeScore=r.record.scoreBefore.home;g.awayScore=r.record.scoreBefore.away;g.field.outcome='groundout';g.hit.kind='groundout';r.capture(g,true);assert.equal(r.highlights(g).length,0,'overturned decisive hit is removed');
 g.homeScore=original.home;g.awayScore=original.away;g.field.outcome=original.kind;g.hit.kind=original.hit;r.capture(g,true);assert.equal(r.highlights(g).length,1,'confirmed replacement is retained once');
 const savedField=JSON.stringify(r.library[0].frames[0]);g.field.fielders[0].target.x=999;assert.equal(JSON.stringify(r.library[0].frames[0]),savedField,'no mutable fielder target reference');
 g.setPhase('ended');g.teams[g.side].batters.find(p=>p.id===g.batter.id).name='SUBSTITUTED';g.pitcher.name='RELIEVER';
 const before=JSON.stringify(g.snapshot());
 for(let repeat=0;repeat<2;repeat++){
  assert(r.openHighlight(g,clips[0].id));let lead=false,field=false,last=-1;
  for(let n=0;n<300;n++){const frame=r.frame(50);if(!frame)break;assert(frame.time>=last);last=frame.time;assert.equal(frame.game.batter.name,batterName);assert.equal(frame.game.pitcher.name,pitcherName);if(frame.game.phase==='pitch')lead=true;if(frame.game.phase==='field')field=true;}
  assert(lead&&field,'pitch then field are both displayed');r.close();assert.equal(JSON.stringify(g.snapshot()),before,'replay has no official state/score/save effects');
 }
 assert(replayHighlightsHTML(clips).includes('data-highlight="all"'));assert(!replayHighlightsHTML([]));
 // The library is independent of one-shot live clips and is bounded by both
 // count and actual serialized bytes, with a decisive walkoff protected.
 const source=r.library[0];
 for(let i=0;i<24;i++){g.walkoffWin=i===0;r.archive(g,{...source,key:'bounded/'+i,scoreBefore:{home:0,away:0},homeScore:1,awayScore:0});}
 assert(r.library.length<=6);assert(r.bytes<=4500000);assert(r.library.reduce((n,x)=>n+(x.frames?.length||0)+(x.leadIn?.samples.length||0),0)<=1152);assert(r.library.some(x=>x.summary.walkoff));
 r.reset();assert.equal(r.highlights(g).length,0);assert.equal(r.bytes,0);
 // A decision/holder/foot-on-base transition is kept even inside the 24Hz
 // sampling interval; a variable reference cannot rewrite the old frame.
 const a=make();a.startField(30,10,0,false);r.capture(a);a.field.elapsed=.005;a.field.ball.bounces=1;r.capture(a);assert.equal(r.record.frames.length,2);assert.equal(r.record.frames[0].ball.bounces,0);
 const mid={field:{ball:{x:0,y:20,z:1},fielders:[{x:1,y:20},{x:8,y:23}],trajectory:'ground',runners:[],resolved:false}};
 assert.equal(liveCameraSubjects(mid).length,2);

 // Rendered foot-support events replace elapsed-time cadence when available.
 const foot={mode:'match',phase:'field',time:100,weather:'rain',park:{theme:'night'},field:{elapsed:.1,runners:[],fielders:[]}};
 assert.equal(NightMatchPolish.foley(foot,[]),null);
 const contact={id:'runner',key:'runner/left/1',x:19.4,y:19.4,surface:'dirt'};
 const steps=NightMatchPolish.foley(foot,[contact]);assert.equal(steps.length,1);assert(steps[0].wet);assert.equal(NightMatchPolish.foley(foot,[contact]),null);

 const {audienceProbe}=await import('../dist/foul-warning.js');
 const matrix=new Float32Array(16);matrix[12]=50;matrix[13]=5;matrix[14]=-20;
 const seats={parent:{visible:true},instanceMatrix:{array:matrix}},venue={parkKey:'tokyo-dome',canvas:{dataset:{parkModel:'tokyo-dome-real',spectators:'0'}},scene:{getObjectByName:()=>seats}},probe=audienceProbe(venue,{id:'tokyo-dome'});
 assert(probe(50,20,6)&&!probe(20,50,6),'Tokyo seating forecast inverts only its actual scene Z');
 const makeFoul=()=>{const game=make();game.wind=0;game.startField(30,40,1.2,false);game.field.foul=true;game.field.trajectory='fly';game.field.routineCatch=null;return game;},stand=(x,y,z)=>x>20&&Math.abs(x)>y&&z>0;
 const warned=makeFoul(),warnings=[];warned.emit=(type,name)=>{if(type==='sound')warnings.push(name);};const ballBefore=JSON.stringify(warned.field.ball);assert(warned.armFoulWarning(stand));assert.equal(JSON.stringify(warned.field.ball),ballBefore,'forecast never changes official ball');assert(warned.field.foulWarningAt<warned.field.landingTime);warned.field.elapsed=warned.field.foulWarningAt;warned.maybeFoulWarning();warned.maybeFoulWarning();assert.equal(warnings.filter(s=>s==='foul-ball-warning').length,1);
 const caught=makeFoul();caught.field.routineCatch={i:0,t:.01};caught.field.fielders[0].intercept={x:0,y:1};assert.equal(caught.armFoulWarning(stand),false,'catch before stands suppresses warning');
 for(const [key,value] of [['replayView','flight'],['mirror',true],['fastForward',true]]){const f=makeFoul();f[key]=value;assert.equal(f.armFoulWarning(stand),false,key);}
 const short=makeFoul();assert.equal(short.armFoulWarning((x,y,z)=>Math.hypot(x,y)>300&&z>0),false,'ball never reaches seats');const bounced=makeFoul();bounced.field.ball.bounces=1;assert.equal(bounced.armFoulWarning(stand),false);const fair=makeFoul();fair.field.foul=false;assert.equal(fair.armFoulWarning(stand),false);

 let fetches=0,starts=[];
 class Param{constructor(){this.value=1;}setValueAtTime(v){this.value=v;}setTargetAtTime(v){this.value=v;}linearRampToValueAtTime(v){this.value=v;}cancelScheduledValues(){}}
 class Node{constructor(){this.gain=new Param();this.pan=new Param();this.playbackRate=new Param();}connect(n){return n;}disconnect(){}start(at){starts.push({node:this,at});}stop(){this.onended?.();}}
 class AC{constructor(){this.currentTime=10;this.sampleRate=16000;this.state='running';this.destination=new Node();}createGain(){return new Node();}createConvolver(){return new Node();}createBufferSource(){return new Node();}createStereoPanner(){return new Node();}createDynamicsCompressor(){const n=new Node();for(const k of ['threshold','knee','ratio','attack','release'])n[k]=new Param();return n;}createBuffer(ch,n,sr){return {duration:n/sr,length:n,getChannelData:()=>new Float32Array(n)};}async decodeAudioData(){return {duration:4};}}
 global.AudioContext=AC;global.fetch=async()=>{fetches++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)};};vm.runInThisContext(fs.readFileSync('dist/audio.js','utf8'));
 const audio=new NightAudio();await audio.files;assert.equal(fetches,0);audio.unlock();await audio.ready;assert.equal(fetches,NightAudio.ESSENTIAL.length);
 audio.update({active:true,crowd:0});await audio.preload(NightAudio.FILES);const detail={eventId:'same-contact',contactType:'sweet'};const start=starts.length;audio.play('hit',detail);audio.play('perfect',detail);assert.equal(starts.length-start,1,'contact hit/perfect shares one emitter ID');
 const right={position:{x:0,y:3,z:10},matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0]}};audio.setListener(right);const pan=audio.panAt({x:15,y:20,z:1});audio.context.currentTime+=1;audio.setListener({position:{x:0,y:3,z:-90},matrixWorld:{elements:[-1,0,0,0,0,1,0,0,0,0,-1,0]}});assert(pan>0&&audio.panAt({x:15,y:20,z:1})<0,'camera reversal reverses audible side');
 audio.setAtmosphere({attendance:0,homeExcite:0,awayExcite:0});audio.update({crowd:60});const silent=starts.length;audio.cheer(1);assert.equal(starts.length,silent,'empty stands have no crowd');audio.play('catch',{eventId:'catch-without-crowd'});assert(starts.length>silent,'field sounds remain with no audience');
 audio.footstep({id:'wet-step',surface:'dirt',wet:true,gain:.2});assert(audio.foleyBuffers['foley-step-dirt-wet']);audio.update({enabled:false});assert.equal(audio.master.gain.value,0);assert.equal(audio.voices.size,0);
 const {BallparkMusic,musicSettings}=await import('../dist/music.js'),mixer=new BallparkMusic(audio,{}),buffer={numberOfChannels:1,getChannelData:()=>new Float32Array([.1,-.1])};
 mixer.settings=musicSettings({});mixer.enabled=true;mixer.pageActive=true;
 let release;const pending=new Promise(resolve=>release=resolve);mixer.buffer=()=>pending;
 const count=starts.length,late=mixer.start('voice:late','preset:miichan-hit');mixer.reset();release(buffer);assert.equal(await late,false);assert.equal(starts.length,count,'late voice cannot start after generation changes');
 const pausedGame=make();pausedGame.phase='result';mixer.game=pausedGame;mixer.enabled=true;mixer.pageActive=true;
 let releaseResult;mixer.buffer=()=>new Promise(resolve=>releaseResult=resolve);
 const lateResult=mixer.start('result:home:hit','preset:stadium',false,null,'hit'),sameGeneration=mixer.generation;
 mixer.update(pausedGame,mixer.settings,true,false);assert.equal(mixer.generation,sameGeneration,'pause does not reset the live match');
 releaseResult(buffer);assert.equal(await lateResult,false);assert.equal(starts.length,count,'a late result sound is discarded when a menu pauses its scene');
 let failures=0;global.fetch=async()=>{failures++;return {ok:false,status:503};};const retry=new BallparkMusic(audio,{});assert.equal(await retry.buffer('preset:miichan-hit'),null);assert(!retry.buffers.has('preset:miichan-hit'));assert.equal(await retry.buffer('preset:miichan-hit'),null);assert.equal(failures,1,'failed sample retry is bounded');
 audio.context.currentTime+=2.1;global.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});assert(await retry.buffer('preset:miichan-hit'),'a later retry recovers without resetting saved settings');
 console.log('PASS v383: tempo/priority, nine role arrivals, pitch+field replay, immutable players, repeat playback, byte/frame limits, result controls, framing subjects, real foot contacts, lazy audio, event dedup, camera pan and empty stands.');
})().catch(error=>{console.error(error);process.exitCode=1;});
