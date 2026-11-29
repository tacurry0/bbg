import * as T from './vendor/three.module.min.js';
// A standalone overlay: the Tokyo Dome GLB hides the normal wall/ground
// groups asynchronously, so these objects have their own scene group.
const ink=0xffffff,cache=new WeakMap();
function label(text,color=0xffffff,bg=null){
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');
 if(bg!=null){ctx.fillStyle='#'+bg.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,128);}
 ctx.font='900 94px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillText(text,256,66,492);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:t,transparent:bg==null,side:T.DoubleSide,depthWrite:bg!=null});
}
function mesh(group,geometry,material,x=0,y=0,z=0){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);group.add(m);return m;}
function box(group,x,y,z,w,h,d,c){return mesh(group,new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.65}),x,y,z);}
function text(group,s,x,y,z,w,h,flat=false,color=ink,bg=null,a=0){const m=mesh(group,new T.PlaneGeometry(w,h),label(s,color,bg),x,y,z);if(flat)m.rotation.x=Math.PI/2;else{m.rotation.y=Math.PI+a;m.scale.x=-1;}return m;}
function build(renderer,park){
 const group=new T.Group();group.name='Real Board field';renderer.scene.add(group);
 const labels=new Map(),B=globalThis.NightRealBoard;
 const mat=(color)=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
 for(const p of B.panels){
  const [name,c]=B.kinds[p.kind],a=(p.lo+p.hi)/2,parts=Math.max(2,Math.ceil((p.hi-p.lo)/.018)),verts=[];
  for(let i=0;i<parts;i++){
   const v=p.lo+(p.hi-p.lo)*i/parts,w=p.lo+(p.hi-p.lo)*(i+1)/parts;
   const r=NightPlayers.wallDistance(park,v)-.42,q=NightPlayers.wallDistance(park,w)-.42;
   const h=NightPlayers.fenceHeight(park,v),j=NightPlayers.fenceHeight(park,w);
   const A=[Math.sin(v)*r,.04,Math.cos(v)*r],B=[A[0],h-.04,A[2]],C=[Math.sin(w)*q,.04,Math.cos(w)*q],D=[C[0],j-.04,C[2]];
   verts.push(...A,...B,...C,...B,...D,...C);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
  const face=mesh(group,g,mat(c));labels.set(p.id,{mesh:face,color:c});
  const r=NightPlayers.wallDistance(park,a)-1.1,span=Math.max(2,(p.hi-p.lo)*r);
  text(group,p.kind==='groundout'?'OUT':name,Math.sin(a)*r,NightPlayers.fenceHeight(park,a)*.52,Math.cos(a)*r,span*.84,2.2,false,c===0xf3c528?0x29241a:ink,null,a);
 }
 for(const z of B.zones){
  const [name,c]=B.kinds[z.kind],m=mat(c);m.transparent=true;m.opacity=.7;
  const floor=mesh(group,new T.PlaneGeometry(z.w,z.d),m,z.x,.11,z.y);floor.rotation.x=-Math.PI/2;labels.set(z.id,{mesh:floor,color:c});
  const inner=mesh(group,new T.PlaneGeometry(z.w-1.1,z.d-1.1),mat(0x397b47),z.x,.125,z.y);inner.rotation.x=-Math.PI/2;
  text(group,name,z.x,.14,z.y,z.w*.64,z.d*.55,true,ink);
 }
 for(const [x,y] of [[-48,61],[0,85],[48,61]])text(group,'OUT',x,.12,y,12,4,true);
 for(const t of B.targets){
  const [name,c]=B.kinds[t.kind];
  if(t.kind==='single'){
   const face=box(group,t.x,t.h/2,t.y,t.w,t.h,t.d,c);labels.set(t.id,{mesh:face,color:c});
   text(group,'1BH',t.x,t.h*.52,t.y-t.d/2-.02,t.w*.75,1.2,false,0x2a261b);
   text(group,'1BH',t.x,t.h+.025,t.y,t.w*.7,t.d*.86,true,0x2a261b);
  }else{
   const net=mesh(group,new T.PlaneGeometry(t.w,t.h),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.19,side:T.DoubleSide}),t.x,t.h/2,t.y);labels.set(t.id,{mesh:net,color:c});
   for(let i=0;i<=12;i++)box(group,t.x-t.w/2+t.w*i/12,t.h/2,t.y,.065,t.h,.065,c);
   for(let i=0;i<=6;i++)box(group,t.x,t.h*i/6,t.y,t.w,.065,.065,c);
   for(const sign of [-1,1]){box(group,t.x+sign*t.w/2,t.h/2,t.y,.15,t.h,.15,c);box(group,t.x+sign*t.w/2,.09,t.y,.17,.18,t.d+1,c);}
  }
 }
 const machine=new T.Group();machine.position.set(0,0,18.4);group.add(machine);
 box(machine,0,.18,0,2.3,.36,2.1,0x28323b);
 for(const x of [-.85,.85])box(machine,x,.88,0,.22,1.55,.24,0x6b7982);
 box(machine,0,1.5,0,1.9,.65,1.7,0x263747);
 box(machine,0,2.05,0,1.45,.8,.85,0x334c59);
 const axle=new T.CylinderGeometry(.40,.40,.28,24);
 for(const x of [-.52,.52]){const wheel=mesh(machine,axle,new T.MeshStandardMaterial({color:0x161d26}),x,2.10,-.40);wheel.rotation.x=Math.PI/2;}
 text(machine,'PITCH',0,1.48,-.87,1.6,.38,false,0x9de8ff);
 const lamp=box(machine,0,2.52,0,.24,.16,.24,0xe9c930);
 return {group,labels,lamp,active:null};
}
export function renderRealBoard(renderer,g){
 let s=cache.get(renderer);
 const visible=!!g?.realBoard;
 if(!s&&!visible)return;
 if(!s){s=build(renderer,g.park);cache.set(renderer,s);renderer.scene.userData.staticRevision=(renderer.scene.userData.staticRevision||0)+1;}
 if(s.group.visible!==visible){s.group.visible=visible;renderer.scene.userData.staticRevision=(renderer.scene.userData.staticRevision||0)+1;}
 if(!visible)return;
 const id=g.phase==='result'?g.field?.boardResult?.id:null;
 if(id!==s.active){
  if(s.active&&s.labels.has(s.active)){const a=s.labels.get(s.active);a.mesh.material.color.setHex(a.color);}
  if(id&&s.labels.has(id)){const a=s.labels.get(id);a.mesh.material.color.setHex(a.color).lerp(new T.Color(0xffffff),.50);}
  s.active=id;renderer.scene.userData.staticRevision=(renderer.scene.userData.staticRevision||0)+1;
 }
}
