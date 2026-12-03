const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
for(const f of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','game','match-presets'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const make=(o={})=>{const events=[],g=new NightGame('match','standard',(type,data)=>events.push({type,data}),{userHome:true,innings:3,umpireId:'standard',weather:'clear',...o});return {g,events};};
const sound=(events,name)=>events.filter(e=>e.type==='sound'&&e.data===name).length;
assert.equal(NightGame.UMPIRES.length,5);
assert.equal(new Set(Array.from({length:100},(_,i)=>NightGame.pickUmpire((i+.5)/100).id)).size,5);
let wrong={};
for(const u of NightGame.UMPIRES){
 const {g}=make({umpireId:u.id});assert.equal(g.umpireName,u.name);
 wrong[u.id]=0;
 for(let i=-90;i<=90;i++)for(let r=0;r<100;r++){
  const gap=(i+.25)/1000;
  wrong[u.id]+=Number(g.calledStrike(gap,(r+.5)/100)!==(gap<=0));
 }
 assert(g.calledStrike(-.2,.999)&&!g.calledStrike(.2,0),'obvious balls and strikes remain correct');
 const restored=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});
 assert.equal(restored.umpireId,u.id);assert.equal(restored.umpireName,u.name);assert.equal(restored.umpireLabel,g.umpireLabel);
}
assert(wrong.shirai>wrong.standard&&wrong.shirai>wrong.precise,'Shirai is modestly less precise in the game model');
assert(wrong.precise<wrong.standard);
const old=make().g.snapshot();delete old.state.umpireId;old.state.umpireBias=.0127;assert.equal(NightGame.restore(old,()=>{}).umpireId,'wide');
assert.equal(make({umpire:true,umpireId:'shirai'}).g.umpireName,'あなた');
console.log('fictional near-edge misses',wrong);
const original=Math.random;
try{
 function pitch(x,roll,s=2,abs=2,opts={}){
  Math.random=()=>.5;const {g,events}=make(opts);g.half='bottom';g.strikes=s;g.absRemaining=abs;g.absCpuRemaining=0;
  g.createPitch(NightGame.TYPES[0],{x,y:0});g.pitch.delivered=true;g.setPhase('pitch');
  Math.random=()=>roll;g.take();Math.random=()=>.5;
  return {g,events};
 }
 for(const opts of [{},{realBoard:true},{variety:{}},{onlineMatch:true,remoteSide:'away'}]){
  const {g,events}=pitch(0,.5,2,2,opts);assert.equal(g.phase,'abs-call');assert.equal(sound(events,'strikeout-music'),1);
  assert.equal(sound(events,'strike'),0);g.resolveAbsCall(false);
  assert.equal(sound(events,'strikeout-music'),1,'initial K never restarts at final call');assert.equal(sound(events,'strikeout'),1);
 }
 {
  const {g,events}=pitch(1.08,0);assert(g.absCall.umpireStrike&&!g.absCall.strike);
  assert(g.requestAbsChallenge());g.phaseTime=NightGame.ABS_TIMING.reviewReveal-20;g.update(25);g.update(25);
  assert.equal(sound(events,'strikeout-cancel'),1);g.resolveAbsCall(true);assert.equal(sound(events,'strikeout-cancel'),1);
  assert.equal(sound(events,'strikeout-music'),1);assert.equal(g.outs,0);assert.equal(g.balls,1);
 }
 {
  const {g,events}=pitch(0,.5,2,0);assert.equal(g.outs,1);assert.equal(sound(events,'strikeout-music'),1);
 }
 {
  const {g,events}=make();g.half='bottom';g.strikes=2;g.createPitch(NightGame.TYPES[0],{x:0,y:0});
  g.strike(true);g.strikeoutMusic();assert.equal(sound(events,'strikeout-music'),1);assert(!sound(events,'strike'));
 }
 {
  const {g,events}=pitch(0,.5);const restored=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),(type,data)=>events.push({type,data}));restored.resolveAbsCall(false);
  assert.equal(sound(events,'strikeout-music'),1,'saved provisional K is not duplicated');
 }
 // Compare both modes with identical seeded samples, representative strike/ball locations.
 const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function probe(level){
  let aim=0,timing=0,chase=0,contact=0,swing=0;
  for(let i=1;i<=400;i++){
   Math.random=rng(i);
   const {g}=make({cpuLevel:level});g.half='top';g.strikes=i%3;
   const x=i%3===0?1.35:i%3===1?.94:.41;
   g.createPitch(NightGame.TYPES[0],{x,y:.35});
   const p=g.pitch;aim+=Math.hypot(p.cpuAim.x-x,p.cpuAim.y-.35);timing+=Math.abs(p.cpuTime-1);
   if(p.cpuSwing){swing++;if(!p.isStrike)chase++;g.cpuBat();if(g.phase==='field')contact++;}
  }return {aim:aim/400,timing:timing/400,chase,contact,swing};
 }
 const elite=probe('elite'),ultimate=probe('ultimate');console.log('CPU comparison',elite,ultimate);
 assert(ultimate.aim<elite.aim&&ultimate.timing<elite.timing&&ultimate.chase<=elite.chase&&ultimate.contact>=elite.contact);
 const {g}=make({cpuLevel:'ultimate'});g.half='bottom';
 assert(g.cpuAdvanced('pitch',g.opponentSide));
 const b=g.batter;for(let i=0;i<30;i++){g.createPitch(NightGame.TYPES[0],{x:.7,y:.2});g.completePitch('miss');g.completePitch('miss');}
 assert.equal(g.cpuScouting(b).length,24);assert(NightGame.cpuWeakness(g.cpuScouting(b),'fast')>1.3);
 assert.equal(NightGame.cpuWeakness(g.cpuScouting(b),'curve'),1);
 g.bases=[true,false,false];assert.equal(g.activeDefenseAlignment,'double');
 g.inning=3;g.bases=[false,false,true];assert.equal(g.activeDefenseAlignment,'in');
 assert.equal(NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{}).cpuLevel,'ultimate');
 assert.equal(NightMatchPresets.cleanValues({cpuLevel:'ultimate'}).cpuLevel,'ultimate');
 for(const o of [{onlineMatch:true,remoteSide:'away'},{realBoard:true,boardLocal:true},{variety:{},boardLocal:true}]){
  const {g}=make({cpuLevel:'ultimate',...o});assert.equal(g.cpuLevel,null);assert(!g.cpuAdvanced('bat'));
 }
 assert.equal(make({cpuLevel:'ultimate'}).g.cpuSkill('bat','home'),null,'player is not boosted');
}finally{Math.random=original;}
const app=read('app.js'),sw=read('sw.js');
assert(app.includes('umpireId:g.umpireId')&&app.includes('umpireId:m.umpireId')&&app.includes('uniforms,umpireId,innings'));
assert(app.includes("['ultimate','超最強']")&&sw.includes('./assets/audio/strikeout-music.mp3'));
const audio=fs.readFileSync(path.join(__dirname,'../dist/assets/audio/strikeout-music.mp3'));
assert(audio.length>100000);
assert(!app.includes("djSay(g,call.strike===call.umpireStrike"),'ABS ruling never sent to PA');
console.log('PASS v320: all five umpire profiles, private precision, snapshot, K preview/final/cancel, stronger CPU, scouting and isolation.');
