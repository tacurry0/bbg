// Local regression: real NightGame updates and snapshots. No score injection
// in the duration sweep; boundary and eligibility cases below are isolated.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const file of ['ratings-data','players','pro-parks','pennant','game','pennant-hub'])
 vm.runInThisContext(fs.readFileSync('dist/'+file+'.js','utf8'),{filename:file});
const noop=()=>{},copy=v=>JSON.parse(JSON.stringify(v));
const fresh=(innings,opts={})=>new NightGame('pennant','standard',noop,{homeTeamId:'owls',awayTeamId:'comets',userHome:false,innings,maxInnings:innings>1?innings+3:null,conditionSeed:'pennant-test',pennantSeed:7491+innings,...opts});
const restore=g=>NightGame.restore(copy(g.snapshot()),noop,{clubs:g.teams});
const verifyHalf=(g,n)=>{
 assert.equal(g.outs,n===1?2:0);
 assert.deepEqual(g.bases,Array(3).fill(n===1));
 if(n===1){assert.equal(new Set(g.baseIds).size,3);assert(g.baseIds.every(id=>g.lineups[g.side].some(b=>b.id===id)));}
 else assert(g.baseIds.every(id=>!id));
};
function run(g,reload=false){
 let k='',stopped=0;const segments=[];
 for(let i=0;i<380000&&g.phase!=='ended';i++){
  if(g.phase==='change'){g.acknowledgeHalf();continue;}
  if(g.pennantPlan?.awaiting){
   assert.notEqual(k,g.pennantPlan.key);
   k=g.pennantPlan.key;
   assert.equal(g.phase,'aim');assert(!g.pitch);
   stopped++;
   if(reload)g=restore(g);
   assert(g.pennantCommand('cpu'));assert(!g.pennantCommand('cpu'));
  }
  if(g.pennantPlan?.live){assert.equal(g.batter.id,g.pennantPlan.id);assert(g.delegatePennantPA());}
  if(reload&&g.phase==='pitch'&&g.pitch.progress>.5&&segments.at(-1)!==g.inning){
   segments.push(g.inning);
   const before=[g.pitch.progress,g.session.thrown,g.pennantRng,g.pitcher.id,g.batter.id,...g.baseIds];
   g=restore(g);
   assert.deepEqual([g.pitch.progress,g.session.thrown,g.pennantRng,g.pitcher.id,g.batter.id,...g.baseIds],before);
  }
  g.update(1000/(g.fastForward?240:60));
 }
 assert.equal(g.phase,'ended',JSON.stringify([g.inning,g.half,g.phase,g.outs,g.next,g.pennantPlan]));
 return {score:[g.awayScore,g.homeScore],inning:g.inning,half:g.half,stopped,box:g.box,pitching:g.pitchingStats,rng:g.pennantRng};
}
for(const innings of [1,3,5,9]){
 const make=()=>fresh(innings,{pennantPlan:{mode:'manager'},dh:innings!==5});
 const g=make();g.beginHalf();verifyHalf(g,innings);
 assert.equal(Object.values(g.box).reduce((a,v)=>a+v.pa,0),0);
 const again=make();again.beginHalf();const original=run(g),resumed=run(again,true);
 assert.deepEqual(resumed,original);
 assert(original.inning>=innings);assert(original.stopped>=2);
 console.log(JSON.stringify({innings,actual:original.inning,half:original.half,score:original.score,PAprompts:original.stopped,snapshot:'identical'}));
}
{
 const g=fresh(3,{pennantPlan:{mode:'chance',side:'pitch'}});g.beginHalf();
 assert(g.fastForward);g.bases[1]=true;g.prepare();assert(g.fastForward,'same turn cannot retrigger');
 const a=fresh(3,{pennantPlan:{mode:'chance',side:'bat'}});a.beginHalf();
 assert(a.fastForward);a.endAtBat('groundout');a.addOut();a.bases[1]=true;a.baseIds[1]=a.lineups.away[8].id;a.prepare();
 assert(a.pennantPlan.live&&!a.fastForward);assert(a.delegatePennantPA());a.prepare();assert(a.fastForward);
 const b=fresh(1,{pennantPlan:{mode:'chance',side:'bat'}});b.beginHalf();assert(b.pennantPlan.live);
 const c=fresh(3,{pennantPlan:{mode:'focus',id:'gone'}});c.beginHalf();assert(c.fastForward&&!c.pennantPlan.live);
 const d=fresh(3,{pennantPlan:{mode:'focus',id:'comets-b1'}});d.beginHalf();assert(d.pennantPlan.live);assert.equal(restore(d).pennantPlan.key,d.pennantPlan.key);
 const pitcher=fresh(3,{userHome:true,pennantPlan:{mode:'focus',id:'op1'}});pitcher.beginHalf();
 assert(pitcher.pennantPlan.live);assert(pitcher.changePitcher(pitcher.pitchingStaff[pitcher.userSide].findIndex(p=>p.role==='RP')));pitcher.endAtBat('groundout');pitcher.addOut();pitcher.prepare();assert(pitcher.fastForward);
}
{
 const g=fresh(5,{pennantPlan:{mode:'manager'},userHome:true,dh:false});
 g.beginHalf();assert.equal(g.lineups.home[8].id,g.pitcher.id);
 assert(g.changePitcher(g.pitchingStaff[g.userSide].findIndex(p=>p.role==='RP')));assert.equal(g.lineups.home[8].id,g.pitcher.id);
 assert(!g.pennantCommand('steal'));assert(!g.pennantCommand('bunt'));
 assert(g.pennantCommand('ibb'));assert(g.bases[0]);assert.equal(g.substitutions.length,1);
 assert.equal(g.basePitcherIds[0],g.pitcher.id);
 for(const cmd of ['steal','bunt']){
  const a=fresh(3,{pennantPlan:{mode:'manager'}});a.beginHalf();
  assert(!a.pennantCommand('ibb'));assert(!a.pennantCommand(cmd));
  a.bases[0]=true;a.baseIds[0]=a.lineups.away[8].id;
  assert(a.pennantCommand(cmd));assert.equal(a.pennantPlan.command,cmd);
  if(cmd==='steal')assert(a.steal);
 }
}
for(const n of [3,5,9]){
 const g=fresh(n,{maxInnings:n,tiebreak:true});g.inning=n;g.half='bottom';g.outs=3;g.changeHalf();assert.equal(g.phase,'ended');assert.equal(g.homeScore,g.awayScore);
 const skip=fresh(n);skip.inning=n;skip.homeScore=1;skip.outs=3;skip.changeHalf();assert.equal(skip.phase,'ended');assert.equal(skip.half,'top');
 const walkoff=fresh(n);walkoff.inning=n;walkoff.half='bottom';walkoff.homeScore=1;walkoff.checkEnd();assert.equal(walkoff.next,'finish');
 const ex=fresh(n,{tiebreak:true});ex.inning=n;ex.half='bottom';ex.outs=3;ex.changeHalf();assert.equal(ex.inning,n+1);verifyHalf(ex,n);
}
console.log('PASS: pennant intervention, PA guard, manager commands, DH, reload, innings, draw, skip, walk-off');

