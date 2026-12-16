// Web port of mascot_face_finish and the separate Momonga plush patch.
// Geometry and textures are shared by renderer. Morph weights belong to each actor.
import * as T from './vendor/three.module.min.js';
const V=T.Vector3, smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const gaussian=x=>Math.exp(-x*x);
function random(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function morph(g,offsets){
 g.morphTargetsRelative=true;
 g.morphAttributes.position=offsets.map(a=>new T.Float32BufferAttribute(a,3));
}
export function sculptHead(g,mie){
 const {position:p,normal:n,uv}=g.attributes,delta=[];
 for(let i=0;i<p.count;i++){
  const v=new V().fromBufferAttribute(p,i),x=Math.abs(v.x);
  if(mie){
   const u=uv.getX(i)*512,y=(1-uv.getY(i))*416;
   const d=Math.hypot((Math.abs(u-256)-94)/43,(y-242)/44);
   if(v.z>0)v.addScaledVector(new V().fromBufferAttribute(n,i),.020*(1-smooth(.22,1.05,d)));
   else v.z-=.008*smooth(1.30,1.60,v.y)*smooth(.09,.23,-v.z);
  }else{
   const k=gaussian((x-.34)/.19)*gaussian((v.y-.91)/.17)*smooth(.03,.30,Math.abs(v.z))*smooth(.14,.30,x)*smooth(.66,.80,v.y);
   const sx=Math.sign(v.x)*k,sz=Math.sign(v.z)*k;
   v.x+=.023*sx;v.y-=.018*k;v.z+=.037*sz;
   delta.push(.034*sx,-.046*k,.020*sz);
  }
  p.setXYZ(i,v.x,v.y,v.z);
 }
 g.computeVertexNormals();
 if(!mie)morph(g,[delta]);
}

export function fabric(mie){
 const rand=random(287),data=new Uint8Array(256*256*4);
 for(let i=0;i<data.length;i+=4){
  data[i]=128+90*(rand()-.5);data[i+1]=128+60*(rand()-.5);data[i+2]=250;data[i+3]=255;
 }
 const map=new T.DataTexture(data,256,256);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,3);
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
 if(!mie)return {map};
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=416;
 const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,512,416);
 for(const x of [162,350]){
  const grad=c.createRadialGradient(x,242,32,x,242,45);
  grad.addColorStop(0,'#444');grad.addColorStop(1,'white');
  c.fillStyle=grad;c.fillRect(x-46,196,92,92);
 }
 return {map,eyes:new T.CanvasTexture(canvas)};
}
export function finishFace(mat,f,mie,front,form){
 mat.normalMap=f.map;mat.normalScale.setScalar(mie?.11:.035);
 mat.roughness=mie?.90:.73;
 if(!mie||!front)return;
 mat.roughnessMap=f.eyes;
 if(form==='round-eyes')return;
 const c=mat.map.image.getContext('2d');
 for(const x of [162,350]){
  const grad=c.createRadialGradient(x-12,222,1,x-12,222,22);
  grad.addColorStop(0,'#89929f');grad.addColorStop(.55,'#41414d');grad.addColorStop(1,'#19161c');
  c.fillStyle=grad;c.beginPath();c.ellipse(x-9,226,20.5,15.5,-.36,0,Math.PI*2);c.fill();
 }
}

