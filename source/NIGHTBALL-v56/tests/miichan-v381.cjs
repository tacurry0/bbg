const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');

globalThis.window=globalThis;
globalThis.localStorage={getItem:()=>null,setItem(){}};
for(const name of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','dream-teams','festival','derby','real-board','variety','game','starting-lineup']){
 vm.runInThisContext(read(name+'.js'),{filename:name+'.js'});
}
const T=NightCustomTeams,id=T.MIE_ID,mie=T.get(id),ordinary=NightTeams.get('npb-g');
function match(home=mie,away=ordinary){
 const voices=[],music=[],g=new NightGame('match','standard',(type,data)=>{if(type==='character-voice')voices.push(data);if(type==='music-result')music.push(data);},{
  clubs:{home,away},park:'tokyo-dome',weather:'clear',wind:0,manualRunning:false,conditionSeed:'miichan-test'
 });
 g.half='top';
 return {g,voices,music};
}
function play(g,kind){
 g.startField(28,15,0,false);
 g.finishBall(kind);
}
const kinds=voices=>voices.flatMap(v=>v.kinds.map(k=>k.replace('miichan-','')));
for(const variant of [0,.99]){
 const {g,voices}=match();
 g.characterVoiceRoll=()=>variant;
 play(g,'double');
 assert.deepEqual(kinds(voices),['hit-allowed','pinch']);
 assert.equal(voices[1].variants['miichan-pinch'],variant===0?'miichan-pinch-alt':undefined);
 g.prepare();
 play(g,'double');
 assert.deepEqual(kinds(voices),['hit-allowed','pinch','hit-allowed']);
}
{
 const {g,voices}=match();
 play(g,'single');
 assert.deepEqual(kinds(voices),['hit-allowed']);
 g.prepare();g.outs=2;g.strikes=2;g.strike(true);
 assert.deepEqual(kinds(voices),['hit-allowed','inning-clean']);
 g.characterHalfEnd();
 g.changeHalf();
 assert.deepEqual(kinds(voices),['hit-allowed','inning-clean']);
}
for(const runs of [1,2,3,4]){
 const {g,voices}=match();
 g.away[0]=g.awayScore=runs;
 g.outs=2;
 play(g,'flyout');
 assert.deepEqual(kinds(voices),runs<3?[]:['inning-fire']);
}
{
 const {g,voices}=match(ordinary,mie);
 g.half='bottom';g.inning=g.totalInnings;g.awayScore=2;
 g.bases=[true,true,false];
 g.baseIds=[g.lineups.home[1].id,g.lineups.home[2].id,null];
 play(g,'hr');
 assert.deepEqual(kinds(voices),['hit-allowed','inning-fire']);
 g.finish();
 assert.equal(kinds(voices).filter(k=>k==='inning-fire').length,1);
}
{
 const {g,voices}=match(ordinary,mie);
 play(g,'buntsingle');
 assert.deepEqual(kinds(voices),['hit']);
 g.prepare();
 play(g,'foul');
 assert.deepEqual(kinds(voices),['hit']);
}
{
 const {g,voices}=match(ordinary,{...mie,id:'dream-custom'});
 play(g,'groundout');
 assert.deepEqual(kinds(voices),['retired-batter']);
 assert.equal(voices[0].playerId,g.batter.id);
 g.mirror=true;g.characterVoice('miichan-retired-batter');
 assert.equal(voices.length,1);
}
{
 const {g,voices}=match(mie,{...mie,id:'dream-custom'});
 play(g,'double');
 assert.deepEqual(kinds(voices),['hit-allowed','hit','pinch']);
 assert.equal(voices[1].playerId,g.batter.id);
}

for(const kind of ['groundout','flyout','buntout','doubleplay','strikeout']){
 const {g,voices}=match(ordinary,mie);
 if(kind==='strikeout'){g.strikes=2;g.strike(true);}else play(g,kind);
 assert.deepEqual(kinds(voices),['retired-batter'],kind);
}
for(const kind of ['forceout','sacrifice']){
 const {g,voices}=match(ordinary,mie);
 g.bases=[true,false,false];g.baseIds=[g.lineups.away[1].id,null,null];
 play(g,kind);
 assert.deepEqual(kinds(voices),[],kind);
}
for(const outcome of ['hit','force','error','review-safe','review-out']){
 const {g,voices,music}=match(ordinary,mie);
 if(outcome==='force'){g.bases=[true,false,false];g.baseIds=[g.lineups.away[1].id,null,null];}
 g.startField(28,15,0,false);
 const f=g.field,batter=f.runners.find(r=>r.batter);
 const hitCues=()=>music.filter(e=>e.kind==='hit').length;
 f.ball.bounces=1;f.fairStatus='fair';f.elapsed=2;
 Object.assign(batter,{furthest:1,base:1,progress:1,target:1,command:1});
 batter.touchedAt[1]=2;
 if(outcome==='error'){f.misplay=true;f.errorWouldOut=true;}
 if(outcome.startsWith('review'))f.throw={base:1,t:.94,duration:1};
 g.updateLiveHitMusic();
 assert.deepEqual(kinds(voices),outcome==='hit'?['hit']:[],outcome);
 assert.equal(hitCues(),outcome==='hit'?1:0,outcome);
 if(outcome.startsWith('review')){
  f.throw=null;
  f.manual.closeCall={done:false};
  g.updateLiveHitMusic();assert.equal(hitCues(),0);
  g.commitBaseArrival({runnerId:batter.id,type:'batter',base:1,time:2},outcome==='review-safe'?'safe':'out');
  g.updateLiveHitMusic();assert.equal(hitCues(),outcome==='review-safe'?1:0);
 }
 if(outcome==='force')g.manualOut(f.runners.find(r=>!r.batter),'force',2);
 g.finishManualPlay();
 assert.equal(hitCues(),outcome==='hit'||outcome==='review-safe'?1:0,outcome+' final');
 assert.deepEqual(kinds(voices),outcome==='hit'||outcome==='review-safe'?['hit']:outcome==='review-out'?['retired-batter']:[],outcome+' final voice');
}
{
 const {g,voices,music}=match(ordinary,mie);
 play(g,'hr');
 assert.deepEqual(kinds(voices),['hit']);
 assert.equal(music.filter(e=>e.kind==='hit').length,1);
}

