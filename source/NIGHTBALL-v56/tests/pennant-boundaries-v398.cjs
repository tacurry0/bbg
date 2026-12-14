// NightGame + slot integration. Run separately from the multi-year simulation.
// No user profile access. PENNANT_GAME may point to a parallel game's dist/game.js.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),ctx=vm.createContext({console});ctx.window=ctx;
let seed=0x314159;
const next=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
ctx.Math=Object.create(Math);ctx.Math.random=next;
for(const name of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','pennant','npb-postseason','npb-data','npb-rosters','kbo-data','kbo-rosters','game']){
 const file=name==='game'&&process.env.PENNANT_GAME||path.join(root,name+'.js');
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file,timeout:15000});
}
const {NightPennant:N,NightPennantSlots:S,NightGame:G}=ctx,noop=()=>{},clone=x=>JSON.parse(JSON.stringify(x));
for(const innings of [1,3,5,9])for(const mode of ['regular','preseason','interleague']){
 const p=new N('npb-g',1,{innings,scheduleType:'npb143'});p.id='handoff';
 if(mode!=='preseason')p.skipPreseason();
 if(mode==='interleague')while(!p.interleagueActive){assert(p.simulateNext());assert(p.advanceCompleted());}
 const f=p.preseasonActive?p.preseasonFixture:p.activeFixture,rule=p.rulesFor(f);
 const clubs={home:p.clubRoster(f.home),away:p.clubRoster(f.away)};
 const g=new G('pennant','standard',noop,{...rule,homeTeamId:f.home,awayTeamId:f.away,userHome:f.home===p.clubId,clubs,pennantPlan:{mode:'chance',side:'both'},pennantSeed:4242});
 g.leagueFixtureId=f.id;if(f.preseason)g.preseasonGame=true;
 g.beginHalf();p.currentGame=g.snapshot();
 const map=new Map(),store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 assert(S.write(store,p.leagueId,1,p),'game write');
 const restored=S.restore(store,p.leagueId,1);assert(restored,'pennant restore');
 const resumed=G.restore(restored.currentGame,noop,{clubs});
 assert(resumed);assert.equal(resumed.leagueFixtureId,f.id);assert.equal(resumed.totalInnings,innings);assert.equal(resumed.maxInnings,rule.maxInnings);
 assert.equal(resumed.outs,innings===1?2:0);assert(resumed.bases.every(b=>b===(innings===1)));
 assert.equal(resumed.pennantPlan.mode,'chance');
 assert.deepEqual(clone(resumed.pitchingStaff),clone(g.pitchingStaff));
 const corrupt=clone(restored);corrupt.currentGame.state.leagueFixtureId='stale';assert(!N.restore(corrupt));
 console.log('PASS checkpoint',mode,innings,resumed.outs,resumed.bases,Buffer.byteLength(store.getItem(S.key(p.leagueId,1))));
}
// Seven-team leagues can have a bye precisely on the interleague break.
for(const id of ['npb-g','npb-a','npb-v','npb-f']){
 let p=new N(id,2,{innings:3,playoffs:false});p.skipPreseason();
 for(let i=0;i<19;i++){
  p=N.restore(p);assert(p);assert.equal(p.played,i);assert.equal(p.interleagueActive,i>=6&&i<13);
  assert(p.simulateNext());p=N.restore(p);assert(p);if(!p.completed)assert(p.advanceCompleted());
 }
 assert(p.completed);assert.equal(p.played,19);assert(p.standings().every(c=>c.played===19));
 console.log('PASS bye',id,p.played,p.round,p.completed);
}
// Exhaustively score the final two days of 4-club minileagues. Margin-based
// ties are conservative before the final day: no false positive is allowed.
const def={id:'custom-race',name:'Race',gamesPerOpponent:2,clubIds:['foxes','owls','mariners','wolves'],playoffs:false};
let outcomes=0,lights=0,clinched=0,unlit=0,tied=0,relit=0;
const post=(p,f,r)=>p.results[f.id]={...f,homeScore:r===0?1:0,awayScore:r===1?1:0,innings:3};
for(let i=0;i<100;i++){
 const p=new N('foxes',2,{innings:3,maxInnings:3,customLeague:def});p.skipPreseason();assert.equal(p.magic(p.standings()[0].id),null);
 for(const f of p.schedule.slice(0,4).flat())post(p,f,i===0?2:i===1?(f.home==='foxes'?0:f.away==='foxes'?1:2):Math.floor(next()*3));
 p.round=4;const leader=p.standings()[0].id,magic=p.magic(leader);
 if(magic===null)unlit++;else if(!magic)clinched++;else lights++;
 const todo=p.schedule.slice(4).flat(),before={...p.results},prior=p.standings()[0].wins;
 for(let trial=0;trial<81;trial++){
  let n=trial;p.round=4;p.results={...before};let unlitAfter=false;
  for(const [j,f] of todo.entries()){
   post(p,f,n%3);n=Math.floor(n/3);
   if(j===1&&i<40)unlitAfter=p.magic(leader)===null;
  }
  p.round=5;assert(p.completed);const table=p.standings(),winner=p.playoffSeeds()[0].clubId;
  const wins=table.find(r=>r.id===leader).wins-prior;
  if(magic!==null&&wins>=magic)assert.equal(winner,leader,'false clinch '+[i,trial,magic,wins]);
  if(table[1].rank===1)tied++;
  if(unlitAfter&&magic&&winner===leader)relit++;
  assert.equal(p.magic(winner),0);outcomes++;
 }
}
assert(lights&&unlit&&clinched&&tied&&relit);
console.log('PASS race',{outcomes,lights,unlit,clinched,tied,relit});
// Induce a failed roster hook after the first team has changed. Neither
// participant, the selected order, nor the FA points may be left half-applied.
{
 const p=new N('foxes',1,{innings:3,customLeague:def}),other='owls';
 const take=p.clubRoster(p.clubId).batters.at(-1).id,give=p.clubRoster(other).batters.at(-1).id;
 p.order=[take];p.fielding={C:take};p.office={lock:{[take]:true}};let moves=0;
 ctx.NightPennantOffice={onMove(q){q.order=[];q.fielding={};q.office.lock={};if(++moves>=2)throw Error('rollback');}};
 const before=JSON.stringify(p);
 assert(!p.exchange(p.clubId,take,other,give));assert.equal(moves,2);assert.equal(JSON.stringify(p),before);
 const veteran=p.makeVeteran(1,1);
 p.offseason={rounds:1,pickIndex:4,order:def.clubIds,picks:[],fa:{pool:[veteran],signed:[],points:{foxes:100}}};
 const prev=JSON.stringify(p);
 assert(p.draftDone);assert(!p.faSign(veteran.id));assert.equal(moves,3);assert.equal(JSON.stringify(p),prev);
 console.log('PASS rollback: both clubs, roster order, office and FA points');
}
