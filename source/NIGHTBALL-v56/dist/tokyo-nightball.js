import {enhanceCrowdMaterial} from './stadium-fx.js?v=383';
import { decodeTokyoDome } from './tokyo-model.js';
import * as T from './vendor/three.module.min.js';
import { venueVision } from './venue-vision.js?v=383';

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
      const response = await fetch(new URL('./assets/3d/'+id+'-real.glb'+(id==='tokyo-dome'?'?v=386':id==='belluna-dome'?'?v=387':''), import.meta.url));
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
    })().catch(error => { assets.delete(id); reportLoading({phase:'error'}); throw error; });
  }
  assets.set(id,asset);
  return asset;
}

export function rememberOriginalGround(renderer, meshes) {
  instances.set(renderer, {ground: meshes, hidden: new Map(), models: new Map(), model: null, serial: 0});
}

export function leaveTokyoDome(renderer) {
  const state = instances.get(renderer);
  if (!state) return;
  state.serial++;
  delete renderer.canvas.dataset.spectatorModel;
  if (state.model) state.model.visible = false;
  for (const [mesh, visible] of state.hidden) mesh.visible = visible;
  state.hidden.clear();
}

function attachScoreboard(renderer, model, id) {
  const board = venueVision(renderer, id).material;
  const ranges = {'Left LED wing': [0, .387], 'Live scoreboard': [.387, .613], 'Right LED wing': [.613, 1]};
  model.getObjectByName('Vision').traverse(mesh => {
    const range = mesh.isMesh && (id==='tokyo-dome' ? (ranges[mesh.name] || (/^Aux scoreboard /.test(mesh.name) && [750/2304,1557/2304])) : /^(Live scoreboard|Aux scoreboard )/.test(mesh.name) && [0,1]);
    if (!range) return;
    mesh.material = board;
    if (mesh.userData.visionMapped) return;
    mesh.userData.visionMapped = true;
    // Decoded geometries share the downloaded buffer across renderers.
    const uv = mesh.geometry.attributes.uv.clone();
    mesh.geometry.setAttribute("uv", uv);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, range[0] + (range[1]-range[0])*uv.getX(i), 1-uv.getY(i));
    }
    uv.needsUpdate = true;
  });
}

export async function showTokyoDome(renderer) {
  const state = instances.get(renderer);
  const id=renderer.parkKey;
  if (!state || !labels.has(id) || (renderer.gl.isSoftwareRenderer && !['dome','taipei-dome'].includes(id))) return {ok:true};
  const serial = state.serial;
  try {
    if (!state.models.has(id)) {
      const pending = readAsset(id)
        .then(buffer => decodeTokyoDome(buffer, renderer.gl.capabilities.getMaxAnisotropy()))
        .then(model => {
          // NIGHTBALL mirrors its scene Z axis; centre field is +Z in its local frame.
          model.scale.z = -1;
          model.visible = false;
          renderer.scene.add(model);
          model.name=labels.get(id);
          return model;
        }).catch(error => { state.models.delete(id); throw error; });
      state.models.set(id,pending);
    }
    const model = await state.models.get(id);
    if (state.serial !== serial || renderer.parkKey !== id) return;
    attachScoreboard(renderer, model, id);
    state.model=model;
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
    reportLoading({phase:'error'});
    console.warn('Stadium load failed; retry available.', error);
    return {ok:false};
  }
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
export function applyTokyoCrowd(crowd,g){
  const attendance=g?.derby||g?.realBoard?1:globalThis.NightGame.crowdAttendance(g);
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
  if(!g){if(state.model.derbyCrowd)state.model.derbyCrowd.mesh.visible=false;delete renderer.canvas.dataset.spectatorModel;return;}
  state.model.derbyCrowd||=tokyoDerbyCrowd(renderer,state.model);const crowd=state.model.derbyCrowd;if(!crowd)return;
  crowd.mesh.visible=true;applyTokyoCrowd(crowd,g);
  renderer.canvas.dataset.spectators=String(crowd.mesh.count);
  renderer.canvas.dataset.crowdCapacity=String(crowd.rows.length);
  renderer.canvas.dataset.crowdOccupied=String(crowd.mesh.count);
  renderer.canvas.dataset.spectatorModel=renderer.parkKey+'-real';
}
