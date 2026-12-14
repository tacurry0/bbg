// This file consumes a *resolved* NightStadium park. Local +Z is CF, +X is RF.
// Coordinates in this file are display-only: never mutate the collision spec.
import * as T from './vendor/three.module.min.js';
import {crowdSeed} from './crowd-layout.js?v=375';

const {PI,sin,cos,tan,atan2,hypot,SQRT2}=Math,D=PI/180,Q=PI/4;
const lerp=(a,b,u)=>a+(b-a)*u, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wall=(p,a)=>NightPlayers.wallDistance(p,a),height=(p,a)=>NightPlayers.fenceHeight(p,a);
const radial=(a,r,y)=>[sin(a)*r,y,cos(a)*r],span=(a,b)=>hypot(a[0]-b[0],a[2]-b[2]);
const mix=(a,b,u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u)];
const lift=(p,d)=>[p[0],p[1]+d,p[2]], move=(o,x,y,z,a)=>[o[0]+cos(a)*x+sin(a)*z,o[1]+y,o[2]-sin(a)*x+cos(a)*z];
const shade=(color,f)=>new T.Color(color).multiplyScalar(f).getHex();
const floor=0x83959e,cap=0xc1cdd1,steel=0x486074,glass=0x142c3a,shadow=0x101f2a,planks=0x9f7653;
const keys=['lf','lc','cf','rc','rf','first','third','home'];
const cuts=[-Q,-.51,-.145,.145,.51,Q];
export function sectionAt(a){
 if(Math.abs(a)<=Q)return keys[cuts.slice(1).findIndex(t=>a<=t)];
 return Math.abs(a)>=3*Q?'home':a>0?'first':'third';
}
// One buffer per pickable part in WebGL, per solid color on the software path.
// No THREE object per plank, lamp, stair, person or building window.
class Paint{
 constructor(g,kind,section,software){Object.assign(this,{g,kind,section,software});this.groups=new Map();this.palette=new Map();}
 quad(color,a,b,c,d,lit=false){
  const key=(this.software?color:'')+'/'+lit;
  if(!this.groups.has(key))this.groups.set(key,{color,lit,p:[],i:[],col:[]});
  const {p,i,col}=this.groups.get(key),n=p.length/3;
  p.push(...a,...b,...c,...d);i.push(n,n+1,n+2,n+2,n+1,n+3);
  if(!this.software){
   if(!this.palette.has(color))this.palette.set(color,new T.Color(color).toArray());
   const v=this.palette.get(color);col.push(...v,...v,...v,...v);
  }
 }
 panel(color,a,b,h,lit=false){this.quad(color,a,b,lift(a,h),lift(b,h),lit);}
 box(color,o,w,h,d,a=0,lit=false){
  const x=w/2,z=d/2,pt=(u,v)=>move(o,u,-h/2,v,a);
  const A=pt(-x,-z),B=pt(x,-z),C=pt(-x,z),E=pt(x,z);
  this.panel(color,A,B,h,lit);this.panel(color,E,C,h,lit);
  this.panel(color,C,A,h,lit);this.panel(color,B,E,h,lit);
  this.quad(color,lift(A,h),lift(C,h),lift(B,h),lift(E,h),lit);
  if(o[1]>h/2+.1)this.quad(color,A,B,C,E,lit);
 }
 beam(color,a,b,size,lit=false){
  const dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz);
  if(l<.001){this.box(color,mix(a,b,.5),size,Math.abs(a[1]-b[1]),size,0,lit);return;}
  const side=(p,w)=>[p[0]+dz/l*w,p[1],p[2]-dx/l*w],r=size/2;
  for(const dir of [-1,1]){
   this.quad(color,lift(side(a,-r),dir*r),lift(side(a,r),dir*r),lift(side(b,-r),dir*r),lift(side(b,r),dir*r),lit);
   this.quad(color,lift(side(a,dir*r),-r),lift(side(a,dir*r),r),lift(side(b,dir*r),-r),lift(side(b,dir*r),r),lit);
  }
 }
 done(name){
  for(const {p,i,col,color,lit} of this.groups.values()){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   if(!this.software)geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
   geo.setIndex(i);if(!lit)geo.computeVertexNormals();
   const Mat=lit?T.MeshBasicMaterial:T.MeshLambertMaterial;
   const mesh=new T.Mesh(geo,new Mat({vertexColors:!this.software,color:this.software?color:0xffffff,side:T.DoubleSide}));
   mesh.name=name;mesh.userData={kind:this.kind,section:this.section,disposeMaterial:true,lit};
   this.g.add(mesh);
  }
 }
}
function face(g,o,w,h,a,tex,kind,section,opts={}){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,...opts}));
 mesh.position.set(...o);mesh.rotation.y=a;mesh.userData={kind,section,disposeTexture:true,disposeMaterial:true};
 mesh.name='Studio '+kind;g.add(mesh);return mesh;
}
function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
export function cutTurf(s){
 const dirt=s.surface==='dirt';
 return texture(512,512,(c,w,h)=>{
  c.fillStyle=dirt?s.clayColor:s.turfColor;c.fillRect(0,0,w,h);
  c.translate(w/2,h*.75);c.scale(w/1024,w/1024);c.rotate(((s.ultra.mowAngle||0)+(s.mow==='diagonal'?45:0))*D);
  if(!dirt&&s.mow!=='plain'){
   const k=s.surface==='grass'?.082:.042;c.fillStyle='rgba(255,255,255,'+k+')';
   for(let x=-1536;x<1536;x+=48)c.fillRect(x,-1536,24,3072);
   if(s.mow==='checker')for(let y=-1536;y<1536;y+=48)c.fillRect(-1536,y,3072,24);
  }
  c.resetTransform();const data=c.getImageData(0,0,w,h);
  let seed=2654435761;const amplitude=dirt?20:s.surface==='grass'?12:7;
  for(let i=0;i<data.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const delta=(seed/4294967296-.5)*amplitude;
   for(let k=0;k<3;k++)data.data[i+k]+=delta;
  }c.putImageData(data,0,0);
 });
}
// Layout and construction share this profile. The old wall is only a support
// datum for terrace decking. Never make it a second fence or a collision plane.
function layout(p,boundary){
 const s=p.customSpec,u=s.ultra,terraces=u.terraces||{},mochi=NightStadium.mochi(p);
 const original=Array.from({length:9},(_,i)=>wall(p,(i-4)*Q/4));
 for(const [key,dir] of [['right',1],['left',-1]])terraces[key]?.dist?.forEach((r,i)=>original[4+dir*(i+1)]=r);
 const base={...p,fenceAnchors:original},w=s.foulWidth;
 const radius=a=>Math.max(wall(p,a),wall(base,a));
 const range={};
 for(let i=0;i<5;i++)range[keys[i]]=[cuts[i],cuts[i+1]];
 Object.assign(range,{first:[Q,3*Q],third:[-3*Q,-Q],home:[3*Q,5*Q]});
 const zones={};
 for(const [key,[a,b]] of Object.entries(range)){
  const sec=u.sections?.[key]||{},out=keys.indexOf(key)<5,home=key==='home',side=key==='first'?1:-1;
  // Increase contour sampling only for steep or sharply cornered flanks.
  const variation=out?Math.max(...Array.from({length:9},(_,j)=>Math.abs(radius(lerp(a,b,j/9))-radius(lerp(a,b,(j+1)/9))))):0;
  const n=out?Math.max(6,Math.ceil((b-a)*(variation>3?60:28))):home?8:12;
  const path=(t,off,h)=>{
   if(mochi){const angle=lerp(a,b,t);return radial(angle,boundary(p,angle)+off,h);}
   if(out){const angle=lerp(a,b,t);return radial(angle,radius(angle)+off,h);}
   if(home)return radial(lerp(a,b,t),w+off,h);
   // Two joined runs. The short return spans the end of each foul line.
   // Their common endpoints are also the endpoints of the OF and plate arcs.
   t=side===1?t:1-t;const len=radius(side*Q)+off;
   const along=len*(1-clamp((t-1/6)*1.2,0,1)),across=(w+off)*Math.min(1,t*6);
   return [side*(along+across)/SQRT2,h,(along-across)/SQRT2];
  };
  const enabled=s.standLayout==='full'||(out?s.standLayout==='outfield':s.standLayout==='infield')||
   s.standLayout==='left'&&['third','lf','lc'].includes(key)||s.standLayout==='right'&&['first','rf','rc'].includes(key);
  const type=sec.type||(enabled?'standard':'none'),rows=clamp(sec.rows??s.standRows,1,64),tiers=clamp(sec.tiers||1,1,Math.min(3,rows));
  const start=out?2.1:home?(u.backstop==='close'?1.1:5.2):3.6;
  const step=type==='box'?1.09:type==='standing'?.72:.84;
  const clearance=out?Math.max(...Array.from({length:n+1},(_,j)=>height(p,lerp(a,b,j/n))))+.38:
   home?(u.backstop==='close'?2.14:3.25):2.45;
  const depth=type==='none'?start:type==='concourse'?start+5:start+rows*step+2.05*(tiers-1)+2.35;
  const ceiling=p.roofProfile?Math.min(...Array.from({length:n+1},(_,j)=>{
   const [x,,z]=path(j/n,depth,0);return NightPlayers.roofSurface(p,x,z);
  }))-3.9:Infinity;
  const rise=Math.max(.03,Math.min(step*tan((sec.slope??s.standSlope)*D),(ceiling-clearance-3.4*(tiers-1))/rows));
  const top=type==='none'?0:type==='concourse'?clearance+1:clearance+rise*rows+3.4*(tiers-1);
  zones[key]={key,a,b,n,out,type,rows,tiers,step,start,depth,path,clearance,top,rise,color:sec.color||s.seatColor,accent:sec.accent||s.railColor,crowd:sec.crowd??s.crowd};
 }
 const stand=a=>{
  a=atan2(sin(a),cos(a));const key=sectionAt(a),q=zones[key];
  const r=boundary(p,a);
  const at=off=>q.out?radius(a)+off:mochi||key==='home'?r+off:
   Math.min((radius(Math.sign(a)*Q)+off)/Math.max(.001,cos(Math.abs(a)-Q)),(w+off)/Math.max(.001,sin(Math.abs(a)-Q)));
  return {section:key,radius:at(q.depth),height:q.top,frontRadius:at(q.start),frontHeight:q.clearance};
 };
 const angle=(s.boardPosition==='left'?-.46:s.boardPosition==='right'?.46:0)+(u.boardShift||0)*D;
 const under=stand(angle),width=s.boardWidth,h=s.boardHeight;
 const extents=Array.from({length:17},(_,i)=>i/16-.5).map(k=>stand(clamp(angle+k*width/under.radius,-Q,Q)));
 const rb=Math.max(...extents.map(t=>t.radius))+2.2+(u.boardDepth||0);
 const y=Math.max(s.boardElevation,h/2+Math.max(...extents.map(t=>t.height+(u.sections?.[t.section]?.covered?6:0)),Math.abs(angle)<.25?s.eyeHeight:0)+1.2);
 const position=radial(angle,rb,y);
 const roof=NightPlayers.roofSurface(p,position[0],position[2])-.95;
 const fit=Math.max(1,Math.min(h,roof-(y-h/2)));
 position[1]=Math.min(y,roof-fit/2);
 const board={pos:position,angle,width,height:fit};
 return {p,s,u,zones,stand,radius,board,boundary};
}
export const adjustedBoard=(p,boundary)=>layout(p,boundary).board;
function addPeople(g,A,B,occupancy,width=.76){
 const d=span(A,B);if(d<.48)return;
 const count=Math.max(1,Math.round(d/width)),row=[];
 if(g.userData.compact&&g.userData.crowdRows.length%2){g.userData.crowdRows.push([]);return;}
 for(let k=0;k<count;k++){
  const [x,y,z]=mix(A,B,(k+.5)/count);
  row.push({x,y,z,occupancy:clamp(occupancy*.01,0,1),yaw:atan2(-x,19-z),seatWidth:d/count});
 }
 g.userData.crowdRows.push(row);
}
function seating(g,L,k,software,ink){
 const {s,u,p}=L,q=L.zones[k],{n,out,type,rows,tiers,step,start,depth,path,clearance,top,rise,color,accent,crowd}=q;
 const b=new Paint(g,'seats',k,software);
 const lawn=type==='lawn',standing=type==='standing',boxes=type==='box',deck=type==='deck',cheer=type==='cheer';
 if(type==='none')return;
 const grass=shade(s.turfColor,.91),base=lawn?grass:deck||boxes?planks:shade(color,.48);
 const ice=shade(color,1.25),sideA=shade(accent,.69),isInk=ink&&out&&k!=='cf';
 const under=shade(color,.29),lip=shade(color,.8);
 const ring=(j,r1,y1,r2,y2,c,lit=false)=>b.quad(c,path(j/n,r1,y1),path((j+1)/n,r1,y1),path(j/n,r2,y2),path((j+1)/n,r2,y2),lit);
 for(let j=0;j<n;j++){
  ring(j,start,0,start,clearance,under);
  if(out&&!u.terraces?.[k==='lf'||k==='lc'?'left':'right'])ring(j,0,.012,start,.012,floor);
  ring(j,start-.04,clearance-.26,start-.04,clearance-.05,accent);
  ring(j,depth,.01,depth,top+.73,steel);
  ring(j,depth-.17,top+.73,depth+.15,top+.73,cap);
  ring(j,depth-(type==='concourse'?5:2.35),top,depth,top,floor);
  if(type==='concourse')ring(j,start,clearance,start,top,floor);
 }
 if(type!=='concourse'){
  for(let t=0;t<tiers;t++){
   const first=Math.round(rows*t/tiers),last=Math.round(rows*(t+1)/tiers),r0=start+step*first+2.05*t,y0=clearance+rise*first+3.4*t;
   const rt=r0+step*(last-first),yt=y0+rise*(last-first);
   for(let j=0;j<n;j++){
    const A=j/n,B=(j+1)/n;
    if(t){
     // Dark lobby under a projecting deck with regular structural piers and exits.
     ring(j,r0-2.05,y0-3.4,r0+1.4,y0-3.4,floor);
     ring(j,r0+1.4,y0-3.4,r0+1.4,y0-.92,j%3===1?shadow:glass);
     ring(j,r0,y0-.92,r0+1.4,y0-.92,steel);
     ring(j,r0,y0-.92,r0,y0+.14,lip);
     ring(j,r0-.02,y0-.08,r0-.02,y0+.08,accent,true);
     const post=path(A,r0+.1,y0-3.4);
     b.panel(floor,post,path(A+.04/n,r0+.1,y0-3.4),2.5);
    }
    // End caps of the raked slab are real surfaces, including at tier transitions.
    for(const v of j===0?[0]:j===n-1?[1]:[]){
     b.quad(steel,path(v,r0,0),path(v,rt,0),path(v,r0,y0),path(v,rt,yt));
     b.quad(steel,path(v,rt,0),path(v,rt+2.35,0),path(v,rt,yt),path(v,rt+2.35,yt));
    }
    const length=span(path(A,r0,0),path(B,r0,0)),gap=Math.min(.19,.53/Math.max(.01,length)),a=A+gap/n,c=B-gap/n;
    const gate=(j%3===1||k==='home'&&j%3===2)&&last-first>=6;
    const gateStart=last-Math.min(4,Math.floor((last-first)*.4)),gr=r0+step*(gateStart-first),gy=y0+rise*(gateStart-first);
    if(gate){
     const left=A+.07/n,right=A+Math.min(.73,2.6/Math.max(1,length))/n;
     b.quad(glass,path(left,gr,gy-.1),path(right,gr,gy-.1),path(left,rt,yt),path(right,rt,yt));
     b.panel(shadow,path(left,rt-.15,yt-.45),path(right,rt-.15,yt-.45),1.32);
     b.panel(cap,path(left,rt-.17,yt+.82),path(right,rt-.17,yt+.82),.17);
     b.quad(cap,path(right,gr,gy),path(right,rt,yt),path(right,gr,gy+.62),path(right,rt,yt+.92));
    }
    const stride=software||g.userData.compact?Math.max(1,Math.ceil((last-first)/7)):1;
    for(let row=first;row<last;row++){
     const r=r0+(row-first)*step,y=y0+(row-first)*rise,gateRow=gate&&row>=gateStart;
     let la=gateRow?Math.max(a,A+Math.min(.83,3.18/Math.max(1,length))/n):a;
     if(la>=c)la=c;
     const standRow=standing||deck||lawn,occupied=(!deck||row%3===0)&&(!boxes||row%2===0);
     if(occupied){
      const ySeat=y+(lawn?.06:standRow?.16:.28);
      const U=path(la,r+step*.46,ySeat),V=path(c,r+step*.46,ySeat);
      if(Math.max(U[1],V[1])+1.5<Math.min(NightPlayers.roofSurface(p,U[0],U[2]),NightPlayers.roofSurface(p,V[0],V[2])))
       addPeople(g,U,V,crowd,lawn?1.3:boxes?1.05:.76);
     }
     if((row-first)%stride)continue;
     const m=Math.min(stride,last-row),next=r+step*m,ny=y+rise*m;
     const stairs=gateRow?la:a;
     // Leave every aisle free of seat backs and fans.
     const bearing=(x,z,r2,h2,o)=>b.quad(o,path(x,r,y),path(z,r,y),path(x,r2,h2),path(z,r2,h2));
     if(!gateRow)bearing(A,stairs,next,ny,floor);
     bearing(c,B,next,ny,floor);
     if(la>=c)continue;
     if(lawn||software||deck||g.userData.compact){
      bearing(la,c,next,ny,lawn?(row%4===1?shade(grass,1.1):grass):base);
     }else{
      bearing(la,c,next,y,base);
      b.quad(under,path(la,next,y),path(c,next,y),path(la,next,ny),path(c,next,ny));
     }
     if(!standRow&&occupied){
      const rr=r+step*m*.73;
      const pan=(l,z,inkColor)=>{
       const shadeRow=inkColor||(cheer&&Math.floor((row+j)/3)%2?accent:row%7===0?ice:color);
       b.quad(shadeRow,path(l,r+.1,y+.26),path(z,r+.1,y+.26),path(l,rr,y+.26),path(z,rr,y+.26));
       b.panel(shadeRow,path(l,rr,y+.26),path(z,rr,y+.26),.32);
      };
      if(isInk){
       const parts=software?3:6;
       for(let f=0;f<parts;f++){
        const u=lerp(la,c,(f+.5)/parts),screenU=((lerp(q.a,q.b,u)+(q.b<0?Q:-.145))/(Q-.145));
        pan(lerp(la,c,f/parts),lerp(la,c,(f+1)/parts),ink(screenU,1-(row+.5)/rows));
       }
      }else pan(la,c);
     }
     if((deck||standing||boxes)&&(row-first)%(boxes?2:3)===0){
      b.panel(accent,path(la,r,y+.63),path(c,r,y+.63),.1);
      if(boxes)b.quad(sideA,path(c,r,y),path(c,r,y+.85),path(c,next+step,ny),path(c,next+step,ny+.85));
     }
     if(cheer&&(row-first)%5===0)b.panel(accent,path(la,r,y+.03),path(c,r,y+.03),.11);
    }
   }
  }
 }
 b.done('Grandstand · '+k+' · '+type+' · '+tiers);
}
function terrace(g,L,sign,software){
 const cfg=L.u.terraces?.[sign===1?'right':'left'];if(!cfg?.depth)return;
 const {p,s,radius,zones}=L;
 const N=24,deck=0x84694e;
 for(let i=0;i<N;i+=4){
  const section=sectionAt(sign*Q*(i+2)/N),b=new Paint(g,'seats',section,software);
  for(let j=i;j<i+4;j++){
   const a=sign*Q*j/N,c=sign*Q*(j+1)/N;
   const d=t=>Math.max(0,radius(t)-wall(p,t)),H=t=>height(p,t)+.16;
   if(Math.max(d(a),d(c))<.05)continue;
   const pt=(t,v,y)=>radial(t,wall(p,t)+v,H(t)+y);
   const l=pt(a,.08,0),r=pt(c,.08,0),A=pt(a,d(a)+1.95,0),B=pt(c,d(c)+1.95,0);
   b.quad(deck,l,r,A,B);b.panel(s.railColor,l,r,.15);
   b.panel(s.railColor,lift(l,.72),lift(r,.72),.078);
   b.box(s.railColor,lift(l,.37),.075,.75,.075);
   const walk=t=>pt(t,d(t)+.32,.012);
   b.quad(0xad9d86,walk(a),walk(c),lift(A,.012),lift(B,.012));
   if(j%6===1)continue;
   const depth=Math.min(d(a),d(c));if(depth<1)continue;
   const q=zones[section],standing=depth<3||cfg.depth<3;
   const n=standing?1:Math.max(1,Math.floor((depth-.95)/.83));
   for(let row=0;row<n;row++){
    const off=.72+row*.83,h=standing?.04:.27+row*.18;
    const U=pt(a,off,h),V=pt(c,off,h);
    if(!standing){
     const C=pt(a,off+.43,h),E=pt(c,off+.43,h);
     b.quad(q.color,U,V,C,E);b.panel(q.color,C,E,.38);
     b.panel(steel,pt(a,off,0),pt(c,off,0),h);
    }
    addPeople(g,U,V,q.crowd);
   }
  }
  b.done('Terrace · '+section+' · '+cfg.depth+' m');
 }
}
function previewCrowd(g,software,level){
 const b=new Paint(g,'seats',null,software),shirts=[0xf5edd7,0x5788b4,0xba5145,0xe0bd51,0xe8f2fa,0x387586];
 let index=0;
 for(const row of g.userData.crowdRows){
  const stride=software||g.userData.compact?Math.max(1,Math.round(row.length/2)):2;
  for(let i=0;i<row.length;i+=stride){
   const f=row[Math.min(row.length-1,i+(stride>>1))],id=index+i;
   if(crowdSeed(id)>=(level==null?f.occupancy:level*.01))continue;
   const o=[f.x,f.y,f.z],h=.52+crowdSeed(id+234)*.25,w=Math.min(.56*stride,1.6);
   const cloth=shirts[Math.floor(crowdSeed(id+91)*shirts.length)];
   b.panel(cloth,move(o,-w/2,0,0,f.yaw),move(o,w/2,0,0,f.yaw),h);
   if(!software&&!g.userData.compact){
    const x=.21;for(const step of [-1,1])b.panel(0xa57556,move(o,x*step-.106,h,0,f.yaw),move(o,x*step+.106,h,0,f.yaw),.21);
   }
  }index+=row.length;
 }
 b.done('Preview · spectators');
}
function press(g,L,software){
 const {p,s,u,zones}=L,q=zones.home,b=new Paint(g,'backstop','home',software);
 const dark=u.backstop==='dark',near=u.backstop==='close',r=s.foulWidth,trim=dark?0x254051:s.dugoutColor;
 if(NightStadium.mochi(p))return;
 // Keep the camera bay behind the solid pad, not between the pitcher and catcher.
 const z=-(r+q.start*.56),bays=near?3:dark?7:5,unit=Math.min(2.45,r*1.32/bays),half=bays*unit/2;
 const h=near?2.45:dark?3.8:3.3;
 b.box(trim,[0,1.08,z],2*half+.35,2.15,.42);
 b.box(shadow,[0,(2+h)/2,z-.25],2*half,h-2,.22);
 for(let i=0;i<bays;i++){
  const x=(i+.5)*unit-half;
  b.box(steel,[x-unit/2,(2+h)/2,z+.04],.1,h-1.84,.27);
  if(i!==(bays>>1)){
   b.box(dark?0x102534:0x294456,[x,(2+h)/2,z-.11],unit-.18,h-2.16,.05);
   b.box(steel,[x,2.12,z+.13],unit-.16,.1,.47);
  }else{
   b.box(0x0b1520,[x,(2+h)/2,z+.08],.61,.31,.62);
   b.box(0x253648,[x,(2+h)/2,z+.42],.28,.22,.19);
  }
 }
 b.box(steel,[half,(2+h)/2,z+.04],.1,h-1.84,.27);
 b.box(trim,[0,h+.04,z+.04],half*2+.5,.21,1.28);
 b.box(dark?0x425968:0x758da1,[0,h+.12,z+.65],half*2+.54,.11,.15);
 for(const sign of [-1,1]){
  const a=sign*.55,x=(r+.5)*sin(a),z=-(r+.5)*cos(a);
  b.box(steel,[x,4.35,z],.102,8.7,.102);
  const q0=radial(PI-a,r+.4,2),q1=radial(PI-sign*.32,r+.4,2);
  b.panel(trim,q0,q1,.24);
 }
 b.done('Backstop · '+u.backstop);
 // Alpha coverage falls off at a distance. The clear central band coincides
 // with the projected strikezone, avoiding a moiré target behind the plate.
 if(!software){
  const width=2*(r+.5)*sin(.55),tex=texture(1024,256,(c,w,h)=>{
   c.strokeStyle='rgba(34,47,59,.48)';c.lineWidth=1.15;
   c.beginPath();
   for(let x=-h;x<w+h;x+=17){c.moveTo(x,0);c.lineTo(x+h,h);c.moveTo(x,0);c.lineTo(x-h,h);}
   c.stroke();c.clearRect(.33*w,h*.62,w*.34,h*.38);
  });
  const net=face(g,[0,5.38,-(r+.5)*cos(.55)],width,6.65,0,tex,'backstop','home',{transparent:true,opacity:.48,depthWrite:false});
  net.name='Backstop · protective net';net.userData.unpickable=true;
 }
}
function bench(g,L,side,software){
 const {s,u,p}=L,k=side>0?'first':'third',cfg=u.benches?.[k]||{},a=side*Q;
 const offset=clamp(s.dugoutOffset,3,s.foulWidth-1.55),size=s.dugoutSize;
 const pos=[side*(17+offset)/SQRT2,1,(17-offset)/SQRT2],at=(x,y,z)=>move(pos,side*x,y-1,z,a);
 const b=new Paint(g,'bench',k,software),color=cfg.color||s.dugoutColor,inside=cfg.interior||0x243743;
 b.box(color,at(0,.09,0),2.38,.15,size,a);b.box(inside,at(1.1,1.11,0),.16,2.22,size,a);
 for(const sign of [-1,1])b.box(color,at(0,1,sign*(size/2-.09)),2.41,2,.18,a);
 if(cfg.roof!==false){
  b.box(inside,at(0,2.06,0),2.67,.21,size+.45,a);
  b.box(color,at(-.03,2.24,0),2.76,.43,size+.5,a);
  b.box(s.railColor,at(-1.427,2.447,0),.05,.065,size+.55,a);
 }
 if(cfg.seats!==false){
  b.box(inside,at(.41,.46,0),.62,.2,size-.45,a);
  b.box(shade(color,1.45),at(.39,.59,0),.57,.095,size-.52,a);
  b.box(shade(color,1.24),at(.69,.83,0),.085,.53,size-.52,a);
  b.box(steel,at(.95,1.56,0),.26,.07,size-.43,a);
 }
 b.box(color,at(-1.14,.45,0),.15,.84,Math.max(1,size-2),a);
 if(cfg.rail!==false){
  b.box(s.railColor,at(-1.15,1.05,0),.105,.105,size-1.75,a);
  for(let z=-size/2+1;z<=size/2-.98;z+=1.4)b.box(steel,at(-1.14,.92,z),.075,.28,.075,a);
 }
 const bp=cfg.bullpen||s.bullpen;
 if(bp!=='none'){
  const d=bp==='inside'?Math.max(3,s.foulWidth-1.84):s.foulWidth+1.82;
  const center=at(d-offset,.08,23.5),r=bp==='inside'?3:2.6;
  b.box(s.clayColor,center,r,.1,11.5,a);
  for(const dir of [-1,1])b.box(0xe7e6d8,move(center,0,.085,dir*4.53,a),.63,.07,.14,a);
  b.box(steel,move(center,side*(r/2-.02),.56,0,a),.11,1.1,11.5,a);
  b.box(s.railColor,move(center,side*(r/2-.02),1.16,0,a),.135,.125,11.5,a);
 }
 b.done('Dugout · '+k+' · '+bp);
 return {pos,angle:a,size,offset};
}
function structure(g,L,preview,software){
 const {board,s,u,p}=L,{pos,angle,width:w,height:h}=board;
 const b=new Paint(g,'board',sectionAt(angle),software),frame=u.brand?.frame||(s.boardStyle==='classic'?0x483d2d:0x182b38);
 // Live score face belongs to StadiumRenderer. Mounts follow its dynamic lift.
 if(preview){
  b.box(frame,move(pos,0,0,.05,angle),w*1.02,h*1.043,1.3,angle);
  b.box(shade(frame,1.4),move(pos,0,h*.529,-.25,angle),w*1.04,h*.04,1.8,angle);
  if(!globalThis.NightBrand?.mount)b.box(0x234863,move(pos,0,0,-.695,angle),w*.947,h*.885,.12,angle);
 }
 const post=pos[1]-h*.5;
 for(const dir of [-1,1]){
  b.box(steel,move(pos,dir*w*.34,-pos[1]+post/2,.14,angle),.8,post,.78,angle);
  b.beam(steel,move(pos,dir*w*.34,-h/2-3,.14,angle),move(pos,0,-h/2,.14,angle),.34);
 }
 b.done('Vision · support');
 const eye=new Paint(g,'wall','cf',software);
 // Wrap the sight screen around the actual wall even on a recessed CF.
 const angleSpan=Math.min(.32,s.eyeWidth/(2*p.center));
 const point=a=>radial(a,wall(p,a)+.74,0);
 for(let i=0;i<20;i++){
  const a=angleSpan*(i/10-1),d=angleSpan*((i+1)/10-1);
  eye.panel(s.eyeColor,point(a),point(d),Math.max(s.eyeHeight,height(p,a)+.6,height(p,d)+.6));
 }
 eye.done('Batters eye');
 if(preview)for(let i=0;i<9;i++){
  const a=Q*(i-4)/4,r=wall(p,a),h=height(p,a),before=Math.max(a-.008,-Q),after=Math.min(a+.008,Q);
  const A=radial(before,wall(p,before),0),B=radial(after,wall(p,after),0);
  const map=texture(256,128,c=>{
   c.fillStyle='#0c2735';c.fillRect(0,0,256,128);c.strokeStyle='#f3cb4c';c.lineWidth=6;c.strokeRect(7,7,242,114);
   c.font='900 76px Arial';c.textAlign='center';c.fillStyle='#fff9df';c.fillText(Math.round(r)+'m',128,90);
  });
  const panel=face(g,radial(a,r*.992,h*.56),3.5,Math.min(1.75,h*.83),atan2(A[2]-B[2],B[0]-A[0]),map,'wall',sectionAt(a));
  panel.userData.index=i;panel.renderOrder=2;
 }
}
function shelter(g,L,software){
 const {s,zones,u,p}=L,style=u.canopy;
 const covered=s.venue==='dome'||s.venue==='retractable';
 if(covered){
  const roof=new T.Group();roof.userData.cover=true;roof.name='Retractable cutaway';g.add(roof);
  const b=new Paint(roof,'roof',null,software),c=new Paint(g,'roof',null,software);
  const reach=Math.max(s.left,s.right,s.center,...(p.fenceAnchors||[]))+s.standRows+18;
  const profile=p.roofProfile||{style:s.roofShape,radiusX:reach,radiusZ:reach,height:s.roofHeight,edge:s.roofHeight*.58};
  const temp={roofHeight:s.roofHeight,roofProfile:profile};
  const point=(a,r)=>{const x=sin(a)*r*profile.radiusX,z=48+cos(a)*r*profile.radiusZ;return [x,NightPlayers.roofSurface(temp,x,z),z];};
  const edge=p.roofHeight?0:.65,n=software?36:64,layers=software?6:10;
  for(let j=0;j<n;j++){
   const a=2*PI*j/n,d=2*PI*(j+1)/n;
   for(let i=0;i<layers;i++){
    const r=lerp(edge,1,i/layers),r2=lerp(edge,1,(i+1)/layers);
    const A=point(a,r),B=point(d,r),C=point(a,r2),E=point(d,r2);
    b.quad((j%4===0||style==='membrane'&&j%2)?shade(s.roofColor,.84):s.roofColor,A,B,C,E);
    if(j%4===0){
     b.beam(steel,lift(A,-.24),lift(C,-.24),.49);
     if(!software&&style==='truss'&&!g.userData.compact){
      b.beam(steel,lift(A,-1.8),lift(C,-1.8),.31);
      b.beam(floor,lift(A,i%2?-1.8:-.21),lift(C,i%2?-.21:-1.8),.24);
     }
    }
    if(i===layers-1||i===Math.ceil(layers/2)||i===0&&edge)b.panel(steel,lift(A,-.65),lift(B,-.65),.85);
    if(i===layers-2){
     b.panel(shadow,lift(A,-1.15),lift(B,-1.15),.96);
     b.panel(0xfff5c9,lift(mix(A,B,.06),-1.02),lift(mix(A,B,.94),-1.02),.57,true);
    }
   }
   const A=point(a,1),B=point(d,1);
   b.panel(steel,lift(A,-.4),lift(B,-.4),1.45);
   c.quad(0x243b51,[A[0],0,A[2]],[B[0],0,B[2]],A,B);
   if(j%2===0)c.box(steel,[A[0]*.993,A[1]/2,48+(A[2]-48)*.993],1.7,A[1],1.7,a);
   c.panel(0x375066,lift(A,-6),lift(B,-6),3.7);
  }
  b.done('Roof · '+profile.style);c.done('Dome · enclosure');
 }
 const picks=new Set(!style||style==='none'||(covered&&!['first','third','partial'].includes(style))?[]:['first','third'].includes(style)?[style]:['first','home','third']);
 if(!covered)for(const key of keys)if(u.sections?.[key]?.covered)picks.add(key);
 for(const key of picks){
  const q=zones[key];if(q.type==='none')continue;
  const {path,depth,n,top,start}=q,front=Math.max(1,depth-(depth-start)*(style==='partial'?.48:.91)),h=top+4.5;
  const parent=new T.Group();parent.userData.cover=true;g.add(parent);const b=new Paint(parent,'roof',key,software);
  for(let j=0;j<n;j++){
   if(style==='partial'&&j%5===0)continue;
   const a=j/n,z=(j+1)/n,A=path(a,front,h+1.72),B=path(z,front,h+1.72),C=path(a,depth+.77,h),E=path(z,depth+.77,h);
   const color=j%2?shade(s.roofColor,.92):s.roofColor;
   if(style==='membrane'){
    const crown=lift(mix(A,E,.5),2.5);
    for(const [v,w] of [[A,B],[B,E],[E,C],[C,A]])b.quad(color,v,w,crown,crown);
   }else b.quad(color,A,B,C,E);
   b.panel(steel,lift(A,-.69),lift(B,-.69),.8);
   b.panel(cap,lift(A,-.25),lift(B,-.25),.19);
   b.beam(steel,lift(A,-.4),lift(C,-.4),.47);
   const post=path(a,depth-.22,top+.5);b.beam(steel,post,C,.43);
   if(!software)b.beam(steel,lift(post,.72),mix(A,C,.38),.21);
   if(style==='truss')b.beam(cap,lift(A,-1),lift(C,-1.3),.34);
  }
  b.done('Canopy · '+style+' · '+key);
 }
}
function towers(g,L,software){
 const {s,board,u,p}=L;
 const positions=[];const b=new Paint(g,'lights',null,software),mast=u.template==='harbor'?0xeff5f6:0x7992a0;
 for(let i=0;i<s.lightCount;i++){
  const side=i<s.lightCount/2?-1:1,step=(i%(s.lightCount/2))/Math.max(1,s.lightCount/2-1);
  let a=s.lightLayout==='around'?-PI+(i+.5)*2*PI/s.lightCount:s.lightLayout==='corners'?side*(.64+step*.41):-.97+(i+.5)*1.94/s.lightCount;
  a+=(u.lightTurn||0)*D;
  const margin=atan2(board.width/2+7,hypot(board.pos[0],board.pos[2]));
  if(Math.abs(a-board.angle)<margin)a=board.angle+(a>=board.angle?1:-1)*margin;
  for(let j=0;j<40&&positions.some(t=>Math.abs(Math.sin((a-t)/2))*L.stand(a).radius<5.6);j++)a+=(a>=board.angle?1:-1)*.055;
  positions.push(a);
  const q=L.stand(a),r=Math.max(q.radius,L.stand(a-.06).radius,L.stand(a+.06).radius)+3.8,H=Math.min(Math.max(s.lightHeight,q.height+4),NightPlayers.roofSurface(p,sin(a)*r,cos(a)*r)-4);
  const o=radial(a,r,H),at=(x,y,z)=>move(o,x,y,z,a);
  for(const dir of [-1,1])b.beam(mast,at(dir*1.38,-H,0),at(dir*.78,-1,0),.63);
  if(!software&&!g.userData.compact)for(let j=3;j<H-2;j+=3.5)b.beam(steel,at(-1.05,-j,0),at(1.05,-j+3.5,0),.16);
  b.box(mast,at(0,-(H+1)/2,0),.61,H-1,.61,a);b.box(steel,o,9.3,3.85,.65,a);
  b.box(mast,at(0,-2,0),9.9,.18,1,a);
  for(let x=-3;x<=3;x+=software?2:1)for(let y=-1;y<=1;y++){
   const center=at(x*1.27,y*1.13,-.4),size=software?1.08:.53;
   b.panel(0xfff7dc,move(center,-size,-.42,0,a),move(center,size,-.42,0,a),.86,true);
  }
 }
 b.done('Floodlight banks');
}
function landscape(g,L,software){
 const {s,u}=L,cfg=u.landscape||{},has=k=>cfg.features?.includes(k),a=(cfg.angle||0)*D;
 if(!cfg.features?.length||L.p.roofHeight)return;
 const b=new Paint(g,'landscape',null,software),range=Math.max(cfg.distance||220,...Object.values(L.zones).map(q=>L.stand((q.a+q.b)/2).radius+20));
 const o=radial(a,range,cfg.elevation||0),at=(x,y,z=0)=>move(o,x,y,z,a),night=s.daylight==='night';
 if(has('sea')){
  for(let i=0;i<12;i++){
   const z=-48+i*23,h=.35+i*.018;
   b.quad(i%2?0x29799b:0x2b82a5,at(-420,h,z),at(420,h,z),at(-420,h,z+23),at(420,h,z+23));
  }
  if(!software)for(let i=0;i<92;i++){
   const x=crowdSeed(i)*570-285,z=crowdSeed(i+84)*179-42;
   b.quad(0x78bbc4,at(x,.85,z),at(x+i%13+2,.85,z),at(x,.85,z+.45),at(x+i%13+2,.85,z+.45));
  }
 }
 if(has('mountains')){
  for(let d=0;d<3;d++)for(let i=-15;i<15;i++){
   const h=k=>37+12*d+sin(k*.68+d)*18+9*cos(k*2.4-d)+13*crowdSeed(k+37*d);
   const x=i*29,z=d*56+71,c=[0x517566,0x698484,0x80969c][d];
   b.quad(c,at(x,-19,z),at(x+29,-19,z),at(x,h(i),z),at(x+29,h(i+1),z));
   if(!software)b.quad(shade(c,.79),at(x,-19,z-1),at(x+21,-19,z-10),at(x,h(i),z),at(x+29,h(i+1),z));
  }
 }
 for(const city of [true,false])if(has(city?'city':'town')){
  const count=software?21:44;
  for(let i=0;i<count;i++){
   const x=(i-count*.5)*580/count,z=(city?85:19)+crowdSeed(i)*40;
   const h=city?28+crowdSeed(i+6)*57:12+crowdSeed(i+45)*16,w=city?13+crowdSeed(i+57)*15:11;
   const c=[0x68828b,0x8ca0a4,0x637989,0x839297,0x4e6f7c][i%5];
   b.box(c,at(x,(h-15)*.5,z),w,h+15,12,a);
   if(!software&&city)b.box(steel,at(x,h+1.2,z),w*.61,2.4,7,a);
   if(!city){
    b.quad(i%2?0x664c43:0x40515f,at(x-w*.57,h,z-6.2),at(x+w*.57,h,z-6.2),at(x-w*.57,h+3,z),at(x+w*.57,h+3,z));
   }
   for(let y=9;y<h-2;y+=software?11:4.4){
    b.panel(night&&i%3?0xf6d390:0x355064,at(x-w*.42,y,z-6.1),at(x+w*.42,y,z-6.1),city?1.6:2.6,night&&i%3!==0);
   }
  }
 }
 if(has('bridge')){
  const ivory=0xdbe7ec;
  b.box(0x41627a,at(0,16),528,2.4,7,a);b.box(ivory,at(0,17.3),528,.52,7.5,a);
  for(let x=-240;x<=240;x+=40)b.box(0x657d84,at(x,7.6),3.6,15.2,4.8,a);
  for(const dir of [-1,1]){
   const x=dir*80;
   for(const side of [-1,1])b.beam(ivory,at(x,14,side*5),at(x,57,side*2.3),2.7);
   b.box(ivory,at(x,43),2.2,1.7,9,a);
   b.box(0xff8a68,at(x,57),1.65,1.3,6,a,true);
  }
  for(let j=-1;j<=1;j++){
   const cable=x=>at(x,22+35*((x-j*160)/80)**2,-2.7);
   const n=software?10:24;
   for(let i=0;i<n;i++){
    const x=j*160-80+i*160/n;b.beam(ivory,cable(x),cable(x+160/n),.65);
    if(i)b.panel(cap,at(x-.12,17,-2.7),at(x+.12,17,-2.7),cable(x)[1]-o[1]-17);
   }
  }
 }
 if(has('rail')){
  b.box(steel,at(0,17,-15),420,2.1,7,a);
  for(let x=-210;x<=210;x+=30)b.box(floor,at(x,8,-15),2.1,18,3.2,a);
  for(let i=-4;i<4;i++){
   const x=i*17+26;
   b.box(cap,at(x,20.2,-15),16.5,4.2,4.1,a);b.box(s.railColor,at(x,19.2,-17.13),16.5,.72,.18,a);
   if(!software)for(let j=0;j<6;j++)b.box(glass,at(x+j*2.5-6.25,21,-17.1),1.89,1.23,.12,a);
  }
 }
 b.done('Landscape · '+cfg.features.join('+'));
 if(software)g.children.forEach(m=>m.renderOrder=-2);
}
// Give the outside edge of an open stand a walkable rim. The path follows
// each edited zone rather than cutting through it during asymmetric edits.
function promenade(g,L,software){
 const {zones,p,s,u}=L;
 const b=new Paint(g,'landscape',null,software);
 const indoor=!!p.roofHeight;
 for(const q of Object.values(zones)){
  const {key,depth,path,n}=q;
  if(q.type==='none')continue;
  for(let j=0;j<n;j++){
   const a=j/n,c=(j+1)/n,A=path(a,depth,.015),B=path(c,depth,.015);
   const U=path(a,depth+5,.015),V=path(c,depth+5,.015);
   const C=path(a,depth+12,.014),E=path(c,depth+12,.014);
   b.quad(indoor?0x566570:0x8b9694,A,B,U,V);
   b.quad(indoor?0x22374a:0x3a634f,U,V,C,E);
   b.panel(0x93a097,U,V,.22);
   if(!indoor&&j%3===1&&span(U,V)>3){
    const phase=(j*7+key.charCodeAt(0))%11;
    const o=mix(mix(U,V,.45),mix(C,E,.45),.57),r=1.58+phase*.086;
    const P=lift(o,2+r*.62),crown=lift(o,3.6+r);
    b.box(0x4c4939,lift(o,1.1),.49,2.2,.49);
    for(let t=0;t<5;t++){
     const pt=theta=>move(P,r,0,0,theta*2*PI/5),l=pt(t),m=pt(t+1);
     b.quad(t%2?0x3c7557:0x51865a,l,m,crown,crown);
     b.quad(0x2d5e4d,l,m,lift(o,1.7),lift(o,1.7));
    }
   }
   if(j%5===3&&!indoor){
    const angle=atan2(U[2]-V[2],V[0]-U[0]);
    const width=Math.min(7,span(U,V)*.82),o=path((j+.5)/n,depth+7,0);
    b.box(steel,lift(o,1.53),width,3,3.6,angle);
    b.box(shade(q.color,1.38),lift(o,3.15),width+.47,.27,4.35,angle);
    b.box(s.railColor,lift(o,3.31),width+.31,.11,.52,angle);
   }
  }
 }
 b.done('Concourse · exterior promenade');
}
// Preview has no shadow map or moving sun. Bake its soft directional key per
// vertex to avoid recompiling full PBR programs every time the editor opens.
// Color multipliers remain live for afternoon, weather and light switches.
function previewFinish(group,software){
 group.traverse(o=>{
  const mat=o.material;
  if(!mat||(!mat.isMeshStandardMaterial&&!mat.isMeshLambertMaterial))return;
  const {color,map,side,vertexColors}=mat;
  if(software)return;
  const {normal,color:colors}=o.geometry.attributes;
  if(vertexColors&&normal&&colors){
   for(let i=0;i<colors.count;i++){
    const light=.62+.41*Math.abs(normal.getY(i))+.13*normal.getZ(i)-.05*normal.getX(i);
    colors.setXYZ(i,colors.getX(i)*light,colors.getY(i)*light,colors.getZ(i)*light);
   }
  }
  const replacement=new T.MeshBasicMaterial({color,map,side,vertexColors});
  replacement.userData={...mat.userData,studioBase:color.clone()};mat.dispose();o.material=replacement;
 });
}
export function clearStudio(group){
 group.userData.parkDisplay?.dispose?.();delete group.userData.parkDisplay;
 const textures=new Set();
 group.traverse(o=>{
  o.geometry?.dispose();
  if(o.userData.disposeTexture&&o.material?.map)textures.add(o.material.map);
  if(o.userData.disposeMaterial)o.material?.dispose();
  if(o.isInstancedMesh)o.dispose();
 });
 textures.forEach(t=>t.dispose());group.clear();delete group.userData.layout;
 group.userData.crowdRows=[];
}
// Partial rebuild: changing the turf, a bench or a seat color retains all
// unrelated GPU buffers and cached textures. Reused crowd coordinates are
// grouped along their exact original rows rather than evenly spaced in angle.
export function buildStudio(g,p,{preview=false,software=false,onArtReady,boardTexture,crowd}={},helpers){
 const {field,boundary,legacy}=helpers,L=layout(p,boundary),{s,u,board}=L;
 const compact=preview&&p.id==='studio-thumbnail';
 const previous=g.userData.layout?new Map(g.children.filter(o=>o.userData.studioPart).map(o=>[o.name,o])):new Map();
 const shape=[p.fenceAnchors,p.heightAnchors,p.left,p.leftCenter,p.center,p.rightCenter,p.right,s.foulWidth,s.fieldArt,s.fenceShape,s.wallHeight];
 const fields=[...shape,u.finish,s.surface,s.infield,s.infieldSize,s.mow,u.mowAngle,s.trackWidth,s.trackColor,s.clayColor,s.railColor,s.wallColor,s.turfColor];
 const seatingKey=[shape,s.venue,p.roofProfile,s.standLayout,s.standRows,s.standSlope,s.seatColor,s.railColor,s.crowd,s.turfColor,u.terraces];
 const tiers=[seatingKey,u.sections,u.backstop];
 const clear=()=>{g.userData.parkDisplay?.dispose?.();delete g.userData.parkDisplay;};
 if(previous.size){
  clear();
  for(const child of [...g.children])if(!child.userData.studioPart){clearStudio(child);g.remove(child);}
 }
 g.userData.layout=L;g.userData.crowdRows=[];
 function layer(name,key,create){
  const sig=JSON.stringify(key),old=previous.get(name);
  previous.delete(name);
  if(old?.userData.signature===sig)return old;
  if(old){clearStudio(old);g.remove(old);}
  const item=new T.Group();item.name=name;item.userData={signature:sig,studioPart:true,crowdRows:[],compact};
  g.add(item);create(item);
  if(preview)previewFinish(item,software);
  return item;
 }
 layer('Field',fields,item=>field(item,p,preview,onArtReady));
 const ink=globalThis.NightBrand?.seatInk?.(s);
 for(const key of keys){
  const item=layer('Stands/'+key,[seatingKey,u.sections?.[key],key==='home'?u.backstop:null,key.length===2?u.brand:null],item=>seating(item,L,key,software,ink));
  g.userData.crowdRows.push(...item.userData.crowdRows);
 }
 for(const side of [-1,1]){
  const item=layer('Terrace/'+side,[tiers,side],item=>terrace(item,L,side,software));
  g.userData.crowdRows.push(...item.userData.crowdRows);
 }
 if(preview)layer('Supporters',[tiers,crowd],item=>{item.userData.crowdRows=g.userData.crowdRows;previewCrowd(item,software,crowd);});
 layer('Camera bay',[s.foulWidth,s.fieldArt,s.dugoutColor,u.backstop],item=>press(item,L,software));
 const benches={};
 for(const [key,side] of [['first',1],['third',-1]]){
  const item=layer('Dugout/'+key,[s.foulWidth,s.dugoutOffset,s.dugoutSize,s.dugoutColor,s.bullpen,s.clayColor,s.railColor,u.benches?.[key]],item=>{
   item.userData.position=bench(item,L,side,software);
  });
  benches[key]=item.userData.position;
 }
 layer('Display case',[shape,board,s.boardStyle,u.brand?.frame,s.eyeWidth,s.eyeHeight,s.eyeColor],item=>structure(item,L,preview,software));
 layer('Roof',[tiers,u.canopy,s.roofShape,s.roofHeight,s.roofColor,s.roofOpen],item=>shelter(item,L,software));
 layer('Lighting',[tiers,s.lightCount,s.lightLayout,s.lightHeight,u.lightTurn,u.template,board],item=>towers(item,L,software));
 layer('Promenade',tiers,item=>promenade(item,L,software));
 layer('World',[tiers,u.landscape,s.daylight,s.railColor],item=>landscape(item,L,software));
 for(const stale of previous.values()){clearStudio(stale);g.remove(stale);}
 if(!u.ads)legacy(g,p,onArtReady);
 g.userData.parkDisplay=globalThis.NightBrand?.mount?.(T,g,p,{preview,board,boardTexture,benches,stand:L.stand,boundary:a=>boundary(p,a),onArtReady});
}
// Pick outlines follow the actual raked seat edge and the actual padded wall;
// for small planar signs, fit to the selected physical board rather than its text.
export function selectionPoints(group,park,kind,key,hit){
 const L=group.userData.layout,q=L?.zones[key],points=[];
 if(kind==='wall'||kind==='field'){
  const [a,b]=kind==='wall'&&q&&q.out?[q.a,q.b]:[-Q,Q];
  for(let j=0;j<=48;j++){const t=lerp(a,b,j/48);points.push(radial(t,wall(park,t),kind==='wall'?height(park,t)+.22:.12));}
  if(kind==='field')points.push([0,.12,0]);
  else for(let j=48;j>=0;j--){const t=lerp(a,b,j/48);points.push(radial(t,wall(park,t),.035));}
 }else if(kind==='seats'&&q){
  for(let j=0;j<=q.n;j++)points.push(q.path(j/q.n,q.start,q.clearance+.4));
  for(let j=q.n;j>=0;j--)points.push(q.path(j/q.n,q.depth,q.top+.85));
 }else{
  const selected=hit?.userData.kind===kind&&hit.parent?hit:null;
  if(kind==='ad'&&selected?.userData.slots&&selected.userData.selectedSlot){
   const slot=selected.userData.selectedSlot,geo=selected.geometry;
   for(let i=slot.first*3;i<slot.end*3;i+=6){
    const v=selected.localToWorld(new T.Vector3().fromBufferAttribute(geo.attributes.position,geo.index.getX(i)));
    points.push([v.x,v.y,-v.z]);
   }
   for(let i=slot.end*3-1;i>=slot.first*3;i-=6){
    const v=selected.localToWorld(new T.Vector3().fromBufferAttribute(geo.attributes.position,geo.index.getX(i)));
    points.push([v.x,v.y,-v.z]);
   }
  }else if(selected?.geometry?.type==='PlaneGeometry'){
   const {width:w,height:h}=selected.geometry.parameters;
   for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const v=selected.localToWorld(new T.Vector3(x*w/2,y*h/2,0));points.push([v.x,v.y,-v.z]);
   }
  }else{
   const bounds=new T.Box3();
   group.traverseVisible(o=>{if(o.isMesh&&o.userData.kind===kind&&(!o.userData.section||!key||o.userData.section===key))bounds.expandByObject(o);});
   if(bounds.isEmpty())return [];
   const {min:A,max:B}=bounds;
   points.push([A.x,B.y,-A.z],[B.x,B.y,-A.z],[B.x,B.y,-B.z],[A.x,B.y,-B.z]);
  }
 }
 if(points.length)points.push(points[0]);return points.map(p=>new T.Vector3(...p));
}
