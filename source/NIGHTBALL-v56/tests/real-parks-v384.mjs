import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.min.js';
import {prepareParkFrame,rememberOriginalGround,showTokyoDome,leaveTokyoDome,updateTokyoDerbyCrowd} from '../dist/tokyo-nightball.js';
import {panels,venues} from '../dist/vision-panels.js';
assert.equal(Object.keys(venues).length,31);
assert.equal(Object.keys(venues).flatMap(panels).length,125);
globalThis.Image=class { async decode(){} };
globalThis.document={createElement:()=>({})};
globalThis.fetch=async url=>new Response(await readFile(url));
const r={scene:new T.Scene(),gl:{capabilities:{getMaxAnisotropy:()=>1}},canvas:{dataset:{}},parkDecor:new T.Group(),wallGroup:new T.Group(),supporterGeometry:()=>new T.BoxGeometry()};
r.scene.scale.z=-1;
r.camera=new T.PerspectiveCamera(44,9/16,.8,750);
r.camera.position.set(0,2.5,6);
r.camera.lookAt(0,1,-18);
rememberOriginalGround(r,[]);
for(const id of ['dome','taipei-dome','incheon-landers', 'daejeon-hanwha', 'changwon-nc', 'suwon-kt', 'jamsil', 'koshien', 'jingu', 'paypay-dome', 'es-con', 'miyagi', 'kyocera-dome', 'shimizu-ihara', 'sajik', 'gocheok','tokyo-dome','toyama','mazda','nagoya-dome','brick','sky','harbor','river','gwangju-kia','night','yokohama','zozo-marine','belluna-dome','niigata-eco','daegu-lions','yokohama']){
  r.parkKey=id;
  assert.ok((await showTokyoDome(r)).ok);
  const model=r.scene.children.find(m=>m.visible);
  assert.ok(model?.getObjectByName('Field'));
  const screens=model.getObjectByName('Vision').children.filter(m=>/^(Live scoreboard|Aux scoreboard |Left LED wing|Right LED wing)/.test(m.name));
  const boards=r.realBoards;
  assert.equal(boards.length,panels(id).length,id);
  assert.equal(boards.length,screens.length,id);
  assert.equal(new Set(boards.map(b=>b.map)).size,screens.length);
  assert.ok(boards.every(b=>screens.includes(b.mesh)&&b.mesh.material.map===b.map&&!b.map.flipY&&
   Math.abs(b.map.repeat.x*b.aspect-b.ratio)<.001&&b.height>0));
  let released=0;
  for(const b of boards)b.map.addEventListener('dispose',()=>released++);
  updateTokyoDerbyCrowd(r,{derby:true});
  assert.equal(r.canvas.dataset.spectatorModel,id+'-real');
  const crowd=r.realAudience;
  assert.ok(crowd.sections.length>1&&crowd.sections.length<=24);
  assert.equal(+r.canvas.dataset.spectators,crowd.rows.length);
  assert.equal(crowd.sections.reduce((n,{batch})=>n+batch.count,0),crowd.rows.length);
  assert.ok(crowd.sections.every(({batch})=>batch.geometry.index.count===6&&batch.frustumCulled));
  assert.equal(r.scene.children.length,1);
  prepareParkFrame(r);
  r.scene.updateMatrixWorld(true);
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(r.camera.projectionMatrix,r.camera.matrixWorldInverse));
  const visible=crowd.sections.filter(({batch})=>frustum.intersectsObject(batch));
  for(const {batch} of visible)batch.onBeforeRender();
  assert(crowd.submitted<crowd.mesh.count,id+' should cull offscreen rows');
  if(id==='tokyo-dome')assert(crowd.submitted>0&&crowd.submitted<2500);
  prepareParkFrame(r);
  assert.equal(crowd.submitted,0);

  let disposed=0;
  crowd.mat.map.addEventListener('dispose',()=>disposed++);
  console.log(id,r.canvas.dataset.spectators);
  leaveTokyoDome(r);
  assert.equal(released,boards.length);assert.equal(r.realBoards,null);
  assert.equal(disposed,1);
  assert.equal(r.venueVisionCache?.size||0,0);
  assert.equal(r.scene.children.length,0);
  assert.equal(r.realAudience,null);
  assert.ok(!model.visible && r.parkDecor.visible && r.wallGroup.visible);
}

// An out-of-order request must not restore a previous stadium after switching.
r.parkKey='koshien';
const initial=showTokyoDome(r);
leaveTokyoDome(r);r.parkKey='tokyo-dome';
await Promise.all([initial,showTokyoDome(r)]);
assert.deepEqual(r.scene.children.map(m=>m.parkId),['tokyo-dome']);
globalThis.NightGame={crowdAttendance:g=>g.fraction};
for(const fraction of [1,.75,.50,.25,0,1]){
 updateTokyoDerbyCrowd(r,{phase:'pitch',fraction});
 const {sections,rows,uniforms,mesh}=r.realAudience;
 assert.equal(mesh.count,rows.filter(f=>f.seed<fraction).length);
 assert.equal(uniforms.quiet.value,1);
 assert.equal(sections.reduce((n,{batch})=>n+batch.count,0),mesh.count);
}
updateTokyoDerbyCrowd(r,{phase:'field',fraction:1});
assert.equal(r.realAudience.uniforms.quiet.value,0);
leaveTokyoDome(r);
