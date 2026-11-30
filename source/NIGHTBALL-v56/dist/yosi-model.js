import * as T from './vendor/three.module.min.js';
// Six independently sculpted, neckless characters. Horizontal sections control
// cheek width, belly volume and side/back curvature separately. No silhouette
// extrusion or Momonga geometry. Units match the existing player rig.
export const YOSI_SCULPTS={
 rabbit:{body:[[.17,0,0,0],[.22,.16,.17,0],[.32,.27,.25,0],[.46,.30,.29,0],[.62,.29,.28,0],[.70,.27,.27,0],[.76,.43,.30,.025],[.84,.57,.39,.025],[1.00,.63,.45,.02],[1.17,.60,.46,.015],[1.32,.50,.40,0],[1.43,.32,.28,0],[1.49,0,0,0]],ear:[.27,1.34,.02,.155,.39,.115],eye:[.225,1.15,.105,.046],muzzle:[1.055,.105,.095],cheek:[.415,1.025,.126,.068],arm:[.25,.65,.105,.47,.43],foot:[.135,.155,.115,.145,.135],tail:[.0,.34,-.23]},
 bear:{body:[[.16,0,0,0],[.22,.18,.17,0],[.34,.28,.26,0],[.48,.33,.30,0],[.63,.32,.30,0],[.72,.29,.28,0],[.79,.43,.35,.02],[.90,.61,.43,.02],[1.08,.66,.49,.02],[1.25,.60,.48,0],[1.43,.46,.38,-.01],[1.54,.27,.22,-.02],[1.58,0,0,-.02]],ear:[.49,1.40,-.015,.125,.23,.105],eye:[.24,1.205,.091,.091],muzzle:[1.115,.134,.103],cheek:[.445,1.085,.125,.075],arm:[.28,.68,.115,.48,.40],foot:[.15,.15,.12,.16,.145],tail:[0,.34,-.25]},
 cat:{body:[[.17,0,0,0],[.23,.16,.17,0],[.34,.27,.25,0],[.48,.30,.28,0],[.65,.29,.27,0],[.75,.28,.28,0],[.80,.48,.34,.01],[.91,.62,.42,.02],[1.08,.65,.47,.01],[1.25,.58,.45,0],[1.40,.43,.36,-.01],[1.50,.25,.22,-.015],[1.54,0,0,-.015]],ear:[.39,1.40,.015,.145,.22,.10],eye:[.235,1.20,.111,.065],muzzle:[1.105,.138,.104],cheek:[.425,1.095,.12,.067],arm:[.27,.70,.105,.44,.43],foot:[.15,.15,.11,.155,.14],tail:[.10,.34,-.23]},
 pig:{body:[[.17,0,0,0],[.23,.17,.17,0],[.35,.27,.24,0],[.49,.31,.28,0],[.64,.30,.27,0],[.74,.28,.28,0],[.80,.47,.34,.01],[.91,.61,.43,.025],[1.08,.66,.48,.02],[1.25,.61,.45,0],[1.40,.48,.36,-.01],[1.51,.28,.22,-.02],[1.55,0,0,-.02]],ear:[.38,1.37,.045,.145,.25,.12],eye:[.245,1.19,.107,.058],muzzle:[1.105,.195,.115],cheek:[.435,1.075,.124,.071],arm:[.27,.68,.11,.46,.43],foot:[.145,.15,.115,.16,.14],tail:[0,.34,-.24]},
 dog:{body:[[.18,0,0,0],[.23,.18,.18,0],[.35,.34,.30,0],[.51,.39,.34,0],[.66,.35,.32,0],[.75,.29,.29,0],[.81,.42,.34,.015],[.93,.57,.42,.02],[1.10,.61,.45,.015],[1.27,.54,.42,0],[1.40,.40,.32,0],[1.49,.22,.18,0],[1.52,0,0,0]],ear:[.35,1.38,.0,.143,.245,.102],eye:[.237,1.19,.087,.087],muzzle:[1.105,.128,.098],arm:[.30,.68,.107,.49,.43],foot:[.18,.15,.13,.13,.16],tail:[0,.39,-.28]},
 chick:{body:[[.18,0,0,0],[.24,.25,.24,0],[.34,.43,.34,0],[.50,.54,.40,.015],[.72,.57,.43,.02],[.93,.53,.43,.02],[1.15,.45,.37,0],[1.34,.31,.27,-.01],[1.46,.16,.14,-.015],[1.49,0,0,-.015]],eye:[.19,1.20,.053,.055],muzzle:[1.105,.115,.072],arm:[.43,.83,.085,.65,.82],foot:[.16,.15,.075,.115,.10],tail:[0,.33,-.22]}
};
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t);};
// Shape-preserving monotone Hermite interpolation avoids overshoot at necks.
function value(profile,y,k){
 const n=profile.length;if(y<=profile[0][0])return profile[0][k];if(y>=profile[n-1][0])return profile[n-1][k];
 let i=0;while(profile[i+1][0]<y)i++;
 const slope=j=>(profile[j+1][k]-profile[j][k])/(profile[j+1][0]-profile[j][0]);
 const tangent=j=>{if(j===0)return slope(0);if(j===n-1)return slope(n-2);const a=slope(j-1),b=slope(j);return a*b>0?2*a*b/(a+b):0;};
 const a=profile[i],b=profile[i+1],h=b[0]-a[0],t=(y-a[0])/h,t2=t*t,t3=t2*t;
 return (2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*h*tangent(i)+(-2*t3+3*t2)*b[k]+(t3-t2)*h*tangent(i+1);
}
const power=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
function cross(p,y){return [value(p,y,1),value(p,y,2),value(p,y,3)];}
function frontZ(p,x,y){const [w,d,z]=cross(p,y),u=clamp(Math.abs(x)/Math.max(w,.0001),0,.9999);return z+d*Math.pow(Math.max(0,1-Math.pow(u,2.5)),.5);}
function geometry(pos,indices,uv){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();return g;
}
function outline(g,amount=.008){
 const q=g.clone(),p=q.attributes.position,n=q.attributes.normal;
 for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*amount,p.getY(i)+n.getY(i)*amount,p.getZ(i)+n.getZ(i)*amount);
 p.needsUpdate=true;return q;
}
export function sculptYosi(type,segments=80,rings=56){
 const p=YOSI_SCULPTS[type].body,min=p[0][0],max=p.at(-1)[0],v=[],uv=[],front=[],rear=[];
 segments+=segments%4?4-segments%4:0;
 const add=(x,y,z)=>{v.push(x,y,z);uv.push(.5+x/1.5,(y-.12)/1.55);};
 add(0,min,p[0][3]);for(let j=1;j<rings;j++){
  // Dense curvature around both poles and throughout the independently defined head/belly.
  const y=mix(min,max,(1-Math.cos(Math.PI*j/rings))*.5),[w,d,z]=cross(p,y);
  for(let i=0;i<segments;i++){const t=TAU*i/segments;add(w*power(Math.sin(t),.8),y,z+d*Math.cos(t));}
 }
 const top=v.length/3;add(0,max,p.at(-1)[3]);
 const push=(i,...idx)=>(i<segments/4||i>=segments*3/4?front:rear).push(...idx);
 for(let i=0;i<segments;i++){const k=(i+1)%segments;push(i,0,1+k,1+i);
  for(let j=0;j<rings-2;j++){const a=1+j*segments+i,b=1+j*segments+k,c=a+segments,d=b+segments;push(i,a,b,c,b,d,c);}
  push(i,top,top-segments+i,top-segments+k);
 }
 let g=geometry(v,[...front,...rear],uv);
 // The winding is checked against the upper pole rather than a camera angle.
 if(g.attributes.normal.getY(top)<0){for(const ar of [front,rear])for(let i=0;i<ar.length;i+=3)[ar[i+1],ar[i+2]]=[ar[i+2],ar[i+1]];g.setIndex([...front,...rear]);g.computeVertexNormals();}
 const half=idx=>{const h=new T.BufferGeometry();for(const k of ['position','normal','uv'])h.setAttribute(k,g.attributes[k]);h.setIndex(idx);return h;};
 return {full:g,front:half(front),rear:half(rear),hull:outline(g)};
}
// Closed, rounded asymmetric ears with real volume, taper and bend.
function earGeometry(type,w,h,d,segments=32,rings=20){
 const points=type==='rabbit'?[[0,0,0,0],[.09,.72,.55,0],[.28,1,.9,.04],[.58,.91,1,.15],[.82,.67,.78,.20],[.95,.36,.42,.18],[1,0,0,.16]]:
 type==='bear'?[[0,0,0,0],[.12,.68,.65,0],[.38,1,1,0],[.65,.94,.88,-.04],[.88,.63,.56,-.04],[1,0,0,-.04]]:
 type==='pig'?[[0,0,0,0],[.16,.74,.7,.03],[.40,1,1,.23],[.65,.84,.83,.46],[.88,.48,.52,.75],[1,0,0,.86]]:
 [[0,0,0,0],[.12,.94,.85,0],[.35,1,1,.01],[.60,.69,.73,.02],[.83,.35,.39,.02],[.96,.13,.16,.01],[1,0,0,0]];
 const v=[],idx=[],add=(x,y,z)=>v.push(x,y,z);
 add(0,0,0);for(let j=1;j<rings;j++){const t=j/rings,rx=w*value(points,t,1),rz=d*value(points,t,2),bend=d*value(points,t,3);for(let i=0;i<segments;i++){const a=i/segments*TAU;add(rx*Math.sin(a),h*t,rz*Math.cos(a)+bend);}}
 const end=v.length/3;add(0,h,d*points.at(-1)[3]);for(let i=0;i<segments;i++){const k=(i+1)%segments;idx.push(0,1+k,1+i);for(let j=0;j<rings-2;j++){const a=1+j*segments+i,b=1+j*segments+k,c=a+segments,d=b+segments;idx.push(a,b,c,b,d,c);}idx.push(end,end-segments+i,end-segments+k);}
 let g=geometry(v,idx);if(g.attributes.normal.getY(end)<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals();}return g;
}
// Curved, raised face patches: each vertex is projected onto the sculpt.
// The edges sit on the skin while the center has a controlled real relief.
function patch(p,x,y,rx,ry,lift,depth,shape=null,segments=40,rings=8){
 const v=[],idx=[],add=(a,b,q)=>{v.push(a,b,frontZ(p,a,b)+lift+depth*Math.sqrt(Math.max(0,1-q*q)));};
 add(x,y,0);
 for(let j=1;j<=rings;j++){const q=j/rings;for(let i=0;i<segments;i++){const t=i/segments*TAU,mod=shape?shape(t):1;add(x+rx*q*Math.cos(t)*mod,y+ry*q*Math.sin(t)*mod,q);}}
 for(let i=0;i<segments;i++){const k=(i+1)%segments;idx.push(0,1+i,1+k);for(let j=0;j<rings-1;j++){const a=1+j*segments+i,b=1+j*segments+k,c=a+segments,d=b+segments;idx.push(a,c,b,b,c,d);}}
 return geometry(v,idx);
}
function curveGeometry(points,radius=.008){return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),24,radius,8,false);}
function dogMaterial(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const c=canvas.getContext('2d');
 c.fillStyle='#eeeeee';c.fillRect(0,0,512,512);
 const xy=(x,y)=>[512*(.5+x/1.5),512*(1-(y-.12)/1.55)];
 const path=(cmd,...pts)=>c[cmd](...pts.flatMap(q=>xy(...q)));
 c.fillStyle='#fffefd';c.beginPath();path('moveTo',[0,1.13]);
 path('bezierCurveTo',[-.23,1.17],[-.47,1.13],[-.47,1.065]);path('bezierCurveTo',[-.43,.99],[-.16,1.055],[-.18,.88]);
 path('bezierCurveTo',[-.19,.77],[-.38,.67],[-.35,.43]);path('bezierCurveTo',[-.35,.22],[-.13,.18],[0,.18]);
 path('bezierCurveTo',[.13,.18],[.35,.22],[.35,.43]);path('bezierCurveTo',[.38,.67],[.19,.77],[.18,.88]);path('bezierCurveTo',[.16,1.055],[.43,.99],[.47,1.065]);path('bezierCurveTo',[.47,1.13],[.23,1.17],[0,1.13]);c.closePath();c.fill();
 for(const x of [-.14,.14]){const [a,b]=xy(x,1.335);c.beginPath();c.ellipse(a,b,15,12,0,0,TAU);c.fill();}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 const m=new T.MeshStandardMaterial({map,roughness:.94});m.userData.textureSeams=true;m.userData.mochiShade=true;m.userData.mieSmooth=true;return m;
}
export function yosiAssets(r,type){
 if(!YOSI_SCULPTS[type])type='rabbit';
 r.yosiAssets??=new Map();if(r.yosiAssets.has(type))return r.yosiAssets.get(type);
 const soft=r.gl.isSoftwareRenderer,s=YOSI_SCULPTS[type],p=s.body,shape=sculptYosi(type,soft?40:80,soft?30:56);
 const mat=(color)=>new T.MeshStandardMaterial({color,roughness:.94,metalness:0});
 const fur=mat(type==='dog'?0xeeeeee:type==='chick'?0xfaf8e7:0xfffefd),white=mat(0xfffefd),pink=mat(0xf8e9ef),beak=mat(0xf2cda8);
 const black=new T.MeshBasicMaterial({color:0x171419}),ink=new T.MeshBasicMaterial({color:0x171419,side:T.BackSide});
 const pieces=[],expressions={neutral:[],blink:[],happy:[],sad:[],worried:[]};
 const put=(name,g,m,arr=pieces)=>arr.push({name,g,m});
 const oval=(name,x,y,rx,ry,lift,depth,m,arr=pieces,sh=null)=>put(name,patch(p,x,y,rx,ry,lift,depth,sh,soft?24:40,soft?4:8),m,arr);
 const stroke=(name,pts,m=black,radius=.008,arr=pieces)=>put(name,curveGeometry(pts.map(([x,y,lift=.015])=>[x,y,frontZ(p,x,y)+lift]),radius),m,arr);
 const [ex,ey,erx,ery]=s.eye,[my,mx,mh]=s.muzzle;
 if(s.cheek){const [cx,cy,rx,ry]=s.cheek;for(const sign of [-1,1])oval('yosi-blush',sign*cx,cy,rx,ry,.002,.001,pink);}
 for(const expr of Object.keys(expressions)){
  const arr=expressions[expr];
  for(const sign of [-1,1]){
   const x=sign*ex;
   if(expr==='blink'||expr==='happy'){
    stroke('yosi-closed-eye',[[x-erx,ey,.011],[x,ey+(expr==='happy'?.022:-.004),.012],[x+erx,ey,.011]],black,.009,arr);
   }else if(type==='chick'){oval('yosi-dot-eye',x,ey,erx,ery,.008,.009,black,arr);}
   else{
    const ry=ery*(expr==='sad'?.80:1);
    oval('yosi-eye-rim',x,ey,erx,ry,.006,.015,black,arr);
    oval('yosi-eye-white',x,ey,erx-.009,Math.max(.014,ry-.009),.009,.017,white,arr);
    oval('yosi-pupil',x,ey,erx*(type==='bear'||type==='dog'?.68:.57),ry*.83,.027,.009,black,arr);
    if(expr==='worried')stroke('yosi-worried-brow',[[x-erx*.4,ey+ry+.035,.006],[x+erx*.5,ey+ry+.055,.006]],black,.006,arr);
   }
  }
 }
 if(type==='pig'||type==='chick'){
  oval('yosi-snout-rim',0,my,mx,mh,.009,.064,black);
  oval(type==='pig'?'yosi-pig-snout':'yosi-beak',0,my,mx-.010,mh-.009,.015,.070,type==='pig'?pink:beak);
  if(type==='pig')for(const sign of [-1,1])oval('yosi-nostril',sign*.082,my,.026,.049,.076,.008,black);
  else stroke('yosi-beak-seam',[[-mx+.015,my,.035],[-.055,my,.071],[.055,my+.008,.071],[mx-.015,my+.01,.035]],black,.008);
 }else{
  // Two-lobed muzzle is sculpted as one smooth raised surface; rabbit has
  // a visible centre seam, bear/cat/dog retain their connected mouth shape.
  const lobes=t=>1-.12*Math.pow(Math.abs(Math.sin(t)),8);
  oval('yosi-muzzle-rim',0,my,mx*1.23,mh,.008,.059,black,pieces,lobes);
  oval('yosi-muzzle',0,my,mx*1.23-.009,mh-.008,.013,.066,white,pieces,lobes);
  oval('yosi-nose',0,my+mh*.78,.047,.028,.055,.033,black);
  if(type==='rabbit')stroke('yosi-muzzle-seam',[[0,my+mh*.50,.076],[0,my,.081],[0,my-mh*.85,.033]],black,.008);
  else oval('yosi-mouth',0,my-mh*.90,.036,.018,.022,.012,black);
  if(type==='cat')for(const sign of [-1,1])for(const d of [0,.026])stroke('yosi-whisker',[[sign*mx*1.18,my-d,.017],[sign*(mx*1.23+.038),my-d+.007,.009]],black,.006);
 }
 const ear=s.ear?earGeometry(type,s.ear[3],s.ear[4],s.ear[5],soft?20:32,soft?12:20):null;
 const a={shape,fur,front:type==='dog'?dogMaterial():fur,rear:fur,ink,black,white,pieces,expressions,ear,earHull:ear?outline(ear,.007):null};
 r.yosiAssets.set(type,a);return a;
}
export function buildYosi(r,p,m,type){
 const s=YOSI_SCULPTS[type],a=yosiAssets(r,type),root=new T.Group();root.name='yosi-'+type;m.model.add(root);
 const add=(g,mat,name,parent=root,shadow=true)=>{const q=r.mesh(g,mat,parent);q.name=name;q.castShadow=q.receiveShadow=shadow;return q;};
 const face=add(a.shape.front,a.front,'yosi-face'),rear=add(a.shape.rear,a.rear,'yosi-back');
 const soft=r.gl.isSoftwareRenderer;if(!soft)add(a.shape.hull,a.ink,'yosi-outline',root,false);
 for(const q of a.pieces)add(q.g,q.m,q.name,root,false);
 const expressions={};for(const [expr,parts] of Object.entries(a.expressions)){const g=new T.Group();g.name='yosi-expression-'+expr;root.add(g);for(const q of parts)add(q.g,q.m,q.name,g,false);g.visible=expr==='neutral';expressions[expr]=g;}
 const ears=[];
 if(s.ear)for(const sign of [-1,1]){
  const [x,y,z,w,h,d]=s.ear,e=new T.Group();e.name='yosi-ear-'+(sign<0?'left':'right');root.add(e);e.position.set(sign*x,y,z);e.rotation.z=sign*(type==='rabbit'?-.08:type==='bear'?-.48:type==='pig'?-.24:-.20);e.userData.baseTilt=e.rotation.z;
  add(a.ear,a.fur,'yosi-ear-volume',e);if(!soft)add(a.earHull,a.ink,'yosi-ear-outline',e,false);
  if(type==='bear'){const q=r.ellipsoid(e,[w*.20,h*.105,.009],[0,h*.55,d*.97],a.black,true);q.castShadow=false;}
  if(type==='rabbit'||type==='pig'){const q=curveGeometry([[sign*w*.35,h*.18,d*.74],[sign*w*.08,h*.38,d*.96],[sign*w*.04,h*.64,d*.97]],.006);add(q,a.black,'yosi-ear-fold',e,false);}
  if(type==='dog'){const q=curveGeometry([[sign*w*.30,h*.40,d*.85],[-sign*w*.02,h*.56,d*.75],[sign*w*.22,h*.65,d*.65]],.006);add(q,a.black,'yosi-ear-fold',e,false);}
  ears.push(e);
 }
 const tail=new T.Group();tail.name='yosi-tail';root.add(tail);tail.position.set(...s.tail);
 const lump=(size,pos,mat=a.fur)=>{const q=r.ellipsoid(tail,size,pos,mat,true);if(!soft){const edge=r.mesh(q.geometry,a.ink,q);edge.scale.setScalar(1.055);}return q;};
 if(type==='rabbit'||type==='bear'){lump([.092,.091,.075],[0,0,-.045]);for(let i=0;i<7;i++){const t=i*TAU/7;lump([.044,.044,.049],[.066*Math.cos(t),.066*Math.sin(t),-.052]);}}
 if(type==='cat'||type==='pig'||type==='dog'){
  const points=type==='cat'?[[0,0,0],[.14,-.045,-.11],[.31,-.03,-.14],[.46,.065,-.10]]:type==='pig'?[[0,0,0],[.085,.015,-.095],[.115,.095,-.115],[.045,.145,-.125],[-.025,.09,-.135],[.03,.047,-.14]]:[[0,0,0],[-.015,-.10,-.105],[.035,-.18,-.125],[.105,-.24,-.065]];
  const radius=type==='pig'?.025:type==='dog'?.061:.065;const g=curveGeometry(points,radius);add(g,a.fur,'yosi-tail-volume',tail);lump([radius,radius,radius],points.at(-1));if(!soft)add(outline(g,.006),a.ink,'yosi-tail-outline',tail,false);
 }
 root.visible=false;return {root,face,rear,tail,ears,expressions};
}
export function yosiExpression(r,p,expr){
 const y=p.mochiParts.yosiParts?.[p.yosiType];if(!y)return;
 for(const [name,part] of Object.entries(y.expressions))part.visible=name===(y.expressions[expr]?expr:'neutral');
}
export function yosiRig(type){return YOSI_SCULPTS[type]||YOSI_SCULPTS.rabbit;}