{
 const {g,voices,music}=match(ordinary,mie);
 g.startField(28,15,0,false);
 const f=g.field,batter=f.runners.find(r=>r.batter);
 f.ball.bounces=1;f.fairStatus='fair';f.hitMusicPlayed=true;
 Object.assign(batter,{furthest:1,base:1,progress:1,target:1,command:1});
 g.updateLiveHitMusic();g.finishManualPlay();
 assert.deepEqual(kinds(voices),['hit'],'an older save still gets the voice');
 assert(!music.some(cue=>cue.kind==='hit'),'the saved result music is not repeated');
}

const choose=(p,seed='miichan-test',side='home')=>T.characterFormFor(mie,p,seed,side);
const roster=[...mie.batters,...mie.pitchers];
assert.equal(new Set(roster.map(p=>choose(p))).size,5);
const p=roster[0];
assert.equal(new Set(Array.from({length:60},(_,i)=>choose(p,'match-'+i))).size,5);
const {g}=match();
const portrait=NightStartingLineup.appearance(g,'home',g.pitcher);
assert.equal(portrait.form,choose(g.pitcher));
const restored=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});
assert.equal(NightStartingLineup.appearance(restored,'home',restored.pitcher).form,portrait.form);

(async()=>{
 const {BallparkMusic,CHARACTER_SOUNDS,musicSettings}=await import('../dist/music.js');
 const tracks=Object.values(CHARACTER_SOUNDS[id]);
 assert.equal(tracks.length,7);
 const sw=read('sw.js');
 for(const track of tracks){
  const file='assets/audio/'+track.replace('preset:','')+'.mp3';
  assert(fs.statSync(path.join(root,file)).size>1000);
  assert(sw.includes(file));
 }

 const momonga=NightCustomTeams.get(NightCustomTeams.MOMONGA_ID);
 const {g}=match(mie,momonga);
 g.phase='aim';
 const buffer={numberOfChannels:1,getChannelData:()=>new Float32Array([.18,-.18])};
 const gain=()=>({gain:{setValueAtTime(){},setTargetAtTime(){}},connect(){},disconnect(){}});
 const source=()=>({connect(){},disconnect(){},start(when){this.when=when;},stop(){this.stopped=true;this.onended?.();}});
 const context={currentTime:10,createGain:gain,createBufferSource:source};
 const mixer=new BallparkMusic({context,master:{}},{});
 const settings=musicSettings({assignments:{['team:'+momonga.id]:{hit:'preset:clap'}}});
 const tracksNow=()=>Object.values(mixer.slots);
 const find=id=>tracksNow().find(slot=>slot.id===id);
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 let resolveLong;
 const longerLoad=new Promise(resolve=>{resolveLong=resolve;});
 mixer.buffer=async id=>id==='preset:miichan-pinch-alt'?longerLoad:buffer;
 mixer.update(g,settings,true,true);
 await tick();
 const cheer=find('preset:momonga-cheer');
 assert(cheer?.source&&!cheer.source.stopped);
 g.phase='result';g.batFinished=true;
 mixer.update(g,settings,true,true);
 mixer.characterVoice(g,{side:'home',clubId:id,kinds:['miichan-hit-allowed','miichan-pinch'],variants:{'miichan-pinch':'miichan-pinch-alt'}});
 mixer.characterVoice(g,{side:'away',clubId:momonga.id,kinds:['run']});
 mixer.result(g,'hit',g.batter.id,'away');
 await tick();
 for(const id of ['preset:miichan-hit-allowed','preset:momonga-run','preset:clap'])assert.equal(find(id).source.when,10,id);
 assert.equal(find('preset:momonga-cheer'),cheer);
 assert.equal(find('preset:miichan-pinch-alt').source,undefined);
 context.currentTime=11;resolveLong(buffer);await tick();
 assert.equal(find('preset:miichan-pinch-alt').source.when,11);
 mixer.characterVoice(g,{side:'home',clubId:id,kinds:['miichan-inning-clean']});await tick();
 assert.equal(find('preset:miichan-inning-clean').source.when,11);
 assert(!find('preset:miichan-pinch-alt').source.stopped);
 mixer.update(g,settings,true,true,false);
 assert(!tracksNow().some(track=>track.id.startsWith('preset:miichan-')));
 assert.equal(find('preset:momonga-cheer'),cheer);
 mixer.update(null,settings,true,false);
 assert.equal(tracksNow().length,0);
 console.log('PASS: Miichan own batting outcomes, confirmed hits and reviews, parallel Momonga/Miichan voices, result music and cheers, assets and forms');
})().catch(e=>{console.error(e);process.exitCode=1;});
