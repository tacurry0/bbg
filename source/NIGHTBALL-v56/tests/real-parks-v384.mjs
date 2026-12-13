import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.min.js';
import {rememberOriginalGround,showTokyoDome,leaveTokyoDome,updateTokyoDerbyCrowd} from '../dist/tokyo-nightball.js';
globalThis.Image=class { async decode(){} };
globalThis.document={createElement:()=>({})};
globalThis.fetch=async url=>new Response(await readFile(url));
const r={scene:new T.Scene(),gl:{capabilities:{getMaxAnisotropy:()=>1}},canvas:{dataset:{}},parkDecor:new T.Group(),wallGroup:new T.Group(),supporterGeometry:()=>new T.BoxGeometry()};
rememberOriginalGround(r,[]);
for(const id of ['incheon-landers', 'daejeon-hanwha', 'changwon-nc', 'suwon-kt', 'jamsil', 'koshien', 'jingu', 'paypay-dome', 'es-con', 'miyagi', 'kyocera-dome', 'shimizu-ihara', 'sajik', 'gocheok','tokyo-dome','toyama','mazda','nagoya-dome','brick','sky','harbor','river','gwangju-kia','night','yokohama','zozo-marine','belluna-dome','niigata-eco','daegu-lions','yokohama']){
  r.parkKey=id;
  assert.ok((await showTokyoDome(r)).ok);
  const model=r.scene.children.find(m=>m.visible);
  assert.ok(model?.getObjectByName('Field'));
  assert.ok(model.getObjectByName('Vision').children.some(m=>m.material===r.venueVisionCache.get(id).material));
  if(id==='tokyo-dome') assert.equal(model.getObjectByName('Vision').children.filter(m=>m.material===r.venueVisionCache.get(id).material).length,7);
  const screens=model.getObjectByName('Vision').children.filter(m=>/^(Live scoreboard|Aux scoreboard )/.test(m.name));
  assert.ok(screens.length && screens.every(m=>m.material===r.venueVisionCache.get(id).material),id);
  updateTokyoDerbyCrowd(r,{derby:true});
  assert.equal(r.canvas.dataset.spectatorModel,id+'-real');
  assert.ok(+r.canvas.dataset.spectators>0);
  console.log(id,r.canvas.dataset.spectators);
  leaveTokyoDome(r);
  r.venueVisionCache.delete(id);
  assert.ok(!model.visible && r.parkDecor.visible && r.wallGroup.visible);
}
