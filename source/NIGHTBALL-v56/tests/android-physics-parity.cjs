const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;
const source=fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8');
for(const name of ['ratings-data','players','pennant','game'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../dist',name+'.js'),'utf8'));
for(const id of ['fast','slider','curve']){
 const spec=NightGame.pitchSpec({velocity:148,movement:82,control:70,hand:'R'},id);
 console.log('PHYSICS '+JSON.stringify({id,kmh:spec.speed,break_x:spec.bx,break_y:spec.by}));
}
const h=new Function('NightPlayers','groundFactors','clamp',source.slice(source.indexOf('const MAGNUS_LIFT'),source.indexOf('const FLY_LEAD'))+'\nreturn {moveBattedBall};')({wallDistance:()=>100,fenceHeight:()=>3},()=>({roll:1,bounce:1,wet:false}),(x,a,b)=>Math.max(a,Math.min(x,b)));
for(const launch of [12,22,32,42]){
const a=launch*Math.PI/180,f=Math.max(0,Math.min(1,(launch-12)/30)),l=1-.28*f,b={x:0,y:0,z:1,vx:0,vy:44*Math.cos(a),vz:44*Math.sin(a)*l,bounces:0,flightRate:1+.53*f,flightLift:l,physicsV302:true,spinBack:2200,spinSide:0};
for(let i=0;i<1600&&!b.bounces;i++)h.moveBattedBall(b,1/120,0);
if(!b.bounces)throw Error('no landing');
console.log('PHYSICS '+JSON.stringify({id:'carry_'+launch,metres:Math.hypot(b.x,b.y),exit_kmh:158.4,launch}));
}

const bounce={x:0,y:30,z:0.001,vx:0,vy:20,vz:-8,bounces:0,flightRate:1,flightLift:1,physicsV302:true,spinBack:2200,spinSide:0};
// Isolate impact from first-flight forces by using a negligible step.
h.moveBattedBall(bounce,0.0002,0);
console.log('PHYSICS '+JSON.stringify({id:'bounce',horizontal:bounce.vy,vertical:bounce.vz}));
const roll={x:0,y:30,z:0,vx:0,vy:20,vz:0,bounces:1};
h.moveBattedBall(roll,1/120,0);
console.log('PHYSICS '+JSON.stringify({id:'roll',speed:roll.vy}));

// Diagnostic fixture: same runner rating, same flat throw distance and arm; no cover wait.
const runnerSpeed=new Function(source.match(/const RUNNER_SPEED=rating=>[^;]+;/)[0]+'return RUNNER_SPEED;')();
const speed=runnerSpeed(70);
console.log('PHYSICS '+JSON.stringify({id:'run_first',seconds:27.44/speed}));
console.log('PHYSICS '+JSON.stringify({id:'run_existing',seconds:27.44/speed}));
console.log('PHYSICS '+JSON.stringify({id:'throw_20',seconds:20/32+0.18}));
