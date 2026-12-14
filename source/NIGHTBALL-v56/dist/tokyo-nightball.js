import {bindTerrace} from './pack-supporters.js?v=400';
import {buildSections,syncSections} from './crowd-stands.js?v=400';
import {enhanceCrowdMaterial} from './stadium-fx.js?v=391';
import { decodeTokyoDome } from './tokyo-model.js';
import * as T from './vendor/three.module.min.js';
import { attachScoreboard } from './vision-display.js?v=394';
import { makeBackstopVisual, disposeBackstopVisual, makeVenueSigns } from './bbg-backstop-3d.js?v=396';

// Instances are per renderer. A title-screen preview and a live game can coexist.
const instances = new WeakMap();
const assets = new Map();
const labels = new Map([['tokyo-dome','東京ドーム'],['dome','樂天桃園棒球場'],['taipei-dome','臺北大巨蛋'],
  ['koshien','阪神甲子園球場'],
  ['jingu','明治神宮野球場'],
  ['paypay-dome','みずほPayPayドーム福岡'],
  ['es-con','エスコンフィールドHOKKAIDO'],
  ['miyagi','楽天モバイル 最強パーク宮城'],
  ['kyocera-dome','京セラドーム大阪'],
  ['shimizu-ihara','ちゅ〜るスタジアム清水'],
  ['sajik','社稷野球場'],
  ['incheon-landers','仁川SSGランダースフィールド'],
  ['daejeon-hanwha','大田ハンファ生命ボールパーク'],
  ['changwon-nc','昌原NCパーク'],
  ['suwon-kt','水原KTウィズパーク'],
  ['jamsil','蚕室野球場'],
  ['gocheok','高尺スカイドーム'],
  ['toyama','富山市民球場（アルペンスタジアム）'],['mazda','MAZDA Zoom-Zoom スタジアム広島'],['nagoya-dome','バンテリンドーム ナゴヤ'],
  ['brick','天母棒球場'],['sky','臺南亞太成棒主球場'],['harbor','新莊棒球場'],['river','澄清湖棒球場'],
  ['gwangju-kia','光州起亜チャンピオンズフィールド'],
  ['night','臺中洲際棒球場'],['yokohama','横浜スタジアム'],['zozo-marine','ZOZOマリンスタジアム'],
  ['belluna-dome','ベルーナドーム'],['niigata-eco','HARD OFF ECOスタジアム新潟'],['daegu-lions','大邱サムスンライオンズパーク']
]);
// Loading progress (v169, checker item loading-progress-display): the app
// shell listens for 'nightball-loading' events and shows the shared loading
// overlay, so this ~9 MB on-demand download no longer looks like a freeze.
function reportLoading(detail){
  try{window.dispatchEvent(new CustomEvent('nightball-loading',{detail:{source:'tokyo-dome',...detail}}));}catch{}
}
async function readAsset(id){
  let asset=assets.get(id);
  if (!asset) {
    asset = (async () => {
      reportLoading({phase:'start',label:labels.get(id)+'を読み込んでいます',fraction:null});
      const response = await fetch(new URL('./assets/3d/'+id+'-real.glb?v=396', import.meta.url));
      if (!response.ok) throw new Error('Stadium GLB: HTTP ' + response.status);
      const total = Number(response.headers.get('Content-Length')) || 0;
      if (!response.body || typeof response.body.getReader !== 'function') {
        const buffer = await response.arrayBuffer();
        reportLoading({phase:'decode',label:'球場を準備しています',fraction:null});
        return buffer;
      }
      const reader = response.body.getReader();
      const chunks = [];
      let loaded = 0;
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.byteLength;
        reportLoading({phase:'progress',label:labels.get(id)+'を読み込んでいます',fraction:total ? loaded / total : null});
      }
      reportLoading({phase:'decode',label:'球場を準備しています',fraction:null});
      const buffer = new Uint8Array(loaded);
      let offset = 0;
      for (const chunk of chunks) { buffer.set(chunk, offset); offset += chunk.byteLength; }
      return buffer.buffer;
    })().catch(error => { if(assets.get(id)===asset)assets.delete(id); reportLoading({phase:'error'}); throw error; });
  }
  // Keep at most the active download and the previous park for quick replay.
  assets.delete(id);
  assets.set(id,asset);
  if(assets.size>2)assets.delete(assets.keys().next().value);
  return asset;
}

export function rememberOriginalGround(renderer, meshes) {
  instances.set(renderer, {ground: meshes, hidden: new Map(), pending:null, model: null, serial: 0});
}

