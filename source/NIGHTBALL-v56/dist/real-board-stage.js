import * as T from './vendor/three.module.min.js';
import {CanvasSceneRenderer} from './canvas3d.js?v=283';
// A standalone overlay: the Tokyo Dome GLB hides the normal wall/ground
// groups asynchronously, so these objects have their own scene group.
const ink=0xffffff,cache=new WeakMap();
const ceremonyMascot=club=>['mochi','mochi-lion','mie','momonga','yosi'].includes(club?.customModel);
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
  const edge=NightPlayers.wallDistance(park,p.lo)-.5,h=NightPlayers.fenceHeight(park,p.lo);box(group,Math.sin(p.lo)*edge,h/2,Math.cos(p.lo)*edge,.12,h,.18,0x26313b);
  const r=NightPlayers.wallDistance(park,a)-1.1,span=Math.max(2,(p.hi-p.lo)*r);
  text(group,p.kind==='groundout'?'OUT':name,Math.sin(a)*r,NightPlayers.fenceHeight(park,a)*.52,Math.cos(a)*r,span*.9,3.1,false,c===0xf3c528?0x29241a:ink,null,a);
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
 const target=B.machineTarget,machine=new T.Group();machine.position.set(target.x,0,target.y);group.add(machine);
 const front=-target.d/2,cabinet=box(machine,0,target.h/2,0,target.w,target.h,target.d,0x10161c);labels.set(target.id,{mesh:cabinet,color:0x10161c});
 box(machine,0,.12,front-.02,target.w,.24,.13,0x343e45);
 for(const x of [-1.64,1.64]){box(machine,x,1.55,front-.04,.14,2.9,.14,0x414c55);for(let k=0;k<6;k++)box(machine,x*.82,.45+k*.33,front-.025,.52,.055,.04,0x56616b);}
 box(machine,0,1.62,front-.045,1.81,2.79,.13,0x080c10);
 const feed=new T.Scene();feed.scale.z=-1;feed.background=new T.Color(0x42634e);
 feed.add(new T.HemisphereLight(0xe1f0ff,0x566d46,2.5));
 const light=new T.DirectionalLight(0xfff3dc,2.5);light.position.set(2,4,3);feed.add(light);
 const turf=mesh(feed,new T.PlaneGeometry(8,10),new T.MeshBasicMaterial({color:0x387845}),0,-.01,0);turf.rotation.x=-Math.PI/2;
 for(let i=-4;i<=4;i++)box(feed,i*.8,.025,-2.0,.015,.02,5,0x699961);
 const lens=new T.PerspectiveCamera(38,180/270,.1,30);lens.position.set(0,1.02,3.5);lens.lookAt(0,.96,0);
 let rt,software,texture;
 if(renderer.gl.isSoftwareRenderer){const c=document.createElement('canvas');c.width=180;c.height=270;software=new CanvasSceneRenderer({canvas:c});software.setSize(180,270);texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;}
 else{rt=new T.WebGLRenderTarget(180,270,{depthBuffer:true});texture=rt.texture;texture.colorSpace=T.SRGBColorSpace;}
 const monitor=mesh(machine,new T.PlaneGeometry(1.63,2.61),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false}),0,1.62,front-.117);monitor.rotation.y=Math.PI;monitor.scale.x=-1;monitor.userData.dynamic=true;
 const port=mesh(machine,new T.CircleGeometry(.15,24),new T.MeshBasicMaterial({color:0x05090b,side:T.DoubleSide}),0,2.1,front-.125);port.rotation.y=Math.PI;
 text(machine,'LIVE PITCH',0,2.92,front-.13,1.75,.23,false,0x9fd9e7);
 const lamp=box(machine,1.24,2.86,front-.05,.22,.10,.10,0x77dc8c);
 return {group,labels,lamp,active:null,feed,lens,rt,software,texture,screenAt:-Infinity,screenKey:null};
}
export function renderRealBoard(renderer,g){
 let s=cache.get(renderer);
 // Keep the cabinet/targets out of the line of sight during mascot ceremonies.
 const visible=!!g?.realBoard&&!(g.phase==='board-extension'&&ceremonyMascot(g.teams?.[['offer','final'].includes(g.boardExtension?.stage)?g.boardExtension?.winner:g.boardExtension?.loser]));
 if(!s&&!visible)return;
 if(!s){s=build(renderer,g.park);cache.set(renderer,s);renderer.scene.userData.staticRevision=(renderer.scene.userData.staticRevision||0)+1;}
 if(s.group.visible!==visible){s.group.visible=visible;renderer.scene.userData.staticRevision=(renderer.scene.userData.staticRevision||0)+1;}
 if(!visible)return;
 updatePitchFeed(renderer,g,s);
 const id=g.phase==='result'?g.field?.boardResult?.id:null;
 if(id!==s.active){
  if(s.active&&s.labels.has(s.active)){const a=s.labels.get(s.active);a.mesh.material.color.setHex(a.color);}
  if(id&&s.labels.has(id)){const a=s.labels.get(id);a.mesh.material.color.setHex(a.color).lerp(new T.Color(0xffffff),.50);}
  s.active=id;renderer.scene.userData.staticRevision=(renderer.scene.userData.staticRevision||0)+1;
 }
}


