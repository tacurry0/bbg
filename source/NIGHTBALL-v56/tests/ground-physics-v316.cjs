// Shared live-flight, impact, rolling, and real-board scoring regression.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../dist',name+'.js'),'utf8');
global.window=global;
for(const name of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','festival','derby','real-board','game'])
 vm.runInThisContext(read(name),{filename:name+'.js'});
const source=read('game');
const {moveBattedBall,groundFactors}=new Function('NightPlayers','clamp',
 source.slice(source.indexOf('function fieldSurface'),source.indexOf('function fielderTravel'))+
 source.slice(source.indexOf('const MAGNUS_LIFT'),source.indexOf('const FLY_LEAD'))+
 'return {moveBattedBall,groundFactors};')(NightPlayers,(x,min,max)=>Math.max(min,Math.min(max,x)));
const step=1/120, speed=b=>Math.hypot(b.vx,b.vy), stopped=b=>b.z===0&&b.vz===0&&speed(b)===0;
const surface=name=>({customSpec:{surface:name}});
const grass=surface('natural'),turf=surface('artificial'),dirt=surface('dirt');
const roll=(park,wind=0,wetField=false,dt=step)=>{
 const b={x:0,y:65,z:0,vx:0,vy:15,vz:0,bounces:1,wetField,physicsV302:true};
 let time=0;
 while(!stopped(b)&&time<20){
  const before=speed(b);moveBattedBall(b,dt,wind,park);time+=dt;
  assert(speed(b)<=before+1e-9,'ground velocity never increases');
  assert(!b.z&&!b.vz,'rolling never generates new hops');
 }
 assert(stopped(b),'finite stop');assert.equal(b.bounces,1);
 const end={...b};for(let i=0;i<600;i++)moveBattedBall(b,dt,{x:20,y:25},park);
 assert.deepEqual(b,end,'wind never restarts a stationary ball');
 return {distance:b.y-65,time};
};
const natural=roll(grass),artificial=roll(turf),earth=roll(dirt),wet=roll(grass,0,true);
assert(natural.distance>10&&natural.distance<19,'bounded outfield roll: '+natural.distance);
assert(artificial.distance>natural.distance&&natural.distance>earth.distance);
assert(wet.distance<earth.distance);
assert.deepEqual(roll(grass,{x:8,y:10}),natural);
assert.deepEqual(roll(grass,-9),natural);
assert(Math.abs(roll(grass,0,false,1/60).distance-natural.distance)<.2,'frame-rate stability');
assert(roll({customSpec:{surface:'natural',roll:1.5}}).distance>natural.distance);
assert.equal(groundFactors({theme:'dome'},{x:0,y:70}).roll,groundFactors(turf,{x:0,y:70}).roll);
const impact=(vz,spinBack=0,park=grass)=>{
 const b={x:0,y:65,z:.001,vx:0,vy:25,vz,spinBack,spinSide:0,physicsV302:true,bounces:0};
 assert(moveBattedBall(b,step,0,park));assert.equal(b.bounces,1);assert.equal(b.z,0);
 return b;
};
const low=impact(-2),high=impact(-22);
assert(speed(low)<25&&speed(low)>speed(high)+3,'steeper impact absorbs more speed');
assert(high.vz>low.vz,'steep landing still bounces');
assert(speed(impact(-22,3300))<speed(high),'spin affects momentum loss');
assert(impact(-22,0,turf).vz>impact(-22,0,dirt).vz,'surface-dependent bounce');
for(const b of [low,high]){
 let i=0;while(!stopped(b)&&i++<2400){const before=speed(b);moveBattedBall(b,step,{x:9,y:9},grass);assert(speed(b)<=before+1e-8);}
 assert(stopped(b),'all hops decay to rest');
}
const make=(mode='match',opts={})=>new NightGame(mode,'standard',()=>{},{park:'tokyo-dome',weather:'clear',wind:0,userHome:true,manualRunning:false,...opts});
const ordinary=make(),board=make('match',{realBoard:true}),derby=make('derby'),enhanced=make('derby',{derby:{enhanced:true,mode:'record'}}),festival=make('derby',{derby:{enhanced:true,mode:'record',festival:{kind:'target',seed:'ground316'}}});
for(const g of [ordinary,board,derby,enhanced,festival]){
 g.startField(44,32,.45,false,true,{quality:.9,side:.2,timing:.6});
 assert(g.field.ball.physicsV302&&g.field.ball.realGround);
 assert.equal(g.field.ball.spinSide,ordinary.field.ball.spinSide);
 assert.deepEqual(g.field.landing,ordinary.field.landing,'same calibrated first flight in '+g.mode+(g.realBoard?' board':''));
}
assert(Math.abs(ordinary.field.landing.x)>30,'curved spray');
const resolve=g=>{
 for(let n=0;n<4800&&g.phase==='field';n++)g.updateField(step);
 assert.equal(g.phase,'result','play must finish');assert(g.field.resolved);
};
for(const g of [ordinary,board,derby,enhanced,festival])resolve(g);
assert(board.field.boardResult?.kind);
assert(festival.hit.derbyResult.festival);
for(const mode of ['match','derby']){
 const g=make(mode);g.startField(62,29,0,false,true);resolve(g);assert.equal(g.hit.kind,'hr');
}
// Board's swept target and rest-position scoring operate on common velocity,
// and settle cannot apply a hidden second layer of rolling resistance.
const rolling={x:0,y:102,z:0,vx:0,vy:1.5,vz:0,bounces:1};
const initial={...rolling};assert(!NightRealBoard.settle(rolling));assert.deepEqual(rolling,initial);
const stopBoard=make('match',{realBoard:true});stopBoard.startField(36,10,0,false);Object.assign(stopBoard.field.ball,rolling);
 resolve(stopBoard);assert.equal(stopBoard.field.boardResult.source,'stop');assert.equal(stopBoard.hit.kind,'double');
assert(NightRealBoard.settle(stopBoard.field.ball));
const target=make('match',{realBoard:true});target.startField(36,10,0,false);Object.assign(target.field.ball,{x:-32,y:51,z:.6,vx:0,vy:30,vz:0,bounces:1});
resolve(target);assert.equal(target.field.boardResult.id,'single-left');
assert(!read('stadium3d').includes('#ffbc69'),'no post-landing direction arrow');
console.log('PASS v316: common flight, ground physics, surface/spin/impact, wind-free stops, board target/rest scoring, derby and festival; 15 m/s roll (m):',Object.fromEntries(Object.entries({natural,artificial,earth,wet}).map(([k,v])=>[k,+v.distance.toFixed(2)])));
