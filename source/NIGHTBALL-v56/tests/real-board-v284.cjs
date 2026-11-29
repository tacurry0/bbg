const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','game','online-codec'])
 vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const B=NightRealBoard,P=B.park();
const at=(a,r,z)=>({x:Math.sin(a)*r,y:Math.cos(a)*r,z});
for(const p of B.panels){
 const a=(p.lo+p.hi)/2,r=NightPlayers.wallDistance(P,a);
 const low=B.contact(at(a,r-1,1),at(a,r+1,1),P,false);
 assert.equal(low.id,p.id);assert.equal(low.kind,p.kind);
 const z=NightPlayers.fenceHeight(P,a)+1;
 assert.equal(B.contact(at(a,r-1,z),at(a,r+1,z),P,false).kind,'hr');
 assert.equal(B.contact(at(a,r-1,z),at(a,r+1,z),P,true).kind,'double');
}
for(const z of B.zones){
 assert.equal(B.stop({x:z.x,y:z.y}).kind,z.kind,z.id);
 for(const a of [-1,1])for(const b of [-1,1]){const x=z.x+a*z.w/2,y=z.y+b*z.d/2;assert(B.fair({x,y}));assert(Math.hypot(x,y)<NightPlayers.wallDistance(P,Math.atan2(x,y)),z.id+' must be fully in play');}
}
assert.equal(B.stop({x:0,y:80}).kind,'groundout');
assert.equal(B.stop({x:30,y:10}).kind,'foul');
for(const t of B.targets){
 const before={x:t.x,y:t.y-t.d-2,z:t.h/2},after={...before,y:t.y+t.d+2};
 assert.equal(B.contact(before,after,P,true).id,t.id);
 assert.equal(B.contact({...before,z:t.h+1},{...after,z:t.h+1},P,true),null);
}
function game(opts={}){const g=new NightGame('match','standard',()=>{},{realBoard:true,userHome:false,innings:3,weather:'clear',...opts});g.prepare();return g;}
function live(g){g.pitch=null;g.startField(38,10,0,false,false);assert.equal(g.field.fielders.length,0);assert.equal(g.field.runners.length,0);assert.equal(g.field.manual,undefined);}
function result(g,id,kind,source='target'){live(g);g.finishBoardBall({id,kind,source,point:{x:0,y:63,z:1}});assert.equal(g.phase,'result');}
{
 const g=game({manualRunning:true,variantRules:{twoOuts:true},wind:8});
 assert.equal(g.outsNeeded,3);assert.equal(g.windNow(),0);assert(!g.manualRunning);assert(!g.stealAvailable);assert(!g.canIntentionalWalk);
 assert.deepEqual(g.pitcher.pitches.map(id=>NightGame.pitchSpec(g.pitcher,id).speed),[140,160,90,110,125,130]);
 assert.equal(NightGame.pitchSpec(g.pitcher,'twoseam').bx,0);
 const batter=g.batter.id;result(g,'single-center','single');assert.deepEqual(g.baseIds,[batter,null,null]);assert.equal(g.awayScore,0);
 g.prepare();const id=g.batter.id;result(g,'ground-center','double','stop');assert.deepEqual(g.baseIds,[null,id,batter]);
 g.prepare();result(g,'wall-4','triple','wall');assert.equal(g.awayScore,2);assert.deepEqual(g.bases,[false,false,true]);
 g.prepare();result(g,'wall-4','hr','over');assert.equal(g.awayScore,4);assert.deepEqual(g.bases,[false,false,false]);
 const copy=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});
 assert(copy.realBoard&&copy.park.realBoard);assert.equal(copy.park.name,P.name);assert.equal(copy.awayScore,4);
}
for(const n of [0,1,2])for(const runner of [false,true]){
 const g=game();g.outs=n;
 if(runner){g.bases=[false,true,false];g.baseIds=[null,g.lineups[g.side][4].id,null];g.basePitcherIds=[null,g.pitcher.id,null];}
 result(g,'wall-2','doubleplay','wall');
 const dp=runner&&n<2;assert.equal(g.outs,n+(dp?2:1));assert.equal(g.field.outcome,dp?'doubleplay':'groundout');assert.equal(g.bases[1],runner&&!dp);
}
{
 const g=game();live(g);Object.assign(g.field.ball,{x:-32,y:51,z:.6,vx:0,vy:30,vz:0,bounces:1});
 for(let i=0;i<120&&g.phase==='field';i++)g.updateField(1/120);
 assert.equal(g.field.boardResult.id,'single-left');assert.equal(g.field.outcome,'single');
}
{
 const g=game();live(g);Object.assign(g.field.ball,{x:0,y:102,z:0,vx:0,vy:1.5,vz:0,bounces:1});
 g.updateField(1/120);assert.equal(g.phase,'field','not decided on first bounce/zone entry');
 for(let i=0;i<300&&g.phase==='field';i++)g.updateField(1/120);
 assert.equal(g.field.boardResult.source,'stop');assert.equal(g.field.outcome,'double');
}
{
 const g=game({boardLocal:true});assert(!g.defending);g.outs=3;g.changeHalf();assert.equal(g.half,'bottom');assert(!g.defending);
}
{
 const g=game({remoteSide:'home',onlineMatch:true});
 const guest=game({clubs:g.teams,userHome:true,remoteSide:'away',onlineMatch:true});guest.mirror=true;
 const app=read('app.js'),a=app.indexOf(' function onlineState(g,o){'),b=app.indexOf(' function onlineTick(g,force=false){',a);
 const ctx=vm.createContext({NightOnlineCodec});vm.runInContext(app.slice(a,b),ctx);
 const o={pitchSeq:1,sync:{epoch:0}};
 const mirror=()=>{const state=structuredClone(ctx.onlineState(g,o));guest.applyMirror(state);guest.mirrorTick(0);};
 live(g);mirror();assert.equal(guest.phase,'field');assert.equal(guest.field.fielders.length,0);
 g.finishBoardBall({id:'ground-center',kind:'double',source:'stop',point:{x:0,y:103,z:0}});
 mirror();assert.equal(guest.phase,'result');assert.equal(guest.field.boardResult.id,'ground-center');assert.deepEqual(guest.bases,g.bases);assert.deepEqual(guest.baseIds,g.baseIds);
 g.prepare();result(g,'wall-4','hr','over');mirror();assert.equal(guest.awayScore,2);assert.equal(guest.awayScore,g.awayScore);assert.equal(guest.hit.kind,'hr');
}
// A range of launch angles, sprays and exit speeds must all reach a verdict.
for(const speed of [12,25,40,51])for(const angle of [-8,8,22,42,61])for(const spray of [-.89,-.42,0,.42,.89]){
 const g=game();g.startField(speed,angle,spray,false);
 for(let n=0;n<6000&&g.phase==='field';n++)g.updateField(1/120);
 assert.equal(g.phase,'result',`unresolved shot ${speed}/${angle}/${spray}`);
 assert(g.field.boardResult);
}
assert(!game().variantRules.twoOuts);assert(!new NightGame('match','standard',()=>{}).realBoard);
console.log('PASS v284 real board: all wall panels, zones, swept target hits, stopping, foul, automatic runners, double plays, restore, local turns, authoritative online mirror.');