function removeSigns(renderer,state){
  if(state.signGroup){
    disposeBackstopVisual(state.signGroup);
    renderer.scene.userData.staticRevision=(renderer.scene.userData.staticRevision||0)+1;
  }
  state.signGroup=state.signSource=state.signTarget=null;
}
export function releaseVenueSigns(renderer){
  const state=instances.get(renderer);
  if(state){
    removeSigns(renderer,state);
    disposeBackstopVisual(state.backdrop);
    state.backdrop=null;state.backdropKey='';
    delete renderer.canvas.dataset.plateBackdrop;
  }
  globalThis.BbgRealAds?.release(renderer);
}
export function leaveTokyoDome(renderer,keepArtwork=false) {
  const state = instances.get(renderer);
  if (!state) return;
  state.serial++;
  removeSigns(renderer,state);
  if(!keepArtwork)globalThis.BbgRealAds?.release(renderer);
  delete renderer.canvas.dataset.spectatorModel;
  delete renderer.canvas.dataset.plateBackdrop;
  disposeBackstopVisual(state.backdrop);
  state.backdrop=null;state.backdropKey='';
  state.pending=null;
  if(state.model){
    const old=state.model;
    state.model=null;
    old.visible=false;
    state.boxes=null;
    old.removeFromParent();
    releasePark(old);
    const cache=renderer.venueVisionCache;
    for(const key of [old.parkId,old.parkId+':auxiliary']){
      const board=cache?.get(key);
      if(board){
        if(!old.boards?.has(board.material)){board.material.map?.dispose();board.material.dispose();}
        cache.delete(key);
      }
    }
  }
  renderer.realBoards=null;
  renderer.realAudience=null;
  for (const [mesh, visible] of state.hidden) mesh.visible = visible;
  state.hidden.clear();
}

// Textures and geometry are private to each decode. Only raw buffers are
// shared across renderers. Several meshes may point at the same material.
function releasePark(model){
  const materials=new Set(),textures=new Set();
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.dispose();
    if(o.isInstancedMesh)o.dispose();
    materials.add(o.material);
  });
  for(const mat of materials){
    for(const v of Object.values(mat))if(v?.isTexture)textures.add(v);
    mat.dispose();
  }
  for(const tex of textures)tex.dispose();
}

export async function showTokyoDome(renderer) {
  const state = instances.get(renderer);
  const id=renderer.parkKey;
  if (!state || !labels.has(id) || (renderer.gl.isSoftwareRenderer && !['dome','taipei-dome'].includes(id))) return {ok:true};
  const serial = state.serial;
  try {
    if(state.model?.parkId===id)return {ok:true};
    if(!state.pending){
      state.pending=readAsset(id).then(buffer=>{
        if(state.serial!==serial||renderer.parkKey!==id)return null;
        return decodeTokyoDome(buffer,Math.min(4,renderer.gl.capabilities.getMaxAnisotropy()));
      }).then(model=>{
        if(!model)return null;
        if(state.serial!==serial||renderer.parkKey!==id){releasePark(model);return null;}
        model.scale.z=-1;
        model.visible=false;
        model.name=labels.get(id);
        model.parkId=id;
        return model;
      });
    }
    const model=await state.pending;
    if(!model||state.serial!==serial||renderer.parkKey!==id)return;
    if(state.model===model)return {ok:true};
    state.pending=null;
    renderer.scene.add(model);
    state.model=model;
    // The shell is static. Calculate its world-space boxes once: a tall
    // light bank or thin roof often has an overly broad bounding sphere.
    model.updateWorldMatrix(true,true);
    state.boxes=[];
    model.traverse(o=>{
      o.matrixAutoUpdate=false;
      if(o.isMesh){
        o.geometry.computeBoundingBox();
        state.boxes.push([o,o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)]);
      }
    });
    state.frustum=new T.Frustum();
    state.vp=new T.Matrix4();
    attachScoreboard(renderer, model, id);
    for (const mesh of [...state.ground, renderer.parkDecor, renderer.wallGroup]) {
      if (!state.hidden.has(mesh)) state.hidden.set(mesh, mesh.visible);
      mesh.visible = false;
    }
    model.visible = true;
    reportLoading({phase:'done'});
    renderer.canvas.dataset.parkModel = id+'-real';
    renderer.boardKey = null;
    renderer.heroRendered = false;
    renderer.scene.userData.staticRevision = (renderer.scene.userData.staticRevision || 0) + 1;
    return {ok:true};
  } catch (error) {
    if(serial!==state.serial)return;
    state.pending=null;
    reportLoading({phase:'error'});
    console.warn('Stadium load failed; retry available.', error);
    return {ok:false};
  }
}

