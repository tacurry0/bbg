// Actual animated game models projected through the cabinet's camera.
// Exercise both WebGL render-target and Canvas3D paths without a GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as T from '../dist/vendor/three.module.min.js';
import {StadiumRenderer} from '../dist/stadium3d.js?v=299';
import {styleMochi} from '../dist/mochi-model.js?v=291';
import {CanvasSceneRenderer} from '../dist/canvas3d.js?v=283';
import {renderRealBoard,framePitchFeed} from '../dist/real-board-stage.js?v=299';
const read=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
globalThis.window=globalThis;
const gradient={addColorStop(){}},ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElement:()=>({width:320,height:360,getContext:()=>ctx})};
globalThis.Path2D=class {};
for(const f of ['ratings-data','players','real-board','game','mochi-face'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const lens=new T.PerspectiveCamera(38,180/270,.1,30);
const v=new T.Vector3(),world=new T.Box3();
let maxX=0,maxY=0,checks=0,oldClips=new Set(),renderCalls=0;
function checkFrame(p,camera,old=null){
 p.root.updateWorldMatrix(true,true);
 camera.updateMatrixWorld(true);
 p.root.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry||o.material?.visible===false)return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  world.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
  for(const x of [world.min.x,world.max.x])for(const y of [world.min.y,world.max.y])for(const z of [world.min.z,world.max.z]){
   v.set(x,y,z).project(camera);
   assert(v.toArray().every(Number.isFinite));
   assert(Math.abs(v.x)<=.88001&&Math.abs(v.y)<=.88001&&Math.abs(v.z)<=1,
    `clipped ${p.mochiParts.mode} ${p.pitchForm} ${p.throwHand}: ${v.toArray()}`);
   maxX=Math.max(maxX,Math.abs(v.x));maxY=Math.max(maxY,Math.abs(v.y));
   if(old){v.set(x,y,z).project(old);if(Math.abs(v.x)>1||Math.abs(v.y)>1)oldClips.add(p.mochiParts.mode);}
  }
 });
 checks++;
}
function make(isSoftwareRenderer){
 const r=Object.create(StadiumRenderer.prototype);r.scene=new T.Scene();r.scene.scale.z=-1;
 r.materials=new Map();r.gl={isSoftwareRenderer};
 r.geometries={sphere:new T.SphereGeometry(1,24,18),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};
 r.pitcher=r.makePlayer('pitcher','away',18);return r;
}
const originalRender=CanvasSceneRenderer.prototype.render;
try{
 for(const software of [true,false]){
  const r=make(software),p=r.pitcher,feed=new T.Scene();feed.scale.z=-1;
  feed.add(p.root);p.root.position.set(0,0,0);p.root.rotation.set(0,Math.PI,0);
  p.root.visible=true;
  const old=new T.PerspectiveCamera(38,180/270,.1,30);old.position.set(0,1.02,3.5);old.lookAt(0,.96,0);old.updateMatrixWorld(true);
  for(const mode of ['mochi','mochi-lion','mie','momonga']){
   styleMochi(r,p,mode);
   for(const hand of ['L','R'])for(const form of Object.keys(NightGame.PITCH_FORMS))for(const set of [false,true]){
    p.throwHand=hand;p.pitchForm=form;p.fromSet=set;
    for(const [pose,release] of [...Array.from({length:11},(_,i)=>[i/10,null]),...Array.from({length:6},(_,i)=>[1,i*.26/5])]){
     p.releaseProgress=release;r.animatePlayer(p,0,0,Math.PI,1700,false,pose);
     framePitchFeed(lens,p);checkFrame(p,lens,old);
    }
   }
  }
  // Hidden human meshes must not drive character framing.
  const before=lens.position.clone(),hidden=new T.Mesh(new T.BoxGeometry(300,300,300));hidden.visible=false;p.root.add(hidden);
  framePitchFeed(lens,p);assert(lens.position.distanceTo(before)<1e-8);p.root.remove(hidden);
  // Put the actor back on the field. The cabinet's actual render path must
  // use the same fitted view and restore the in-game transform/visibility.
  r.scene.add(p.root);
  const onRender=(scene,camera)=>{
   if(p.isMochi)checkFrame(p,camera);
   else assert.deepEqual(camera.position.toArray(),[0,1.02,3.5]);
   assert.equal(p.root.parent,scene);assert(p.root.visible);renderCalls++;
  };
  if(software)CanvasSceneRenderer.prototype.render=onRender;
  else {let target='prior';Object.assign(r.gl,{getRenderTarget:()=>target,setRenderTarget:t=>{target=t;},clear(){},render:onRender});}
  const g={realBoard:true,park:NightRealBoard.park(),side:'away',phase:'windup',time:100};
  for(const mode of ['mochi','mie','momonga','normal']){
   styleMochi(r,p,mode);p.throwHand='R';p.pitchForm='sidearm';p.releaseProgress=null;
   r.animatePlayer(p,2.4,18.4,.7,100,false,.5);
   p.root.visible=false;
   const pos=p.root.position.clone(),rot=p.root.rotation.clone(),scale=p.root.scale.clone();
   g.time+=100;renderRealBoard(r,g);
   assert.equal(p.root.parent,r.scene);assert.equal(p.root.visible,false);
   assert.deepEqual(p.root.position.toArray(),pos.toArray());assert.deepEqual(p.root.rotation.toArray(),rot.toArray());assert.deepEqual(p.root.scale.toArray(),scale.toArray());
   if(!software)assert.equal(r.gl.getRenderTarget(),'prior');
  }
 }
}finally{CanvasSceneRenderer.prototype.render=originalRender;}
assert(checks>2000&&renderCalls===8);
assert.deepEqual([...oldClips].sort(),["mie","mochi","mochi-lion","momonga"]);
assert(read('stadium3d.js').includes('real-board-stage.js?v=299')&&read('app.js').includes('stadium3d.js?v=299'));
assert(read('sw.js').includes("'./real-board-stage.js?v=299'")&&read('sw.js').includes("'./stadium3d.js?v=299'"));
console.log(`PASS v298: ${checks} animated model poses across both graphics paths; max NDC x=${maxX.toFixed(3)}, y=${maxY.toFixed(3)} (limit .88), actual feed rendering, hidden geometry excluded, original normal camera and field transforms restored`);
