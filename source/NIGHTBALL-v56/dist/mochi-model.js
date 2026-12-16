import {sculptHead,fabric,finishFace} from './mascot-finish.js?v=405';
import * as T from './vendor/three.module.min.js';
import {buildYosi,yosiAssets,yosiExpression,yosiRig,syncYosiPose} from './yosi-model.js?v=303';
import {buildUG,ugAssets,ugRig} from './studio-ug-model.js?v=405';
import {buildMomonga,momongaAssets,momongaExpression,applyMomongaForm} from './momonga-model.js?v=405';

// A single closed, convex-in-depth sculpt from the ear tips to the rounded
// belly. There is no separate neck, flat facial plate or black side band.
// +X is viewer-left on the reflected NIGHTBALL field.
const CX=256,CY=270,SX=.00285,SY=.00335,BASE=.12,BASE_Y=505;
const SHIRT_Y=.65,LOW_Y=.17,DEPTH=.54,TAU=Math.PI*2;
const py=y=>BASE+(BASE_Y-y)*SY;
// Miichan is sculpted separately: flat-ish broad crown, rounded upright ears,
 // wide cheeks, a narrow continuous neckless torso and rounded belly.
function mieContour(){
 const s=new T.Shape();s.moveTo(27,225);
 s.quadraticCurveTo(24,185,53,150);s.lineTo(53,68);
 s.quadraticCurveTo(52,37,82,37);s.quadraticCurveTo(116,37,193,77);
 s.quadraticCurveTo(256,65,319,77);s.quadraticCurveTo(396,37,430,37);
 s.quadraticCurveTo(460,37,459,68);s.lineTo(459,150);
 s.quadraticCurveTo(488,185,485,225);s.quadraticCurveTo(487,309,408,338);
 s.quadraticCurveTo(386,349,361,353);s.quadraticCurveTo(380,371,376,413);
 s.quadraticCurveTo(372,467,335,480);s.quadraticCurveTo(310,492,256,491);
 s.quadraticCurveTo(202,492,177,480);s.quadraticCurveTo(140,467,136,413);
 s.quadraticCurveTo(132,371,151,353);s.quadraticCurveTo(126,349,104,338);
 s.quadraticCurveTo(25,309,27,225);return s;
}
function contour(){
 const s=new T.Shape();s.moveTo(27,238);
 s.quadraticCurveTo(29,163,106,143);s.lineTo(136,64);s.quadraticCurveTo(139,53,150,61);
 s.lineTo(207,105);s.quadraticCurveTo(256,88,306,105);s.lineTo(363,61);
 s.quadraticCurveTo(376,53,380,69);s.lineTo(402,142);s.quadraticCurveTo(480,166,485,243);
 s.quadraticCurveTo(493,322,420,352);
 s.quadraticCurveTo(443,402,404,441);s.quadraticCurveTo(355,492,256,491);
 s.quadraticCurveTo(157,492,108,441);s.quadraticCurveTo(69,402,92,352);
 s.quadraticCurveTo(19,329,27,238);return s;
}
export function mochiHeadGeometry(segments=88,rings=28,variant='mochi'){
 const depth=variant==='mie'?.51:DEPTH,curve=(variant==='mie'?mieContour():contour()).getSpacedPoints(segments).slice(0,-1),n=curve.length,v=[0,py(CY),depth],indices=[],uv=[.5,1-CY/416];
 for(let j=1;j<rings;j++){
  const t=j/rings*Math.PI,r=Math.sin(t),z=depth*Math.cos(t);
  for(const q of curve){
   // Stay ellipsoidal around the front/back poles; introduce the ear and
   // cheek silhouette only toward the outer rings. This avoids pinched
   // radial creases running through the face.
   const dx=q.x-CX,dy=q.y-CY,k=Math.hypot(dx/218,dy/207),blend=T.MathUtils.smoothstep(r,.32,1);
   const rr=r*T.MathUtils.lerp(1/k,1,blend),x=-dx*rr*SX,y=CY+dy*rr;
   v.push(x,py(y),z);uv.push(.5-x/(SX*512),1-y/416);
  }
 }
 const back=v.length/3;v.push(0,py(CY),-depth);uv.push(.5,1-CY/416);
 for(let i=0;i<n;i++){const next=(i+1)%n;indices.push(0,1+i,1+next);for(let j=0;j<rings-2;j++){const a=1+j*n+i,b=1+j*n+next,c=a+n,d=b+n;indices.push(a,c,b,b,c,d);}indices.push(back,back-n+next,back-n+i);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 if(g.attributes.normal.getZ(0)<0){for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];g.setIndex(indices);g.computeVertexNormals();}
 return g;
}
// Cut only the material boundary, interpolating the SAME surface normals.
// Fur uses identical X/Y projection on both hemispheres, so the one brown
// patch wraps over the same anatomical ear and cheek without a mirror seam.
// Jersey is cylindrically mapped on the lower part of the sculpt.
function surfaces(full){
 const pos=full.attributes.position,norm=full.attributes.normal,ix=full.index.array;
 const delta=full.morphAttributes.position?.[0];
 const buckets=Array.from({length:3},()=>({p:[],n:[],uv:[],d:[]}));
 const vert=i=>({p:new T.Vector3().fromBufferAttribute(pos,i),n:new T.Vector3().fromBufferAttribute(norm,i),d:delta&&new T.Vector3().fromBufferAttribute(delta,i)});
 function clip(poly,above){
  const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=above?a.p.y>=SHIRT_Y:a.p.y<=SHIRT_Y,ib=above?b.p.y>=SHIRT_Y:b.p.y<=SHIRT_Y;
   if(ia)out.push(a);if(ia!==ib){const t=(SHIRT_Y-a.p.y)/(b.p.y-a.p.y);out.push({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),d:a.d?.clone().lerp(b.d,t)});}
  }return out;
 }
 function emit(poly,kind){
  const b=buckets[kind];for(let i=1;i<poly.length-1;i++){
   const tri=[poly[0],poly[i],poly[i+1]],u=tri.map(({p})=>kind===2?.5+Math.atan2(p.x,p.z)/TAU:.5-p.x/(SX*512));
   if(kind===2&&Math.max(...u)-Math.min(...u)>.5)for(let j=0;j<3;j++)if(u[j]<.5)u[j]+=1;
   tri.forEach(({p,n,d},j)=>{if(d)b.d.push(...d.toArray());b.p.push(...p.toArray());b.n.push(...n.toArray());b.uv.push(u[j],kind===2?T.MathUtils.clamp((p.y-LOW_Y)/(SHIRT_Y-LOW_Y),0,1):1-(BASE_Y-(p.y-BASE)/SY)/416);});
  }
 }
 for(let i=0;i<ix.length;i+=3){const tri=[vert(ix[i]),vert(ix[i+1]),vert(ix[i+2])];emit(clip(tri,true),tri.reduce((s,v)=>s+v.p.z,0)>=0?0:1);emit(clip(tri,false),2);}
 return buckets.map(b=>{const g=new T.BufferGeometry();if(delta){g.morphTargetsRelative=true;g.morphAttributes.position=[new T.Float32BufferAttribute(b.d,3)];}g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));return g;});
}
export function mochiSurfaces(segments=88,rings=28,variant='mochi'){const g=mochiHeadGeometry(segments,rings,variant),parts=surfaces(g);g.dispose();return parts;}
function assets(r,variant='mochi'){
 const key=variant==='mie'?'mieAssets':'mochiAssets';
 if(r[key])return r[key];
 const face={},software=r.gl.isSoftwareRenderer;
 const finish=software?null:fabric(variant==='mie');
 function material(expression,form){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=416;
  (variant==='mie'?NightMieFace:NightMochiFace).draw(canvas.getContext('2d'),expression,false,form);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
  const mat=new T.MeshStandardMaterial({map:texture,roughness:.88,metalness:0});mat.userData.textureSeams=true;mat.userData.mochiShade=true;mat.userData.mieSmooth=variant==='mie';
  if(finish)finishFace(mat,finish,variant==='mie',expression!=='rear',form);
  return mat;
 }
 if(variant==='mie'){
  for(const form of (globalThis.NightCustomTeams?.MIE_FORMS||['smile']))face[form]=material('neutral',form);
 }else{
  for(const e of ['neutral','blink','happy','sad','worried'])face[e]=material(e);
 }
 const full=mochiHeadGeometry(software?(variant==='mie'&&r.isUniformPreview?72:56):(variant==='mie'?96:88),software?(variant==='mie'&&r.isUniformPreview?24:18):(variant==='mie'?32:28),variant);
 if(finish)sculptHead(full,variant==='mie');
 const parts=surfaces(full);
 const outline=full.clone(),p=outline.attributes.position,n=outline.attributes.normal;
 for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*.013,p.getY(i)+n.getY(i)*.013,p.getZ(i)+n.getZ(i)*.013);
 p.needsUpdate=true;full.dispose();
 return r[key]={parts,outline,face,rear:material('rear'),fur:new T.MeshStandardMaterial({color:0xfffdfb,roughness:.9}),ink:new T.MeshBasicMaterial({color:0x17151a,side:T.BackSide}),mane:new T.MeshStandardMaterial({color:0xf7c849,roughness:1,normalMap:finish?.map||null,normalScale:new T.Vector2(.28,.28)})};
}
function build(r,p){
 const a=assets(r),headHidden=p.head.children.map(m=>[m,m.visible]);
 const keep=[p.head,...p.hands,...p.arms,...p.cuffs,...p.forearms,p.bat,p.elbowGuard];
 const bodyHidden=p.body.children.filter(m=>!keep.includes(m)).map(m=>[m,m.visible]);
 const rootHidden=p.root.children.filter(m=>m!==p.body&&!p.feet.includes(m)).map(m=>[m,m.visible]);
 const footHidden=p.feet.flatMap(f=>f.children.map(m=>[m,m.visible]));
 const handHidden=p.hands.flatMap(h=>h.children.filter(m=>m!==p.glove).map(m=>[m,m.visible]));
 const model=new T.Group();model.name='mochinyami-round-body';p.body.add(model);
 const face=r.mesh(a.parts[0],a.face.neutral,model);face.name='mochinyami-face';face.castShadow=true;face.receiveShadow=true;
 const rear=r.mesh(a.parts[1],a.rear,model);rear.name='mochinyami-rear';rear.castShadow=true;rear.receiveShadow=true;
 const jerseyMat=p.torsoMat.clone();jerseyMat.userData.mochiShade=true;jerseyMat.userData.textureSeams=true;jerseyMat.userData.mochiWrap=true;const torso=r.mesh(a.parts[2],jerseyMat,model);torso.name='mochinyami-jersey';torso.castShadow=true;torso.receiveShadow=true;
 let edge=null;if(!r.gl.isSoftwareRenderer){edge=r.mesh(a.outline,a.ink,model);edge.name='mochinyami-silhouette';}
 const hat=new T.Group();hat.position.set(0,1.385,.09);hat.scale.set(.56,.53,.66);model.add(hat);
 const helmet=['batter','runner','catcher'].includes(p.role);
 const crown=r.mesh(helmet?r.helmetGeometry:r.capGeometry,p.capMat,hat);if(helmet)crown.position.y=.055;crown.castShadow=true;
 r.mesh(helmet?r.helmetVisorGeometry:r.capVisorGeometry,p.visorMat,hat).castShadow=true;
 const logo=r.mesh(new T.PlaneGeometry(.20,.20),new T.MeshBasicMaterial({map:p.logoTex,transparent:true,depthWrite:false}),hat);logo.renderOrder=10;logo.position.set(0,.25,.418);logo.scale.x=-1;
 const tail=new T.Group();tail.name='miichan-tail';tail.position.set(.08,.32,-.32);model.add(tail);tail.visible=false;
 const tailCurve=new T.CatmullRomCurve3([[0,0,0],[.12,-.02,-.13],[.26,.015,-.17],[.39,.08,-.13],[.43,.15,-.10]].map(q=>new T.Vector3(...q)));
 const tailGeo=new T.TubeGeometry(tailCurve,18,.044,10,false);r.mesh(tailGeo,a.fur,tail).castShadow=true;
 const tip=tailCurve.getPoint(1);r.ellipsoid(tail,[.044,.044,.044],tip.toArray(),a.fur,true);
 if(!r.gl.isSoftwareRenderer){const shell=r.mesh(new T.TubeGeometry(tailCurve,18,.053,10,false),a.ink,tail);shell.name='miichan-tail-ink';}
 const mane=new T.Group();model.add(mane);
 for(let i=0;i<13;i++){const t=i/13*TAU;r.ellipsoid(mane,[.16,.17,.16],[Math.cos(t)*.58,1.03+Math.sin(t)*.43,-.06],a.mane,true);}
 const pawEdges=r.gl.isSoftwareRenderer?[]:[...p.hands,...p.feet].map(part=>{
  const edge=r.mesh(part.geometry,a.ink,part);edge.scale.setScalar(1.075);edge.visible=false;return edge;
 });
 return p.mochiParts={model,face,rear,torso,mane,hat,tail,edge,pawEdges,headHidden,bodyHidden,rootHidden,footHidden,handHidden,armGeometries:p.arms.map(m=>m.geometry),handMats:p.hands.map(m=>m.material),forearmMats:p.forearms.map(m=>m.material),eyes:p.eyes,mode:'normal'};
}
export function styleMochi(r,p,model,form='normal'){
 const yosi=typeof model==='string'&&/^yosi-(rabbit|bear|cat|pig|dog|chick)$/.test(model),type=yosi?model.slice(5):null;
 const ug=typeof model==='string'&&model.startsWith('ug-');
 const mode=yosi||ug||['mochi','mochi-lion','mie','momonga'].includes(model)?model:'normal';
 if(mode==='normal'&&!p.mochiParts)return;
 const m=p.mochiParts||build(r,p),a=assets(r,mode==='mie'?'mie':'mochi'),on=mode!=='normal',mie=mode==='mie',momo=mode==='momonga';
 if(momo&&!m.momonga)m.momonga=buildMomonga(r,p,m);
 if(yosi){m.yosiParts??={};m.yosiParts[type]??=buildYosi(r,p,m,type);}
 if(ug){m.ugParts??={};m.ugParts[model]??=buildUG(r,p,m,model);}
 const rig=ug?ugRig(model):yosi?yosiRig(type):null;
 const ugMats=ug?ugAssets(r,model):null;
 const fur=yosi?yosiAssets(r,type).fur:momo?momongaAssets(r).fur:a.fur;
 if(m.mode!==mode){
  if(on){
   m.face.geometry=a.parts[0];m.rear.geometry=a.parts[1];m.rear.material=a.rear;m.torso.geometry=a.parts[2];m.torso.material.userData.mieSmooth=mie;
   if(m.edge)m.edge.geometry=a.outline;
   for(const mesh of [m.face,m.rear,m.edge])mesh?.updateMorphTargets();
   m.model.name=mie?'miichan-round-body':'mochinyami-round-body';
   m.face.name=mie?'miichan-face':'mochinyami-face';m.rear.name=mie?'miichan-rear':'mochinyami-rear';
   m.hat.position.set(0,mie?1.43:1.385,.09);m.hat.scale.set(mie?.45:.56,mie?.48:.53,mie?.58:.66);
  }
  m.tail.visible=mie;
  for(const [k,v] of Object.entries(m.yosiParts||{}))v.root.visible=yosi&&k===type;
  for(const [k,v] of Object.entries(m.ugParts||{}))v.root.visible=ug&&k===model;
  if(m.momonga){m.momonga.root.visible=momo;for(const paw of m.momonga.paws)paw.visible=momo;for(const sign of m.momonga.peace)sign.visible=false;for(const hand of p.hands)hand.visible=true;}
  for(const part of [m.face,m.rear,m.torso,m.edge,m.hat])if(part)part.visible=!momo&&!rig;
  for(const [obj,visible] of [...m.headHidden,...m.bodyHidden,...m.rootHidden,...m.footHidden,...m.handHidden])obj.visible=on?false:visible;
  for(const edge of m.pawEdges)edge.visible=on;
  p.eyes=on?[]:m.eyes;m.model.visible=on;m.mane.visible=mode==='mochi-lion';
  if(p.normalJersey)p.normalJersey.visible=!on;
  p.jerseyPlaceholder.visible=!on&&!p.normalJersey;
  if(p.elbowGuard)p.elbowGuard.visible=!on;
  for(let i=0;i<2;i++){
   p.arms[i].visible=true;p.feet[i].visible=true;
   p.arms[i].geometry=(mie||momo||rig)?r.geometries.sphere:m.armGeometries[i];
   p.arms[i].material=ug?ugMats.armMat:momo||yosi?fur:p.jerseyMat||p.arms[i].material;
   p.hands[i].material=ug?ugMats.handMat:on?fur:m.handMats[i];p.hands[i].scale.set(...(on?(rig?rig.hand:momo?[.105,.107,.100]:mie?[.143,.113,.135]:[.115,.13,.12]):[.095,.105,.102]));
   p.forearms[i].material=on?fur:m.forearmMats[i];p.forearms[i].visible=!on;p.cuffs[i].visible=!on;
   p.feet[i].scale.set(...(on?(rig?[rig.foot[2],rig.foot[3],rig.foot[4]]:momo?[.09,.084,.093]:mie?[.15,.115,.14]:[.112,.096,.125]):[.125,.086,.227]));
   p.legs[i].visible=p.socks[i].visible=p.shins[i].visible=!on;
   if(rig){const side=i?1:-1;p.hands[i].position.set(side*rig.arm[3],rig.arm[4],.04);p.feet[i].position.set(side*rig.foot[0],rig.foot[1],.03);r.moveLimb(p.arms[i],[side*rig.arm[0],rig.arm[1],.025],p.hands[i].position.toArray(),rig.arm[2]);p.arms[i].scale.y*=.60;if(type==='chick')p.arms[i].scale.z*=.55;}
   else if(on){const side=i?1:-1;p.hands[i].position.set(side*(momo?.54:mie?.44:.54),momo?.48:mie?.61:.58,.07);p.feet[i].position.set(side*(momo?.135:mie?.16:.20),momo?.12:.145,.03);r.moveLimb(p.arms[i],[side*(momo?.45:mie?.30:.42),momo?.59:mie?.61:.66,.04],p.hands[i].position.toArray(),momo?.105:mie?.133:.112);if(mie||momo||yosi)p.arms[i].scale.y*=.65;}
   else {const side=i?1:-1;p.hands[i].position.set(side*.40,.68,.08);p.feet[i].position.set(side*.17,.12,.10);r.moveLimb(p.arms[i],[side*.23,.88,0],[side*.40,.68,.08],.08);}
  }
 }
 m.mode=mode;p.isMochi=on;p.isMie=mie;p.isMomonga=momo;p.isYosi=yosi;p.yosiType=type;p.isStudioUG=ug;p.mascotRig=rig;
 if(momo)applyMomongaForm(r,p,form);else{p.momongaForm='normal';for(const arm of p.arms)if(arm.userData.momongaCuff)arm.userData.momongaCuff.visible=false;}
 if(on){if(m.torso.material.map!==p.torsoMat.map){m.torso.material.map=p.torsoMat.map;m.torso.material.needsUpdate=true;}for(const f of p.feet)f.material=ug?ugMats.footMat:fur;if(yosi){yosiExpression(r,p,'neutral');syncYosiPose(p);}else if(momo)momongaExpression(r,p,'neutral');else m.face.material=mie?(a.face[form]||a.face.smile):a.face.neutral;m.expression='neutral';}
}
export function mochiExpression(r,p,expression){
 const m=p.mochiParts;if(!p.isMochi||p.isMie||p.isStudioUG||m.expression===expression)return;
 m.expression=expression;if(p.isYosi){yosiExpression(r,p,expression);return;}if(p.isMomonga){momongaExpression(r,p,expression);return;}m.face.material=assets(r).face[expression]||assets(r).face.neutral;
}
