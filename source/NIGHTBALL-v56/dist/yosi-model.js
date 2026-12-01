import * as T from './vendor/three.module.min.js';
import {REFERENCE,drawReference} from './yosi-reference.js?v=303';
// v303: smooth cross sections independently shaped from the front/back
// references. Keep the original head/face proportions, but make true rounded
// volumes instead of triangulating/inflating a two-dimensional silhouette.
const S=1.64/256,TAU=Math.PI*2,X=x=>-x*S,Y=y=>(256-y)*S+.02;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// [source y, left x, right x, front depth, back depth, depth offset]
// Body includes the transition from head to abdomen. Ears, arms, feet, tail
// are separately sculpted so the profile does not collapse at narrow gaps.
export const PROFILES={
 rabbit:[[34,-1,-1,0,0,0],[40,-31,32,24,24,0],[50,-53,55,43,42,0],[68,-80,81,62,62,0],[88,-91,92,73,73,0],[110,-94,94,78,76,0],[130,-91,91,72,72,0],[145,-79,80,64,63,0],[155,-66,68,53,51,0],[161,-51,55,43,42,0],[169,-45,48,38,37,0],[184,-45,47,39,38,0],[203,-42,45,37,36,0],[217,-32,35,31,29,0],[228,-4,5,0,0,0]],
 bear:[[0,0,0,0,0,0],[8,-36,36,32,31,0],[20,-62,64,49,47,0],[36,-82,83,63,62,0],[55,-94,94,76,73,0],[80,-99,98,81,79,0],[100,-97,97,79,77,0],[120,-90,91,71,69,0],[135,-73,75,58,56,0],[143,-58,61,46,45,0],[153,-49,51,41,39,0],[175,-49,51,44,42,0],[195,-49,50,42,40,0],[213,-39,41,32,31,0],[225,0,0,0,0,0]],
 cat:[[0,4,4,0,0,0],[8,-42,43,32,32,0],[21,-70,71,49,49,0],[40,-87,87,64,62,0],[63,-101,100,76,74,0],[88,-104,104,82,79,0],[107,-101,102,79,77,0],[125,-94,94,69,67,0],[140,-77,80,56,54,0],[148,-58,61,45,44,0],[159,-47,49,39,38,0],[180,-49,51,43,41,0],[200,-46,49,41,39,0],[218,-35,37,30,29,0],[227,3,3,0,0,0]],
 pig:[[4,-1,-1,0,0,0],[12,-43,44,32,31,0],[27,-72,73,53,51,0],[49,-95,96,70,68,0],[72,-106,106,81,79,0],[95,-109,108,85,82,0],[119,-104,104,78,76,0],[137,-93,94,67,64,0],[149,-76,77,54,52,0],[154,-60,62,45,43,0],[165,-49,51,39,38,0],[187,-50,53,43,41,0],[208,-44,47,39,38,0],[221,-33,36,29,28,0],[230,2,2,0,0,0]],
 dog:[[5,2,2,0,0,0],[12,-36,39,32,31,0],[27,-64,65,49,47,0],[48,-84,85,64,61,0],[70,-94,94,73,72,0],[89,-97,97,79,76,0],[110,-92,93,73,70,0],[127,-78,81,60,57,0],[138,-59,65,48,45,0],[150,-52,58,42,41,0],[170,-59,63,48,46,0],[190,-59,65,50,48,0],[210,-52,58,44,42,0],[224,-43,48,35,34,0],[234,3,3,0,0,0]],
 chick:[[0,0,0,0,0,0],[7,-31,35,29,28,0],[19,-52,55,44,44,0],[38,-70,73,60,58,0],[64,-83,86,72,70,0],[90,-91,96,82,79,0],[120,-97,103,89,86,0],[150,-96,105,91,88,0],[177,-91,101,83,81,0],[198,-79,90,69,68,0],[215,-62,73,54,52,0],[225,-43,52,35,34,0],[232,5,5,0,0,0]]
};
// Separate ears accurately follow the source shape instead of the tall generic
// cone used in v301. Each has its own width, center, front/back depth and fold.
export const EAR_PROFILES={
 rabbit:[[[1,-39,-39,0,0,3],[5,-49,-28,11,10,2],[14,-58,-22,16,15,2],[28,-63,-19,19,17,2],[42,-62,-20,18,16,3],[53,-57,-24,15,12,5],[60,-47,-36,7,6,9],[62,-41,-41,0,0,9]],[[1,44,44,0,0,2],[5,32,55,11,10,2],[14,25,62,17,15,2],[28,21,67,19,17,3],[43,22,67,18,16,4],[54,29,63,14,12,7],[60,40,54,7,6,9],[62,47,47,0,0,9]]],
 bear:[[[8,-72,-72,0,0,-2],[11,-82,-60,9,9,-2],[19,-89,-55,15,14,-2],[28,-90,-57,15,14,0],[37,-86,-64,12,11,2],[43,-76,-76,0,0,4]],[[8,75,75,0,0,-2],[11,63,85,9,9,-2],[20,57,92,15,14,-2],[29,58,93,15,14,0],[37,65,87,12,11,2],[43,77,77,0,0,4]]],
 cat:[[[4,-61,-61,0,0,-1],[7,-69,-51,7,7,-1],[14,-71,-44,11,10,0],[24,-72,-46,11,10,1],[31,-61,-61,0,0,1]],[[3,59,59,0,0,-1],[7,48,67,7,7,-1],[14,43,70,11,10,0],[24,46,70,11,10,1],[31,60,60,0,0,1]]],
 pig:[[[2,-58,-58,0,0,3],[5,-68,-46,10,9,5],[13,-75,-40,16,14,7],[25,-76,-48,17,15,10],[35,-72,-53,12,11,12],[42,-62,-62,0,0,13]],[[1,55,55,0,0,3],[5,43,66,10,9,5],[13,37,71,16,14,7],[25,44,72,17,15,10],[35,50,68,12,11,12],[43,61,61,0,0,13]]],
 dog:[[[0,-53,-53,0,0,-1],[4,-59,-44,8,7,-1],[11,-61,-33,13,11,0],[20,-62,-25,14,12,1],[29,-62,-32,12,10,2],[37,-49,-49,0,0,3]],[[2,57,57,0,0,-1],[5,48,63,8,7,-1],[12,35,64,13,11,0],[21,29,64,14,12,1],[29,35,63,12,10,2],[37,50,50,0,0,3]]],
 chick:[]
};
const rigSpec={
 rabbit:{arm:[.25,.62,.061,.315,.34],foot:[.125,.115,.084,.138,.104],hand:[.061,.085,.074]},
 bear:{arm:[.30,.72,.073,.405,.40],foot:[.137,.105,.092,.135,.116],hand:[.072,.085,.079]},
 cat:{arm:[.285,.69,.069,.38,.405],foot:[.132,.11,.085,.132,.108],hand:[.065,.081,.076]},
 pig:{arm:[.29,.65,.069,.37,.37],foot:[.136,.105,.09,.138,.11],hand:[.069,.083,.077]},
 dog:{arm:[.335,.75,.071,.45,.46],foot:[.17,.10,.098,.125,.113],hand:[.065,.076,.076]},
 chick:{arm:[.52,1.01,.071,.69,.95],foot:[.16,.08,.078,.095,.083],hand:[.066,.051,.052]}
};
export const YOSI_SCULPTS=Object.fromEntries(Object.keys(REFERENCE).map(k=>[k,{...rigSpec[k],source:REFERENCE[k],body:PROFILES[k]}]));
export const yosiRig=type=>YOSI_SCULPTS[type]||YOSI_SCULPTS.rabbit;
function interp(rows,y,k){const n=rows.length;if(y<=rows[0][0])return rows[0][k];if(y>=rows[n-1][0])return rows[n-1][k];let i=0;while(rows[i+1][0]<y)i++;
 const slope=j=>(rows[j+1][k]-rows[j][k])/(rows[j+1][0]-rows[j][0]);
 const tangent=j=>{if(j===0)return slope(0);if(j===n-1)return slope(n-2);const a=slope(j-1),b=slope(j);return a*b>0?2*a*b/(a+b):0;};
 const a=rows[i],b=rows[i+1],h=b[0]-a[0],t=(y-a[0])/h,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*h*tangent(i)+(-2*t3+3*t2)*b[k]+(t3-t2)*h*tangent(i+1);
}
function geometry(pos,idx,uv){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();return g;}
function hullOf(g,stroke=.006){const h=g.clone(),p=h.attributes.position,n=h.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*stroke,p.getY(i)+n.getY(i)*stroke,p.getZ(i)+n.getZ(i)*stroke);p.needsUpdate=true;return h;}
const G=(x,y,a,b,rx,ry)=>Math.exp(-(((x-a)/rx)**2+((y-b)/ry)**2));
function muzzle(type,x,y){const d=type==='rabbit'?[3,100,23,12,4]:type==='bear'?[3,76,27,17,4]:type==='cat'?[23,80,30,15,5]:type==='pig'?[-1,82,31,18,10]:type==='dog'?[3,80,29,16,5]:[0,67,20,13,8];return d[4]*G(x,y,d[0],d[1],d[2],d[3]);}
function loft(rows,type,segments=64,rings=52,ear=false){
 segments=Math.max(16,Math.ceil(segments/4)*4);const pos=[],uv=[],source=[],front=[],rear=[];
 const lo=rows[0][0],hi=rows.at(-1)[0],add=(x,y,z)=>{pos.push(X(x),Y(y),z*S);uv.push((x+150)/300,1-(y+6)/268);source.push([x,y]);};
 const cap=row=>add((row[1]+row[2])/2,row[0],row[5]);
 cap(rows[0]);for(let j=1;j<rings;j++){
  const y=lo+(hi-lo)*(1-Math.cos(Math.PI*j/rings))*.5,l=interp(rows,y,1),r=interp(rows,y,2),mid=(l+r)/2,w=(r-l)/2,d=interp(rows,y,3),b=interp(rows,y,4),offset=interp(rows,y,5);
  for(let i=0;i<segments;i++){const t=i*TAU/segments,s=Math.sin(t),co=Math.cos(t),x=mid+w*Math.sign(s)*Math.pow(Math.abs(s),.94);add(x,y,offset+(co>=0?d:b)*co+(!ear&&co>0?muzzle(type,x,y)*co*co:0));}
 }
 const end=pos.length/3;cap(rows.at(-1));const push=(i,...q)=>(i<segments/4||i>=segments*3/4?front:rear).push(...q);
 for(let i=0;i<segments;i++){const k=(i+1)%segments;push(i,0,1+i,1+k);for(let j=0;j<rings-2;j++){const a=1+j*segments+i,b=1+j*segments+k,c=a+segments,d=b+segments;push(i,a,c,b,b,c,d);}push(i,end,end-segments+k,end-segments+i);}
 const full=geometry(pos,[...front,...rear],uv);if(full.attributes.normal.getY(0)<0){for(const a of [front,rear])for(let i=0;i<a.length;i+=3)[a[i+1],a[i+2]]=[a[i+2],a[i+1]];full.setIndex([...front,...rear]);full.computeVertexNormals();}
 const half=idx=>{const g=new T.BufferGeometry();for(const k of ['position','normal','uv'])g.setAttribute(k,full.attributes[k]);g.setIndex(idx);g.computeBoundingBox();return g;};
 return {full,front:half(front),rear:half(rear),hull:hullOf(full,ear?.005:.006),source,frontIndices:front,rearIndices:rear};
}
export function sculptYosi(type,segments=72,rings=56){return loft(PROFILES[type],type,segments,rings);}
function canvasMaterial(type,rear,expr,part){
 const c=document.createElement('canvas');c.width=900;c.height=804;const x=c.getContext('2d');x.scale(3,3);x.translate(150,6);drawReference(x,type,rear,expr,part);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const m=new T.MeshStandardMaterial({map,roughness:.84,metalness:0});m.userData.mochiShade=true;m.userData.mieSmooth=true;m.userData.textureSeams=true;return m;
}
export function yosiAssets(r,type){
 r.yosiAssets??=new Map();if(r.yosiAssets.has(type))return r.yosiAssets.get(type);
 const soft=r.gl.isSoftwareRenderer,shape=sculptYosi(type,soft?32:72,soft?32:56),ears=EAR_PROFILES[type].map(q=>loft(q,type,soft?20:40,soft?18:32,true));
 const fur=new T.MeshStandardMaterial({color:type==='dog'?0xeeeeee:type==='chick'?0xfaf8e7:0xfffefd,roughness:.86,metalness:0}),ink=new T.MeshBasicMaterial({color:0x171517,side:T.BackSide});
 const a={shape,ears,fur,ink,neutral:canvasMaterial(type,false,'neutral','body'),blink:canvasMaterial(type,false,'blink','body'),rear:canvasMaterial(type,true,'neutral','body'),earFront:type==='chick'?null:canvasMaterial(type,false,'neutral','ear'),earRear:type==='chick'?null:canvasMaterial(type,true,'neutral','ear')};
 r.yosiAssets.set(type,a);return a;
}
function surfaceZ(type,x,y,rear=false){const rows=PROFILES[type],l=interp(rows,y,1),r=interp(rows,y,2),w=Math.max(.1,(r-l)/2),u=clamp(Math.abs(x-(l+r)/2)/w,0,1);return S*(interp(rows,y,5)+(rear?-interp(rows,y,4):interp(rows,y,3))*Math.sqrt(Math.max(0,1-u*u)));}
export function buildYosi(r,p,m,type){
 const a=yosiAssets(r,type),d=REFERENCE[type],root=new T.Group();root.name='yosi-'+type;m.model.add(root);const soft=r.gl.isSoftwareRenderer;
 const add=(g,mat,name,parent=root,shadow=true)=>{const q=r.mesh(g,mat,parent);q.name=name;q.castShadow=q.receiveShadow=shadow;return q;};
 const face=add(a.shape.front,a.neutral,'yosi-face'),rear=add(a.shape.rear,a.rear,'yosi-back');if(!soft)add(a.shape.hull,a.ink,'yosi-outline',root,false);
 const ears=a.ears.map((e,i)=>{const g=new T.Group(),rows=EAR_PROFILES[type][i],last=rows.at(-1),x=X((last[1]+last[2])/2),y=Y(last[0]);g.name='yosi-ear-'+i;g.position.set(x,y,0);g.userData.baseTilt=0;root.add(g);const pivot=new T.Group();pivot.position.set(-x,-y,0);g.add(pivot);add(e.front,a.earFront,'yosi-ear-front',pivot);add(e.rear,a.earRear,'yosi-ear-back',pivot);if(!soft)add(e.hull,a.ink,'yosi-ear-outline',pivot,false);return g;});
 const tail=new T.Group();tail.name='yosi-tail';root.add(tail);const ty=type==='dog'?211:type==='cat'?204:type==='pig'?204:195,tx=type==='cat'?-14:0;tail.position.set(X(tx),Y(ty),surfaceZ(type,tx,ty,true)+.02);
 const ball=(scale,pos)=>{const q=r.ellipsoid(tail,scale,pos,a.fur,soft);if(!soft){const edge=r.mesh(q.geometry,a.ink,q);edge.scale.setScalar(1.045);}return q;};
 if(type==='rabbit'||type==='bear'){
  const w=type==='rabbit'?14:15,geo=new T.SphereGeometry(1,soft?16:32,soft?12:24),attr=geo.attributes.position;for(let i=0;i<attr.count;i++){const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),q=1+.045*Math.cos(7*Math.atan2(y,x))*(1-z*z);attr.setXYZ(i,x*q,y*q,z);}geo.computeVertexNormals();
  const q=add(geo,a.fur,'yosi-tail-puff',tail);q.scale.set(w*S,w*S,.080);q.position.z=-.039;if(!soft){const edge=r.mesh(geo,a.ink,q);edge.scale.setScalar(1.05);}
 }else if(type!=='chick'){
  const pts=type==='cat'?[[0,0,0],[.09,-.025,-.06],[.24,-.085,-.10],[.40,-.06,-.09],[.45,-.005,-.06]]:type==='pig'?[[0,0,0],[.065,-.015,-.07],[.08,.065,-.10],[.024,.108,-.12],[-.028,.06,-.13],[.028,.034,-.14]]:[[0,0,0],[.005,-.065,-.07],[.04,-.13,-.09],[.075,-.18,-.065]];
  const curve=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),radius=type==='cat'?.046:type==='pig'?.018:.045,geo=new T.TubeGeometry(curve,soft?16:32,radius,soft?8:14,false);add(geo,a.fur,'yosi-tail-volume',tail);ball([radius,radius,radius],pts.at(-1));if(!soft)add(hullOf(geo,.004),a.ink,'yosi-tail-outline',tail,false);
 }
 root.visible=false;return {root,face,rear,tail,ears,rig:yosiRig(type)};
}
// The sculpt itself is rigid: the existing animated arm/hand and foot meshes
// move independently. No per-frame vertex dragging or crumpled silhouette.
export function syncYosiPose(p){if(!p.isYosi)return;const y=p.mochiParts?.yosiParts?.[p.yosiType];if(y)y.root.updateMatrix();}
export function yosiExpression(r,p,expr){const y=p.mochiParts.yosiParts?.[p.yosiType];if(y){const a=yosiAssets(r,p.yosiType);y.face.material=expr==='blink'?a.blink:a.neutral;}}
