import * as T from './vendor/three.module.min.js';
import {momongaSculpt} from './momonga-model.js?v=291';
const F=()=>globalThis.NightYosiFace;
export function yosiAssets(r,type){
 const f=F();if(!f?.types.includes(type))type='rabbit';
 r.yosiAssets??=new Map();if(r.yosiAssets.has(type))return r.yosiAssets.get(type);
 const soft=r.gl.isSoftwareRenderer,shape=momongaSculpt(f.heads[type],296,type==='chick'?315:284,type==='chick'?.48:.53,soft?64:112,soft?18:32);
 const mat=(expr,rear=false)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=640;f.draw(canvas.getContext('2d'),type,expr,rear,soft);const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;const m=new T.MeshStandardMaterial({map,roughness:.9,metalness:0});m.userData.mochiShade=true;m.userData.mieSmooth=true;m.userData.textureSeams=true;return m;};
 const face={};for(const e of ['neutral','blink','happy','sad','worried'])face[e]=mat(e);
 const a={shape,face,rear:mat('neutral',true),fur:new T.MeshStandardMaterial({color:f.colors[type],roughness:.9}),ink:new T.MeshBasicMaterial({color:0x151515,side:T.BackSide})};
 r.yosiAssets.set(type,a);return a;
}
export function buildYosi(r,p,m,type){
 const a=yosiAssets(r,type),root=new T.Group();root.name='yosi-'+type;m.model.add(root);
 const mesh=(g,mat,name)=>{const q=r.mesh(g,mat,root);q.name=name;q.castShadow=q.receiveShadow=true;return q;};
 const face=mesh(a.shape.front,a.face.neutral,'yosi-face'),rear=mesh(a.shape.rear,a.rear,'yosi-back');
 if(!r.gl.isSoftwareRenderer){const q=mesh(a.shape.hull,a.ink,'yosi-outline');q.castShadow=q.receiveShadow=false;}
 const tail=new T.Group();tail.name='yosi-tail';root.add(tail);tail.position.set(0,.35,-.43);
 const lump=(size,pos)=>{const q=r.ellipsoid(tail,size,pos,a.fur,true);if(!r.gl.isSoftwareRenderer){const edge=r.mesh(q.geometry,a.ink,q);edge.scale.setScalar(1.06);}return q;};
 if(type==='rabbit'||type==='bear'){lump([.09,.09,.09],[0,0,-.035]);for(let i=0;i<7;i++){const t=i*Math.PI*2/7;lump([.047,.047,.05],[.072*Math.cos(t),.072*Math.sin(t),-.05]);}}
 if(type==='cat'||type==='pig'||type==='dog'){
  const points=type==='cat'?[[0,0,0],[.15,-.03,-.12],[.32,.02,-.15],[.44,.09,-.1]]:type==='pig'?[[0,0,0],[.09,.03,-.10],[.12,.12,-.12],[.04,.16,-.13],[-.03,.10,-.14],[.03,.06,-.15]]:[[0,0,0],[.03,-.10,-.12],[.08,-.20,-.11],[.10,-.28,-.04]];
  const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),radius=type==='pig'?.027:type==='dog'?.065:.062;
  r.mesh(new T.TubeGeometry(curve,22,radius,10,false),a.fur,tail).castShadow=true;lump([radius,radius,radius],points.at(-1));
  if(!r.gl.isSoftwareRenderer)r.mesh(new T.TubeGeometry(curve,22,radius+.009,10,false),a.ink,tail);
 }
 root.visible=false;return {root,face,rear,tail};
}
export function yosiExpression(r,p,expr){const y=p.mochiParts.yosiParts?.[p.yosiType];if(y)y.face.material=yosiAssets(r,p.yosiType).face[expr]||yosiAssets(r,p.yosiType).face.neutral;}
