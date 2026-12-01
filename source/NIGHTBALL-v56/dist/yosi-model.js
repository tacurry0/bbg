import * as T from './vendor/three.module.min.js';
import {REFERENCE,parsePoints,drawReference} from './yosi-reference.js?v=302';
const SCALE=1.64/256,TAU=Math.PI*2;
const X=x=>-x*SCALE,Y=y=>(256-y)*SCALE+.02;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export const YOSI_SCULPTS=Object.fromEntries(Object.entries(REFERENCE).map(([k,d])=>[k,{arm:[d.arm[2]*SCALE,Y(d.arm[3]),.075,d.arm[0]*SCALE,Y(d.arm[1])],foot:[d.foot[0]*SCALE,Y(d.foot[1]),.09,.11,.10],source:d}]));
export const yosiRig=type=>YOSI_SCULPTS[type]||YOSI_SCULPTS.rabbit;
function distance(x,y,outline){let min=Infinity;for(let i=0;i<outline.length;i++){const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length],dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);min=Math.min(min,(x-a-t*dx)**2+(y-b-t*dy)**2);}return Math.sqrt(min);}
function geometry(pos,idx,uv){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();return g;}
// Smooth the digitized polygon only locally: the original ear tips,
// cheek width, limbs and head/body ratio remain fixed.
function rounded(points){const out=[];for(let i=0;i<points.length;i++){const a=points[(i+points.length-1)%points.length],b=points[i],c=points[(i+1)%points.length];const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];out.push(lerp(b,a,.12),b,lerp(b,c,.12));}return out;}
export function sculptYosi(type,segments=80,rings=56){
 const d=REFERENCE[type],outline=parsePoints(d.s),points=outline.map(p=>new T.Vector2(...p));
 let tri=T.ShapeUtils.triangulateShape(points,[]);const count=new Map();for(const t of tri)for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],k=[Math.min(a,b),Math.max(a,b)].join('/');count.set(k,(count.get(k)||0)+1);}const boundary=new Set([...count].filter(([,v])=>v===1).map(([k])=>k));
 // Refine triangles with shared midpoints, retaining an exact boundary.
 // Recompute thickness from actual distance to the source outline.
 const levels=segments<60?2:3;
 for(let j=0;j<levels;j++){const cache=new Map(),next=[],edges=new Set();const mid=(a,b)=>{const key=[Math.min(a,b),Math.max(a,b)].join('/');if(cache.has(key))return cache.get(key);const i=points.length;points.push(points[a].clone().add(points[b]).multiplyScalar(.5));cache.set(key,i);if(boundary.has(key)){edges.add([Math.min(a,i),Math.max(a,i)].join('/'));edges.add([Math.min(b,i),Math.max(b,i)].join('/'));}return i;};for(const [a,b,c] of tri){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);next.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);}tri=next;boundary.clear();for(const k of edges)boundary.add(k);}
 const perimeter=new Set([...boundary].flatMap(s=>s.split('/').map(Number))),pos=[],uv=[],front=[],rear=[],backMap=[],source=[];
 const add=(x,y,z)=>{const i=pos.length/3;pos.push(X(x),Y(y),z);uv.push((x+150)/300,1-(y+6)/268);source.push([x,y]);return i;};
 // Ear thickness is deliberately shallow and integrated at the exact
 // front contour. Head and abdomen retain independent rounded volume.
 for(let i=0;i<points.length;i++){const {x,y}=points[i],dist=perimeter.has(i)?0:distance(x,y,outline),limit=d.depth,t=Math.min(1,dist/limit);let z=Math.sqrt(t*(2-t))*limit*SCALE;if(y<40&&type!=='chick')z*=.57+.43*smooth(10,40,y);add(x,y,z+(perimeter.has(i)?.002:0));}
 for(let i=0;i<points.length;i++){const {x,y}=points[i];backMap[i]=add(x,y,-pos[i*3+2]*.93);}
 for(const t of tri){const [a,b,c]=t,ax=pos[b*3]-pos[a*3],ay=pos[b*3+1]-pos[a*3+1],bx=pos[c*3]-pos[a*3],by=pos[c*3+1]-pos[a*3+1];const q=ax*by-ay*bx>=0?[a,b,c]:[a,c,b];front.push(...q);rear.push(backMap[q[0]],backMap[q[2]],backMap[q[1]]);for(let j=0;j<3;j++){const a=q[j],b=q[(j+1)%3],k=[Math.min(a,b),Math.max(a,b)].join('/');if(boundary.has(k))front.push(b,a,backMap[a],b,backMap[a],backMap[b]);}}
 const full=geometry(pos,[...front,...rear],uv);full.userData.source=source;
 const half=idx=>{const h=new T.BufferGeometry();for(const k of ['position','normal','uv'])h.setAttribute(k,full.attributes[k]);h.setIndex(idx);h.computeBoundingBox();return h;};
 return {full,front:half(front),rear:half(rear),source,frontIndices:front,rearIndices:rear,outline};
}
function canvasMaterial(type,rear,expr){
 const c=document.createElement('canvas');c.width=900;c.height=804;const x=c.getContext('2d');x.scale(3,3);x.translate(150,6);drawReference(x,type,rear,expr);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const m=new T.MeshStandardMaterial({map,roughness:.94,metalness:0});m.userData.mochiShade=true;m.userData.mieSmooth=true;m.userData.textureSeams=true;return m;
}
export function yosiAssets(r,type){r.yosiAssets??=new Map();if(r.yosiAssets.has(type))return r.yosiAssets.get(type);const soft=r.gl.isSoftwareRenderer,shape=sculptYosi(type,soft?40:80),fur=new T.MeshStandardMaterial({color:type==='dog'?0xeeeeee:type==='chick'?0xfaf8e7:0xfffefd,roughness:.94}),hidden=new T.MeshBasicMaterial({visible:false,opacity:0,transparent:true}),neutral=canvasMaterial(type,false,'neutral'),blink=canvasMaterial(type,false,'blink'),rear=canvasMaterial(type,true,'neutral');const a={shape,fur,hidden,neutral,blink,rear};r.yosiAssets.set(type,a);return a;}
export function buildYosi(r,p,m,type){
 const a=yosiAssets(r,type),d=REFERENCE[type],root=new T.Group();root.name='yosi-'+type;m.model.add(root);
 const full=a.shape.full.clone(),initial=full.attributes.position.array.slice(),source=a.shape.source;
 const half=idx=>{const g=new T.BufferGeometry();for(const k of ['position','normal','uv'])g.setAttribute(k,full.attributes[k]);g.setIndex(idx);return g;};
 const face=r.mesh(half(a.shape.frontIndices),a.neutral,root),rear=r.mesh(half(a.shape.rearIndices),a.rear,root);face.name='yosi-face';rear.name='yosi-back';face.castShadow=rear.castShadow=face.receiveShadow=rear.receiveShadow=true;
 // Limb deformation follows the existing hands and feet, while the original
 // reference shape is preserved at neutral. Equipment remains on the rig.
 const groups=[[],[],[],[]],rig=yosiRig(type);
 for(let i=0;i<source.length;i++){const [x,y]=source[i],sign=x<0?1:0,ax=Math.abs(x),arm=d.arm,foot=d.foot;
  let w=smooth(arm[2]-4,arm[0]-3,ax)*(type==='chick'?Math.max(0,1-Math.abs(y-arm[1])/30):smooth(arm[3],arm[1],y)*(1-smooth(arm[1]+5,arm[1]+17,y)));
  if(w>.002)groups[sign].push([i,w]);
  w=smooth(foot[1]-32,foot[1],y)*smooth(2,foot[0]-4,ax);if(w>.002)groups[2+sign].push([i,w]);
 }
 const tail=new T.Group();tail.name='yosi-tail';root.add(tail);
 // Back illustration preserves the exact tail mark; shallow tail volume
 // sits behind the skin instead of changing the front silhouette.
 if(d.tail&&(type==='rabbit'||type==='bear')){const [x,y,w]=d.tail,dist=distance(x,y,a.shape.outline),t=Math.min(1,dist/d.depth),z=-Math.sqrt(t*(2-t))*d.depth*SCALE*.93;const g=new T.SphereGeometry(1,32,20),pos=g.attributes.position;for(let i=0;i<pos.count;i++){const xx=pos.getX(i),yy=pos.getY(i),zz=pos.getZ(i),q=1+.085*Math.cos(7*Math.atan2(yy,xx))*(1-zz*zz);pos.setXYZ(i,xx*q,yy*q,zz);}g.computeVertexNormals();const q=r.mesh(g,a.fur,tail);q.scale.set(w*SCALE,w*SCALE,.055);q.position.set(X(x),Y(y),z-.016);q.name='yosi-rear-tail-volume';q.castShadow=true;if(!r.gl.isSoftwareRenderer){const ink=new T.MeshBasicMaterial({color:0x111111,side:T.BackSide}),edge=r.mesh(g,ink,q);edge.scale.setScalar(1.045);}}
 root.visible=false;return {root,face,rear,tail,ears:[],full,initial,groups,rig,last:null,expressions:{neutral:true}};
}
export function syncYosiPose(p){if(!p.isYosi)return;const y=p.mochiParts?.yosiParts?.[p.yosiType];if(!y)return;const a=y.rig.arm,f=y.rig.foot,targets=[...p.hands,...p.feet],delta=targets.map((q,i)=>{const s=i%2?1:-1;return [q.position.x-s*(i<2?a[3]:f[0]),q.position.y-(i<2?a[4]:f[1]),q.position.z-(i<2?.04:.03)].map(v=>clamp(v,-.60,.60));});
 const key=delta.flat().map(v=>Math.round(v*400)).join(',');if(y.last===key)return;y.last=key;const attr=y.full.attributes.position,arr=attr.array;arr.set(y.initial);for(let j=0;j<4;j++)for(const [i,w] of y.groups[j]){arr[i*3]+=delta[j][0]*w;arr[i*3+1]+=delta[j][1]*w;arr[i*3+2]+=delta[j][2]*w;}
 attr.needsUpdate=true;y.full.computeVertexNormals();y.face.geometry.computeBoundingSphere();y.rear.geometry.computeBoundingSphere();
}
export function yosiExpression(r,p,expr){const y=p.mochiParts.yosiParts?.[p.yosiType];if(y){const a=yosiAssets(r,p.yosiType);y.face.material=expr==='blink'?a.blink:a.neutral;}}
