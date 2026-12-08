const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;global.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','pennant','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','game','squad','dream-teams','random-roster','online-draft'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const D=NightOnlineDraft;
for(const id of NightDream.ids()){
 const club=NightDream.get(id),received=D.receiveClub(id,null,D.dreamWire(club));assert(received);assert.deepEqual(received.batters.map(p=>p.id),club.batters.map(p=>p.id));assert.deepEqual(received.pitchers.map(p=>p.id),club.pitchers.map(p=>p.id));
}
for(let i=1;i<=50;i++){
 const s=D.create('draft-'+i,NightRandomRoster.mulberry32(i));assert(s,'all positions must have candidates in all four leagues');assert.equal(s.rounds.length,15);assert.equal(new Set(s.rounds.flatMap(r=>r.options.map(o=>o.id))).size,60);
 assert(D.validate(JSON.parse(JSON.stringify(s))));
 while(!D.complete(s)){
  const side=D.turn(s),candidate=D.candidates(s).find(o=>!o.taken);
  assert(!D.pick(s,side==='host'?'guest':'host',candidate.id));
  assert(!D.pick(s,side,candidate.id,s.picks.length+1));
  assert(D.pick(s,side,candidate.id));
  assert(!D.pick(s,D.turn(s),candidate.id));
 }
 const validated=D.validate(JSON.parse(JSON.stringify(s)));assert(validated);assert.equal(new Set(s.picks).size,30);
 for(const side of ['host','guest']){
  const c=D.build(validated,side,NightTeams.all[0]);assert.equal(c.batters.length,12);assert.equal(c.pitchers.length,3);assert.equal(new Set(c.startingOrder).size,9);assert.equal(Object.keys(c.startingFielding).length,9);
  const config={order:c.startingOrder.slice(),fielding:{...c.startingFielding},pitcher:0};assert.equal(NightSquad.normalize(c,config).length,9);
 }
 const damaged=JSON.parse(JSON.stringify(s));damaged.picks[1]=damaged.picks[0];assert.equal(D.validate(damaged),null);
}
const app=read('app.js'),html=read('index.html'),sw=read('sw.js');
for(const s of ['onlineSelectionClubs','onlineDraftStart','onlineDraftPick','draftEnabled','dreamDefs','NightOnlineDraft.STAMPS'])assert(app.includes(s),s);
for(const f of ['online-draft.js?v=324','online-draft.css?v=324']){assert(html.includes(f));assert(sw.includes(f));}
for(const [src] of Object.values(D.STAMPS))assert(fs.existsSync(__dirname+'/../dist/'+src.slice(2)),src);
console.log('PASS v324: all league dreams, 50 deterministic drafts, 30 exclusive picks, legal 12+3 rosters, wire validation and stamp assets');