const locks=[
 [.24,.40,.69,.036],[.34,-.74,.74,.051],[.47,.60,.84,.071],[.57,-.49,.78,.076],
 [.69,1.46,.83,.069],[.73,-1.32,.72,.064],[.83,.34,.75,.054],[.90,-.88,.70,.044],
 [.87,2.70,.69,.042],[.62,-2.48,.85,.043]
];
function bend(g,box){
 const p=g.attributes.position,mid=[],tip=[];
 for(let i=0;i<p.count;i++){
  const u=smooth(.18,1,(p.getY(i)-box.min.y)/(box.max.y-box.min.y)),m=u*u*(1-u)*1.7;
  mid.push(-.10*m,0,.070*m);tip.push(-.068*u**3,0,-.059*u**3);
 }
 morph(g,[mid,tip]);
}
function plume(g){
 g.computeBoundingBox();
 const box=g.boundingBox.clone(),center=box.getCenter(new V()),size=box.getSize(new V());
 const {position:p,normal:n}=g.attributes,colors=[];
 for(let i=0;i<p.count;i++){
  const v=new V().fromBufferAttribute(p,i),normal=new V().fromBufferAttribute(n,i);
  const u=(v.y-box.min.y)/size.y,s=-2*(v.x-center.x)/size.x,d=2*(v.z-center.z)/size.z;
  const angle=Math.atan2(d+.20*normal.z,s-.20*normal.x);
  let nap=0,groove=0;
  for(const [h,a,width,lift] of locks){
   const w=T.MathUtils.euclideanModulo(angle-a+Math.PI,2*Math.PI)-Math.PI;
   const flank=gaussian(w/width),t=u-h-.078*Math.sin(1.48*w)-.042*w*Math.abs(w);
   nap+=gaussian(t/(t<0?.123:.043))*flank*lift;
   groove=Math.max(groove,gaussian((t-.041)/.024)*flank);
  }
  const collar=(1-smooth(.08,.50,u))*(1-smooth(-.30,.65,s));
  const shoulder=smooth(.42,.82,u)*(1-smooth(.92,1.01,u));
  const tips=Math.sin(u*56+1.53*Math.sin(angle*2))*Math.sin(u*27-angle*2);
  const wisp=.008*tips+.013*shoulder*Math.max(0,1-Math.abs(d)*1.43)**2*Math.max(0,tips);
  v.addScaledVector(normal,nap*.62-groove*.005+wisp*smooth(.21,.55,u));
  v.x+=.094*collar;v.y+=.024*collar;
  v.z+=.20*collar-.057*gaussian((u-.43)/.19)*gaussian((s+.15)/.51)*smooth(.36,.89,d);
  p.setXYZ(i,v.x,v.y,v.z);
  colors.push(...new T.Color(0x8cb5cc).lerp(new T.Color(0xd9ecf2),.20+.36*u+nap*3-.09*groove).toArray());
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();bend(g,box);g.computeBoundingBox();
 return box;
}
function mask(v,n,kind){
 const x=Math.abs(v.x),z=Math.abs(v.z),side=Math.abs(n.x);
 if(kind==='tail')return .6+.4*smooth(.34,1.31,v.y);
 if(kind==='ear')return smooth(1.16,1.41,v.y)*smooth(.33,.68,side+.72*Math.abs(n.y))*(1-smooth(.075,.16,z));
 if(kind==='coat')return .62*smooth(.45,.79,side)*(1-smooth(.25,.37,z));
 return smooth(.465,.61,x)*smooth(.49,.62,v.y)*(1-smooth(.98,1.12,v.y))*smooth(.32,.70,side)*(1-smooth(.20,.39,z));
}
// Area-weighted sampling keeps the density stable at the poles of the sculpt.
function pile(source,kind,count,thin,seed,box){
 const rand=random(seed),blue=kind==='tail',ear=kind==='ear',coat=kind==='coat';
 const {position:p,normal:n}=source.attributes,ix=source.index.array;
 const pos=[],norm=[],color=[],indices=[],areas=[],triangles=[];
 const read=(attr,i)=>new V().fromBufferAttribute(attr,i);
 let total=0;
 for(let i=0;i<ix.length;i+=3){
  const a=read(p,ix[i]),b=read(p,ix[i+1]),c=read(p,ix[i+2]);
  const weight=mask(a.clone().add(b).add(c).multiplyScalar(1/3),read(n,ix[i]).add(read(n,ix[i+1])).add(read(n,ix[i+2])).normalize(),kind);
  if(!weight)continue;
  total+=weight*b.sub(a).cross(c.sub(a)).length();areas.push(total);triangles.push(i);
 }
 const root=new T.Color(blue?0x87bacd:0xd4d4d1),tip=new T.Color(blue?0xc2e0eb:0xf6f4ec);
 for(let j=0;j<count&&total;j++){
  let lo=0,hi=areas.length-1;
  const pick=rand()*total;
  while(lo<hi){const mid=(lo+hi)>>1;if(areas[mid]<pick)lo=mid+1;else hi=mid;}
  const k=triangles[lo],a=Math.sqrt(rand()),b=rand()*a;
  const sample=attr=>read(attr,ix[k]).multiplyScalar(1-a).addScaledVector(read(attr,ix[k+1]),a-b).addScaledVector(read(attr,ix[k+2]),b);
  const v=sample(p),normal=sample(n).normalize(),sign=Math.sign(v.x);
  const flow=blue?new V(-.46+.36*Math.sin(v.y*6.2+v.z*3.8),.7,.29*Math.sin(v.x*6.5-v.y*2.4)):
   ear?new V(sign*.36,1,.21):coat?new V(sign*.35,-1,.23):new V(sign,-.25+(v.y-.77)*2.35,.21);
  flow.addScaledVector(normal,-flow.dot(normal)).normalize();
  const side=normal.clone().cross(flow).normalize(),lean=.31+.51*rand(),curl=rand()-.5;
  const across=side.clone().addScaledVector(normal,curl*.7).normalize();
  let length=blue?.053+.056*rand():ear?.012+.026*rand():coat?.009+.010*rand():.045+.041*rand();
  if(blue&&v.z>.21&&v.y<1.01)length*=.61;
  const width=(blue?.011+.016*rand():.009+.013*rand())*(ear||coat?.55:1)*(thin?.37:1);
  const shade=.88+.22*rand();
  for(let row=0;row<=3;row++){
   const t=row/3,h=width*(.44+.32*Math.sin(t*Math.PI))*(1-t*.98)**.61;
   const pt=v.clone().addScaledVector(normal,length*(t*1.32-t*t*.72)-.004)
    .addScaledVector(flow,length*(t*lean+t*t*(.86-lean*.31))).addScaledVector(side,length*.32*Math.sin(t*2.9)*curl);
   const index=pos.length/3,col=root.clone().lerp(tip,t).multiplyScalar(shade);
   for(const offset of [-h,h]){
    pos.push(...pt.clone().addScaledVector(across,offset).toArray());norm.push(...normal.toArray());color.push(...col.toArray());
   }
   if(row)indices.push(index-2,index-1,index,index,index-1,index+1);
  }
 }
 const g=new T.BufferGeometry();
 for(const [key,data] of [['position',pos],['normal',norm],['color',color]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
 g.setIndex(indices);if(blue)bend(g,box);
 return g;
}

export function plushAssets(body,ears,tail){
 const box=plume(tail.full);
 const layers=(g,kind,base,fine,seed)=>[
  pile(g,kind,base,false,seed,box),pile(g,kind,fine,true,seed+109,box)
 ];
 const cheeks=layers(body.full,'cheek',730,1490,724923);
 cheeks.push(pile(body.full,'coat',650,true,712814));
 // Thin the drawn outline only underneath the white pile.
 for(const part of [body,...ears]){
  const p=part.hull.attributes.position,q=part.full.attributes.position,n=part.full.attributes.normal;
  for(let i=0;i<p.count;i++){
   const v=new V().fromBufferAttribute(q,i),w=mask(v,new V().fromBufferAttribute(n,i),part===body?'cheek':'ear');
   v.lerp(new V().fromBufferAttribute(p,i),1-.96*smooth(.05,.55,w));
   p.setXYZ(i,v.x,v.y,v.z);
  }
 }
 return {cheeks,ears:ears.map((e,i)=>layers(e.full,'ear',190,310,274122+i)),
  tail:layers(tail.full,'tail',1550,4750,277423),
  mat:new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),
  core:new T.MeshStandardMaterial({vertexColors:true,roughness:.94})};
}
export function mountPile(assets,geometries,anchor){
 const meshes=[];
 for(const [i,g] of geometries.entries()){
  const lod=new T.LOD(),mesh=new T.Mesh(g,assets.mat);
  mesh.name=anchor.name+'-pile-'+i;mesh.position.copy(anchor.position);
  lod.addLevel(mesh,0);lod.addLevel(new T.Group(),i?9:23,.1);
  // Use the actor origin for distance, even when vertices have an offset.
  anchor.parent.add(lod);meshes.push(mesh);
 }
 return meshes;
}
export function poseFinish(m,time,running,sprint,idle,low){
 if(m.mode==='momonga'&&m.momonga.flex){
  const mid=running?sprint:idle*.35,tip=running?Math.sin(time*.016)*.65+sprint*.35:idle*.48;
  for(const mesh of m.momonga.flex){
   mesh.morphTargetInfluences[0]=mid;mesh.morphTargetInfluences[1]=tip;
  }
  for(const lod of m.momonga.fine)lod.visible=!low;
 }else if(m.mode==='mochi'||m.mode==='mochi-lion'){
  const t=(time*.0027)%1,amount=running?smooth(0,.13,t)*(1-smooth(.18,.48,t)):.09*(1+idle);
  for(const mesh of [m.face,m.rear,m.edge])if(mesh?.morphTargetInfluences)mesh.morphTargetInfluences[0]=amount;
 }
}
