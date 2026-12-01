const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../dist/game.js','utf8');
const h=new Function('NightPlayers','groundFactors','clamp',source.slice(source.indexOf('const MAGNUS_LIFT'),source.indexOf('const FLY_LEAD'))+'\nreturn {moveBattedBall,contactSpin302,groundFairDecision302,fairPosition,markFair302,fenceCross302,poleContact302};')({wallDistance:()=>100,fenceHeight:()=>3},()=>({roll:1,bounce:1,wet:false}),(x,a,b)=>Math.max(a,Math.min(x,b)));
function fly(speed,launch,spray,spin,wind=0){const a=launch*Math.PI/180,f=Math.max(0,Math.min(1,(launch-12)/30)),l=1-.28*f,b={x:0,y:0,z:1,vx:Math.sin(spray)*speed*Math.cos(a),vy:Math.cos(spray)*speed*Math.cos(a),vz:Math.sin(a)*speed*l,bounces:0,flightRate:1+.53*f,flightLift:l,physicsV302:true,...spin};for(let i=0;i<1600;i++){h.moveBattedBall(b,1/120,wind);if(b.bounces)return b;}throw Error('flight never lands');}
// v303 calibration: no extra lift or center-field carry, but more sideways break.
const center=fly(44,32,0,h.contactSpin302(32,0,1,{side:0,timing:0}));
assert(Math.abs(center.x)<.001&&Math.abs(center.y-109.60)<.15);
const left=fly(44,32,0,{spinBack:2400,spinSide:1500}),right=fly(44,32,0,{spinBack:2400,spinSide:-1500});
assert(Math.abs(left.x+right.x)<.01&&right.x>13&&right.x<14);
const radians=Math.PI/180,angle=b=>Math.atan2(b.x,b.y)/radians;
for(const sign of [-1,1]){
 const launch=32,contact={side:0,timing:.65};
 const hit=deg=>fly(44,launch,sign*deg*radians,h.contactSpin302(launch,sign*deg*radians,.85,contact));
 assert(h.fairPosition(hit(38)),'clearly fair ball stays fair');
 assert(!h.fairPosition(hit(40)),'fair launch can slice foul');
 assert(Math.abs(angle(hit(40)))>45.5);
}
// Controlled near-line sample: vary spray, launch, timing and horizontal miss.
let fouls=0,total=0;
for(let deg=34;deg<45;deg+=.25)for(const launch of [20,25,30,35,40])for(const timing of [.4,.65,.9])for(const side of [-.6,-.3,0,.3,.6]){
 const spray=deg*radians,b=fly(44,launch,spray,h.contactSpin302(launch,spray,.85,{side,timing}));
 total++;if(!h.fairPosition(b))fouls++;
}
assert(fouls/total>.43&&fouls/total<.50,'near-line foul band: '+fouls+'/'+total);
global.window=global;
for(const name of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','game','career-leagues','career-development','career-life','career-extras','squad','career'])vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),{filename:name+'.js'});
function gameFor(mode){const game=new NightGame(mode,'standard',()=>{},{userHome:true,manualRunning:false,park:'tokyo-dome'});game.half='bottom';return game;}
function resolve(game){let steps=0;while(game.phase==='field'&&steps++<4800)game.updateField(1/120);assert(game.field.resolved,'play resolves '+game.mode);return game.hit.kind;}
const oldRandom=Math.random;Math.random=()=>.5;
try{
 for(const mode of ['match','derby'])for(const sign of [-1,1]){
  const near=gameFor(mode);near.startField(44,32,sign*40*radians,false,false,{quality:.85,side:0,timing:.65});
  assert(near.field.ball.spinSide*sign<0);
  assert.equal(near.field.fairStatus,'pending');
  assert.equal(resolve(near),'foul');assert.equal(near.field.fairStatus,'foul');
  const fair=gameFor(mode);fair.startField(44,32,sign*38*radians,false,false,{quality:.85,side:0,timing:.65});
  assert.notEqual(resolve(fair),'foul');assert.equal(fair.field.fairStatus,'fair');
  const recover=gameFor(mode);recover.startField(60,30,sign*.79,false,false,{quality:.9,side:sign,timing:0});
  assert(recover.field.ball.spinSide*sign>0);assert.equal(resolve(recover),'hr');
 }
}finally{Math.random=oldRandom;}
console.log('v303 batted ball curve regression passed ('+fouls+'/'+total+' near-line landing fouls)');
