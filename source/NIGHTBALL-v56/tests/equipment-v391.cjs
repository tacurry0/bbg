const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem(){}};
for(const f of ['ratings-data.js','players.js','pennant.js','game.js','uniform-editor.js'])vm.runInThisContext(fs.readFileSync('dist/'+f,'utf8'),{filename:f});
(async()=>{
 const T=await import('../dist/vendor/three.module.min.js'),{StadiumRenderer}=await import('../dist/stadium3d.js');
 const {polishPlayer,BallparkLife}=await import('../dist/ballpark-life.js'),{decorateChibiPlayer}=await import('../dist/stadium-premium.js');
 const gradient={addColorStop(){}};const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
 global.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 const r=Object.create(StadiumRenderer.prototype);r.scene=new T.Scene();r.scene.scale.z=-1;r.materials=new Map();r.gl={isSoftwareRenderer:false,capabilities:{getMaxAnisotropy:()=>1}};r.geometries={sphere:new T.SphereGeometry(1,16,12),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};r.players=[];r.foleyContacts=[];
 const club=NightTeams.get('owls'),profile={...club.batters[0],id:'rig-v383'};

const {prepareGear,syncGear,poseGear,chooseGear,brokenGear,decodeGear}=await import('../dist/match-equipment.js');
const realRandom=Math.random;let randCount=0;
Math.random=()=>{randCount++;return realRandom();};
const calls=[];
global.fetch=async url=>{calls.push(url.pathname.split('/').at(-1));return {ok:true,arrayBuffer:async()=>Uint8Array.from(fs.readFileSync(url)).buffer};};
const g=new NightGame('match','standard',()=>{},{qualityMatch:true,userHome:true,homeTeamId:'owls',awayTeamId:'foxes',innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'presentation383',manualRunning:false});
const role=name=>{const p=r.makePlayer(name,'home',18);r.players.push(p);return p;};
r.pitcher=role('pitcher');r.batter=role('batter');r.catcher=role('catcher');r.runners=[role('runner')];r.fielders=Array.from({length:9},()=>role('fielder'));
const report={seed:383831,version:process.version,samples:[],attached:[],requests:calls,metrics:{}};
assert.equal(calls.length,0);
r.parkReady=new Promise(()=>{}); // QA keeps the optional-content budget open until individual pack failure or completion.
const map=new Map();
for(const alloy of [false,true,false]){
 g.variantRules.metalBat=alloy;
 const at=performance.now(),w=randCount;await prepareGear(r,g);assert.equal(w,randCount,'random stream advanced loading');const wait=performance.now()-at;

 assert.equal(r.matchGear.models.size,alloy?52:57,'lost models '+JSON.stringify(r.matchGear.failed));
 assert.equal(calls.length,alloy||map.size>=60?6:5);
 report.samples.push({alloy,waitMs:wait,models:r.matchGear.models.size});
 for(const [id,sets] of r.matchGear.models){
  if(map.has(id))assert.equal(sets,map.get(id),'cache needs identical object');
  map.set(id,sets);
  const [kind]=id.split('-'),[index,slot]=({infield:[3,'glove'],outfield:[6,'glove'],first:[2,'glove'],catcher:['catcher','glove'],pitcher:['pitcher','glove'],batting:['batter','battingGloves'],alloy:['batter','bat'],wood:['batter','bat'],armour:['catcher','armour'],mask:['catcher','mask'],helmet:['batter','helmet'],elbow:['batter','elbowGuard'],shin:['batter','shinGuard'],cleat:['pitcher','cleats'],shades:[4,'sunglasses']})[kind];
  const a=typeof index==='number'?r.fielders[index]:r[index],p={...profile,id:'fixture-'+id,hand:'R',throwHand:'R',equipment:{[slot]:id}};
  const before=JSON.stringify(g.snapshot());
  assert.equal(chooseGear(p,kind,slot),id);
  r.styleGamePlayer(a,g,'home',p);
  const n=randCount;
  syncGear(r,a,g,{...p,equipment:{...p.equipment}});assert.equal(randCount,n,'random stream advanced on attach');
  a.batHand=g.battingHand;a.throwHand='R';a.batForm=NightGame.battingForm(p);a.pitchForm='overhand';a.fromSet=false;
  r.animatePlayer(a,0,18.4,Math.PI,125,false,.32);
  poseGear(a);a.root.updateWorldMatrix(true,true);
  const mounted=[];
  a.root.traverseVisible(o=>{if(o.isMesh&&(o.name.startsWith(id+'/')||o.geometry.name.startsWith(id+'/')))mounted.push(o);});
  assert(mounted.length,id+' did not attach to '+a.role);
  assert(mounted.every(m=>m.matrixWorld.elements.every(Number.isFinite)),'nonfinite '+id);
  assert.equal(before,JSON.stringify(g.snapshot()));
  if(slot==='glove'){
   const v=[];a.glove.traverseVisible(m=>{if(m.isMesh)v.push(m)});assert.equal(v.length,1);assert.equal(v[0],a._gear.glove);
   const yaw=v[0].rotation.y;a.glove.scale.x=.70;poseGear(a);assert.notEqual(yaw,v[0].rotation.y);a.glove.scale.x=1;
  }
  if(kind==='cleat')for(const m of mounted)assert(Math.abs(m.geometry.boundingBox.min.y+1)<1e-4);
  if(slot==='bat'){
   assert.equal(brokenGear(a)[0],a._gear.barrel);
   a._batPresentation=brokenGear(a);a._gear.barrel.visible=false;
   const v=[];a.bat.traverseVisible(m=>{if(m.isMesh)v.push(m)});assert.equal(v.length,1);assert(v[0].name.includes('/grip/'));r.resetActorPresentation(a);assert(a._gear.barrel.visible);
  }
  if(!report.attached.some(x=>x.id===id))report.attached.push({id,role:a.role,slot,lod:a._gear.far?'far':'near',parts:mounted.length,triangles:sets.map(ps=>ps.reduce((s,p)=>s+p.geometry.index.count/3,0))});
 }
}
assert.equal(map.size,60);assert.equal(report.attached.length,60);
const all=Array.from(map.values()).flat(2);
report.metrics.cpuAttributeBytes=all.reduce((sum,m)=>sum+[...Object.values(m.geometry.attributes),m.geometry.index].reduce((s,a)=>s+a.array.byteLength,0),0);
report.metrics.attributeSets=all.length;
const sig=new Set(),crypto=require('node:crypto');
for(const [id,[near,far]] of map){
 const hash=crypto.createHash('sha256');for(const part of near)hash.update(part.geometry.attributes.position.array);
 const fp=hash.digest('hex');assert(!sig.has(fp),'identical geometry '+id);sig.add(fp);
 const t=ps=>ps.reduce((n,p)=>n+p.geometry.index.count/3,0);assert(t(near)>=500&&t(near)<=3000&&4*t(far)<=t(near));
}
const a=r.batter,errors=[];
for(const side of ['R','L','S'])for(const throwHand of ['R','L'])for(const bunt of [false,true])for(const phase of [0,.17,.34]){
 g.pitcher.hand=throwHand;g.batter.hand=side;
 const hand=g.battingHand,p={...g.batter,hand:side};r.styleGamePlayer(a,g,'home',p);a.batHand=hand;a.bunting=bunt;a.swingActive=phase>0;a.batForm=NightGame.battingForm(g.batter);a.missedSwing=phase===.17;
 r.animatePlayer(a,0,0,Math.PI,180,false,phase);poseGear(a);
 const sideIndex=hand==='L'?1:0;
 assert.equal(a._gear.knee[0].parent,a.shins[sideIndex]);assert.equal(a._gear.slots.get('crown').scale.x,hand==='L'?-1:1);
 for(let k=0;k<2;k++){
  const off=sideIndex===k?(bunt?.185:.015):-.135;
  const p=new T.Vector3(0,off,0).applyQuaternion(a.bat.quaternion).add(a.bat.position);
  errors.push(a.hands[k].position.distanceTo(p));
 }
}
report.metrics.gripErrorSamples=errors.length;report.metrics.maxGripError=Math.max(...errors);assert(report.metrics.maxGripError<1e-5,'grip offset '+report.metrics.maxGripError);
const batRadii=[];
for(const [id,[parts]] of map)if(/^(wood|alloy)/.test(id)){
 const gp=parts[0].geometry;gp.computeBoundingSphere();
 for(const y of [.42,.56,.72])for(let i=0;i<8;i++){
  const origin=new T.Vector3(0,y,0),normal=new T.Vector3(Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4)),ray=new T.Ray(origin,normal),v=gp.attributes.position,index=gp.index,t=new T.Vector3();
  let rad=0;for(let j=0;j<index.count;j+=3){
   const p=k=>new T.Vector3().fromBufferAttribute(v,index.getX(j+k));if(ray.intersectTriangle(p(0),p(1),p(2),false,t))rad=Math.max(rad,t.distanceTo(origin));
  }
  assert(rad>.03&&rad<.095);batRadii.push(rad);
 }
}
report.metrics.contactRays=batRadii.length;report.metrics.minBarrelRadius=Math.min(...batRadii);report.metrics.maxBarrelRadius=Math.max(...batRadii);
const prior=r.pitcher;prior.isMochi=true;syncGear(r,prior,g,g.pitcher);assert(!prior._gear.enabled);assert(prior._gear.legacy.glove.every(m=>m.visible));assert([...prior._gear.slots.values()].every(m=>!m.visible));prior.isMochi=false;
r.styleGamePlayer(prior,g,'home',g.pitcher);assert(prior._gear.enabled);
await prepareGear(r,{regularPlay:false});syncGear(r,a,g,g.batter);assert(!a._gear.enabled);assert(a._gear.legacy.bat.every(o=>o.visible));assert(!r.matchGear);
assert.throws(()=>decodeGear(new ArrayBuffer(72)));
const pendingCalls=[];
global.fetch=url=>new Promise(resolve=>pendingCalls.push(resolve));
const rr={};const pending=prepareGear(rr,g);await prepareGear(rr,{regularPlay:false});for(const resolve of pendingCalls)resolve({ok:false});await pending;assert.equal(rr.matchGear,null);
global.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(32)});await prepareGear(rr,g);assert.equal(rr.matchGear.models.size,0);assert.equal(rr.matchGear.failed.length,5);
assert.equal(calls.length,6);report.pass=true;report.cache=map.size;report.duplicatePositionBuffers=0;report.rngConsumptionInLoaderAndAttach=0;
Math.random=realRandom;
console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