// Hold one overlay for the selected venue. Allocate only when a normal
// center-field camera needs it, not during the home screen or every pitch.
function updateBackstopFrame(renderer,state,g){
  const id=g?.park?.id;
  const on=globalThis.BbgBackstopLayout?.active(g)&&id===renderer.parkKey&&
    renderer.canvas.dataset.cameraView==='center-field'&&!!globalThis.BbgBackstopLayout?.profile(id);
  const show=(group,show)=>{if(group&&group.visible!==show)group.visible=show;};
  if(!on){
    show(state.backdrop,false);
    if(renderer.canvas.dataset.plateBackdrop)delete renderer.canvas.dataset.plateBackdrop;
    return;
  }
  const exact=state.model?.visible&&state.model.parkId===id;
  const key=id+(exact?'/real':'/lite');
  if(state.backdropKey!==key){
    disposeBackstopVisual(state.backdrop);state.backdrop=null;state.backdropKey=key;
    try{
      const visual=makeBackstopVisual(id,!!exact,exact?renderer.realBoards:null);
      if(visual){
        if(!exact){visual.scale.z=-1;visual.updateMatrix();}
        if(renderer.gl.isSoftwareRenderer)for(const mesh of visual.children)mesh.renderOrder=-2;
        (exact?state.model:renderer.scene).add(visual);
        state.backdrop=visual;
      }
    }catch(error){console.warn('Backstop decoration omitted',error);}
  }
  if(state.backdrop){
    show(state.backdrop,true);
    const flag=exact?'real':'lite';
    if(renderer.canvas.dataset.plateBackdrop!==flag)renderer.canvas.dataset.plateBackdrop=flag;
  }
}

// Static venue assets belong to the ground, not to the center-field camera.
// Do not tear down signs when a pitch cuts to a ball in play or to replay.
function updateVenueSigns(renderer,state,g){
  const api=globalThis.BbgRealAds;
  if(!api||renderer.hero||!g?.park||g.park.id!==renderer.parkKey)return;
  const source=api.select(renderer,g.park);
  const model=state.model?.visible&&state.model.parkId===g.park.id?state.model:null;
  const target=model||renderer.scene;
  if(source===state.signSource&&target===state.signTarget)return;
  if(state.signSource)removeSigns(renderer,state);
  if(source?.status!=='ready')return;
  state.signSource=source;state.signTarget=target;
  try{
    const group=makeVenueSigns(g.park,source,!!model,model?renderer.realBoards:null,renderer.gl.isSoftwareRenderer);
    if(group){
      if(!model){group.scale.z=-1;group.updateMatrix();}
      target.add(group);
      state.signGroup=group;
      renderer.scene.userData.staticRevision=(renderer.scene.userData.staticRevision||0)+1;
    }
  }catch(error){console.warn('Venue sign mounting unavailable.',error);}
}
export function prepareParkFrame(renderer,g){
  const state=instances.get(renderer);
  if(state){updateBackstopFrame(renderer,state,g);updateVenueSigns(renderer,state,g);}
  if(!state?.model?.visible||renderer.gl.isSoftwareRenderer)return;
  const camera=renderer.camera;
  camera.updateMatrixWorld();
  state.frustum.setFromProjectionMatrix(state.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const [obj,bounds] of state.boxes)obj.visible=state.frustum.intersectsBox(bounds);
  if(state.model.derbyCrowd)state.model.derbyCrowd.submitted=0;
}

export function domeCameraLimit(renderer, position, defaultLimit) {
  const state = instances.get(renderer);
  if (renderer.parkKey!=='tokyo-dome'||!state?.model?.visible) return defaultLimit;
  const d = (-position.z - 51) / 112;
  const r2 = (position.x / 118) ** 2 + d ** 2;
  // Lower envelope of the quilted roof. Leave clearance for suspended equipment.
  const membrane = 35.7 - 3 * d + 24.93 * Math.max(0, 1 - r2);
  return Math.min(defaultLimit, membrane - 4);
}

