const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const name of ['ratings-data','players','pennant','game','online-codec','match-quality'])
 vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),{filename:name+'.js'});
function game(userHome=true,extras={}){
 const g=new NightGame('match','standard',()=>{},{qualityMatch:true,innings:3,weather:'clear',wind:0,controlDefenders:true,conditionSeed:'defense-control-v304',park:'night',userHome,...extras});
 g.startBlocked=false;g.phase='aim';g.gameDraw=()=>.5;
 return g;
}
const timing=NightGame.releaseTiming;
for(const control of [35,55,75,95]){
 for(const fatigue of [0,.5,1]){
  const {travel,gold,halfWidth}=timing(0,control,fatigue);
  for(const n of [.5,1.5,2.5]){
   assert.equal(timing(n*travel,control,fatigue).grade,'nice');
   for(const sign of [-1,1]){
    assert.equal(timing((n+sign*gold*.95)*travel,control,fatigue).grade,'nice');
    assert.equal(timing((n+sign*(gold+.001))*travel,control,fatigue).grade,fatigue===1?'miss':'normal');
   }
  }
  assert.equal(halfWidth===gold,fatigue===1);
  assert.equal(timing(40,control,fatigue).grade,'wild');
  assert.equal(timing(.21*travel,control,fatigue).grade,'miss');
  if(!fatigue)assert(travel>timing(0,control,1).travel);
 }
 assert(timing(540,control,0).halfWidth>timing(540,control,1).halfWidth);
}
assert(timing(540,90,0).halfWidth>timing(540,40,0).halfWidth);
function tired(ms,remote=false){
 const g=game(!remote,{remoteSide:remote?'home':null});
 g.remotePitching=remote;g.pitcherRecord().workload=300;g.gameDraw=()=>.97;
 assert.equal(g.pitchFatigue(),1);
 ms*=g.releaseTiming(0).travel;
 assert(remote?g.remoteThrowPitch(false,ms):g.throwPitch(null,ms));
 g.recordDelivery();assert.equal(g.remainingFor(g.pitcher),0);return g.pitch;
}
const nice=tired(.5),normal=tired(.25),miss=tired(0),mirror=tired(.5,true);
assert(nice.speed>normal.speed);assert(nice.targetX<normal.targetX&&normal.targetX<miss.targetX);
assert.equal(nice.releaseWidth,mirror.releaseWidth);assert.equal(nice.targetX,mirror.targetX);
assert.equal(nice.releasePosition,.5);
for(const home of [true,false]){
 const g=game(home,{pitcher:2,opponentPitcher:1});
 g.half=home?'top':'bottom';
 const side=g.userSide,staff=g.pitchingStaff[side];
 assert(g.onPitchingRoster(side,2));assert.equal(g.pitcher,staff[2]);
 for(const [i,p] of staff.entries())if(p.role==='SP'&&i!==2){assert(!g.onPitchingRoster(side,i));assert(!g.changePitcher(i));}
 const rp=staff.findIndex(p=>p.role==='RP');assert(g.changePitcher(rp));assert.equal(g.pitcher.id,staff[rp].id);
 assert(!g.changePitcher(2));assert(g.onPitchingRoster(side,2));
 const cpu=game(false);cpu.pitchingStaff.home=cpu.pitchingStaff.home.filter(p=>p.role==='SP');
 cpu.pitcherRecord().workload=300;cpu.pitcherRecord().pitches=90;cpu.inning=3;cpu.cpuRelief();
 assert.equal(cpu.usedCpuPitchers.length,1);
}
const field=()=>{const g=game();g.startField(36,10,.34,true);return g;};
for(const pressAt of [.22,.45,.65,.87]){
 const g=field(),f=g.field;
 assert(!g.catchOption);assert(!g.commandCatch('dive'));
 while(f.elapsed<pressAt)g.updateField(1/120);
 const before=JSON.stringify(f);assert.equal(g.catchOption,'dive');assert.equal(JSON.stringify(f),before);
 assert(g.commandCatch('dive'));assert(!g.catchOption);
 for(let i=0;i<140&&!f.manual.secured;i++)g.updateField(1/120);
 assert(f.greatPlay?.confirmed&&f.greatPlay.type==='dive');
 assert(f.catchMove.caught&&f.manual.fly,'press '+pressAt);
}
const g=field(),f=g.field;
while(f.elapsed<.5)g.updateField(1/120);
assert(g.commandCatch('dive'));const p=f.fielders[f.catchMove.i];
// A bad hop changes the actual path after the fielder commits.
f.ball.vx+=12;
while(f.elapsed<f.catchMove.contact+.35)g.updateField(1/120);
assert(f.catchMove.missed&&!f.catchMove.caught);assert(p.recoverAt>f.elapsed+.7);
assert(!g.catchOption);assert(!f.manual.secured);
const fly=game();fly.startField(38,32,0,true);
while(fly.field.elapsed<1)fly.updateField(1/120);
assert.equal(fly.catchOption,null);
console.log('PASS v411 release width, fatigue recovery, mirror, active pitching staff, assisted catch and missed-dive recovery');

for(const wall of [false,true]){
 const g=field(),f=g.field;
 while(f.elapsed<.5)g.updateField(1/120);
 assert(g.commandCatch('dive'));
 const a=f.catchMove,p=f.fielders[a.i];
 f.elapsed=a.contact;f.wallHit=wall;
 Object.assign(f.ball,{x:p.x,y:p.y,z:.2,bounces:wall?0:1});
 assert(g.tryDive());assert(f.manual.secured&&!f.manual.fly);
 assert(!f.greatPlay);assert.equal(f.manual.groundDive,a.i);
}
