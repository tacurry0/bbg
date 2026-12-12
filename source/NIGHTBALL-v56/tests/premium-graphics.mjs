import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as T from '../dist/vendor/three.module.min.js';
import { buildPremiumPark, decorateChibiPlayer } from '../dist/stadium-premium.js';
const {loadEngine,mathRenderer}=createRequire(import.meta.url)('./helpers/action-fixtures-v383.cjs');

const context = new Proxy({
 createLinearGradient:()=>({addColorStop(){}}),
 createRadialGradient:()=>({addColorStop(){}})
},{get:(o,k)=>o[k]||(()=>{})});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
globalThis.NightPlayers={wallDistance:()=>122};
const cache=new Map(),sphere=new T.SphereGeometry(1,12,10);
const renderer={
 gl:{isSoftwareRenderer:false},parkDecor:new T.Group(),scene:new T.Scene(),
 mat(key,color=0xffffff,roughness=.75,metalness=0){
  if(!cache.has(key))cache.set(key,new T.MeshStandardMaterial({color,roughness,metalness}));
  return cache.get(key);
 },
 mesh(geometry,material,parent){
  const m=new T.Mesh(geometry,material);parent.add(m);return m;
 },
 ellipsoid(parent,scale,pos,material){
  const m=this.mesh(sphere,material,parent);
  m.scale.set(...scale);m.position.set(...pos);return m;
 }
};
const park={
 id:'night',theme:'night',stands:[[-1.12,-.21,.8],[.20,1.12,.8]],
 center:121.92,corner:99.06,seats:0x325e71,wall:0x11546a
};
buildPremiumPark(renderer,park);
assert(renderer.parkDecor.userData.premium);
const seats=renderer.parkDecor.children.filter(x=>x.isInstancedMesh);
assert(seats.length>=8,'seat backs, cushions, crowds and heads for each grandstand');
assert(seats.reduce((n,x)=>n+x.count,0)>1000,'thousands of real stadium detail instances');
assert(renderer.parkDecor.children.filter(x=>x.isMesh).length>40,'roof trusses, VIP suites, dugouts and billboards');
loadEngine();
const {r:playerRenderer}=await mathRenderer();
const player=playerRenderer.makePlayer('fielder','home',8);
assert.equal(player.feet.length,2,'the production actor has two actual shoes');
const before={head:player.head.children.length,body:player.body.children.length,root:player.root.children.length,feet:player.feet.map(foot=>foot.children.length)};
decorateChibiPlayer(playerRenderer,player);
// Face, role-specific helmet and clothing are created in makePlayer, not
// duplicated by decorateChibiPlayer. Cleats belong to the moving shoe.
assert.equal(player.head.children.length,before.head,'no duplicate face/helmet meshes');
assert.equal(player.body.children.length,before.body,'no overlapping uniform accessories');
assert.equal(player.root.children.length,before.root,'no shoe detail is fixed to the actor root');
const details=player.feet.map((foot,i)=>{
 const added=foot.children.slice(before.feet[i]);assert.equal(added.length,2,'each shoe receives its tongue and stripe');
 assert(added.every(mesh=>mesh.isMesh&&mesh.parent===foot));return added;
});
const trace=[];
for(const time of [0,80,160,240]){
 playerRenderer.animatePlayer(player,4,20,.4,time,true);
 playerRenderer.scene.updateMatrixWorld(true);
 trace.push(details.map((parts,i)=>parts.map(part=>{
  const actual=part.getWorldPosition(new T.Vector3()),expected=player.feet[i].localToWorld(part.position.clone());
  assert(actual.distanceTo(expected)<1e-9,'premium detail follows the animated shoe transform');
  return player.root.worldToLocal(actual).toArray();
 })));
}
assert(trace.slice(1).some(frame=>frame.some((parts,i)=>parts.some((p,j)=>new T.Vector3(...p).distanceTo(new T.Vector3(...trace[0][i][j]))>.01))),'real running animation moves cleat details relative to the root');
renderer.gl.isSoftwareRenderer=true;
const previous=renderer.parkDecor.children.length;
buildPremiumPark(renderer,park);
assert.equal(renderer.parkDecor.children.length,previous,'CPU renderer can skip expensive detail');
console.log('PASS: premium WebGL geometry, thousands of 3D stands/chairs, chibi detailing and software fallback.');
