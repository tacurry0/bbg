const assert=require('node:assert/strict');
global.window=global;
for(const file of ['ratings-data','players','pennant','game'])require('../dist/'+file+'.js');
function fixture({home=false,userBatting=true,truth='safe',roll=0,remaining=2}={}){
 const g=new NightGame('match','standard',()=>{});
 g.half=userBatting?'bottom':'top';g.playChallenges=remaining;g.playCpuChallenges=2;
 g.bases=home?[false,false,true]:[false,false,false];
 g.baseIds=home?[null,null,g.lineups[g.side][2].id]:[null,null,null];
 g.basePitcherIds=home?[null,null,g.pitcher.id]:[null,null,null];
 g.startField(28,10,.3,false);g.setPhase('field');
 const f=g.field,r=f.runners.find(p=>home?!p.batter:p.batter),base=home?4:1;
 f.elapsed=3;r.command=base;r.target=base;r.base=base-1;r.progress=base-.002;r.running=true;
 if(truth==='safe'){r.progress=base;r.base=base;r.furthest=base;r.touchedAt[base]=2.99;r.scored=home;r.crossedAt=home?2.99:null;}
 g.projectRunner(r);const receiver={...g.baseCoords[base]};
 const original=Math.random;try{Math.random=()=>roll;assert(g.reviewBaseArrival(r,{base,t:0,duration:0},receiver,true));}finally{Math.random=original;}
 return {g,r,base};
}
for(const home of [false,true]){
 for(const [userBatting,truth] of [[true,'safe'],[false,'out']]){
  const {g,r}=fixture({home,userBatting,truth,roll:0});
  assert(g.playCanChallenge);assert.equal(g.baseCall.truth,truth);assert.notEqual(g.baseCall.called,truth);
  assert(g.requestPlayChallenge());assert(!g.requestPlayChallenge());g.resolvePlayCall(true);
  assert.equal(g.playChallenges,2);assert.equal(r.out,truth==='out');
  if(home)assert.equal(r.scored,truth==='safe');
  if(home&&truth==='safe')assert.equal(g.manualRuns().length,1);
  g.resolvePlayCall(true);assert.equal(g.playChallenges,2);
 }
 for(const [userBatting,truth] of [[true,'out'],[false,'safe']]){
  const {g,r}=fixture({home,userBatting,truth,roll:.99});
  assert(g.playCanChallenge);assert(g.requestPlayChallenge());g.resolvePlayCall(true);
  assert.equal(g.playChallenges,1);assert.equal(r.out,truth==='out');
  g.resolvePlayCall(true);assert.equal(g.playChallenges,1);
 }
}
const timeout=fixture({truth:'safe',roll:0});timeout.g.resolvePlayCall(false);assert(timeout.r.out);assert.equal(timeout.g.playChallenges,2);
let errors=0;
for(let i=0;i<1000;i++){const {g}=fixture({truth:'safe',roll:(i+.5)/1000});if(g.baseCall.called!==g.baseCall.truth)errors++;}
assert(errors>=360&&errors<=390,'at 0.01 s margin the calibrated error rate is about 37.5%: '+errors);
console.log('PASS: first/home, both sides, overturn/uphold, timeout, no double debit, 1000 calibrated calls.');
