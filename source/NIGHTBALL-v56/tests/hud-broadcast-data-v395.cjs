'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const expected=fs.readdirSync('dist/assets/3d').filter(x=>x.endsWith('-real.glb')).map(x=>x.slice(0,-9)).sort();
const sandbox={};
vm.createContext(sandbox);
for(const name of ['jp','tw','kr','anchors','layout'])vm.runInContext(fs.readFileSync('dist/bbg-backstop-'+name+'.js','utf8'),sandbox,{filename:name});
vm.runInContext(fs.readFileSync('dist/bbg-plate-life.js','utf8'),sandbox,{filename:'plate-life'});
const {BbgBackstopLayout:layout,BbgPlateLife:life}=sandbox;
const actual=[...Object.keys(sandbox.BbgBackstopJapan),...Object.keys(sandbox.BbgBackstopTaiwan),...Object.keys(sandbox.BbgBackstopKorea)].sort();
assert.deepEqual(actual,expected);assert.equal(actual.length,31);
const g={inMatch:true,regularPlay:true,centerFieldView:true,phase:'aim',park:{id:'tokyo-dome'}};
assert(layout.active(g));assert(life.plateVisible(g,'center-field'));
for(const banned of [{phase:'cinematic'},{derby:true},{onlineGame:true},{onlineMatch:true},{mirror:true,replayView:true},{centerFieldView:false},{field:{}}]){
 assert(!layout.active({...g,...banned}));assert(!life.plateVisible({...g,...banned},'center-field'));
}
assert(!life.plateVisible(g,'play'));
const noEarlyRead={...g,cursor:{x:1.4,y:-1.5},pitch:{progress:.55},pitchAt:()=>({x:1.3,y:1.1}),phase:'pitch'};
assert.equal(life.stance(noEarlyRead).x,0);
const late={...noEarlyRead,pitch:{progress:1.05}};
assert.equal(life.stance(late).receive,true);assert(life.stance(late).low>0);assert(life.stance(late).x>1);
for(const flag of ['loosePitch','foulTip','hitBatter','hitByPitch'])assert.equal(life.stance({...late,pitch:{...late.pitch,[flag]:true}}).receive,false,flag);
const bounce=life.stance({...late,pitch:{...late.pitch,bounceAt:.90}});assert(bounce.block>0);assert.equal(bounce.receive,false);
function ctx(){const operations=[];const dummy={operations,createLinearGradient(){return {addColorStop(){}}}};
 return new Proxy(dummy,{get(t,k){if(Object.hasOwn(t,k))return t[k];return (...args)=>operations.push([k,args]);}});
}
for(const id of actual){
 const p=layout.profile(id);assert(p.height>.45&&p.height<6&&p.half>=5&&p.half<=60,id);assert(p.ref&&(p.ads?.length||p.galleryAds?.length),id);
 for(const [u,w,color,label] of p.ads||[]){assert(Math.abs(u)<=1&&w>0&&w<=1&&/^#[\da-f]{6}$/i.test(color)&&typeof label==='string',id);}
 const c=ctx();layout.paintWall(c,p,1024,256);assert(c.operations.length>10);
 if(p.gallery){assert(p.gallery[1]>p.gallery[0]);layout.paintGallery(c,p,1024,96);}
 const available=Array.from({length:2*Math.floor(p.half)+1},(_,i)=>layout.wallSurface(id,p,i-Math.floor(p.half),true)).filter(Boolean);
 assert(available.length>=2,id+' tracked GLB wall has no spans');
 const f=layout.wallSurface(id,p,0,false);assert(f.d>=8&&f.d<=30&&f.y>.45,id);
}
console.log('PASS 31 parks, anchored surface spans and unique roster, atlas paint, life guards, no pitch hint before release, non-receipts preserved');
