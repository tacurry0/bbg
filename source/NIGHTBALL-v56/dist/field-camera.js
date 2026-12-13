import {closePlayEnabled} from './close-play-state.js?v=393';
import * as T from './vendor/three.module.min.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const material=new T.MeshBasicMaterial({side:T.DoubleSide});
const ignore=/crowd|spectator|audience|seat rows|seat backs|grass|turf|field line|mountain|tree|netting|protective net|light beam|sky dome/i;
const up=new T.Vector3(0,1,0);
const trees=new WeakMap();
// Local-space triangle BVH. A single roof or deck mesh may have tens of
// thousands of triangles. Three's default raycast scans them all for every
// ray; the immutable tree narrows that to the triangles near a sight line.
// Geometry is shared with the renderer; only triangle indices/bounds are kept.
class TriangleTree{
 constructor(geometry){
  this.position=geometry.attributes.position;this.index=geometry.index;
  const n=Math.floor((this.index?.count??this.position.count)/3);
  this.order=new Uint32Array(n);const bounds=new Float32Array(n*6);
  for(let i=0;i<n;i++){
   this.order[i]=i;const off=i*6;
   for(let axis=0;axis<3;axis++){bounds[off+axis]=Infinity;bounds[off+axis+3]=-Infinity;}
   for(let j=0;j<3;j++){const k=this.index?this.index.getX(i*3+j):i*3+j;
    const x=this.position.getX(k),y=this.position.getY(k),z=this.position.getZ(k);
    bounds[off]=Math.min(bounds[off],x);bounds[off+1]=Math.min(bounds[off+1],y);bounds[off+2]=Math.min(bounds[off+2],z);
    bounds[off+3]=Math.max(bounds[off+3],x);bounds[off+4]=Math.max(bounds[off+4],y);bounds[off+5]=Math.max(bounds[off+5],z);
   }
  }
  const centroid=(i,a)=>bounds[i*6+a]+bounds[i*6+a+3];
  const build=(start,end)=>{
   const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let k=start;k<end;k++){const i=this.order[k];for(let a=0;a<3;a++){const c=centroid(i,a);min[a]=Math.min(min[a],bounds[i*6+a]);max[a]=Math.max(max[a],bounds[i*6+a+3]);lo[a]=Math.min(lo[a],c);hi[a]=Math.max(hi[a],c);}}
   const node={box:new T.Box3(new T.Vector3(...min),new T.Vector3(...max)),start,end};
   if(end-start<=12)return node;
   const span=hi.map((v,a)=>v-lo[a]),axis=span.indexOf(Math.max(...span));
   if(span[axis]<1e-7)return node;
   const split=(lo[axis]+hi[axis])*.5;let i=start,j=end-1;
   while(i<=j){if(centroid(this.order[i],axis)<split)i++;else{const v=this.order[i];this.order[i]=this.order[j];this.order[j--]=v;}}
   // If the midpoint is highly unbalanced, use a balanced median split.
   if(i-start<(end-start)*.10||end-i<(end-start)*.10){this.order.subarray(start,end).sort((a,b)=>centroid(a,axis)-centroid(b,axis));i=start+((end-start)>>1);}
   node.left=build(start,i);node.right=build(i,end);return node;
  };
  this.root=n?build(0,n):null;
 }
 hit(ray,segment,near,far,scratch){
  if(!this.root)return false;
  const {a,b,c,hit}=scratch,lo=near*near,hi=far*far;
  const read=(v,i)=>v.fromBufferAttribute(this.position,this.index?this.index.getX(i):i);
  const visit=node=>{
   if(!node.box.intersectsBox(segment)||!ray.intersectsBox(node.box))return false;
   if(node.left)return visit(node.left)||visit(node.right);
   for(let k=node.start;k<node.end;k++){
    const i=this.order[k]*3;read(a,i);read(b,i+1);read(c,i+2);
    if(ray.intersectTriangle(a,b,c,false,hit)){const d=hit.distanceToSquared(ray.origin);if(d>=lo&&d<=hi)return true;}
   }
   return false;
  };
  return visit(this.root);
 }
}
function triangleTree(geometry){
 let tree=trees.get(geometry);if(!tree){tree=new TriangleTree(geometry);trees.set(geometry,tree);}return tree;
}
// Cache real static stadium triangle geometry and transformed bounding boxes.
// Only intersect boxes touching the sight ray; no per-frame scene traversal.
export class StadiumObstacles{
 constructor(roots){
  this.entries=[];this.ray=new T.Raycaster();this.segment=new T.Box3();this.hits=[];this.dir=new T.Vector3();this.localRay=new T.Ray();this.localSegment=new T.Box3();this.localEnd=new T.Vector3();this.scratch={a:new T.Vector3(),b:new T.Vector3(),c:new T.Vector3(),hit:new T.Vector3()};
  for(const root of roots.filter(Boolean)){
   if(!root.visible)continue;root.updateWorldMatrix(true,true);
   root.traverseVisible(o=>{
    if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes?.position||o.userData.dynamic||ignore.test(o.name||''))return;
    if((Array.isArray(o.material)?o.material:[o.material]).every(m=>!m||m.transparent&&m.opacity<.65))return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if(box.max.y<.8||box.isEmpty())return;
    const count=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    if(count>180){this.entries.push({box,tree:triangleTree(o.geometry),inverse:o.matrixWorld.clone().invert()});}
    else{const proxy=new T.Mesh(o.geometry,material);proxy.matrixAutoUpdate=false;proxy.matrixWorld.copy(o.matrixWorld);this.entries.push({box,proxy});}
   });
  }
 }
 blocked(a,b,tail=.18){
  const d=this.dir.copy(b).sub(a),length=d.length();if(length<=.25)return false;
  d.multiplyScalar(1/length);this.ray.set(a,d);this.ray.near=.025;this.ray.far=Math.max(.026,length-tail);
  this.segment.min.copy(a).min(b).addScalar(-.02);this.segment.max.copy(a).max(b).addScalar(.02);
  for(const {box,proxy,tree,inverse} of this.entries){
   if(!box.intersectsBox(this.segment)||!this.ray.ray.intersectsBox(box))continue;
   if(tree){
    const ray=this.localRay;ray.origin.copy(a).applyMatrix4(inverse);this.localEnd.copy(b).applyMatrix4(inverse);
    const localLength=ray.direction.copy(this.localEnd).sub(ray.origin).length();if(localLength<1e-9)continue;
    ray.direction.divideScalar(localLength);this.localSegment.min.copy(ray.origin).min(this.localEnd).addScalar(-1e-5);this.localSegment.max.copy(ray.origin).max(this.localEnd).addScalar(1e-5);
    const ratio=localLength/length;if(tree.hit(ray,this.localSegment,this.ray.near*ratio,this.ray.far*ratio,this.scratch))return true;
   }else{this.hits.length=0;proxy.raycast(this.ray,this.hits);if(this.hits.length)return true;}
  }
  return false;
 }
 clearCamera(p,target){
  if(this.blocked(p,target))return false;
  const forward=target.clone().sub(p).normalize(),right=new T.Vector3().crossVectors(forward,up).normalize();
  for(const v of [forward.clone().multiplyScalar(-1.25),right.clone().multiplyScalar(1.15),right.multiplyScalar(-1.15),new T.Vector3(0,1.05,0),new T.Vector3(0,-1.05,0)]){
   if(this.blocked(p,p.clone().add(v),0))return false;
  }
  return true;
 }
}
export function fieldward(p,park,roof){
 const z=clamp(-p.z,-Math.min(11,Math.max(5,(park.foulWidth||18)*.65)),Math.max(36,(park.center||122)-4));
 const width=Math.max(6,z+Math.min(13,Math.max(8,(park.foulWidth||18)*.65)));
 p.x=clamp(p.x,-width,width);p.z=-z;
 if(z>4){
  const angle=clamp(Math.atan2(p.x,z),-Math.PI/4,Math.PI/4);
  const r=globalThis.NightPlayers?.wallDistance?.(park,angle)??(park.center||122);
  const d=Math.hypot(p.x,z),limit=Math.max(25,r-4.5);
  if(d>limit){p.x*=limit/d;p.z*=limit/d;}
 }
 const ceiling=roof(p);p.y=clamp(p.y,4.5,Math.max(4.5,Number.isNaN(ceiling)?45:ceiling));
 return p;
}
function fit(camera,points,floor){
 let k=0;for(const p of points){const v=p.clone().applyMatrix4(camera.matrixWorldInverse),d=-v.z;if(d<=camera.near)return 160;k=Math.max(k,Math.abs(v.x)/(d*camera.aspect*.83),Math.abs(v.y)/(d*.81));}
 return Math.max(floor,2*Math.atan(k)*180/Math.PI);
}
function index(renderer){
 const model=renderer.scene.getObjectByName('Tokyo Dome'),real=!!model?.visible;
 const key=[renderer.parkKey,renderer.parkSig,real].join('/');
 if(renderer.fieldCameraIndex?.key!==key)renderer.fieldCameraIndex={key,obstacles:new StadiumObstacles(real?[model]:[renderer.parkDecor,renderer.wallGroup,renderer.board])};
 return renderer.fieldCameraIndex.obstacles;
}
export function prepareFieldCamera(renderer){return index(renderer);}
// Optional archive angles use only recorded coordinates. A missing segment or
// obstructed/poorly framed proposal falls back to the ordinary replay camera.
function replayContactPlan(g,contact,ball){
 const point=contact?.point;if(!point||![point.x,point.y,point.z].every(Number.isFinite))return null;
 const side=(g.battingHand||g.batter?.hand)==='L'?-1:1,batterX=-side*1.65;
 // Frame the recorded batter's box, not both possible boxes at once. Look
 // across the recorded bat axis so its barrel cannot collapse into a dot.
 const grip=contact.grip,tip=contact.tip,axis=grip&&tip&&[grip.x,grip.z,tip.x,tip.z].every(Number.isFinite)?[tip.x-grip.x,-(tip.z-grip.z)]:[-side,0];
 let nx=axis[1],nz=-axis[0],length=Math.hypot(nx,nz);if(length<.001){nx=0;nz=-1;length=1;}nx/=length;nz/=length;if(nz>0){nx=-nx;nz=-nz;}nz=Math.min(-.18,nz);length=Math.hypot(nx,nz);nx/=length;nz/=length;
 const target=[batterX*.6+point.x*.4,1.55,-point.z*.3],position=[target[0]+nx*6.4,target[1]+2.6,target[2]+nz*6.4];
 const bounds=[batterX-1.3,batterX+1.3].flatMap(x=>[.06,3.75].flatMap(y=>[-.95,1.45].map(z=>[x,y,z]))),points=[ball,[point.x,point.y,-point.z],...bounds];
 for(const p of [grip,tip])if(p&&[p.x,p.y,p.z].every(Number.isFinite))points.push([p.x,p.y,-p.z]);
 return {kind:'contact',position,target,fov:43,points};
}
export function replayCameraPlan(g){
 if(!g?.replayView||g.replayChallenge)return null;
 const view=g.replayView,f=g.field,field=!!f&&g.phase==='field',pitch=!!g.pitch&&!field&&['windup','pitch','miss','result'].includes(g.phase);
 const side=(g.battingHand||g.batter?.hand)==='L'?-1:1;
 if(view==='overhead'&&field){
  const b=f.ball;if(!b||!Number.isFinite(b.x+b.y+b.z))return null;
  const points=[[b.x,b.z+.08,-b.y],[b.x,.12,-b.y],...liveCameraSubjects(g).map(p=>[p.x,p.z,-p.y])];
  return {kind:view,position:[b.x+7,Math.max(24,b.z+18),-b.y+12],target:[b.x,Math.max(.8,b.z*.45),-b.y],fov:48,points};
 }
 const contact=g.replayContact3D||f?.contact3D||g.pitch?.swingContact3D;
 if(view==='contact'&&field){
  const b=f.ball;if(!contact?.point||f.elapsed>.23||!b)return null;
  return replayContactPlan(g,contact,[b.x,b.z+.08,-b.y]);
 }
 if(!pitch||!['pitcher','catcher','batter','contact'].includes(view))return null;
 if(view==='contact'&&!contact?.point)return null;
 let ball;
 try{
  const p=g.pitch,u=clamp((p.progress||0)+(g.phase==='miss'?(g.phaseTime||0)/Math.max(1,p.duration||1):0),0,1.24),q=g.pitchAt?.(u)||{x:(p.targetX||0)*u,y:(p.targetY||0)*u};
  ball=[q.x*.68,g.pitchVisualHeight?.(u)??2.10-.85*u-q.y*.62,-(17.2*(1-u)+.6)];
 }catch{return null;}
 if(!ball.every(Number.isFinite))return null;
 const close=view==='contact'&&g.phase!=='windup'&&(g.pitch.progress||0)>.86;
 if(close)return replayContactPlan(g,contact,ball);
 const points=[ball,[-3.4,.1,1.8],[3.4,3.8,-1.4],[-2.8,.1,-20],[2.8,3.8,-17]];
 const position=view==='pitcher'?[-6.4,7.8,-36]:view==='catcher'?[.18,4.6,10]:[side*13,6.3,7];
 const target=view==='pitcher'?[0,1.5,-8]:view==='catcher'?[0,1.5,-11]:[0,1.5,-7];
 return {kind:view,position,target,fov:view==='pitcher'?38:45,points};
}
// Choose a clear side once per close replay, across the runner's route. This
// avoids a reverse angle in the middle of a tag and uses world axes before
// the game's Z flip. The normal field camera is never redirected by this.
export function replayClosePlan(g,which=0){
 const m=g?.replayCloseMoment,f=g?.field,bases=g?.baseCoords||globalThis.NightGame?.BASES;
 if(!closePlayEnabled(g)||!g.replayView||g.replayView==='overhead'||!f||!bases||
    ![1,2,4].includes(m?.base)||!Number.isFinite(m.time)||!g.replayChallenge&&Math.abs(f.elapsed-m.time)>.94)return null;
 const approach=bases[m.base-1],bag=bases[m.base];
 if(!approach||!bag)return null;
 const dx=bag.x-approach.x,dz=approach.y-bag.y,L=Math.hypot(dx,dz);
 if(L<.01)return null;
 const ux=dx/L,uz=dz/L,side=m.base===4?1:-1,sign=which%2===0?side:-side;
 const high=which>=2,first=m.base===1,length=high?13.6:first?7.65:10.6;
 const height=high?8.4:m.base===4?5.9:first?5.7:4.9,x=bag.x,z=-bag.y;
 const advance=high?4.7:first?8.3:2.75;
 const target=[x-ux*.85,1.0,z-uz*.85];
 const position=[target[0]-uz*sign*length+ux*advance,height,target[2]+ux*sign*length+uz*advance];
 const points=[];
 // Box encloses the contested approach and mitt, not the unrelated ball
 // dozens of metres out in the field prior to the actual receiving shot.
 for(const along of [-4.5,2.3])for(const side of [-1.15,1.15])for(const y of [.05,2.8])points.push([x+ux*along-uz*side,y,z+uz*along+ux*side]);
 return {kind:'close-play',position,target,points,fov:42};
}
function applyCloseCamera(renderer,g,roof){
 const first=replayClosePlan(g);if(!first||!renderer.scene||!renderer.camera||!renderer.cameraFocus)return false;
 const key=g.replayCloseMoment,camera=renderer.camera;
 const memo=renderer._closePlayReplayCamera;
 let chosen=memo?.key===key&&memo.aspect===camera.aspect&&memo.park===renderer.parkKey?memo.shot:undefined;
 if(chosen===undefined){
  chosen=null;
  const obstacles=index(renderer),scratch=renderer.replayCameraScratch??=new T.PerspectiveCamera();
  scratch.aspect=camera.aspect;scratch.near=camera.near;scratch.far=camera.far;
  for(let i=0;i<4;i++){
   const plan=i===0?first:replayClosePlan(g,i),target=new T.Vector3(...plan.target),position=new T.Vector3(...plan.position),points=plan.points.map(p=>new T.Vector3(...p));
   const ceiling=roof(position);if(Number.isFinite(ceiling))position.y=Math.min(position.y,ceiling);
   if(position.y<1.8)continue;
   scratch.position.copy(position);scratch.lookAt(target);scratch.updateMatrixWorld(true);
   const fov=fit(scratch,points,plan.fov);
   if(fov>85||!obstacles.clearCamera(position,target)||points.some(p=>obstacles.blocked(position,p)))continue;
   chosen={position,target,fov};break;
  }
  renderer._closePlayReplayCamera={key,aspect:camera.aspect,park:renderer.parkKey,shot:chosen};
 }
 if(!chosen)return false;
 if(camera.view?.enabled)camera.clearViewOffset();
 camera.position.copy(chosen.position);renderer.cameraFocus.copy(chosen.target);camera.fov=chosen.fov;
 camera.lookAt(chosen.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 renderer.cameraPlay=g.field;renderer.closeReplay=true;
 if(renderer.canvas?.dataset)renderer.canvas.dataset.replayAngle='close-play';
 return true;
}
export function applyReplayCamera(renderer,g,roof=()=>Infinity){
 if(renderer.canvas?.dataset?.replayAngle)delete renderer.canvas.dataset.replayAngle;
 if(applyCloseCamera(renderer,g,roof))return true;
 const plan=replayCameraPlan(g);if(!plan||!renderer.scene||!renderer.camera||!renderer.cameraFocus)return false;
 const camera=renderer.camera,target=new T.Vector3(...plan.target),points=plan.points.map(p=>new T.Vector3(...p)),obstacles=index(renderer);
 const scratch=renderer.replayCameraScratch??=new T.PerspectiveCamera();scratch.aspect=camera.aspect;scratch.near=camera.near;scratch.far=camera.far;
 const origin=new T.Vector3(...plan.position),offset=origin.clone().sub(target);
 for(const scale of [1,1.25,1.55]){
  const position=target.clone().addScaledVector(offset,scale),ceiling=roof(position);
  if(Number.isFinite(ceiling))position.y=Math.min(position.y,ceiling);if(position.y<.9)continue;
  if(g.field&&plan.kind==='overhead')fieldward(position,g.park||{},roof);
  scratch.position.copy(position);scratch.lookAt(target);scratch.updateMatrixWorld(true);
  const fov=fit(scratch,points,plan.fov);if(!Number.isFinite(fov)||fov>86||!obstacles.clearCamera(position,target)||points.some(p=>obstacles.blocked(position,p)))continue;
  if(camera.view?.enabled)camera.clearViewOffset();camera.position.copy(position);renderer.cameraFocus.copy(target);camera.fov=fov;camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  renderer.cameraPlay=g.field||null;renderer.closeReplay=false;if(renderer.canvas?.dataset)renderer.canvas.dataset.replayAngle=plan.kind;return true;
 }
 return false;
}
// The same framing subjects are used before and after smoothing. A retarget
// still in the thrower's hands must not whip the view toward an unthrown ball.
export function liveCameraSubjects(g){
 const f=g?.field,b=f?.ball;if(!f||!b||f.resolved||f.overFence)return [];
 const released=f.throw&&f.throw.t>=Math.max(0,f.throw.release||0),limit=released?40:f.trajectory==='ground'?28:34;
 const out=(globalThis.NightMatchQuality?.subjects(f,b,true)||[]).filter(p=>Number.isFinite(p.x+p.y+p.z)&&Math.hypot(p.x-b.x,p.y-b.y)<=limit);
 if(!f.throw&&!f.manual?.secured&&f.trajectory==='ground'){
  const near=(f.fielders||[]).map(p=>({p,d:Math.hypot(p.x-b.x,p.y-b.y)})).filter(x=>x.d<17).sort((a,b)=>a.d-b.d).slice(0,2);
  for(const {p} of near)if(!out.some(q=>q.x===p.x&&q.y===p.y))out.push({x:p.x,y:p.y,z:1.35});
 }
 if(f.throw&&!released)return out.filter(p=>!f.throw.to||Math.hypot(p.x-f.throw.to.x,p.y-f.throw.to.y)>.2);
 return out;
}
export function guardFieldCamera(renderer,g,roof){
 if(!renderer.scene||!g?.field||g.realBoard||g.variety||g.derby)return null;
 const c=renderer.camera,f=g.field,b=f.ball,park=g.park;
 const close=(g.phase==='play-call'||g.phase==='play-review'||g.replayCloseMoment)&&((g.replayCloseMoment||f.reviewMoment)?.base);
 const base=close&&(g.baseCoords||globalThis.NightGame.BASES)[close];
 const trot=g.phase==='result'&&f.outcome==='hr'&&!g.replayView;
 const runner=trot&&f.runners?.find(r=>r.batter&&!r.out);
 const ball=new T.Vector3(base?.x??runner?.x??b.x,base?1:runner?1.1:b.z+.08,-(base?.y??runner?.y??b.y));
 const ground=new T.Vector3(ball.x,.12,ball.z),obstacles=index(renderer),focus=renderer.cameraFocus.clone(),original=c.position.clone(),baseFov=c.fov;
 const points=[ball],showGround=!base&&!runner&&b.z>1&&!f.overFence;if(showGround)points.push(ground);
 if(!base&&!runner)for(const p of liveCameraSubjects(g))points.push(new T.Vector3(p.x,p.z,-p.y));
 const scratch=renderer.guardCameraScratch??=new T.PerspectiveCamera();scratch.aspect=c.aspect;scratch.near=c.near;scratch.far=c.far;
 const set=(p,t,fov)=>{scratch.position.copy(p);scratch.lookAt(t);scratch.fov=fov;scratch.updateProjectionMatrix();scratch.updateMatrixWorld(true);};
 const requested=fieldward(original.clone(),park,roof);
 set(requested,focus,baseFov);let need=fit(scratch,points,baseFov);
 if(requested.distanceToSquared(original)<.0001&&need<=baseFov+.5&&obstacles.clearCamera(requested,ball)&&(!showGround||!obstacles.blocked(requested,ground))){
  renderer.fieldCameraSafe={field:f,key:renderer.parkKey,p:requested.clone(),t:focus.clone()};renderer.canvas.dataset.cameraClear='true';return {clear:true,corrected:false,fov:baseFov};
 }
 const center=ball.clone();center.y=base?1:runner?1.1:Math.max(.8,ball.y*.46);
 const desired=original.clone().sub(center),az=Math.atan2(desired.x,desired.z),dist=clamp(Math.hypot(desired.x,desired.z),12,52);
 const prior=renderer.fieldCameraSafe,continuing=prior?.field===f&&prior.key===renderer.parkKey&&g.phase==='field'&&!g.replayView;
 let best=null;
 const evaluate=(p,t)=>{
  fieldward(p,park,roof);set(p,t,baseFov);const required=fit(scratch,points,Math.min(baseFov,58)),clear=obstacles.clearCamera(p,ball);
  const value=(clear?0:10000)+Math.max(0,required-84)*24+p.distanceTo(original)*.65+Math.abs(p.y-original.y)*.20+(showGround&&obstacles.blocked(p,ground)?18:0)+(continuing?p.distanceTo(prior.p)*1.1:0);
  if(!best||value<best.value)best={p:p.clone(),t:t.clone(),required,clear,value};
 };
 evaluate(requested,focus);
 if(prior?.field===f&&prior.key===renderer.parkKey){evaluate(prior.p.clone(),center);}
 for(const [a,scale,dy] of [[0,1,0],[.44,.85,0],[-.44,.85,0],[.90,.72,0],[-.90,.72,0],[0,.67,5],[1.45,.65,5],[-1.45,.65,5],[Math.PI,.54,6]]){
  if(best?.clear&&best.required<=82&&best.value<8)break;
  const angle=az+a,d=dist*scale;
  evaluate(new T.Vector3(center.x+Math.sin(angle)*d,Math.max(9,original.y+dy),center.z+Math.cos(angle)*d),center);
 }
 c.position.copy(best.p);renderer.cameraFocus.copy(best.t);c.lookAt(best.t);c.fov=clamp(best.required,40,84);c.updateProjectionMatrix();c.updateMatrixWorld(true);
 if(best.clear)renderer.fieldCameraSafe={field:f,key:renderer.parkKey,p:best.p.clone(),t:best.t.clone()};renderer.canvas.dataset.cameraClear=String(best.clear);return {clear:best.clear,corrected:true,fov:c.fov};
}

/* Commit one stable final pose per frame after the collision solver. A cut
 * is reserved for frames where neither the interpolated nor previous safe
 * view can see the ball. The obstacle index and simulation are read-only. */
export function stabilizeFieldCamera(renderer,g,previous,dt,roof){
 if(!previous||!g?.field||g.replayView||g.realBoard||g.variety||g.derby)return;
 const throwing=(g.field.throw||g.field.manual?.secured)&&
  (g.phase==='field'||g.phase==='result'&&g.field.outcome!=='hr');
 if(!throwing&&(g.phase!=='field'||!(dt>0)))return;
 const c=renderer.camera,f=g.field,b=f.ball,park=g.park;
 const desired={p:c.position.clone(),t:renderer.cameraFocus.clone(),fov:c.fov};
 const obstacles=index(renderer),ball=new T.Vector3(b.x,b.z+.08,-b.y),ground=new T.Vector3(b.x,.12,-b.y);
 const points=[ball];const showGround=b.z>1&&!f.overFence;if(showGround)points.push(ground);for(const p of liveCameraSubjects(g))points.push(new T.Vector3(p.x,p.z,-p.y));
 const scratch=renderer.guardCameraScratch??=new T.PerspectiveCamera();
 scratch.aspect=c.aspect;scratch.near=c.near;scratch.far=c.far;
 const legal=(p,t,fov)=>{
  const clamped=fieldward(p.clone(),park,roof);
  if(clamped.distanceToSquared(p)>.0025||!obstacles.clearCamera(p,ball) )return null;
  scratch.position.copy(p);scratch.lookAt(t);scratch.fov=fov;scratch.updateProjectionMatrix();scratch.updateMatrixWorld(true);
  const needed=fit(scratch,points,40);return needed>84?null:Math.max(fov,needed);
 };
 const blend=(a,b,rate)=>{const v=b.clone().sub(a),d=v.length();return a.clone().addScaledVector(v,d>0?Math.min(1,rate*dt/d):0);};
 const set=(p,t,fov)=>{c.position.copy(p);renderer.cameraFocus.copy(t);c.lookAt(t);c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld(true);renderer.fieldCameraSafe={field:f,key:renderer.parkKey,p:p.clone(),t:t.clone()};renderer.canvas.dataset.cameraClear='true';};
 // Keep one downfield angle through catches and relays. Track the ball
 // with camera translation, independent of the selected throw destination.
 if(throwing){
  const dir=previous.t.clone().sub(previous.p).normalize();
  // Leave ordinary headings alone. Ease extreme angles back towards centre
  // without interpolating through straight down (which flips the horizon).
  const yaw=Math.atan2(dir.x,-dir.z),pitch=Math.asin(clamp(-dir.y,-1,1));
  const ease=(v,lo,hi)=>v+clamp(clamp(v,lo,hi)-v,-dt*.30,dt*.30);
  const a=ease(yaw,-.32,.32),h=ease(pitch,.60,.90);
  dir.set(Math.sin(a)*Math.cos(h),-Math.sin(h),-Math.cos(a)*Math.cos(h));
  const goal=fieldward(new T.Vector3(b.x-dir.x*36,Math.max(23,1-dir.y*36),-b.y-dir.z*36),park,roof);
  const pos=fieldward(blend(previous.p,goal,Math.min(42,previous.p.distanceTo(goal)*6)),park,roof);
  const aim=pos.clone().addScaledVector(dir,32);
  const zoom=previous.fov+clamp((c.aspect<.95?62:52)-previous.fov,-dt*8,dt*16);
  if(obstacles.clearCamera(pos,ball)&&(!showGround||!obstacles.blocked(pos,ground))){
   scratch.position.copy(pos);scratch.lookAt(aim);scratch.fov=zoom;scratch.updateProjectionMatrix();scratch.updateMatrixWorld(true);
   const ndc=ball.clone().project(scratch);
   if(Math.abs(ndc.z)<1){
    set(pos,aim,zoom);
    // A constrained camera near foul territory can pan the frame without
    // turning across the diamond. The renderer clears the offset next frame.
    let dx=ndc.x-clamp(ndc.x,-.32,.32),dy=ndc.y-clamp(ndc.y,-.32,.32);
    const th=f.throw;
    // Bring the receiver into view only as the released ball approaches.
    if(th?.to&&th.t>=(th.release||0)){
     const to=new T.Vector3(th.to.x,1.3,-th.to.y).project(scratch);
     const w=clamp((18-Math.hypot(th.to.x-b.x,th.to.y-b.y))/8,0,1);
     if(w&&Math.abs(to.z)<1){
      const nudge=(shift,ball,receiver,edge,limit)=>
       shift+w*clamp(receiver-shift-clamp(receiver-shift,-edge,edge),ball-shift-limit,ball-shift+limit);
      dx=nudge(dx,ndc.x,to.x,.81,.75);
      dy=nudge(dy,ndc.y,to.y,.78,.72);
      // Show the actual contested runner in the last metres, not the
      // batter in the opposite corner. Gently move the framing, not yaw.
      if(closePlayEnabled(g)&&[1,2,4].includes(th.base)&&w>.18){
       const runner=f.runners?.find(r=>r.id===th.runnerId)||f.runners?.find(r=>th.base===1?r.batter:(r.command??r.target)===th.base&&!r.out);
       if(runner&&Math.hypot(runner.x-th.to.x,runner.y-th.to.y)<7){
        const a=new T.Vector3(runner.x,.62,-runner.y).project(scratch);
        if(Math.abs(a.z)<1){
         dx=nudge(dx,ndc.x,a.x,c.aspect<.95?.64:.75,.77);
         dy=nudge(dy,ndc.y,a.y,c.aspect<.95?.49:.65,.69);
        }
       }
      }
     }
    }
    if(dx||dy)c.setViewOffset(c.aspect,1,dx*c.aspect*.5,-dy*.5,c.aspect,1);
    return;
   }
  }
 }
 const p=fieldward(blend(previous.p,desired.p,42),park,roof);
 const from=previous.t.clone().sub(previous.p).normalize(),to=desired.t.clone().sub(p).normalize();
 const angle=from.angleTo(to),alpha=angle>1e-6?Math.min(1,dt*1.25/angle):1;
 const rot=new T.Quaternion().setFromUnitVectors(from,to),dir=from.clone().applyQuaternion(new T.Quaternion().slerp(rot,alpha));
 const t=p.clone().addScaledVector(dir,Math.max(1,p.distanceTo(desired.t)));
 const fov=clamp(desired.fov,previous.fov-dt*16,previous.fov+dt*52);
 const safe=legal(p,t,fov);if(safe!=null){set(p,t,safe);return;}
 const hold=previous.p.clone(),holdTarget=hold.clone().addScaledVector(dir,Math.max(1,hold.distanceTo(desired.t))),held=legal(hold,holdTarget,fov);
 if(held!=null){set(hold,holdTarget,held);return;}
 const old=legal(hold,previous.t,fov);if(old!=null)set(hold,previous.t,old);
 // Otherwise retain the already guarded target, rather than hide the ball.
}
