const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../dist/game.js','utf8');
const h=new Function('NightPlayers','groundFactors','clamp',source.slice(source.indexOf('const MAGNUS_LIFT'),source.indexOf('const FLY_LEAD'))+'\nreturn {moveBattedBall,contactSpin302,groundFairDecision302,fairPosition,markFair302,fenceCross302,poleContact302};')({wallDistance:()=>100,fenceHeight:()=>3},()=>({roll:1,bounce:1,wet:false}),(x,a,b)=>Math.max(a,Math.min(x,b)));
function fly(speed,launch,spray,spin,wind=0){const a=launch*Math.PI/180,f=Math.max(0,Math.min(1,(launch-12)/30)),l=1-.28*f,b={x:0,y:0,z:1,vx:Math.sin(spray)*speed*Math.cos(a),vy:Math.cos(spray)*speed*Math.cos(a),vz:Math.sin(a)*speed*l,bounces:0,flightRate:1+.53*f,flightLift:l,physicsV302:true,...spin};for(let i=0;i<1600;i++){h.moveBattedBall(b,1/120,wind);if(b.bounces)return b;}throw Error('flight never lands');}
const c=fly(44,32,0,h.contactSpin302(32,0,1,{side:0,timing:0}));
assert(Math.abs(c.x)<.001&&c.y>100&&c.y<118);
const l=fly(44,32,0,{spinBack:2400,spinSide:1500}),r=fly(44,32,0,{spinBack:2400,spinSide:-1500});
assert(l.x<-6&&r.x>6&&Math.abs(l.x+r.x)<.01);
for(const s of [-.76,.76])assert(!h.fairPosition(fly(44,32,s,h.contactSpin302(32,s,.9,{side:0,timing:.65}))));
assert(h.fairPosition(fly(44,32,.80,{spinBack:2200,spinSide:1800,spinAxisX:Math.cos(.8),spinAxisY:-Math.sin(.8)})));
assert(h.contactSpin302(2,0,1,{side:0,timing:0}).spinBack<0);
assert(fly(44,13,0,{spinBack:-1000,spinSide:0}).y<fly(44,13,0,{spinBack:1000,spinSide:0}).y);
assert(fly(44,32,0,{spinBack:2200,spinSide:0},5).y>fly(44,32,0,{spinBack:2200,spinSide:0},0).y);
assert.equal(h.groundFairDecision302({x:5,y:4,z:0,vx:10,vy:10,bounces:1},19.4),null);
assert.equal(h.groundFairDecision302({x:21,y:20,z:0,vx:10,vy:10,bounces:1},19.4),'foul');
assert.equal(h.groundFairDecision302({x:1,y:2,z:0,vx:0,vy:0,bounces:1},19.4),'fair');
const f={fairStatus:'pending',foul:true};h.markFair302(f,'fair');h.markFair302(f,'foul');assert.equal(f.foul,false);
assert(h.poleContact302({}, {x:70,y:70,z:5},{x:72,y:72,z:5}));assert(!h.poleContact302({}, {x:70,y:70,z:2},{x:72,y:72,z:2}));
global.window=global;
for(const name of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','game','career-leagues','career-development','career-life','career-extras','squad','career'])vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),{filename:name+'.js'});
function gameFor(mode){const game=new NightGame(mode,'standard',()=>{},{userHome:true,manualRunning:false,park:'tokyo-dome'});game.half='bottom';return game;}
function resolve(game){let steps=0;while(game.phase==='field'&&steps++<4800)game.updateField(1/120);assert(game.field.resolved,'play resolves '+game.mode);return game.hit.kind;}
const oldRandom=Math.random;Math.random=()=>.5;
try {
 for(const mode of ['match','derby']){
  const game=gameFor(mode);game.startField(44,32,.76,false,false,{quality:.9,side:0,timing:.65});
  assert(game.field.ball.physicsV302);assert(game.field.ball.spinSide<0);assert.equal(game.field.fairStatus,'pending');
  assert.equal(resolve(game),'foul');assert.equal(game.field.fairStatus,'foul');
  const hr=gameFor(mode);hr.startField(60,30,0,false,true,{quality:1,side:0,timing:0});assert.equal(resolve(hr),'hr');
 }
 const match=gameFor('match');match.startField(32,2,0,false,false,{quality:.5,side:0,timing:0});assert(match.field.ball.spinBack<0);assert(resolve(match)!=='foul');
 const fair=gameFor('derby');fair.startField(60,30,.79,false,false,{quality:.9,side:1,timing:0});assert(fair.field.ball.spinSide>0);assert.equal(resolve(fair),'hr');
}finally{Math.random=oldRandom;}
console.log('v302 batted ball physics regression passed');
