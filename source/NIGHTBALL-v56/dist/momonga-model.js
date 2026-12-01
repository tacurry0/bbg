import * as T from './vendor/three.module.min.js';

// A closed sculpt, not a billboard: front/back poles, continuous normals
// and a rounded, thick silhouette that matches the supplied front drawing.
// Coordinates are shared with the 2D artwork in mochi-face.js.
const SCALE=.00255, X=296,Y=620,BASE=.12;
const sx=x=>-(x-X)*SCALE,sy=y=>BASE+(Y-y)*SCALE;
function outlineShape(commands){
 const shape=new T.Shape();
 for(const [cmd,...p] of commands){
  if(cmd==='M')shape.moveTo(...p);
  else if(cmd==='Q')shape.quadraticCurveTo(...p);
  else if(cmd==='C')shape.bezierCurveTo(...p);
  else if(cmd==='L')shape.lineTo(...p);
 }
 shape.closePath();return shape;
}
export function momongaSculpt(commands,cx,cy,depth,segments=96,rings=30){
 // Even ring count keeps the two material hemispheres exactly on the equator.
 rings+=rings%2;
 const curve=outlineShape(commands).getSpacedPoints(segments).slice(0,-1),n=curve.length;
 const pos=[],uv=[],front=[],rear=[];
 const rx=(Math.max(...curve.map(q=>q.x))-Math.min(...curve.map(q=>q.x)))/2;
 const ry=(Math.max(...curve.map(q=>q.y))-Math.min(...curve.map(q=>q.y)))/2;
 const add=(x,y,z)=>{pos.push(sx(x),sy(y),z);uv.push(x/NightMomongaFace.W,1-y/NightMomongaFace.H);};
 add(cx,cy,depth);
 for(let j=1;j<rings;j++){
  const t=j*Math.PI/rings,r=Math.sin(t),z=depth*Math.cos(t);
  // Scale detailed silhouette continuously toward a rounder pole.
  for(const v of curve){
   const dx=v.x-cx,dy=v.y-cy,k=Math.hypot(dx/rx,dy/ry),blend=T.MathUtils.smoothstep(r,.50,1);
   const rr=r*T.MathUtils.lerp(1/k,1,blend);
   add(cx+dx*rr,cy+dy*rr,z);
  }
 }
 const back=pos.length/3;add(cx,cy,-depth);
 for(let i=0;i<n;i++){
  const k=(i+1)%n;
  front.push(0,1+i,1+k);
  for(let j=0;j<rings-2;j++){
   const a=1+j*n+i,b=1+j*n+k,c=a+n,d=b+n;
   (j<rings/2-1?front:rear).push(a,c,b,b,c,d);
  }
  rear.push(back,back-n+k,back-n+i);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([...front,...rear]);g.computeVertexNormals();
 if(g.attributes.normal.getZ(0)<0){
  for(const a of [front,rear])for(let i=0;i<a.length;i+=3)[a[i+1],a[i+2]]=[a[i+2],a[i+1]];
  g.setIndex([...front,...rear]);g.computeVertexNormals();
 }
 const half=indices=>{const h=new T.BufferGeometry();for(const k of ['position','normal','uv'])h.setAttribute(k,g.attributes[k]);h.setIndex(indices);return h;};
 const hull=g.clone(),p=hull.attributes.position,norm=hull.attributes.normal;
 for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+norm.getX(i)*.012,p.getY(i)+norm.getY(i)*.012,p.getZ(i)+norm.getZ(i)*.012);
 p.needsUpdate=true;
 return {full:g,front:half(front),rear:half(rear),hull};
}
function artMaterial(r,render){
 const c=document.createElement('canvas');c.width=NightMomongaFace.W;c.height=NightMomongaFace.H;
 render(c.getContext('2d'),!!r.gl.isSoftwareRenderer);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const m=new T.MeshStandardMaterial({map,roughness:.83,metalness:0});
 m.userData.textureSeams=true;m.userData.mochiShade=true;m.userData.mieSmooth=true;return m;
}
export function momongaAssets(r){
 if(r.momongaAssets)return r.momongaAssets;
 const software=r.gl.isSoftwareRenderer,detail=software?(r.isUniformPreview?76:44):(r.isUniformPreview?128:96),rings=software?(r.isUniformPreview?22:14):(r.isUniformPreview?34:28);
 const body=momongaSculpt(NightMomongaFace.TORSO,296,375,.53,detail,rings);
 const ears=NightMomongaFace.EARS.map(e=>momongaSculpt(e.outline,e.cx,e.cy,.18,software?32:56,software?12:22));
 const tail=momongaSculpt(NightMomongaFace.TAIL,450,285,.31,software?Math.max(36,detail-16):(r.isUniformPreview?100:76),software?(r.isUniformPreview?20:14):24);
 const face={};for(const e of ['neutral','blink','happy','sad','worried','peace','cry'])face[e]=artMaterial(r,(c,outline)=>NightMomongaFace.draw(c,e,outline));
 return r.momongaAssets={body,ears,tail,face,rear:artMaterial(r,(c,outline)=>NightMomongaFace.draw(c,'rear',outline)),
  plume:artMaterial(r,(c,outline)=>NightMomongaFace.drawTail(c,false)),
  fur:new T.MeshStandardMaterial({color:0xfffefd,roughness:.87}),
  ink:new T.MeshBasicMaterial({color:0x121212,side:T.BackSide})};
}
export function buildMomonga(r,p,m){
 const a=momongaAssets(r),root=new T.Group();root.name='momonga-neckless-body';m.model.add(root);
 const add=(geometry,material,parent,name)=>{
  const obj=r.mesh(geometry,material,parent);obj.name=name;obj.castShadow=obj.receiveShadow=true;return obj;
 };
 const face=add(a.body.front,a.face.neutral,root,'momonga-face');
 const rear=add(a.body.rear,a.rear,root,'momonga-back');
 if(!r.gl.isSoftwareRenderer){const hull=add(a.body.hull,a.ink,root,'momonga-outline');hull.castShadow=hull.receiveShadow=false;}
 // Separate rounded ears blend into the torso rather than creating radial
 // pinches from the cheek and ear silhouette all the way to the nose.
 const earRoots=[];
 for(const [index,ear] of a.ears.entries()){
  // Place a joint at the ear's own center, leaving the neutral silhouette
  // unchanged; the sad expression can lower and tilt the ears naturally.
  const ref=NightMomongaFace.EARS[index],ex=sx(ref.cx),ey=sy(ref.cy),earRoot=new T.Group();
  earRoot.name='momonga-ear-'+index;earRoot.position.set(ex,ey,-.025);root.add(earRoot);
  const f=add(ear.front,a.face.neutral,earRoot,'momonga-ear-front'),b=add(ear.rear,a.rear,earRoot,'momonga-ear-back');
  f.position.set(-ex,-ey,0);b.position.copy(f.position);
  if(!r.gl.isSoftwareRenderer){const hull=add(ear.hull,a.ink,earRoot,'momonga-ear-outline');hull.position.copy(f.position);hull.castShadow=hull.receiveShadow=false;}
  earRoots.push({root:earRoot,ey,sign:Math.sign(ex)});
 }
 // The giant pale blue tail is a separate volumetric object rooted at the
 // lower back. Its asymmetry gives the correct front/right and back/left views.
 const tail=new T.Group();tail.name='momonga-plume-tail';tail.position.set(-.28,.43,-.56);root.add(tail);
 const tf=add(a.tail.front,a.plume,tail,'momonga-tail-front'),tr=add(a.tail.rear,a.plume,tail,'momonga-tail-back');
 for(const q of [tf,tr])q.position.set(.28,-.35,0);

 // Tiny rounded toe/finger lobes on the skinned paws, not human shoes.
 const paws=[...p.hands,...p.feet].map((paw,i)=>{
  const details=new T.Group();details.name='momonga-paw-digits';paw.add(details);
  for(const x of [-.52,0,.52]){
   const toe=r.ellipsoid(details,[.32,.35,.48],[x,i<2?-.63:-.45,i<2?.08:.43],a.fur,true);
   if(!r.gl.isSoftwareRenderer){
    const edge=r.mesh(toe.geometry,a.ink,toe);edge.scale.setScalar(1.065);
   }
  }
  return details;
 });
 // Two fingers with separate rounded tips on each real 3D paw.
 // The original round hand supplies the palm; curled lower digits are
 // hidden only whilst the V-sign is active.
 const peace=p.hands.map((paw,i)=>{
  const sign=i?1:-1,group=new T.Group();group.name='momonga-peace-hand-'+i;paw.add(group);
  group.rotation.z=sign*.63;
  for(const [offset,tilt] of [[-.48,.30],[.48,-.30]]){
   const finger=r.ellipsoid(group,[.36,.96,.42],[offset,1.03,.08],a.fur,true);
   finger.name='momonga-peace-finger';finger.rotation.z=tilt;
   if(!r.gl.isSoftwareRenderer){const edge=r.mesh(finger.geometry,a.ink,finger);edge.scale.setScalar(1.075);edge.castShadow=edge.receiveShadow=false;}
  }
  group.visible=false;return group;
 });
 root.visible=false;for(const detail of paws)detail.visible=false;
 return {root,face,rear,tail,paws,peace,earRoots};
}
export function momongaExpression(r,p,expression){
 const a=momongaAssets(r),parts=p.mochiParts.momonga;
 parts.face.material=a.face[expression]||a.face.neutral;
 for(let i=0;i<2;i++){parts.peace[i].visible=expression==='peace';parts.paws[i].visible=expression!=='peace';}
 for(const ear of parts.earRoots){ear.root.rotation.z=expression==='cry'?ear.sign*-.36:0;ear.root.position.y=ear.ey-(expression==='cry'?.065:0);}
}
