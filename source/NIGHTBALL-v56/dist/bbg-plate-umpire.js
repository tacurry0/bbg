import * as T from './vendor/three.module.min.js';

const colors={jacket:0x202737,pants:0x554b49,mask:0x343e49,skin:0xa77d61,shoe:0x25272a,lining:0x707977};
const state=new WeakMap(),part=new T.Matrix4();
export function makePlateUmpire(){
 const rng=Math.random;let uuid=19274;
 Math.random=()=>((uuid=(Math.imul(1664525,uuid)+1013904223)>>>0)/4294967296);
 try{
  const vertices=[],color=[],base=new T.BoxGeometry(1,1,1),sphere=new T.IcosahedronGeometry(1,0),v=new T.Vector3(),rgb=new T.Color();
  function piece(geo,width,height,depth,x,y,z,c,rx=0,rz=0){
   const transform=new T.Object3D();transform.position.set(x,y,z);transform.rotation.set(rx,0,rz);transform.scale.set(width,height,depth);transform.updateMatrix();
   part.copy(transform.matrix);rgb.setHex(c);
   const p=geo.attributes.position,index=geo.index,n=index?.count??p.count;
   for(let i=0;i<n;i++){v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(part);vertices.push(v.x,v.y,v.z);color.push(rgb.r,rgb.g,rgb.b);}
  }
  piece(base,.85,1.05,.56,0,1.12,.04,colors.jacket,-.15,0);
  piece(base,.59,.49,.10,0,1.30,.35,colors.mask,-.12,0);
  piece(sphere,.29,.30,.27,0,1.93,.12,colors.skin);
  piece(base,.48,.12,.48,0,2.15,.10,colors.jacket);
  piece(base,.45,.045,.28,0,2.105,.34,colors.mask);
  for(const s of [-1,1]){
   piece(base,.27,.67,.26,s*.23,.38,-.04,colors.pants,.08,s*.13);
   piece(base,.31,.11,.42,s*.30,.06,.075,colors.shoe);
   piece(base,.20,.48,.23,s*.48,1.16,.16,colors.jacket,-.49,s*.32);
   piece(sphere,.105,.105,.088,s*.40,.973,.29,colors.skin);
   piece(base,.035,.35,.035,s*.184,1.91,.405,colors.mask,-.10);
   piece(base,.18,.065,.055,s*.33,1.56,.34,colors.jacket);
  }
  for(const y of [1.77,1.86,1.97,2.05])piece(base,.39,.026,.035,0,y,.417,y===1.97?colors.lining:colors.mask);
  base.dispose();sphere.dispose();
  const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices,3)).setAttribute('color',new T.Float32BufferAttribute(color,3));
  geometry.computeVertexNormals();
  const visual=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
  visual.name='bbg-plate-umpire';visual.userData.dynamic=true;visual.visible=false;visual.castShadow=false;visual.receiveShadow=false;
  return visual;
 }finally{Math.random=rng;}
}
export function syncPlateUmpire(renderer,g){
 const life=globalThis.BbgPlateLife,visible=life?.plateVisible(g,renderer.canvas?.dataset.cameraView)||(g?.studioPreview&&g.centerFieldView);
 let m=state.get(renderer);
 if(!visible){if(m)m.visible=false;return;}
 if(!m){m=makePlateUmpire();renderer.scene.add(m);state.set(renderer,m);}
 const side=g.battingHand==='L'?1:-1;
 m.position.set(side*.82,.015,-2.13);
 m.rotation.y=side*-.14;
 m.scale.set(.93,.92,.92);
 m.visible=true;
}