// The real Tokyo model replaces (hides) the procedural park completely.
// Its seat-pan quads describe full rows, not individual chairs: subdivide
// each actual row and attach the fans to the displayed GLB itself.
export function tokyoDerbyCrowd(renderer,model){
  const rows=[],v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),left=new T.Vector3(),right=new T.Vector3();
  model.getObjectByName('Stands')?.traverse(mesh=>{
    if(!mesh.isMesh||!/seat pans/i.test(mesh.name))return;
    const p=mesh.geometry.attributes.position,idx=mesh.geometry.index;
    if(!p||!idx)return;
    for(let i=0;i+5<idx.count;i+=6){
      a.fromBufferAttribute(p,idx.getX(i));b.fromBufferAttribute(p,idx.getX(i+1));
      c.fromBufferAttribute(p,idx.getX(i+2));d.fromBufferAttribute(p,idx.getX(i+5));
      left.copy(a).add(d).multiplyScalar(.5);right.copy(b).add(c).multiplyScalar(.5);
      const width=left.distanceTo(right),count=Math.max(1,Math.round(width/.80));
      for(let n=0;n<count;n++){
        v.copy(left).lerp(right,(n+.5)/count);
        rows.push({x:v.x,y:v.y,z:v.z,width:width/count,seed:((Math.imul(rows.length+193,2654435761)>>>0)%100003)/100003});
      }
    }
  });
  if(!rows.length)return null;
  rows.sort((a,b)=>a.seed-b.seed);
  if(!renderer.gl.isSoftwareRenderer)return buildSections(renderer,model,rows);
  const geometry=renderer.supporterGeometry(false),material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,side:T.DoubleSide});
  material.userData.fanModel=true;material.userData.crowdZSign=-1;
  const sides=new T.InstancedBufferAttribute(new Float32Array(rows.length),1),seeds=new T.InstancedBufferAttribute(new Float32Array(rows.length),1);geometry.setAttribute('fanSide',sides);geometry.setAttribute('fanSeed',seeds);
  rows.forEach((f,i)=>{sides.setX(i,f.seed<.48?1:f.seed>.70?-1:0);seeds.setX(i,f.seed);});if(renderer.vfx?.crowdUniforms)enhanceCrowdMaterial(material,renderer.gl,renderer.vfx.crowdUniforms);
  const mesh=new T.InstancedMesh(geometry,material,rows.length);mesh.name='Tokyo Dome live audience';mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=false;model.add(mesh);
  const dummy=new T.Object3D();
  for(let i=0;i<rows.length;i++){
    const f=rows[i],yaw=Math.atan2(-f.x,-51-f.z);dummy.position.set(f.x+Math.sin(yaw)*.06,f.y+.04,f.z+Math.cos(yaw)*.06);dummy.rotation.set(0,yaw,0);
    dummy.scale.set(Math.min(2.1,Math.max(1.18,f.width/.48)),.85+f.seed*.23,.90);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
  return {mesh,rows,key:null};
}
export function applyTokyoCrowd(crowd,g,renderer){
  const attendance=g?.derby||g?.realBoard?1:globalThis.NightGame.crowdAttendance(g);
  if(crowd.sections)return syncSections(crowd,g,attendance,renderer);
  bindTerrace(renderer,crowd,g,attendance);
  const home=g?.teams?.home,away=g?.teams?.away,key=[home?.id,away?.id,home?.color,away?.color,attendance].join('/');
  if(crowd.key===key)return;crowd.key=key;
  const colors=[0xf6df9c,0xe9e8df,0xe18c58,0x3f485c,0xa1cce4,0xc1a7d2],col=new T.Color(),hc=new T.Color(home?.color||0xffd349),ac=new T.Color(away?.color||0x79b5dc);
  let count=0;
  for(const f of crowd.rows){
    if(f.seed>=attendance)break;
    col.setHex(colors[Math.floor(f.seed*colors.length)]);
    if(f.seed<.48)col.lerp(hc,.76);else if(f.seed>.70)col.lerp(ac,.55);
    crowd.mesh.setColorAt(count++,col);
  }
  crowd.mesh.count=count;if(crowd.mesh.instanceColor)crowd.mesh.instanceColor.needsUpdate=true;
  crowd.mesh.computeBoundingSphere();
}
export function updateTokyoDerbyCrowd(renderer,g){
  const state=instances.get(renderer);
  if(!state?.model?.visible||state.model.name!==labels.get(renderer.parkKey))return;
  if(!g){renderer.realAudience=null;if(state.model.derbyCrowd)state.model.derbyCrowd.mesh.visible=false;delete renderer.canvas.dataset.spectatorModel;return;}
  state.model.derbyCrowd||=tokyoDerbyCrowd(renderer,state.model);const crowd=state.model.derbyCrowd;if(!crowd)return;
  renderer.realAudience=crowd;
  crowd.mesh.visible=true;applyTokyoCrowd(crowd,g,renderer);
  if(renderer.canvas.dataset.spectatorModel===renderer.parkKey+'-real'&&renderer.canvas.dataset.spectators===String(crowd.mesh.count))return;
  renderer.canvas.dataset.spectators=String(crowd.mesh.count);
  renderer.canvas.dataset.crowdCapacity=String(crowd.rows.length);
  renderer.canvas.dataset.crowdOccupied=String(crowd.mesh.count);
  renderer.canvas.dataset.spectatorModel=renderer.parkKey+'-real';
}