{
 const g=fresh(1,{pennantPlan:{mode:'manager'},userHome:true});
 g.beginHalf();assert(g.pennantPlan.awaiting);
 assert.equal(g.maybeBroadcastCut(),false);
 assert.equal(g.startBroadcastCut('last'),false);
 const i=g.lineups.home.findIndex(q=>!['DH','P','C'].includes(q.fieldPos));
 const old=g.lineups.home[i],incoming=g.bench()[0];
 assert(g.replacePennantFielder(i,incoming.id));
 assert(!g.replacePennantFielder(i,old.id));
 const a=restore(g);assert.equal(a.lineups.home[i].id,incoming.id);
 assert.equal(a.lineups.home[i].fieldPos,old.fieldPos);
 assert(!a.bench().some(q=>q.id===old.id));assert(a.pennantCommand('in'));
 assert.equal(a.defense,'in');a.endAtBat('single');a.prepare();
 assert.notEqual(a.defense,'in');assert(a.pennantPlan.awaiting);
}
{
 const g=fresh(3,{pennantPlan:{mode:'manager'},dh:false});
 g.battingIndex.away=8;g.beginHalf();assert.equal(g.batter.fieldPos,'P');
 const out=g.batter.id,next=g.bench()[0];
 assert(g.substitute(next.id));const a=restore(g);
 assert.equal(a.batter.id,next.id);
 a.outs=3;a.changeHalf();if(a.phase==='change')a.acknowledgeHalf();
 if(a.phase==='intro')a.beginHalf();
 assert(a.defending);assert.notEqual(a.pitcher.id,out);
 assert.equal(a.lineups.away[8].id,a.pitcher.id);
 assert(a.removedPlayers.away.includes(out)&&a.removedPlayers.away.includes(next.id));
}
for(const file of ['npb-postseason','npb-data','npb-rosters','kbo-data','kbo-rosters','league-editor','pennant-frontoffice'])
 vm.runInThisContext(fs.readFileSync('dist/'+file+'.js','utf8'),{filename:file});
