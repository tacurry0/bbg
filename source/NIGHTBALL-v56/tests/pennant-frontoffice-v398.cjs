/* Node regression test. Uses the same NightPennant class and rosters as index.html.
   No browser or storage access. All seasons and offers below are synthetic. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
const dir=process.env.NB_FO_DIST||path.resolve(__dirname,'../dist');
for(const file of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','pennant','npb-postseason','npb-data','npb-rosters','kbo-data','kbo-rosters','game','pennant-frontoffice']){
 require(path.join(dir,file+'.js'));
}
const O=NightPennantOffice,N=NightPennant,clone=p=>JSON.parse(JSON.stringify(p));
const summary={};
let checks=0;
const yes=(x,msg)=>{assert.ok(x,msg);checks++};
function create(club='npb-g',games=1,innings=3,scheduleType='standard'){
 const p=new N(club,games,{innings,scheduleType,playoffs:false});
 p.managed=true;p.id='club-office-testing';p.skipPreseason();O.funds(p);
 return p;
}
function resume(p){
 const q=N.restore(clone(p));
 yes(q,'Save failed to restore');assert.deepEqual(clone(q.office),clone(p.office));return q;
}
const members=(p,id=p.clubId)=>{const c=p.clubRoster(id);return [...c.batters,...c.pitchers]};
const owners=(p,id)=>p.clubs.filter(c=>members(p,c.id).some(q=>q.id===id)).map(c=>c.id);
const ok=(p,cmd,a={})=>{const r=O.act(p,cmd,a);yes(r.ok,cmd+': '+r.text);return r};
const no=(p,cmd,a={})=>yes(!O.act(p,cmd,a).ok,cmd+' unexpectedly succeeded');
const balances=p=>{
 const o=p.office;let n=o.opening;
 for(const r of o.ledger.slice().reverse()){n+=r.amount;assert.equal(r.balance,n);yes(n>=0)}
 assert.equal(n,o.cash);assert.equal(o.opening+o.earned-o.spent,o.cash);
};
function play(p,n=1){
 for(let i=0;i<n&&!p.completed;i++){
  const f=p.activeFixture;
  yes(!p.activeRoundDone&&p.simulateNext(),'simulation not committed');
  const r=p.activeResult;yes(r);const g=p.office.lastGames[0];assert.equal(g.id,f.id);assert.equal(g.homeScore,r.homeScore);assert.equal(g.awayScore,r.awayScore);
  const prev=p.office.cash;O.onGame(p,f,r);assert.equal(p.office.cash,prev);assert.equal(p.office.seen.length,p.played);
  if(!p.completed)yes(p.advanceCompleted(),'could not advance');
 }
}
function finish(p){play(p,p.totalGamesAll);yes(p.completed);assert.equal(p.played,p.totalGamesAll);ok(p,'prepareDraft')}
function drafts(p){ok(p,'draft',{id:'auto'});yes(p.draftDone&&p.faActive);yes(p.offseason.picks.length===new Set(p.offseason.picks.map(q=>q.playerId)).size)}
function next(p){yes(p.startNextSeason());p.skipPreseason();balances(p);return resume(p)}
function tab(p){
 for(const t of ['front','training','news','records']){
  const s=O.render(p,t);yes(s.includes('data-fo-tab="'+t+'"'));yes(!/NaN|undefined|\[object Object\]/.test(s),t+' malformed output');
 }
}
{
 // QA055–057, 061–063, 067. User locks and drills survive autoplay, financial
 // changes happen exactly once and declined contracts do not go through.
 let p=create();
 const mine=members(p),id=mine[0].id,contract=mine[1].id,single=mine[2].id,retire=mine[3].id,missing=mine[20].id;
 p.ages[retire]=p.ages[missing]=45;const bill=O.funds(p).cash,initial=p.office.contracts[id].wage;
 ok(p,'lock',{id});ok(p,'practice',{id,kind:'contact'});ok(p,'coach',{kind:'hit'});no(p,'coach',{kind:'hit'});
 const arm=mine.find(q=>q.velocity&&p.learnablePitches(q.id).length);
 yes(arm);const kind=p.learnablePitches(arm.id)[0];
 ok(p,'farm',{id:arm.id,on:true});ok(p,'pitch',{id:arm.id,kind});no(p,'pitch',{id:arm.id,kind});
 ok(p,'farm',{id:missing,on:true});
 const candidates=Array.from({length:p.clubs.length*2+4},(_,i)=>p.makeRookie(1,i));
 ok(p,'watch',{id:candidates[0].id});ok(p,'scout',{zone:0,position:'all',length:3});
 no(p,'scout',{zone:1,position:'all',length:3});
 assert.equal(p.office.cash,bill-80-34);assert.equal(O.survey(p,candidates[0]).spread,13);
 p=resume(p);
 for(let i=0;i<3;i++){
  play(p);
  if(!p.learnedPitches[arm.id]?.includes(kind)&&p.pitchLearning[arm.id].round!==p.round)ok(p,'pitch',{id:arm.id,kind});
 }
 while(!p.completed&&!p.learnedPitches[arm.id]?.includes(kind)){
  play(p);if(!p.completed&&p.pitchLearning[arm.id].round!==p.round)ok(p,'pitch',{id:arm.id,kind});
 }
 yes(p.learnedPitches[arm.id]?.includes(kind));yes(members(p).find(q=>q.id===arm.id).pitches.includes(kind));
 const narrowed=candidates.filter(q=>O.survey(p,q).spread===4);yes(narrowed.length>0&&narrowed.length<candidates.length);
 yes(O.pending(p));ok(p,'report');yes(!O.pending(p));
 const mod=p.ratingMods[id]?.contact;ok(p,'practice',{id:arm.id,kind:'rest'});finish(p);balances(p);
 assert.equal(p.office.plan[id],'contact');yes(p.office.lock[id]);yes(p.office.development[id]?.gained<=2);assert.equal(p.office.development[arm.id].reason,'rest');
 yes(p.office.ledger.filter(x=>x.amount>0).length>0);
 yes(p.retirementList().some(q=>q.id===retire));yes(!p.office.trained[missing]);yes(O.render(p,'news').includes('今季の出場記録なし'));
 ok(p,'farewell');p=resume(p);no(p,'farewell');no(p,'release',{id,confirm:true});no(p,'contract',{id:retire,wage:150,years:1});
 ok(p,'hold',{id:contract});ok(p,'contract',{id:contract,wage:1,years:1});yes(p.office.holds[contract]);
 ok(p,'contract',{id:contract,wage:150,years:3});ok(p,'contract',{id:single,wage:145,years:1});no(p,'contract',{id:single,wage:155,years:2});
 const release=mine[14].id;ok(p,'release',{id:release,confirm:true});assert.deepEqual(owners(p,release),[]);no(p,'release',{id:release,confirm:true});
 const eligible=p.offseason.pool.slice().sort((a,b)=>p.playerValue(b)-p.playerValue(a))[0];
 const q=resume(p);for(const k of [p,q])ok(k,'draft',{id:eligible.id,lottery:true});assert.deepEqual(p.offseason.picks,q.offseason.picks);
 yes(p.office.pipeline.length>0);assert.equal(p.offseason.pickIndex,p.clubs.length);p=resume(p);drafts(p);tab(p);
 const drafted=p.offseason.picks.find(k=>k.clubId===p.clubId);yes(drafted);yes(p.office.contracts[drafted.playerId]);
 const cash=p.office.cash;summary.club={gateNet:cash-bill,opening:bill,scouted:narrowed.length,lotteries:p.office.pipeline.length,rookie:drafted.playerId,retirementWithNoAppearance:missing,year1Games:p.played,contactBeforeLast:mod};
 p=next(p);yes(p.office.lock[id]);assert.equal(p.office.plan[id],'contact');assert.equal(p.office.contracts[id].wage,initial);
 assert.equal(p.office.contracts[contract].until,4);assert.equal(p.office.contracts[contract].wage,150);assert.equal(p.office.contracts[single].until,2);
 yes(!p.office.contracts[retire]);yes(p.departed.includes(retire));yes(!p.seasonHistory[0].retired.some(q=>q.id===release));
 yes(owners(p,drafted.playerId).includes(p.clubId));yes(O.funds(p).committed>=150);yes(O.funds(p).later>=150);
 tab(p);summary.club.year2=O.funds(p);
}
{
 // Bad/corrupt saves and failed writes must not persist a partial action.
 const p=create(),bad=clone(p);bad.office.cash++;yes(N.restore(bad)===null);
 const c=clone(p);c.office.ledger[0].amount=1;yes(N.restore(c)===null);
 const snapshot=clone(p);
 const el={dataset:{foAct:'coach',foValue:'{"kind":"hit"}'},closest:()=>el};
 let failing=0;yes(O.handle({type:'click',target:el},p,{onSave(){failing++;return false}}));
 assert.deepEqual(clone(p),snapshot);assert.equal(failing,1);
 const money=p.office.cash;p.office.cash=0;no(p,'coach',{kind:'hit'});no(p,'search',{amount:125,position:'P'});assert.equal(p.office.cash,0);p.office.cash=money;
}
{
 // QA058. Choose an actual accepted offer as well as an actual rejection
 // and counter from the clubs' active rosters. Simulate real deadlines.
 let p=create('npb-g',2);
 const team=p.clubs[1].id,op=members(p,team),mine=members(p),deals=[];
 for(const give of mine.slice(0,12))for(const take of op.slice(0,10)){
  const quote=O.tradeQuote(p,team,take.id,give.id);
  if(quote.ok)deals.push(quote);
 }
 const good=deals.sort((a,b)=>b.diff-a.diff)[0],bad=deals.find(x=>x.diff<-2&&x.alt);
 yes(good.diff>=0&&bad);
 ok(p,'trade',bad);no(p,'accept');play(p);yes(O.pending(p));no(p,'accept');ok(p,'withdraw');
 ok(p,'trade',good);play(p,4);yes(!p.office.trade);
 ok(p,'trade',good);p=resume(p);play(p);const net=p.office.cash;
 ok(p,'accept');assert.deepEqual(owners(p,good.get),[p.clubId]);assert.deepEqual(owners(p,good.give),[team]);no(p,'accept');
 assert.equal(p.office.cash,net-good.fee);balances(p);p=resume(p);assert.equal(p.office.moves.filter(x=>x.id===good.give).length,1);
 summary.trade={team,acquired:good.get,released:good.give,fee:good.fee,counter:bad.alt};
}
{
 // QA059. Delayed answers, a raised offer, 8-player protection,
 // transfer rollback, player compensation both ways, cash fallback.
 let p=create();finish(p);drafts(p);const target=p.offseason.fa.pool.find(q=>q.previousClub);yes(target);
 const id=target.id,cost=p.faCost(target),bid={id,amount:cost-8,years:1,role:'bench'};
 const keep=O.protectedList(p,p.clubId)[0];ok(p,'protect',{id:keep});yes(!O.protectedList(p,p.clubId).includes(keep));ok(p,'protect',{id:keep});
 ok(p,'bid',bid);yes(p.office.bid.rivals.length>=1);no(p,'sign',{confirm:true});ok(p,'wait');yes(!p.office.bid.accepted);
 const rival=resume(p);const rivalId=rival.office.bid.rivals[0].club;ok(rival,'declineBid',{confirm:true});assert.deepEqual(owners(rival,id),[rivalId]);
 ok(p,'cancelBid');no(p,'bid',bid);ok(p,'bid',{...bid,amount:cost+7,years:3,role:'first'});p=resume(p);ok(p,'wait');
 yes(p.office.bid.accepted);const comp=p.office.bid.comp;yes(comp&&!O.protectedList(p,p.clubId).includes(comp));
 const before=clone(p);p.transfer=()=>false;no(p,'sign',{confirm:true});delete p.transfer;assert.deepEqual(clone(p),before);
 ok(p,'sign',{confirm:true});no(p,'sign',{confirm:true});
 assert.deepEqual(owners(p,id),[p.clubId]);assert.deepEqual(owners(p,comp),[target.previousClub]);
 assert.equal(p.offseason.fa.points[p.clubId],100-cost-7);assert.equal(p.office.contracts[id].until,4);
 const out=p.clubRoster(p.clubId).batters[1];ok(p,'outgoing',{id:out.id});const dest=p.office.out.to,other=O.eligibleComp(p,dest)[0];
 yes(other);ok(p,'settleOut',{id:other.id,confirm:true});assert.deepEqual(owners(p,other.id),[p.clubId]);assert.deepEqual(owners(p,out.id),[dest]);
 const zero=N.restore(before);ok(zero,'cancelBid');zero.office.terms={};
 for(const q of members(zero))zero.office.lock[q.id]=true;
 ok(zero,'bid',{...bid,amount:cost+7,years:3,role:'first'});ok(zero,'wait');assert.equal(zero.office.bid.comp,null);const bal=zero.office.cash;
 ok(zero,'sign',{confirm:true});assert.equal(zero.office.cash,bal-40);balances(zero);resume(zero);
 const cpbl=create('owls');finish(cpbl);drafts(cpbl);yes(!O.eligibleComp(cpbl,cpbl.clubId).length);
 const c=cpbl.offseason.fa.pool.find(q=>q.previousClub);ok(cpbl,'bid',{id:c.id,amount:cpbl.faCost(c)+7,years:3,role:'first'});ok(cpbl,'wait');
 const balance=cpbl.office.cash;ok(cpbl,'sign',{confirm:true});assert.equal(cpbl.office.cash,balance);
 summary.fa={id,comp,out:out.id,received:other.id,rival:rivalId,cashFallback:40,cpblComp:false};
}
{
 // QA060, QA064: acquired player enters a real game, contributes to stats,
 // and carries his registration across a transfer. Batter K and pitcher
 // hits allowed must never inflate a report's positive contributions.
 let p=create();ok(p,'foreignLimit',{limit:1});ok(p,'search',{position:'RF',amount:195});
 const [q,r]=p.office.market;yes(q&&r);no(p,'import',{id:q.id});ok(p,'import',{id:q.id,confirm:true});
 no(p,'import',{id:q.id,confirm:true});no(p,'import',{id:r.id,confirm:true});
 p=resume(p);assert.equal(members(p).find(v=>v.id===q.id).registration,'foreign');
 const original=p.clubRoster(p.clubId).startingOrder.slice();p.order=[q.id,...original.slice(0,8)];play(p);
 yes(p.playerStats[p.clubId+'/'+q.id]?.pa>0);yes(p.office.trained[q.id].pa>0);no(p,'foreignLimit',{limit:4});
 const to=p.clubs[1].id;yes(p.transfer(p.clubId,q.id,to));assert.deepEqual(owners(p,q.id),[to]);yes(p.playerStats[p.clubId+'/'+q.id]?.pa>0);
 const g=p.office.lastGames[0];yes(O.render(p,'news').includes(g.awayScore+' – '+g.homeScore));balances(p);
 const v=create(),b=v.clubRoster(v.clubId).batters[0],a=v.clubRoster(v.clubId).pitchers[0],f=v.activeFixture;
 O.onGame(v,f,{homeScore:1,awayScore:2},{box:{[b.id]:{pa:1,k:1,h:0}},pitchingStats:{[a.id]:{h:5,k:0,pitches:16}}});
 assert.equal(v.office.lastGames[0].star,null);
 // An inning without giving up a run can make a pitcher the best performer:
 // credit those outs even when no strikeout was recorded.
 const w=create();
 O.onGame(w,w.activeFixture,{homeScore:1,awayScore:0},{box:{},pitchingStats:{[a.id]:{outs:3,k:0,pitches:10,runs:0}}});
 assert.equal(w.office.lastGames[0].star.id,a.id);
 assert.ok(O.render(w,'news').includes('IP 1.0　K 0　R 0'));
 summary.international={id:q.id,position:q.pos,pa:p.playerStats[p.clubId+'/'+q.id].pa,registration:q.registration,to};
}
{
 // QA066 / archive retention beyond the detailed ten-year window.
 let p=create('owls',1,1);const first=p.clubRoster(p.clubId).batters[0].id;
 const appearances={};let minCatchers=100,minPitchers=100,maxGain=0;
 for(let y=1;y<=11;y++){
  finish(p);drafts(p);
  for(const x of Object.values(p.office.development))maxGain=Math.max(maxGain,x.gained);
  for(const x of Object.values(p.aggregateRows(p.playerStats)))appearances[x.pid]=(appearances[x.pid]||0)+x.pa;
  p=next(p);
  for(const t of p.clubs){
   const c=p.clubRoster(t.id);minPitchers=Math.min(minPitchers,c.pitchers.length);
   minCatchers=Math.min(minCatchers,c.batters.filter(b=>b.pos==='C'||b.positions?.includes('C')).length);
  }
 }
 yes(minCatchers>=1&&minPitchers>=5&&maxGain<=2);
 assert.equal(p.seasonHistory.length,11);assert.equal(p.seasonArchive.length,10);assert.equal(p.seasonHistory[0].season,1);assert.equal(p.office.annual.length,11);
 assert.equal(p.careerStats[first].pa,appearances[first]);for(const x of Object.values(p.careerStats))assert.equal(x.pa,appearances[x.pid]);tab(p);
 summary.archives={season:p.season,archive:p.seasonArchive.length,history:p.seasonHistory.length,careerIds:Object.keys(p.careerStats).length,minCatchers,minPitchers,maxGain,rawBytes:Buffer.byteLength(JSON.stringify(p))};
}
console.log(JSON.stringify({checks,summary},null,2));
