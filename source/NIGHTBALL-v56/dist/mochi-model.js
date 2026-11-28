import * as T from './vendor/three.module.min.js';
import {torsoGeometry} from './uniform-render.js?v=280';

// Puff the reference's broad face silhouette into a closed, rounded 3D head.
// The contour uses the same coordinates as the badge/face painter.
// Front UVs are mirrored in local X to compensate for the reflected field.
function contour(){
 const s=new T.Shape();s.moveTo(27,238);
 s.quadraticCurveTo(29,163,106,143);s.lineTo(136,64);s.quadraticCurveTo(139,53,150,61);
 s.lineTo(207,105);s.quadraticCurveTo(256,88,306,105);s.lineTo(363,61);
 s.quadraticCurveTo(376,53,380,69);s.lineTo(402,142);s.quadraticCurveTo(480,166,485,243);
 s.quadraticCurveTo(492,331,408,357);s.quadraticCurveTo(358,378,256,375);
 s.quadraticCurveTo(145,377,100,355);s.quadraticCurveTo(19,329,27,238);
 return s.getSpacedPoints(56).slice(0,-1);
}
export function mochiHeadGeometry(){
 const curve=contour(),n=curve.length,vertices=[],uv=[],indices=[];
 const rings=[[.002,.325],[.32,.323],[.63,.305],[.86,.252],[.99,.035],[1,0],[.99,-.035],[.86,-.252],[.63,-.305],[.32,-.323],[.002,-.325]];
 rings.forEach(([r,z])=>curve.forEach(q=>{
  const x=256+(q.x-256)*r,y=227+(q.y-227)*r;
  vertices.push((256-x)*.00285,(227-y)*.00315,z);uv.push(x/512,1-y/416);
 }));
 const g=new T.BufferGeometry();
 for(let j=0;j<rings.length-1;j++){
  const start=indices.length;
  for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;indices.push(a,c,b,b,c,d);}
  g.addGroup(start,indices.length-start,j<4?0:j<6?1:2);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 // Ensure the front normal points toward the camera-facing local +Z.
 const normal=g.attributes.normal;
 if(normal.getZ(1)<0){for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];g.setIndex(indices);g.computeVertexNormals();}
 return g;
}
function assets(r){
 if(r.mochiAssets)return r.mochiAssets;
 const face={};
 for(const e of ['neutral','blink','happy','sad']){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=416;
  NightMochiFace.draw(canvas.getContext('2d'),e,false);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
  face[e]=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false});face[e].userData.textureSeams=true;
 }
 const fur=new T.MeshStandardMaterial({color:0xfffdf8,roughness:1}),rim=new T.MeshBasicMaterial({color:0x181316,side:T.DoubleSide}),rear=new T.MeshStandardMaterial({color:0xfffdf8,roughness:.95,side:T.DoubleSide});
 const full=mochiHeadGeometry(),slices=[0,1,2].map(i=>{
  const g=full.clone(),ix=full.index.array,arr=[];
  for(const group of full.groups)if(group.materialIndex===i)for(let j=group.start;j<group.start+group.count;j++)arr.push(ix[j]);
  g.clearGroups();g.setIndex(arr);return g;
 });full.dispose();
 return r.mochiAssets={head:slices,face,fur,rim,rear,torso:torsoGeometry(),mane:new T.MeshStandardMaterial({color:0xf7c849,roughness:1})};
}
function build(r,p){
 const a=assets(r),headHidden=p.head.children.map(m=>[m,m.visible]);
 const head=new T.Group();p.head.add(head);
 const face=r.mesh(a.head[0],a.face.neutral,head);face.name='mochinyami-face';face.castShadow=true;
 r.mesh(a.head[1],a.rim,head).castShadow=true;r.mesh(a.head[2],a.rear,head).castShadow=true;
 // Thin crown between the cat ears; the headgear is still role-appropriate.
 const hat=new T.Group();hat.position.set(0,.275,.025);hat.scale.set(.64,.72,.72);head.add(hat);
 const crown=r.mesh(p.role==='batter'||p.role==='runner'||p.role==='catcher'?r.helmetGeometry:r.capGeometry,p.capMat,hat);crown.castShadow=true;
 const visor=r.mesh(p.role==='batter'||p.role==='runner'||p.role==='catcher'?r.helmetVisorGeometry:r.capVisorGeometry,p.visorMat,hat);visor.castShadow=true;
 const logo=r.mesh(new T.PlaneGeometry(.20,.20),new T.MeshBasicMaterial({map:p.logoTex,transparent:true,depthWrite:false}),hat);logo.renderOrder=10;logo.position.set(0,.26,.438);logo.scale.x=-1;
 const mane=new T.Group();head.add(mane);
 for(let i=0;i<13;i++){const t=i/13*Math.PI*2;r.ellipsoid(mane,[.19,.19,.21],[Math.cos(t)*.60,Math.sin(t)*.46,-.075],a.mane,true);}
 const torso=r.mesh(a.torso,p.torsoMat,p.body);torso.scale.set(1.28,.79,1.35);torso.position.y=-.015;torso.name='mochinyami-jersey';torso.castShadow=true;
 const belly=r.ellipsoid(p.body,[.31,.21,.25],[0,.35,0],p.pantsMat);belly.name='mochi-round-body';
 const tail=r.ellipsoid(p.body,[.11,.13,.14],[0,.44,-.32],a.fur,true);tail.rotation.x=.2;
 const bodyHidden=p.body.children.filter(m=>m!==head&&m!==p.head&&m!==torso&&m!==belly&&m!==tail&&
  !p.hands.includes(m)&&!p.arms.includes(m)&&!p.cuffs.includes(m)&&!p.forearms.includes(m)&&m!==p.bat&&m!==p.elbowGuard&&m.material!==p.gearMat).map(m=>[m,m.visible]);
 const footHidden=p.feet.flatMap(f=>f.children.map(m=>[m,m.visible]));
 return p.mochiParts={head,headHidden,face,mane,torso,belly,tail,bodyHidden,footHidden,handMats:p.hands.map(m=>m.material),forearmMats:p.forearms.map(m=>m.material),eyes:p.eyes,mode:'normal'};
}
export function styleMochi(r,p,model){
 const mode=model==='mochi'||model==='mochi-lion'?model:'normal';
 if(mode==='normal'&&!p.mochiParts)return;
 const m=p.mochiParts||build(r,p),a=assets(r),on=mode!=='normal';
 if(m.mode!==mode){
  for(const [obj,visible] of [...m.headHidden,...m.bodyHidden,...m.footHidden])obj.visible=on?false:visible;
  p.head.position.y=on?1.16:1.36;p.head.scale.set(...(on?[.82,.82,.78]:[.72,.72,.70]));
  p.eyes=on?[]:m.eyes;
  m.head.visible=m.torso.visible=m.belly.visible=m.tail.visible=on;
  m.mane.visible=mode==='mochi-lion';
  if(p.normalJersey)p.normalJersey.visible=!on;
  p.jerseyPlaceholder.visible=!on&&!p.normalJersey;
  for(let i=0;i<2;i++){
   p.hands[i].material=on?a.fur:m.handMats[i];p.hands[i].scale.set(...(on?[.112,.112,.112]:[.095,.105,.102]));
   p.forearms[i].material=on?a.fur:m.forearmMats[i];p.feet[i].scale.set(...(on?[.13,.105,.145]:[.125,.086,.227]));
   p.socks[i].visible=!on;p.shins[i].visible=!on;
  }
 }
 m.mode=mode;p.isMochi=on;
 if(on){for(const f of p.feet)f.material=a.fur;m.face.material=a.face.neutral;m.expression='neutral';}
}
export function mochiExpression(r,p,expression){
 const m=p.mochiParts;if(!p.isMochi||m.expression===expression)return;
 m.expression=expression;m.face.material=assets(r).face[expression]||assets(r).face.neutral;
}
