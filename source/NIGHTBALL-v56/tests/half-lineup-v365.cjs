const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');
global.window=global;
for(const p of ['ratings-data.js','players.js','pennant.js','match-intro.js','starting-lineup.js','game.js'])vm.runInThisContext(read(p),{filename:p});
const I=NightIntro,S=NightStartingLineup;
const newGame=()=>{const g=new NightGame('match','standard',()=>{},{userHome:true,weather:'clear',innings:9});g.batStylePause=true;return g;};
const g=newGame(),positions=NightGame.positions(g.park);
for(const half of ['top','bottom']){
 g.half=half;
 // Exercise the real entry + scoreboard combination in both roles.
 for(let i=0;i<1000;i++){
  g.conditionSeed='arrival-'+i;
  const styles=I.plan(g).scenes.filter(s=>s.kind==='lineup').map(s=>s.lineupStyle);
  if(styles.join('/')==='8/3')break;
 }
 const before=JSON.stringify(g.snapshot()),plan=I.plan(g),field=half==='top'?'home':'away',bat=field==='home'?'away':'home',scenes=plan.scenes.filter(s=>s.kind==='lineup');
 assert.equal(plan.duration,half==='top'?34200:29000);
 assert.equal(scenes[0].start,half==='top'?5200:0);assert(!plan.scenes.some(s=>s.kind.endsWith('-pitcher')||s.kind==='detail'),'no duplicate pitcher introduction');
 assert.deepEqual(scenes.map(s=>[s.lineupSide,s.lineupStyle,s.lineupRole]),[[field,8,'defense'],[bat,3,'attack']]);
 assert(!plan.scenes.some(s=>s.kind==='entrance'),'no duplicate generic dugout shot');
 const mirror={conditionSeed:g.conditionSeed,park:g.park,teams:g.teams,inning:g.inning,half,mirror:true,userSide:'away'};
 assert.deepEqual(plan,I.plan(mirror),'host/guest plan is side-independent');
 const defenseFrame=I.frame({...g,phaseTime:scenes[0].start+1}),sel=S.selection(defenseFrame),rows=S.roster(g,sel.side,sel.role);
 assert.equal(sel.side,field);assert.equal(sel.style,'3d-entrance');assert.equal(scenes[0].end-scenes[0].start,20000);assert.equal(rows.length,9);assert(!rows.some(r=>r.pos==='DH'));
 assert.equal(rows.filter(r=>r.pos==='P').length,1);assert.equal(rows.find(r=>r.pos==='P').player.id,g.introStarter(field).id);
 const bounds=S.groupBounds(sel,rows),singles=[],motions=new Set();
 assert(bounds.every(([a,b])=>Math.abs(b-a-1/9)<1e-9),'equal infield/outfield durations');
 for(let i=0;i<bounds.length;i++){
  const q={...sel,elapsed:(bounds[i][0]+bounds[i][1])/2},members=S.membersFor(rows,q),overview=S.entryOverview(q,rows),actors=S.formation(rows,q,false,true,false,positions,g.park);
  assert.equal(S.groupFor(q,rows),i);
  assert.equal(overview,'','no defensive overview after individual entries');
   assert.equal(members.length,1);singles.push(members[0]);
   const at=u=>S.formation(rows,{...sel,elapsed:bounds[i][0]+(bounds[i][1]-bounds[i][0])*u},false,true,false,positions,g.park)[0];
   const first=at(.05),middle=at(.55),last=at(.97),target=positions.find(p=>p[0]===last.row.pos);
   assert.equal(first.entry.segment,'arrival');assert.equal(middle.entry.segment,'arrival');assert.equal(last.entry.segment,'arrival');
   assert.deepEqual(first.entry.from,middle.entry.from);assert.deepEqual(first.entry.from,last.entry.from);
   assert.deepEqual(first.entry.to,last.entry.to);
   assert.equal(first.entry.motion,last.entry.motion);motions.add(last.entry.motion);
   assert.equal(first.entry.poseProgress,0);assert(last.entry.poseProgress>.8);
   assert(Math.hypot(first.x-target[1],first.z-target[2])<=4.000001,'begin near the actual position');
   assert.deepEqual(middle.entry.to,target.slice(1),'individual route must end at its actual defensive position');
   assert.deepEqual([last.x,last.z],target.slice(1),'individual cut must reach the real position');
   assert(!last.run);assert(Math.hypot(...first.entry.to.map((v,j)=>v-first.entry.from[j]))<=8.000001);
   assert(Math.hypot(...middle.entry.to.map((v,j)=>v-middle.entry.from[j]))<=8.000001);
   assert(middle.entry.dx*(target[1]-middle.entry.from[0])+middle.entry.dz*(target[2]-middle.entry.from[1])>0);assert.equal(middle.angle,middle.entry.facing);
  assert.equal(actors.length,1);
 }
 const endpoints=bounds.map(([a,b])=>{const r=S.formation(rows,{...sel,elapsed:a+(b-a)*.97},false,true,false,positions,g.park)[0];return r.x+'/'+r.z;});
 assert.equal(new Set(endpoints).size,9,'every player must finish at a distinct position');
 assert(motions.size>=8,'at least eight different arrival patterns per team');
 for(const motion of ['pitch-windup','catcher-set','fly-catch'])assert(motions.has(motion),'missing position-specific motion: '+motion);
 assert(['ground-ball','first-stretch','quick-throw'].some(id=>motions.has(id)));
 assert.equal(scenes[1].end-scenes[1].start,7000);
 assert.equal(new Set(singles).size,9);assert.equal(bounds.length,9);assert.equal(S.membersFor(rows,{...sel,elapsed:0}).length,1);assert.equal(S.entryOverview({...sel,elapsed:0},rows),'');
 const attack=S.selection(I.frame({...g,phaseTime:scenes[1].start+1})),batters=S.roster(g,attack.side,attack.role);
 assert.equal(attack.style,'scoreboard');assert.equal(attack.side,bat);assert.deepEqual(batters.map(r=>r.player.id),g.lineups[bat].slice(0,9).map(p=>p.id));
 assert.deepEqual(batters.map(r=>r.order),[1,2,3,4,5,6,7,8,9]);assert.deepEqual(S.scoreboardReveal(0,9),{visible:1,highlight:0});assert.deepEqual(S.scoreboardReveal(.3,9),{visible:4,highlight:3});assert.deepEqual(S.scoreboardReveal(.799,9),{visible:8,highlight:7});assert.deepEqual(S.scoreboardReveal(.8,9),{visible:9,highlight:-1});assert.deepEqual(S.scoreboardReveal(1,9),{visible:9,highlight:-1});
 assert.equal(S.entryOverview({...sel,elapsed:.999999},rows),'');assert.equal(S.membersFor(rows,{...sel,elapsed:.999999}).length,1);assert.equal(I.frame({...g,phaseTime:scenes[0].end}).lineupRole,'attack');
 assert.equal(JSON.stringify(g.snapshot()),before,'presentation may not mutate match');
}
assert.equal(S.selection({lineupStyle:8,progress:.1}).style,'3d-entrance');
assert.equal(S.selection({lineupStyle:8,progress:.6}).style,'3d-entrance');
const a=newGame();a.phase='intro';a.phaseTime=0;assert(a.broadcastIntro);assert(a.skipIntro());assert.equal(a.phase,'aim');
a.awayScore=2;a.away[0]=2;a.outs=3;a.changeHalf();assert.equal(a.phase,'change');assert.equal(a.inning,1);assert.equal(a.half,'bottom');assert(I.canHalfIntro(a));
let seeds=0;a.seedHalf=()=>{seeds++;};
assert(a.acknowledgeHalf());assert.equal(a.phase,'intro');assert(a.broadcastIntro);assert.equal(a.introDuration,I.plan(a).duration);assert.equal(a.awayScore,2);assert(!a.acknowledgeHalf());
assert(!a.skipIntro.call({...a,mirror:true,broadcastIntro:true}));a.phaseTime=1000;
assert(a.skipIntro());assert.equal(a.phase,'aim');assert.equal(a.halfBreak,null);assert.equal(seeds,0);assert.equal(a.awayScore,2);
a.outs=3;a.changeHalf();assert.equal(a.inning,2);assert(!I.canHalfIntro(a));assert(a.acknowledgeHalf());assert.equal(a.phase,'aim');
const fast=newGame();fast.phase='aim';fast.outs=3;fast.changeHalf();fast.fastForward=true;assert(!I.canHalfIntro(fast));assert(fast.acknowledgeHalf());assert.notEqual(fast.phase,'intro');
const saved=newGame();saved.phase='aim';saved.outs=3;saved.changeHalf();assert(saved.acknowledgeHalf());saved.phaseTime=1234;
const state=saved.snapshot().state;assert.equal(state.phase,'intro');assert.equal(state.halfBreak.half,'top');assert.equal(state.phaseTime,1234);
const resumed=NightGame.restore(JSON.parse(JSON.stringify(saved.snapshot())),()=>{});assert(resumed);assert.equal(resumed.phaseTime,1234);let again=0;resumed.seedHalf=()=>{again++};assert(resumed.skipIntro());assert.equal(again,0);assert.equal(resumed.phase,'aim');
const timed=newGame();timed.phaseTime=timed.introDuration-1;timed.update(10);assert.equal(timed.phase,'aim');timed.outs=3;timed.changeHalf();assert(timed.acknowledgeHalf());timed.phaseTime=timed.introDuration-1;timed.update(10);assert.equal(timed.phase,'aim');assert.equal(timed.half,'bottom');
const app=read('app.js');assert(!app.includes("$('match-intro').addEventListener('click',skipMatchIntro)"));assert(app.includes("querySelector('.mi-top button').addEventListener('click',e=>{e.stopPropagation();skipMatchIntro();})"));assert(app.includes('m.halfKey===NightIntro.halfKey(g)'));
console.log('PASS v365: actual home/away defensive and batting rosters, weighted cuts, no DH in defense, nine-order scoreboard, deterministic online plans, first-bottom transition, skip, fast-forward and persisted break marker');

const aHome=I.plan({...g,half:'top'}).scenes.filter(s=>s.kind==='lineup'),aAway=I.plan({...g,half:'bottom'}).scenes.filter(s=>s.kind==='lineup');
for(let i=0;i<2;i++){
 assert.equal(aHome[i].lineupRole,aAway[i].lineupRole);
 assert.notEqual(aHome[i].lineupStyle,aAway[i].lineupStyle);
}
console.log('PASS v420: different batting and defensive presentations across halves');
