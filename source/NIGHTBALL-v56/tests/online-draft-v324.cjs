const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;global.localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','pennant','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','uniform-editor','custom-teams','real-board','variety','game','squad','dream-teams','random-roster','online-draft'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const D=NightOnlineDraft;
for(const id of NightDream.ids()){
 const club=NightDream.get(id);assert(club.name.endsWith(' オールスター'));assert.equal(club.short,'オールスター');assert.equal(club.logo,'./assets/clubs/all-star.svg');assert.equal(club.scoreMark,null);assert.equal(club.mark,'★');const received=D.receiveClub(id,null,D.dreamWire(club));assert(received);assert.deepEqual(received.batters.map(p=>p.id),club.batters.map(p=>p.id));assert.deepEqual(received.pitchers.map(p=>p.id),club.pitchers.map(p=>p.id));
}
let checkedMascot=false,checkedHuman=false;
for(let i=1;i<=50;i++){
 D.reset();
 const s=D.create('draft-'+i,NightRandomRoster.mulberry32(i),{host:'Alice',guest:'Bob'}),secret={};assert(s,'all positions must have candidates in all four leagues');assert.equal(s.rounds.length,15);assert.equal(new Set(s.rounds.flatMap(r=>r.options.map(o=>o.id))).size,60);
 assert(D.validate(JSON.parse(JSON.stringify(s))));
 let first=null;
 while(!D.complete(s)){
  const index=D.roundIndex(s),opts=D.candidates(s),h=opts[index%4],q=index%3===0?h:opts[(index+1)%4];
  assert(D.submit(s,secret,'host',h.id,index));
  assert.equal(s.picks.length,index*2,'first nomination must not reveal a pick');assert(s.locked.host);assert(!s.locked.guest);
  const snap=D.validate(JSON.parse(JSON.stringify(s)));assert(snap);assert(!Object.hasOwn(snap,'secrets'));
  assert(!D.submit(s,secret,'host',q.id,index));assert(!D.submit(s,secret,'guest',q.id,index+1));
  assert(D.submit(s,secret,'guest',q.id,index,()=>index%2===0?.1:.9));
  if(h.id===q.id){
   const l=s.lottery;assert(l);assert(D.validate(JSON.parse(JSON.stringify(s))));assert.equal(l.first,first===null?s.first:first==='host'?'guest':'host');first=l.first;
   assert.equal(l.winner,null);assert.equal(l.winningTicket,null);
   assert(!D.submit(s,secret,'host',opts[2].id,index));assert(!D.draw(s,secret,l.first==='host'?'guest':'host',0,index));
   const firstTicket=(i+index)%2,secondTicket=1-firstTicket,second=l.first==='host'?'guest':'host';
   assert(D.draw(s,secret,l.first,firstTicket,index));assert.equal(l.winner,null);assert.equal(l.winningTicket,null);
   assert(D.validate(JSON.parse(JSON.stringify(s))));assert(!D.draw(s,secret,second,firstTicket,index));
   assert(D.draw(s,secret,second,secondTicket,index));assert.equal(l.winner,l.choices.host===l.winningTicket?'host':'guest');assert(D.validate(JSON.parse(JSON.stringify(s))));
   const loser=l.winner==='host'?'guest':'host';assert(!D.submit(s,secret,loser,opts[2].id,index));
   assert(D.acknowledge(s,secret,'host',index));assert(!D.acknowledge(s,secret,'host',index));assert(D.validate(JSON.parse(JSON.stringify(s))));
   assert(D.acknowledge(s,secret,'guest',index));assert(s.retry);assert(!s.lottery);assert(D.validate(JSON.parse(JSON.stringify(s))));
   assert(!D.submit(s,secret,loser,h.id,index));assert(D.submit(s,secret,loser,opts.find(c=>c.id!==h.id).id,index));
  }
  assert.equal(s.picks.length,(index+1)*2);assert(D.validate(JSON.parse(JSON.stringify(s))));
 }
 const validated=D.validate(JSON.parse(JSON.stringify(s)));assert(validated);assert.equal(new Set(s.picks).size,30);
 const clubs={};
 for(const side of ['host','guest']){
  const c=D.build(validated,side);clubs[side]=c;assert.equal(c.name,side==='host'?'Alice':'Bob');assert.equal(c.id,D.teamId(side));assert.equal(NightTeams.get(c.id),c);
  assert.equal(c.batters.length,12);assert.equal(c.pitchers.length,3);assert.equal(new Set(c.startingOrder).size,9);assert.equal(Object.keys(c.startingFielding).length,9);
  const config={order:c.startingOrder.slice(),fielding:{...c.startingFielding},pitcher:0};assert.equal(NightSquad.normalize(c,config).length,9);
  for(const p of [...c.batters,...c.pitchers]){
   const source=D.appearance(c,p);assert.equal(source.id,p.draftSourceId);assert(source.batters.some(x=>x.id===p.id)||source.pitchers.some(x=>x.id===p.id));
   assert.deepEqual(D.uniform(c,p,'home',null),validated.kits[source.id].home);
   if(source.customModel==='momonga')checkedMascot=true;else if(!source.customModel)checkedHuman=true;
  }
 }
 const game=new NightGame('match','standard',()=>{},{clubs:{home:clubs.host,away:clubs.guest},onlineMatch:true,innings:3,userHome:true,weather:'clear'});
 assert.equal(game.lineups.home.length,9);assert.equal(game.pitchingStaff.away.length,3);
 assert.equal(game.characterClub(game.side,game.batter).id,game.batter.draftSourceId);
 const damaged=JSON.parse(JSON.stringify(s));damaged.picks[1]=damaged.picks[0];assert.equal(D.validate(damaged),null);
}
assert(checkedMascot&&checkedHuman,'mixed original mascot and human players covered');
const app=read('app.js'),html=read('index.html'),sw=read('sw.js');
for(const s of ['onlineSelectionClubs','onlineDraftStart','onlineDraftPick','draftEnabled','draft-hello','od-abilities','NightOnlineDraft.STAMPS','onlineDraftSelect','onlineDraftConfirm','onlineDraftLotteryAction','onlineDraftScreen'])assert(app.includes(s),s);
for(const f of ['online-draft.js?v=326','online-draft.css?v=326']){assert(html.includes(f));assert(sw.includes(f));}
for(const [src] of Object.values(D.STAMPS))assert(fs.existsSync(__dirname+'/../dist/'+src.slice(2)),src);
// Alternating draw order never forces alternating winners: choose the
// pre-shuffled winning envelope for host in successive contested rounds.
D.reset();const repeated=D.create('same-winner',NightRandomRoster.mulberry32(321)),sec={};
for(let i=0;i<3;i++){
 const opts=D.candidates(repeated),id=opts[0].id;
 assert(D.submit(repeated,sec,'guest',id,i));assert(D.submit(repeated,sec,'host',id,i,()=>.1));
 const l=repeated.lottery,order=l.first==='host'?['host','guest']:['guest','host'];
 assert(D.draw(repeated,sec,order[0],order[0]==='host'?0:1,i));assert.equal(l.winner,null);
 assert(D.draw(repeated,sec,order[1],order[1]==='host'?0:1,i));assert.equal(l.winner,'host');
 assert(D.acknowledge(repeated,sec,'guest',i));assert(D.acknowledge(repeated,sec,'host',i));assert(D.submit(repeated,sec,'guest',opts[1].id,i));
}
assert.equal(repeated.lotteries[0].first,repeated.lotteries[2].first);assert.notEqual(repeated.lotteries[0].first,repeated.lotteries[1].first);
assert.deepEqual(D.metrics({pos:'C',contact:47,power:50,run:52,field:73,arm:81}).map(m=>m.value),['E','D','D','B','A']);
assert.deepEqual(D.metrics({pos:'P',velocity:150,control:80,stamina:60,movement:70}).map(m=>m.value),['150 km/h','A','C','B']);
console.log('PASS v326: 50 full simultaneous drafts, secret fixed winning tickets, manual alternating draw order, result acknowledgements, consecutive same winner, source kits, grade metrics');
