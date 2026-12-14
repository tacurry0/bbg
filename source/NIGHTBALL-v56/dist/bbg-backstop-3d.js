import * as T from './vendor/three.module.min.js';

const paintRng=()=>{let s=182082439;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);};
const unique=new WeakSet();
// THREE resource UUID creation draws from the global RNG. Do not let
// purely visual overlays consume any of the match's random stream.
function cosmetic(make){const real=Math.random;Math.random=paintRng();try{return make();}finally{Math.random=real;}}
function quad(out,a,b,c,d,uv){
 out.p.push(...a,...b,...c,...a,...c,...d);out.u.push(...uv[0],...uv[1],...uv[2],...uv[0],...uv[2],...uv[3]);
}
function makeBand(layout,id,profile,real,isGallery){
 const w=real?Math.min(40,profile.half):Math.max(20,profile.half),p=[],u=[],gallery=profile.gallery;
 const ends=Array.from({length:Math.floor(w)*2+1},(_,i)=>i-Math.floor(w)),cuts=!isGallery&&real?profile.cutouts||[]:[];
 for(const [lo,hi] of cuts)for(const edge of [lo,hi])if(Number.isFinite(edge)&&edge> -Math.floor(w)&&edge<Math.floor(w))ends.push(edge);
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
  quad({p,u},[x,min,za],[right,min,zb],[right,yB,zb],[x,yA,za],[[r,0],[s,0],[s,1],[r,1]]);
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
export function makeBackstopVisual(id,real){
 const layout=globalThis.BbgBackstopLayout,profile=layout?.profile(id);
 if(!profile||typeof globalThis.document?.createElement!=='function')return null;
 return cosmetic(()=>{
  const group=new T.Group();group.name='BBG broadcast backstop';
  group.userData.dynamic=true;
  const m=makeBand(layout,id,profile,real,false);if(m)group.add(m);
  if(profile.gallery?.length===2&&profile.gallery[1]>profile.gallery[0]){
   const gallery=makeBand(layout,id,profile,real,true);if(gallery)group.add(gallery);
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
 for(const mesh of group.children){mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();}
}
