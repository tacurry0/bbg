const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createHash}=require('node:crypto');
const root=path.join(__dirname,'../dist'),src=f=>fs.readFileSync(path.join(root,f),'utf8');
const store=new Map();Object.assign(globalThis,{window:globalThis,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});
for(const n of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','dream-teams','festival','derby','real-board','variety','game'])vm.runInThisContext(src(n+'.js'),{filename:n+'.js'});
const ID=NightCustomTeams.MOMONGA_ID,M=NightCustomTeams.get(ID),O=NightTeams.get('npb-g');
function make(home=M,away=O){
 const voices=[],sounds=[],g=new NightGame('match','standard',(type,data)=>{if(type==='character-voice')voices.push(data);if(type==='sound')sounds.push(data);},{clubs:{home,away},park:'tokyo-dome',weather:'clear',wind:0,manualRunning:false});
 g.half='bottom';g.characterVoiceRoll=()=>.9;return {g,voices,sounds};
}
function risp(g){g.bases=[false,true,false];g.baseIds=[null,g.lineups[g.side][1].id,null];}
for(const kind of ['groundout','flyout','doubleplay']){
 const {g,voices}=make();risp(g);g.startField(28,15,0,false);g.finishBall(kind);
 assert(voices.some(e=>e.kinds.includes('chanceOut')),kind);
}
{
 const {g,voices}=make();risp(g);g.startField(28,15,0,false);
 const runner=g.field.runners.find(r=>!r.batter);
 g.field.outcome='groundout';g.outs=1;g.bases=[false,false,true];g.baseIds=[null,null,runner.id];
 g.characterFieldResult('out');assert(voices.some(e=>e.kinds.includes('chanceOut')),'A groundout that only advances a runner is still a chance out');
}
{
 const {g,voices}=make();risp(g);g.outs=2;g.startField(28,15,0,false);g.finishBall('groundout');
 assert(voices.some(e=>e.kinds.includes('chanceOut')),'Use the runners from before the third out');
}
{
 const {g,voices}=make();risp(g);g.startField(30,30,0,false);
 g.field.outcome='sacrificefly';g.field.characterRuns=1;g.outs=1;
 g.characterFieldResult('out');assert(!voices.some(e=>e.kinds.includes('chanceOut')),'A scoring sacrifice fly is not a chance out');
}
{
 const {g,voices}=make();risp(g);g.strikes=2;g.strike(true);assert(voices.some(e=>e.kinds.includes('chanceOut')));
}
{
 const {g,voices}=make();g.strikes=2;g.strike(true);assert(!voices.some(e=>e.kinds.includes('chanceOut')));
}
{
 const {g,voices}=make();risp(g);g.startField(30,25,1.1,false);g.finishBall('foul');assert(!voices.some(e=>e.kinds.includes('chanceOut')));
}
{
 const dream={...M,id:'dream-custom'}, {g,voices}=make(dream,O);
 const batter=g.batter;assert.equal(batter.teamId,ID);
 assert.equal(g.characterClub(g.side,{id:batter.id}).id,ID);
 g.characterVoice('run');assert.equal(voices[0]?.playerId,batter.id);assert.equal(voices[0]?.clubId,ID);
 const {g:def,voices:d}=make(O,dream);def.characterDefenseVoice('ground');assert.equal(d[0]?.clubId,ID);assert.equal(d[0]?.playerId,def.pitcher.id);
}
{
 const ordinaryBatter=O.batters[0],ordinaryPitcher=O.pitchers.find(p=>p.role==='RP');
 const dream={...M,id:'dream-custom',batters:[...M.batters,ordinaryBatter],pitchers:[...M.pitchers,ordinaryPitcher]};
 const {g,voices}=make(dream,O);
 g.setPhase('aim');assert(g.substitute(ordinaryBatter.id));g.characterVoice('run');assert.equal(voices.length,0);
 g.half='top';assert(g.changePitcher(dream.pitchers.length-1));g.characterDefenseVoice('strikeoutPraise');assert.equal(voices.length,0);
}
(async()=>{
 const {defaultTeamCheer,CHARACTER_SOUNDS}=await import('../dist/music.js');
 assert.equal(defaultTeamCheer(ID,false),'preset:momonga-cheer');
 assert.equal(defaultTeamCheer(ID,true),'preset:momonga-chance');
 assert.equal(CHARACTER_SOUNDS[ID].chanceOut,'preset:momonga-chance-out');
 const {buildAudienceProbe}=await import('../dist/foul-warning.js');
 const probe=buildAudienceProbe([[{x:50,y:5,z:20,seatWidth:.8}]]);
 assert(probe(50,20,6));assert(!probe(50,20,0));assert(!probe(50,20,9));assert(!probe(20,50,6));assert(!probe(45,20,6));
 const {g,sounds}=make();g.startField(30,40,1.2,false);
 const f=g.field;f.routineCatch=null;f.foul=true;f.trajectory='fly';
 // Use an always-matching foul seating probe to verify a real forecast and
 // the single pre-landing sound, independent of the actual renderer.
 assert(g.armFoulWarning((x,z,h)=>Math.abs(x)>z&&h>0));
 const when=f.foulWarningAt;assert(when>=0&&when<f.landingTime);
 f.elapsed=when;g.maybeFoulWarning();g.maybeFoulWarning();
 assert.equal(sounds.filter(s=>s==='foul-ball-warning').length,1);
 f.foulWarningPlayed=false;f.ball.bounces=1;g.maybeFoulWarning();assert.equal(sounds.filter(s=>s==='foul-ball-warning').length,1);
 const audioHashes={
  'foul-ball-warning.mp3':'8f8d2c53ae06e7e230178cfddf222f4f78db219c967fb5b5b0249c1aadbe74c7',
  'momonga-chance.mp3':'53cb38204e6db04e4849a71d3b27569b0662ad39901d5e0d8ecacc352c9de9dc',
  'momonga-chance-out.mp3':'5b020e6ea91b7c848c58f386f775b40743e966b76a4f67d90c7f3cd8e2ea29ca',
 };
 for(const [name,hash] of Object.entries(audioHashes)){
  const asset='assets/audio/'+name;
  assert(src('sw.js').includes('./'+asset),name+' is listed for offline use');
  assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,asset))).digest('hex'),hash,name+' matches the supplied recording');
 }
 assert(src('app.js').includes('game.armFoulWarning?.(audienceProbe(renderer,game.park))'));
 console.log('PASS v376: scoring-position outs, mixed-roster player voices, pre-landing warning geometry and one-shot guard');
})().catch(e=>{console.error(e);process.exitCode=1;});
