// Run from NIGHTBALL-v56: node tests/pennant-season-v398.cjs [evidenceDir]
// Synthetic in-memory slots only. Optionally pass modules from a parallel checkout.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),evidence=process.argv[2];
const ctx=vm.createContext({console});ctx.window=ctx;
const load=file=>vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file,timeout:15000});
for(const file of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','pennant','npb-postseason','npb-data','npb-rosters','kbo-data','kbo-rosters','game'])load(path.join(root,file+'.js'));
const office=process.env.PENNANT_OFFICE||path.join(root,'pennant-frontoffice.js');
if(fs.existsSync(office))load(office);
const {NightPennant:N,NightPennantSlots:S,NightPennantOffice:O}=ctx;
const clone=x=>JSON.parse(JSON.stringify(x));
const sum=(rows,k)=>rows.reduce((n,r)=>n+(r[k]||0),0);
const mem=()=>{const data=new Map();return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};};
const players=r=>[...r.batters,...r.pitchers];
const baseline=JSON.stringify(N.clubPool());
const annual=(club='npb-g',innings=9)=>new N(club,1,{scheduleType:'npb143',innings});
const audit={office:!!O,roundTrips:0,formats:[],campaigns:[],sizes:[],regular:0,playoff:0};
function restore(p,slot=1){
 const store=mem(),id=p.leagueId,key=S.key(id,slot);
 assert(S.write(store,id,slot,p),'write '+[id,p.season,p.played,p.round,p.postseason?.stage,S.error]);
 const t=S.restore(store,id,slot);
 assert(t,'restore '+[id,p.season,p.played,p.round,p.postseason?.stage]);
 assert.equal(t.played,p.played);assert.equal(t.activeFixture?.id,p.activeFixture?.id);
 assert.deepEqual(clone(t.standings()),clone(p.standings()));assert.deepEqual(clone(t.careerStats),clone(p.careerStats));
 assert.equal(t.preseasonActive,p.preseasonActive);assert.equal(t.draftDone,p.draftDone);
 if(O&&p.office)assert.equal(t.office.cash,p.office.cash);
 audit.roundTrips++;audit.sizes.push(Buffer.byteLength(store.getItem(key),'utf8'));
 return t;
}
assert.throws(()=>annual('npb-a'));assert.throws(()=>annual('npb-v'));
assert.throws(()=>new N('npb-g',25));assert.throws(()=>new N('owls',1,{innings:7}));
assert.throws(()=>new N('owls',1,{innings:5,maxInnings:4}));
assert.equal(annual('npb-f').clubs.length,6);
assert.equal(new N('npb-a',1).clubs.length,7);
assert.equal(new N('npb-v',1).clubs.length,7);
{
 const p=annual();const s=mem();
 assert(!p.completePreseasonGame({homeScore:2,awayScore:1,inning:9,leagueFixtureId:'stale'}));assert.equal(p.preseasonPlayed,0);
 p.controlPlan={mode:'watch'};p.latestHeadline={fixtureId:'first'};
 assert(S.write(s,p.leagueId,1,p));const key=S.key(p.leagueId,1),snapshot=s.getItem(key);
 assert.deepEqual(clone(S.restore(s,p.leagueId,1).controlPlan),p.controlPlan);
 assert.equal(S.restore(s,p.leagueId,1).latestHeadline.fixtureId,'first');
 for(const change of [x=>x.schedule[0][0].id='oops',x=>x.innings=4,x=>x.partnerIds.reverse(),x=>x.round=7,x=>x.interleague=null,x=>x.interleague.index=1]){
  const x=clone(p);change(x);assert(!N.restore(x));assert(!S.write(s,p.leagueId,1,x));assert.equal(s.getItem(key),snapshot);
 }
 assert.equal(S.write(s,p.leagueId,2,p),true);
 s.setItem(key,'not-json');assert(!S.write(s,p.leagueId,1,p));assert.equal(S.error,'unreadable');assert.equal(s.getItem(key),'not-json');
 const good=s.getItem(S.key(p.leagueId,2)),time=p.updatedAt;
 s.setItem=()=>{throw Object.assign(new Error('full'),{name:'QuotaExceededError'});};
 assert(!S.write(s,p.leagueId,2,p));assert.equal(S.error,'quota');assert.equal(s.getItem(S.key(p.leagueId,2)),good);assert.equal(p.updatedAt,time);
}
{
 let p=new N('owls',1);p.skipPreseason();
 while(!p.interleagueActive){assert(p.simulateNext());assert(p.advanceCompleted());}
 assert(p.simulateNext());
 const x=clone(p);for(const r of Object.values(x.interleague.results)){delete r.id;delete r.home;delete r.away;}
 const old=JSON.stringify(x);const t=N.restore(x);
 assert(t.interleagueActive);assert.deepEqual(t.standings(),p.standings());assert.equal(old,JSON.stringify(x));
 Object.values(x.interleague.results)[0].home='not-real';assert(!N.restore(x)?.interleague);
}
{
 const p=annual();p.skipPreseason();
 const a=p.clubId,b='npb-db',x=p.clubRoster(a).batters.at(-1).id,y=p.clubRoster(b).batters.at(-1).id;
 p.managed=true;if(O)O.funds(p);
 p.customPlayers.x={...p.makeRookie(1,0),id:'x',clubId:a};p.injuries.x={clubId:a,fromRound:-1,returnRound:3};
 assert(p.setFarm('x',true));
 assert(p.exchange(a,'x',b,y));assert.equal(p.customPlayers.x.clubId,b);assert.equal(p.injuries.x.clubId,b);assert.equal(p.farmMoves.x,b);
 const prev=JSON.stringify(p);
 assert(!p.exchange(a,'x',b,y));assert(!p.exchange(a,'invalid-player',b,y));assert(!p.exchange(a,'x','invalid-team',x));
 assert.equal(JSON.stringify(p),prev);assert.equal(p.clubRoster(b).batters.filter(q=>q.id==='x').length,1);
 const row=(clubId,h)=>({clubId,name:'Test',pos:'C',h,pa:h+1});
 p.playerStats={[a+'/'+x]:row(a,2),[b+'/'+x]:row(b,4)};
 assert.equal(p.playerSeasonHistory(x)[0].h,6);
 const totals=p.accumulateArchive([{stats:p.playerStats}]);assert.equal(totals[x].h,6);assert.equal(totals[x].seasons,1);
 p.ages[x]=46;assert(p.retirementList().some(q=>q.id===x));
 if(O){p.office.contracts[x].until=5;assert(!p.retirementList().some(q=>q.id===x));}
}
for(const innings of [1,3,5,9]){
 const p=new N('owls',1,{innings,dh:false,maxInnings:innings===1?null:innings+1});
 p.id='format-'+innings;p.skipPreseason();const f=p.fixture,rules=p.rulesFor(f);
 assert.equal(rules.loadedStart,innings===1);
 let draws=0,extras=0,cold=0,relief=0,walkoffs=0,homeSkipped=0,pa=0,runs=0;
 for(let i=0;i<150;i++){
  const fixture={...f,id:f.id+'#'+i},s=p.simulate(fixture);
  const rows=Object.values(s.stats),out=sum(rows.filter(r=>r.clubId===f.home),'outs');
  const visitorOuts=sum(rows.filter(r=>r.clubId===f.away),'outs');
  assert.equal(out,(innings===1?1:3)*s.innings,'no extra out for automatic runners');
  assert.equal(sum(rows,'runs'),s.homeScore+s.awayScore);assert.equal(sum(rows,'rbi'),sum(rows,'runs'));
  assert.equal(sum(rows,'pa'),sum(rows,'ab')+sum(rows,'bb'));assert.equal(sum(rows,'pa'),sum(rows,'h')+sum(rows,'bb')+sum(rows,'outs'));
  assert(s.innings>=innings||s.cold&&innings===9&&s.innings===5);
  if(s.innings>innings)extras++;
  if(s.homeScore===s.awayScore){draws++;assert.equal(s.innings,rules.maxInnings);}
  if(s.cold){cold++;assert.equal(innings,9);}
  if(visitorOuts<out&&s.homeScore>s.awayScore){
   if(out-visitorOuts===(innings===1?1:3))homeSkipped++;else walkoffs++;
  }
  if(rows.filter(r=>r.pitches).length>2)relief++;
  if(innings===9&&!s.cold)assert(rows.some(r=>r.pos==='P'&&r.pa),'non-DH pitcher must bat');
  runs+=sum(rows,'runs');pa+=sum(rows,'pa');
 }
 assert(extras);assert.equal(!!draws,innings!==1);
 if(innings>=3)assert(walkoffs&&homeSkipped);
 if(innings===9)assert(relief>120);
 assert(!p.validScore({homeScore:1,awayScore:1,innings},f));
 audit.formats.push({innings,draws,extras,cold,relief,walkoffs,homeSkipped,runs,pa,games:150});
}
function regular(p,year,save=false){
 let steps=0;
 while(!p.completed){
  assert(++steps<=p.totalGamesAll);
  if(p.allstarDue){const before=JSON.stringify(p.playerStats);p.simAllstar();assert(p.completeAllstar());assert(!p.completeAllstar());assert.equal(JSON.stringify(p.playerStats),before);}
  const f=p.activeFixture;assert(f,'missing fixture');
  assert(p.simulateNext(),'game '+[year,p.played,p.round]);audit.regular++;
  assert.equal(p.played,steps);assert.equal(p.activeResult.id,f.id);
  assert(!p.simulateNext(),'no duplicate settlement');
  if(save&&(steps===1||steps===61||steps===p.totalGamesAll))p=restore(p);
  if(!p.completed)assert(p.advanceCompleted(),'advance '+[year,p.played,p.round]);
 }
 assert.equal(steps,p.totalGamesAll);assert(p.allstarPlayed);
 assert(p.standings().every(c=>c.played===p.totalGamesAll&&c.played===c.wins+c.losses+c.draws&&Number.isFinite(c.pct)));
 assert.equal(p.magic(p.playoffSeeds()[0].clubId),0);
 if(p.interleague)assert(p.interleague.done&&Object.keys(p.interleague.results).length===p.interleague.rounds.flat().length);
 if(p.isNPB){
  const all=[...p.standings(),...p.standings(p.otherLeague)];
  assert(all.every(c=>c.played===p.totalGamesAll));assert.equal(sum(all,'wins'),sum(all,'losses'));assert.equal(sum(all,'for'),sum(all,'against'));
  assert.equal(sum(all,'for'),sum(Object.values(p.playerStats),'runs'));
  assert.equal(sum(all,'for'),sum(Object.values(p.playerStats),'rbi'));
  if(p.scheduleType==='npb143')assert.equal(sum(all,'played'),1716);
 }
 return p;
}
for(const id of ['owls','kbo-ht','npb-a','npb-v','custom']){
 const opt=id==='custom'?{customLeague:{id:'custom-testme',name:'Custom',gamesPerOpponent:1,clubIds:['foxes','owls','npb-g','kbo-nc'],dh:false,playoffs:false}}:{};
 const p=new N(id==='custom'?'owls':id,1,{...opt,innings:3,maxInnings:3});p.id='mini-'+id;
 p.skipPreseason();regular(p,1,true);
 if(id==='custom'){assert(!p.startPlayoffs());assert(!p.interleague);assert(!p.dh);}
}
function run(id,seed,years,innings){
 let p=annual(id,innings);p.id=seed;p.managed=true;
 const log=[],expected={},seasonAppearances={};
 for(let year=1;year<=years;year++){
  assert.equal(p.season,year);assert(p.preseasonActive);assert(!p.faDone);assert(!p.offseason);assert.equal(p.played,0);
  const all=p.calendar(true);assert.equal(all.length,858);assert.equal(new Set(all.map(f=>f.id)).size,858);
  if(evidence&&id==='npb-g'&&year<=2)fs.writeFileSync(path.join(evidence,'year'+year+'.json'),JSON.stringify(all.map(({id,day,home,away})=>({id,day,home,away})))+'\n');
  assert(p.simulateNext());assert.equal(p.played,0);assert.equal(Object.keys(p.playerStats).length,0);
  assert(p.skipPreseason());assert(!p.skipPreseason());p=regular(p,year,true);
  if(O){assert.equal(p.office.seen.length,143);assert(O.onRestore(p));}
  const regularStats=JSON.stringify(p.playerStats);
  const awards=p.seasonAwards();assert(awards.mvp&&awards.bestPitcher);
  const rows=p.standings(),gamesPlayed=p.played;assert.equal(gamesPlayed,143);
  for(const [key,r] of Object.entries(p.playerStats)){
   const pid=key.slice(key.indexOf('/')+1),x=expected[pid]||={pa:0,hr:0,outs:0};for(const k in x)x[k]+=r[k]||0;
   (seasonAppearances[pid]||=new Set()).add(year);
  }
  assert(p.startPlayoffs());assert(!p.startPlayoffs());let n=0;
  while(!p.postseasonCompleted){
   assert(++n<45);assert(p.simulateNext());audit.playoff++;
   if(n===1||p.postseasonCompleted)p=restore(p,2);
   if(!p.postseasonCompleted)assert(p.advanceCompleted());
  }
  assert.equal(JSON.stringify(p.playerStats),regularStats);assert(p.postseason.champion);
  assert(p.beginOffseason());assert(!p.beginOffseason());p=restore(p,3);
  let guard=0;
  while(!p.draftDone){
   assert(++guard<22);
   if(!p.draftCpuPick()){
    const d=p.offseason,q=d.pool.find(q=>!d.picks.some(k=>k.playerId===q.id));
    assert(p.draftUserPick(q.id));
   }
   if(guard===2)p=restore(p,2);
  }
  assert(p.ensureFaMarket());p=restore(p,3);
  if(p.offseason.fa.pool.length)assert(p.faSign(p.offseason.fa.pool[0].id));
  const rank=rows.find(r=>r.id===id).rank,ch=p.postseason.champion,retired=p.retirementList();
  assert(p.faFinish());assert(!p.faFinish());assert(p.startNextSeason());assert(!p.startNextSeason());
  assert.equal(p.seasonHistory.length,year);assert.equal(p.titles.length,year);
  assert.equal(p.seasonHistory.at(-1).champion,ch);assert.equal(p.seasonArchive.length,Math.min(10,year));
  assert(p.seasonHistory[0].awards.mvp);assert.equal(p.seasonHistory[0].table.length,6);
  const seen=new Set(),batters=[],pitchers=[],rating=[];
  for(const c of p.clubs){
   const r=p.clubRoster(c.id);assert(r.batters.length>=12&&r.pitchers.length>=8);assert(r.batters.some(q=>q.pos==='C'));
   assert(r.pitchers.some(q=>q.role==='SP'));assert(p.rosterSafe(c.id,players(r)),c.id+' eligible');
   batters.push(r.batters.length);pitchers.push(r.pitchers.length);
   for(const q of players(r)){assert(!seen.has(q.id),'duplicate '+q.id);seen.add(q.id);assert(!p.departed.includes(q.id));rating.push(q.pos==='P'?q.control:q.contact);}
  }
  for(const r of retired)assert(!seen.has(r.id));
  for(const [pid,x] of Object.entries(expected)){
   const c=p.careerStats[pid];assert(c,pid+' missing');for(const k in x)assert.equal(c[k],x[k],pid+' '+k);assert.equal(c.seasons,seasonAppearances[pid].size);
  }
  if(O){assert.equal(p.office.annual.length,year);assert(O.onRestore(p));assert(O.funds(p).now===p.office.salaryBase);assert(p.office.cash>=0);}
  assert(rating.every(Number.isFinite));assert(rating.filter(n=>n>=99).length<rating.length/3);
  log.push({year,rank,champion:ch,roster:seen.size,retired:retired.length,minBatters:Math.min(...batters),minPitchers:Math.min(...pitchers),career:Object.keys(expected).length,salary:p.office?.salaryBase,cash:p.office?.cash,ratings:[Math.min(...rating),Math.round(rating.reduce((n,r)=>n+r,0)/rating.length),Math.max(...rating)],bytes:Buffer.byteLength(JSON.stringify(p))});
  p=restore(p,1);
  process.stderr.write(seed+' '+year+' '+log.at(-1).bytes+' B\n');
 }
 audit.campaigns.push({seed,id,innings,log});
}
run('npb-g','bbg-2026-a',11,9);
run('npb-f','bbg-2026-b',11,3);
assert.equal(JSON.stringify(N.clubPool()),baseline,'pennant must not mutate registered players');
audit.maxBytes=Math.max(...audit.sizes);delete audit.sizes;
if(evidence)fs.writeFileSync(path.join(evidence,'campaigns.json'),JSON.stringify(audit,null,2)+'\n');
console.log('PASS',JSON.stringify({...audit,campaigns:audit.campaigns.map(c=>[c.id,c.log.length])}));
