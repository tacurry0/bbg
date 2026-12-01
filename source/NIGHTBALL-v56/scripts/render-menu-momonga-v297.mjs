// Offline asset build: export the exact in-game Momonga mesh and face textures.
// Rasterize with render-menu-momonga-v297.py; no extra renderer runs on a phone.
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const {createCanvas,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas');
globalThis.window=globalThis;
globalThis.Path2D=Path2D;
globalThis.document={createElement(name){if(name!=='canvas')throw Error(name);return createCanvas(64,64);}};
for(const file of ['game.js','mochi-face.js'])vm.runInThisContext(fs.readFileSync(new URL('../dist/'+file,import.meta.url),'utf8'),{filename:file});
const T=await import('../dist/vendor/three.module.min.js');
const {StadiumRenderer}=await import('../dist/stadium3d.js');
const {styleMochi}=await import('../dist/mochi-model.js');
const r=Object.create(StadiumRenderer.prototype);
r.scene=new T.Scene();r.materials=new Map();r.gl={isSoftwareRenderer:true};r.isUniformPreview=true;
r.geometries={sphere:new T.SphereGeometry(1,24,18),lowSphere:new T.SphereGeometry(1,12,8),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};
const reaction=process.argv[3]||'neutral';
// For a 360-degree view the body outline must follow the silhouette, not
// be painted onto the front/rear texture equator (which stretches at 90°).
// Preserve the original static reaction export, and outline the turntable
// after rasterizing the actual mesh instead.
if(process.argv.includes('--turntable')){
 const draw=NightMomongaFace.draw;
 NightMomongaFace.draw=(ctx,expression)=>draw(ctx,expression,false);
}

if(!['neutral','peace','victory-smile','cry'].includes(reaction))throw Error('unknown reaction: '+reaction);
const p=r.makePlayer(reaction==='neutral'?'runner':'pitcher','home',8);
styleMochi(r,p,'momonga');
if(reaction!=='neutral'){
 // Exercise the exact same pose and face as the match celebration.
 r.stylePlayer=()=>{};r.pitcher=p;r.players=[p];r.camera=new T.PerspectiveCamera(43,.56,.1,100);
 for(const key of ['ball','ballHalo','ballShadow','trail','landing','landingInner'])r[key]={visible:false};
 globalThis.matchMedia=()=>({matches:true});
 const profile={id:'menu-momonga',no:8,hand:'R'};
 const cut={kind:reaction==='cry'?'momonga-conceded':'strikeout',side:'home',playerId:profile.id,duration:1600,momongaReaction:reaction};
 r.renderLiveCut({teams:{home:{pitchers:[profile],batters:[profile]}},phaseTime:800,pitcher:profile,batter:profile},0,cut);
 p.root.position.set(0,0,0);
}
p.root.scale.setScalar(1);
p.shadow.visible=false;p.bat.visible=false;p.glove.visible=false;
p.root.rotation.y=-.14;
r.scene.updateMatrixWorld(true);
const box=new T.Box3();
p.root.traverseVisible(o=>{if(o.isMesh){o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});
const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
const radius=Math.max(size.x,size.y)*.57;
const camera=new T.OrthographicCamera(-radius,radius,radius,-radius,.01,30);
camera.position.set(center.x,center.y+.04,7);camera.lookAt(center);
const out=process.argv[2]||'/tmp/momonga-menu-v297';
fs.mkdirSync(out,{recursive:true});
const meshes=[],textures=new Map();
p.root.traverseVisible(o=>{
 if(!o.isMesh)return;
 const g=o.geometry,mat=o.material,position=g.attributes.position,normal=g.attributes.normal,uv=g.attributes.uv;
 if(!position||!normal)return;
 let texture=null;
 if(mat.map?.image?.toBuffer){
  if(!textures.has(mat.map.id)){
   const name='texture-'+textures.size+'.png';
   fs.writeFileSync(out+'/'+name,mat.map.image.toBuffer('image/png'));
   textures.set(mat.map.id,name);
  }
  texture=textures.get(mat.map.id);
 }
 meshes.push({position:Array.from(position.array),normal:Array.from(normal.array),uv:uv?Array.from(uv.array):null,index:g.index?Array.from(g.index.array):null,matrix:o.matrixWorld.toArray(),color:mat.color.toArray(),texture});
});
fs.writeFileSync(out+'/scene.json',JSON.stringify({center:center.toArray(),radius,eye:camera.position.toArray(),meshes}));
