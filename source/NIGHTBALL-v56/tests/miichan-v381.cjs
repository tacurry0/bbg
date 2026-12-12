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
 const voices=[],g=new NightGame('match','standard',(type,data)=>{if(type==='character-voice')voices.push(data);},{
  clubs:{home,away},park:'tokyo-dome',weather:'clear',wind:0,manualRunning:false,conditionSeed:'miichan-test'
 });
 g.half='top';
 return {g,voices};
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
 assert.equal(voices[0].moment,voices[1].moment);
 g.prepare();
 play(g,'double');
 assert.deepEqual(kinds(voices),['hit-allowed','pinch','hit-allowed']);
}
{
 const {g,voices}=match();
 play(g,'single');
 assert.deepEqual(kinds(voices),['hit-allowed']);
 g.prepare();g.outs=2;g.strikes=2;g.strike(true);
 assert.deepEqual(kinds(voices),['hit-allowed','retired-batter','inning-clean']);
 g.characterHalfEnd();
 g.changeHalf();
 assert.deepEqual(kinds(voices),['hit-allowed','retired-batter','inning-clean']);
}
for(const runs of [1,2,3,4]){
 const {g,voices}=match();
 g.away[0]=g.awayScore=runs;
 g.outs=2;
 play(g,'flyout');
 assert.deepEqual(kinds(voices),runs<3?['retired-batter']:['retired-batter','inning-fire']);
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
 const {g,voices}=match({...mie,id:'dream-custom'});
 play(g,'groundout');
 assert.deepEqual(kinds(voices),['retired-batter']);
 assert.equal(voices[0].playerId,g.pitcher.id);
 g.mirror=true;g.characterDefenseVoice('miichan-retired-batter');
 assert.equal(voices.length,1);
}
{
 const {g,voices}=match(mie,{...mie,id:'dream-custom'});
 play(g,'double');
 assert.deepEqual(kinds(voices),['hit-allowed','hit','pinch']);
 assert.equal(voices[1].playerId,g.batter.id);
 assert(voices.every(v=>v.moment===voices[0].moment));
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
 const {BallparkMusic,CHARACTER_SOUNDS}=await import('../dist/music.js');
 const tracks=Object.values(CHARACTER_SOUNDS[id]);
 assert.equal(tracks.length,7);
 const sw=read('sw.js');
 for(const track of tracks){
  const file='assets/audio/'+track.replace('preset:','')+'.mp3';
  assert(fs.statSync(path.join(root,file)).size>1000);
  assert(sw.includes(file));
 }

 const {g}=match();
 const audio=new BallparkMusic({context:{currentTime:10},setCharacterDuck(){}},{});
 Object.assign(audio,{game:g,enabled:true,pageActive:true});
 audio.start=async(slot,id)=>{audio.slots[slot]={id};return true;};
 const send=(kinds,moment,variants)=>audio.characterVoice(g,{side:'home',clubId:id,kinds,moment,variants});
 send(['miichan-hit-allowed','miichan-pinch'],'play-1',{'miichan-pinch':'miichan-pinch-alt'});
 assert.equal(audio.slots.character.id,'preset:miichan-hit-allowed');
 assert.equal(audio.voiceQueue[0].id,'preset:miichan-pinch-alt');
 send(['miichan-retired-batter'],'play-2');
 assert.deepEqual(audio.voiceQueue.map(v=>v.id),['preset:miichan-retired-batter']);
 audio.clearCharacterVoice();
 send(['miichan-hit'],'play-3');
 send(['miichan-inning-fire'],'play-3');
 assert.equal(audio.slots.character.id,'preset:miichan-hit');
 send(['miichan-retired-batter'],'play-4');
 assert.equal(audio.slots.character.id,'preset:miichan-inning-fire');
 assert.equal(audio.voiceQueue[0].id,'preset:miichan-retired-batter');
 console.log('PASS v381: Miichan game events, mixed roster, final half, clip queue and seven assets, five stable player faces');
})().catch(e=>{console.error(e);process.exitCode=1;});
