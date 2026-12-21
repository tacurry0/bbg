'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const name of ['ratings-data','players','pennant','game','play-feel','online-codec']){
 vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8'),{filename:name+'.js'});
}
function game(){
 const g=new NightGame('match','standard',()=>{},{park:'night',qualityMatch:true,userHome:true,controlDefenders:true,weather:'clear',conditionSeed:'defense-control-v304'});
 g.half='top';g.phase='aim';g.weather='clear';g.wind=0;g.startBlocked=false;
 return g;
}
const random=Math.random;Math.random=()=>.5;
(async()=>{
 const g=game();
 for(const [effort,repeats] of [[true,0],[true,1],[true,2],[true,3],[true,3],[false,0],[true,0]]){
  g.phase='aim';if(effort)assert(g.toggleEffort());
  assert(g.throwPitch());assert.equal(g.pitch.effortRepeats,repeats);g.recordDelivery();
 }
 const play=(speed,angle,deep,move,delay)=>{
  const g=game();if(deep)assert(g.setDefenseAlignment('deep'));
  g.startField(speed,angle,0,true);
  const f=g.field;
  for(let i=0;i<1200&&g.phase==='field'&&!f.manual.secured&&!f.resolved&&!f.overFence;i++){
   if(move&&f.elapsed>=delay&&!f.catchMove){
    assert.equal(g.catchOption,move);assert(g.commandCatch(move));assert(!g.commandCatch(move));
   }
   g.updateField(1/120);
  }
  return f;
 };
 const robbed=play(47.32,42,true,'robbery',2.71);
 assert(robbed.manual.fly&&robbed.greatPlay?.type==='robbery');
 assert(play(47.32,42,true,null).overFence);
 assert(play(47.32,42,true,'robbery',1).overFence);
 assert(play(23,12,false,'dive',.65).catchMove.caught);
 const guest=game();guest.startField(23,12,0,true);assert.equal(guest.catchOption,null);assert(!guest.commandCatch('dive'));
 for(let n=0;n<36;n++)guest.updateField(1/120);
 guest.mirror=true;guest._mirrorFseq=17;
 let input;guest.mirrorSend=m=>{input=m;return true;};
 assert(guest.commandCatch('dive'));assert.equal(input.fsq,17);assert(!guest.commandCatch('dive'));
 const host=game();host.startField(23,12,0,true);host.remotePitching=true;
 for(let n=0;n<44;n++)host.updateField(1/120);
 assert(!host.commandCatch('bad',true));assert(host.commandCatch(input.kind,true));
 assert.equal(NightOnlineCodec.fieldWire(host.field).catchMove.kind,'dive');
 const t=game();t.startField(21,1,0,true);
 const p=t.field.fielders[4];p.armRating=95;p.x=-9;p.y=37;
 p.throwBalance={x:p.x,y:p.y,time:0,kind:'pickup',pace:.9,vx:-1,vy:0,style:'backhand'};
 const jump=t.baseThrow(4,1,.28);assert.equal(jump.throwStyle,'jump-throw');
 Object.assign(p.throwBalance,{vx:1,style:'routine'});const run=t.baseThrow(4,1,.28);assert.equal(run.throwStyle,'running');
 p.throwBalance.pace=0;const set=t.baseThrow(4,1,.28);
 assert(run.release<set.release&&jump.release<set.release);
 const {bindRunnerMap}=await import('../dist/runner-map.js');
 const handlers={},el={addEventListener(k,handler){handlers[k]=handler;}};
 const quick=game();quick.startField(36,10,.34,true);
 for(let n=0;n<60;n++)quick.updateField(1/120);
 const events={},dive={dataset:{catchMove:'dive'},hidden:false};
 bindRunnerMap({addEventListener(k,f){events[k]=f;}},()=>quick);
 events.pointerdown({target:{closest:q=>q==='[data-catch-move]'?dive:null},button:0,isPrimary:true,preventDefault(){},stopPropagation(){}});
 assert.equal(quick.field.catchMove.kind,'dive');
 const button={dataset:{defenseBase:'2'},classList:{add(){},remove(){}}};
 bindRunnerMap(el,()=>t);
 for(const at of [0,165]){
  const e={target:{closest:sel=>sel==='[data-defense-base]'?button:null},button:0,pointerId:at+1,clientX:5,clientY:8,timeStamp:at,preventDefault(){},stopPropagation(){}};
  handlers.pointerdown(e);handlers.pointerup({...e,timeStamp:at+48});
  assert.equal(t.field.manual.defensePower,at!==0);
 }
 assert.equal(NightGame.fieldSurface({id:'belluna-dome'},0,64),'artificial');
 assert.equal(NightGame.fieldSurface({infield:'dirt'},0,32),'dirt');
 // Isolate impacts from the existing first-flight drag and Magnus force.
 const impact=(spinBack,spinSide,surface='natural')=>{
  const g=game();g.park={...g.park,customSpec:{surface}};
  g.startField(25,10,0,true);const b=g.field.ball;
  Object.assign(b,{x:0,y:45,z:.002,vz:-11,vx:0,vy:22,spinBack,spinSide,flightRate:1});
  g.updateField(1/120);assert.equal(b.bounces,1);return b;
 };
 const top=impact(-1200,0),back=impact(1200,0);
 assert(top.vy>back.vy&&top.vz<back.vz);
 assert(impact(0,1600).vx<0&&impact(0,-1600).vx>0);
 assert(impact(0,0,'artificial').vy>impact(0,0,'dirt').vy);
 const sound=['jammed','sweet','tip','graze'].map(contactType=>NightPlayFeel.contactSound({contactType}).rate);
 assert.equal(new Set(sound).size,4);
 const {PlayReview}=await import('../dist/play-review.js');
 const h=game(),r=new PlayReview();h.startField(54,33,0,true,true);
 for(let i=0;i<1200&&!h.field.resolved;i++){r.capture(h);h.updateField(1/120);}
 assert.equal(h.field.outcome,'hr');r.capture(h,true);assert(r.open(h));
 const path=r.playback.projected.homerPath;
 assert(path.apex.z>15&&path.end.y>120&&path.arc.length>10);
 console.log('PASS v408 effort, manual reach and robbery, mirror, throws, surfaces, audio and home run path');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Math.random=random;});
