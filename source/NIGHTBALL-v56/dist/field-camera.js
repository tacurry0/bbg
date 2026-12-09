import * as T from './vendor/three.module.min.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const material=new T.MeshBasicMaterial({side:T.DoubleSide});
const ignore=/crowd|spectator|audience|seat rows|seat backs|grass|turf|field line|mountain|tree|netting|protective net|light beam|sky dome/i;
const up=new T.Vector3(0,1,0);
// Cache real static stadium triangle geometry and transformed bounding boxes.
// Only intersect boxes touching the sight ray; no per-frame scene traversal.
export class StadiumObstacles{
 constructor(roots){
  this.entries=[];this.ray=new T.Raycaster();this.segment=new T.Box3();this.hits=[];this.dir=new T.Vector3();
  for(const root of roots.filter(Boolean)){
   if(!root.visible)continue;root.updateWorldMatrix(true,true);
   root.traverseVisible(o=>{
    if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes?.position||o.userData.dynamic||ignore.test(o.name||''))return;
    if((Array.isArray(o.material)?o.material:[o.material]).every(m=>!m||m.transparent&&m.opacity<.65))return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if(box.max.y<.8||box.isEmpty())return;
    const proxy=new T.Mesh(o.geometry,material);proxy.matrixAutoUpdate=false;proxy.matrixWorld.copy(o.matrixWorld);
    this.entries.push({box,proxy});
   });
  }
 }
 blocked(a,b,tail=.18){
  const d=this.dir.copy(b).sub(a),length=d.length();if(length<=.25)return false;
  d.multiplyScalar(1/length);this.ray.set(a,d);this.ray.near=.025;this.ray.far=Math.max(.026,length-tail);
  this.segment.min.copy(a).min(b).addScalar(-.02);this.segment.max.copy(a).max(b).addScalar(.02);
  for(const {box,proxy} of this.entries){
   if(!box.intersectsBox(this.segment)||!this.ray.ray.intersectsBox(box))continue;
   this.hits.length=0;proxy.raycast(this.ray,this.hits);if(this.hits.length)return true;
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
 if(!base&&!runner&&!f.resolved&&!f.overFence)for(const p of globalThis.NightMatchQuality?.subjects(f,b,true)||[])if(Math.hypot(p.x-b.x,p.y-b.y)<26)points.push(new T.Vector3(p.x,p.z,-p.y));
 const scratch=renderer.guardCameraScratch??=new T.PerspectiveCamera();scratch.aspect=c.aspect;scratch.near=c.near;scratch.far=c.far;
 const set=(p,t,fov)=>{scratch.position.copy(p);scratch.lookAt(t);scratch.fov=fov;scratch.updateProjectionMatrix();scratch.updateMatrixWorld(true);};
 const requested=fieldward(original.clone(),park,roof);
 set(requested,focus,baseFov);let need=fit(scratch,points,baseFov);
 if(requested.distanceToSquared(original)<.0001&&need<=baseFov+.5&&obstacles.clearCamera(requested,ball)&&(!showGround||!obstacles.blocked(requested,ground))){
  renderer.fieldCameraSafe={field:f,key:renderer.parkKey,p:requested.clone(),t:focus.clone()};renderer.canvas.dataset.cameraClear='true';return {clear:true,corrected:false,fov:baseFov};
 }
 const center=ball.clone();center.y=base?1:runner?1.1:Math.max(.8,ball.y*.46);
 const desired=original.clone().sub(center),az=Math.atan2(desired.x,desired.z),dist=clamp(Math.hypot(desired.x,desired.z),12,52);
 let best=null;
 const evaluate=(p,t)=>{
  fieldward(p,park,roof);set(p,t,baseFov);const required=fit(scratch,points,Math.min(baseFov,58)),clear=obstacles.clearCamera(p,ball);
  const value=(clear?0:10000)+Math.max(0,required-84)*24+p.distanceTo(original)*.65+Math.abs(p.y-original.y)*.20+(showGround&&obstacles.blocked(p,ground)?18:0);
  if(!best||value<best.value)best={p:p.clone(),t:t.clone(),required,clear,value};
 };
 evaluate(requested,focus);
 const prior=renderer.fieldCameraSafe;if(prior?.field===f&&prior.key===renderer.parkKey){evaluate(prior.p.clone(),center);}
 for(const [a,scale,dy] of [[0,1,0],[.44,.85,0],[-.44,.85,0],[.90,.72,0],[-.90,.72,0],[0,.67,5],[1.45,.65,5],[-1.45,.65,5],[Math.PI,.54,6]]){
  if(best?.clear&&best.required<=82&&best.value<8)break;
  const angle=az+a,d=dist*scale;
  evaluate(new T.Vector3(center.x+Math.sin(angle)*d,Math.max(9,original.y+dy),center.z+Math.cos(angle)*d),center);
 }
 c.position.copy(best.p);renderer.cameraFocus.copy(best.t);c.lookAt(best.t);c.fov=clamp(best.required,40,84);c.updateProjectionMatrix();c.updateMatrixWorld(true);
 if(best.clear)renderer.fieldCameraSafe={field:f,key:renderer.parkKey,p:best.p.clone(),t:best.t.clone()};renderer.canvas.dataset.cameraClear=String(best.clear);return {clear:best.clear,corrected:true,fov:c.fov};
}
