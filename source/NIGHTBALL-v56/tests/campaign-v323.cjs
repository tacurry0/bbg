const assert=require('node:assert/strict');
global.window=global;
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pennant','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','franchise','expedition','nightball-lab'])require('../dist/'+f+'.js');
const F=NightFranchise,E=NightExpedition;
for(const team of [NightTeams.all[0],NightTeams.kbo[0],NightTeams.npb[0]]){
 const s=F.create(team.id),l=s.league;
 const payroll=F.contracts(s),p=team.batters[0],wage=s.contracts[p.id].salary;
 assert(payroll>0);assert(F.extend(s,p.id));assert(!F.extend(s,p.id));
 assert(F.farm(s,p.id));assert(!F.activeClub(l,team.id).batters.some(b=>b.id===p.id));
 assert.equal(F.activeClub(l,team.id).startingOrder.length,9);assert(F.farm(s,p.id));assert(F.train(s,p.id));assert(!F.train(s,p.id));assert(F.upgrade(s));assert.equal(F.capacity(s),20000);
 const foreign=F.imports(s)[0].p;assert(F.signImport(s,foreign.id));assert(!F.signImport(s,foreign.id));
 assert(l.clubRoster(team.id).batters.some(p=>p.id===foreign.id));
 const outgoing=team.batters[4],target=F.tradeTargets(s,outgoing.id)[0];assert(target);assert(F.offerTrade(s,outgoing.id,target.p.id));
 assert(l.clubRoster(team.id).batters.some(p=>p.id===target.p.id));assert(!l.clubRoster(team.id).batters.some(p=>p.id===outgoing.id));
 const start=s.cash;
 for(let i=0;i<2;i++){
  while(!l.completed){assert(F.simulate(s));assert(NightPennant.restore(JSON.parse(JSON.stringify(l))));}
  assert.equal(s.ledger.length,l.totalGames);assert(s.homeGames>0);
  if(!i)assert.equal(s.cash,start+s.ledger.reduce((n,r)=>n+r.income-r.expense,0));
  while(!l.draftDone){const d=l.offseason;assert(F.draft(s,d.pool.find(p=>!d.picks.some(k=>k.playerId===p.id)).id));}
  assert(F.signFA(s,l.offseason.fa.pool[0].id));assert(F.nextYear(s));assert.equal(s.years.length,i+1);
  if(s.contracts[p.id])assert.equal(s.contracts[p.id].salary,wage);
 }
}
const team=E.teams()[0],run=E.create(team.id,team.batters[2].id,'pro',[],team.pitchers[2].id,team.batters[5].id);
assert.equal(run.batters[0],team.batters[2].id);assert.equal(run.batters[3],team.batters[5].id);assert.equal(run.pitchers[0],team.pitchers[2].id);
assert(E.enter(run,0));assert(!E.enter(run,1));
const recruit=run.choice.offers[0],db=E.allPlayers(),players=db.get(recruit).velocity?run.pitchers:run.batters;
assert(E.recruit(run,recruit,players[0]));assert(players.includes(recruit));
assert(!E.reachable(run,2));assert(E.enter(run,0));
const clubs=E.matchup(run);assert.equal(clubs.home.batters.length,run.batters.length);
assert(E.finish(run,true,'3 – 2'));assert(!E.finish(run,true,'3 – 2'));
assert(E.take(run,'barrel'));assert.equal(run.cards.barrel,1);
while(run.stage<6){assert(E.enter(run,0));assert(E.finish(run,true,'2 – 0'));assert(E.take(run,'wheels'));}
assert(E.enter(run,0));assert.equal(run.choice.type,'boss');assert(E.finish(run,true,'2 – 1'));
assert.equal(run.status,'cleared');assert.equal(run.history.length,1);
const next=E.create(team.id,team.batters[0].id,'standard',run.history);assert.equal(next.legacy,1);
next.map[0][0].type='rest';next.energy=35;assert(E.enter(next,0));assert(E.take(next,'recover'));assert.equal(next.energy,70);
next.map[1][0].type='event';assert(E.enter(next,0));assert(E.take(next,'coach'));assert.equal(next.energy,55);assert.equal(next.cards.command,1);
assert(E.enter(next,0));assert(E.finish(next,false,'0 – 1'));assert.equal(next.status,'lost');
assert.equal(NightLab.zone(-.9,-.9),0);assert.equal(NightLab.zone(0,0),4);assert.equal(NightLab.zone(1.5,0),9);
const rows=[{type:'fast',count:'0-0',zone:4,kind:'foul',h:0,ab:0,speed:110,distance:62,spray:-18},{type:'fast',count:'0-1',zone:2,kind:'single',h:1,ab:1,speed:122,distance:85,spray:11}];
const g=NightLab.aggregate(rows).get('all');assert.deepEqual([g.n,g.ab,g.h,g.left,g.center,g.speed,g.max],[2,1,1,1,1,232,85]);
console.log('PASS two seasons in three leagues, personnel, salary and receipts, branch locking, rewards, boss, replay and LAB splits.');
