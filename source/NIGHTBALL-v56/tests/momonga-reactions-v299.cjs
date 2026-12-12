const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../dist'),src=f=>fs.readFileSync(path.join(root,f),'utf8');
const store=new Map();Object.assign(globalThis,{window:globalThis,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','festival','derby','real-board','variety','game'])vm.runInThisContext(src(f+'.js'),{filename:f+'.js'});
const ID=NightCustomTeams.MOMONGA_ID,M=NightCustomTeams.get(ID),O=NightTeams.get('npb-g'),other=s=>s==='home'?'away':'home';
function make({bat='home',mom=other(bat),opts={},mirror=false}={}){
 const events=[],g=new NightGame('match','standard',(type,data)=>{if(type==='character-voice')events.push(data);},{clubs:{home:mom==='home'?M:O,away:mom==='away'?M:O},park:'tokyo-dome',manualRunning:false,weather:'clear',wind:0,...opts});
 g.half=bat==='home'?'bottom':'top';g.mirror=mirror;
 return {g,events,kinds:()=>events.flatMap(e=>e.kinds)};
}
for(const bat of ['home','away'])for(const opts of [{},{realBoard:true,boardLocal:true},{variety:{mode:'free'}}]){
 for(const [angle,outcome,expected] of [[0,'groundout',['ground','praise']],[6,'single',['ground','hitallowed']],[28,'flyout',['fly','praise']],[50,'single',['fly','hitallowed']],[15,'single',['hitallowed']],[15,'groundout',['praise']]]){
  const {g,events,kinds}=make({bat,opts});g.startField(32,angle,0,false);
  const contact=kinds().slice();assert.deepEqual(contact,expected.filter(k=>k!=='praise'&&k!=='hitallowed'));
  g.finishBall(outcome);g.finishBall(outcome);assert.deepEqual(kinds(),expected,angle+'/'+outcome);
  assert(events.every(e=>e.side===other(bat)&&e.clubId===ID));
 }
 const {g,kinds}=make({bat,opts});g.startField(25,30,1.1,false);g.finishBall('foul');assert.deepEqual(kinds(),[]);
}
{
 const {g,kinds}=make();g.strikes=2;g.strike(true);assert.deepEqual(kinds(),['praise']);
 g.addOut('caughtstealing');assert.deepEqual(kinds(),['praise','praise']);
}
{
 const {g,kinds}=make();g.bases[0]=true;g.baseIds[0]=g.lineups[g.side][1].id;g.startField(26,6,0,false);
 const b=g.field.runners.find(r=>r.batter),lead=g.field.runners.find(r=>!r.batter);
 b.furthest=1;b.base=1;b.progress=1;g.manualOut(lead,'tag',2);
 assert.deepEqual(kinds(),['ground'],'no praise on an unfinalized out');
 g.finishManualPlay();assert.deepEqual(kinds(),['ground','hitallowed','praise'],'runner out even when batter hits');
}
{
 const {g,kinds}=make();g.startField(26,6,0,false);
 const r=g.field.runners.find(r=>r.batter),p=g.pitcher.id;
 const snapshot={outs:g.outs,pitcherId:p,pitcherOuts:g.pitcherRecord().outs,next:g.next,mOutsLen:0,playEventsLen:0};
 g.manualOut(r,'batter',1);assert.equal(g.outs,1);assert.deepEqual(kinds(),['ground']);
 g.applyPlayOverturn({snapshot,runnerId:r.id,base:1});assert.equal(g.outs,0);
 g.finishManualPlay();assert.deepEqual(kinds(),['ground','hitallowed'],'overturned out does not earn praise');
}
{
 const {g,kinds}=make({mom:'home'});g.bases[2]=true;g.baseIds[2]=g.lineups.home[1].id;
 g.startField(30,28,0,false);
 const b=g.field.runners.find(r=>r.batter),lead=g.field.runners.find(r=>!r.batter);
 b.furthest=1;b.base=1;b.progress=1;lead.furthest=4;lead.base=4;lead.progress=4;lead.scored=true;lead.touchedAt[4]=.7;
 g.finishManualPlay();assert.equal(g.homeScore,1);assert.deepEqual(kinds(),['success','score'],'manual runner score');
}
{
 const {g,kinds}=make({opts:{realBoard:true,boardLocal:true}});
 g.bases[0]=true;g.baseIds[0]=g.lineups[g.side][1].id;g.startField(30,2,0,false);
 g.finishBoardBall({id:'wall-2',kind:'doubleplay',source:'wall',point:{x:0,y:50,z:2}});assert.deepEqual(kinds(),['ground','praise'],'one clip even for double play');
}
for(const bat of ['home','away']){
 const {g,events,kinds}=make({bat,mom:bat});
 g.bases=[true,true,true];g.baseIds=g.lineups[bat].slice(1,4).map(p=>p.id);g.startField(44,34,0,false);g.finishBall('hr');
 assert.equal(g[bat+'Score'],4);assert.deepEqual(kinds(),['success','score'],'one celebration for grand slam, ordered after hit');
 assert(events.every(e=>e.side===bat&&e.clubId===ID));
}
{
 const {g,kinds}=make({mom:'home'});g.phase='pitch';g.bases=[true,true,true];g.baseIds=g.lineups.home.slice(1,4).map(p=>p.id);
 g.walk();assert.deepEqual(kinds(),['score'],'bases-loaded walk');
}
{
 const {g,kinds}=make({mom:'home'});g.bases[2]=true;g.baseIds[2]=g.lineups.home[1].id;g.startField(30,28,0,false);g.finishBall('single');assert.equal(g.homeScore,1);assert.deepEqual(kinds(),['success','score']);
}
for(const opts of [{mom:'away',mirror:true},{mom:'home',mirror:true},{mom:null}]){
 const {g,kinds}=make(opts);g.startField(40,30,0,false);g.finishBall('hr');g.addOut('strikeout');assert.deepEqual(kinds(),[]);
}
{
 const {g,kinds}=make({mom:'home'});g.fastForward=true;g.startField(40,30,0,false);g.finishBall('hr');assert.deepEqual(kinds(),[]);
}
(async()=>{
 const {BallparkMusic,CHARACTER_SOUNDS,musicSettings}=await import('../dist/music.js');
 const profile=CHARACTER_SOUNDS[ID],newKinds=['ground','fly','praise','score'];
 for(const kind of newKinds){assert(profile[kind]);const mp3='assets/audio/momonga-'+kind+'.mp3';assert(fs.statSync(path.join(root,mp3)).size>1000);assert(src('sw.js').includes('./'+mp3));assert(src('music.js').includes('momonga-'+kind+'.mp3'));}
 class Gain{gain={value:0,setValueAtTime:v=>this.gain.value=v,setTargetAtTime:v=>this.gain.value=v};connect(){}disconnect(){}}
 class Source{connect(){}disconnect(){}start(at){this.when=at;}stop(){this.stopped=true;this.onended?.();}}
 const buffer={numberOfChannels:1,duration:1,getChannelData:()=>new Float32Array([.1,.1])},audio={master:{},context:{currentTime:1,createGain:()=>new Gain(),createBufferSource:()=>new Source()}};
 const mixer=new BallparkMusic(audio,{});mixer.buffer=async()=>buffer;
 const {g}=make();g.phase='field';const cfg=musicSettings(),tick=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
 mixer.update(g,cfg,true,true,true,80);
 const find=id=>Object.values(mixer.slots).find(voice=>voice.id===id);
 mixer.characterVoice(g,{side:'away',clubId:ID,kinds:['ground']});await tick();
 const first=find(profile.ground),singleLevel=first.volume;
 mixer.characterVoice(g,{side:'away',clubId:ID,kinds:['praise']});await tick();
 const praise=find(profile.praise);assert.equal(first.source.when,praise.source.when);assert(!first.source.stopped);
 const sharedLevel=first.volume;assert(sharedLevel<singleLevel);
 mixer.update(g,cfg,true,false,true,80,{replay:true,announcing:true});
 assert.equal(find(profile.ground),first);assert.equal(first.volume,sharedLevel);
 first.source.onended();assert(!find(profile.ground));assert(praise.volume>sharedLevel);
 praise.source.onended();assert(!find(profile.praise));
 mixer.update(g,cfg,true,true,true,80);
 mixer.characterVoice(g,{side:'away',clubId:ID,kinds:['fly']});await tick();
 assert.equal(find(profile.fly).volume,singleLevel);
 mixer.update(g,cfg,true,true,false,80);assert(!find(profile.fly));
 const a=src('app.js');assert(a.includes("t:'character-voice'")&&a.includes("m.t==='character-voice'")&&a.includes('ONLINE_SYNC_VERSION='+fs.readFileSync(path.join(root,'../VERSION'),'utf8').trim()));
 console.log('PASS v299: defensive ground/fly/final out, foul/liner, manual outs, double play, strikeout/steal, home/away, board/variety, score and grand-slam batching, mirror/simulation guards, parallel audio with replay/PA and cache');
})().catch(e=>{console.error(e);process.exitCode=1});