// Keep the existing close-up for ordinary pitchers. Character teams have
// wider silhouettes, ears and tails, so fit the actual visible mesh bounds
// (including the current windup/release pose) inside the portrait feed.
const feedBounds=new T.Box3(),meshBounds=new T.Box3(),feedCenter=new T.Vector3(),feedSize=new T.Vector3();
export function framePitchFeed(lens,p){
 const root=p.root;
 if(p.isMochi){
  root.updateWorldMatrix(true,true);feedBounds.makeEmpty();
  root.traverseVisible(obj=>{
   if(!obj.isMesh||!obj.geometry||obj.material?.visible===false)return;
   const geometry=obj.geometry;if(!geometry.boundingBox)geometry.computeBoundingBox();
   if(geometry.boundingBox&&!geometry.boundingBox.isEmpty())feedBounds.union(meshBounds.copy(geometry.boundingBox).applyMatrix4(obj.matrixWorld));
  });
  if(!feedBounds.isEmpty()){
   feedBounds.getCenter(feedCenter);feedBounds.getSize(feedSize);
   // The whole bounding box fits even at its nearest edge. Leave 12% of
   // each half-frame clear for animation, silhouette outlines and display.
   const frame=.88*Math.tan(T.MathUtils.degToRad(lens.fov/2))/lens.zoom;
   const distance=Math.max(feedSize.y/(2*frame),feedSize.x/(2*frame*lens.aspect),lens.near+.1);
   lens.position.set(feedCenter.x,feedCenter.y,feedBounds.max.z+distance);
   lens.lookAt(feedCenter.x,feedCenter.y,feedCenter.z);
   lens.updateMatrixWorld(true);return;
  }
 }
 lens.position.set(0,1.02,3.5);lens.lookAt(0,.96,0);lens.updateMatrixWorld(true);
}

