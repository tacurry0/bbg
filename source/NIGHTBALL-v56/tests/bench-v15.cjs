const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');global.window=global;for(const f of ['ratings-data','players','pennant','game'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'));
assert.equal(new Set(NightTeams.all.flatMap(c=>[...c.batters,...c.pitchers].map(p=>p.id))).size,181);
for(const club of NightTeams.all){
 assert.equal(club.batters.length,16);assert.equal(club.pitchers.length,club.id==='owls'?15:14);assert.equal(club.startingOrder.length,9);
 for(const userHome of [true,false]){
  const opts={homeTeamId:userHome?club.id:'foxes',awayTeamId:userHome?'foxes':club.id,userHome},g=new NightGame('pennant','standard',()=>{},opts);g.half=userHome?'bottom':'top';g.beginHalf();g.paused=true;g.balls=2;g.strikes=1;const out=g.batter,bench=g.bench()[0],bases=g.baseIds.slice();assert(g.substitute(bench.id));assert.equal(g.batter.id,bench.id);assert.equal(g.batter.fieldPos,out.fieldPos);assert.deepEqual(g.baseIds,bases);assert.equal(g.balls,2);assert.equal(g.strikes,1);assert(!g.substitute(out.id));
  for(let base=0;base<3;base++){const old=g.baseIds[base],slot=g.lineups[g.userSide].findIndex(p=>p.id===old),reserve=g.bench()[0];assert(g.substitute(reserve.id,{type:'run',base}));assert.equal(g.baseIds[base],reserve.id);assert.equal(g.lineups[g.userSide][slot].id,reserve.id);assert(!g.substitute(old,{type:'run',base}));}
  assert.equal(g.bench().length,3);assert.equal(new Set(g.lineups[g.userSide].map(p=>p.id)).size,9);assert.equal(new Set(g.lineups[g.userSide].map(p=>p.fieldPos)).size,9);
  const saved=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});assert.deepEqual(saved.baseIds,g.baseIds);assert.deepEqual(saved.removedPlayers,g.removedPlayers);assert.deepEqual(saved.substitutions,g.substitutions);assert.deepEqual(saved.lineups[g.userSide].map(p=>[p.id,p.fieldPos]),g.lineups[g.userSide].map(p=>[p.id,p.fieldPos]));saved.startField(20,10,0,false);for(const runner of saved.field.runners){const p=saved.lineups[saved.side].find(p=>p.id===runner.id);assert.equal(runner.speed,5.5+p.run*.028);}const bid=saved.batter.id;saved.finishBall('single');assert.equal(saved.baseIds[0],bid);
  const h=new NightGame('pennant','standard',()=>{},opts);h.half=userHome?'top':'bottom';h.beginHalf();h.outs=0;h.throwPitch();while(h.phase==='windup')h.update(50);assert.equal(h.pitcherRecord().pitches,1);assert.equal(h.session.thrown,1);const pen=club.pitchers.flatMap((p,i)=>p.role==='SP'?[]:[i]);
  assert(!h.changePitcher(pen[0]));h.prepare();
  for(const [i,p] of club.pitchers.entries()){
   if(p.role==='SP'){assert(!h.changePitcher(i));continue;}
   const previous=h.homePitcherIndex;
   assert(h.changePitcher(i));assert.equal(h.pitcher.id,p.id);assert.equal(h.stamina,100);assert(!h.changePitcher(previous));
  }
  const hr=NightGame.restore(JSON.parse(JSON.stringify(h.snapshot())),()=>{});
  assert.deepEqual(hr.usedPitchers,[0,...pen]);assert.equal(hr.pitcher.id,club.pitchers[pen.at(-1)].id);assert(!hr.changePitcher(0));
 }
 const d=new NightGame('match','standard',()=>{},{homeTeamId:club.id});d.beginHalf();const a=d.lineups.home[0],b=d.lineups.home[1],pos=b.fieldPos;assert(d.swapFieldPosition(a.id,pos));assert.equal(d.fielder(pos,'home').id,a.id);assert(d.fielder(pos,'home').field<=a.field);const old=JSON.parse(JSON.stringify(d.snapshot()));old.schema=3;for(const k of ['removedPlayers','participants','substitutions','pitchingStats','usedCpuPitchers'])delete old.state[k];assert.equal(NightGame.restore(old,()=>{}).bench().length,7);
 const n=new NightGame('pennant','standard',()=>{},{homeTeamId:'foxes',awayTeamId:club.id,userHome:false});n.beginHalf();const previous=n.batter.id;n.walk();n.endAtBat('walk');n.setPhase('result');const reserve=n.bench()[0];assert(n.substitute(reserve.id));assert.equal(n.baseIds[0],previous);n.prepare();assert.equal(n.batter.id,reserve.id);n.setPhase('pitch');assert(!n.substitute(n.bench()[0].id));
}
console.log('PASS: 180 players, PH/count preservation, PR at all bases, batting/defense inheritance, speed/scoring, no re-entry,reliever-only bullpen, pitch counts, both user sides, new/legacy saves.');