const hub=NightPennantHub,slots=NightPennantSlots;
const storage=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,val)=>values.set(key,val),removeItem:key=>values.delete(key)};};
const timers=[],timeout=global.setTimeout;
global.document={hidden:false,getElementById:()=>null};
global.setTimeout=fn=>timers.push(fn);
const tick=()=>{let max=200;while(timers.length){assert(max-->0);timers.shift()();}assert(!hub.busy());};
const opts=(p,store)=>({clubBadge:()=>'',report:()=>'',forecast:f=>p.forecast(f),slot:1,standings:()=>'',otherStandings:()=>'',fixture:()=>'',playoff:()=>'',leagueTabs:()=>'',onSave:()=>slots.write(store,p.leagueId,1,p),render:()=>hub.panel(p,opts(p,store)),visible:()=>true});
const send=(p,o,dataset)=>assert(hub.handle({type:'click',target:{closest:()=>({dataset})}},p,o));
const pick=dataset=>assert(hub.pickerAction({dataset},noop));
for(const [league,club,total] of [['cpbl','comets',15],['npb-central','npb-a',13],['npb-pacific','npb-v',13],['kbo','kbo-hh',15]]){
 hub.initPicker();pick({penInnings:'3'});pick({penLimit:'draw'});
 const p=hub.create(league,club,1),store=storage(),o=opts(p,store);
 assert.equal(p.totalGamesAll,total);assert.equal(p.maxInnings,3);
 assert(p.preseasonActive);assert(o.render().includes('オープン戦'));
 send(p,o,{penTab:'calendar'});send(p,o,{penSim:'one'});tick();
 assert.equal(p.played,0);assert.equal(Object.keys(p.preseason.results).length,1);
 p.skipPreseason();assert(o.render().includes('指定日'));
 send(p,o,{penToday:'1'});send(p,o,{penSim:'one'});send(p,o,{penSim:'one'});tick();
 assert.equal(p.played,1);
 const rows=p.calendar().filter(r=>r.kind==='regular');
 send(p,o,{penDay:rows[1].day});send(p,o,{penSim:'target'});tick();
 assert.equal(p.played,2);
 const back=slots.restore(store,league,1);assert(back);assert.equal(back.played,2);
 assert.equal(back.latestHeadline.id,rows[1].id);
 send(p,o,{penSim:'event'});send(p,o,{penStop:'stop'});tick();assert.equal(p.played,2);
 const prev=store.getItem(slots.key(league,1));store.setItem=()=>{throw Object.assign(new Error('full'),{name:'QuotaExceededError'})};
 assert(!o.onSave());assert.equal(store.getItem(slots.key(league,1)),prev);
 const damaged=storage(),broken='{oops';damaged.setItem(slots.key(league,1),broken);
 assert(!slots.write(damaged,league,1,p));assert.equal(damaged.getItem(slots.key(league,1)),broken);
 console.log(JSON.stringify({league,total,played:p.played,day:back.latestHeadline.day,goal:'one, target, stop',slot:'restore, quota, unreadable'}));
}
{
 hub.initPicker();pick({penInnings:'9'});pick({penSchedule:'npb143'});pick({penStartmode:'chance'});
 const p=hub.create('npb-central','npb-g',4),store=storage(),o=opts(p,store);
 assert.equal(p.totalGamesAll,143);assert.equal(p.maxInnings,12);assert.equal(p.controlPlan.mode,'chance');
 p.skipPreseason();o.render();send(p,o,{penTab:'calendar'});
 send(p,o,{penSim:'card'});tick();assert.equal(p.played,3);
 const r=p.calendar().filter(r=>r.played);
 assert(r.every(v=>(v.home===p.clubId?v.away:v.home)===(r[0].home===p.clubId?r[0].away:r[0].home)));
 assert.equal(slots.restore(store,p.leagueId,1).played,3);
 assert.equal(p.calendar(true).length,858);
}
{
 const p=new NightPennant('npb-a',1);p.skipPreseason();
 for(let i=0;i<20&&!p.completed;i++){
  const f=p.activeFixture,home=f.home===p.clubId;
  assert(p.completeActiveGame({leagueFixtureId:f.id,homeScore:home?1:0,awayScore:home?0:1}));
  if(!p.completed)assert(p.advanceCompleted());
 }
 assert.equal(p.played,13);assert(p.completed);
 const back=NightPennant.restore(copy(p));assert(back);assert(back.startPlayoffs());assert.equal(back.rulesFor().innings,9);
}
global.setTimeout=timeout;
console.log('PASS: manager defense + no re-entry, 4 public leagues, slot recovery, dated fast progression, NPB 143, CS');
