const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const saved=new Map();global.localStorage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','pennant','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','real-board','variety','game','squad','dream-teams','match-presets','online-community'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const leagues={cpbl:NightTeams.all,npb:NightTeams.npb,kbo:NightTeams.kbo,custom:NightTeams.custom};
for(const [g,clubs] of Object.entries(leagues)){
 const d=NightDream.get('dream-'+g);assert(d);assert.equal(d.id,'dream-'+g);
 const bat=new Set(clubs.flatMap(c=>c.batters.map(p=>p.id))),pitch=new Set(clubs.flatMap(c=>c.pitchers.map(p=>p.id)));
 assert(d.batters.every(p=>bat.has(p.id)&&!p.openingPitcherBatter));assert(d.pitchers.every(p=>pitch.has(p.id)));
 assert.equal(new Set(d.startingOrder).size,9);assert.equal(Object.keys(d.startingFielding).length,9);
}
for(const c of [...NightTeams.npb,NightTeams.get(NightCustomTeams.MOMONGA_ID)])assert(!c.batters.find(p=>p.id===c.startingOrder[8])?.openingPitcherBatter,c.id);
assert(NightTeams.get(NightCustomTeams.MOMONGA_ID).batters.every(p=>p.name==='モモンガ'));
for(let n=1;n<=9;n++)assert.equal(new NightGame('match','standard',()=>{},{innings:n}).totalInnings,n);
let ends=0;const make=()=>{const g=new NightGame('match','standard',t=>{if(t==='end')ends++;},{innings:3,userHome:true,onlineMatch:true});g.onlineGame=true;g.awayScore=4;g.homeScore=2;g.inning=3;g.half='bottom';g.outs=3;return g;};
let g=make();g.bases=[true,false,false];g.outs=1;assert.equal(g.situationalDefenseAlignment,'double');g.outs=2;assert.equal(g.situationalDefenseAlignment,'outfield-in');assert(!g.validDefenseAlignment('double'));
g.finish();assert.equal(g.phase,'board-extension');assert(!g.boardTap('away'));for(let i=0;i<7;i++){assert(g.boardTap('home'));g.update(100);}assert.equal(g.boardExtension.stage,'offer');assert.equal(ends,0);
assert(g.boardTap('home'));assert.equal(g.boardExtension.stage,'request');assert(g.boardRespond('away',true));g.update(1200);g.update(1800);assert.equal(g.phase,'change');assert.equal(g.inning,4);assert.deepEqual([g.awayScore,g.homeScore],[4,2]);assert.equal(ends,0);
g=make();g.finish();g.update(4500);assert.equal(g.phase,'ended');assert.equal(ends,1);
const C=NightCommunity,op={id:'abcdefabcdefabcdefab',name:'Friend',rating:1500};const m=C.beginMatch('ABC234',op,true,{rated:true});
const report={innings:3,teams:{home:{line:[1,2,0],batters:[{name:'A',ab:4,h:2,hr:1}],pitchers:[{name:'P',outs:9,k:3,earned:1}]},away:{line:[0,1,0],batters:[],pitchers:[]}}};
const r=C.finishMatch(m,3,1,{report,homeClub:'Home',awayClub:'Away'});assert.equal(r.delta,16);assert.equal(C.profile().rating,1516);assert.equal(C.finishMatch(m,3,1),null);
assert.equal(C.friendRecord(op.id).summary.h,2);assert.equal(C.friendRecord(op.id).summary.k,3);
const unranked=C.beginMatch('ABC234',op,false,{rated:false,mode:'board'});C.finishMatch(unranked,3,1);assert.equal(C.profile().rating,1516);assert.equal(C.friendRecord(op.id).summary.l,1);assert.equal(C.friendRecord(op.id).history.length,2);
const app=read('app.js'),offer=app.slice(app.indexOf("if(['offer','final'].includes(e.stage))"),app.indexOf("else if(e.stage==='request')",app.indexOf("if(['offer','final'].includes(e.stage))")));assert(offer.includes('GAME SET'));assert(!/土下座|延長|btn\(/.test(offer));
assert(/dream-teams\.js\?v=(?:322|32[3-9]|3[3-9]\d|[4-9]\d\d)/.test(read('sw.js')));console.log('PASS v322: four gated dream pools, valid DHs, names, all innings, last-out alignment, hidden gesture, extension and finalization, friend/ratings persistence and idempotence.');
