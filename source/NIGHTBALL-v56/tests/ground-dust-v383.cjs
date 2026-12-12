'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;global.matchMedia=()=>({matches:false});
global.localStorage={getItem:()=>null,setItem(){}};
// Only texture painting is a stand-in. Three.js, the particle pool and the
// complete StadiumVFX.update path below run unchanged, without a GPU.
global.document={createElement:()=>({width:0,height:0,getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
for(const f of ['ratings-data.js','players.js','pennant.js','game.js','play-feel.js'])vm.runInThisContext(fs.readFileSync('dist/'+f,'utf8'),{filename:f});
const clone=value=>JSON.parse(JSON.stringify(value));
function freeze(value){if(value&&typeof value==='object'){Object.freeze(value);for(const v of Object.values(value))freeze(v);}return value;}
const originalRandom=Math.random;
(async()=>{
 const T=await import('../dist/vendor/three.module.min.js'),{StadiumVFX}=await import('../dist/stadium-fx.js');
 const cases=[
  {name:'advance',runner:{x:.3,y:38.5,progress:1.98,command:2,speed:7,slide:{base:2,time:0,returning:false}},direction:[-1,1]},
  {name:'return',runner:{x:19.1,y:19.7,progress:1.02,command:1,speed:7,slide:{base:1,time:0,returning:true}},direction:[1,-1]},
  {name:'turn',runner:{x:10,y:28.8,progress:1.5,command:1,lastRunDirection:-1,speed:7,runTurn:{time:0,from:2,to:1}},direction:[1,-1]},
  {name:'dive',fielder:{x:9,y:45,speed:7,moveX:1,moveY:0,action:{type:'dive',time:0,dx:-3,dy:4}},direction:[-3,4]},
  {name:'stop',fielder:{x:9,y:45,speed:7,moveX:1,moveY:0,action:{type:'stop',time:0,dx:-4,dy:0}},direction:[1,0]},
  {name:'wall',fielder:{x:9,y:45,speed:7,moveX:0,moveY:1,action:{type:'wall',time:0,dx:4,dy:0}},direction:[0,1]}
 ];
 function setup(surface,weather,example,particles=32,wetField=false){
  const renderer={gl:{isSoftwareRenderer:false},scene:new T.Scene(),camera:new T.PerspectiveCamera(),qualityBudget:{particles}};
  const fx=new StadiumVFX(renderer),emitted=[],spawn=fx.spawnDust,random=fx.cosmeticRandom;let samples=0;
  fx.spawnDust=function(...args){emitted.push(args);return spawn.apply(this,args);};
  fx.cosmeticRandom=function(){samples++;return random.call(this);};
  const g=freeze({park:{id:'dust-'+surface,customSpec:{surface},center:122},weather,phase:'field',phaseTime:0,side:'home',inning:1,totalInnings:9,homeScore:0,awayScore:0,
   teams:{home:{id:'owls'},away:{id:'foxes'}},bases:[],baseCoords:clone(NightGame.BASES),
   field:{elapsed:.1,runners:example.runner?[clone(example.runner)]:[],fielders:example.fielder?[clone(example.fielder)]:[],ball:{x:9,y:45,z:.1,wetField},outcome:'groundout',resolved:false}});
  const before=JSON.stringify(g);
  return {fx,g,emitted,samples:()=>samples,before};
 }
 function tick(row,time,field=true){
  Math.random=()=>{throw Error('presentation consumed official/random global RNG');};
  try{row.fx.update(row.g,time,field);assert.equal(JSON.stringify(row.g),row.before,'official state is unchanged');}
  finally{Math.random=originalRandom;}
 }
 const records=new Map();let scenarios=0;
 for(const surface of ['dirt','natural','artificial'])for(const weather of ['clear','rain'])for(const example of cases){
  const row=setup(surface,weather,example);tick(row,100);
  assert.equal(row.emitted.length,1,'one existing emission per eligible body');assert.equal(row.samples(),example.runner?5:2,'private RNG consumption is unchanged');
  const p=row.emitted[0],dir=example.direction;
  assert(p[3]*dir[0]+p[5]*dir[1]>0,'dust follows '+example.name+' body movement, including returning');
  assert(p.every(Number.isFinite));assert(row.fx.dust.length<=32);
  const count=row.emitted.length;tick(row,130);assert.equal(row.emitted.length,count,'retain the 45 ms emission gate');
  records.set([surface,weather,example.name].join('/'),p);scenarios++;
 }
 for(const example of cases){
  for(const surface of ['dirt','natural','artificial']){
   const dry=records.get([surface,'clear',example.name].join('/')),wet=records.get([surface,'rain',example.name].join('/'));
   assert(wet[7]<dry[7]&&wet[8]<dry[8]&&wet[4]<dry[4],'rain reduces size, lifetime and lift for '+example.name);
   assert.notEqual(wet[6],dry[6],'wet ground has its own darker dust tone');
  }
  const dirt=records.get('dirt/clear/'+example.name),grass=records.get('natural/clear/'+example.name),turf=records.get('artificial/clear/'+example.name);
  assert(dirt[7]>grass[7]&&grass[7]>turf[7],'dry soil is stronger than grass/artificial');
  assert(dirt[8]>grass[8]&&grass[8]>turf[8]);assert(dirt[4]>grass[4]&&grass[4]>turf[4]);
 }
 // The recorded wet-ground state also survives independently of the sky.
 const damp=setup('dirt','clear',cases[3],32,true);tick(damp,100);
 assert.deepEqual(damp.emitted[0],records.get('dirt/rain/dive'));

 // Exercise the real rolling pool and actual update, including zero budget.
 for(const budget of [0,2,12,32,60,96]){
  const row=setup('dirt','clear',cases[3],budget);row.g=freeze({...row.g,field:{...row.g.field,fielders:Array.from({length:110},(_,i)=>({...cases[3].fielder,x:9+i*.01}))}});row.before=JSON.stringify(row.g);
  tick(row,100);assert.equal(row.samples(),220);assert.equal(row.emitted.length,110);
  assert.equal(row.fx.dust.length,Math.min(110,budget));assert.equal(row.fx.dustMesh.count,Math.min(110,budget));
 }

 // No new emissions while field mode is absent: existing particles fall,
 // stop at the visual ground and disappear within their original short cap.
 const heights=[];
 for(const hz of [30,60,120]){
  const row=setup('dirt','clear',{});row.fx.lastParkId=row.g.park.id;row.fx.lastTimeSec=0;
  row.fx.spawnDust(10,2,45,1,.2,0,0xd7ad84,.4,.55);const initial=row.fx.dust[0];
  for(let i=1;i<=Math.round(hz*.2);i++)tick(row,i*1000/hz,false);
  assert(initial.vy<0&&initial.y<2,'gravity turns the plume down');heights.push(initial.y);
  const frozen=clone(initial);tick(row,200,false);assert.deepEqual(initial,frozen,'same simulation time pauses dust');
  for(let i=Math.round(hz*.2)+1;i<=hz;i++)tick(row,i*1000/hz,false);
  assert.equal(row.fx.dust.length,0);assert.equal(row.fx.dustMesh.count,0);
 }
 assert(Math.max(...heights)-Math.min(...heights)<.015,'30/60/120 Hz dust travel remains stable');
 const ground=setup('dirt','clear',{});ground.fx.lastParkId=ground.g.park.id;ground.fx.lastTimeSec=0;
 ground.fx.spawnDust(10,.052,30,0,-.4,0,0xd7ad84,.4,.55);tick(ground,16,false);assert.equal(ground.fx.dust.length,0,'no sinking dust plane below the ground');
 console.log(`PASS v383 ground dust: ${scenarios} actual VFX update cases; advance/return/turn/dive/stop/wall direction; soil/grass/artificial × dry/rain; recorded wetness; 6 pool budgets; gravity, ground, lifetime, 30/60/120 Hz and pause; no official state or RNG changes.`);
})().catch(error=>{Math.random=originalRandom;console.error(error);process.exitCode=1;});
