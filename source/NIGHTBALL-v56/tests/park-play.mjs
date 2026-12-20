import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.min.js';
const source=fs.readFileSync(new URL('../dist/park-play.js',import.meta.url),'utf8');
const create=Function('T',source.replace(/^import .*$/m,'').replace('export function','function')+';return parkPlay;')(T);
globalThis.document={createElement:()=>({querySelector:()=>({}),addEventListener(){},remove(){}})};
globalThis.NightPlayers={wallDistance:()=>110,fenceHeight:()=>3};
const g={park:{stands:[[-.75,.75,.65]]},baseCoords:[{}, {x:19.4,y:19.4},{x:0,y:38.8},{x:-19.4,y:19.4}],pitcher:{}};
const start=JSON.stringify(g);
const make=(host=true)=>{const ps=[{x:0,y:0,a:0},{x:0,y:4,a:0}];
const kit=create({host,g,ps,local:()=>0,opponent:(i,j)=>i!==j,target:i=>1-i,panel:{append(){}}});return {kit,ps};};
const {kit,ps}=make(),p=ps[0],q=ps[1],doIt=k=>kit.action(0,k);
doIt('fence');kit.tick(300);doIt('climb');kit.tick(1000);assert(kit.height(0)>3);
kit.tick(1900);assert(p.stands&&Math.hypot(p.x,p.y)>129);
doIt('kick');kit.tick(2700);assert(!p.stands&&Math.hypot(p.x,p.y)<105);
kit.tick(3100);doIt('left');kit.tick(3500);assert.equal(p.x,-21.8);doIt('right');kit.tick(3900);assert.equal(p.x,21.8);
doIt('penR');kit.tick(4200);doIt('practice');kit.tick(5100);assert.equal(kit.phase(0),'practice');
const actor=()=>({root:new T.Group(),shadow:{},body:new T.Group(),hands:[new T.Group(),new T.Group()]});
const r={scene:new T.Scene(),makeVarietyFielder:actor,resetActorPresentation(){},styleGamePlayer(){},animatePlayer(){},poseArm(){},basePads:[[new T.Group()]]};
const draw=()=>{const undo=[];kit.props(r,undo);assert(!r.basePads[0][0].visible);assert(r.scene.children.length);undo.forEach(f=>f());assert(r.basePads[0][0].visible);assert(!r.scene.children.length);};
draw();kit.tick(6500);doIt('mound');kit.tick(6800);doIt('pose');assert.equal(kit.phase(0),'pose');draw();
Object.assign(p,g.baseCoords[1]);doIt('pick');assert.equal(kit.world().things[0].owner,0);
kit.tick(9400);p.y+=4;doIt('pick');assert.equal(kit.world().things[0].owner,-1);draw();kit.tick(10500);
const peer=make(false);peer.kit.receive(JSON.parse(JSON.stringify(kit.world())));assert.equal(peer.kit.world().things[0].y,kit.world().things[0].y);
p.a=0;const before=p.y;doIt('slide');kit.tick(11600);assert(p.y>before+10);
kit.tick(12000);doIt('big');const a=actor(),undo=[];kit.actor(r,a,0,undo);assert(a.root.scale.x>1);undo.forEach(f=>f());assert.equal(a.root.scale.x,1);
doIt('tiny');assert.equal(kit.world().fx[0].size,1.75);kit.tick(28100);doIt('tiny');assert(kit.world().fx[0].size<1);
for(const [model,kind] of [['momonga','fly'],['mochi','reach'],['small','slip'],['large','quake']]){
 const {kit,ps}=make();ps[0].parkModel=model;kit.action(0,kind==='fly'?'rush':'power');assert.equal(kit.phase(0),kind);
 kit.tick(150);kit.tick(550);
 if(kind==='reach')assert(ps[1].y<2);
 if(kind==='fly'||kind==='quake')assert.equal(kit.phase(1),'fall');
 if(kind==='slip')assert(kit.free(0)&&ps[0].y>5);
 kit.tick(2200);kit.action(0,kind==='fly'?'rush':'power');assert.equal(kit.phase(0),'');
}
assert.equal(start,JSON.stringify(g));
console.log('PASS seating, wall, dugouts, bullpen, poses, props, shared state, slide, powers, cooldown and restore');
for(const hz of [30,60,120]){
 const {kit,ps}=make(),p=ps[0];p.parkModel='momonga';kit.glide();
 let time=0;
 function advance(seconds,x=0,y=0,boost=false){
  for(let n=0;n<seconds*hz;n++){
   time+=1000/hz;kit.tick(time);kit.steer(0,x,y,boost,1/hz);
   assert(Math.hypot(p.x,p.y)<=108.001);
  }
 }
 advance(7);assert(p.y>94&&p.y<99);assert(kit.height(0)>5);assert.equal(kit.phase(1),'');
 advance(1,1,0,true);assert(p.x>12&&p.airSpeed>20);
 advance(1,0,-1);assert(p.y<96);
 const prev=kit.height(0);kit.glide();advance(.5);
 assert(kit.height(0)>0&&kit.height(0)<prev);advance(.5);assert(!kit.flying(0));
 assert.equal(kit.height(0),0);advance(1);kit.glide();advance(17);assert(kit.flying(0));
 advance(1.1);assert(!kit.flying(0));assert.equal(kit.height(0),0);
}
console.log('PASS 30/60/120Hz glide, neutral travel, bank, boost, fence, early and timed landing');
