// Fast geometry gate: the real prototype, perspective camera, pitch input and
// park dimensions without WebGL. See separate browser evidence for actual GLBs.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
import * as T from '../dist/vendor/three.module.min.js';
globalThis.window=globalThis;
for(const name of ['ratings-data','players','pro-parks','pennant','game','pitch-picker']){
 vm.runInThisContext(readFileSync(new URL('../dist/'+name+'.js',import.meta.url),'utf8'),{filename:name+'.js'});
}
const {StadiumRenderer}=await import('../dist/stadium3d.js');
const {pitchLens,fitPitchLens}=await import('../dist/pitch-camera.js');
const renderer=Object.assign(Object.create(StadiumRenderer.prototype),{
  camera:new T.PerspectiveCamera(44,1,.8,750),cameraFocus:new T.Vector3(),scene:new T.Scene(),
  raycaster:new T.Raycaster(),aimPlane:new T.Plane(new T.Vector3(0,0,1),.6),
  canvas:{dataset:{cameraView:'center-field'}},parkKey:null,parkSig:''
});
const real=readdirSync(new URL('../dist/assets/3d/',import.meta.url)).filter(name=>name.endsWith('-real.glb')).map(name=>name.slice(0,-9)).sort();
const parks=NightPlayers.parks.filter(park=>real.includes(park.id));
assert.deepEqual(parks.map(p=>p.id).sort(),real);
assert.equal(parks.length,31);
const sizes=[[320,568],[390,844],[430,932],[844,390],[1280,720],[320,522],[390,798],[430,886],[538,342],[538,672],[375,519],[800,412],[538,364],[375,473],[412,754],[538,682]];
let n=0,worst=0;
const imageMatrix=()=>[...renderer.camera.matrixWorld.toArray(),...renderer.camera.projectionMatrix.toArray()];
const game=new NightGame('match','standard',()=>{},{park:'tokyo-dome',userHome:true,controlDefenders:true,weather:'clear'});
game.phase='aim';game.half='top';
assert.equal(pitchLens(game).id,'tokyo-dome');
for(const override of [{mode:'pennant'},{mode:'pitching'},{mode:'practice'},{mode:'derby'},{mode:'arcade'},{mirror:true},{onlineGame:true},{onlineMatch:true},{remoteSide:'home'},{replayView:true},{spectate:true},{umpireMode:true},{challenge:{}},{realBoard:true},{worldFixture:{}},{campaign:true},{career:{}},{timeAttack:{}},{variety:{}},{park:{id:'unknown'}},{park:{id:'tokyo-dome',customSpec:{}}},{park:null}]){
 const g=Object.assign(Object.create(game),override);
 assert.equal(pitchLens(g),null,JSON.stringify(override));
}
assert.equal(fitPitchLens(null,{}),null);
for(const park of parks){
 game.park=park;renderer.parkKey=park.id;
 for(const [w,h] of sizes){
  const label=park.id+' '+w+'x'+h;
  renderer.width=w;renderer.height=h;renderer.camera.aspect=w/h;
  const prev=renderer.centerPitchPose;
  renderer.centerPitchCamera(game);
  const pose=renderer.centerPitchPose,zone=renderer.pitchLayoutBounds(game),p=pose.p;
  assert.equal(pose.lens,park.id,label);
  assert.notEqual(prev?.bounds,zone,label);assert(pose.clear,label);
  const frame=imageMatrix();
  assert(frame.every(Number.isFinite),label);assert(p.x<0&&p.z< -52,label);
  const deck=NightPitchPicker.fixedDefenseDeck(w,h);
  for(const r of [zone,zone.subjects[0]]){
   assert(r.left>=0&&r.right<=w&&r.top>=0&&r.bottom<=h,label);
   assert(r.bottom<=deck.top||r.top>=deck.bottom-1e-6||r.right<=deck.left||r.left>=deck.left+deck.width,label+' intersects pitch controls');
  }
  if(h<=450&&w<=650&&h<=w)assert(zone.right<=w*.663+.001,label+' right guard');
  if(w<h||w<=650&&h<=450){
   assert(renderer.project(0,3,18.4).y>renderer.aimPoint(0,1).y,label+' near-plane helmet');
   assert(renderer.aimPoint(0,0).x>w*.55,label+' plate');
  }
  for(const x of [-1,0,1])for(const y of [-1,0,1]){
   const a=renderer.project(x*.68,1.25-y*.62,.6),b=renderer.screenToAim(a.x,a.y,game),q=renderer.aimPoint(b.x,b.y);
   const delta=Math.hypot(a.x-q.x,a.y-q.y);
   assert(Math.hypot(b.x-x,b.y-y)<1e-7&&delta<=2,label);worst=Math.max(worst,delta);n++;
  }
  assert(renderer.aimPoint(-1,0).x>renderer.aimPoint(1,0).x,label);
  for(const phase of ['aim','windup','pitch','miss','result','abs-call','aim']){
   game.phase=phase;game.pitchType=phase==='aim'?'fast':'curve';game.bases[1]=!game.bases[1];
   renderer.centerPitchCamera(game);
   assert.equal(renderer.centerPitchPose,pose,label);assert.equal(renderer.pitchLayoutBounds(game),zone,label);assert.deepEqual(imageMatrix(),frame,label);
  }
  game.onlineGame=true;renderer.centerPitchCamera(game);assert(!renderer.centerPitchPose.lens);game.onlineGame=false;
  renderer.centerPitchCamera(game);assert.deepEqual(imageMatrix(),frame,label+' restored');
 }
}
console.log('PASS '+parks.length+' parks × '+sizes.length+' CSS areas, '+n+' round trips; max error '+worst+' CSS px');
