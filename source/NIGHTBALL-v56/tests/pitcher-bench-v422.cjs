const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;for(const f of ['ratings-data','players','pennant','game'])vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'));
assert.deepEqual(Array.from({length:9},(_,i)=>NightGame.reliefLimit(i+1)),[1,1,2,2,3,4,5,5,6]);
let cases=0;
for(const innings of [1,2,3,4,5,6,7,8,9]){
 for(const userHome of [true,false]){
  const opts={homeTeamId:'owls',awayTeamId:'foxes',userHome,innings,reliefRosterEnabled:true,conditionSeed:'pitcher-test'};
  const g=new NightGame('match','standard',()=>{},opts);
  for(const side of ['home','away']){
   const roster=g.reliefRoster[side],staff=g.pitchingStaff[side],starter=g.introStarter(side);
   assert.equal(roster.length,NightGame.reliefLimit(innings));
   if(innings>=3&&staff.some(p=>p.id!==starter.id&&p.role==='CP'))assert(roster.some(id=>staff.find(p=>p.id===id).role==='CP'));
   assert(!roster.includes(starter.id));assert(roster.every(id=>staff.find(p=>p.id===id).role!=='SP'));
   assert.deepEqual(staff.filter((p,i)=>g.onPitchingRoster(side,i)).map(p=>p.id).sort(),[starter.id,...roster].sort());
  }
  const before=JSON.stringify(g.reliefRoster);g.inning=10;assert.equal(JSON.stringify(g.reliefRoster),before);
  const staff=g.pitchingStaff[g.userSide],eligible=g.reliefRoster[g.userSide];
  const banned=staff.findIndex(p=>p.role!=='SP'&&!eligible.includes(p.id));
  g.half=userHome?'top':'bottom';g.prepare();
  assert(!g.changePitcher(banned));
  const chosen=staff.findIndex(p=>p.id===eligible[0]);assert(g.changePitcher(chosen));
  const restored=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});
  assert.deepEqual(restored.reliefRoster,g.reliefRoster);
  assert(!restored.changePitcher(banned));
  assert(restored.onPitchingRoster(g.userSide,chosen));
  cases++;
 }
}
const a=new NightGame('match','standard',()=>{},{innings:3,homeTeamId:'owls',awayTeamId:'foxes',userHome:true,reliefRosterEnabled:true});
const ids=a.pitchingStaff.home.filter(p=>p.role==='RP').slice(-2).map(p=>p.id);
const other=a.pitchingStaff.away.filter(p=>p.role==='RP').slice(-2).map(p=>p.id);
const o={innings:3,homeTeamId:'owls',awayTeamId:'foxes',onlineMatch:true,reliefRosterEnabled:true};
const host=new NightGame('match','standard',()=>{},{...o,userHome:true,reliefPitchers:ids,opponentReliefPitchers:other});
const guest=new NightGame('match','standard',()=>{},{...o,userHome:false,reliefPitchers:other,opponentReliefPitchers:ids});
assert.deepEqual(host.reliefRoster,guest.reliefRoster);assert.deepEqual(host.reliefRoster.home,ids);
assert.deepEqual(host.reliefRoster.away,other);
const flip=()=>{host.userHome=!host.userHome;[host.homePitcherIndex,host.awayPitcherIndex]=[host.awayPitcherIndex,host.homePitcherIndex];[host.usedPitchers,host.usedCpuPitchers]=[host.usedCpuPitchers,host.usedPitchers];};
flip();host.half='bottom';host.prepare();const remote=host.pitchingStaff.away.findIndex(p=>p.id===other[0]);assert(host.changePitcher(remote));flip();assert.equal(host.awayPitcherIndex,remote);
const old=new NightGame('match','standard',()=>{},{innings:1});assert.equal(old.reliefRoster,undefined);
console.log('PASS',cases,'actual matches: fixed limits, default closer, legal/illegal substitutions, save/restore, online absolute sides and guest authoritative flip, old saves unchanged.');
