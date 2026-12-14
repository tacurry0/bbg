import * as T from './vendor/three.module.min.js';

const paintRng=()=>{let s=182082439;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);};
const unique=new WeakSet();
// THREE resource UUID creation draws from the global RNG. Do not let
// purely visual overlays consume any of the match's random stream.
const visualRandom=paintRng();
function cosmetic(make){const real=Math.random;Math.random=visualRandom;try{return make();}finally{Math.random=real;}}
function quad(out,a,b,c,d,uv){
 out.p.push(...a,...b,...c,...a,...c,...d);out.u.push(...uv[0],...uv[1],...uv[2],...uv[0],...uv[2],...uv[3]);
}
// Static padding must respect the live panels behind home even in rows where
// no artwork has yet been confirmed. GLB nodes have identity local transforms.
function plateScreens(boards){
 const apertures=[];
 for(const {mesh} of boards||[]){
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min:a,max:b}=g.boundingBox;
  if(a.z>0&&b.z<=32&&a.y<8)apertures.push([a.x-.02,b.x+.02,a.y-.015,b.y+.015]);
 }
 return apertures;
}
function makeBand(layout,id,profile,real,isGallery,screens){
 const w=Math.min(40,profile.half),p=[],u=[],gallery=profile.gallery;
 const ends=Array.from({length:Math.floor(w)*2+1},(_,i)=>i-Math.floor(w)),cuts=!isGallery&&real?profile.cutouts||[]:[];
 for(const [lo,hi] of [...cuts,...screens])for(const edge of [lo,hi])if(Number.isFinite(edge)&&edge> -Math.floor(w)&&edge<Math.floor(w))ends.push(edge);
 const edges=[...new Set(ends)].sort((a,b)=>a-b);
 for(let i=0;i<edges.length-1;i++){
  const x=edges[i],right=edges[i+1],mid=(x+right)*.5;
  if(cuts.some(([a,b])=>mid>=a&&mid<=b))continue;
  const a=layout.wallSurface(id,profile,x,real),b=layout.wallSurface(id,profile,right,real);
  if(!a||!b||Math.abs(a.d-b.d)>2.45)continue;
  if(isGallery&&Math.abs(mid)>(profile.galleryHalf??w*.78))continue;
  const min=isGallery?gallery[0]:.20;
  const yA=isGallery?gallery[1]:Math.min(profile.height,Math.max(.42,a.y));
  const yB=isGallery?gallery[1]:Math.min(profile.height,Math.max(.42,b.y));
  // On the field side of the actual authored wall. In local model space
  // +Z is behind home; the parent contains the engine's two reflections.
  const dz=isGallery?.105:.074,za=a.d-dz,zb=b.d-dz;
  const r=1-(x+w)/(2*w),s=1-(right+w)/(2*w);
  let spans=[[min,Math.max(yA,yB)]];
  for(const [lo,hi,base,cap] of screens){
   if(mid<lo||mid>hi)continue;
   spans=spans.flatMap(([a,b])=>[[a,Math.min(base,b)],[Math.max(cap,a),b]]).filter(([a,b])=>b-a>1e-5);
  }
  for(const [y,z] of spans){
   const ya=Math.min(yA,z),yb=Math.min(yB,z);
   if(Math.min(ya,yb)<=y)continue;
   quad({p,u},[x,y,za],[right,y,zb],[right,yb,zb],[x,ya,za],
    [[r,(y-min)/(yA-min)],[s,(y-min)/(yB-min)],[s,(yb-min)/(yB-min)],[r,(ya-min)/(yA-min)]]);
  }
 }
 if(!p.length)return null;
 const canvas=document.createElement('canvas');canvas.width=1024;
 // Align raster typography to the metric area it covers. A short padded
 // wall is much wider than it is tall; stretching a 4:1 bitmap blurs text.
 const span=isGallery?gallery[1]-gallery[0]:Math.max(.25,profile.height-.20);
 canvas.height=Math.max(32,Math.min(192,Math.round(canvas.width*span/(2*w))));
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 if(isGallery)layout.paintGallery(ctx,profile,canvas.width,canvas.height);
 else layout.paintWall(ctx,profile,canvas.width,canvas.height);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=1;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();g.computeBoundingSphere();
 const material=new T.MeshStandardMaterial({map:tex,roughness:.95,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-1});
 const m=new T.Mesh(g,material);m.castShadow=false;m.receiveShadow=false;m.name=isGallery?'BBG broadcast gallery':'BBG broadcast padding, signs and portals';
 m.userData.dynamic=true;m.userData.bbgPlateDecoration=true;
 return m;
}
export function makeBackstopVisual(id,real,boards){
 const layout=globalThis.BbgBackstopLayout,profile=layout?.profile(id);
 if(!profile||typeof globalThis.document?.createElement!=='function')return null;
 return cosmetic(()=>{
  const group=new T.Group();group.name='BBG broadcast backstop';
  group.userData.dynamic=true;
  const screens=plateScreens(boards);
  const m=makeBand(layout,id,profile,real,false,screens);if(m)group.add(m);
  if(profile.gallery?.length===2&&profile.gallery[1]>profile.gallery[0]){
   const gallery=makeBand(layout,id,profile,real,true,screens);if(gallery)group.add(gallery);
  }
  if(!group.children.length)return null;
  unique.add(group);
  group.visible=false;group.matrixAutoUpdate=false;
  return group;
 });
}
export function disposeBackstopVisual(group){
 if(!group||!unique.has(group))return;
 unique.delete(group);group.removeFromParent();
 const maps=new Set();
 for(const mesh of group.children){
  mesh.geometry.dispose();maps.add(mesh.material.map);mesh.material.dispose();
 }
 for(const map of maps)map?.dispose();
}

