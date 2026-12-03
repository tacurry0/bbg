const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../dist'),src=f=>fs.readFileSync(path.join(root,f),'utf8');
const store=new Map();Object.assign(globalThis,{window:globalThis,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','festival','derby','variety','game','online-codec'])vm.runInThisContext(src(f+'.js'),{filename:f+'.js'});
const M=NightCustomTeams.get(NightCustomTeams.MOMONGA_ID),O=NightTeams.get('npb-g');
function make({batMomonga=false,manual=true,mask=1,outs=0,park='tokyo-dome',userHome=true}={}){
 const events=[],g=new NightGame('match','standard',(type,data)=>events.push({type,data}),{clubs:{home:batMomonga?M:O,away:batMomonga?O:M},userHome,park,innings:3,manualRunning:manual,weather:'clear',wind:0});
 g.half='bottom';g.outs=outs;g.bases=[0,1,2].map(i=>!!(mask&(1<<i)));g.baseIds=g.bases.map((b,i)=>b?g.lineups[g.side][i+5].id:null);g.basePitcherIds=g.bases.map(b=>b?g.pitcher.id:null);
 return {g,events,voices:()=>events.filter(e=>e.type==='character-voice').flatMap(e=>e.data.kinds)};
}
function settle(g){
 for(let i=0;i<7200&&!g.field.resolved;i++){
  if(g.phase==='play-call'||g.phase==='play-review')g.resolvePlayCall(false);
  else g.updateField(1/120);
 }
 assert(g.field.resolved,'loose play resolved');
}
const rnd=Math.random;Math.random=()=>.5;
try{
 for(const kind of ['passed-ball','wild-pitch']){
  const {g}=make();g.balls=2;g.strikes=1;
  const player=g.batter.id,pa=g.box[player]?.pa||0,slot=g.battingIndex.home,runner=g.baseIds[0];
  assert(g.startLoosePitch(kind));assert.equal(g.phase,'field');assert.equal(g.field.runners.length,1);assert.equal(g.field.runners[0].batter,false);
  assert(g.manualPlay);assert(g.commandRunner(runner,2));
  let initial=g.field.ball.y;g.updateField(.05);assert(g.field.ball.y<initial);
  for(let j=0;j<100;j++)g.updateField(1/120);
  assert(g.field.fielders[1].y<-2,'catcher pursues');
  assert(g.commandRunner(runner,1),'return is accepted');settle(g);
  assert.equal(g.balls,2);assert.equal(g.strikes,1);assert.equal(g.battingIndex.home,slot);assert.equal(g.box[player]?.pa||0,pa);
  assert.equal(g.baseIds.filter(Boolean).length+g.outs,1);
  assert.equal(g.field.outcome,kind);
 }
 // Force a live ball through the actual count-commit paths.
 for(const strike of [false,true]){
  const {g}=make();g.pitch={id:'fast',speed:145,name:'Fast',isStrike:strike};g.rollHbp=()=>false;
  g.rollWildPitch=()=>g.startLoosePitch('passed-ball');g.setPhase('pitch');
  g.commitCalledPitch(strike);assert.equal(g.phase,'field');assert.equal(g.balls,strike?0:1);assert.equal(g.strikes,strike?1:0);
  settle(g);assert.equal(g.phase,'result');
 }
 // Pick up and throw to tag an advancing runner; actual arrival is simulated.
 {
  const {g}=make();g.startLoosePitch('passed-ball');const f=g.field,r=f.runners[0];g.commandRunner(r.id,2);
  f.looseBall=null;g.secureManualBall(1);f.manual.recovery=0;f.manual.defenseWaitUntil=0;g.directedDefense=false;
  for(let i=0;i<100&&g.phase==='field'&&!f.throw;i++)g.updateField(1/120);
  assert(f.throw&&f.throw.base===2,'catcher throws at reachable runner');settle(g);
 }
 // Simulation across every base configuration, and restore mid-play.
 for(const park of ['tokyo-dome','dome',M.park])for(let mask=1;mask<8;mask++){
  const {g}=make({manual:false,mask,park});g.startLoosePitch('passed-ball');
  for(let j=0;j<80;j++)g.updateField(1/120);
  const restored=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});
  settle(restored);
  assert(restored.baseIds.filter(Boolean).length+restored.outs+restored.homeScore<=mask.toString(2).replaceAll('0','').length);
 }
 // Authoritative online simulation: guest receives the live field, forwards
 // runner input, and sees the host's committed bases and count.
 {
  const {g:host}=make({manual:true,userHome:false});host.remoteSide='home';host.remoteBatter=true;host.remoteRunning=true;host.onlineGame=true;
  const {g:guest}=make({manual:true,userHome:true});guest.onlineGame=true;guest.mirror=true;
  const app=src('app.js'),state=vm.runInThisContext('('+app.slice(app.indexOf(' function onlineState(g,o)'),app.indexOf(' function onlineTick(g,force=false)'))+')');
  const o={sync:{epoch:0},pitchSeq:1};
  host.startLoosePitch('passed-ball');assert(host.field.manual.userControlled);
  function sync(){const packet=JSON.parse(JSON.stringify(state(host,o)));packet.stamp=performance.now();guest.applyMirror(packet);guest.mirrorTick(0);}
  sync();assert.equal(guest.field.pitchLoose,'passed-ball');
  guest.mirrorSend=m=>host.remoteCommandRunner(m.id,m.base);
  const id=guest.field.runners[0].id;assert(guest.commandRunner(id,2));assert.equal(host.field.runners[0].command,2);
  settle(host);sync();assert.equal(guest.balls,host.balls);assert.equal(guest.strikes,host.strikes);assert.deepEqual(guest.baseIds,host.baseIds);
 }
 // A missed throw carries horizontal momentum and can be collected again.
 {
  const {g}=make({manual:false,mask:1});g.startField(25,0,0,false);g.secureManualBall(0);
  const f=g.field,r=f.runners.find(r=>r.batter),p=f.fielders[2],base=g.baseCoords[1];
  p.x=base.x+4;p.y=base.y;f.throw={from:{x:0,y:18.4},to:base,duration:.6,t:.6,release:0,fromIndex:0,receiver:2,base:1,runnerId:r.id};
  g.updateManualDefense(0,()=>{});assert.equal(f.looseBall,'throw');assert(Math.hypot(f.ball.vx,f.ball.vy)>0);const x=f.ball.x;
  g.updateField(.05);assert.notEqual(f.ball.x,x);settle(g);
  assert(g.playEvents.some(e=>e.type==='pickup'));assert.equal(g.awayErrors,1);
 }
 // Productive out suppression, failed sacrifice and double play still react.
 for(const [kind,mask,advance,expect] of [['sacrificefly',4,true,false],['sacrifice',1,true,false],['groundout',1,true,false],['groundout',1,false,true],['buntout',1,false,true],['doubleplay',1,false,true]]){
  const {g,voices}=make({batMomonga:true,mask});g.startField(25,0,0,false);const f=g.field;f.outcome=kind;g.outs=kind==='doubleplay'?2:1;
  if(advance){const r=f.runners.find(r=>!r.batter);if(r.start===3){r.scored=true;f.characterScored=true;}else{g.baseIds[r.start]=r.id;g.baseIds[r.start-1]=null;}}
  g.characterFieldResult('out');assert.equal(voices().includes('out'),expect,kind);
 }
 {
  const {g,voices}=make({mask:5});g.startField(25,0,0,false);const f=g.field;f.outcome='single';f.characterConceded=true;g.baseIds[1]=g.baseIds[0];g.characterFieldResult('success');
  assert(voices().includes('conceded'));assert(!voices().includes('pinch'));
 }
 // Rating curve: identical catching ability, different fielding ability.
 const chance=vm.runInThisContext('(function(){const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));'+src('game.js').match(/function fieldErrorChance\([^]*?\n}/)[0]+';return fieldErrorChance;})()');
 assert(chance({catchRating:70,fieldRating:40},1)>chance({catchRating:70,fieldRating:70},1));
 assert.equal(chance({catchRating:85,fieldRating:85},1),.002);
}finally{Math.random=rnd;}
console.log('PASS v321: live passed ball / wild pitch, count preservation, tag throw, saved CPU play, throw momentum, voice rules and field-rating curve');
