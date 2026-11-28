const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const c=vm.createContext({console,performance,structuredClone});c.window=c;
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
for(const n of ['ratings-data','players','pro-parks','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','apbc-candidates','apbc-tournament','festival','derby','game','online-derby'])vm.runInContext(read(n+'.js'),c,{filename:n+'.js'});
const F=c.NightFestival,D=c.NightOnlineDerby,G=c.NightGame;
const create=(kind,form='solo',theme='neon')=>F.create({kind,form,theme,seed:'test-1'});
for(const [kind] of F.modes){
 const f=create(kind),mirror=create(kind);assert.equal(f.total,10);let points=0;
 for(let i=0;i<10;i++){assert.deepEqual(F.pitch(f),F.pitch(mirror));const targets=F.targets(f);const contacts=targets.length?[targets[0].id]:[];const r={kind:'hr',distance:150,contacts};const a=F.record(f,r);const b=F.record(mirror,r);assert.deepEqual(a,b);points+=a.points;}
 assert.equal(f.used,10);assert.equal(f.score,points);assert.equal(F.record(f,{kind:'hr'}),null);
}
const cup=create('target','cup');assert.equal(cup.total,15);assert.equal(new Set(cup.events).size,3);
for(let i=0;i<15;i++)F.record(cup,{kind:'miss',contacts:[0]});assert.equal(cup.score,0);assert.equal(cup.history[14].round,2);
const bingo=create('bingo');const hit=F.record(bingo,{kind:'in-play',contacts:[0,1,2]});assert.equal(hit.bonus,700);
const bowling=create('bowling');const strike=F.record(bowling,{kind:'in-play',contacts:[0,1,2,3,4,5,6,7,8,9]});assert.equal(strike.bonus,1000);
const target=create('target'),p=F.targets(target)[2],contacts=[];F.scan(target,contacts,{x:p.x,y:p.y,z:p.z,bounces:0},0);assert(contacts.includes(p.id));assert(F.record(target,{kind:'in-play',contacts}).points>=500);
const cfg={kind:'target',form:'online',theme:'neon',seed:'wire'},a=D.createTimed({first:1,festival:cfg}),b=D.createTimed({first:1,festival:cfg});
for(const i of [1,0]){
 const turn=a.turn;assert(!D.finishTimed(a,i,turn));
 for(let j=0;j<10;j++){const r={kind:i===1?'hr':'miss',distance:150,contacts:[2,2,999],festival:{points:9999999}};assert(D.recordTimed(a,i,r,turn,j));assert(D.recordTimed(b,i,r,turn,j));assert(!D.recordTimed(a,i,r,turn,j));assert(!D.recordTimed(a,1-i,r,turn,j));}
 assert(!D.recordTimed(a,i,{kind:'hr'},turn,10));assert(D.finishTimed(a,i,turn));assert(D.finishTimed(b,i,turn));
}
assert.equal(a.winner,1);assert.deepEqual(a,b);assert(a.festival[1].score<9999999);
const game=(options={})=>new G('derby','standard',()=>{},{park:'tokyo-dome',crowdAttendance:'full',derby:{enhanced:true,mode:'record',...options}});
const g=game({festival:{kind:'target',seed:'test'}});g.beginHalf();for(let k=0;k<9;k++){g.completePitch('miss');g.prepare();}
assert.equal(g.derby.festival.used,9);g.completePitch('take');g.prepare();assert.equal(g.derbyTransition,'finish');assert.equal(g.derby.festival.used,10);
const f=game({festival:{kind:'target',seed:'test'}});f.beginHalf();f.startField(62,29,0,false,true);for(let k=0;k<1000&&f.phase==='field';k++)f.update(16);
assert.equal(f.derby.festival.used,1);assert(f.hit.derbyResult.festival);assert(f.derby.festival.score>0);assert.equal(f.derby.remaining,120000);
const normal=game();normal.beginHalf();normal.update(50);assert(normal.derby.remaining<120000);assert.equal(normal.derby.festival,null);
console.log('PASS six events, fixed ball budgets, contact validation, bingo/bowling bonuses, two peers, real-physics shot, normal timer');
// Exercise real app protocol functions, including encoded spectator frames, with
// two isolated peers (transport is mocked; the engine is not).
const app=read('app.js'),start=app.indexOf(' // v262: two-minute full turns'),end=app.indexOf(' function hideOnlineGuest()',start);
assert(start>=0&&end>start);
function peer(amHost){
 const cc=vm.createContext({console,performance,structuredClone});cc.window=cc;
 for(const n of ['ratings-data','players','pro-parks','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','apbc-candidates','apbc-tournament','festival','derby','game','online-derby','online-codec'])vm.runInContext(read(n+'.js'),cc);
 const out=[],el={hidden:false,classList:{toggle(){}},textContent:'',style:{}};
 Object.assign(cc,{console,online:{role:amHost?'host':'guest',session:{open:true,send(m){out.push(JSON.parse(JSON.stringify(m)));return true;},canSendState(){return true;}}},game:null,settings:{difficulty:'standard'},modalKind:'',saved:false,lastMode:'',derbyCountdown:-1,NightUniforms:{resolvedKit(){return {};}},closeModal(){},unlockAudio(){},activateGame(){},updateStyle(){},updateUI(){},derbyHud(){},updateDerbyClock(){},derbySpark(){},derbyVictory(g,c,done){done();},sound(){},derbyRecord(){},recordOnlineResult(){},onlineParkDefinition(){return null;},modal(){},modalTitle(){return '';},derbyResultHero(){return '';},derbyStats(){return '';},uiEscape:s=>String(s),refreshCommunityRoom(){},$:()=>el,records:{hr:0,hits:0,maxDistance:0}});
 vm.runInContext(app.slice(start,end),cc);
 cc.onEvent=(t,d)=>{if(t==='hit')cc.onlineDerbyOnHit(d);else if(t==='derby-ball')cc.onlineDerbyRecord(d);else if(t==='derby-online-turn')cc.onlineDerbyEndTurn();};
 const m={contestId:'festival-test',hostClub:'owls',guestClub:'foxes',hostBatter:cc.NightTeams.get('owls').batters[0].id,guestBatter:cc.NightTeams.get('foxes').batters[0].id,first:0,park:'tokyo-dome',difficulty:'standard',festival:{kind:'bingo',form:'cup',theme:'moon',seed:'festival-wire'}};
 cc.setupOnlineDerby(m,amHost);return {cc,out};
}
function transfer(src,dst){while(src.out.length){const m=src.out.shift();if(m.t==='derby-view-v2')dst.cc.onlineDerbyApplyFrame(m);else if(m.t==='derby-ball-v2')dst.cc.onlineDerbyPeerBall(m);else if(m.t==='derby-turn-v2')dst.cc.onlineDerbyPeerTurn(m);}}
const host=peer(true),guest=peer(false);
const h=host.cc,ge=guest.cc;assert(h.onlineDerbyMyTurn());assert(!ge.onlineDerbyMyTurn());
for(let turn=0;turn<2;turn++){
 const src=turn?guest:host,dst=turn?host:guest,active=src.cc,watch=dst.cc;
 for(let i=0;i<15;i++){
  const g=active.game;g.beginHalf();active.onlineDerbyFrame(1000+i*1000);transfer(src,dst);
  assert.equal(watch.online.derbySpectator.phase,'windup');
  if(turn===0&&i===0){g.startField(50,28,0,false,true);active.onlineDerbyFrame(1100);transfer(src,dst);assert.equal(watch.online.derbySpectator.phase,'field');assert(watch.online.derbySpectator.field.festivalTargets);for(let k=0;k<1500&&g.phase==='field';k++)g.update(16);}
  else g.completePitch('miss');
  transfer(src,dst);
  assert.equal(active.online.derbyContest.festival[turn].score,watch.online.derbyContest.festival[turn].score);
  assert.equal(active.online.derbyContest.festival[turn].used,i+1);
 }
 active.game.prepare();transfer(src,dst);if(!turn)assert(ge.onlineDerbyMyTurn()); 
}
assert(h.online.derbyContest.done&&ge.online.derbyContest.done);assert.equal(h.online.derbyContest.winner,ge.online.derbyContest.winner);
console.log('PASS app integration: two real NightGame peers, spectator frame, 15-ball cup and synchronized final score');
