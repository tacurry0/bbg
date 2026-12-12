'use strict';
const assert=require('node:assert/strict'),{loadEngine,seeded,mathRenderer}=require('./helpers/action-fixtures-v383.cjs');
loadEngine();
(async()=>{
 const {r,T}=await mathRenderer(),{BallparkLife}=await import('../dist/ballpark-life.js'),originalRandom=Math.random;
 const g=new NightGame('match','standard',()=>{},{qualityMatch:true,homeTeamId:'owls',awayTeamId:'foxes',conditionSeed:'mark-resources383',park:'night',weather:'clear',wind:0}),official=JSON.stringify(g.snapshot());
 const actor={profileId:'mark-test',team:'home',root:new T.Group()},uuids=new Set(),counts=[];
 try{
  for(const [level,quality] of ['low','standard','high','ultra'].entries()){
   const external=seeded(383330),life=new BallparkLife(r);r.graphicsQuality=quality;r.qualityBudget={level};global.nightSettings={graphicsQuality:quality};Math.random=external;
   life.reset(g);
   for(let i=0;i<64;i++){const kind=i%2?'slide':'foot',key='cold-'+i;life.mark(actor,kind,0,18.4,key,g,{age:.04,span:.48,angle:0});const count=life.markCursor;life.mark(actor,kind,0,18.4,key,g,{age:.35,span:.48,angle:0});assert.equal(life.markCursor,count,'contact growth reuses its existing slot');}
   assert.equal(external.calls(),0,quality+' cold resource creation must not use game RNG');assert.equal(Math.random,external);assert.equal(life.marks.length,32);
   for(const mesh of life.marks){assert(!uuids.has(mesh.uuid),'private resource UUIDs remain distinct');uuids.add(mesh.uuid);}
   const meshes=life.marks.slice(),geo=life.markGeo,mats=life.markMats,slideMaterials=life.marks.map(m=>m._slideMaterial);
   for(const next of ['ultra','low','high','standard']){
    r.graphicsQuality=next;global.nightSettings.graphicsQuality=next;r.qualityBudget.level=['low','standard','high','ultra'].indexOf(next);
    for(let i=0;i<64;i++){const kind=i%2?'slide':'foot',key=next+'/'+i;life.mark(actor,kind,0,18.4,key,g,{age:.06,span:.48,angle:0});life.mark(actor,kind,0,18.4,key,g,{age:.48,span:.48,angle:0});}
   }
   assert.equal(external.calls(),0,quality+' warmed pool and quality changes must not use game RNG');assert.equal(Math.random,external);assert.deepEqual(life.marks,meshes);assert.deepEqual(life.marks.map(m=>m._slideMaterial),slideMaterials);assert.equal(life.markGeo,geo);assert.equal(life.markMats,mats);assert.equal(JSON.stringify(g.snapshot()),official);
   assert.equal(external(),seeded(383330)(),'next gameplay draw is unchanged');counts.push({quality,marks:life.marks.length,outerRngCallsBeforeNextDraw:0});Math.random=originalRandom;
  }
  // Canvas failure is inside the cold texture/material allocation wrapper.
  const external=seeded(383331),create=document.createElement;Math.random=external;
  try{document.createElement=()=>{throw Error('test canvas allocation failure');};assert.throws(()=>new BallparkLife(r).makeMark('foot',0,0,0,'dirt',false,g.park),/test canvas allocation failure/);assert.equal(Math.random,external);assert.equal(external.calls(),0);}finally{document.createElement=create;}
  // A failure after UUID creation in the Mesh branch must restore the same
  // function reference too, including when the cached materials already exist.
  const life=new BallparkLife(r);life.makeMark('foot',0,0,0,'dirt',false,g.park);const add=r.scene.add;
  try{r.scene.add=()=>{throw Error('test mesh attachment failure');};assert.throws(()=>life.makeMark('foot',0,0,0,'dirt',false,g.park),/test mesh attachment failure/);assert.equal(Math.random,external);assert.equal(external.calls(),0);}finally{r.scene.add=add;}
  const base=life.markMats['slide/dirt'],clone=base.clone;
  try{base.clone=()=>{throw Error('test slide material failure');};assert.throws(()=>life.makeMark('slide',0,0,0,'dirt',false,g.park,{age:.1,span:.48}),/test slide material failure/);assert.equal(Math.random,external);assert.equal(external.calls(),0);}finally{base.clone=clone;}
  assert.equal(JSON.stringify(g.snapshot()),official);assert.equal(external(),seeded(383331)());
  console.log('PASS v383 mark UUID isolation: four cold/hot quality levels, 32-slot/contact-material reuse, quality switching, 128 distinct mesh UUIDs, official snapshot/next RNG draw unchanged, texture/mesh/slide-material exceptions restore exact Math.random reference.',JSON.stringify(counts));
 }finally{Math.random=originalRandom;delete global.nightSettings;}
})().catch(error=>{console.error(error);process.exitCode=1;});
