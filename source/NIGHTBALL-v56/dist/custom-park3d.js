import * as T from './vendor/three.module.min.js';
import {addCrowdRow} from './crowd-layout.js?v=375';
import { CanvasSceneRenderer } from './canvas3d.js?v=401';
import {buildStudio,clearStudio,sectionAt,cutTurf,selectionPoints} from './stadium-render-ultra.js?v=401';
const PI=Math.PI,rad=(a,r,y=0)=>[Math.sin(a)*r,y,Math.cos(a)*r];
const wall=(p,a)=>NightPlayers.wallDistance(p,a);
const height=(p,a)=>NightPlayers.fenceHeight(p,a);
const samples=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
const quad=(v,a,b,c,d)=>v.push(...a,...b,...c,...c,...b,...d);
function material(color,extra={}){return new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.9,...extra});}
function mesh(g,geo,mat){const m=new T.Mesh(geo,mat);m.userData.disposeMaterial=true;m.receiveShadow=true;g.add(m);return m;}
function triangles(g,v,mat){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();return mesh(g,geo,mat);}
function box(g,dim,pos,color,angle=0){const m=mesh(g,new T.BoxGeometry(...dim),material(color));m.position.set(...pos);m.rotation.y=angle;return m;}
function polygon(g,points,y,mat){const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));const geo=new T.ShapeGeometry(shape);const m=mesh(g,geo,mat);m.rotation.x=-PI/2;m.position.y=y;return m;}
function surfaceTexture(s){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle='#e4e4e4';ctx.fillRect(0,0,128,128);
 if(s.surface!=='dirt'&&s.mow!=='plain'){
  ctx.fillStyle='rgba(255,255,255,.10)';
  if(s.mow==='checker'){ctx.fillRect(0,0,64,64);ctx.fillRect(64,64,64,64);}
  else{ctx.fillRect(0,0,64,128);}
 }
 if(s.surface!=='artificial'){for(let i=0;i<1500;i++){ctx.fillStyle=i%2?'rgba(0,0,0,.045)':'rgba(255,255,255,.04)';ctx.fillRect((i*73)%128,(i*41+Math.floor(i/9))%128,2,2);}}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1/17,1/17);if(s.mow==='diagonal')tex.rotation=PI/4;return tex;
}
function fairOutline(p){return samples(-PI/4,PI/4,96).map(a=>{const [x,,z]=rad(a,wall(p,a));return [x,z];});}
function foulOutline(p){
 if(NightStadium.mochi(p))return NightStadium.foulOutline(p);
 const s=p.customSpec,w=s.foulWidth,l=wall(p,-PI/4)/Math.SQRT2,r=wall(p,PI/4)/Math.SQRT2,d=w/Math.SQRT2;
 return [[r,r],[r+d,r-d],...samples(3*PI/4,5*PI/4,20).map(a=>[w*Math.sin(a),w*Math.cos(a)]),[-l-d,l-d],[-l,l]];
}
function boundary(p,a){
 if(NightStadium.mochi(p))return NightStadium.boundary(p,a);
 if(Math.abs(a)<=PI/4)return wall(p,a);
 if(Math.abs(a)<3*PI/4){const d=Math.abs(a)-PI/4;return Math.min(wall(p,Math.sign(a)*PI/4)/Math.max(.001,Math.cos(d)),p.foulWidth/Math.max(.001,Math.sin(d)));}
 return p.foulWidth;
}
// World-oriented atlas: left remains left when viewed from the backstop.
function mochiField(g,p,onArtReady){
 const layout=NightStadium.artLayout(p),s=p.customSpec,c=document.createElement('canvas');c.width=c.height=1024;
 const ctx=c.getContext('2d'),project=(x,z)=>({x:(x-layout.minX)/layout.width*c.width,y:(layout.maxZ-z)/layout.height*c.height});
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const mat=material(0xffffff,{map:tex});mat.userData.textureSeams=true;if(NightStadium.mie(p)||NightStadium.momonga(p)||NightStadium.yosi?.(p))mat.userData.uniformBase=s.turfColor;
 const field=polygon(g,NightStadium.outline(p),.008,mat);field.name='mochi turf atlas';field.userData.disposeTexture=true;
 const pos=field.geometry.attributes.position,uv=field.geometry.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)-layout.minX)/layout.width,(-pos.getY(i)-layout.minZ)/layout.height);
 uv.needsUpdate=true;
 let initial=true;
 function paint(){
  if(field.parent!==g)return;
  ctx.fillStyle=s.turfColor;ctx.fillRect(0,0,c.width,c.height);
  if(!NightStadium.faceArt(p)&&s.mow!=='plain'){ctx.fillStyle=new T.Color(s.turfColor).lerp(new T.Color(0xffffff),.075).getStyle();for(let x=0;x<1024;x+=128)ctx.fillRect(x,0,64,1024);}
  NightStadium.paintArt(ctx,p,project,paint);
  tex.needsUpdate=true;
  let root=g;while(root.parent)root=root.parent;root.userData.staticRevision=(root.userData.staticRevision||0)+1;
  if(!initial)onArtReady?.();
 }
 paint();initial=false;return field;
}
function addField(g,p,preview,onArtReady,software=false){
 const s=p.customSpec;
 if(s.ultra||NightStadium.mochi(p)){const slab=mesh(g,new T.PlaneGeometry(s.ultra?1200:620,s.ultra?1200:620),material(NightStadium.momonga(p)?0x647b62:0x34434a));slab.rotation.x=-PI/2;slab.position.set(0,-.05,55);}
 else box(g,[620,.16,620],[0,-.13,55],0x34434a);
 if(NightStadium.mochi(p))mochiField(g,p,onArtReady);
 else if(s.ultra){
  // A near-plane clip can produce a quad in Canvas3D; its fallback
  // uses material.color. WebGL must keep a white (neutral) texture tint.
  const tex=cutTurf(s),mat=material(software?(s.surface==='dirt'?s.clayColor:s.turfColor):0xffffff,{map:tex});
  const field=polygon(g,[...fairOutline(p),...foulOutline(p).slice(1,-1)],.008,mat);field.userData.disposeTexture=true;
  mat.userData.textureSeams=true;mat.userData.uniformBase=s.surface==='dirt'?s.clayColor:s.turfColor;
  const {position:pos,uv}=field.geometry.attributes;
  for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/384,.25-pos.getY(i)/384);
  uv.needsUpdate=true;field.name='Field · cut turf';
 }else{const tex=surfaceTexture(s),field=polygon(g,[...fairOutline(p),...foulOutline(p).slice(1,-1)],.008,material(s.surface==='dirt'?s.clayColor:s.turfColor,{map:tex}));field.userData.disposeTexture=true;}
 if(s.surface!=='dirt'){
  if(s.infield==='cutouts'){for(const [x,z,r] of [[0,0,4],[19.4,19.4,3],[0,38.8,3],[-19.4,19.4,3]]){const m=mesh(g,new T.CircleGeometry(r,24),material(s.clayColor));m.position.set(x,.027,z);m.rotation.x=-PI/2;}}
  else{
   const d=s.infieldSize;
   // Ordered left/right outline follows the infield arc.
   polygon(g,[[0,-2],...samples(PI/4,-PI/4,32).map(a=>[Math.sin(a)*d,Math.cos(a)*d])],.025,material(s.clayColor));
   if(s.ultra){
    for(const [x,z,r] of [[0,0,3.96],[19.4,19.4,2.6],[-19.4,19.4,2.6],[0,38.8,2.8]]){
     const m=mesh(g,new T.CircleGeometry(r,24),material(s.clayColor));
     m.position.set(x,.03,z);m.rotation.x=-PI/2;
    }
   }
   if(s.infield==='grass'){
    const turf=g.children.find(o=>o.name==='Field · cut turf');
    const patch=polygon(g,[[0,3.6],[15.5,19.4],[0,34.6],[-15.5,19.4]],.038,turf?material(software?s.turfColor:0xffffff,{map:turf.material.map}):material(s.turfColor));
    if(turf){
     const {position:pos,uv}=patch.geometry.attributes;
     for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/384,.25-pos.getY(i)/384);
     uv.needsUpdate=true;
    }
   }
  }
 }
 if(preview){
  const w=[],t=[],rail=[];const a=samples(-PI/4,PI/4,96);
  for(let i=0;i<a.length-1;i++){const x=a[i],z=a[i+1],r=wall(p,x),q=wall(p,z),h=height(p,x),j=height(p,z);quad(w,rad(x,r),rad(x,r,h),rad(z,q),rad(z,q,j));quad(t,rad(x,r,.02),rad(x,r-s.trackWidth,.02),rad(z,q,.02),rad(z,q-s.trackWidth,.02));quad(rail,rad(x,r-.14,h),rad(x,r+.14,h),rad(z,q-.14,j),rad(z,q+.14,j));}
  triangles(g,w,material(s.wallColor,s.ultra?.finish==='metal'?{roughness:.35,metalness:.45}:{roughness:s.ultra?.finish==='concrete'?1:.66})).userData.kind='wall';
  triangles(g,t,material(s.trackColor)).userData.kind='field';
  triangles(g,rail,material(s.railColor)).userData.kind='wall';
  for(const a of [-PI/4,PI/4]){const r=wall(p,a);if(NightStadium.faceArt(p))box(g,[.31,.012,r],rad(a,r/2,.046),0x404b61,a);box(g,[.16,.012,r],rad(a,r/2,.068),0xffffff,a);const pole=box(g,[.25,15,.25],rad(a,r,7.5),0xffd34f);pole.name='foul pole';pole.userData.kind='wall';}
  for(const [x,z] of [[0,0],[-19.4,19.4],[19.4,19.4],[0,38.8]]){
   if(s.ultra&&x===0&&z===0)polygon(g,[[-.55,.55],[.55,.55],[.55,0],[0,-.572],[-.55,0]],.09,material(0xffffff));
   else box(g,[.65,.12,.65],[x,.09,z],0xffffff,PI/4);
  }
  if(s.ultra||NightStadium.mochi(p)){const m=mesh(g,new T.CircleGeometry(2.8,32),material(s.clayColor));m.rotation.x=-PI/2;m.position.set(0,.04,18.4);}
  box(g,[.6,.12,.2],[0,.1,18.4],0xffffff);
  if(s.ultra)for(const dir of [-1,1]){
   for(const dx of [1.22,2.08])box(g,[.042,.012,1.72],[dir*dx,.082,-.35],0xffffff);
   for(const z of [-1.2,.5])box(g,[.86,.012,.042],[dir*1.65,.082,z],0xffffff);
  }
 }
 const f=foulOutline(p),v=[],track=[],rail=[],mochi=NightStadium.mochi(p);
 for(let i=0;i<f.length-1;i++){const [x,z]=f[i],[a,b]=f[i+1],h=mochi?s.wallHeight:2;quad(v,[x,0,z],[x,h,z],[a,0,b],[a,h,b]);if(mochi){const r=Math.hypot(x,z),q=Math.hypot(a,b);quad(track,[x,.017,z],[x*(1-s.trackWidth/r),.017,z*(1-s.trackWidth/r)],[a,.017,b],[a*(1-s.trackWidth/q),.017,b*(1-s.trackWidth/q)]);quad(rail,[x*.998,h,z*.998],[x*1.002,h,z*1.002],[a*.998,h,b*.998],[a*1.002,h,b*1.002]);}}
 triangles(g,v,material(s.wallColor)).userData.kind="backstop";
 g.children.forEach(o=>o.userData.kind??="field");
 if(mochi){triangles(g,track,material(s.trackColor));triangles(g,rail,material(s.railColor));}
}
function standSections(layout){
 return ({full:[[-PI,PI]],outfield:[[-.78,.78]],infield:[[-PI,-.92],[.92,PI]],left:[[-PI,0]],right:[[0,PI]],none:[]})[layout]||[];
}
// Dedicated mascot stadium grandstand: continuous structural terraces,
 // alternating seat rows, concrete aisles and an outer retaining facade.
