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
console.log('PHYSICS '+JSON.stringify({id:'throw_20',seconds:20/32}));

// Compare the actual ordinary catch predicate with the same prescribed approach.
// This isolates catch reach; it does not measure chase AI or animation latency.
const catchProbe=new Function('clamp',source.slice(source.indexOf('const catchReach='),source.indexOf('function catchType('))+source.slice(source.indexOf('function catchType('),source.indexOf('function catchType(')+source.slice(source.indexOf('function catchType(')).indexOf('\n}')+2)+'\nreturn catchType;')((x,a,b)=>Math.max(a,Math.min(x,b)));
let catchSeconds=-1;
for(let frame=0;frame<=240;frame++){const t=frame/120;if(catchProbe({reach:1,catchReach:1},{z:1.5},Math.max(0,10-6*t),false)){catchSeconds=t;break;}}
console.log('PHYSICS '+JSON.stringify({id:'catch_approach',seconds:catchSeconds}));
// Web engine cursor setter, normalized logical range. Not a browser pointer test.
const setter=source.match(/setCursor\(x,y\)\{[^\n]+\}/)[0];
const cursor=new Function('clamp','return ({'+setter+'}).setCursor;')((x,a,b)=>Math.max(a,Math.min(x,b)));
const ctx={};cursor.call(ctx,0.775,-0.775);
console.log('PHYSICS '+JSON.stringify({id:'aim_normalized',x:ctx.cursor.x/1.55,y:ctx.cursor.y/1.55}));

// Stage 4: actual Web pitchAt, neutral pitcher, both hands, six progress samples.
for(const id of ["fast","slider","curve","fork","sinker","change","cutter","shoot","split","vslider","slowcurve","knuckle","twoseam","sweeper","knucklecurve","slurve","powercurve","screw","oneseam","palm","slowball"])for(const hand of ['R','L']){
 const spec=NightGame.pitchSpec({velocity:148,movement:82,control:70,hand},id);
 const bx=spec.bx*(hand==='L'?-1:1),by=spec.by,releaseX=(hand==='L'?1:-1)*.76/.68;
 const flight=NightGame.stretchPitchSpeed(spec.speed),ms=900*148/(flight*(1+Math.max(0,flight-135)*.016));
 for(const u of [0,.25,.5,.75,1,1.24]){
  const point=NightGame.prototype.pitchAt.call({pitch:{...spec,bx,by,releaseX,releaseY:0,targetX:.4,targetY:-.3}},u);
  console.log('PITCH_PARITY '+JSON.stringify({id:id+':'+hand+':'+u.toFixed(2),kmh:spec.speed,rpm:spec.spinRpm,bx,by,ms,x:point.x,y:point.y}));
  console.log('LIVE_PITCH '+JSON.stringify({id:id+':'+hand+':'+u.toFixed(2),kmh:spec.speed,rpm:spec.spinRpm,ms,x:point.x,y:point.y,z:16.7*(1-u),elapsed:u*ms/1000,crossed:u>=1}));
 }
}

// Invoke the actual Web attempt method with a controlled contact context and midpoint RNG.
const spinProbe=new Function('clamp',source.slice(source.indexOf('function contactSpin302('),source.indexOf('function groundFairDecision302('))+'return contactSpin302;')((x,a,b)=>Math.max(a,Math.min(x,b)));
const savedRandom=Math.random;Math.random=()=>.5;
try{
for(const power of [false,true])for(const hand of ['R','L'])for(const offset of [-.8,0,.8])for(const error of [[0,0],[.3,-.4],[-.6,.2]]){
 let hit;
 const ctx={paused:false,derby:null,pitch:{id:'fast',targetX:.2,targetY:0},power,batter:{},difficulty:'standard',battingHand:hand,session:{swings:0,contacts:0,perfect:0},batSize:{rx:.18,ry:.18},bases:[false,false,false],emit(){},notify(){},setPhase(v){throw Error(v)},matchup(){return {power:65}},startField(speed,launch,spray,cpu,perfect,contact){const sp=spinProbe(launch,spray,contact.quality,contact);hit={quality:contact.quality,speed,launch,spray,back:sp.spinBack,side:sp.spinSide}}};
 NightGame.prototype.attempt.call(ctx,{x:.2+error[0]*.25,y:error[1]*.25},power,offset*.185*.93,false);
 console.log('BAT_PARITY '+JSON.stringify({id:(power?'P':'N')+':'+hand+':'+offset.toFixed(1)+':'+error[0].toFixed(1)+':'+error[1].toFixed(1),...hit}));
}
}finally{Math.random=savedRandom;}

for(const rating of [30,70,95])for(const height of [.8,1.5,2.4,3.1])for(const gap of [.5,1,1.5,2])console.log('CATCH_PARITY '+JSON.stringify({id:rating+':'+height.toFixed(1)+':'+gap.toFixed(1),kind:catchProbe({fieldRating:rating,catchReach:.58+rating*.006},{z:height},gap,true)||''}));


// Real Web createPitch: measured speed/gap rules, movement, spin and fatigue.
for(const type of NightGame.TYPES)for(const tired of [0,.5,1])for(const hand of ['R','L']){
 const detail={speed:143,breakScale:1.18,spinScale:1.12,measuredMax:144};
 if(hand==='L')detail.measuredAverage=143;
 const pitcher={id:'fixture-p',velocity:151,movement:hand==='L'?54:96,hand,pitchDetails:{fast:{speed:151},[type.id]:detail},velocityEvidence:{fastMax:152}};
 const g={pitcher,bases:[false,false,false],difficulty:hand==='L'?'pro':'standard',balls:0,strikes:0,side:'away',userSide:'away',defending:false,inMatch:true,customAdj:()=>0,masteryFor:()=>0,pitchFatigue:()=>tired,setPhase:()=>{},emit:()=>{},notify:()=>{}};
 const savedRandom=Math.random;Math.random=()=>.73;
 try{
  NightGame.prototype.createPitch.call(g,type,{x:0,y:0});
  const p=g.pitch;
  console.log('SOURCE_DELIVERY '+JSON.stringify({id:type.id+':'+tired.toFixed(1)+':'+hand,kmh:p.speed,rpm:p.spinRpm,bx:p.bx,by:p.by,ms:p.duration}));
 }finally{Math.random=savedRandom;}
}
