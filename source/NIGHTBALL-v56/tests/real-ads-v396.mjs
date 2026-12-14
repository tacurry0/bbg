// node tests/real-ads-v396.mjs [--all] ; the combined overlay must pass --all.
// This suite checks CPU geometry and lifecycle; real image decoding is tested
// independently by browser/real-ads-v396.cjs, not by the Image stub below.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import * as T from '../dist/vendor/three.module.min.js';
import {decodeTokyoDome} from '../dist/tokyo-model.js';
import {makeVenueSigns,disposeBackstopVisual} from '../dist/bbg-backstop-3d.js';
import {rememberOriginalGround,prepareParkFrame,releaseVenueSigns,leaveTokyoDome} from '../dist/tokyo-nightball.js';
const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const artwork=process.env.REAL_ADS_DIR||path.join(dist,'assets/real-ads');
const read=name=>fs.readFileSync(path.join(dist,name),'utf8');
globalThis.window=globalThis;
for(const name of ['ratings-data','players','pro-parks','bbg-backstop-jp','bbg-backstop-tw','bbg-backstop-kr','bbg-backstop-anchors','bbg-backstop-layout','bbg-real-ads']){
 vm.runInThisContext(read(name+'.js'),{filename:name+'.js'});
}
const api=BbgRealAds,layout=BbgBackstopLayout;
const ids=fs.readdirSync(path.join(dist,'assets/3d')).filter(n=>n.endsWith('-real.glb')).map(n=>n.slice(0,-9)).sort();
const regions=[BbgBackstopJapan,BbgBackstopTaiwan,BbgBackstopKorea];
assert.deepEqual(regions.map(r=>Object.keys(r).length),[15,7,9]);
assert.deepEqual(regions.flatMap(Object.keys).sort(),ids);
const getPark=id=>NightPlayers.parks.find(p=>p.id===id);
const all=process.argv.includes('--all'),sw=read('sw.js'),index=read('index.html');
const buildVersion=Number(fs.readFileSync(path.join(dist,'../VERSION'),'utf8'));
assert.equal(api.version,396);assert(sw.includes('nightball-v'+buildVersion+'-'));
for(const file of ['bbg-backstop-jp','bbg-backstop-tw','bbg-backstop-kr','bbg-backstop-layout','bbg-real-ads']){
 for(const text of [sw,index])assert(text.includes(file+'.js?v=396'),file);
}
for(const file of ['bbg-backstop-3d','renderer','stadium-premium'])assert(sw.includes(file+'.js?v=396'),file);
const venuePin=read('stadium3d.js').match(/tokyo-nightball\.js\?v=(\d+)/)?.[1];
assert(venuePin && sw.includes('tokyo-nightball.js?v='+venuePin),'Tokyo venue runtime import and offline pin');
const rendererPin=read('app.js').match(/stadium3d\.js\?v=(\d+)/)?.[1];assert(rendererPin&&sw.includes('stadium3d.js?v='+rendererPin),'stadium3d import and offline pin');
assert(!sw.split('\n')[1].includes('assets/real-ads/'));
assert(!index.includes('assets/real-ads/'));
assert(!/AirArc|\bSERA\b|DOME ARC/.test(['bbg-backstop-jp','bbg-backstop-kr','bbg-backstop-tw','bbg-backstop-layout','stadium-premium','renderer'].map(n=>read(n+'.js')).join(' ')));
assert(!/\.fillText\(/.test(read('bbg-backstop-layout.js')+read('bbg-real-ads.js')));
assert(!/ONE SWING\. ONE MORE NIGHT/.test(read('renderer.js')));
assert.match(read('stadium-premium.js'),/if\(globalThis\.BbgBackstopLayout\?\.profile\(park\.id\)\)return;/);
const slotCounts={ads:0,upper:0,galleryAds:0};
let blank=0,screens=0,installed=0,totalSigns=0,triangles=0,clippedScreens=0;
const signIds=new Set(),missing=[],mountedProblems=[];
const stub={width:2048,height:2048};
globalThis.Image=class {
 width=stub.width;height=stub.height;
 async decode(){}
};
const main='tokyo-dome',park=getPark(main);
const fixture={parkId:main,version:396,atlas:'panels.webp',signs:[
 {id:'first',src:[4,4,720,244],mount:'ads',index:1,bottom:1.05,top:2.89},
 {id:'second',src:[4,253,120,72],mount:'fence',from:-39,to:-33,bottom:.5,top:3,led:true},
 {id:'third',src:[168,253,120,72],mount:'fence',from:32,to:40,bottom:.5,top:3},
 {id:'last',src:[300,253,160,72],mount:'quad',corners:[[3,3,-90],[11,3,-90],[11,1,-90],[3,1,-90]]}
]};
const fixtureFor=id=>({...fixture,parkId:id,signs:fixture.signs.slice(1)});
assert.equal(api.validate(fixture,main).length,4);
for(const patch of [{parkId:'night'},{version:395},{atlas:'../foreign.png'},{atlas:'//example.org/panel.webp'},{atlas:'panels.svg'},{atlas:'panels.webp?redirect=1'},{signs:[fixture.signs[0],fixture.signs[0]]}]){
 assert.throws(()=>api.validate({...fixture,...patch},main),/Venue artwork/);
}
for(const patch of [{mount:'sky'},{mount:'ads',index:50},{mount:'quad',corners:[[1,2,3]]},{from:-32,to:-33},{from:-46},{bottom:4},{src:[0,1,2,-3]}]){
 assert.throws(()=>api.validate({...fixture,signs:[{...fixture.signs[1],...patch}]},main),/Venue artwork/);
}
assert.throws(()=>api.checkImage(fixture.signs,{width:200,height:200}));
assert.throws(()=>api.checkImage([],{width:2049,height:100}));
// A live panel can be split across scores of narrow GLB triangles, so
// comparing only billboard centres is insufficient. Check every rendered
// sign triangle against the true outline of each nearby screen triangle.
// Coordinates are model-local; the two runtime reflections cancel.
function trim(poly,halfPlane){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=halfPlane(a),db=halfPlane(b);
  if(da>=0)out.push(a);
  if((da>=0)!==(db>=0))out.push(a.map((n,k)=>n+(b[k]-n)*da/(da-db)));
 }
 return out;
}
function boardOverlap(group,boards){
 const hits=new Map();
 for(const {mesh} of boards){
  const g=mesh.geometry,p=g.attributes.position,idx=g.index;
  if(!g.boundingBox)g.computeBoundingBox();
  // Broad phase includes the entire near-surface region. Narrow phase
  // checks up to 2 m towards the field, allowing 5 mm for z-fighting.
  const box=g.boundingBox.clone().expandByScalar(2.01),triangles=[];
  const vertex=i=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i):i);
  for(let i=0;i<(idx?idx.count:p.count);i+=3){
   const a=vertex(i),b=vertex(i+1),c=vertex(i+2);
   const axis=b.clone().sub(a).normalize();
   const normal=axis.clone().cross(c.clone().sub(a)).normalize();
   if(normal.lengthSq()<.99)continue;
   if(normal.dot(new T.Vector3(0,1.4,-36).sub(a))<0)normal.negate();
   const up=normal.clone().cross(axis);
   const project=v=>{const d=v.clone().sub(a);return [d.dot(axis),d.dot(up),d.dot(normal)];};
   const tri=[a,b,c].map(project),sign=Math.sign(tri[2][1]);
   const edges=tri.map(([x,y],k)=>{
    const [r,s]=tri[(k+1)%3];
    return q=>sign*((r-x)*(q[1]-y)-(s-y)*(q[0]-x));
   });
   triangles.push({project,edges});
  }
  assert(triangles.length,mesh.name+' has no drawable face');
  for(const item of group?.children||[]){
   const source=item.geometry.attributes.position;
   for(const {id,first,count} of item.userData.signRanges){
    for(let i=first;i<first+count;i+=3){
     const face=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(source,i+j));
     if(!box.intersectsBox(new T.Box3().setFromPoints(face)))continue;
     for(const {project,edges} of triangles){
      let polygon=trim(trim(face.map(project),v=>v[2]+.005),v=>2-v[2]);
      for(const edge of edges)polygon=trim(polygon,edge);
      if(polygon.length<3)continue;
      const area=.5*Math.abs(polygon.reduce((sum,v,j)=>{
       const q=polygon[(j+1)%polygon.length];return sum+v[0]*q[1]-q[0]*v[1];
      },0));
      const key=id+' / '+mesh.name;
      hits.set(key,(hits.get(key)||0)+area);
     }
    }
   }
  }
 }
 return [...hits].filter(([,m2])=>m2>1e-5);
}
const screenConflicts=[];
function auditMounted(g,signs,real){
 const maps=new Set(),found=new Set();
 for(const m of g?.children||[]){
  maps.add(m.material.map);
  const {position:p,uv,normal:n}=m.geometry.attributes;
  assert.equal(m.material.side,T.FrontSide);
  assert(m.material.map.flipY&&m.material.depthTest&&m.material.depthWrite);
  for(const {id,first,count} of m.userData.signRanges){
   assert.equal(count%6,0,id);assert(!found.has(id));found.add(id);
   const s=signs.find(v=>v.id===id);
   if(s.mount==='fence')assert.equal(m.renderOrder,real?0:1,id+' relative order vs wall and distance marker');
   const [x,y,w,h]=s.src;
   for(let k=first;k<first+count;k+=6){
    // BL, BR, TR, BL, TR, TL. Standard texture flipY; no mirrored crops.
    assert(uv.getX(k)<=uv.getX(k+1)&&uv.getY(k)<=uv.getY(k+2),id);
    for(let i=k;i<k+6;i++){
     const u=uv.getX(i)*m.material.map.image.width,v=(1-uv.getY(i))*m.material.map.image.height;
     assert(u>=x&&u<=x+w&&v>=y&&v<=y+h,id);
     assert([p.getX(i),p.getY(i),p.getZ(i)].every(Number.isFinite),id);
    }
    if(s.mount==='quad'){
     for(const [offset,corner] of [[5,0],[2,1],[1,2],[0,3]]){
      assert(new T.Vector3().fromBufferAttribute(p,k+offset).distanceTo(new T.Vector3(...s.corners[corner]))<.00003,id);
     }
    }else if(s.mount==='fence'){
     const theta=i=>Math.atan2(p.getX(i),-p.getZ(i));
     assert(theta(k)<theta(k+1)&&n.getZ(k)>0,id);
    }else assert(p.getX(k)>p.getX(k+1)&&n.getZ(k)<0,id);
   }
  }
 }
 assert(maps.size<=1,'one texture per active venue');
 const expected=signs.filter(s=>real?!s.liteOnly:s.mount!=='quad');
 for(const s of expected)if(!found.has(s.id))mountedProblems.push(s.id+(real?' / model':' / lite'));
 let disposed=0;
 for(const t of maps)t.addEventListener('dispose',()=>disposed++);
 disposeBackstopVisual(g);disposeBackstopVisual(g);
 assert.equal(disposed,maps.size);
}
for(const id of ids){
 const p=layout.profile(id),park=getPark(id);
 assert(p&&park&&!park.customSpec,id);
 for(const k of Object.keys(slotCounts))for(const row of p[k]||[]){
  assert.equal(row[3],'',id+' '+k+' old label');slotCounts[k]++;
 }
 for(const [k,category] of [['blankTrim','galleryAds'],['blankRail','ads']])for(const i of p[k]||[]){
  const row=p[category][i];assert(row&&/^#[0-9a-f]{6}$/i.test(row[2])&&row[3]==='',id);blank++;
 }
 const model=await decodeTokyoDome(new Uint8Array(fs.readFileSync(path.join(dist,'assets/3d/'+id+'-real.glb'))).buffer);
 if(id==='zozo-marine'){
  // The old survey alternated between the front and rear wall, losing
  // almost half of the main image. Check against authored GLB vertices.
  const pos=model.getObjectByName('Dugouts').getObjectByName('First and third dugouts').geometry.attributes.position;
  for(const side of [-1,1])for(const x of [0,10,16]){
   const depth=layout.wallSurface(id,p,x*side,true).d;
   let found=false;
   for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-.78)<.001&&Math.abs(pos.getX(i)-x*side)<.001&&Math.abs(pos.getZ(i)-depth)<.001){found=true;break;}
   assert(found,'ZOZO edge away from surveyed front at x='+x*side);
  }
  for(const [mount,index] of [['ads',0],['ads',5],['galleryAds',0],['galleryAds',2]]){
   let coverage=0;
   api.wallPieces(id,{mount,index},true,(_, [l,t,r,b])=>{coverage+=(r-l)*(b-t);});
   assert(Math.abs(1-coverage)<1e-6,'ZOZO dropped edge '+mount+'/'+index);
  }
 }
 const boards=model.getObjectByName('Vision').children.filter(m=>/^(Live scoreboard|Aux scoreboard |Left LED wing|Right LED wing)/.test(m.name)).map(mesh=>({mesh,map:mesh.material.map}));
 assert(boards.length,id);screens+=boards.length;
 if(process.argv.includes('--screens'))for(const {mesh} of boards){
  mesh.geometry.computeBoundingBox();
  const {min:a,max:b}=mesh.geometry.boundingBox;
  if(a.z>0&&b.z<=32&&a.y<8)console.log('LIVE',id,mesh.name,'center-band',[-b.x/p.half,-a.x/p.half].map(n=>+n.toFixed(4)),'y m',[a.y,b.y].map(n=>+n.toFixed(3)));
 }
 if(['gwangju-kia','daejeon-hanwha','harbor'].includes(id)){
  const mesh=boards.find(b=>b.mesh.name===(id==='harbor'?'Aux scoreboard 05':'Aux scoreboard 02')).mesh;
  mesh.geometry.computeBoundingBox();
  const c=mesh.geometry.boundingBox.getCenter(new T.Vector3());
  const sign={...fixture.signs[0],center:-c.x/p.half,width:.01,bottom:c.y-.1,top:c.y+.1};
  assert.equal(makeVenueSigns(park,{parkId:id,image:stub,signs:[sign]},true,boards),null,id+' live plate');
  const corners=[[-.1,.1],[.1,.1],[.1,-.1],[-.1,-.1]].map(([x,y])=>[c.x+x,c.y+y,c.z]);
  assert.equal(makeVenueSigns(park,{parkId:id,image:stub,signs:[{...fixture.signs[3],corners}]},true,boards),null,id+' quad');
  clippedScreens++;
 }
 let last=0,strips=0;
 api.fencePieces(park,{from:-45,to:45,top:11,bottom:.1},([a,b],[l,,r])=>{
  assert(Math.abs(l-last)<1e-7&&r>=l);last=r;strips++;
  for(const [x,,z] of [a,b])assert(Math.abs(Math.hypot(x,z)+.094-NightPlayers.wallDistance(park,Math.atan2(x,-z)))<.00001,id);
  const t=(Math.atan2(a[0],-a[2])+Math.atan2(b[0],-b[2]))/2;
  assert(Math.abs(a[1]-(NightPlayers.fenceHeight(park,t)-.018))<1e-6,id);
 });
 assert.equal(last,1);assert(strips>=192,id);
 // Positive controls: these unguarded strips really would cover moving
 // displays in the authored 3D park. Lite has plain walls in both locations.
 if(id==='es-con'||id==='incheon-landers'){
  const right=id==='es-con',panel=right?'Aux scoreboard 02':'Aux scoreboard 01';
  const test={...fixture.signs[1],from:right?31.64:-38.9,to:right?37.7:-34.2,
   bottom:right?.42:.46,top:right?2.15:2.3};
  const sample={parkId:id,image:stub,signs:[test]};
  const conflict=makeVenueSigns(park,sample,true,boards);
  const hits=boardOverlap(conflict,boards);
  assert(hits.some(([key,m2])=>key.endsWith(panel)&&m2>10),id+' live overlap detection');
  if(process.argv.includes('--screens'))console.log('CONTROL (unprotected sample only)',id,hits);
  disposeBackstopVisual(conflict);
  const held={...sample,signs:api.validate({...sample,version:396,atlas:'test.png',signs:[{...test,liteOnly:true}]},id)};
  assert.equal(makeVenueSigns(park,held,true,boards),null);
  const fallback=makeVenueSigns(park,held,false,null,true);
  assert(fallback?.children.length);disposeBackstopVisual(fallback);
 }
 const file=path.join(artwork,id,'manifest.json');
 if(fs.existsSync(file)){
  const data=JSON.parse(fs.readFileSync(file,'utf8')),signs=api.validate(data,id);
  if(signs.length)assert(fs.statSync(path.join(artwork,id,data.atlas)).size>0,id);
  for(const s of signs){assert(!signIds.has(s.id),'duplicate sign '+s.id);signIds.add(s.id);}
  installed++;totalSigns+=signs.length;
  const e={parkId:id,image:stub,signs};
  const real=makeVenueSigns(park,e,true,boards);
  const n=real?.children.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0)||0;
  triangles+=n;
  console.log(id,'signs',signs.length,'meshes',real?.children.length||0,'triangles',n);
  screenConflicts.push(...boardOverlap(real,boards));
  auditMounted(real,signs,true);
  auditMounted(makeVenueSigns(park,e,false,null,true),signs,false);
 }else missing.push(id);
 for(const b of boards)assert.equal(b.mesh.material.map,b.map,id+' screen changed');
}
assert.deepEqual(screenConflicts,[],'overlap of sign with live screen (m²): '+JSON.stringify(screenConflicts));
assert.equal(screens,125);assert.equal(clippedScreens,3);
assert.equal(blank,11);assert.deepEqual(slotCounts,{ads:133,upper:18,galleryAds:108});
assert.deepEqual(mountedProblems,[],'unmounted signs: '+mountedProblems.join(', '));
if(all)assert.deepEqual(missing,[],'uninstalled manifests: '+missing.join(', '));
const e={...fixture,image:stub},original=Math.random;
try{
 Math.random=()=>{throw Error('venue signs should not consume a game RNG call');};
 const real=makeVenueSigns(park,e,true,[]),lite=makeVenueSigns(park,e,false,null,true);
 assert.notEqual(real.uuid,lite.uuid);
 const held={...e,signs:[{...fixture.signs[0],liteOnly:true}]};
 assert.equal(makeVenueSigns(park,held,true,[]),null);
 const fallback=makeVenueSigns(park,held,false,null,true);
 assert(fallback?.children.length);
 disposeBackstopVisual(fallback);
 for(const [group,realModel] of [[real,true],[lite,false]]){
  const pp=group.children.find(m=>m.userData.bbgPlateDecoration).geometry.attributes.position;
  assert(Math.abs(pp.getX(0)-(.496+.13)*16)<.00001);
  assert(Math.abs(pp.getY(2)-2.89)<.00001);
  auditMounted(group,e.signs,realModel);
 }
}finally{Math.random=original;}
assert.deepEqual(mountedProblems,[]);
// Simulate stale servers that return after cancellation, 404s, a decode
// failure, then a successful retry. No other park may start on the title.
const owner={canvas:{dataset:{}},scene:new T.Scene(),gl:{isSoftwareRenderer:true}};
rememberOriginalGround(owner,[]);
const calls=[];
let resolveFirst;
globalThis.fetch=async(url,opt)=>{
 calls.push({url,opt});assert.equal(opt.mode,'same-origin');assert.equal(opt.redirect,'error');
 if(calls.length===1)return new Promise(resolve=>{resolveFirst=resolve;});
 if(calls.length===2)return Response.json(fixtureFor('night'));
 if(calls.length===4)return new Response(null,{status:404});
 return url.includes('manifest.json')?Response.json(fixture):new Response('stub');
};
assert.equal(api.select({hero:true},park),null);
for(const p of [null,{id:'../night'},{id:'school-yard-river'},{id:'constructor'},{...park,customSpec:{}}])assert.equal(api.select(owner,p),null);
assert.deepEqual(calls,[]);
const stale=api.select(owner,park);
assert.equal(stale,api.select(owner,park));assert.equal(calls.length,1);
const next=api.select(owner,getPark('night'));await next.ready;
assert(calls[0].opt.signal.aborted);
resolveFirst(Response.json(fixture));await stale.ready;
assert.equal(stale.status,'released');assert.equal(api.state(owner),next);
assert.equal(next.status,'ready');assert.equal(owner.canvas.dataset.realAdPark,'night');
assert.deepEqual(calls.map(c=>c.url),['./assets/real-ads/tokyo-dome/manifest.json?v=396','./assets/real-ads/night/manifest.json?v=396','./assets/real-ads/night/panels.webp?v=396']);
const savedWarn=console.warn,ImageClass=Image,warnings=[];
console.warn=(...args)=>warnings.push(args);
try{
 const failed=api.select(owner,park);await failed.ready;
 assert.equal(failed.status,'error');assert.equal(next.image,null);
 for(let i=0;i<100;i++)assert.equal(api.select(owner,park),failed);
 assert.equal(calls.length,4);
 globalThis.Image=class {async decode(){throw Error('cannot decode');}};
 const broken=api.select(owner,park,true);await broken.ready;
 assert.equal(broken.status,'error');assert(!broken.image);
}finally{globalThis.Image=ImageClass;console.warn=savedWarn;}
assert.equal(warnings.length,2);
const game={park,inMatch:true,phase:'field',field:{}};
owner.parkKey=park.id;
const valid=api.select(owner,park,true);await valid.ready;
assert.equal(valid.status,'ready');assert.equal(calls.at(-1).opt.cache,'reload');
prepareParkFrame(owner,game);
const signs=owner.scene.getObjectByName('BBG real venue signs');
assert(signs);
for(const phase of ['field','result','windup','pitch','aim']){
 prepareParkFrame(owner,{...game,phase,replayView:phase==='field'});
 assert.equal(owner.scene.getObjectByName('BBG real venue signs'),signs);
}
assert.equal(calls.length,8);
releaseVenueSigns(owner);
assert.equal(owner.scene.children.length,0);assert(!api.state(owner));assert(!owner.canvas.dataset.realAds);
prepareParkFrame(owner,game);await api.state(owner).ready;prepareParkFrame(owner,game);
assert.notEqual(owner.scene.getObjectByName('BBG real venue signs')?.uuid,signs.uuid);
assert.equal(owner.scene.children.length,1);
leaveTokyoDome(owner);assert.equal(owner.scene.children.length,0);assert(!api.state(owner));
console.log('PASS 31 parks, 259 legacy slots (11 blank trims), 125 live screens, 3 protected plate monitors, 2 fence overlap controls, field geometry, decoding failure, retry, switch, re-entry, cache, disposal & RNG isolation.');
console.log({installed,totalSigns,triangles,uninstalled:missing.length});
