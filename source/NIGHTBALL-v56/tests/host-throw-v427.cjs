const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const name of ['ratings-data','players','pennant','game','play-feel','online-codec','online','match-quality']) vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),{filename:name});
function establish(hostBats=false){
 let throws=0;
 const g=new NightGame('match','standard',(type,data)=>{if(type==='sound'&&data==='throw')throws++;},{userHome:true,remoteSide:'away',onlineMatch:true,qualityMatch:true,controlDefenders:true,weather:'clear',conditionSeed:'host-throw-v427'});
 g.onlineGame=true;g.half=hostBats?'bottom':'top';g.prepare();g.broadcastIntro=null;g.phase='aim';g.weather='clear';g.wind=0;
 g.bases=[true,false,false];g.baseIds=[g.lineups[g.side][5].id,null,null];g.startField(28,0,0,true);
 const f=g.field,p=f.fielders[4];p.x=-13;p.y=36;f.ball.x=p.x;f.ball.y=p.y;f.ball.bounces=1;f.fairStatus='fair';f.foul=false;
 g.secureManualBall(4,false);f.manual.recovery=0;
 return {g,f,throws:()=>throws};
}
const progress=th=>NightGame.fieldThrowPoseProgress?NightGame.fieldThrowPoseProgress(th):Math.min(1,th.t/Math.max(.07,th.release||.28));
for(const remote of [false,true]){
 const {g,f,throws}=establish(remote);const send=(base,power)=>g.commandDefenseBase(base,remote,power);
 assert(send(1,false));g.updateField(.01);assert(f.throw?.pendingPrepare);let before=f.throw;
 for(let i=0;i<12;i++)g.updateField(.01);
 assert(f.throw?.pendingPrepare);const start=progress(f.throw);assert(start>.05);const id=NightOnlineCodec.fieldWire(f).throw.visualThrowId;const accrued=f.throw.t;
 // A second tap charges the throw; this used to delete f.throw and recreate it at t=0.
 assert(send(1,true));assert(f.throw,'host lost the active throw for a frame');assert.equal(f.throw.t,accrued,'host discarded elapsed gather');assert.equal(NightOnlineCodec.fieldWire(f).throw.visualThrowId,id,'same physical throw must keep wire identity');g.updateField(.01);
 assert(progress(f.throw)>=start,'host throwing pose rewound while charging the same throw');
 assert(send(1,false));assert(f.throw.power,'late normal tap canceled charge');
 for(let n=0;n<100&&f.throw?.pendingPrepare;n++){
  const phase=progress(f.throw);g.updateField(.01);if(f.throw)assert(progress(f.throw)>=phase-1e-9);
 }
 assert(f.throw&&!f.throw.pendingPrepare);assert.equal(throws(),1,'only one physical release sound');
 const t=f.throw.t;assert(send(1,true));g.updateField(.01);assert(f.throw.t>t,'duplicate airborne command reset throw');
 console.log('PASS host',remote?'remote defender':'local defender','charge/duplicate, one release');
}

// Automatic host and guest-controlled defense, no taps and irregular
// host frame intervals. A real relay may start a new throw, never rewind
// the same active one, and each stage emits its release once.
for(const remote of [false,true])for(const speed of [1,2])for(const [velocity,launch] of [[23,0],[31,12],[42,26]]){
 const g=new NightGame('match','standard',()=>{},{userHome:true,remoteSide:'away',onlineMatch:true,qualityMatch:true,controlDefenders:true,weather:'clear',conditionSeed:'auto-'+velocity,fieldSpeed:speed});
 g.onlineGame=true;g.half=remote?'bottom':'top';g.prepare();g.broadcastIntro=null;g.phase='aim';g.startField(velocity,launch,.1,true);
 const f=g.field,seen=new Map();let frames=0;
 for(;frames<1200&&g.phase==='field'&&!f.resolved;frames++){
  g.update([13,61,16,42,24][frames%5]);
  const w=NightOnlineCodec.fieldWire(f),th=w.throw;
  if(th){const before=seen.get(th.visualThrowId);if(before!==undefined)assert(progress(th)>=before-1e-9,'automatic same throw rewound');seen.set(th.visualThrowId,progress(th));}
 }
 assert(f.resolved||g.phase==='play-call','automatic play failed to progress');
}
console.log('PASS 12 no-input online host scenarios at 1x/2x and irregular frame intervals');
(async()=>{
 const {bindRunnerMap}=await import('../dist/runner-map.js');
 const {g,f}=establish(false),handlers={},button={dataset:{defenseBase:'1'},classList:{add(){},remove(){}}};
 bindRunnerMap({addEventListener(k,fn){handlers[k]=fn;}},()=>g);
 const event={target:{closest:q=>q==='[data-defense-base]'?button:null},button:0,pointerId:1,isPrimary:true,clientX:5,clientY:8,timeStamp:100,preventDefault(){},stopPropagation(){}};
 handlers.pointerdown(event);handlers.pointerup({...event,timeStamp:150});
 assert.equal(f.manual.defensePower,false);
 handlers.click({...event,detail:0,pointerType:'touch',timeStamp:160});
 assert.equal(f.manual.defensePower,false,'synthesized zero-detail touch click duplicated the input');
 handlers.pointerdown({...event,pointerId:2,timeStamp:230});handlers.pointerup({...event,pointerId:2,timeStamp:280});
 assert.equal(f.manual.defensePower,true,'deliberate second tap still charges');
 console.log('PASS host touch dedupe and deliberate double tap');
})().catch(e=>{console.error(e);process.exitCode=1;});
