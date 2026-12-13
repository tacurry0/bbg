// Data and lifecycle checks. For optical / actual frame checks run the browser suites.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.min.js';
import {decodeTokyoDome} from '../dist/tokyo-model.js';
import {createSkyMaterial} from '../dist/stadium-fx.js';
import {venues,skySelection,startAtmosphere,attachAtmosphere,updateAtmosphere,retireAtmosphere} from '../dist/match-atmosphere.js';
const assets=new Map();
let fail=false;
globalThis.Image=class {
 async decode(){
  if(this.src.startsWith('blob:'))return;
  const name=this.src.split('/').pop();
  assets.set(name,(assets.get(name)||0)+1);if(fail)throw Error('injected unavailable asset');
  const b=await readFile(new URL(this.src));
  const sizes=name.endsWith('.png')?[b.readUInt32BE(16),b.readUInt32BE(20)]:[(b.readUInt16LE(21)&16383)+1,((b.readUInt32LE(21)>>>14)&16383)+1];
  [this.naturalWidth,this.naturalHeight]=sizes;
 }
};
globalThis.NightGame={rainLevel:g=>g.weather==='rain'?3:0};
const make=()=>({gl:{},scene:new T.Scene(),sky:new T.Mesh(new T.SphereGeometry(1),createSkyMaterial()),keyLight:new T.DirectionalLight(),skyLight:new T.HemisphereLight(),canvas:{dataset:{}},lightingMode:'day',weatherLightBase:{key:2,sky:2,keyColor:new T.Color()},vfx:{dustMesh:new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.Texture()}),12)},life:{markMats:{'slide/dirt':{map:new T.Texture()}}},_prepareWarmSerial:1});
const r=make(),fields=new Set(),parkIds=Object.keys(venues),q=[],sky=new Set();
const add=(r,model)=>{r.parkKey=model.parkId;r.scene.add(model);r.canvas.dataset.parkModel=r.parkKey+'-real';r.sky.visible=(venues[r.parkKey][1]!=='closed');};
const regular=id=>({regularPlay:true,conditionSeed:'fixture',park:{id},weather:'rain'});
const snapshot=()=>JSON.stringify([...assets]);
assert.equal(startAtmosphere(r,{}),null);
assert.equal(startAtmosphere(r,{...regular('koshien'),realBoard:true}),null);
assert.equal(startAtmosphere(r,{...regular('koshien'),derby:true}),null);
assert.equal(startAtmosphere(r,{...regular('koshien'),variety:true}),null);
assert.equal(startAtmosphere(r,regular('custom')),null);
assert.equal(startAtmosphere({...r,gl:{isSoftwareRenderer:true}},regular('koshien')),null);
assert.equal(assets.size,0);
assert.equal(parkIds.length,31);let mapped=0,reserved=0;
for(const id of ['tokyo-dome',...parkIds.filter(id=>id!=='tokyo-dome')]){
 const file=await readFile('dist/assets/3d/'+id+'-real.glb');
 const model=await decodeTokyoDome(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));model.parkId=id;
 const g=regular(id),hash=JSON.stringify(g);
 add(r,model);
 const marks=r.life.markMats['slide/dirt'],original=marks.map,originalRandom=Math.random;
 let calls=0;const forbidden=()=>{calls++;throw Error('match random consumed by presentation');};
 Math.random=forbidden;
 try{
  const task=startAtmosphere(r,g);await task;await attachAtmosphere(r,g,task,r._prepareWarmSerial);
  updateAtmosphere(r,g);
  const light=r.keyLight.intensity;
  for(let i=0;i<5;i++)updateAtmosphere(r,g);
  assert.equal(r.keyLight.intensity,light);
  assert.equal(calls,0);assert.equal(Math.random,forbidden);
  assert.equal(JSON.stringify(g),hash);assert.notEqual(marks.map,original);
  assert.equal(r.canvas.dataset.atmosphere,'grain/fx/'+(venues[id][1]==='closed'?'interior':'horizon'));
  if(id==='tokyo-dome')assert.deepEqual([...assets.keys()],['granules.png','contact.png']);
  assert.equal(!!r.matchRainSprite,venues[id][1]==='open');
  const mats=model.getObjectByName('Field').children;
  assert.equal(venues[id][0].length,mats.length);
  for(const [i,m]of mats.entries()){
   const code=venues[id][0][i];fields.add(code);
   const spot={'h':'Home plate','s':'Base bags','r':'Pitching rubber'}[code];if(spot)assert.equal(m.name,spot);
   if(code==='-'){reserved++;continue;}
   const sh={...T.ShaderLib.standard,uniforms:{}};
   m.material.onBeforeCompile(sh);
   assert.equal(sh.uniforms.uKind.value,'npkcbthsrwm'.indexOf(code));assert.equal(sh.uniforms.uLook.value,1);
   assert(sh.fragmentShader.includes('float soilGloss=.0;'));assert.equal(sh.uniforms.uFieldWet.value,venues[id][1]==='open'?1:0);mapped++;
  }
  const ds={...T.ShaderLib.basic,uniforms:{}};r.vfx.dustMesh.material.onBeforeCompile(ds);
  assert(ds.fragmentShader.includes('uContact'));assert.equal(ds.uniforms.uUseFX.value,1);
  if(id==='night'){
   r.lightingMode='auto';g.weather='clear';
   for(const d of [0,.4,.7,1,0]){r.sky.material.uniforms.uDusk.value=d;updateAtmosphere(r,g);q.push(r.sky.material.uniforms.uSkyPair.value.toArray());}
   assert.deepEqual(q[0],q.at(-1));r.lightingMode='day';
  }
  updateAtmosphere(r,{...g,derby:true});
  assert.equal(marks.map,original);assert.equal(ds.uniforms.uUseFX.value,0);
  updateAtmosphere(r,g);assert.notEqual(marks.map,original);
  retireAtmosphere(r);assert.equal(r.canvas.dataset.atmosphere,undefined);assert.equal(marks.map,original);
 }finally{Math.random=originalRandom;}
 r.scene.remove(model);model.traverse(m=>{if(!m.isMesh)return;for(const t of Object.values(m.material))if(t?.isTexture)t.dispose();m.material.dispose();m.geometry.dispose();});
}
assert.equal(assets.size,4);
assert([...assets.values()].every(n=>n===1));assert.equal(fields.size,12);
for(const id of ['koshien','night','jingu'])for(const day of [true,false])for(const weather of ['rain','clear','cloudy'])for(let i=0;i<40;i++){
 const [a,b,t]=skySelection(id,day,weather,i/39,i,id==='night'&&day&&weather==='clear');sky.add(a);if(t>0)sky.add(b);
}
assert.equal(sky.size,10);assert.deepEqual(skySelection('koshien',true,'clear',0,'a',false),skySelection('koshien',true,'clear',1,'a',false));
console.log('31 Field layouts,',mapped,'mapped,',reserved,'original; 10 skies; 31 attach/update/other-mode/retire cycles; no RNG drift; loads',snapshot());
const stale=make(),fixture=regular('koshien'),stub=new T.Group();stub.parkId='koshien';add(stale,stub);
const job=startAtmosphere(stale,fixture);stale._prepareWarmSerial++;
await attachAtmosphere(stale,fixture,job,1);assert.equal(stale.canvas.dataset.atmosphere,undefined);
await job;fail=true;const disabled=make();add(disabled,stub);const bad=startAtmosphere(disabled,fixture);
assert((await bad).every(x=>x===null));await attachAtmosphere(disabled,fixture,bad,1);assert.equal(disabled.canvas.dataset.atmosphere,'layout-fallback');
console.log('PASS stale generation, missing images and layout fallback.');