function addMomongaStands(g,p,preview){
 const s=p.customSpec,slope=Math.tan(s.standSlope*PI/180),rows=s.standRows,step=.92;
 const terrace=[],risers=[],blue=[],white=[],aisles=[],outer=[],rail=[],walk=[],crowd=[];
 const point=(a,off,y)=>rad(a,boundary(p,a)+off,y);
 for(const [start,end] of standSections(s.standLayout)){
  const n=Math.max(12,Math.ceil((end-start)*160/(2*PI))),angles=samples(start,end,n);
  for(let j=0;j<rows;j++){
   const off=4+j*step,y=1.15+j*step*slope;
   if(!preview)for(let i=1;i<n;){
    const first=i,last=Math.min(n,i+9);
    addCrowdRow(g,angles[first]+(angles[first+1]-angles[first])*.07,angles[last]-(angles[last]-angles[last-1])*.07,t=>point(t,off+.40,y+.24),(q,t)=>t+PI);
    i=last+1;
   }
   for(let i=0;i<n;i++){
    const a=angles[i],b=angles[i+1],a2=a+(b-a)*.07,b2=b-(b-a)*.07,aisle=i%10===0;
    quad(terrace,point(a,off,y),point(a,off+step,y),point(b,off,y),point(b,off+step,y));
    quad(risers,point(a,off+step,y),point(a,off+step,y+step*slope),point(b,off+step,y),point(b,off+step,y+step*slope));
    if(aisle){quad(aisles,point(a,off,y+.035),point(a,off+step,y+.035),point(b,off,y+.035),point(b,off+step,y+.035));continue;}
    const seats=j%6===0?white:blue;
    quad(seats,point(a2,off+.18,y+.24),point(a2,off+.72,y+.24),point(b2,off+.18,y+.24),point(b2,off+.72,y+.24));
    quad(seats,point(a2,off+.72,y+.24),point(a2,off+.72,y+.57),point(b2,off+.72,y+.24),point(b2,off+.72,y+.57));
    if(preview&&j%2===0&&(i*19+j*37)%100<s.crowd)crowd.push(point((a+b)/2,off+.40,y+.56));
   }
  }
  const back=4+rows*step,top=1.15+rows*step*slope;
  for(let i=0;i<n;i++){
   const a=angles[i],b=angles[i+1];
   quad(walk,point(a,back,top),point(a,back+3,top),point(b,back,top),point(b,back+3,top));
   quad(outer,point(a,back+3,0),point(a,back+3,top+1.1),point(b,back+3,0),point(b,back+3,top+1.1));
   quad(rail,point(a,back+3,top+.9),point(a,back+3.14,top+.9),point(b,back+3,top+.9),point(b,back+3.14,top+.9));
   quad(outer,point(a,4,0),point(a,4,1.15),point(b,4,0),point(b,4,1.15));
  }
 }
 for(const [name,verts,color] of [['Momonga stand terraces',terrace,0x85949d],['Momonga stand risers',risers,0xb9c5cc],['Momonga blue seat rows',blue,s.seatColor],['Momonga white seat rows',white,0xe4edf0],['Momonga stairs',aisles,0xb9c2c9],['Momonga upper concourse',walk,0xb3c1c8],['Momonga stand facade',outer,0x647c8e],['Momonga rear rail',rail,0xe1f1f7]]){
  if(verts.length)triangles(g,verts,material(color)).name=name;
 }
 if(crowd.length){
  const m=new T.InstancedMesh(new T.BoxGeometry(.52,.78,.50),material(0xffffff),crowd.length);
  m.name='Nightball crowd custom Momonga';m.userData.disposeMaterial=true;
  const o=new T.Object3D(),colors=[0xe1e7e9,0x8ecbe2,0x546d93,0xe1adbf,0xa4b6c2];
  crowd.forEach((pos,i)=>{o.position.set(...pos);o.rotation.y=Math.atan2(-pos[0],-pos[2]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(colors[i%colors.length]));});g.add(m);
 }
}
function addStands(g,p,preview){
 if(NightStadium.momonga(p)){addMomongaStands(g,p,preview);return;}
 const s=p.customSpec,sections=standSections(s.standLayout),slope=Math.tan(s.standSlope*PI/180),crowd=[];
 for(const [a,b] of sections){
  const angles=samples(a,b,Math.max(12,Math.ceil((b-a)*(NightStadium.mochi(p)?128/(2*PI):12)))),verts=[],rows=[],whiteRows=[];
  for(let j=0;j<s.standRows;j++){
   const off=3+j*.82,y=.6+j*.82*slope;
   for(let i=0;i<angles.length-1;i++){const a=angles[i],b=angles[i+1],r=boundary(p,a)+off,q=boundary(p,b)+off;quad(verts,rad(a,r,y),rad(a,r+.82,y+.82*slope),rad(b,q,y),rad(b,q+.82,y+.82*slope));quad(NightStadium.mochi(p)&&j%5===0?whiteRows:rows,rad(a,r+.2,y+.2),rad(a,r+.45,y+.25),rad(b,q+.2,y+.2),rad(b,q+.45,y+.25));}
   if(!preview)addCrowdRow(g,a+.012,b-.012,t=>rad(t,boundary(p,t)+off+.3,y+.20),(q,t)=>t+PI);
   if(preview&&j%2===0)for(let i=1;i<angles.length-1;i+=3){if((i*19+j*37)%100<s.crowd){const a=angles[i];crowd.push(rad(a,boundary(p,a)+off+.3,y+.55));}}
  }
  triangles(g,verts,material(s.seatColor));triangles(g,rows,material(new T.Color(s.seatColor).multiplyScalar(1.35)));if(whiteRows.length)triangles(g,whiteRows,material(0xe0e9f5));
 }
 if(crowd.length){const m=new T.InstancedMesh(new T.BoxGeometry(.42,.72,.46),material(0xffffff),crowd.length);m.name='Nightball crowd custom';m.userData.disposeMaterial=true;const o=new T.Object3D(),colors=[0xd6d9df,0x89b6d9,0xb65265,0xd5b764,0x586c8c];crowd.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(colors[i%colors.length]));});g.add(m);}
}
export function boardPlacement(p){const s=p.customSpec,a=s.boardPosition==='left'?-.46:s.boardPosition==='right'?.46:0;return {pos:rad(a,wall(p,a)+8,s.boardElevation),angle:a,width:s.boardWidth,height:s.boardHeight};}
function roof(g,p){
 const s=p.customSpec;if(!['dome','retractable'].includes(s.venue))return;
 const closed=s.venue==='dome'||s.roofOpen==='closed',r=Math.max(p.left,p.right,p.center,...(p.fenceAnchors||[]))+s.standRows+18;
 const profile=p.roofProfile||{style:s.roofShape,radiusX:r,radiusZ:r,edge:s.roofHeight*.58,height:s.roofHeight};
 const roofPark={roofHeight:s.roofHeight,roofProfile:profile},v=[];
 const as=samples(0,2*PI,64),rs=samples(closed?0:.72,1,12),point=(a,u)=>{const x=Math.sin(a)*profile.radiusX*u,z=48+Math.cos(a)*profile.radiusZ*u;return [x,NightPlayers.roofSurface(roofPark,x,z),z];};
 for(let i=0;i<as.length-1;i++)for(let j=0;j<rs.length-1;j++)quad(v,point(as[i],rs[j]),point(as[i],rs[j+1]),point(as[i+1],rs[j]),point(as[i+1],rs[j+1]));
 triangles(g,v,material(s.roofColor,{transparent:true,opacity:.82,depthWrite:false}));
}
function legacy(g,p,onArtReady){
 const s=p.customSpec; if(s.adText){const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle=s.adColor;ctx.fillRect(0,0,512,96);ctx.fillStyle='#fff';ctx.font='bold 52px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.adText,NightStadium.mochi(p)?295:256,48,NightStadium.mochi(p)?410:488);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;if(NightStadium.mochi(p)){const paintLogo=()=>{const image=NightStadium.artImage(NightStadium.logoFor(p),paintLogo);if(image){ctx.drawImage(image,4,4,88,88);tex.needsUpdate=true;let root=g;while(root.parent)root=root.parent;root.userData.staticRevision=(root.userData.staticRevision||0)+1;onArtReady?.();}};paintLogo();}for(const a of [-.35,.35]){const r=wall(p,a)-.12,h=height(p,a),m=mesh(g,new T.PlaneGeometry(Math.min(16,r*.13),Math.min(2,h*.76)),material(0xffffff,{map:tex}));m.userData.disposeTexture=true;m.userData.kind='ad';m.position.set(...rad(a,r,h*.52));m.rotation.y=a;}}

}
export function buildCustomPark(g,p,options={}){
 const {preview=false,onArtReady}=options;
 if(p.customSpec?.ultra){
  buildStudio(g,p,options,{field:(...args)=>addField(...args,!!options.software),boundary,legacy});return;
 }
 const s=p.customSpec;g.userData.crowdRows=[];addField(g,p,preview,onArtReady);addStands(g,p,preview);
 const board=boardPlacement(p);
 if(preview){box(g,[board.width,board.height,1.2],board.pos,s.boardStyle==='classic'?0x463e31:0x142b41,board.angle);box(g,[board.width*.9,board.height*.65,.15],[board.pos[0],board.pos[1],board.pos[2]-.68],s.boardStyle==='classic'?0x877653:0x46a6be,board.angle);}
 box(g,[s.eyeWidth,s.eyeHeight,.85],[0,s.eyeHeight/2,p.center+1.1],s.eyeColor);
 for(const sign of [-1,1]){
  const offset=Math.min(s.dugoutOffset,s.foulWidth-.7),a=sign*PI/4,x=sign*(17+offset)/Math.SQRT2,z=(17-offset)/Math.SQRT2;
  box(g,[2.4,2,s.dugoutSize],[x,1,z],s.dugoutColor,a);box(g,[3.2,.25,s.dugoutSize+.8],[x,2.1,z],s.dugoutColor,a);
  if(s.bullpen!=='none'){const c=s.bullpen==='inside'?Math.min(s.foulWidth-1,12):s.foulWidth+5,px=sign*(37+c)/Math.SQRT2,pz=(37-c)/Math.SQRT2;box(g,[3.2,.16,10],[px,.12,pz],s.clayColor,a);box(g,[3.2,.2,1],[px,.22,pz],s.wallColor,a);}
 }
 legacy(g,p,onArtReady);
 for(let i=0;i<s.lightCount;i++){
  const a=s.lightLayout==='around'?-PI+(i+.5)*2*PI/s.lightCount:s.lightLayout==='corners'?(i<s.lightCount/2?-1:1)*(.7+(i%(s.lightCount/2))*.17):-.95+(i+.5)*1.9/s.lightCount,r=boundary(p,a)+Math.min(18,s.standRows*.82+4),h=s.lightHeight;
  box(g,[.55,h,.55],rad(a,r,h/2),0x87969e);box(g,[7,3,.6],rad(a,r,h),0x394758,a);for(let j=0;j<4;j++){const pos=rad(a,r-.42,h+(j%2-.5)*1.1);pos[0]+=(Math.floor(j/2)-.5)*2.8;box(g,[2.4,.85,.3],pos,0xfff7dd,a);}
 }
 roof(g,p);
}

// The camera can sit beyond a 5 m backstop. Clip the near side of the
// foul arc, including its camera bay, without moving the aim plane or actors.
export function plateClip(park,normal=.8){
 const width=park?.customSpec?.foulWidth;
 return width<12?Math.max(normal,9.45-width*.7):normal;
}
function heightPlayer(){
 const group=new T.Group(),blue=0x1459b4,white=0xf2f7ff,skin=0xffc59a;
 const oval=(x,y,z,w,h,d,color)=>{
  const m=mesh(group,new T.SphereGeometry(1,12,9),material(color));
  m.scale.set(w,h,d);m.position.set(x,y,z);
 };
 for(const sign of [-1,1]){
  oval(.116*sign,.34,0,.112,.29,.118,white);
  oval(.12*sign,.086,-.035,.125,.083,.175,0x132c52);
  oval(.24*sign,.87,0,.092,.195,.103,blue);
  oval(.25*sign,.673,0,.088,.096,.1,skin);
 }
 oval(0,.84,0,.237,.34,.173,white);
 oval(0,1.39,0,.36,.338,.33,skin);
 for(const sign of [-1,1])oval(.134*sign,1.36,-.30,.037,.061,.027,0x0c2346);
 oval(0,1.588,0,.38,.212,.368,blue);
 oval(0,1.505,-.26,.328,.024,.205,blue);
 return group;
}
export class CustomParkPreview{
 constructor(canvas,{interactive=true,software=false}={}){
  this.canvas=canvas;
  if(!software)try{this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});}catch{}
  this.renderer??=new CanvasSceneRenderer({canvas});
  this.renderer.setPixelRatio(Math.min(1.8,globalThis.devicePixelRatio||1));
  this.scene=new T.Scene();this.scene.background=new T.Color(0x122636);this.scene.scale.z=-1;
  this.camera=new T.PerspectiveCamera(43,1,.34,1600);
  this.parkDecor=this.group=new T.Group();this.cameraFocus=new T.Vector3();
  this.fill=new T.HemisphereLight(0xf1f7ff,0x747866,2.2);this.sun=new T.DirectionalLight(0xffffff,2.35);
  this.sun.position.set(-90,160,-70);this.scene.add(this.group,this.fill,this.sun);
  this.angle=0;this.elev=.92;this.zoom=1;this.view='overview';this.options={};
  this.controller=new AbortController();
  if(interactive)this.gestures();
  this.observer=new ResizeObserver(()=>{if(this.width!==canvas.clientWidth||this.height!==canvas.clientHeight)this.render();});this.observer.observe(canvas);
 }
 gestures(){
  const c=this.canvas,listen=(event,fn)=>c.addEventListener(event,fn,{signal:this.controller.signal,passive:false});
  this.pointers=new Map();
  listen('pointerdown',e=>{c.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,[e.clientX,e.clientY]);this.pinch=0;});
  listen('pointermove',e=>{
   const last=this.pointers.get(e.pointerId);if(!last)return;
   this.pointers.set(e.pointerId,[e.clientX,e.clientY]);
   if(this.pointers.size===2){
    const [a,b]=[...this.pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(this.pinch)this.zoom=Math.max(.42,Math.min(2.6,this.zoom*this.pinch/d));this.pinch=d;
   }else{this.angle+=(e.clientX-last[0])*.009;this.elev=Math.max(.16,Math.min(1.48,this.elev+(e.clientY-last[1])*.007));}this.render();
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])listen(ev,e=>{this.pointers.delete(e.pointerId);this.pinch=0;});
  listen('wheel',e=>{e.preventDefault();this.zoom=Math.max(.42,Math.min(2.6,this.zoom*Math.exp(e.deltaY*.001)));this.render();});
 }
 update(park,options={}){
  if(!park?.customSpec||this.disposed)return;
  const s=park.customSpec;
  if(NightStadium.mochi(park)&&!NightStadium.mochi(this.park)){this.angle=0;this.elev=1.35;}
  else if(!NightStadium.mochi(park)&&NightStadium.mochi(this.park)){this.angle=0;this.elev=.92;}
  this.options={...options};this.view=options.view||this.view;
  const signature=JSON.stringify([s,options.crowd]);
  this.park=park;this.parkKey=park.id;
  if(signature!==this.parkSig){
   const compatible=this.group.userData.layout&&s.ultra;
   this.parkSig=signature;this.fieldCameraIndex=null;this.centerPitchPose=null;
   if(!compatible)clearStudio(this.group);
   const ready=animated=>{if(!this.disposed&&this.parkSig===signature){if(!animated)this.invalidate();this.render();}};
   buildCustomPark(this.group,park,{preview:true,software:!!this.renderer.isSoftwareRenderer,crowd:options.crowd,onArtReady:ready});
   this.outline();
  }
  const night=(options.daylight||s.daylight)==='night',dome=!!park.roofHeight,wet=!dome&&options.weather==='rain',dim=wet||!dome&&options.weather==='cloudy';
  this.scene.background.setHex(night?0x0a1833:dim?0x8fa9bb:0x87bedf);
  this.scene.userData.nightLighting=night;this.scene.userData.indoors=dome;
  if(!night&&!dim)this.scene.userData.outdoorSky=['#3476bd','#72b1de','#d1e7f5'];else delete this.scene.userData.outdoorSky;
  this.scene.fog=new T.Fog(this.scene.background,wet?70:dim?160:250,wet?395:760);
  const lit=options.lights??(night||dome);
  this.fill.intensity=night?(lit?1.92:.91):dim?1.96:2.28;
  this.fill.color.set(night?0xc7dcff:0xf1f9ff);
  this.sun.intensity=night?(lit?2.4:.55):dim?1.19:2.18;
  this.group.traverse(o=>{
   if(o.material?.userData?.studioBase){
    const boost=night?(lit?.87:.5):dim?.86:1;
    o.material.color.copy(o.material.userData.studioBase).multiplyScalar(boost);
   }
   if(o.userData.lit&&o.userData.kind==='lights')o.material.color.set(lit?0xfff3c8:0xa4b7c6);
  });
  if(wet&&!this.rain){
   const vertices=[];
   for(let i=0;i<480;i++){
    const x=Math.sin(i*852.67)*84,z=Math.cos(i*61.73)*77+52,y=(i*7.431)%43+.8;
    vertices.push(x,y,z,x+.2,y-.67,z-.085);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   this.rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xd6edfb,transparent:true,opacity:.43,depthWrite:false}));
   this.scene.add(this.rain);
  }
  if(this.rain)this.rain.visible=wet;
  this.invalidate();this.render();
 }
 invalidate(){this.scene.userData.staticRevision=(this.scene.userData.staticRevision||0)+1;}
 setView(view){this.view=view;this.render();}
 project(x,y,z){
  const v=new T.Vector3(x,y,-z).project(this.camera);
  return {x:(v.x+1)*this.width*.5,y:(1-v.y)*this.height*.5,visible:Math.abs(v.z)<=1&&Math.abs(v.x)<=1&&Math.abs(v.y)<=1};
 }
 pick(clientX,clientY){
  this.hit=null;if(!this.park)return null;
  const r=this.canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2((clientX-r.left)*2/r.width-1,1-(clientY-r.top)*2/r.height),this.camera);
  const objects=[];this.group.traverseVisible(o=>{if(o.isMesh&&!o.userData.unpickable&&o.userData.kind)objects.push(o);});
  const hit=ray.intersectObjects(objects,false)[0];if(!hit)return null;
  this.hit=hit.object;const data=hit.object.userData;
  const point=hit.point.clone();point.z*=-1;
  const a=Math.atan2(point.x,point.z),section=data.section||sectionAt(a),index=data.index??Math.max(0,Math.min(8,Math.round(4+a*16/PI)));
  data.selectedSlot=data.slots?.find(o=>hit.faceIndex>=o.first&&hit.faceIndex<o.end);
  return {kind:data.kind,section,index,point,slot:data.selectedSlot?.id??data.slot};
 }
 setSelection(kind,section){
  if((!kind&&!this.selected)||kind&&this.selected?.kind===kind&&this.selected?.section===section&&kind!=='ad')return;
  this.selected=kind?{kind,section}:null;this.outline();this.invalidate();this.render();
 }
 outline(){
  if(this.line){this.line.removeFromParent();this.line.geometry.dispose();this.line.material.dispose();this.line=null;}
  if(!this.selected||!this.park)return;
  const {kind,section}=this.selected,points=selectionPoints(this.group,this.park,kind,section,this.hit);
  if(points.length<2)return;
  const mat=new T.LineBasicMaterial({color:0xffde50,depthTest:false,depthWrite:false,transparent:true});
  this.line=new T.Line(new T.BufferGeometry().setFromPoints(points),mat);this.line.renderOrder=500;
  this.scene.add(this.line);
 }
 render(){
  if(!this.park||this.disposed)return;
  const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight),c=this.camera,p=this.park;
  if(this.width!==w||this.height!==h){this.renderer.setSize(w,h,false);this.width=w;this.height=h;}
  c.aspect=w/h;c.near=this.view==='batter'?plateClip(p,.34):.34;c.clearViewOffset();
  const outside=this.view==='overview'||this.view==='free'||this.view==='plan',cutaway=this.options.hideRoof??outside;
  this.group.traverse(o=>{
   if(o.userData.cover&&o.visible===cutaway){o.visible=!cutaway;this.invalidate();}
  });
  if(!outside&&this.scene.fog){const wet=!p.roofHeight&&this.options.weather==='rain';this.scene.fog.near=wet?70:205;this.scene.fog.far=wet?395:720;}
  if(this.view==='elevation'&&!this.ruler){this.ruler=heightPlayer();this.scene.add(this.ruler);}
  if(this.ruler)this.ruler.visible=this.view==='elevation';
  if(this.view==='pitcher'&&CustomParkPreview.pitchCamera){
   CustomParkPreview.pitchCamera.call(this,{park:p});
  }else{
   if(this.view==='batter'){
    c.position.set(.18,3.6,8.8);c.lookAt(0,1.05,-18.4);c.fov=49;
   }else if(this.view==='pitcher'){
    const d=Math.max(68,Math.min(91,p.center*.71));c.position.set(-.115*d,17.5,-d);c.lookAt(0,1.25,-.6);c.fov=14;
   }else if(this.view==='backstop'){
    const r=p.foulWidth;
    c.position.set(-5.5,9,-61);c.lookAt(0,5,r+3);c.fov=Math.min(52,Math.max(18,25/c.aspect));
   }else if(this.view==='plan'){
    const radius=Math.max(...NightStadium.DISTANCES.map(k=>p.customSpec[k]));
    const half=Math.max(radius*.64,(Math.max(p.left,p.right,...[1,2,3,5,6,7].map(i=>p.customSpec[NightStadium.DISTANCES[i]]*Math.abs(Math.sin((i-4)*PI/16))*Math.SQRT2))*.78+12)/c.aspect);
    c.fov=42;c.position.set(0,Math.min(1450,25+half/Math.tan(PI*21/180)*this.zoom),-radius*.55+.01);c.lookAt(0,0,-radius*.55);
    this.scene.fog.near=c.position.y+30;this.scene.fog.far=c.position.y+400;
   }else if(this.view==='elevation'){
    const i=this.options.index??4,a=(i-4)*PI/16,r=wall(p,a),h=height(p,a),d=Math.max(14,h*1.6)*this.zoom;
    const off=i<4?2:-2;
    this.ruler.position.set(Math.sin(a)*(r-1.2)+Math.cos(a)*off,0,Math.cos(a)*(r-1.2)-Math.sin(a)*off);
    this.ruler.rotation.y=a;
    c.position.set(Math.sin(a)*(r-d),h*.5+1,-Math.cos(a)*(r-d));c.lookAt(Math.sin(a)*r,h*.5,-Math.cos(a)*r);c.fov=52;
   }else if(this.view==='defense'){
    const d=Math.min(p.center-9,108);c.position.set(0,Math.min(32,p.roofHeight*.55||32),-d);c.lookAt(0,1,-29);c.fov=56;
   }else if(this.view==='flight'){
    c.position.set(27,25,-32);c.lookAt(0,7,-p.center*.83);c.fov=52;
   }else if(this.view==='seats'){
    const dist=p.foulWidth+6;c.position.set(-(28+dist)/Math.SQRT2,9,-(28-dist)/Math.SQRT2);
    c.lookAt(6,4,-35);c.fov=67;
   }else{
    c.fov=43;
    const s=p.customSpec,layout=this.group.userData.layout;
    const maxSide=Math.max(p.left,p.right)+s.foulWidth,mochi=NightStadium.mochi(p);
    const rim=layout?Math.max(...Object.values(layout.zones).map(q=>q.depth)):s.standRows*.85;
    const art=mochi?NightStadium.artLayout(p):null;
    const width=mochi?art.width+2*rim:(maxSide+rim*2)*Math.SQRT2+7;
    const length=mochi?art.height+rim*2:Math.max(p.center,...(p.fenceAnchors||[]))+s.foulWidth+rim*2;
    const target=mochi?(art.maxZ+art.minZ)/2:(p.center-s.foulWidth)/2;
    const fit=Math.max(width/c.aspect,length*Math.sin(this.elev)+46)/(2*Math.tan(c.fov*PI/360))*this.zoom;
    c.position.set(Math.sin(this.angle)*fit*Math.cos(this.elev),fit*Math.sin(this.elev),-target+Math.cos(this.angle)*fit*Math.cos(this.elev));
    c.lookAt(0,3,-target+7);
    const wet=!p.roofHeight&&this.options.weather==='rain';this.scene.fog.near=fit+25;this.scene.fog.far=fit+(wet?220:630);
   }
  }
  c.updateProjectionMatrix();c.updateMatrixWorld(true);this.renderer.render(this.scene,c);
  if(p.id==='studio-thumbnail')this.freshThumbnail=true;
 }
 capture(){if(!this.freshThumbnail)this.render();this.freshThumbnail=false;return this.canvas.toDataURL('image/webp',.82);}
 dispose(){
  this.disposed=true;this.observer.disconnect();this.controller.abort();
  if(this.rain){this.rain.removeFromParent();this.rain.geometry.dispose();this.rain.material.dispose();}
  this.selected=null;this.outline();if(this.ruler)clearStudio(this.ruler);clearStudio(this.group);this.renderer.dispose?.();
  this.hit=this.park=this.fieldCameraIndex=this.centerPitchPose=null;
 }
}