// Render the actual animated pitcher into the cabinet's screen, using the
// same pose and release timing as the ball. The actor never appears on field.
function updatePitchFeed(renderer,g,s){
 const key=g.phase+'/'+g.side,now=g.time;
 if(s.screenKey===key&&now-s.screenAt<40)return;
 s.screenAt=now;s.screenKey=key;
 const p=renderer.pitcher,root=p.root,parent=root.parent,position=root.position.clone(),rotation=root.rotation.clone(),visible=root.visible;
 try{
  s.feed.add(root);root.position.set(0,0,0);root.rotation.set(0,Math.PI,0);root.visible=true;
  framePitchFeed(s.lens,p);
  if(s.software){s.software.render(s.feed,s.lens);s.texture.needsUpdate=true;}
  else{const gl=renderer.gl,prior=gl.getRenderTarget();try{gl.setRenderTarget(s.rt);gl.clear();gl.render(s.feed,s.lens);}finally{gl.setRenderTarget(prior);}}
 }finally{parent?.add(root);root.position.copy(position);root.rotation.copy(rotation);root.visible=visible;}
 s.lamp.material.color.setHex(g.phase==='windup'||g.phase==='pitch'?0xf5c34e:0x66d58b);
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function renderBoardCeremony(renderer,g,expression){
 const e=g.boardExtension;if(!e||g.phase!=='board-extension')return;
 for(const p of renderer.players){p.root.visible=p.shadow.visible=false;}
 renderer.ball.visible=renderer.ballHalo.visible=renderer.ballShadow.visible=renderer.trail.visible=renderer.landing.visible=renderer.landingInner.visible=false;
 const t=g.phaseTime,ask=e.stage==='request',accept=e.stage==='accepted',refuse=e.stage==='declined'&&e.reason!=='no-request';
 const final=['offer','final'].includes(e.stage),side=final?e.winner:e.loser,club=g.teams[side],roster=g.lineups[side].slice(0,5);
 // The original 1.35m spacing is narrower than the custom mascot bodies.
 // Preserve the five-player line, but give the large bodies a fixed wider
 // lane (especially Momonga's oversized tail) throughout the bow animation.
 const mascot=ceremonyMascot(club)||club.id==='dream-custom';
 // Stage wide mascot lineups on the field, rather than pushing the camera
 // behind the home-plate stands (or even outside the dome) on tall displays.
 const stageZ=mascot?52:2.2;
 const spacing=mascot?(club.customModel==='momonga'||club.id==='dream-custom'?5.3:4.4):1.35;
 for(let i=0;i<roster.length;i++){
  const p=renderer.fielders[i],profile=roster[i],offset=i*70;
  renderer.stylePlayer(p,side,profile.no,globalThis.NightDream?.appearance(club,profile)||club,g.uniformKits?.[side]);
  renderer.animatePlayer(p,(i-(roster.length-1)/2)*spacing,stageZ,Math.PI,g.time,false);
  const kneel=ask?smooth((t-offset)/520):accept?1-smooth((t-offset)/620):refuse?1:0;
  const bow=ask?smooth((t-offset-480)/650):accept?1-smooth((t-offset)/360):refuse?.6:0;
  p.body.rotation.set(bow*.93,0,0);
  const a=p.body.rotation.x,si=Math.sin(a),co=Math.cos(a);
  const hipY=.46-.22*kneel,hipZ=0;
  p.body.position.set(0,hipY-co*.46,hipZ-si*.46);
  const local=(x,y,z)=>[x,(y-p.body.position.y)*co+(z-p.body.position.z)*si,-(y-p.body.position.y)*si+(z-p.body.position.z)*co];
  for(let j=0;j<2;j++){
   const sign=j?1:-1;
   if(kneel>0){
    const knee=local(sign*.15,.28-.18*kneel,.08+.14*kneel),foot=local(sign*.17,.12,.10-.40*kneel),hip=[sign*.15,.46,0];
    p.feet[j].position.set(...foot);p.feet[j].rotation.x=-a-.55*kneel;
    if(!p.isMochi){renderer.moveLimb(p.legs[j],hip,knee,.104);renderer.moveLimb(p.shins[j],knee,foot,.079);}
    const hand=local(sign*(p.isMochi?.42:.26),.64-.51*bow-.15*kneel*(1-bow),.12+.46*bow);p.hands[j].position.set(...hand);renderer.poseArm(p,j,[sign*.245,.94,0],hand);
   }else if(accept||final&&!e.draw){
    const beat=smooth((t-offset-620)/500),hand=[sign*(p.isMochi?.47:.36),.75+.60*beat,.22];
    p.hands[j].position.set(...hand);renderer.poseArm(p,j,[sign*.245,.94,0],hand);
   }
  }
  if(accept||final&&!e.draw){expression(renderer,p,'happy');p.root.position.y+=Math.max(0,Math.sin((t-offset-650)*.011))*.14*(1-kneel);
   if(final&&g.regularPlay&&!mascot&&t>700){const beat=Math.sin(Math.PI*smooth((t-700-i*90)/650));const j=i%2,sign=j?1:-1,hand=[sign*(.37+.20*beat),1.15+.25*beat,.20];p.hands[j].position.set(...hand);renderer.poseArm(p,j,[sign*.245,.94,0],hand);}
  }
  else expression(renderer,p,e.draw?'neutral':'sad');
 }
 // Use the same performance formula as the existing hero interview.
 // This is a visual shot within the existing 4.5-second ceremony; no
 // extra result screen, decision timeout or match-state mutation.
 if(final&&!e.draw&&g.regularPlay&&!mascot&&t>=2850&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  const candidates=[...club.batters.map(p=>({p,score:(g.box[p.id]?.rbi||0)*2+(g.box[p.id]?.h||0)+(g.box[p.id]?.hr||0)*2+(g.box[p.id]?.r||0)*.5})),...club.pitchers.map(p=>({p,score:(g.pitchingStats[p.id]?.outs||0)*.35+(g.pitchingStats[p.id]?.k||0)*.8-(g.pitchingStats[p.id]?.runs||0)*1.7}))].sort((a,b)=>b.score-a.score);
  const hero=candidates[0];if(hero?.score>0){
   for(const a of renderer.players)a.root.visible=a.shadow.visible=false;
   const a=renderer.runners[0];renderer.styleGamePlayer(a,g,side,hero.p);renderer.animatePlayer(a,0,8,Math.PI,g.time,false);
   const gesture=Math.sin(Math.PI*smooth((t-2850)/1000)),hand=[.24,.96+.15*gesture,.36];a.hands[1].position.set(...hand);renderer.poseArm(a,1,[.245,.94,0],hand);expression(renderer,a,'happy');
   if(!renderer.interviewMic){const m=new T.Group(),handle=new T.Mesh(new T.CylinderGeometry(.04,.04,.28,8),new T.MeshStandardMaterial({color:0x263039,roughness:.65})),head=new T.Mesh(new T.SphereGeometry(.075,10,8),new T.MeshStandardMaterial({color:0x4d5b63,roughness:.75}));head.position.y=.18;m.add(handle,head);m.userData.dynamic=true;renderer.scene.add(m);renderer.interviewMic=m;}
   const mic=renderer.interviewMic;mic.position.copy(renderer.scene.worldToLocal(a.hands[1].getWorldPosition(new T.Vector3())));mic.rotation.z=.18;mic.visible=true;
   const cam=renderer.camera;cam.position.set(2.5,2.6,-2.6);cam.lookAt(0,1.7,-8);cam.fov=cam.aspect<.85?49:39;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);renderer.canvas.dataset.cameraView='hero-interview';return;
  }
 }
 const cam=renderer.camera;cam.fov=42;
 if(mascot){
  // Centered, slightly elevated camera avoids perspective stacking from
  // the old oblique angle. Fit the widened line with margin at any aspect.
  const width=spacing*Math.max(1,roster.length);
  const aspect=Math.min(1.4,cam.aspect);
  const d=Math.min(42,Math.max(6.5,width/(2*Math.tan(42*Math.PI/360)*aspect)+2.5));
  // Widen the lens on narrow screens rather than letting the camera leave
  // the playable field. Account for the tail at the near edge of the row.
  cam.fov=Math.max(42,2*Math.atan(width/(2*(d-2.5)*aspect))*180/Math.PI);
  cam.position.set(0,1.15+d*.15,d-stageZ);cam.lookAt(0,1.15,-stageZ);
 }else{
  const d=Math.max(6.5,6.9/(2*Math.tan(42*Math.PI/360)*Math.min(1.4,cam.aspect)));
  cam.position.set(d*.23,2.5+d*.07,d-2.2);cam.lookAt(0,.32,-2.2);
 }
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);renderer.canvas.dataset.cameraView='board-extension';
}