// Quads are supplied TL, TR, BR, BL as viewed from the field in GLB space.
// Use the full atlas with a half-texel inset. A series of short strips shares
// one continuous mapping; there is no new material or per-frame work per sign.
export function makeVenueSigns(park,entry,real,boards,software=false){
 const api=globalThis.BbgRealAds;
 if(!api||!entry?.image||entry.parkId!==park.id)return null;
 return cosmetic(()=>{
  const group=new T.Group(),packs=new Map(),screens=plateScreens(boards);
  group.name='BBG real venue signs';
  group.matrixAutoUpdate=false;
  const {image}=entry;
  for(const s of entry.signs){
   // A verified physical backstop or fence can be a live GLB monitor.
   // Print it only on the simplified stadium with no corresponding screen.
   if(s.liteOnly&&real)continue;
   const location=s.mount==='fence'?'fence':s.mount==='quad'?'structure':'plate';
   // Arbitrary authored quads have no corresponding procedural structure.
   if(!real&&location==='structure')continue;
   const key=location+(s.led?' LED':' print');
   if(!packs.has(key))packs.set(key,{p:[],u:[],ranges:[],location,led:s.led});
   const out=packs.get(key),first=out.p.length/3;
   const [x,y,w,h]=s.src;
   function strip([tl,tr,br,bl],[l,t,r,b]){
    const u0=(x+.5+(w-1)*l)/image.width,u1=(x+.5+(w-1)*r)/image.width;
    const v0=1-(y+.5+(h-1)*t)/image.height,v1=1-(y+.5+(h-1)*b)/image.height;
    quad(out,bl,br,tr,tl,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]]);
   }
   if(s.mount==='fence')api.fencePieces(park,s,strip);
   else if(s.mount==='quad'){
    // Refuse a quad placed on top of a live display. Narrow monitor frames
    // often touch its perimeter, so use the inner bounds, not the outer trim.
    const center=new T.Vector3();
    for(const point of s.corners)center.add(new T.Vector3(...point));
    center.multiplyScalar(.25);
    const overlap=boards?.some(({mesh})=>{
     const b=mesh.geometry.boundingBox;
     if(!b||b.distanceToPoint(center)>.16)return false;
     const size=b.getSize(new T.Vector3());
     return ['x','y','z'].every(k=>size[k]<.32||center[k]>b.min[k]+.015&&center[k]<b.max[k]-.015);
    });
    if(!overlap)strip(s.corners,[0,0,1,1]);
   }else api.wallPieces(park.id,s,real,strip,screens);
   const count=out.p.length/3-first;
   if(count)out.ranges.push({id:s.id,first,count});
  }
  let tex;
  for(const [key,{p,u,ranges,location,led}] of packs){
   if(!p.length)continue;
   if(!tex){
    tex=new T.Texture(image);
    tex.name=park.id+' local sign atlas v'+api.version;
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;tex.needsUpdate=true;
   }
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geometry.setAttribute('uv',new T.Float32BufferAttribute(u,2));
   geometry.computeVertexNormals();geometry.computeBoundingSphere();
   const options={map:tex,alphaTest:.35,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-1};
   const material=led?new T.MeshBasicMaterial({...options,color:0xe5ebec}):
    new T.MeshStandardMaterial({...options,roughness:.91,metalness:0});
   material.name='BBG '+key;
   material.userData.textureSeams=true;
   const mesh=new T.Mesh(geometry,material);
   mesh.name=material.name;mesh.receiveShadow=!led;
   mesh.userData.signRanges=ranges;
   // Match cameras must not treat the extra advertising skin as an obstacle.
   if(!software)mesh.userData.dynamic=true;
   // The CPU fallback uses a painter's algorithm. Oblique camera views can
   // otherwise interleave the short artwork strips with the wider padded
   // wall's triangles. Stay below its distance markers (2) and all players.
   if(software&&!real&&location==='fence')mesh.renderOrder=1;
   if(location==='plate'){
    mesh.userData.bbgPlateDecoration=true;
    // Canvas3D caches the far fence, but draws the pitch backdrop before
    // players in the dynamic pass; keep its labels in that same pass.
    if(software){mesh.userData.dynamic=true;mesh.renderOrder=-1;}
   }
   group.add(mesh);
  }
  if(!group.children.length)return null;
  unique.add(group);
  return group;
 });
}
