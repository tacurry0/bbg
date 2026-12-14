// Real model relief vs independent Three.js rays, followed by projected gear LOD.
// No screenshots or simulation hooks needed.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from '../dist/vendor/three.module.min.js';
import {decodeTokyoDome} from '../dist/tokyo-model.js';
import {reliefFloor,venues} from '../dist/match-atmosphere.js';
import {distantGear} from '../dist/match-equipment.js';
globalThis.Image=class { async decode(){} };
const sample=[[0,0],[.7,.27],[0,18.4],[.27,18.36],[-.27,18.64],[.4,16.63],[19.4,19.4],[0,38.8],[-19.4,19.4],[30.71,44.82],[3.2,87.4]];
const down=new T.Vector3(0,-1,0);
let total=0,maxDelta=0;
for(const id of Object.keys(venues)){
 const data=await readFile(new URL('../dist/assets/3d/'+id+'-real.glb',import.meta.url));
 const root=await decodeTokyoDome(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
 const field=root.getObjectByName('Field').children;
 const ground=reliefFloor(field);
 for(const mesh of field)mesh.material.side=T.DoubleSide;
 for(const [x,z] of sample){
  const y=ground(x,z),ray=new T.Raycaster(new T.Vector3(x,.519,-z),down);
  const hit=ray.intersectObjects(field,false).find(h=>Math.abs(h.face.normal.y)>.001);
  const expected=Math.max(0,hit?.point.y??0),delta=Math.abs(expected-y);
  assert(delta<.002,id+' '+[x,z]+': '+expected+' vs '+y);
  maxDelta=Math.max(delta,maxDelta);total++;
 }
 console.log(id,'plates / rubber / bag',...[0,2,6].map(i=>ground(...sample[i]).toFixed(3)));
}
const camera=new T.PerspectiveCamera(90,390/844,.1,300);
const r={height:844,camera,qualityBudget:{level:1}},a={root:new T.Group(),role:'pitcher'};
const visible=(pixels,far)=>{a.root.position.z=.94*844/pixels;return !distantGear(r,a,far);};
assert(visible(150,true));assert(!visible(33,false));
assert(visible(70,false));assert(!visible(70,true));
r.qualityBudget.level=2;assert(visible(80,true));
a.role='fielder';assert(!visible(95,false));assert(visible(190,true));
a.root.position.x=50;assert(!visible(220,false));a.root.position.x=0;
r.qualityBudget.level=0;assert(!visible(500,false));
console.log('PASS',total,'ground samples; max ray delta',maxDelta,'m; projected LOD, hysteresis and low');
