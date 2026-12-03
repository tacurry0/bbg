// Momonga's batting-side events, final verdicts, and independent voice mixer.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../dist');
const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const store=new Map();
Object.assign(globalThis,{window:globalThis,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','festival','derby','game'])vm.runInThisContext(src(f+'.js'),{filename:f+'.js'});
const ID=NightCustomTeams.MOMONGA_ID,team=NightCustomTeams.get(ID),other=NightTeams.get('npb-g');
function make({side='home',mode='match',mirror=false,derby,normal=false}={}){
 const events=[],g=new NightGame(mode,'standard',(type,data)=>{if(type==='character-voice')events.push(data);},{clubs:{home:normal?other:side==='home'?team:other,away:normal?NightTeams.get('owls'):side==='away'?team:other},park:'tokyo-dome',manualRunning:false,weather:'clear',wind:0,...(derby?{derby}:{})});
 g.half=side==='home'?'bottom':'top';g.mirror=mirror;
 const kinds=()=>events.flatMap(e=>e.kinds);
 return {g,events,kinds};
}
for(const side of ['home','away']){
 const {g,events,kinds}=make({side});
 g.startField(30,24,.12,false);
 assert.deepEqual(kinds(),[],'not merely at contact');
 for(let i=0;i<3;i++)g.updateField(.01);
 assert.deepEqual(kinds(),['run'],'exactly once once batter moves');
 g.finishBall('single');
 assert.deepEqual(kinds(),['run','success']);
 assert(events.every(e=>e.side===side&&e.clubId===ID));
 g.finishBall('single');assert.deepEqual(kinds(),['run','success']);
}
{
 const {g,kinds}=make();g.startField(25,23,1.1,false);
 for(let i=0;i<3;i++)g.updateField(.01);
 g.finishBall('foul');assert.deepEqual(kinds(),[],'foul no voice');
}
for(const kind of ['groundout','flyout','hr','double','triple','buntsingle','buntout','sacrifice','forceout','doubleplay']){
 const {g,kinds}=make();g.startField(30,17,0,false);g.finishBall(kind);
 assert.deepEqual(kinds(),[['hr','double','triple','buntsingle'].includes(kind)?'success':'out',...(kind==='hr'?['score']:[])],kind);
}
{
 const {g,kinds}=make();g.beginHalf();g.half='bottom';g.strikes=2;g.strike(true);
 assert.deepEqual(kinds(),['out'],'strikeout');
 g.addOut('caughtstealing');assert.deepEqual(kinds(),['out','out']);
}
{
 const {g,kinds}=make();g.startField(30,25,0,false);
 g.field.ball.bounces=1;const r=g.field.runners.find(r=>r.batter);
 r.furthest=1;r.base=1;r.progress=1;r.command=1;g.field.misplay=true;g.field.errorWouldOut=true;
 g.finishManualPlay();assert.deepEqual(kinds(),['success'],'reached on error');
}
{
 const {g,kinds}=make();g.bases[0]=true;g.baseIds[0]=g.lineups.home[1].id;g.startField(26,20,0,false);
 const b=g.field.runners.find(r=>r.batter),lead=g.field.runners.find(r=>!r.batter);
 b.furthest=1;b.base=1;b.progress=1;g.manualOut(lead,'tag',2);
 assert.deepEqual(kinds(),[],'no early field-out voice before final result');
 g.finishManualPlay();assert.deepEqual(kinds(),['success','out']);
}
for(const options of [{normal:true},{mirror:true}]){
 const {g,kinds}=make(options);g.startField(36,20,0,false);g.updateField(.03);g.finishBall('single');assert.deepEqual(kinds(),[]);
}
{
 const {g,kinds}=make({mode:'derby',derby:{enhanced:true,mode:'simulation'}});
 g.startField(38,32,0,false);g.finishDerbyBall(true);
 assert.deepEqual(kinds(),['success'],'derby HR only; no runner in derby');
}
(async()=>{
 const {BallparkMusic,defaultTeamCheer,musicSettings,CHARACTER_SOUNDS,CHARACTER_RUN_DELAY}=await import('../dist/music.js');
 const cheer=defaultTeamCheer(ID),profile=CHARACTER_SOUNDS[ID];
 assert.equal(defaultTeamCheer('npb-g'),null);assert(cheer);
 class Gain{gain={value:0,setValueAtTime:v=>this.gain.value=v,setTargetAtTime:v=>this.gain.value=v};connect(){}disconnect(){}}
 class Source{connect(){}disconnect(){}start(at){this.started=true;this.when=at;}stop(){this.stopped=true;this.onended?.();}}
 const buffer={numberOfChannels:1,duration:1,getChannelData:()=>new Float32Array([.1,.1])},duck=[];
 const audio={master:{},context:{currentTime:1,createGain:()=>new Gain(),createBufferSource:()=>new Source(),decodeAudioData:async()=>buffer},setCharacterDuck:v=>duck.push(v)};
 const mixer=new BallparkMusic(audio,{});mixer.buffer=async()=>buffer;
 const tick=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
 const {g}=make();g.phase='windup';const settings=musicSettings();
 mixer.update(g,settings,true,true,true,80);await tick();
 assert.equal(mixer.slots.home.id,cheer);const song=mixer.slots.home.source;assert(song.loop);
 const full=mixer.slots.home.gain.gain.value;
 const event=kinds=>({side:'home',clubId:ID,kinds});
 mixer.characterVoice(g,event(['run']));await tick();assert.equal(mixer.slots.character.id,profile.run);
 const run=mixer.slots.character.source;
 assert.equal(duck.at(-1),false);assert.equal(run.when,1+CHARACTER_RUN_DELAY);assert(!run.loop);
 assert.equal(mixer.slots.home.gain.gain.value,full);
 const voiceGain=mixer.slots.character.gain.gain.value;
 assert(Math.abs(voiceGain-.8*1.35*1.6)<1e-9,"run voice gain +4dB");
 audio.context.currentTime=run.when;
 mixer.update(g,settings,true,true,true,80,{announcing:true});
 assert.equal(duck.at(-1),true);assert.equal(mixer.slots.home.gain.gain.value,full);assert.equal(mixer.slots.character.gain.gain.value,voiceGain);
 mixer.characterVoice(g,event(['success','out']));await tick();assert(!run.stopped);assert.equal(mixer.slots.character.id,profile.run);
 // Online replay can pause the match and show a modal; neither audio node
 // is restarted, silenced or ducked by PA audio.
 g.paused=true;g.phase='result';g.batFinished=true;g.outs=g.outsNeeded;
 mixer.update(g,settings,true,false,true,80,{replay:true,announcing:true});
 assert.equal(mixer.slots.home.source,song);assert.equal(mixer.slots.home.gain.gain.value,full);
 assert.equal(mixer.slots.character.source,run);assert.equal(mixer.slots.character.gain.gain.value,voiceGain);
 run.onended();await tick();assert.equal(mixer.slots.character.id,profile.success);
 assert.equal(mixer.slots.character.gain.gain.value,voiceGain,"success uses same boost");
 mixer.slots.character.source.onended();await tick();assert.equal(mixer.slots.character.id,profile.out);
 assert(Math.abs(mixer.slots.character.gain.gain.value-.8*1.35)<1e-9,"sad/out voice unchanged");
 mixer.slots.character.source.onended();await tick();assert(!mixer.slots.character);assert.equal(duck.at(-1),false);assert.equal(mixer.slots.home.gain.gain.value,full);
 g.paused=false;g.phase='result';g.batFinished=true;mixer.update(g,settings,true,true,true,80);assert.equal(mixer.slots.home.source,song,'third-out result retains song until half changes');
 g.outs=0;
 g.phase='windup';g.batFinished=false;g.battingIndex.home++;mixer.update(g,settings,true,true,true,80);await tick();assert.equal(mixer.slots.home.source,song,'loop continues across batters');
 mixer.characterVoice(g,event(['out']));await tick();mixer.update(g,settings,true,true,false,80);assert(!mixer.slots.character);assert.equal(duck.at(-1),false);
 mixer.characterVoice(g,event(['success']));await tick();assert(!mixer.slots.character);
 mixer.update(g,settings,true,true,true,0);mixer.characterVoice(g,event(['out']));await tick();assert(!mixer.slots.character);
 mixer.update(g,settings,true,true,true,80);mixer.characterVoice(g,{...event(['out']),side:'away'});await tick();assert(!mixer.slots.character);
 mixer.characterVoice(g,event(['run']));await tick();mixer.update(null,settings,true,false,true,80);assert(!mixer.slots.character);assert(!mixer.slots.home);
 g.half='top';mixer.update(g,settings,true,true,true,80);await tick();assert(!mixer.slots.home);assert(!mixer.slots.away,'no song while defending');
 // v321: a conceding run supersedes a playing or queued pinch warning.
 mixer.characterVoice(g,event(['pinch']));await tick();const pinch=mixer.slots.character.source;
 mixer.characterVoice(g,event(['pinch','conceded']));await tick();assert(pinch.stopped);assert.equal(mixer.slots.character.id,profile.conceded);assert(!mixer.voiceQueue.some(q=>q.id===profile.pinch));
 mixer.slots.character.source.onended();await tick();assert(!mixer.slots.character);
 mixer.characterVoice(g,event(['ground','pinch']));await tick();const ground=mixer.slots.character.source;
 mixer.characterVoice(g,event(['conceded']));await tick();assert(!ground.stopped);assert(!mixer.voiceQueue.some(q=>q.id===profile.pinch));
 ground.onended();await tick();assert.equal(mixer.slots.character.id,profile.conceded);
 mixer.slots.character.source.onended();await tick();assert(!mixer.slots.character);

 for(const file of ['cheer','run','success','out']){const f='assets/audio/momonga-'+file+'.mp3';assert(fs.statSync(path.join(root,f)).size>1000);assert(src('sw.js').includes('./'+f))}
 // Ordinary music still ducks for a stadium announcement.
 const ordinary=make({normal:true}).g;ordinary.phase='windup';const regularSettings=musicSettings({assignments:{['team:'+ordinary.teams.home.id]:{cheer:'preset:npb-taiko'}}});
 mixer.update(ordinary,regularSettings,true,true);await tick();const regularGain=mixer.slots.home.gain.gain.value;
 mixer.update(ordinary,regularSettings,true,true,true,80,{announcing:true});assert(Math.abs(mixer.slots.home.gain.gain.value/regularGain-.35)<1e-6);
 const app=src('app.js');assert(app.includes('playFeedback.pendingReplay||online?.sync?.lock?.kind'));assert(app.includes("t:'character-voice'"));assert(app.includes("m.t==='character-voice'"));assert(app.includes('characterVoiceVolume'));assert(app.includes('playCharacterVoice(view'));
 console.log('PASS v297: Momonga home/away, contact/run/foul, confirmed hit/out/error/strikeout/steal, derby HR, isolated voices, uninterrupted replay/PA audio, 450ms run delay, queued outcomes, setting/mute, per-clip gain, online wiring, assets');
})().catch(e=>{console.error(e);process.exit(1)});
