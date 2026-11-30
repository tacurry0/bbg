// Momonga field illustrations, shared physics, home-park migration and 3D atlas.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=new Map(),localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
Object.assign(globalThis,{window:globalThis,localStorage});
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','league-editor','share-codes','festival','derby','game','squad','online-derby'])vm.runInThisContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),{filename:f+'.js'});
const S=NightStadium,T=NightCustomTeams,PI=Math.PI,near=(a,b)=>Math.abs(a-b)<1e-6;
const face=NightPlayers.parks.find(p=>p.id===S.MOMONGA_FACE_ID),logos=NightPlayers.parks.find(p=>p.id===S.MOMONGA_LOGOS_ID);
assert(face?.custom&&logos?.custom&&face.preset&&logos.preset);
assert.deepEqual(S.loadSpecs(),[],'built-in presets need no local save');
assert.deepEqual(S.outline(face),S.outline(logos));
assert.equal(face.capacity,30000);
for(const p of [face,logos]){
 const fair=S.fairOutline(p),foul=S.foulOutline(p);
 assert(S.momonga(p));assert.equal(p.fenceAnchors.length,97);
 for(let i=0;i<=96;i++){
  const a=-PI/4+i*PI/192,r=NightPlayers.wallDistance(p,a);assert(near(r,p.fenceAnchors[i]));
  assert(near(Math.hypot(...fair[i]),r));
 }
 for(let i=0;i<9;i++)assert(near(NightPlayers.wallDistance(p,-PI/4+i*PI/16),p.customSpec[S.DISTANCES[i]]));
 for(const [a,d] of [[-PI/4,98],[-PI/8,145],[0,116],[PI/8,152],[PI/4,98]]){
  assert(near(NightPlayers.wallDistance(p,a),d));assert.equal(NightPlayers.fenceHeight(p,a),3);
  const x=Math.sin(a)*d,z=Math.cos(a)*d;
  assert(fair.some(q=>near(q[0],x)&&near(q[1],z)));
 }
 for(const [pole,other] of [[fair[0],foul.at(-1)],[fair.at(-1),foul[0]]]){
  assert(near(Math.abs(pole[0]),pole[1]));assert(near(Math.hypot(...pole),98));
  assert(near(pole[0],other[0])&&near(pole[1],other[1]));
 }
 assert(NightPlayers.insideFoul(p,0,-27));assert(!NightPlayers.insideFoul(p,0,-29));
 for(const a of [PI/3,-PI/3,PI/2,-2.2]){
  const r=S.boundary(p,a);assert(NightPlayers.insideFoul(p,Math.sin(a)*(r-.01),Math.cos(a)*(r-.01)));assert(!NightPlayers.insideFoul(p,Math.sin(a)*(r+.01),Math.cos(a)*(r+.01)));
 }
 const remote=S.makePark(JSON.parse(JSON.stringify(p.customSpec)),p.id);
 assert.deepEqual(S.outline(remote),S.outline(p));
 // Physical ball crosses an ear, the centre and the actual fair line.
 function shot(a,r,z){const g=new NightGame('match','standard',()=>{},{park:p.id,parkDefinition:p,weather:'clear',wind:0,manualRunning:false});g.half='bottom';g.startField(42,30,a,false,true,{quality:1,side:0});g.field.foul=Math.abs(a)>PI/4;Object.assign(g.field.ball,{x:Math.sin(a)*r,y:Math.cos(a)*r,z,vx:0,vy:0,vz:0,bounces:0});g.updateField(1/120);return g;}
 for(const [a,r] of [[-PI/8,145],[0,116],[PI/8,152],[-PI/4,98],[PI/4,98]]){
  assert(!shot(a,r-2,8).field.overFence,'inside wall is not HR');
  assert(shot(a,r+1,8).field.overFence,'above wall becomes HR');
  const low=shot(a,r+1,1);assert(low.field.wallHit&&!low.field.overFence,'low ball hits fence');
 }
 assert(!shot(PI/4+.01,150,8).field.overFence,'foul outside line is not HR');
}
const art=S.artLayout(face),logoArt=S.artLayout(logos);
assert.equal(art.decals.length,1);assert.equal(art.decals[0].src,S.MOMONGA_FACE_ART);
assert.equal(logoArt.decals.length,3);assert(logoArt.decals.every(d=>d.src===S.MOMONGA_LOGO));
assert(logoArt.decals[0].x<0&&logoArt.decals[1].x>0&&logoArt.decals[2].z<0);
assert(NightShare.exportPark(face.id));const imported=NightShare.importCode(NightShare.exportPark(face.id),undefined,'park');
assert(imported.ok);assert.notEqual(imported.item.id,face.id);assert.deepEqual({...imported.item.customSpec,name:face.name},face.customSpec);
S.remove(imported.item.id);
const club=T.get(T.MOMONGA_ID);assert.equal(club.park,face.id);assert.equal(club.logo,S.MOMONGA_LOGO);assert.equal(club.scoreMark,null);
const old={...T.wire(club),park:NightTeams.get('npb-g').park};old.parkRevision=1;
data.set(T.KEY,JSON.stringify([old]));T.refresh();assert.equal(T.get(T.MOMONGA_ID).park,face.id);
assert.equal(T.upsert({...T.wire(club),park:logos.id}).park,logos.id);
assert.equal(T.receive(club.id,T.wire(T.get(club.id))).park,logos.id);
assert.equal(T.validate({...old,park:'night'}).park,'night','preserve prior non-default selections');
assert.equal(T.validate({...old,parkRevision:2}).park,'tokyo-dome','explicit new Tokyo Dome choice survives');
assert.equal(T.get(T.MIE_ID).park,S.MIE_FACE_ID);assert.equal(T.get(T.DEFAULT_ID).park,S.MOCHI_FACE_ID);
assert.equal(NightTeams.get('npb-g').park,'tokyo-dome');
S.register();assert(S.list().some(p=>p.id===face.id));assert.equal(T.get(club.id).park,logos.id);
(async()=>{
 const THREE=await import('../dist/vendor/three.module.min.js'),{buildCustomPark}=await import('../dist/custom-park3d.js');
 const context=new Proxy({},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>context})};
 for(const p of [face,logos]){
  const group=new THREE.Group();buildCustomPark(group,p,{preview:true});
  const atlas=group.getObjectByName('mochi turf atlas');
  assert(atlas.material.map.image.width===1024&&atlas.material.userData.textureSeams);
  const pos=atlas.geometry.attributes.position,uv=atlas.geometry.attributes.uv,l=S.artLayout(p);
  for(let i=0;i<pos.count;i++){assert(near(uv.getX(i),(pos.getX(i)-l.minX)/l.width));assert(near(uv.getY(i),(-pos.getY(i)-l.minZ)/l.height));}
  const poles=group.children.filter(m=>m.name==='foul pole');assert.equal(poles.length,2);
  for(const m of poles){assert(near(Math.abs(m.position.x),m.position.z));assert(near(Math.hypot(m.position.x,m.position.z),98));}
 }
 // Mock loaded image resources to assert the shared 2D painter emits the same
 // image URLs and dimensions as the texture atlas and miniature.
 globalThis.Image=class{complete=true;naturalWidth=1024;};
 for(const park of [face,logos]){
  const draws=[];S.paintArt({drawImage:(img,...args)=>draws.push([img.src,...args])},park,(x,z)=>({x,y:-z}));
  const decals=S.artLayout(park).decals;assert.equal(draws.length,decals.length);
  for(let i=0;i<draws.length;i++){
   const d=decals[i],a=draws[i];assert.equal(a[0],d.src);
   [d.x,-d.z,d.w,d.h].forEach((v,j)=>assert(near(a[j+1],v)));
  }
 }
 const sw=fs.readFileSync(__dirname+'/../dist/sw.js','utf8');
 for(const src of [S.MOMONGA_FACE_ART,S.MOMONGA_LOGO]){assert(sw.includes(src));assert(fs.existsSync(__dirname+'/../dist/'+src));}
 const app=fs.readFileSync(__dirname+'/../dist/app.js','utf8'),hud=fs.readFileSync(__dirname+'/../dist/game-hud.js','utf8');
 assert(app.includes('momongaParkRevision')&&app.includes("'momonga-face':'モモンガ FACE'")&&app.includes('mochiParkMiniSVG')&&app.includes('onlineParkDefinition')&&hud.includes('club.custom&&club.logo'));
 console.log('PASS v292: 2 Momonga presets, 98m foul poles, rounded asymmetric ears, game collision and foul judgement, shared outline, logo placement, team migration, share/wire, 3D atlas UV and poles');
})().catch(e=>{console.error(e);process.exit(1);});
