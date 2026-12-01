// Project the real visible 3D meshes during the complete bow sequence.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as T from '../dist/vendor/three.module.min.js';
import {StadiumRenderer} from '../dist/stadium3d.js?v=299';
import {styleMochi,mochiExpression} from '../dist/mochi-model.js?v=291';
import {renderBoardCeremony} from '../dist/real-board-stage.js?v=314';
const read=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
globalThis.window=globalThis;
const gradient={addColorStop(){}},ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElement:()=>({width:320,height:360,getContext:()=>ctx})};
globalThis.Path2D=class {};
for(const f of ['game','mochi-face'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
function make(software){
 const r=Object.create(StadiumRenderer.prototype);r.scene=new T.Scene();r.scene.scale.z=-1;
 r.materials=new Map();r.gl={isSoftwareRenderer:software};
 r.geometries={sphere:new T.SphereGeometry(1,24,18),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};
 r.camera=new T.PerspectiveCamera(42,1.3,.8,750);r.canvas={dataset:{}};
 r.fielders=Array.from({length:6},(_,i)=>r.makePlayer('fielder','home',i+1));r.players=r.fielders;
 for(const k of ['ball','ballHalo','ballShadow','trail','landing','landingInner'])r[k]={visible:true};
 r.stylePlayer=(p,side,no,club)=>{p.no=no;p.team=side;styleMochi(r,p,club.customModel);};
 return r;
}
const v=new T.Vector3(),world=new T.Box3();
let frames=0,minGap=Infinity,maxAbs=0;
function projectedBox(root,camera){
 const b=new T.Box2();root.updateWorldMatrix(true,true);
 root.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry||o.material?.visible===false)return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  world.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
  for(const x of [world.min.x,world.max.x])for(const y of [world.min.y,world.max.y])for(const z of [world.min.z,world.max.z]){
   v.set(x,y,z).project(camera);assert(v.toArray().every(Number.isFinite));
   b.expandByPoint(new T.Vector2(v.x,v.y));
  }
 });
 return b;
}
for(const software of [true,false]){
 const r=make(software);
 for(const model of ['mochi','mochi-lion','mie','momonga'])for(const aspect of [.35,.5,.65,.85,1,1.3,1.65,2.25]){
  r.camera.aspect=aspect;
  const roster=Array.from({length:5},(_,i)=>({no:i+1}));
  const g={phase:'board-extension',time:1000,phaseTime:0,boardExtension:{loser:'home',stage:'offer'},teams:{home:{customModel:model}},lineups:{home:roster}};
  for(const stage of ['offer','request','accepted','declined'])for(const t of [0,70,200,380,520,760,1050,1500,2500]){
   g.boardExtension.stage=stage;g.phaseTime=t;g.time=1000+t;
   renderBoardCeremony(r,g,mochiExpression);r.scene.updateMatrixWorld(true);
   assert(r.camera.position.z<=-10&&r.camera.position.z>-52,'camera must remain on the playing field');
   assert(r.fielders.slice(0,5).every(p=>p.root.position.z===52));
   const boxes=r.fielders.slice(0,5).map(p=>projectedBox(p.root,r.camera)).sort((a,b)=>a.min.x-b.min.x);
   assert(r.fielders.slice(0,5).every(p=>p.root.visible));assert(!r.fielders[5].root.visible);
   for(const [i,b] of boxes.entries()){
    assert(b.min.x>=-.98&&b.max.x<=.98&&b.min.y>=-.98&&b.max.y<=.98,`cropped ${model} ${aspect} ${stage}/${t}: ${b.min.toArray()} – ${b.max.toArray()}`);
    maxAbs=Math.max(maxAbs,...[b.min.x,b.min.y,b.max.x,b.max.y].map(Math.abs));
    if(i){const gap=b.min.x-boxes[i-1].max.x;minGap=Math.min(minGap,gap);assert(gap>0,`overlap ${model} ${aspect} ${stage}/${t}: ${gap}`);}
   }
   frames++;
  }
 }
 // Keep ordinary characters' original spacing and oblique view.
 r.camera.aspect=1.3;
 const g={phase:'board-extension',time:1000,phaseTime:1000,boardExtension:{loser:'home',stage:'request'},teams:{home:{customModel:'normal'}},lineups:{home:Array.from({length:5},(_,i)=>({no:i+1}))}};
 renderBoardCeremony(r,g,mochiExpression);
 assert.equal(r.fielders[0].root.position.x,-2.7);assert.equal(r.fielders[4].root.position.x,2.7);
 assert(r.camera.position.x>0);assert.equal(r.fielders[0].root.position.z,2.2);assert.equal(r.canvas.dataset.cameraView,'board-extension');
}
console.log(`PASS v299: ${frames} mascot lineups; no projected overlap, gap >= ${minGap.toFixed(3)} NDC; frame <= ${maxAbs.toFixed(3)} NDC; normal pose/camera unchanged`);
