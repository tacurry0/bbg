import {closePlayEnabled,closeReception,closePickup,closePresentationClock} from './close-play-state.js?v=393';
import * as RoundTrip from './7p-homer-sequence.js?v=420';
import {closeBallPlan} from './close-ball.js?v=393';
import {poseHome} from './close-home.js?v=393';
import {poseInfield} from './close-infield.js?v=393';
import {playerView,clearLite,useLite,fitLite} from './pack-player-styles.js?v=417';
import {removePortrait,stylePortrait,fitPortrait,express} from './human-portraits.js?v=398';
import {prepareGear,syncGear,poseGear,brokenGear} from './match-equipment.js?v=398';
import * as Motion391 from './match-motion.js?v=391';
import {twoBoneIK,deliveryPose,contactHandoff,humanRig,visualSeed,graphicsQuality,qualityBudget,advanceQuality,presentationGround,plantFoot,venueKind} from './visual-foundation.js?v=383';
import {fitPitchLens,pitchLens} from './pitch-camera.js?v=395';
import {guardFieldCamera,prepareFieldCamera,stabilizeFieldCamera,applyReplayCamera} from './field-camera.js?v=393';
import {CinematicRender,applyPlayerFinish,warmMatchMaterials} from './cinematic-render.js?v=398';
import './match-quality.js?v=417';
import './field-visuals.js?v=348';
import './play-feel.js?v=408';
import {BallparkLife,polishPlayer} from './ballpark-life.js?v=409';
import { syncPlateUmpire } from './bbg-plate-umpire.js?v=401';
import './match-polish.js?v=383';
import {renderVarietyStage,varietyVisionCard,drawVarietyVision} from './variety-stage.js?v=290';
import {renderRealBoard,renderBoardCeremony} from './real-board-stage.js?v=420';
import {syncYosiPose} from './yosi-model.js?v=303';
import {poseFinish} from './mascot-finish.js?v=405';
import {styleMochi,mochiExpression} from './mochi-model.js?v=405';
import {animateMomongaForm} from './momonga-model.js?v=405';
import { renderFestivalStage } from './festival-stage.js?v=279';
import { prepareKitArt, bindKitArt, uniformArtId, closeKitArt, jerseyUV, torsoGeometry, pantsTexture, capGeometry, visorGeometry, uniformTexture, helmetOrCap, contrast } from './uniform-render.js?v=419';
import { plateClip, buildCustomPark, boardPlacement, CustomParkPreview } from './custom-park3d.js?v=401';
import { prepareParkFrame, rememberOriginalGround, releaseVenueSigns, leaveTokyoDome, showTokyoDome, domeCameraLimit, updateTokyoDerbyCrowd } from './tokyo-nightball.js?v=412';
import * as T from './vendor/three.module.min.js';
import {addCrowdRow,sampleCrowdRows,crowdSeed} from './crowd-layout.js?v=375';
import { CanvasSceneRenderer } from './canvas3d.js?v=401';
import { decorateBroadcastDome, decorateTaiwanPark } from './broadcast-dome.js?v=390';
import { addReferenceBackstop, decorateOpenAirPark, OPEN_AIR_MODELS } from './open-air-parks.js?v=390';
import { decorateProStadium, proOverview } from './pro-stadiums.js?v=390';
import {startAtmosphere,attachAtmosphere,updateAtmosphere,retireAtmosphere} from './match-atmosphere.js?v=398';
import { applyParkLighting, applyMatchWeather, applyBroadcastDusk, replayLighting, gameLightingMode, usesDayLight } from './game-lighting.js?v=398';
import { paintVisible, playerPhoto, drawPanel, visionState, sceneFor } from './vision-display.js?v=412';
import { stadiumFeed, paintFeed } from './live-vision.js?v=412';
import { drawVenueVision, venueVision } from './venue-vision.js?v=390';
import { loadMatchModel } from './match-models.js?v=56';
import { buildPremiumPark, decorateChibiPlayer } from './stadium-premium.js?v=396';
import {
 createStadiumEnvMap,
 createContactShadowTexture,
 createLightBeamTexture,
 createSkyMaterial,
 enhanceGrassMaterial,
 enhanceDirtMaterial,
 enhanceCrowdMaterial,
 StadiumVFX
} from './stadium-fx.js?v=391';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const V=globalThis.NightBroadcastVisuals;
const Y=new T.Vector3(0,1,0);
const BALL_RADIUS=.078;
const BROW_HEIGHT=.077;
const posePhaseNumber=actor=>Number.isFinite(Number(actor.no))?Number(actor.no):V.hash(actor.profileId||String(actor.no))%1000;
// Only the new presentation resources use this stream. THREE's UUID creation
// must not consume a pitch, fielding decision or character-form draw.
let playerResourceSeed=visualSeed('human-presentation-v383');
function playerResources(create){const previous=Math.random;Math.random=()=>{playerResourceSeed=(Math.imul(playerResourceSeed,1664525)+1013904223)>>>0;return playerResourceSeed/4294967296;};try{return create();}finally{Math.random=previous;}}
const batGripOffset=(actor,index)=>index===(actor.batHand==='L'?1:0)
 ?actor.bunting?(actor.isMomonga?.115:actor.isMochi?.15:.185):.015
 :actor.isMomonga?-.095:-.135;
function compressionFoldGeometry(model=null,side=1){
 // Two short, curved seams share one geometry on both waist sides. They
 // follow the existing jersey's lathed surface, without replacing its map.
 const positions=[],indices=[];
 for(let row=0;row<2;row++)for(let step=0;step<=10;step++){
  const t=step/10,a=.35+t*.88,y=.555+row*.067+.012*Math.sin(Math.PI*t),radius=y<=.58?.24+(y-.48)*.15:.255+(y-.58)*.031/.14;
  for(const edge of [-1,1])positions.push(Math.sin(a)*(radius+.0045),y-.60+edge*.0035*Math.sin(Math.PI*t),Math.cos(a)*(radius*.87+.0045));
  if(step<10){const n=row*22+step*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);}
 }
 if(model){
  // The loaded first-party shirt has a fuller waist than the fallback mesh.
  // Conform the same bounded strips to its actual triangles once, including
  // the authored left/right fabric asymmetry; never float them over a guess.
  model.updateMatrixWorld(true);const ray=new T.Ray(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3();
  for(let i=0;i<positions.length;i+=3){
   ray.origin.set(0,positions[i+1]+.60,0);ray.direction.set(positions[i]*side,0,positions[i+2]).normalize();let distance=0;
   model.traverse(mesh=>{if(!mesh.isMesh||mesh.name!=='Uniform')return;const ps=mesh.geometry.attributes.position,index=mesh.geometry.index,count=index?.count||ps.count;for(let j=0;j<count;j+=3){a.fromBufferAttribute(ps,index?index.getX(j):j).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(ps,index?index.getX(j+1):j+1).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(ps,index?index.getX(j+2):j+2).applyMatrix4(mesh.matrixWorld);if(ray.intersectTriangle(a,b,c,false,hit))distance=Math.max(distance,hit.distanceTo(ray.origin));}});
   if(distance>0&&distance<.6){positions[i]=ray.direction.x*(distance+.0045)*side;positions[i+2]=ray.direction.z*(distance+.0045);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
// Visual-only base running: the official touch/advance positions remain those
// of the game engine, including the host's authoritative online state.
export function runnerRenderPose(r,bases,elapsed){
 const pos={x:r.x,y:r.y,running:!!r.running};
 if(!bases||r.out||r.scored||r.needsTag||r.blocked||r.slide&&elapsed-r.slide.time<.48)return pos;
 const n=r.progress,command=r.command??r.target??n,leg=Math.min(3,Math.floor(n)),u=n-leg;
 if(r.running&&command>n&&n>0&&n<4){
  // A runner planning the next leg starts a small outside arc on approach.
  const next=r.requestNext??command;
  if((leg>0||next>leg+1)&&u>.03&&u<.97){
   const a=bases[leg],b=bases[leg+1],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
   const center={x:bases.slice(0,4).reduce((v,p)=>v+p.x,0)/4,y:bases.slice(0,4).reduce((v,p)=>v+p.y,0)/4},mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
   if(length>0){
    const nx=-dy/length,ny=dx/length,sign=(center.x-mx)*nx+(center.y-my)*ny>0?-1:1;
    const curve=Math.sin(Math.PI*u)*(next>leg+1?1.22:.76)*sign;
    pos.x+=nx*curve;pos.y+=ny*curve;
   }
  }
 }
 if(r.batter&&Math.abs(n-1)<.001&&command===1&&!r.requestNext&&r.touchedAt?.[1]!=null){
  const age=elapsed-r.touchedAt[1];
  if(age>=0&&age<.80){
   const a=bases[0],b=bases[1],length=Math.hypot(b.x-a.x,b.y-a.y)||1;
   const overrun=clamp(r.speed/7.45,.80,1.22)*2.35;
   const stride=age<.40?overrun*Math.sin(age/.40*Math.PI/2):overrun*(1-NightMatchQuality.ease((age-.40)/.40));
   pos.x+=(b.x-a.x)/length*stride;pos.y+=(b.y-a.y)/length*stride;pos.running=age<.65;
  }
 }
 // Keep the official bag touch fixed; brake and settle visually on arrival.
 const touched=Math.round(n),age=elapsed-(r.touchedAt?.[touched]??-10);
 if(!r.running&&touched>=2&&touched<4&&Math.abs(n-touched)<.001&&age>=0&&age<.21)pos.running=age<.10;
 return pos;
}
const FENCE_SEGMENTS=96;
const FLOODLIGHT_ANGLES=[-1.08,-.72,-.24,.24,.72,1.08];
const GRASS_PALETTES={
 outdoor:['#9dbf84','#84af76','#8bb780'],
 dome:['#86b4a2','#649286','#80aa98'],
 school:['#b3c28a','#9bab78','#a5b57b'],
 broadcast:['#a2b97a','#869f60','#9caf70']
};
const VENUE_VISION_PARKS=new Set(['tokyo-dome','dome','taipei-dome',...Object.keys(OPEN_AIR_MODELS)]);
const OVERVIEW_FRAMES={
 'tokyo-dome':{height:27,behind:42,target:54,portrait:73,landscape:60},
 'taipei-dome':{height:30,behind:43,target:53,portrait:74,landscape:64},
 dome:{height:21.8,behind:37,target:52,portrait:68,landscape:60},
 sky:{height:25.2,behind:39,target:51,portrait:72,landscape:60},
 harbor:{height:22.1,behind:46,target:53,portrait:76,landscape:60,minHorizontal:63},
 river:{height:25.8,behind:45,target:52,portrait:76,landscape:60,minHorizontal:63},
 toyama:{height:23.2,behind:47,target:51,portrait:75,landscape:60,minHorizontal:63}
};
const DEFAULT_OVERVIEW={height:21.4,behind:36.5,target:51,portrait:68,landscape:60};
const skinColors=[0xd3a383,0xba896a,0xe0ae8d,0xb78367];
const motionReduced=()=>!!globalThis.nightSettings?.reduceMotion||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export class StadiumRenderer {
 constructor(canvas,hero=false){
  this.canvas=canvas;this.hero=hero;this.width=0;this.height=0;this.lastTime=0;this.fieldMode=false;this.parkKey='';
  try{this.gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch{this.gl=new CanvasSceneRenderer({canvas});}
  this.canvas.dataset.graphics=this.gl.isSoftwareRenderer?'canvas-3d':'webgl-3d';
  this.graphicsRatio=Math.min(devicePixelRatio||1,hero?1.25:1.65);this.gl.setPixelRatio(this.graphicsRatio);this.gl.outputColorSpace=T.SRGBColorSpace;
  this.gl.toneMapping=T.ACESFilmicToneMapping;this.gl.toneMappingExposure=1.10;this.gl.shadowMap.enabled=!hero;this.gl.shadowMap.type=T.PCFSoftShadowMap;
  this.scene=new T.Scene();this.scene.scale.z=-1;this.scene.background=new T.Color(0x081326);this.scene.fog=new T.FogExp2(0x0c1b31,.0036);
  this.envMap=createStadiumEnvMap(this.gl);if(this.envMap)this.scene.environment=this.envMap;
  this.camera=new T.PerspectiveCamera(hero?52:44,1,.8,750);this.raycaster=new T.Raycaster();this.aimPlane=new T.Plane(new T.Vector3(0,0,1),.6);
  this.skyLight=new T.HemisphereLight(0xd7e9ff,0x4d6b47,1.65);this.scene.add(this.skyLight);
  const key=this.keyLight=new T.DirectionalLight(0xfff1d6,3.35);key.position.set(-27,55,-20);key.castShadow=!hero;
  const shadowRes=hero?512:2048;key.shadow.mapSize.set(shadowRes,shadowRes);Object.assign(key.shadow.camera,{left:-34,right:34,top:44,bottom:-22,near:1,far:145});key.shadow.normalBias=.045;key.shadow.bias=-.00035;this.scene.add(key);this.scene.add(key.target);
  const fill=this.fillLight=new T.DirectionalLight(0xbadfff,1.18);fill.position.set(32,30,55);this.scene.add(fill);
  this.rimLight=new T.DirectionalLight(0x94d0ff,1.10);this.rimLight.position.set(0,32,96);this.scene.add(this.rimLight);
  this.clubImages=new Map();this.clubImageReady=new Map();
  this.cameraFocus=new T.Vector3();this.fieldPosition=new T.Vector3();this.fieldFocus=new T.Vector3();
  this.materials=new Map();this.geometries={sphere:new T.SphereGeometry(1,32,24),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};
  this.contactShadowTex=this.gl.isSoftwareRenderer?null:createContactShadowTexture();
  this.vfx=new StadiumVFX(this);this.life=new BallparkLife(this);this.cinematic=new CinematicRender(this);
  this.makeSky();
  const groundStart = this.scene.children.length;
  this.makeGround();
  rememberOriginalGround(this, this.scene.children.slice(groundStart));
  this.makeStadium();
  this.pitcher=this.makePlayer('pitcher','away',18);this.batter=this.makePlayer('batter','home',8);this.catcher=this.makePlayer('catcher','away',2);
  this.fielders=Array.from({length:9},(_,i)=>this.makePlayer('fielder','away',i+1));this.runners=Array.from({length:4},(_,i)=>this.makePlayer('runner','home',i+1));
  this.players=[this.pitcher,this.batter,this.catcher,...this.fielders,...this.runners];
  for(const player of this.players){decorateChibiPlayer(this,player);this.stylePlayer(player,player.team,player.no);}
  this.uniformReady=this.loadUniforms();
  this.ball=new T.Group();this.ball.userData.dynamic=true;
  const leather=this.mesh(new T.SphereGeometry(BALL_RADIUS,20,14),this.mat('ball',0xfffdf7,.42,.02),this.ball);leather.castShadow=true;leather.material.emissive.setHex(0xe9e7dd);leather.material.emissiveIntensity=.23;leather.material.fog=false;
  const stitches=[];
  for(const turn of [0,Math.PI]){
   const points=[];
   for(let i=0;i<=28;i++){
    const a=-1.3+i/28*2.6;
    points.push(new T.Vector3(Math.cos(a)*.057,Math.sin(a)*.066,.042).setLength(BALL_RADIUS+.001).applyAxisAngle(Y,turn));
   }
   this.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),28,.0023,4,false),this.mat('seam',0x9c302b,.68),this.ball);
   if(!this.gl.isSoftwareRenderer)for(let i=2;i<points.length-1;i+=2){const at=points[i],tangent=points[i+1].clone().sub(points[i-1]).normalize(),normal=at.clone().normalize(),cross=new T.Vector3().crossVectors(normal,tangent).normalize();for(const sign of [-1,1])stitches.push({at:at.clone().addScaledVector(cross,sign*.004),dir:cross.clone().addScaledVector(tangent,sign*.45).normalize()});}
  }
  if(stitches.length){const mesh=new T.InstancedMesh(new T.CapsuleGeometry(.00125,.006,2,4),this.mat('ball-stitch',0xa42b29,.72),stitches.length),o=new T.Object3D();stitches.forEach(({at,dir},i)=>{o.position.copy(at).setLength(BALL_RADIUS+.002);o.quaternion.setFromUnitVectors(Y,dir);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.name='ball-seam-stitches';mesh.castShadow=false;this.ball.add(mesh);}
  this.pitchSpinAxis=new T.Vector3();
  this.scene.add(this.ball);
  this.ballHalo=new T.Sprite(new T.SpriteMaterial({map:this.glowTexture(),color:0xffffda,transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending,fog:false}));this.ballHalo.scale.set(.48,.48,1);this.ballHalo.userData.dynamic=true;this.scene.add(this.ballHalo);
  this.ballShadow=this.contactShadowTex
   ?this.mesh(new T.PlaneGeometry(.46,.46),new T.MeshBasicMaterial({map:this.contactShadowTex,transparent:true,opacity:.72,depthWrite:false}))
   :this.mesh(new T.CircleGeometry(.17,24),new T.MeshBasicMaterial({color:0x041a13,transparent:true,opacity:.38,depthWrite:false}));
  this.ballShadow.userData.dynamic=true;this.ballShadow.rotation.x=-Math.PI/2;
  const trailG=new T.BufferGeometry();trailG.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(42),3));this.trail=new T.Line(trailG,new T.LineBasicMaterial({color:0xffe8ad,transparent:true,opacity:.5}));this.trail.userData.dynamic=true;this.scene.add(this.trail);
  this.landing=this.mesh(new T.RingGeometry(.64,.78,48),new T.MeshBasicMaterial({color:0xffe147,transparent:true,opacity:.92,side:T.DoubleSide,depthWrite:false}));this.landing.userData.dynamic=true;this.landing.rotation.x=-Math.PI/2;
  this.landingInner=this.mesh(new T.RingGeometry(.44,.50,48),new T.MeshBasicMaterial({color:0xfffef1,transparent:true,opacity:.94,side:T.DoubleSide,depthWrite:false}));this.landingInner.userData.dynamic=true;this.landingInner.rotation.x=-Math.PI/2;
  // Ground geometry is depth tested against actors, unlike the HUD.
  for(const m of [this.landing,this.landingInner,this.ballShadow]){m.userData.fieldGroundMarker=true;m.material.depthTest=true;m.material.polygonOffset=true;m.material.polygonOffsetFactor=-2;m.material.polygonOffsetUnits=-2;}
  this.fieldMarkers=Array.from({length:6},()=>{const m=this.mesh(new T.RingGeometry(.76,.98,40),new T.MeshBasicMaterial({color:0xb4f4ff,transparent:true,opacity:.88,side:T.DoubleSide,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-Math.PI/2;m.userData.dynamic=true;m.userData.fieldGroundMarker=true;m.visible=false;return m;});
  if(!hero){this.hud=document.createElement('canvas');this.hud.className='stadium-hud';this.hud.setAttribute('aria-hidden','true');canvas.parentElement.appendChild(this.hud);this.ctx=this.hud.getContext('2d');}
  this.resetCamera();this.resize();this.setGraphicsQuality(globalThis.nightSettings?.graphicsQuality);
  this.foleyContacts=[];
  this._contextLost=event=>{
   event?.preventDefault();this.qualityState=null;this.canvas.dataset.graphicsState='recovering';
   // Keep the running game and input clock; only substitute the drawing surface.
   if(this.hud&&globalThis.NightRenderer&&!this._lossView){
    this._lossView=new globalThis.NightRenderer(this.hud);
    if(this._renderGame?.park)this._lossView.prepareMatch(this._renderGame);
   }
  };
  this._contextRestored=()=>{
   if(this._lossView){this._lossView.releaseVenueSigns();this._lossView=null;this.width=0;this.resize();}
   this.qualityState=null;this.cinematic?.dispose?.();this.cinematic=new CinematicRender(this);this.setGraphicsQuality(this.graphicsQuality,true);delete this.canvas.dataset.graphicsState;};
  canvas.addEventListener?.('webglcontextlost',this._contextLost);canvas.addEventListener?.('webglcontextrestored',this._contextRestored);
 }
 mat(key,color,roughness=.75,metalness=0){if(!this.materials.has(key))this.materials.set(key,new T.MeshStandardMaterial({color,roughness,metalness}));return this.materials.get(key);}
 mesh(geometry,material,parent=this.scene){const m=new T.Mesh(geometry,material);parent.add(m);return m;}
 ellipsoid(parent,scale,pos,material,low=false){const m=this.mesh(low?this.geometries.lowSphere:this.geometries.sphere,material,parent);m.scale.set(...scale);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;return m;}
 box(parent,scale,pos,mat){const m=this.mesh(this.geometries.box,mat,parent);m.scale.set(...scale);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;return m;}
 limb(parent,a,b,r,mat){const m=this.mesh(this.geometries.cylinder,mat,parent);this.moveLimb(m,a,b,r);m.castShadow=true;return m;}
 moveLimb(mesh,a,b,r=.07){if(!mesh||![...a,...b,r].every(Number.isFinite))return;const aa=new T.Vector3(...a),bb=new T.Vector3(...b),d=bb.clone().sub(aa),length=d.length();mesh.position.copy(aa.add(bb).multiplyScalar(.5));if(length>.00001)mesh.quaternion.setFromUnitVectors(Y,d.divideScalar(length));else mesh.quaternion.identity();mesh.scale.set(r,Math.max(.001,length),r);}
 glowTexture(){if(this._glow)return this._glow;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'#ffffff');g.addColorStop(.16,'#fff9d1aa');g.addColorStop(.45,'#ffffba22');g.addColorStop(1,'#ffffb000');x.fillStyle=g;x.fillRect(0,0,128,128);return this._glow=new T.CanvasTexture(c);}
 noiseTexture(kind,surface='outdoor'){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');const [base,dark,light]=GRASS_PALETTES[surface];x.fillStyle=kind==='grass'?base:surface==='broadcast'?'#c79878':'#bd825e';x.fillRect(0,0,512,512);
  if(kind==='grass')for(let i=0;i<16;i++){x.fillStyle=i%2?dark:light;x.fillRect(i*32,0,32,512);}
  for(let i=0;i<18000;i++){const k=(i*7919)%512,j=(i*3571+Math.floor(i/512)*31)%512;x.fillStyle=i%2?'#ffffff22':'#09150524';x.fillRect(k,j,1+(i%2),kind==='grass'?4:1);}
  const tex=new T.CanvasTexture(c);tex.userData.kind=kind;tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(kind==='grass'?3:1,kind==='grass'?3:1);tex.anisotropy=Math.min(8,this.gl.capabilities.getMaxAnisotropy());return tex;}
 fixtureTexture(kind){
  this.fixtureTextures??=new Map();if(this.fixtureTextures.has(kind))return this.fixtureTextures.get(kind);
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle=kind==='base'?'#f6f0df':'#f4efda';x.fillRect(0,0,128,128);
  for(let i=0;i<350;i++){const seed=visualSeed(kind+'/'+i),px=seed%128,py=(seed>>>8)%128;x.fillStyle=i%4?'#a0927626':'#fffdf744';x.fillRect(px,py,1+(i%3),1);}
  if(kind==='base'){x.strokeStyle='#bdb7a454';x.lineWidth=2;x.strokeRect(7,7,114,114);for(let i=11;i<119;i+=7){x.fillStyle='#938d7d55';x.fillRect(i,7,3,1);x.fillRect(i,120,3,1);x.fillRect(7,i,1,3);x.fillRect(120,i,1,3);}const shade=x.createLinearGradient(0,0,128,128);shade.addColorStop(0,'#ffffff00');shade.addColorStop(1,'#9a765c25');x.fillStyle=shade;x.fillRect(0,0,128,128);}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,this.gl.capabilities.getMaxAnisotropy());this.fixtureTextures.set(kind,tex);return tex;
 }
 flatShape(points,mat,y=.04){const shape=new T.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const m=this.mesh(new T.ShapeGeometry(shape),mat);m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;return m;}
 chalk(points,r=.04,color=0xf4efda){return this.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(2,points.length*2),r,5,false),this.mat('chalk'+color,color));}
 makeSky(){
  if(this.gl.isSoftwareRenderer)return;
  this.sky=this.mesh(new T.SphereGeometry(295,32,20),createSkyMaterial());
  this.sky.position.z=55;
  this.sky.renderOrder=-100;
 }
 makeGround(){
  const grass=new T.MeshStandardMaterial({map:this.noiseTexture('grass'),roughness:.88});const ground=this.ground=this.mesh(new T.PlaneGeometry(420,420),grass);ground.rotation.x=-Math.PI/2;ground.position.z=55;ground.receiveShadow=true;
  if(this.gl.isSoftwareRenderer){
   this.mowing=new T.MeshBasicMaterial({color:0x152a17,opacity:.20,transparent:true,depthWrite:false,side:T.DoubleSide});
   for(let x=-205;x<205;x+=19)this.flatShape([[x-26,-154],[x-18,-154],[x+44,264],[x+36,264]],this.mowing,.005);
  }

  const dirt=new T.MeshStandardMaterial({map:this.noiseTexture('dirt'),color:0xd8b18c,roughness:.94});this.dirt=dirt;this.grassMaterial=grass;
  this.grassUniforms=enhanceGrassMaterial(grass,this.gl);
  this.dirtUniforms=enhanceDirtMaterial(dirt,this.gl);
  const skin=[[0,-1.8],[25,24]];
  for(let i=0;i<=36;i++){
   const a=Math.PI*.20+i/36*Math.PI*.60;
   skin.push([Math.cos(a)*29,18.4+Math.sin(a)*27.8]);
  }
  skin.push([-25,24]);
  this.infieldSkin=[
   this.flatShape(skin,dirt),
   this.flatShape([[0,3.6],[15.5,19.4],[0,34.6],[-15.5,19.4]],grass,.075)
  ];
  this.tokyoCutouts=[[0,-.1,4.45],[19.4,19.4,3.1],[0,38.8,3.35],[-19.4,19.4,3.1]].map(([x,z,radius])=>{
   const cutout=this.mesh(new T.CircleGeometry(radius,48),dirt);
   cutout.rotation.x=-Math.PI/2;cutout.position.set(x,.032,z);cutout.receiveShadow=true;
   return cutout;
  });
  const mound=this.mesh(new T.CylinderGeometry(2.7,2.98,.19,48),dirt);mound.position.set(0,.07,18.4);mound.receiveShadow=true;
  for(const [x,z,width,depth,angle] of [[-1.66,-.23,1.5,2.25,-.04],[1.66,-.23,1.5,2.25,.04],[0,18.02,2.55,1.25,0]]){
   const worn=this.mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x9e6945,transparent:true,opacity:.26,depthWrite:false}));
   worn.position.set(x,z>10?.168:.061,z);worn.rotation.set(-Math.PI/2,0,angle);worn.scale.set(width/2,depth/2,1);
  }
  const homeCircle=this.mesh(new T.CircleGeometry(3.65,48),dirt);homeCircle.rotation.x=-Math.PI/2;homeCircle.position.set(0,.03,-.1);homeCircle.receiveShadow=true;this.infieldSkin.push(homeCircle);
  const white=this.mat('base',0xfff7e6,.78),baseTrim=this.mat('baseTrim',0x1d252b,.85);
  const basePadMat=this.mat('stitchedBase',0xffffff,.89);basePadMat.map=this.fixtureTexture('base');
  const baseShape=new T.Shape();baseShape.moveTo(-.26,-.26);baseShape.lineTo(.26,-.26);baseShape.lineTo(.26,.26);baseShape.lineTo(-.26,.26);baseShape.closePath();
  this.basePadGeometry=new T.ExtrudeGeometry(baseShape,{depth:.07,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.02,bevelThickness:.02});this.basePadGeometry.translate(0,0,-.035);this.basePadGeometry.rotateX(Math.PI/2);
  this.basePads=[];
  for(const [bx,bz] of [[19.4,19.4],[0,38.8],[-19.4,19.4]]){
   const pad=this.mesh(this.basePadGeometry,basePadMat);pad.position.set(bx,.095,bz);pad.castShadow=pad.receiveShadow=true;pad.rotation.y=Math.PI/4;
   const rim=this.box(this.scene,[.61,.04,.61],[bx,.052,bz],baseTrim);rim.rotation.y=Math.PI/4;this.basePads.push([pad,rim]);
  }
  this.varietyDirt=this.mesh(new T.CircleGeometry(3.1,48),dirt);this.varietyDirt.rotation.x=-Math.PI/2;this.varietyDirt.position.set(38.8,.18,38.8);this.varietyDirt.visible=false;
  this.varietyPath=this.box(this.scene,[38.8,.025,1.5],[19.4,.19,38.8],dirt);this.varietyPath.visible=false;
  this.box(this.scene,[.64,.04,.16],[0,.182,18.4],white);
  const plateRim=this.flatShape([[-.27,.27],[.27,.27],[.27,-.01],[0,-.285],[-.27,-.01]],baseTrim,.084);plateRim.scale.setScalar(2.2);
  this.homePlate=this.flatShape([[-.25,.25],[.25,.25],[.25,0],[0,-.26],[-.25,0]],white,.09);this.homePlate.scale.setScalar(2.2);
  const chalkMat=this.mat('texturedChalk',0xffffff,.98);chalkMat.map=this.fixtureTexture('chalk');
  this.foulLines=[-1,1].map(sign=>this.mesh(this.geometries.box,chalkMat));
  this.foulLineEdges=[-1,1].map(()=>this.mesh(this.geometries.box,this.mat('faceLineEdge',0x404b61,.9)));
  for(const sign of [-1,1]){
   const x=sign*1.65;
   for(const z of [-1.2,.5])this.box(this.scene,[.86,.012,.042],[x,.082,z],white);
   for(const edge of [-.43,.43])this.box(this.scene,[.042,.012,1.72],[x+edge,.082,-.35],white);
   // On-deck circles & coach's boxes
   const od=this.mesh(new T.RingGeometry(.88,1.02,32),white);od.rotation.x=-Math.PI/2;od.position.set(sign*7.4,.045,-3.6);
   const odInner=this.mesh(new T.CircleGeometry(.88,32),this.mat('ondeckMat'+sign,sign>0?0x1f4f46:0x6b352c,.9));odInner.rotation.x=-Math.PI/2;odInner.position.set(sign*7.4,.042,-3.6);
   const cb=this.box(this.scene,[.05,.012,3.4],[sign*22.2,.045,15.8],white);cb.rotation.y=sign*Math.PI/4;
  }
  // Catcher's box chalk
  for(const side of [-.62,.62])this.box(this.scene,[.038,.012,1.25],[side,.081,-1.82],white);
  this.box(this.scene,[1.28,.012,.038],[0,.081,-2.44],white);
 }
 arcRibbon(r1,r2,y1,y2,mat,a1=-1.34,a2=1.34){const ps=[],ns=[],uv=[],ids=[],segments=Math.max(6,Math.ceil((a2-a1)*12));for(let i=0;i<=segments;i++){const a=a1+(a2-a1)*i/segments;for(const [r,y]of [[r1,y1],[r2,y2]]){ps.push(Math.sin(a)*r,y,Math.cos(a)*r);ns.push(0,1,0);uv.push(i/segments,y);}if(i<segments){const j=i*2;ids.push(j,j+1,j+2,j+1,j+3,j+2);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return this.mesh(g,mat);}
 makeStadium(){
  this.lights=[];this.lightGlows=[];this.lightBeams=[];
  const steel=this.mat('steel',0x758a93,.36,.55);
  const beamTex=this.gl.isSoftwareRenderer?null:createLightBeamTexture();
  const beamMat=beamTex?new T.MeshBasicMaterial({map:beamTex,transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}):null;
  const bulbMat=this.bulbMat=new T.MeshBasicMaterial({color:0xfff9e2,fog:false});
  for(const a of FLOODLIGHT_ANGLES){
   const root=new T.Group();root.position.set(Math.sin(a)*140,0,Math.cos(a)*140);root.rotation.y=a;this.scene.add(root);this.lights.push(root);
   const pole=this.box(root,[.62,31,.62],[0,15.5,0],steel);pole.castShadow=false;
   const secondPole=this.box(root,[.62,31,.62],[2.30,15.5,0],steel);
   secondPole.castShadow=false;secondPole.visible=false;
   root.userData.pole=pole;root.userData.secondPole=secondPole;
   const arm=this.box(root,[2.2,.35,1.2],[0,28.5,0],steel);arm.castShadow=false;
   const housing=this.box(root,[9.0,4.5,.75],[0,31,0],this.mat('lightHousing',0x3d525c,.42,.48));housing.castShadow=false;
   const bulb=new T.InstancedMesh(new T.SphereGeometry(.28,6,4),bulbMat,32);const o=new T.Object3D();for(let i=0;i<32;i++){o.position.set((i%8-3.5)*1.04,29.6+Math.floor(i/8)*.96,-.52);o.updateMatrix();bulb.setMatrixAt(i,o.matrix);}root.add(bulb);
   const glow=new T.Sprite(new T.SpriteMaterial({map:this.glowTexture(),color:0xffe9ba,transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
   glow.position.set(0,31,-.7);glow.scale.set(22,13,1);root.add(glow);this.lightGlows.push(glow);
   if(beamMat){
    const beam=this.mesh(new T.PlaneGeometry(24,38),beamMat,root);
    beam.position.set(0,17.2,-11.5);beam.rotation.x=-.55;beam.renderOrder=5;
    this.lightBeams.push(beam);
   }
  }
  const board=this.board=new T.Group();this.scene.add(board);
  this.box(board,[30.6,14.6,1.3],[0,0,.05],this.mat('boardTrim',0x182b38,.36,.52));
  this.box(board,[31.2,.55,1.8],[0,7.4,-.25],this.mat('boardHood',0x2c4657,.38,.48));
  this.boardPillars=[this.box(board,[.95,18,.95],[-9.6,-15.8,.2],steel),this.box(board,[.95,18,.95],[9.6,-15.8,.2],steel)];
  this.boardCanvas=document.createElement('canvas');this.boardCanvas.width=1024;this.boardCanvas.height=448;this.boardTexture=new T.CanvasTexture(this.boardCanvas);this.boardTexture.colorSpace=T.SRGBColorSpace;
  const face=this.mesh(new T.PlaneGeometry(28.4,12.4),new T.MeshBasicMaterial({map:this.boardTexture,fog:false}),board);face.renderOrder=50;face.rotation.y=Math.PI;face.scale.x=-1;face.position.z=-.72;
  board.traverse(m=>{if(m.isMesh)m.castShadow=false;});
  this.drawBoard(null);
  this.wallGroup=new T.Group();this.scene.add(this.wallGroup);this.parkDecor=new T.Group();this.scene.add(this.parkDecor);
  // The home screen has no park. prepareMatch or a 3D preview selects one.
 }
 setPark(park,selection='auto'){
  const mode=gameLightingMode(park.customSpec?.daylight&&park.customSpec.daylight!=='auto'?park.customSpec.daylight:selection);
  // A custom park keeps its id when edited, so the fence signature must
  // join the cache key or an edited park would keep its old 3D wall.
  const parkSig=park.customSpec?JSON.stringify(park.customSpec):[park.left,park.leftCenter,park.center,park.rightCenter,park.right,park.wallHeight].join('/');
  if(this.parkKey===park.id&&this.parkSig===parkSig){
   if(this.lightingMode!==mode)applyParkLighting(this,park,mode);
   return;
  }
  retireAtmosphere(this);
  leaveTokyoDome(this);
  this.parkKey=park.id;this.parkSig=parkSig;this.centerPitchPose=null;this.presentationPark=park;this.canvas.dataset.venueKind=venueKind(park);this.duskState=null;
  if(this.grassUniforms){
   const left=park.left??park.corner,right=park.right??park.corner;
   this.grassUniforms.uFenceAnchors.value.set(left,park.leftCenter??(left+park.center)/2,park.center,park.rightCenter??(right+park.center)/2);
   this.grassUniforms.uFenceRight.value=right;
   this.grassUniforms.uStraightFence.value=park.straightFence?1:0;
   this.grassUniforms.uIsSchool.value=park.school?1:0;
   if(this.grassUniforms.uArtificial)this.grassUniforms.uArtificial.value=globalThis.NightGame?.fieldSurface?.(park,0,70)==='artificial'?1:0;
   this.grassUniforms.uIsDome.value=(park.theme==='dome'||park.id==='tokyo-dome')?1:0;
   this.grassUniforms.uConcourseColor.value.setHex(park.school?0x586552:park.id==='tokyo-dome'?0x1c2c3d:0x16222f);
   this.grassUniforms.uVenueMow.value.set(...(park.mowing??[0,1]));
  }
  this.decoratePark(park);this.prepareSupporters(!!this.derbyCrowdWanted);for(const m of this.wallGroup.children){if(m.geometry&&!Object.values(this.geometries).includes(m.geometry))m.geometry.dispose();if(m.userData.parkMarker){m.material.map.dispose();m.material.dispose();}}this.wallGroup.clear();
  const wall=[],seams=[],rail=[],track=[],trackEdge=[],pts=[];
  const trackWidth=park.trackWidth??4.15;
  const colorKey=park.id;
  if(park.custom)for(const k of ['wall','padSeam','rail','warningTrack','warningEdge']){const m=this.materials.get(colorKey+k);if(m){m.dispose();this.materials.delete(colorKey+k);}}
  const quad=(out,a,b,c,d)=>out.push(...a,...b,...c,...c,...b,...d);
  for(const [i,sign] of [-1,1].entries()){
   const line=this.foulLines[i],length=NightPlayers.wallDistance(park,sign*Math.PI/4)-.25;
   line.rotation.y=sign*Math.PI/4;
   line.position.set(sign*length/Math.sqrt(8),.068,length/Math.sqrt(8));
   line.scale.set(.07,.014,length);
   const edge=this.foulLineEdges[i];edge.visible=globalThis.NightStadium?.faceArt(park);edge.rotation.copy(line.rotation);edge.position.copy(line.position);edge.position.y=.053;edge.scale.set(.22,.012,length);
  }
  for(let i=0;i<=FENCE_SEGMENTS;i++){const angle=-Math.PI/4+i/FENCE_SEGMENTS*Math.PI/2,r=NightPlayers.wallDistance(park,angle);pts.push({x:Math.sin(angle)*r,z:Math.cos(angle)*r,r,h:NightPlayers.fenceHeight(park,angle)});}
  for(let i=0;i<FENCE_SEGMENTS;i++){
   const a=pts[i],b=pts[i+1],innerA=(a.r-trackWidth)/a.r,innerB=(b.r-trackWidth)/b.r;
   quad(wall,[a.x,0,a.z],[a.x,a.h,a.z],[b.x,0,b.z],[b.x,b.h,b.z]);
   if(i%2===0){
    const inset=1-.035/a.r,dx=(b.x-a.x)*.039,dz=(b.z-a.z)*.039,x=a.x*inset,z=a.z*inset;
    quad(seams,[x,.08,z],[x,a.h-.13,z],[x+dx,.08,z+dz],[x+dx,a.h-.13,z+dz]);
   }
   quad(rail,[a.x*.997,a.h+.1,a.z*.997],[a.x*1.003,a.h+.1,a.z*1.003],
    [b.x*.997,b.h+.1,b.z*.997],[b.x*1.003,b.h+.1,b.z*1.003]);
   quad(track,[a.x,.015,a.z],[a.x*innerA,.015,a.z*innerA],[b.x,.015,b.z],[b.x*innerB,.015,b.z*innerB]);
   const edgeA=innerA+.11/a.r,edgeB=innerB+.11/b.r;
   quad(trackEdge,[a.x*edgeA,.024,a.z*edgeA],[a.x*innerA,.024,a.z*innerA],
    [b.x*edgeB,.024,b.z*edgeB],[b.x*innerB,.024,b.z*innerB]);
  }
  const make=(positions,mat)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();mat.side=T.DoubleSide;const mesh=this.mesh(geo,mat,this.wallGroup);mesh.receiveShadow=true;};
  const finish=park.customSpec?.ultra?.finish;
  const pads=this.mat(colorKey+'wall',park.wall,finish==='metal'?.35:finish==='concrete'?1:.66,finish==='metal'?.45:0);
  make(wall,pads);
  const tokyo=park.id==='tokyo-dome';
  const tianmu=park.id==='brick',taipei=park.id==='taipei-dome';
  if(finish!=='concrete')make(seams,this.mat(colorKey+'padSeam',new T.Color(park.wall).multiplyScalar(.62).getHex(),.92));
  const railMat=this.mat(colorKey+'rail',park.rail,.48,.18),capCurve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p.x,p.h+.075,p.z)));
  const wallCap=this.mesh(new T.TubeGeometry(capCurve,FENCE_SEGMENTS,.085,5,false),railMat,this.wallGroup);wallCap.name='padded-wall-rounded-top';wallCap.receiveShadow=true;
  const trackColor=park.track??(tokyo?0x3c6247:tianmu?0x9c534c:taipei?0xc67543:0xa77959);
  const edgeColor=park.track?new T.Color(trackColor).multiplyScalar(1.21).getHex():tokyo?0x65825e:tianmu?0xa75951:0xcba684;
  make(track,this.mat(colorKey+'warningTrack',trackColor,.96));
  make(trackEdge,this.mat(colorKey+'warningEdge',edgeColor,.92));
  for(const [i,point] of pts.entries()){
   if(i%(FENCE_SEGMENTS/(park.custom?8:4))===0){
    const panel=this.distancePanel(Math.round(point.r),park.id+'-'+i,!park.alleysVerified&&i%(FENCE_SEGMENTS/2)!==0);
    panel.position.set(point.x*.992,point.h*.56,point.z*.992);
    if(park.customSpec?.ultra)panel.scale.y=Math.min(1,point.h*.83/1.75);
    const prev=pts[Math.max(0,i-1)],next=pts[Math.min(FENCE_SEGMENTS,i+1)];
    panel.rotation.y=Math.atan2(prev.z-next.z,next.x-prev.x);
    this.wallGroup.add(panel);
   }
  }
  const poleMat=this.mat('foulPole',0xf6cf46,.38,.28),screenMat=this.mat('foulScreen',0xe8bf38,.55,.2);
  for(const [idx,point] of [pts[0],pts.at(-1)].entries()){
   const sign=idx===0?-1:1;
   this.box(this.wallGroup,[.20,14.5,.20],[point.x,7.25,point.z],poleMat).name='foul pole';
   const wing=this.box(this.wallGroup,[.46,10.5,.04],[point.x-sign*.24,9.0,point.z+sign*.24],screenMat);
   wing.rotation.y=sign*Math.PI/4;
  }
  if(!park.custom&&!park.pro&&!VENUE_VISION_PARKS.has(park.id))buildPremiumPark(this,park);
  applyParkLighting(this,park,mode);
  this.parkReady=showTokyoDome(this);
 }
 makeVisionActor(role){
  const actor=this.makePlayer(role,'home',1);
  decorateChibiPlayer(this,actor);
  actor.root.removeFromParent();actor.shadow.removeFromParent();
  if(this.uniformModel)this.attachUniformModel(actor,this.uniformModel);
  return actor;
 }
 visionPhoto(g,side,who){return playerPhoto(this,g,side,who);}
 loadClubLogo(club){
  if(!club?.logo||typeof Image!=='function')return null;
  const existing=this.clubImages.get(club.id);if(existing)return existing;
  const img=new Image(),url=club.logo.endsWith('monkeys.png')?'./assets/clubs/monkeys-thumb-v383.webp':club.logo;
  this.clubImages.set(club.id,img);
  const ready=new Promise(resolve=>{let fallback=false;img.onload=()=>{this.boardKey=null;this.visionRevision=(this.visionRevision||0)+1;resolve(true);};img.onerror=()=>{if(!fallback&&url!==club.logo){fallback=true;img.src=club.logo;return;}this.clubImages.delete(club.id);this.clubImageReady.delete(club.id);resolve(false);};});
  this.clubImageReady.set(club.id,ready);img.src=url;return img;
 }
 releaseVenueSigns(){this._lossView?.releaseVenueSigns();releaseVenueSigns(this);}
 async prepareMatch(g,retry=false){
  prepareKitArt(this,g);
  const serial=this._prepareWarmSerial=(this._prepareWarmSerial||0)+1;
  for(const club of Object.values(g.teams||{}))this.loadClubLogo(club);
  // A failed optional real model must not prevent the next ordinary match.
  if(retry||this.canvas.dataset.stadiumAsset==='fallback')this.parkKey=null;
  delete this.canvas.dataset.stadiumAsset;
  this.setPark(g.park,window.nightSettings?.gameLighting);
  // Fetch in parallel; artwork cannot block a pitch or the match loading UI.
  globalThis.BbgRealAds?.select(this,g.park,true);
  const gearReady=prepareGear(this,g);
  const atmosphere=startAtmosphere(this,g);
  const status=await this.parkReady;
  await gearReady;
  if(serial!==this._prepareWarmSerial)return;
  if(status?.ok===false){
   // The current park's generic walls, ground and decoration were already
   // built by setPark. Keep those, including the selected park's dimensions.
   // Also clear a partially attached model, without applying it to a new game.
   leaveTokyoDome(this,true);
   if(this.canvas.dataset.parkModel?.endsWith('-real'))delete this.canvas.dataset.parkModel;
   this.canvas.dataset.stadiumAsset='fallback';
   this.heroRendered=false;
   this.scene.userData.staticRevision=(this.scene.userData.staticRevision||0)+1;
  }
  if(!g.realBoard&&!g.variety&&!g.derby)prepareFieldCamera(this);
  await this.uniformReady;
  if(atmosphere)await attachAtmosphere(this,g,atmosphere,serial);
  if(serial===this._prepareWarmSerial){
   updateTokyoDerbyCrowd(this,g);
   try{await warmMatchMaterials(this,g,serial);}
   catch{if(serial===this._prepareWarmSerial){this.materialWarmStats={status:'fallback',objects:0};this.canvas.dataset.materialWarm='fallback';}}
  }
 }
 loadUniforms(){
  if(typeof location==='undefined')return;
  return loadMatchModel('jersey').then(model=>{
   if(!model)return;
   // The software renderer keeps the original low-cost jersey silhouette.
   const players=this.gl.isSoftwareRenderer?[this.batter,this.pitcher,this.catcher]:this.players;
   this.uniformModel=model;
   for(const player of players)this.attachUniformModel(player,model);
   this.heroRendered=false;
   this.canvas.dataset.playerModel='jersey';
  });
 }
 attachUniformModel(player,model){
  if(player.normalJersey)return;const jersey=model.clone();
  jersey.traverse(mesh=>{
   if(mesh.name==='Uniform'){if(!this.uniformGLBGeometry)this.uniformGLBGeometry=jerseyUV(mesh.geometry);mesh.geometry=this.uniformGLBGeometry;mesh.material=player.torsoMat;}else if(mesh.name==='Piping')mesh.visible=false;
   if(mesh.isMesh){mesh.castShadow=true;mesh.receiveShadow=true;}
  });
  this.uniformFoldGeometries??=playerResources(()=>[-1,1].map(side=>compressionFoldGeometry(jersey,side)));
  player.compressionFolds?.forEach((fold,i)=>{fold.geometry=this.uniformFoldGeometries[i];});
  player.body.add(jersey);player.normalJersey=jersey;jersey.visible=!player.isMochi;player.jerseyPlaceholder.visible=false;
 }
 distancePanel(distance,key,estimated=false){
  const c=document.createElement('canvas');c.width=256;c.height=128;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#0c2735';ctx.fillRect(0,0,256,128);
  ctx.strokeStyle='#f3cb4c';ctx.lineWidth=6;ctx.strokeRect(7,7,242,114);
  ctx.font='900 76px Arial';ctx.textAlign='center';ctx.fillStyle='#fff9df';
  ctx.fillText((estimated?'~':'')+distance+'m',128,90);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(3.5,1.75),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
  panel.renderOrder=2;panel.userData.parkMarker=key;return panel;
 }
 // Each sampled seat is one persistent fan. The two LOD batches share
 // stable positions and use a shader, not thousands of animated objects.
 supporterGeometry(detailed){
  const positions=[],normals=[],colors=[],parts=[];
  const append=(geo,x,y,z,part,hex)=>{
   const g=geo.index?geo.toNonIndexed():geo,ps=g.getAttribute('position'),ns=g.getAttribute('normal'),c=new T.Color(hex);
   for(let i=0;i<ps.count;i++){positions.push(ps.getX(i)+x,ps.getY(i)+y,ps.getZ(i)+z);normals.push(ns.getX(i),ns.getY(i),ns.getZ(i));colors.push(c.r,c.g,c.b);parts.push(part);}
   if(g!==geo)g.dispose();geo.dispose();
  };
  const box=(w,h,d,x,y,z,part,col)=>append(new T.BoxGeometry(w,h,d),x,y,z,part,col);
  box(detailed?.49:.53,.52,.32,0,.61,0,0,0xffffff);
  append((detailed?new T.SphereGeometry(.165,6,4):new T.OctahedronGeometry(.18,0)),0,1.02,.015,1,0xe2b28b);
  if(detailed){
   box(.13,.37,.14,-.27,.57,.03,2,0xffffff);box(.13,.37,.14,.27,.57,.03,3,0xffffff);
   box(.15,.17,.16,-.27,.32,.06,2,0xd5b394);box(.15,.17,.16,.27,.32,.06,3,0xd5b394);
   box(.37,.10,.36,0,1.14,.015,4,0xffffff);
   box(.32,.035,.20,0,1.13,.22,4,0xffffff);
   box(.08,.45,.08,.35,.37,.09,5,0xffffff); // cheering stick
   box(.52,.12,.035,0,.75,.27,6,0xffffff); // scarf / towel
   box(.035,.85,.035,.36,.55,.11,7,0xe5e5e5);box(.45,.27,.035,.57,.88,.11,7,0xffffff);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setAttribute('fanPart',new T.Float32BufferAttribute(parts,1));
  return geometry;
 }
 prepareSupporters(derbyFull=false){
  // Rebuild once when entering/leaving a derby or changing venue. Never
  // inherit a reduced crowd from another mode or leave old fans hidden.
  for(const oldBatch of this.supporterMeshes||[]){const m=oldBatch.mesh;if(m.parent){m.removeFromParent();m.geometry.dispose();m.material.dispose();m.dispose();}for(const geo of [oldBatch.detailGeometry,oldBatch.simpleGeometry])if(geo&&geo!==m.geometry)geo.dispose();}
  this.supporterDerby=derbyFull;this.supporterKey=null;this.supporterMeshes=[];this.crowdQuality=1;
  const seats=[],old=[],park=this.parkDecor;
  park.updateWorldMatrix(true,true);
  park.traverse(o=>{
   if(!o.isInstancedMesh)return;
   if(/blue stadium seats|seat rows/i.test(o.name))seats.push(o);
   if(/spectators|seated crowd|crowd heads|nightball crowd/i.test(o.name))old.push(o);
  });
  const sources=seats.length?seats:old.filter(o=>!/crowd heads/i.test(o.name));
  const software=this.gl.isSoftwareRenderer,small=(globalThis.navigator?.hardwareConcurrency||8)<=4||(globalThis.navigator?.deviceMemory||8)<=4||Math.min(globalThis.innerWidth||1000,globalThis.innerHeight||1000)<560;
  const budget=this.hero?900:software?3600:Infinity;
  const rows=park.userData.crowdRows||[];
  let sample=[],capacity=0;
  if(rows.length){
   const layout=sampleCrowdRows(rows,budget);sample=layout.fans;capacity=layout.capacity;
  }else{
   // Compatibility with older stadium builders.
   const stride=Math.max(1,Math.ceil(sources.reduce((n,o)=>n+o.count,0)/budget));
   const inv=new T.Matrix4().copy(park.matrixWorld).invert(),matrix=new T.Matrix4(),local=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion(),scale=new T.Vector3();
   let ordinal=0;
   for(const mesh of sources){
    local.multiplyMatrices(inv,mesh.matrixWorld);
    for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,matrix);matrix.premultiply(local);matrix.decompose(pos,quat,scale);
     if(!seats.length&&/spectators/i.test(mesh.name)&&scale.y<.38)continue;
     const id=ordinal++;if(i%stride!==0||scale.length()<.05)continue;
     const len=Math.hypot(pos.x,pos.z)||1,represented=Math.min(stride,mesh.count-i);
     const x=pos.x-(seats.length?pos.x/len*.20:0),z=pos.z-(seats.length?pos.z/len*.20:0);
     const y=pos.y-(seats.length?.12:/nightball crowd/i.test(mesh.name)?.30:.42);
     sample.push({x,y,z,seed:crowdSeed(id),yaw:Math.atan2(-x,-z),seatWidth:(seats.length?scale.x:.78)*represented,represented,detail:Math.hypot(x,z)+Math.max(0,y)*2});
    }
   }
   capacity=ordinal;
  }
  this.crowdCapacity=capacity;this.canvas.dataset.crowdCapacity=String(capacity);
  if(!sample.length){this.canvas.dataset.spectators='0';this.canvas.dataset.crowdOccupied='0';return;}
  for(const o of old)o.visible=false;
  sample.sort((a,b)=>a.detail-b.detail);
  const detailed=software||this.hero?0:Math.min(derbyFull?(small?500:900):small?850:1700,Math.floor(sample.length*.25));
  for(const [list,rich] of [[sample.slice(0,detailed),true],[sample.slice(detailed),false]]){
   if(!list.length)continue;list.sort((a,b)=>a.seed-b.seed);
   const geometry=this.supporterGeometry(rich),material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.9,side:T.DoubleSide});
   material.userData.fanModel=true;
   const sideAttr=new T.InstancedBufferAttribute(new Float32Array(list.length),1),seedAttr=new T.InstancedBufferAttribute(new Float32Array(list.length),1);
   geometry.setAttribute('fanSide',sideAttr);geometry.setAttribute('fanSeed',seedAttr);
   const mesh=new T.InstancedMesh(geometry,material,list.length);mesh.name=rich?'Nightball crowd detailed':'Nightball crowd distant';mesh.userData.disposeMaterial=true;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=false;
   // The main crowd uses a normal Three.js material, so a custom shader
   // failure can never erase the whole stadium. Keep GPU arm/prop animation
   // on the detailed fans only.
   if(!software)enhanceCrowdMaterial(material,this.gl,this.vfx.crowdUniforms);
   const simpleGeometry=rich?this.supporterGeometry(false):null;
   if(simpleGeometry){simpleGeometry.setAttribute('fanSide',sideAttr);simpleGeometry.setAttribute('fanSeed',seedAttr);}
   park.add(mesh);this.supporterMeshes.push({mesh,list,sideAttr,seedAttr,detailGeometry:rich?geometry:null,simpleGeometry});
  }
  this.updateSupporters(null,true);
 }
 setSupporterDetail(level){
  this.crowdQuality=level;
  for(const batch of this.supporterMeshes||[]){if(!batch.detailGeometry)continue;batch.mesh.geometry=level<.85?batch.simpleGeometry:batch.detailGeometry;batch.mesh.computeBoundingSphere();}
 }
 // The world-space curve is built once per recorded home run. Reuse its
 // markers and dispose the tube when the replay closes or changes.
 updateHomerPath(path){
  if(this._shownArc===path)return;
  this._shownArc=path;
  if(this._arcGroup){
   this._arcGroup.visible=false;
   if(this._arcTube){this._arcGroup.remove(this._arcTube);this._arcTube.geometry.dispose();this._arcTube=null;}
  }
  if(!path)return;
  playerResources(()=>this.buildHomerPath(path));
 }
 buildHomerPath(path){
  if(!this._arcGroup){
   const group=this._arcGroup=new T.Group();group.userData.dynamic=true;this.scene.add(group);
   const mat=color=>new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true,opacity:.92});
   this._arcMat=mat(0xffcb48);
   this._apex=new T.Mesh(new T.SphereGeometry(.49,12,8),mat(0xfff6c7));
   this._arrival=new T.Mesh(new T.TorusGeometry(1.55,.19,6,36),mat(0x65f6ff));
   this._arrival.rotation.x=Math.PI/2;
   group.add(this._arrival,this._apex);
  }
  const {arc,apex,end}=path,points=arc.map(p=>new T.Vector3(p.x,p.z+.08,p.y));
  const line=new T.CatmullRomCurve3(points);
  this._arcTube=new T.Mesh(new T.TubeGeometry(line,96,.095,5,false),this._arcMat);
  this._apex.position.set(apex.x,apex.z+.08,apex.y);
  this._arrival.position.set(end.x,end.z+.20,end.y);
  this._arcGroup.add(this._arcTube);this._arcGroup.visible=true;
  this._arcGroup.traverse(o=>{o.userData.dynamic=true;o.renderOrder=9;});
 }
 // Only the nearest occupied seating block stands. Cache its instance
 // indices for the play and restore the exact seated transforms afterward.
 buildCatchProps(){
  const group=new T.Group(),arms=[];
  const skin=new T.MeshBasicMaterial({color:0xffcea2});
  const geometry=new T.CapsuleGeometry(.063,.55,3,6);
  for(let i=0;i<12;i++){const arm=new T.Mesh(geometry,skin);arms.push(arm);group.add(arm);}
  const ball=new T.Mesh(new T.SphereGeometry(.13,12,8),new T.MeshBasicMaterial({color:0xffffff}));
  group.add(ball);this.scene.add(group);
  return {group,arms,ball};
 }
 fanCatch(g,reaction,clock){
  const props=this._catchProps??=playerResources(()=>this.buildCatchProps());
  const {rows,f}=reaction,lead=rows[0],home=f.outcome==='hr',age=home?g.phaseTime*.001:clock-(f.landingTime??f.landing?.time??clock);
  props.group.visible=age>-.55&&age<1.65&&['field','result'].includes(g.phase)&&!f.hrSkipped;
  if(!props.group.visible)return;
  const reach=T.MathUtils.smoothstep(age,-.55,.02),raise=T.MathUtils.smoothstep(age,.04,.56);
  props.arms.forEach((arm,i)=>{
   const row=rows[i>>1];arm.visible=!!row;
   if(!row)return;
   const {mesh,k}=row,m=mesh.instanceMatrix.array,sign=i%2?1:-1;
   const wave=reach*(row===lead?1:1-raise*.65);
   const lean=sign*(.68-wave*.41);
   arm.rotation.z=-lean;arm.rotation.y=0;
   arm.position.set(m[k+12]+sign*.23+Math.sin(lean)*.31,m[k+13]+m[k+5]*.85+wave*.35,m[k+14]);
  });
  props.ball.visible=home;
  const hand=props.arms[1].position;
  props.ball.position.set(hand.x+.08,hand.y+.33,hand.z);
  if(home&&age<.94&&g.resultCutsEnabled&&!this.overviewMode){
   const q=props.ball.position,d=Math.hypot(q.x,q.z)||1;
   const goal=new T.Vector3(q.x,q.y-.52,-q.z);
   const eye=new T.Vector3(q.x-5*q.x/d,q.y+.72,-q.z+5*q.z/d);
   if(prepareFieldCamera(this).clearCamera(eye,goal)){
    this.camera.position.copy(eye);this.camera.lookAt(goal);
    this.camera.fov=this.camera.aspect<.85?50:37;
    this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
    this.cameraPlay=null;
   }
  }
 }
 reactToStandBall(g){
  if(this._catchProps)this._catchProps.group.visible=false;
  const f=g?.regularPlay&&!g.replayView&&!g.fastForward&&!motionReduced()?g.field:null;
  const target=f&&(f.fanTarget||(f.overFence||f.outcome==='hr'||f.foul&&f.trajectory!=='ground'&&f.elapsed>.28?f.landing:null));
  let reaction=this._fanReaction;
  const clock=f?f.elapsed+(f.resolved&&g.phase==='result'?(g.phaseTime||0)/1000:0):0;
  if(reaction&&(reaction.f!==f||!target||this.supporterKey!==reaction.key||this.supporterMeshes!==reaction.batches)){
   if(reaction.key===this.supporterKey&&reaction.batches===this.supporterMeshes)
    for(const {mesh,k,x,y,z,h} of reaction.rows){const data=mesh.instanceMatrix;data.array[k+12]=x;data.array[k+14]=z;data.array[k+13]=y;data.array[k+5]=h;data.needsUpdate=true;}
   this._fanReaction=reaction=null;
  }
  if(!target||motionReduced()||!this.supporterMeshes?.length)return;
  if(!reaction){
   if(!f.overFence&&!f.fanTarget&&f.foul&&NightPlayers.insideFoul(g.park,target.x,target.y))return;
   const rows=[];
   for(const {mesh} of this.supporterMeshes){
    const m=mesh.instanceMatrix.array;
    for(let k=0;k<mesh.count*16;k+=16){
     const dx=m[k+12]-target.x,dz=m[k+14]-target.y;
     if(Math.abs(dx)>46||Math.abs(dz)>46)continue;
     const d=Math.hypot(dx,dz,(m[k+13]-(target.z||0))*.3);
     if(d<46)rows.push({mesh,k,d,x:m[k+12],y:m[k+13],z:m[k+14],h:m[k+5]});
    }
   }
   rows.sort((a,b)=>a.d-b.d);const limit=(rows[0]?.d||0)+10;
   rows.length=Math.min(rows.length,100);
   while(rows.length&&rows.at(-1).d>limit)rows.pop();
   for(const row of rows)row.d-=limit-10;
   reaction=this._fanReaction={f,rows,key:this.supporterKey,batches:this.supporterMeshes,at:Math.max(clock,(target.time??f.landingTime??clock)-.7)};
  }
  if(reaction.done||clock<reaction.at&&f.outcome!=='hr')return;
  if(f.outcome==='hr'&&!reaction.caught){
   reaction.caught=true;
   reaction.at=f.elapsed-.54;
  }
  const homer=(f.overFence||f.outcome==='hr')&&reaction.rows.length;
  for(const {mesh,k,d,x,y,z,h} of reaction.rows){
   const t=clock-reaction.at-d*.013-(k%7)*.016;
   const lift=clamp(t*5,0,1)*clamp((1.96-t)*2.6,0,1);
   const data=mesh.instanceMatrix;
   const jump=homer?lift*Math.max(0,1-d/4):0;
   data.array[k+12]=x+clamp(target.x-x,-1,1)*jump*.34;
   data.array[k+14]=z+clamp(target.y-z,-1,1)*jump*.34;
   data.array[k+13]=y+lift*(.29+.14*Math.sin(t*9+k))+jump*.24;
   data.array[k+5]=h*(1+.24*lift);data.needsUpdate=true;
  }
  if(homer)this.fanCatch(g,reaction,clock);
  if(this.gl.isSoftwareRenderer&&reaction.rows.length)this.scene.userData.staticRevision=(this.scene.userData.staticRevision||0)+1;
  reaction.done=clock-reaction.at>2.5&&(!homer||reaction.caught);
 }
 updateSupporters(g,force=false){
  if(!this.supporterMeshes?.length)return;
  const a=window.NightGame.stadiumAtmosphere(g),home=g?.teams?.home,away=g?.teams?.away;
  if(g?.realBoard)a.attendance=1;
  const key=[home?.id,away?.id,home?.color,away?.color,a.attendance,a.homeLeague,a.awayLeague].join('/');
  // Slow devices reduce the rendered sample count, never the match's
  // configured attendance or crowd audio. Stable shuffled ordering avoids
  // turning a whole seating section empty when reducing detail.
  // Resolution and crowd recovery share active-frame timing; never permanently thin stands.
  if(!force&&this.supporterKey===key)return;this.supporterKey=key;
  const anchor=new T.Object3D(),color=new T.Color(),homeColor=new T.Color(home?.color||0x2869bb),awayColor=new T.Color(away?.color||0xbc3c3c);
  const neutral=[0xd6dce4,0x536477,0xefe1c6,0x78939e,0x9f776d,0x34475d];
  let occupied=0;
  for(const {mesh,list,sideAttr,seedAttr} of this.supporterMeshes){
   let count=0;
   for(const fan of list){
    if(fan.seed>=a.attendance*(fan.occupancy??1))continue;
    occupied+=fan.represented||1;
    const {x,y,z,seed,yaw}=fan,angle=Math.atan2(x,z),outfield=z>70&&Math.abs(angle)<.92;
    const style=a.homeLeague,cheeringSection=style==='npb'?outfield:style==='cpbl'||style==='kbo'?(!outfield&&Math.abs(x)>26):Math.abs(x)>25;
    // Approximate venue sections; home majority, distinct visitor block,
    // and neutral spectators spread throughout the rest of the stands.
    const visitor=style==='npb'?x<-18&&outfield:x<-32&&(!outfield||angle<-.36);
    const side=seed<.13?0:visitor?(seed<.85?-1:1):cheeringSection||seed<.72?1:seed<.88?0:-1;
    const height=.88+seed*.26;
    anchor.position.set(x,y,z);anchor.rotation.set(0,yaw,0);
    // Fill the seat footprint; software-only groups keep every row.
    const width=Math.max(.78,(fan.seatWidth||.78)/.53*.96);
    anchor.scale.set((.94+seed*.10)*width,height*1.12,.88+seed*.18);anchor.updateMatrix();
    mesh.setMatrixAt(count,anchor.matrix);
    color.setHex(neutral[Math.floor(seed*97)%neutral.length]);
    if(side!==0)color.lerp(side===1?homeColor:awayColor,cheeringSection?.83:.58);
    mesh.setColorAt(count,color);sideAttr.setX(count,side);seedAttr.setX(count,seed);count++;
   }
   const batch=this.supporterMeshes.find(b=>b.mesh===mesh);batch.visibleCount=count;
   mesh.count=count;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;sideAttr.needsUpdate=true;seedAttr.needsUpdate=true;mesh.computeBoundingSphere();
  }
  this.scene.userData.staticRevision=(this.scene.userData.staticRevision||0)+1;
  this.canvas.dataset.spectators=String(this.supporterMeshes.reduce((n,b)=>n+b.mesh.count,0));
  this.canvas.dataset.crowdOccupied=String(occupied);
 }
 decoratePark(park){
  if(!this.parkDecor)return;
  this.parkDecor.userData.parkDisplay?.dispose?.();delete this.parkDecor.userData.parkDisplay;delete this.parkDecor.userData.layout;
  this.parkDecor.traverse(o=>{
   if(o.geometry&&!Object.values(this.geometries).includes(o.geometry))o.geometry.dispose();
   if(o.userData.disposeTexture)o.material.map.dispose();
   if(o.userData.disposeMaterial)o.material.dispose();
   if(o.isInstancedMesh)o.dispose();
  });this.parkDecor.clear();this.parkDecor.userData.crowdRows=[];
  delete this.canvas.dataset.parkModel;
  if(this.proVision){
   const id=this.proVision.id,vision=this.venueVisionCache?.get(id);
   if(vision){vision.material.map.dispose();vision.material.dispose();this.venueVisionCache.delete(id);}
   this.proVision=null;
  }
  this.lights.forEach((light,i)=>{
   const a=FLOODLIGHT_ANGLES[i];
   light.position.set(Math.sin(a)*140,0,Math.cos(a)*140);light.rotation.y=a;
   light.scale.setScalar(1);light.userData.pole.position.x=0;
   light.userData.pole.visible=true;light.userData.secondPole.visible=false;
  });
  const theme=park.theme||park.id,indoors=theme==='dome',day=usesDayLight(park);
  const broadcast=park.id==='tokyo-dome';
  const customVenue=park.pro||VENUE_VISION_PARKS.has(park.id),cutouts=park.cutouts??(customVenue&&indoors);
  this.board.visible=!customVenue;
  if(this.board.children[0]?.material)this.board.children[0].material.color.set(park.customSpec?.ultra?.brand?.frame??0x182b38);
  for(const mesh of this.infieldSkin)mesh.visible=!cutouts;
  if(park.infield==='dirt')this.infieldSkin[1].visible=false;
  for(const mesh of this.tokyoCutouts)mesh.visible=cutouts;
  const surface=broadcast?'broadcast':indoors?'dome':park.school?'school':'outdoor';
  this.turfTextures||={outdoor:this.grassMaterial.map};
  this.turfTextures[surface]||=this.noiseTexture('grass',surface);
  this.grassMaterial.map=this.turfTextures[surface];
  this.dirtTextures||={outdoor:this.dirt.map};
  if(broadcast)this.dirtTextures.broadcast||=this.noiseTexture('dirt','broadcast');
  this.dirt.map=this.dirtTextures[broadcast?'broadcast':'outdoor'];
  this.dirt.color.setHex(park.clay??(broadcast?0xb38e76:indoors?0xc49e88:park.school?0xc0a182:0xd8b18c));this.dryDirtColor=this.dirt.color.clone();
  this.scene.userData.venueClay=park.clay!==undefined;
  if(this.mowing)this.mowing.opacity=park.school ? .20 : .14*(park.mowing?.[1]??1);
  if(this.boardPillars)for(const p of this.boardPillars)p.visible=!indoors&&!park.customSpec?.ultra;
  this.ground.visible=!park.custom;
  if(park.custom){
   for(const m of [...this.infieldSkin,...this.tokyoCutouts])m.visible=false;
   if(this.mowing)this.mowing.opacity=0;
   for(const light of this.lights)light.visible=false;
   const sig=this.parkSig;
   buildCustomPark(this.parkDecor,park,{boardTexture:this.boardTexture,software:!!this.gl.isSoftwareRenderer,
    onArtReady:()=>{if(this.parkSig===sig)this.scene.userData.staticRevision=(this.scene.userData.staticRevision||0)+1;}});
   const board=this.parkDecor.userData.layout?.board||boardPlacement(park);this.board.position.set(...board.pos);this.board.rotation.y=board.angle;this.board.scale.set(board.width/30,board.height/14,1);
   this.customBoardStyle=park.customSpec.boardStyle;this.boardKey=null;this.canvas.dataset.parkModel='custom';
   return;
  }
  this.customBoardStyle=null;this.board.rotation.y=0;
  if(customVenue){
   for(const light of this.lights)light.visible=!indoors;
   if(park.pro)decorateProStadium(this,park);
   else if(broadcast)decorateBroadcastDome(this,park);
   else if(OPEN_AIR_MODELS[park.id])decorateOpenAirPark(this,park);
   else decorateTaiwanPark(this,park);
   addReferenceBackstop(this,park);
   this.canvas.dataset.parkModel=OPEN_AIR_MODELS[park.id]||(park.id==='dome'?'taoyuan':park.id);
   this.boardKey=null;
   return;
  }
  const group=this.parkDecor,concrete=this.mat('concrete',0x8694a0),seats=this.mat(park.id+'seats',park.seats);seats.side=T.DoubleSide;concrete.side=T.DoubleSide;
  const rowMaterial=this.mat(park.id+'row',new T.Color(park.seats).multiplyScalar(1.34).getHex());
  const addArc=(...args)=>{args[4].side=T.DoubleSide;group.add(this.arcRibbon(...args));};
  const crowdMat=this.mat('crowd',0xffffff);
  if(this.vfx)enhanceCrowdMaterial(crowdMat,this.gl,this.vfx.crowdUniforms);
  for(const [a,b,height] of park.stands){
   const rise=15*height,start=park.school?NightPlayers.wallDistance(park,clamp((a+b)/2,-Math.PI/4,Math.PI/4))+5:129;
   const end=start+29*height;
   addArc(start,end,.5,rise,seats,a,b);
   addArc(end,end+2,rise,rise+.3,concrete,a,b);
   addArc(start,start,.08,.8,this.mat(park.id+'frontRails',park.school?0x75908a:0x83969d),a,b);
   if(!park.school){
    const ledColor=theme==='taoyuan'?0xd93b63:theme==='harbor'?0x2aa2d6:0xf4c84b;
    const led=this.mat(park.id+'ledRibbon',ledColor,.35);
    led.emissive.setHex(ledColor);led.emissiveIntensity=day?.20:.65;
    addArc(start-.12,start-.12,.82,1.28,led,a,b);
   }
   const aisle=this.mat('concourseSteps',0xb5b7a4);
   for(let i=1;i<5;i++){
    const angle=a+(b-a)*i/5;
    addArc(start+.25,end+.22,.61,rise+.12,aisle,angle-.009,angle+.009);
   }
   for(let i=1;i<=11;i++){
    const r=start+(end-start)*i/12,y=.5+(rise-.5)*i/12+.05;
    addArc(r,r+.38,y,y+.08,rowMaterial,a,b);
     for(let section=0;section<5;section++){
      const first=a+(b-a)*section/5+.014,last=a+(b-a)*(section+1)/5-.014;
      addCrowdRow(group,first,last,t=>[Math.sin(t)*r,y-.08,Math.cos(t)*r],(p,t)=>t+Math.PI);
     }
   }
   const count=park.school?park.corner===70?20:38:this.hero?120:this.gl.isSoftwareRenderer?64:320,geo=new T.SphereGeometry(.32,6,5);
   const crowd=new T.InstancedMesh(geo,crowdMat,count),transform=new T.Object3D();
   const colors=[0xf7e4c6,0xdbe8f4,0xf29f58,0x58a4dc,0xe26d68,0x85c99f,0xf3d35e,0x355d7d];
   for(let i=0;i<count;i++){
    const t=((i*73)%count)/count,angle=a+.02+(b-a-.04)*t,row=(i%11+1)/12,r=start+(end-start)*row;
    transform.position.set(Math.sin(angle)*r,.9+(rise-.5)*row,Math.cos(angle)*r);
    transform.scale.set(.92,1.38,.88);transform.updateMatrix();
    crowd.setMatrixAt(i,transform.matrix);crowd.setColorAt(i,new T.Color(colors[(i*17+i%7)%colors.length]));
   }
   crowd.name='Nightball crowd';group.add(crowd);
  }
  // Center-field Batter's Eye & 1B/3B Pro Dugouts for non-school parks
  if(!park.school){
   const beR=park.center+2.6,beMat=this.mat('battersEye',0x132924,.92),hedgeMat=this.mat('beHedge',0x1d4432,.9);
   addArc(beR,beR+.9,0,6.6,beMat,-.14,.14);
   addArc(beR-.06,beR-.06,0,6.6,beMat,-.14,.14);
   for(let i=-4;i<=4;i++)if(Math.abs(i)>=3){
    const ang=i*.043;
    this.ellipsoid(group,[1.8,2.6,1.8],[Math.sin(ang)*(beR+.2),2.2,Math.cos(ang)*(beR+.2)],hedgeMat,true);
   }
   const dugRoof=this.mat(park.id+'dugoutRoof',park.wall,.58),dugWell=this.mat('dugoutWell',0x0d1821,.95),dugRail=this.mat('dugoutRail',0x2b6d5e,.5);
   for(const sign of [-1,1]){
    const dug=new T.Group();dug.position.set(sign*21.8,0,10.6);dug.rotation.y=sign*Math.PI/4;group.add(dug);
    this.box(dug,[2.4,2.1,11.6],[sign*.45,1.05,0],dugWell);
    this.box(dug,[2.9,.22,12.2],[sign*.3,2.2,0],dugRoof);
    this.box(dug,[.14,1.05,11.6],[-sign*.72,.52,0],dugRail);
   }
  }
  const [x,y,z,w,h]=park.board;
  this.board.position.set(x,y,z);this.board.scale.set(w/30,h/14,1);
  for(const [i,light] of this.lights.entries())light.visible=!park.school&&!indoors&&(theme==='toyama'||(i!==0&&i!==5));
  if(indoors){
   const height=park.roofHeight,isTokyo=park.id==='tokyo-dome';
   const roof=this.mesh(new T.SphereGeometry(1,48,22,0,Math.PI*2,0,Math.PI/2),
    new T.MeshStandardMaterial({color:isTokyo?0xd9e4ed:0x747f90,roughness:.94,
     emissive:isTokyo?0x526672:0x354355,emissiveIntensity:.56,side:T.BackSide}),group);
   roof.userData.roof=true;roof.scale.set(170,height-20,168);roof.position.set(0,20,55);
   for(let i=-4;i<=4;i++){
    const points=[],z=55+i*22,r=Math.sqrt(1-((z-55)/168)**2);
    for(let j=0;j<=24;j++){const a=j/24*Math.PI;points.push(new T.Vector3(Math.cos(a)*169*r,20+Math.sin(a)*(height-20)*r-.42,z));}
    this.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),28,.34,4,false),this.mat('roofRib',0xc3d3df),group);
   }
   for(const offset of [-30,0,30]){
    const track=[];
    for(let i=0;i<=28;i++){
     const z=-101+i/28*313;
     track.push(new T.Vector3(offset,NightPlayers.roofSurface(park,offset,z)-.55,z));
    }
    this.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(track),28,.13,4,false),this.mat(park.id+'longRibs',isTokyo?0xc4d5e4:0x9fb5c8),group);
   }
   const domeRib=this.mat(park.id+'domeRibbon',isTokyo?0x286aa8:0x368f9d,.4);domeRib.emissive.setHex(isTokyo?0x1b568c:0x226e7a);domeRib.emissiveIntensity=.55;
   addArc(149,149,12,13.4,domeRib,-1.34,1.34);
   const deck=this.mat('domeUpperDeck',0x30465e),trim=this.mat('domeFascia',0x7d94aa);
   addArc(152,175,20,32,deck,-1.51,1.51);
   addArc(152,152,17.4,20,trim,-1.51,1.51);
   const domeLit=this.mat('domeRibbonLit',0x92c9ec,.4);domeLit.emissive.setHex(0x64b0e2);domeLit.emissiveIntensity=.65;
   addArc(151.9,151.9,18.1,18.4,domeLit,-1.51,1.51);
   for(let i=0;i<8;i++){
    const r=153+i*2.65,y=20.5+i*1.4;
    addArc(r,r+.25,y,y+.12,trim,-1.50,1.50);
   }
   for(let i=-8;i<=8;i++){
    const a=i*.177,frame=new T.Group();group.add(frame);
    frame.position.set(Math.sin(a)*160,27.7,Math.cos(a)*160);frame.rotation.y=a;
    this.box(frame,[4.65,.32,.61],[0,.35,0],concrete);
    for(let j=-2;j<=2;j++)this.box(frame,[.67,.22,.19],[j*.87,.22,-.38],new T.MeshBasicMaterial({color:0xf0f5fc,fog:false}));
   }
  }else if(park.school){
   const yard=park.corner===70,trees=this.mat(park.id+'trees',park.id.includes('river')?0x568149:0x6d8854);
   const trunk=this.mat('schoolTreeTrunk',0x69503c),bench=this.mat(park.id+'benchRoof',park.wall);
   for(let i=0;i<15;i++){
    const x=(i-7)*11,z=park.center+10+Math.sin(i*1.8)*4;
    this.box(group,[.52,3.3,.52],[x,1.65,z],trunk);
    this.ellipsoid(group,[3.5+i%3,3.6+i%3,3.5],[x,4.6,z],trees,true);
   }
   for(const sign of [-1,1]){
    const x=sign*31;
    this.box(group,[11,.18,2.9],[x,2.7,15],bench);
    this.box(group,[10,.15,.55],[x,.58,15.7],bench);
    for(const side of [-1,1])this.box(group,[.11,2.7,.12],[x+side*5.35,1.35,14.1],concrete);
    if(!yard){this.box(group,[.34,17,.34],[sign*49,8.5,park.center-19],concrete);
     this.box(group,[4,1.25,.4],[sign*49,17,park.center-19],this.mat('schoolLamp',0xcbd6d7));}
   }
  }else if(theme==='brick'||theme==='river'){
   for(let i=0;i<16;i++){
    const x=-141+i*18,z=166+i%3*9;
    this.ellipsoid(group,[10,9+i%4*2,8],[x,7,z],this.mat('parkTrees',0x2d5943),true);
   }
  }else if(theme==='sky'||theme==='toyama'){
   for(const sign of [-1,1]){
    const a=sign<0?-1.28:.53,b=sign<0?-.53:1.28;
    addArc(146,166,17,21,this.mat('canopy',0xd3dce3),a,b);
    for(let i=0;i<5;i++){const angle=a+(b-a)*i/4;this.box(group,[.55,21,.55],[Math.sin(angle)*165,10.5,Math.cos(angle)*165],concrete);}
   }
  }else{
   for(const sign of [-1,1]){
    const color=theme==='taoyuan'?0x912744:theme==='harbor'?0x29799b:0xe5b94b;
    const a=sign<0?-1.05:.42,b=sign<0?-.42:1.05;
    addArc(151,151,8,10,this.mat(park.id+'fascia',color),a,b);
   }
  }
 }
 drawBoard(g){
  if(this.realBoards)return;
  this.scene.userData.staticRevision=(this.scene.userData.staticRevision||0)+1;
  const special=g?.regularPlay&&!g.variety&&!g.realBoard&&!g.derby&&sceneFor(g);
  const venue=this.proVision||VENUE_VISION_PARKS.has(this.parkKey);
  if(special&&special!=='score'&&special!=='intro'&&!globalThis.NightIntro?.enabled(g)){
   const board=venue?venueVision(this,this.parkKey):null;
   const canvas=board?.canvas||this.boardCanvas;
   const state=visionState(g);
   state.tick=this._boardTick||0;
   drawPanel(canvas,{role:'main',id:this.parkKey,aspect:canvas.width/canvas.height},state,this);
   (board?.material.map||this.boardTexture).needsUpdate=true;
   return;
  }
  if(venue){
   drawVenueVision(this,this.parkKey,g);
   if(this.liveFeed)paintFeed(venueVision(this,this.parkKey).canvas,this.liveFeed);
   return;
  }
  const c=this.boardCanvas.getContext('2d'),w=1024;
  if(drawVarietyVision(c,g,w,448)){this.boardTexture.needsUpdate=true;return;}
  const label=value=>globalThis.NightI18n?.text(value)??value;
  const bg=c.createLinearGradient(0,0,0,448);
  bg.addColorStop(0,this.customBoardStyle==='classic'?'#4d4637':'#071320');bg.addColorStop(1,this.customBoardStyle==='classic'?'#28291f':'#040b14');
  c.fillStyle=bg;c.fillRect(0,0,w,448);
  const hdr=c.createLinearGradient(0,0,w,0);
  hdr.addColorStop(0,this.customBoardStyle==='classic'?'#6b654d':'#132f44');hdr.addColorStop(.5,this.customBoardStyle==='classic'?'#807354':'#1d4460');hdr.addColorStop(1,this.customBoardStyle==='classic'?'#61513c':'#122b3e');
  c.fillStyle=hdr;c.fillRect(0,0,w,70);
  c.fillStyle='#53b8f2';c.fillRect(0,68,w,3);
  c.fillStyle='#f3fbff';c.font='italic 900 46px Arial';c.textAlign='left';const miePark=globalThis.NightStadium?.mie(g?.park);
  if(miePark){const logo=NightStadium.artImage(NightStadium.logoFor(g.park),()=>{this.boardKey=null;});if(logo)c.drawImage(logo,20,7,62,56);}
  c.fillText('NIGHTBALL',miePark?92:42,50);
  c.font='bold 25px Arial';c.textAlign='right';c.fillStyle='#bfe2f7';c.fillText(label(g?.park?.name||'STADIUM').toUpperCase(),984,47,g?.park?.customSpec?.ultra?595:miePark?615:740);
  const home=g?.teams.home,away=g?.teams.away;
  c.textAlign='center';
  if(g?.inMatch){
   const current=Math.max(g.inning,1),first=current>9?current-8:1,innings=Array.from({length:9},(_,i)=>first+i);
   const display=g.displayScore?.()||{home:g.homeScore,away:g.awayScore},cols=[...innings,'R','H','E'];
   const x=i=>192+i*65+(i>=9?18:0);
   c.fillStyle='#0b1d2e';c.fillRect(24,92,976,278);
   c.strokeStyle='#244b6b';c.lineWidth=2;c.strokeRect(24,92,976,278);
   c.font='bold 31px Arial';c.fillStyle='#9ed0f0';
   for(const [i,col] of cols.entries())c.fillText(col,x(i),144);
   for(const [index,team] of [away,home].entries()){
    const side=index===0?'away':'home',y=236+index*98;
    c.fillStyle=index?'#091826':'#102940';c.fillRect(26,y-58,972,78);
    c.fillStyle=team?.color||(index?'#2c8f78':'#d96c45');c.fillRect(26,y-58,12,78);
    let logo=this.clubImages.get(team?.id);
    if(!logo)logo=this.loadClubLogo(team);
    if(logo?.complete&&logo.naturalWidth&&(!team.scoreMark||team.custom)){
     const scale=64/Math.max(logo.naturalWidth,logo.naturalHeight);
     const w=logo.naturalWidth*scale,h=logo.naturalHeight*scale;
     c.fillStyle='#f7f8f7';c.fillRect(67,y-54,70,70);
     c.drawImage(logo,102-w/2,y-19-h/2,w,h);
    }else{
     const mark=team?.scoreMark||team?.short||team?.name||'';
     c.fillStyle='#f7fbff';c.font='900 42px sans-serif';c.fillText(mark.slice(0,3),102,y,112);
    }
    c.font='900 47px Arial';
    for(const [i,inning] of innings.entries()){
     const currentHalf=inning===current&&(g.half==='top'?'away':'home')===side;
     const runs=g[side]?.[inning-1];
     if(currentHalf){
      c.fillStyle='#1b4f7d';c.fillRect(x(i)-27,y-51,54,64);
      c.strokeStyle='#ffd966';c.lineWidth=2;c.strokeRect(x(i)-27,y-51,54,64);
     }
     if(Number.isFinite(runs)||currentHalf){c.fillStyle=currentHalf?'#ffe97d':'#eff7ff';c.fillText((runs??0)+(currentHalf?display[side]-g[side+'Score']:0),x(i),y);}
    }
    c.fillStyle='#ffefc2';c.fillText(display[side],x(9),y);
    c.fillStyle='#eff7ff';
    [g[side+'Hits']||0,g[side+'Errors']||0].forEach((value,i)=>c.fillText(value,x(i+10),y));
   }
  }else{
   const call=g?.derby?'HOME RUN DERBY':g?.mode==='pitching'?'PITCHING PRACTICE':'BATTING PRACTICE';
   c.fillStyle='#ffe89c';c.font='italic 900 62px Arial';c.fillText(label(call),512,g?.derby?166:252,950);
   if(g?.derby){c.fillStyle='#f1f9ff';c.font='900 95px Arial';c.fillText((g.derby.turnHR||0)+' HR',512,282,950);c.fillStyle='#abddfa';c.font='bold 34px Arial';c.fillText(g.batter.name,512,343,900);}
  }
  c.fillStyle='#3c8bc2';c.fillRect(28,382,968,2);
  const call=g?.phase==='result'?{hr:g?.field?.homerCelebration?.tag||'HOME RUN!',single:'BASE HIT',double:'DOUBLE!',triple:'TRIPLE!'}[g.hit?.kind]:null;
  if(call){
   const exit=g?.hit?.exitKmh?`  •  ${Math.round(g.hit.exitKmh)} km/h`:'';
   c.fillStyle=g?.hit?.kind==='hr'?'#ffd866':'#9ee8ff';c.font='italic 900 31px Arial';c.fillText(label(call)+exit,512,424);
  }else if(g?.pitch?.speed&&['pitch','miss','result','field'].includes(g.phase)){
   c.fillStyle='#9ec7df';c.font='bold 25px Arial';c.fillText(`${label(g.pitch.name||'PITCH')}  ${Math.round(g.pitch.speed)} km/h`,512,422);
  }
  paintFeed(this.boardCanvas,this.liveFeed);
  // Subtle LED matrix scanline texture
  c.fillStyle='rgba(0, 6, 14, 0.17)';
  for(let y=0;y<448;y+=6)c.fillRect(0,y,w,2);
  this.boardTexture.needsUpdate=true;
 }
 makeVarietyFielder(no){
  // The bench uses the exact same full-size actor, uniform, poses and
  // custom-team models as the starting fielders. Allocate only on demand.
  const actor=this.makePlayer('fielder','away',no);decorateChibiPlayer(this,actor);
  if(this.uniformModel&&!this.gl.isSoftwareRenderer)this.attachUniformModel(actor,this.uniformModel);
  return actor;
 }
 makeHumanPresentationParts(body){
  return playerResources(()=>{
   const pelvis=new T.Group();pelvis.name='human-pelvis';pelvis.position.y=.46;body.add(pelvis);
   this.compressionFoldGeometry??=compressionFoldGeometry();
   const compressionFolds=[-1,1].map(side=>{const material=new T.MeshStandardMaterial({color:0x24303b,roughness:.94,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});const fold=this.mesh(this.compressionFoldGeometry,material,body);fold.name='human-compression-fold';fold.position.y=.60;fold.scale.x=side;fold.visible=false;fold.castShadow=false;fold.userData.side=side;return fold;});
   return {pelvis,compressionFolds};
  });
 }
 makePlayer(role,team,no){
  const root=new T.Group(),body=new T.Group(),head=new T.Group();root.add(body);root.userData.dynamic=true;this.scene.add(root);
  const kit=team==='home'?0xe8efca:0xf1b681,capColor=team==='home'?0x185348:0x773d32;
  const jersey=this.mat(team+'jersey',kit,.82),pants=this.mat('pants',0xf7f2e2,.86),skin=this.mat('skin'+(no%4),skinColors[no%4],.68),dark=this.mat('shoes'+team,team==='home'?0x163b37:0x493531,.42);
  const accentMat=new T.MeshStandardMaterial({color:capColor,roughness:.52,metalness:.06});
  const trimMat=new T.MeshStandardMaterial({color:0xf2cf63,roughness:.26,metalness:.72});
  const torsoMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.92,metalness:0});
  this.uniformTorsoGeometry??=torsoGeometry();
  const jerseyPlaceholder=this.mesh(this.uniformTorsoGeometry,torsoMat,body);jerseyPlaceholder.castShadow=true;jerseyPlaceholder.receiveShadow=true;
  const {pelvis,compressionFolds}=this.makeHumanPresentationParts(body);
  const pantsMat=new T.MeshStandardMaterial({color:pants.color,roughness:.92});this.ellipsoid(pelvis,[.232,.128,.206],[0,-.045,0],pantsMat);
  const legMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.92});
  const belt=this.mesh(new T.CylinderGeometry(.268,.263,.046,24),accentMat,pelvis);
  const buckle=this.box(pelvis,[.074,.054,.030],[0,0,.264],trimMat);buckle.castShadow=false;
  const collar=this.mesh(new T.TorusGeometry(.115,.023,6,16),accentMat,body);collar.rotation.x=Math.PI/2;collar.position.y=1.01;
  head.position.y=1.36;head.scale.set(.72,.72,.70);body.add(head);
  this.ellipsoid(body,[.108,.114,.108],[0,1.083,0],skin);this.ellipsoid(head,[.43,.40,.405],[0,0,0],skin);
  const eyes=[],brows=[];
  // A single coherent chibi face, not layered duplicate eye meshes.
  // All eye highlights share the blinking group and disappear on closure.
  const cheekMat=this.mat('softCheeks',0xe6a08b,.90),eyeMat=this.mat('chibiEye',0x25242c,.34);
  const glintMat=new T.MeshBasicMaterial({color:0xfffaf0});
  for(const side of [-1,1]){
   this.ellipsoid(head,[.063,.083,.067],[side*.401,-.055,.02],skin);
   const eye=new T.Group();eye.position.set(side*.143,-.007,.377);head.add(eye);
   this.ellipsoid(eye,[.073,.092,.030],[0,0,0],eyeMat);
   const hi=this.ellipsoid(eye,[.021,.025,.010],[-.020,.033,.029],glintMat,true);hi.castShadow=false;
   const tiny=this.ellipsoid(eye,[.008,.009,.006],[.025,-.030,.028],glintMat,true);tiny.castShadow=false;
   eyes.push(eye);
   const blush=this.ellipsoid(head,[.071,.026,.012],[side*.227,-.112,.326],cheekMat,true);blush.rotation.y=side*.42;blush.castShadow=false;
  }
  const nose=this.ellipsoid(head,[.027,.021,.025],[0,-.090,.399],skin,true);nose.castShadow=false;
  const mouth=this.chalkFace(head);
  const helmetRole=helmetOrCap(role)==='helmet';
  const capMat=new T.MeshPhysicalMaterial({color:capColor,roughness:helmetRole?.30:.96,metalness:helmetRole?.03:0,clearcoat:helmetRole?.72:0,clearcoatRoughness:.26});
  const visorMat=capMat.clone();visorMat.side=T.DoubleSide;
  this.capGeometry??=capGeometry();this.helmetGeometry??=new T.SphereGeometry(.448,24,15,0,Math.PI*2,0,Math.PI*.56);
  this.humanHelmetGeometry??=playerResources(()=>{const geometry=this.helmetGeometry.clone(),p=geometry.attributes.position;for(let i=0;i<p.count;i++){const front=clamp((p.getZ(i)-.08)/.18,0,1),y=p.getY(i);p.setY(i,y+(Math.max(y,.058)-y)*front);}geometry.computeVertexNormals();return geometry;});
  this.capVisorGeometry??=visorGeometry(false);this.helmetVisorGeometry??=visorGeometry(true);
  // Human eyebrows stay below the front rim. Mascot hats keep the original
  // complete helmet geometry, including their character-specific silhouette.
  const crown=this.mesh(helmetRole?this.humanHelmetGeometry:this.capGeometry,capMat,head);crown.name=helmetRole?'batting-helmet':'cloth-cap';if(helmetRole)crown.position.y=.045;crown.castShadow=true;
  const visor=this.mesh(helmetRole?this.helmetVisorGeometry:this.capVisorGeometry,visorMat,head);visor.name='visor';visor.castShadow=true;
  if(!helmetRole){
   const button=this.ellipsoid(head,[.034,.017,.034],[0,.438,0],visorMat,true);button.name='cap-button';
  }
  if(role==='batter'||role==='runner')for(const side of [-1,1]){
   const ear=this.ellipsoid(head,[.058,.125,.098],[side*.419,-.075,.040],capMat,true);ear.name='helmet-ear-cover';ear.userData.side=side;
  }
  if(role==='catcher'){
   const cageMat=this.mat('catcherCage',0x2a353d,.32,.72);
   for(const y of [-.14,-.05,.04,.12])this.box(head,[.52,.018,.025],[0,y,.425],cageMat);
   for(const side of [-.18,.18])this.box(head,[.02,.28,.025],[side,-.02,.415],cageMat);
  }
  const logoCanvas=document.createElement('canvas');logoCanvas.width=logoCanvas.height=64;const lc=logoCanvas.getContext('2d');lc.fillStyle='#edf6d6';lc.font='italic 900 43px Arial';lc.textAlign='center';lc.fillText(team==='home'?'N':'F',32,49);const logoTex=new T.CanvasTexture(logoCanvas);logoTex.colorSpace=T.SRGBColorSpace;
  const logo=this.mesh(new T.PlaneGeometry(.17,.17),new T.MeshBasicMaterial({map:logoTex,transparent:true,depthWrite:false}),head);logo.renderOrder=10;logo.position.set(0,.218,helmetRole?.425:.409);logo.scale.x=-1;
  const hands=[this.ellipsoid(body,[.095,.105,.102],[-.40,.68,.08],role==='batter'?pants:skin),this.ellipsoid(body,[.095,.105,.102],[.40,.68,.08],role==='batter'?pants:skin)];
  const wristbands=[];
  for(const h of hands){
   const wb=this.mesh(new T.CylinderGeometry(.76,.76,.42,10),accentMat,h);wb.position.set(0,.52,-.12);wb.name='wristband';wristbands.push(wb);
   if(role==='batter')this.ellipsoid(h,[.78,.68,.42],[0,.05,.55],accentMat,true);
  }
  const arms=[this.limb(body,[-.23,.88,0],[-.40,.68,.08],.08,jersey),this.limb(body,[.23,.88,0],[.40,.68,.08],.08,jersey)];
  const cuffs=[this.limb(body,[-.30,.79,0],[-.32,.76,0],.084,accentMat),this.limb(body,[.30,.79,0],[.32,.76,0],.084,accentMat)];
  const socksMat=new T.MeshStandardMaterial({color:capColor,roughness:.86});
  const feet=[this.ellipsoid(root,[.125,.086,.227],[-.17,.12,.10],dark),this.ellipsoid(root,[.125,.086,.227],[.17,.12,.10],dark)];
  for(const f of feet){
   this.ellipsoid(f,[.88,.26,.48],[0,.18,-.05],pants,true);
   this.ellipsoid(f,[.94,.22,.92],[0,-.52,0],pants,true);
  }
  const legs=[this.limb(root,[-.15,.38,0],[-.17,.17,.05],.10,legMat),this.limb(root,[.15,.38,0],[.17,.17,.05],.10,legMat)];
  const forearms=[this.limb(body,[-.32,.73,0],[-.40,.68,.08],.063,skin),this.limb(body,[.32,.73,0],[.40,.68,.08],.063,skin)];
  const shins=[this.limb(root,[-.16,.27,0],[-.17,.16,.1],.074,legMat),this.limb(root,[.16,.27,0],[.17,.16,.1],.074,legMat)];
  const socks=[this.limb(root,[-.165,.22,0],[-.17,.15,.1],.079,socksMat),this.limb(root,[.165,.22,0],[.17,.15,.1],.079,socksMat)];
  const elbowGuard=role==='batter'?this.ellipsoid(body,[.076,.092,.076],[-.32,.76,.05],capMat,true):null;
  for(const sign of [-1,1]){
   const brow=this.ellipsoid(head,[.052,.013,.014],[sign*.143,BROW_HEIGHT,.387],this.mat('brow',0x574237),true);brow.rotation.z=sign*-.08;brow.castShadow=false;brows.push(brow);
  }
  const mittScale=role==='catcher'?1.4:1.18;
  const glove=new T.Group();hands[0].add(glove);this.ellipsoid(glove,[mittScale,1.35,.79],[0,0,.1],this.mat('glove',0x965d38,.74),true);
  this.ellipsoid(glove,[.81,1,.28],[0,0,.74],this.mat('glovePocket',0x633723,.92),true);
  if(!this.gl.isSoftwareRenderer){const lace=new T.InstancedMesh(this.geometries.lowSphere,this.mat('mitt-lace',0xd8b391,.92),5),dummy=new T.Object3D();for(let i=0;i<5;i++){const u=(i-2)/2;dummy.position.set(.63*u,.82-.18*u*u,.77);dummy.rotation.set(0,0,-u*.36);dummy.scale.set(.060,.145,.045);dummy.updateMatrix();lace.setMatrixAt(i,dummy.matrix);}lace.name='mitt-lacing';lace.castShadow=false;glove.add(lace);}
  // Pro two-tone wood bat (espresso handle + gold trademark ring + glossy natural maple barrel)
  const bat=new T.Group();
  const batMaple=this.mat('batMaple',0xf1d59d,.26,.04),batDark=this.mat('batEspresso',0x281812,.38,.06);
  const barrel=this.mesh(new T.CylinderGeometry(.076,.048,.58,16),batMaple,bat);barrel.position.y=.71;barrel.castShadow=true;
  const barrelTip=this.ellipsoid(bat,[.075,.022,.075],[0,1.00,0],batMaple,true);barrelTip.castShadow=false;
  const ring=this.mesh(new T.CylinderGeometry(.053,.051,.038,16),trimMat,bat);ring.position.y=.41;
  const taper=this.mesh(new T.CylinderGeometry(.047,.036,.36,12),batDark,bat);taper.position.y=.21;taper.castShadow=true;
  const grip=this.mesh(new T.CylinderGeometry(.039,.038,.28,10),this.mat('gripTape',0x1d262b,.84),bat);grip.position.y=-.08;
  this.ellipsoid(bat,[.064,.026,.064],[0,-.23,0],batDark);
  body.add(bat);bat.visible=role==='batter';glove.visible=role!=='batter'&&role!=='runner';
  let gearMat=null;
  if(role==='catcher'){
   gearMat=new T.MeshStandardMaterial({color:0x233d4b,roughness:.78});
   const chest=this.ellipsoid(body,[.28,.29,.12],[0,.75,.23],gearMat);chest.castShadow=true;
   for(const s of [-1,1])this.ellipsoid(root,[.095,.11,.085],[s*.162,.26,.09],gearMat,true);
   root.scale.setScalar(.85);
  }
  root.scale.multiplyScalar(2);
  const shadow=this.contactShadowTex
   ?this.mesh(new T.PlaneGeometry(2.35,2.35),new T.MeshBasicMaterial({map:this.contactShadowTex,transparent:true,opacity:.66,depthWrite:false}))
   :this.mesh(new T.CircleGeometry(.92,24),new T.MeshBasicMaterial({color:0x021a14,transparent:true,opacity:.24,depthWrite:false}));
  shadow.userData.dynamic=true;shadow.rotation.x=-Math.PI/2;shadow.position.y=.04;
  return {root,body,pelvis,compressionFolds,head,mouth,hands,wristbands,arms,cuffs,forearms,feet,legs,shins,socks,elbowGuard,eyes,brows,bat,glove,shadow,role,team,no,lastX:0,lastZ:0,jerseyPlaceholder,torsoMat,pantsMat,legMat,socksMat,gearMat,capMat,visorMat,accentMat,trimMat,logoCanvas,logoTex};

 }
 styleGamePlayer(actor,g,side,profile,no=profile?.no??1){
  const base=g.teams[side],D=globalThis.NightOnlineDraft,club=base.onlineDraft?D.appearance(base,profile):(globalThis.NightDream?.appearance(base,profile)||base);
  const wire=base.onlineDraft?D.uniform(base,profile,side,g.uniformKits?.[side]):g.uniformKits?.[side];
  const form=globalThis.NightCustomTeams?.characterFormFor(club,profile||{no},g.conditionSeed,side);
  const identity=[g.conditionSeed,side,profile?.id??no,actor.role,profile?.hand,profile?.throwHand,form].join('/');
  if(actor.presentationOwner!==g||actor.presentationIdentity!==identity){actor.presentationOwner=g;actor.presentationIdentity=identity;actor.ikState=null;actor.footAnchors=null;actor.contactVisual=null;actor.wearApplied=undefined;actor.wearAppliedKey=null;actor.wearKey=null;actor._footState=null;this.resetActorPresentation(actor);}
  profile=playerView(g,club,profile);
  this.stylePlayer(actor,side,no,club,wire,form,profile);polishPlayer(this,actor,profile);applyPlayerFinish(this,actor);syncGear(this,actor,g,profile);
  Motion391.bindMotion(actor,profile);
  actor._closeThrowHand=(profile?.throwHand||(actor===this.pitcher?profile?.hand:null))==='L'?'L':'R';
 }
 stylePlayer(p,team,no,club=NightTeams.get(team==='home'?'owls':'foxes'),wire=null,formOverride=null,profile=null){
  const form=formOverride||globalThis.NightCustomTeams?.characterFormFor(club,profile||{no},'preview',team)||'normal';
  if(p.simpleVariety){const key=team+'/'+no+'/'+club?.id;if(key!==p.styleKey){p.styleKey=key;p.no=no;p.team=team;p.kit.color.set(team==='home'?0xf4f4ed:club?.color||0x8db4e3);p.capMat.color.set(club?.color||0x3a5190);}return;}
  const model=club.customModel==='studio-ug'?'ug-'+NightCustomTeams.studioUGTypeFor(club,profile||{no}):club.customModel==='yosi'?'yosi-'+(club.yosiModels?.[no]||'rabbit'):club.customModel;
  const uniforms=globalThis.NightUniforms,rev=uniforms?.revision()||0;
  const lettering=globalThis.NightRoster26?.lettering?.(profile)??profile?.name;
  if(p.playerLook04===profile?.style04&&p.kitEpoch===this.kitEpoch&&p.kitName===lettering&&p.styleClub===club&&p.styleSide===team&&p.styleNo===no&&p.styleRev===rev&&p.styleWire===wire&&p.styleForm===form&&p.styleModel===model&&p.styleProfile===String(profile?.id??no)&&p.styleHand===(profile?.hand||'R'))return;
  if(p.playerLook04!==profile?.style04){p.playerLook04=profile?.style04;p.polishKey=null;}
  p.styleProfile=String(profile?.id??no);p.styleHand=profile?.hand||'R';p.styleClub=club;p.styleSide=team;p.styleNo=no;p.styleRev=rev;p.styleWire=wire;p.styleForm=form;p.styleModel=model;p.styleKey=club.id+'/'+team+'/'+p.styleProfile+'/'+p.role+'/'+p.styleHand+'/'+no+'/'+rev+'/'+form;
  const k=uniforms?.resolvedKit(club,team,wire)||{shirt:team==='home'?'#f5f5f3':club.color,pants:'#f5f5f3',cap:club.color,helmet:club.color,visor:club.color,trim:club.accent||club.color,letters:club.color,outline:'#ffffff',number:club.color,stripe:club.color,socks:club.color,wordmark:club.short||club.mark||'TEAM',capMark:club.mark||'T',pattern:'plain',frontNumber:true,font:'block'};
  this.uniformTextures??=new Map();
  p.kitName=lettering;
  const art=(profile||this.isUniformPreview)?uniformArtId(this,club,team,k):'';
  // Keep JP/KR lettering on software-rendered, custom and offline fallback kits.
  const roster=globalThis.NightRoster26;
  const fallbackName=roster?.korean(profile)||roster?.japanese(profile)?lettering:'';
  const textureKey=JSON.stringify([k,String(no),art,art?p.kitName:fallbackName]);
  if(p.uniformTextureKey!==textureKey){
   const cache=this.uniformTextures,old=cache.get(p.uniformTextureKey);
   if(old)old.refs--;
   let entry=cache.get(textureKey);if(!entry){entry={texture:uniformTexture(k,no,fallbackName),refs:0};cache.set(textureKey,entry);}
   entry.refs++;p.uniformTextureKey=textureKey;p.torsoMat.map=entry.texture;p.torsoMat.userData.uniformBase=k.shirt;p.torsoMat.needsUpdate=true;
   if(cache.size>32)for(const [key,item] of cache){if(cache.size<=32)break;if(item.refs<=0){item.texture.dispose();cache.delete(key);}}
  }
  const sleeve=k.pattern==='contrast'?k.trim:k.shirt;
  const oldJ=p.jerseyMat||this.mat(p.team+'jersey'),newJ=this.mat('kit-sleeve-'+sleeve,sleeve,.92);
  p.root.traverse(m=>{if(m.material===oldJ)m.material=newJ;});
  p.jerseyMat=newJ;p.capMat.color.set(helmetOrCap(p.role)==='helmet'?k.helmet:k.cap);p.visorMat.color.set(k.visor);
  p.accentMat.color.set(k.trim);p.trimMat.color.set(k.outline);p.gearMat?.color.set(k.cap);
  p.pantsMat.color.set(k.pants);p.socksMat.color.set(k.socks);p.uniformBasePants=k.pants;
  const shoe=this.mat('kit-cleats-'+k.cap,k.cap,.5);for(const f of p.feet)f.material=shoe;
  const pantsKey=k.pants+'/'+k.stripe+'/'+k.pattern+'/'+art;
  if(p.pantsKey!==pantsKey){p.pantsKey=pantsKey;p.legMat.map?.dispose();p.legMat.map=this.gl.isSoftwareRenderer?null:pantsTexture(k);p.legMat.color.set(this.gl.isSoftwareRenderer?k.pants:0xffffff);p.legMat.needsUpdate=true;}
  p.team=team;p.no=no;
  for(const ear of p.head.children)if(ear.name==='helmet-ear-cover')ear.visible=ear.userData.side===(p.styleHand==='L'?1:-1);
  const c=p.logoCanvas.getContext('2d');c.clearRect(0,0,64,64);
  // Actual cap lettering rather than the full club badge. Plane already mirrored.
  c.font='900 40px Arial';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=3;
  const mark=k.capMark,letter=contrast(helmetOrCap(p.role)==='helmet'?k.helmet:k.cap);c.strokeStyle=letter==='#ffffff'?'#1d2633':'#ffffff';c.strokeText(mark,32,34,58);c.fillStyle=letter;c.fillText(mark,32,34,58);p.logoTex.needsUpdate=true;
  clearLite(p);removePortrait(p);
  styleMochi(this,p,model,form);
  bindKitArt(this,p,art,k,no,p.kitName);
  if(profile&&humanRig(p))playerResources(()=>this.gl.isSoftwareRenderer?useLite(this,p,profile):stylePortrait(this,p,profile));
 }

 chalkFace(head){const pts=[new T.Vector3(-.051,-.151,.374),new T.Vector3(-.026,-.173,.373),new T.Vector3(0,-.181,.365),new T.Vector3(.026,-.173,.373),new T.Vector3(.051,-.151,.374)];const mouth=this.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.008,6,false),this.mat('mouth',0x70463f),head);mouth.castShadow=false;return mouth;}
 poseArm(player,index,shoulder,hand){
  const side=index?1:-1;
  if(player.mascotRig){const a=player.mascotRig.arm,anchor=[side*a[0],a[1],hand[2]>.25?.18:.025];this.moveLimb(player.arms[index],anchor,hand,a[2]);player.arms[index].scale.y*=.60;if(player.yosiType==='chick')player.arms[index].scale.z*=.55;if(player.isYosi)syncYosiPose(player);return anchor;}
  if(player.isMomonga){
   // The neckless model has paws on the lower torso, not human shoulders.
   // Keep rounded arms short and the bat grip attached; never stretch a paw from the face.
   const a=player.arms[index],gripping=player.role==='batter'&&player.bat?.visible;
   const anchor=new T.Vector3(side*(gripping?.21:.44),gripping?.62:.56,gripping?.31:hand[2]>.25?.23:.06);
   const target=new T.Vector3(...hand),delta=target.clone().sub(anchor),max=gripping?.46:.43;
   if(delta.length()>max&&!gripping){target.copy(anchor).add(delta.setLength(max));player.hands[index].position.copy(target);}
   const end=gripping?new T.Vector3(...hand):target;
   const start=end.clone().add(anchor.clone().sub(end).clampLength(0,max));
   this.moveLimb(a,start.toArray(),end.toArray(),.11);a.scale.y=Math.max(.11,a.scale.y*.58);
   return start.toArray();
  }
  if(player.isMochi){
   // Short rounded sleeves emerge at the sides of the lower body.
   // Arm endpoints still follow the existing grip/release/catch targets.
   const anchor=[side*(player.isMomonga?.43:player.isMie?.31:.42),player.isMomonga?.59:player.isMie?.61:.66,hand[2]>.25?.26:.04];
   this.moveLimb(player.arms[index],anchor,hand,player.isMomonga?.079:player.isMie?.133:.112);if(player.isMie||player.isMomonga)player.arms[index].scale.y*=.65;
   return anchor;
  }
  player.ikState??={arms:[],legs:[]};
  const upper=.29,lower=.28,origin=shoulder.slice(),distance=Math.hypot(...hand.map((v,i)=>v-origin[i]));
  // A small clavicle reach precedes elbow solving; a limb never lengthens.
  if(distance>upper+lower-.012){const shift=Math.min(.10,distance-upper-lower+.012);for(let i=0;i<3;i++)origin[i]+=(hand[i]-origin[i])*shift/distance;}
  const solved=twoBoneIK(origin,hand,[side*.62,-.24,-.62],upper,lower,player.ikState.arms[index]);
  if(!solved.valid){player.ikInvalid=(player.ikInvalid||0)+1;return shoulder;}
  player.ikState.arms[index]=solved.pole;player.ikResidual=Math.max(player.ikResidual||0,solved.residual);
  const elbow=solved.joint,end=solved.end;
  // Equipment grips stay attached. An unreachable pose is clamped here and
  // recorded, rather than silently stretching the forearm.
  if(solved.residual>.002)player.hands[index].position.set(...end);
  this.moveLimb(player.arms[index],origin,elbow,.085);
  const cuffStart=elbow.map((v,i)=>v+(origin[i]-v)*.22);
  this.moveLimb(player.cuffs[index],cuffStart,elbow,.089);
  this.moveLimb(player.forearms[index],elbow,end,.063);
  return elbow;
 }
 // Visual contact correction in scene coordinates. Preserve every official
 // position, clock, result and collision; only the normal human rig moves.
 alignHand(actor,index,x,y,z,weight,maxShift=.42){
  if(actor.isMochi||actor.simpleVariety||weight<=0)return;
  const target=actor.body.worldToLocal(this.scene.localToWorld(new T.Vector3(x,y,z))),hand=actor.hands[index];
  const offset=target.sub(hand.position),length=offset.length();if(!Number.isFinite(length)||length>1.1)return;
  hand.position.addScaledVector(offset,weight*Math.min(1,maxShift/Math.max(.001,length)));
  this.poseArm(actor,index,[index?.245:-.245,.94,0],hand.position.toArray());
 }
 alignBatContact(actor,elapsed,contact3D=null){
  if(actor.isMochi||actor.simpleVariety||elapsed>.13||!actor.bat.visible)return;
  const weight=1-NightMatchQuality.ease(elapsed/.13);
  const point=contact3D?.point,valid=point&&Number.isFinite(point.x+point.y+point.z);actor.root.updateWorldMatrix(true,true);
  const target=actor.body.worldToLocal(this.scene.localToWorld(new T.Vector3(valid?point.x:0,valid?point.y:1.08,valid?point.z:0))),dir=target.clone().sub(actor.bat.position),length=dir.length();
  const recordedGrip=contact3D?.grip,recordedTip=contact3D?.tip;
  if(length<.06&&recordedGrip&&recordedTip&&[...Object.values(recordedGrip),...Object.values(recordedTip)].every(Number.isFinite)){
   // The contact solver's bat axis also handles an inner pitch that would
   // otherwise be almost coincident with the uncorrected visual grip.
   const from=actor.body.worldToLocal(this.scene.localToWorld(new T.Vector3(recordedGrip.x,recordedGrip.y,recordedGrip.z))),to=actor.body.worldToLocal(this.scene.localToWorld(new T.Vector3(recordedTip.x,recordedTip.y,recordedTip.z)));
   dir.copy(to).sub(from);
  }else if(length<.06||length>1.7)return;
  if(dir.lengthSq()<1e-8)return;dir.normalize();
  // Jammed inside contact can use the near end of the barrel; forcing every
  // ball onto one sweet-spot point would need a discontinuous wrist jump.
  const barrelAt=valid?clamp(length+.44,.42,.72):.72;
  const anchor=target.addScaledVector(dir,-barrelAt),delta=anchor.sub(actor.bat.position),distance=delta.length();
  actor.bat.position.addScaledVector(delta,weight*Math.min(1,.46/Math.max(.001,distance)));
  const rotation=new T.Quaternion().setFromUnitVectors(Y,dir);actor.bat.quaternion.slerp(rotation,weight);
  // The recorded point is the official ball centre, not a point on the bat.
  // Keep it fixed and put the real barrel surface one rendered ball radius
  // away, along the recorded contact normal (never toward the camera).
  if(valid){
   actor.root.updateWorldMatrix(true,true);
   const origin=actor.bat.localToWorld(new T.Vector3(0,barrelAt,0)),axis=actor.bat.localToWorld(new T.Vector3(0,barrelAt+1,0)).sub(origin).normalize();
   const n=contact3D.normal,normal=new T.Vector3(n?.x||0,n?.y||0,n?.z||0).transformDirection(this.scene.matrixWorld);
   normal.addScaledVector(axis,-normal.dot(axis));
   if(normal.lengthSq()<1e-8){normal.set(0,0,1).transformDirection(this.scene.matrixWorld).addScaledVector(axis,-new T.Vector3(0,0,1).transformDirection(this.scene.matrixWorld).dot(axis));}
   if(normal.lengthSq()<1e-8)normal.set(0,1,0).addScaledVector(axis,-axis.y);
   normal.normalize();
   const ray=new T.Ray(origin,normal),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3();let barrelRadius=0;
   actor.bat.traverseVisible(mesh=>{
    if(actor._gear?.barrel&&mesh!==actor._gear.barrel)return;
    if(!mesh.isMesh)return;const geometry=mesh.geometry,positions=geometry.attributes.position,index=geometry.index,count=index?index.count:positions.count;
    for(let i=0;i<count;i+=3){a.fromBufferAttribute(positions,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(positions,index?index.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(positions,index?index.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld);if(ray.intersectTriangle(a,b,c,false,hit))barrelRadius=Math.max(barrelRadius,hit.distanceTo(origin));}
   });
   if(barrelRadius>0&&barrelRadius<.6){
    const radius=BALL_RADIUS*(this.ball?.scale?.x??NightFieldVisuals.BALL_MESH_SCALE),offset=normal.multiplyScalar(-(barrelRadius+radius)*weight),world=actor.bat.getWorldPosition(new T.Vector3());
    actor.bat.position.copy(actor.body.worldToLocal(world.add(offset)));
   }
  }
  const grip=new T.Vector3(0,1,0).applyQuaternion(actor.bat.quaternion);
  // Keep both grips within the arms' bounded reach before solving elbows.
  // Move the chest slightly towards an outside/low contact while retaining
  // the bat's world-space transform. Clamping each hand independently would
  // detach it from the handle, most visibly on an opposite-field bunt.
  const reach=new T.Vector3(),targets=[0,1].map(i=>actor.bat.position.clone().addScaledVector(grip,batGripOffset(actor,i)));
  for(let pass=0;pass<3;pass++)for(let i=0;i<2;i++){
   const offset=targets[i].clone().sub(reach).sub(new T.Vector3(i?.245:-.245,.94,0)),length=offset.length();
   if(length>.662)reach.addScaledVector(offset,(length-.662)/length).clampLength(0,.24);
  }
  if(reach.lengthSq()>1e-10){actor.body.position.add(reach.clone().multiply(actor.body.scale).applyQuaternion(actor.body.quaternion));actor.bat.position.sub(reach);}
  for(let i=0;i<2;i++){actor.hands[i].position.copy(actor.bat.position).addScaledVector(grip,batGripOffset(actor,i));this.poseArm(actor,i,[i?.245:-.245,.94,0],actor.hands[i].position.toArray());}
 }
 poseLeg(player,index,hip,foot){
  if(player.isYosi)syncYosiPose(player);
  let knee,end=foot;
  if(humanRig(player)){
   player.ikState??={arms:[],legs:[]};
   const hipPoint=new T.Vector3(...hip);
   if(player._surfacePose&&player.pelvis)hipPoint.sub(player.pelvis.position).applyQuaternion(player.pelvis.quaternion).add(player.pelvis.position);
   else if(player._hipYaw)hipPoint.applyAxisAngle(Y,player._hipYaw);
   const origin=player._surfacePose?hipPoint.multiply(player.body.scale).applyQuaternion(player.body.quaternion).add(player.body.position).toArray():hipPoint.toArray();if(!player._surfacePose)origin[1]+=Math.max(-.20,Math.min(.08,player.body.position.y));
   const solved=twoBoneIK(origin,foot,[0,.08,1],.245,.24,player.ikState.legs[index]);
   if(!solved.valid){player.ikInvalid=(player.ikInvalid||0)+1;return;}
   knee=solved.joint;end=solved.end;player.ikState.legs[index]=solved.pole;player.ikResidual=Math.max(player.ikResidual||0,solved.residual);
   // Foot targets remain the ground contacts. Hip settles towards a remote
   // target up to a small visual allowance before the leg is rendered.
   if(solved.residual>.002){const d=Math.hypot(...foot.map((v,i)=>v-origin[i])),shift=Math.min(.13,solved.residual+.002);for(let i=0;i<3;i++)origin[i]+=(foot[i]-origin[i])*shift/Math.max(.001,d);const adjusted=twoBoneIK(origin,foot,[0,.08,1],.245,.24,solved.pole);knee=adjusted.joint;end=adjusted.end;}
   hip=origin;
  }else knee=[(hip[0]+foot[0])*.5,(hip[1]+foot[1])*.5,(hip[2]+foot[2])*.5+.065];
  this.moveLimb(player.legs[index],hip,knee,player.isMochi?.116:.104);
  this.moveLimb(player.shins[index],knee,end,.079);
  const sockTop=knee.map((v,i)=>v+(end[i]-v)*.42);
  this.moveLimb(player.socks[index],sockTop,end,.083);
 }

 resetActorPresentation(p){
  if(!p)return;
  p._closeFootLock=null;
  if(p._closeGloveMoved&&p.glove){p.hands[0].add(p.glove);p._closeGloveMoved=false;}
  if(p._batPresentation){for(const m of p._batPresentation)m.visible=true;p.bat.visible=p.role==='batter';delete p._batPresentation;}
  if(p._reactionGlove!==undefined){p.glove.visible=p._reactionGlove;delete p._reactionGlove;}
  if(!p.simpleVariety){p.body.scale.set(p.bodyBuild||1,p.role==='catcher'?.83:1,p.bodyDepth||1);p.head.rotation.z=0;for(const hand of p.hands||[])if(p._closeHandPose)hand.rotation.set(0,0,0);else hand.rotation.z=0;p.bat?.scale.setScalar(1);p.glove?.scale.set(1,1,1);}
  p._closeHandPose=false;p._hipYaw=0;p._faceFocus=0;p._faceMood=0;p._portraitBlink=1;
  p.pelvis?.rotation.set(0,0,0);for(const fold of p.compressionFolds||[]){fold.visible=false;fold.material.opacity=0;}
  if(humanRig(p)){
   for(let i=0;i<(p.brows?.length||0);i++){const side=i?1:-1;p.brows[i].rotation.z=side*-.08;p.brows[i].position.y=BROW_HEIGHT;}
   for(let i=0;i<(p.eyes?.length||0);i++)p.eyes[i].position.x=(i?1:-1)*.143;
   if(p.mouth){p.mouth.scale.set(1,1,1);p.mouth.position.set(0,0,0);}
  }
 }
 finishHumanExpression(actor,g=null){
  if(!humanRig(actor))return;
  const neutral=g?.phase==='intro',focus=neutral?0:clamp(actor._faceFocus||0,0,1);
  let mood=neutral?0:clamp(actor._faceMood||0,-1,1);
  const contactKind=g?.phase==='field'&&actor.role==='batter'?NightPlayFeel.contactKind(g.hit):actor.contactVisual?.kind;
  if(!neutral&&contactKind==='jammed'&&actor.swingActive)mood=Math.min(mood,-.55);
  if(g?.phase==='ended'&&g.homeScore!==g.awayScore)mood=actor.team===(g.homeScore>g.awayScore?'home':'away')?.72:-.60;
  const happy=Math.max(0,mood),worried=Math.max(0,-mood);
  for(let i=0;i<(actor.brows?.length||0);i++){
   const side=i?1:-1,brow=actor.brows[i];brow.rotation.z=side*(-.08+focus*.32-happy*.055-worried*.18);brow.position.y=BROW_HEIGHT-focus*.012+happy*.010+worried*.016;
  }
  const gaze=neutral?0:clamp(actor.head.rotation.y,-.5,.5)*.018;
  for(let i=0;i<(actor.eyes?.length||0);i++)actor.eyes[i].position.x=(i?1:-1)*.143+gaze;
  if(actor.mouth){const shape=1-focus*.10+happy*.14-worried*.60;actor.mouth.scale.y=shape;actor.mouth.position.y=-.166*(1-shape);}
  express(actor,g,focus,mood,contactKind,actor._portraitBlink);
 }
 finishHumanTorso(actor){
  if(!humanRig(actor))return;
  if(actor._lite04)fitLite(actor);else fitPortrait(actor);
  // The existing body remains the chest and owns the official equipment
  // handoff. Its waist follows the separate hip clock, with bounded twist.
  if(actor.pelvis)actor.pelvis.rotation.y=clamp((actor._hipYaw||0)-actor.body.rotation.y,-.30,.30);
  const bend=clamp(actor.body.rotation.z,-.35,.35),forward=Math.max(0,actor.body.rotation.x),twist=actor.pelvis?.rotation.y||0;
  for(const fold of actor.compressionFolds||[]){
   const side=fold.userData.side,compression=clamp(-side*bend*5+forward*.30+Math.max(0,-side*twist),0,1);
   fold.visible=compression>.035;fold.material.opacity=Math.sqrt(compression)*.32;
   fold.material.color.copy(actor.torsoMat.color).multiplyScalar(.36);
   // The same short folds compress vertically; no geometry is allocated or
   // accumulated during a pose, replay seek, substitution or quality change.
   const shirt=actor.normalJersey||actor.jerseyPlaceholder;
   fold.scale.x=side*(shirt?.scale.x||1);fold.scale.z=shirt?.scale.z||1;fold.scale.y=.65+.35*compression;fold.rotation.z=-side*Math.min(.08,Math.abs(twist)*.28);
  }
 }
 animatePlayer(p,x,z,angle,time,running=false,pose=0,pace=1,introMotion=null){
  const phaseNo=posePhaseNumber(p);
  if(p.simpleVariety){const weight=introMotion?introMotion.gaitWeight:running?1:0,k=introMotion?Math.sin(introMotion.gaitPhase+phaseNo)*weight:running?Math.sin(time*.014*pace+phaseNo):0;p.root.position.set(x,Math.abs(k)*.06,z);p.root.rotation.y=angle;p.root.visible=p.shadow.visible=true;p.shadow.position.set(x,.04,z);p.body.rotation.x=.06+.08*weight;p.head.rotation.y=0;if(introMotion)p.head.rotation.x=0;for(let i=0;i<2;i++){p.legs[i].rotation.x=k*(i?1:-1)*.8;p.arms[i].rotation.x=k*(i?-1:1)*.65;if(introMotion)p.arms[i].rotation.z=0;}return;}
  if(p._reactionGlove!==undefined){p.glove.visible=p._reactionGlove;delete p._reactionGlove;}
  this.resetActorPresentation(p);p.ikResidual=0;p._airborne=false;p._surfacePose=null;p._braceFoot=null;p._renderTime=time;
  const m=p.motionStyle||window.NightGame.movementStyle({no:p.no}),Q=NightMatchQuality;
  const tracked=p.liveGait&&!p.isMochi&&!p.simpleVariety?Q.gait(p,{x,z,time,running,pace,angle,play:p.liveGait,id:p.profileId}):null;
  p._plantPlay=p.liveGait||this._renderGame?.pitch||this._renderGame?.field||null;
  const cycle=introMotion?introMotion.gaitPhase*(p.isMochi?1.4:1)+m.phase:tracked?tracked.phase:time*.012*(p.isMochi?1.6:1)*(.74+.26*pace)*m.cadence+m.phase;
  const blend=introMotion?introMotion.gaitWeight:tracked?tracked.weight:running?1:0,moving=introMotion?blend>0:running||!!tracked&&blend>.06,sprint=moving?Math.sin(cycle)*pace*blend:0;
  if(tracked)angle=tracked.angle;p._gaitPhase=cycle;p._running=moving;p._footGrounded=[false,false];
  p.root.position.set(x,introMotion?Math.abs(Math.sin(cycle))*.065*pace*blend:running?Math.abs(Math.sin(cycle))*.065*pace:0,z);p.root.rotation.y=angle;p.root.visible=true;p.shadow.visible=true;p.shadow.position.set(x,.04,z);
  const idle=!introMotion&&!running&&time>0?Math.sin(time*.0034+phaseNo*1.1):0;
  p.body.rotation.set(m.lean*pace*blend,sprint*.12*m.arm,sprint*.09);
  if(humanRig(p)){p._hipYaw=p.body.rotation.y*.58;p._faceFocus=blend*.30;}
  p.body.position.x=0;p.body.position.z=0;p.body.position.y=(-.045-Math.abs(sprint)*.025)*blend+(1-blend)*(p.role!=='pitcher'&&p.role!=='batter'&&time>0?-.010+idle*.010:0);
  p.head.rotation.y=0;p.head.rotation.x=0;
  if(p.isMochi){
   const bounce=introMotion?.gaitWeight!=null?.5+(Math.abs(Math.sin(cycle))-.5)*blend:running?Math.abs(Math.sin(cycle)):.5+.5*idle;
   p.body.position.y=introMotion?(-.02+Math.abs(Math.sin(cycle))*.035)*blend:running?-.02+bounce*.035:idle*.012;
   poseFinish(p.mochiParts,time,running,sprint,idle,this.qualityBudget?.name==='low');
   p.mochiParts.model.scale.set(1+bounce*.012,1-bounce*.018,1+bounce*.012);
   if(p.isMie)p.mochiParts.tail.rotation.y=(running?sprint*.45:idle*.13);
   if(p.mascotRig){const y=p.isStudioUG?p.mochiParts.ugParts[p.styleModel]:p.mochiParts.yosiParts[p.yosiType];y.tail.rotation.y=running?sprint*.28:idle*.07;for(const [i,e] of y.ears.entries()){const sign=i?1:-1;e.rotation.z=e.userData.baseTilt+sign*(running?sprint*.065:idle*.018);e.rotation.x=running?Math.abs(sprint)*.09:idle*.022;}}
   if(p.isMomonga){const tail=p.mochiParts.momonga.tail;tail.rotation.y=running?sprint*.22:idle*.065;tail.rotation.z=running?sprint*.07:idle*.025;animateMomongaForm(p,sprint,idle,running);}
  }
  if(p.isMochi){const blink=time>0&&(time*.001+phaseNo*1.37)%3.8<.11;mochiExpression(this,p,blink?'blink':'neutral');}
  if(p.eyes){
   const blinkPhase=time>0?(time*.001+phaseNo*1.37)%3.8:1;
   const blink=blinkPhase<.11?Math.max(.12,Math.abs(blinkPhase-.055)/.055):1;
   p._portraitBlink=blink;for(const eye of p.eyes)eye.scale.y=blink;
  }
  for(let i=0;i<2;i++){
   const side=i?1:-1,foot=p.feet[i],hand=p.hands[i],kick=introMotion?Math.max(0,Math.cos(cycle)*side)*pace*blend:running?Math.max(0,Math.cos(cycle)*side)*pace:0;
   const planted=introMotion&&moving&&!p.isMochi?Q.foot(cycle,side,blend*Math.min(1,pace),m.stride):tracked&&moving?Q.foot(cycle,side,tracked.weight,m.stride):null;
   foot.position.set(side*.17,.12+(planted?planted.lift:kick*.15),.10+(planted?planted.z:side*sprint*.30*m.stride));
   foot.rotation.x=planted?planted.roll:running?-side*sprint*.30:0;
   if(p.mascotRig){const a=p.mascotRig.foot;foot.position.set(side*a[0],a[1]+kick*.072,.03+side*sprint*.10);}
   else if(p.isMochi)foot.position.set(side*(p.isMomonga?.135:p.isMie?.16:.20),(p.isMomonga?.12:.145)+kick*.072,.03+side*sprint*.10);
   p._footGrounded[i]=planted?planted.lift<.003:kick<.025;
   this.poseLeg(p,i,[side*.15,.46,0],[foot.position.x,foot.position.y+.035,foot.position.z]);
   hand.position.set(side*(.40-.13*blend),.67+.15*blend-side*sprint*.12*m.arm,.10-side*sprint*.26*m.arm);
   if(p.mascotRig){const a=p.mascotRig.arm;hand.position.set(side*a[3],a[4]+(introMotion?.gaitWeight!=null?.04*blend-side*sprint*.07:running?.04-side*sprint*.07:0),.04-side*sprint*.09);}
   else if(p.isMochi)hand.position.set(side*(p.isMomonga?.54:p.isMie?.45:.54),(p.isMomonga?.48:.58)+(introMotion?.gaitWeight!=null?.06*blend-side*sprint*.06:running?.06-side*sprint*.06:0),.07-side*sprint*.09);
   this.poseArm(p,i,[side*.245,.94,0],hand.position.toArray());
  }
  if(p.role==='fielder'&&introMotion){
   // Blend the planted stance continuously, never reset the whole rig on one frame.
   const ready=1-blend;p.body.rotation.x+=(.14-p.body.rotation.x)*ready;
   p.body.position.y+=((p.isMochi?0:-m.ready)-p.body.position.y)*ready;
   for(let i=0;i<2;i++){
    const side=i?1:-1,foot=p.feet[i],hand=p.hands[i];
    const fx=p.mascotRig?p.mascotRig.foot[0]:p.isMomonga?.135:p.isMie?.16:p.isMochi?.20:.23;
    const fy=p.mascotRig?p.mascotRig.foot[1]:p.isMomonga?.12:p.isMochi?.145:.12;
    foot.position.x+=(side*fx-foot.position.x)*ready;foot.position.y+=(fy-foot.position.y)*ready;
    foot.position.z+=((p.isMochi?.03:.10)-foot.position.z)*ready;foot.rotation.x*=blend;
    this.poseLeg(p,i,[side*.15,.46,0],[foot.position.x,foot.position.y+.035,foot.position.z]);
    const hx=p.mascotRig?p.mascotRig.arm[3]:p.isMomonga?.54:p.isMie?.45:p.isMochi?.54:.27;
    const hy=p.mascotRig?p.mascotRig.arm[4]:p.isMomonga?.48:p.isMochi?.58:.57;
    hand.position.x+=(side*hx-hand.position.x)*ready;hand.position.y+=(hy-hand.position.y)*ready;
    hand.position.z+=((p.isMochi?.16:.31)-hand.position.z)*ready;
    this.poseArm(p,i,[side*.245,.94,0],hand.position.toArray());
   }
  }else if(p.role==='fielder'&&!running&&blend<.12){
   p.body.rotation.x=.14;p.body.position.y=p.isMochi?0:-m.ready;
   for(let i=0;i<2;i++){const side=i?1:-1;p.feet[i].position.x=side*.23;this.poseLeg(p,i,[side*.15,.46,0],[side*.23,.155,.10]);p.hands[i].position.set(side*(p.isMochi?.46:.27),.57,p.isMochi?.36:.31);this.poseArm(p,i,[side*.245,.94,0],p.hands[i].position.toArray());}
  }
  if(p.role==='pitcher'){
   const side=p.throwHand==='L'?-1:1,arm=side===1?1:0,glove=1-arm,lead=glove;
   if(p.glove.parent!==p.hands[glove])p.hands[glove].add(p.glove);
   const form=window.NightGame?.PITCH_FORMS?.[p.pitchForm]||window.NightGame?.PITCH_FORMS?.overhand||{x:.76,h:2.10,lift:.48,cockX:.38,cockY:1.35,lean:.03};
   const rawWind=clamp(pose,0,1),wind=p.deliveryRhythm==='double'&&p.releaseProgress==null?clamp(rawWind+.052*Math.sin(rawWind*Math.PI*4),0,1):rawWind,release=p.releaseProgress!=null,d=deliveryPose(wind,release,p.releaseProgress==null?0:p.releaseProgress/.26),lift=d.lift,reach=d.arm,follow=d.follow;
   if(humanRig(p)){p._hipYaw=side*(release?-.25*follow:lift*.30+(d.hip-d.chest)*.41);p._faceFocus=clamp(lift*.40+reach*.65+follow*.20,0,1);}
   const mix=(a,b,t)=>a+(b-a)*t,quick=p.deliveryLeg??(p.fromSet?.42:1);
   const step=release?.30:d.stride*.30;
   if(p.isMochi)p.body.position.y=0;
   if(wind===0&&!release&&time>0)p.body.position.y=idle*.011;
   p.feet[lead].position.y=(p.mascotRig?p.mascotRig.foot[1]:.12)+lift*form.lift*quick*(p.isMochi?.40:1);p.feet[lead].position.z=-lift*.18*quick+step;this.poseLeg(p,lead,[side*-.15,.46,0],p.feet[lead].position.toArray());
   // At release (root scale 2), the hand matches the flight's initial
   // x/height/z; the remaining motion is a continuous follow-through.
   const handX=release?mix(form.x/2,-.12,follow):mix(mix(p.fromSet?.22:.36,form.cockX,lift),form.x/2,reach);
   const handY=release?mix(form.h/2,.60,follow):mix(mix(p.fromSet?.87:.70,form.cockY,lift),form.h/2,reach);
   const handZ=release?mix(.30,.46,follow):mix(.08-lift*.35,.30,reach)+(p.isMomonga?.16*(1-reach)*(1-lift):0);
   const throwing=[side*handX,handY,handZ];
   p.hands[arm].position.set(...throwing);this.poseArm(p,arm,[side*.245,.94,0],throwing);
   p.hands[glove].position.set(-side*(p.isMochi?.36:.22),.88+lift*.08,p.isMomonga?.56:p.isMochi?.49:.30);this.poseArm(p,glove,[-side*.245,.94,0],p.hands[glove].position.toArray());
   // Pelvis settles before the chest; the arm reaches only at release.
   p.body.rotation.y=side*(release?-.25*follow:lift*.30+(d.hip-d.chest)*.16);
   p.body.rotation.z=side*(release?-form.lean*follow:form.lean*lift);
   p.body.rotation.x=release?(.29+.06*(p.fatigueVisual||0))*follow:.055*d.brace;
   p.hands[arm].rotation.z=side*(release?-.18*follow:(d.wrist-d.arm)*.14);
   if(!p.isMochi&&!release){p.body.position.y-=.035*d.brace;p.body.position.z=.055*d.brace;}
   if(release){p.body.position.z=.11*follow;p.feet[arm].position.y+=.12*Math.sin(Math.PI*follow);p.feet[arm].position.z-=.15*follow;this.poseLeg(p,arm,[side*.15,.46,0],p.feet[arm].position.toArray());}
  }
  if(p.role==='batter'){
   const side=p.batHand==='L'?-1:1,front=side===1?0:1;
   const sw=!!p.swingActive||pose>0,swing=clamp(pose*2,0,1),finish=p.contactVisual;
   const swingShape=Q.swingShape(swing*.38,!!p.missedSwing,p.swingTiming),turn=sw?(finish?.turn??(p.powerSwing?1.12:1))*swingShape.over:1;
   const m=window.NightGame.battingMotion(p.batForm,p.pitchProgress??0,swing,sw);
   const wag=!sw&&m.load===0&&time>0?Math.sin(time*.0056):0,wagC=!sw&&m.load===0&&time>0?Math.cos(time*.0056):0;
   p.body.position.y=-m.crouch+(sw?-.025*m.step:-.011+Math.abs(wag)*.011);
   p.body.rotation.y=side*(m.stance*(1-swing)+(sw?-m.turn*swing*turn:m.load*.17));
   p.body.rotation.x=m.crouch*.9+(sw?(finish?.brace||0)+.07*Math.sin(swing*Math.PI)+swingShape.lean:0);
   if(!p.isMochi&&!p.bunting){p.body.rotation.z=side*(sw?-.06*swingShape.weight:.035*m.load);p.body.position.z=sw?.06*swingShape.weight:-.04*m.load;}
   if(sw&&finish){const effort=Math.sin(Math.PI*swing);p.body.rotation.z+=side*(finish.bend||0)*effort*.13;p.body.rotation.y+=side*(finish.slice||0)*effort*.10;p.body.position.x+=side*(finish.reach||0)*effort*.025;p.head.rotation.x-=(finish.lift||0)*effort*.10;}
   if(humanRig(p)){p._hipYaw=p.body.rotation.y+(p.bunting?0:sw?-side*.18*Math.sin(Math.PI*swing):side*.08*m.load);p._faceFocus=p.bunting?.65:sw?.45+.40*Math.sin(Math.PI*swing):m.load*.45;}
   for(let i=0;i<2;i++){
    const foot=p.feet[i],sign=i?1:-1,isFront=i===front;
    foot.position.x=sign*.17*m.width-(isFront?side*m.step*.10:0);
    foot.position.z=.10+(isFront?m.stance*.34+m.step*m.stride-m.load*.08:-m.stance*.12);
    foot.position.y=.12+(isFront?m.lift*(p.isMochi?.45:1):0);
    if(p.mascotRig)foot.position.y+=p.mascotRig.foot[1]-.12;
    if(p.isMochi){foot.position.x=sign*(p.mascotRig?p.mascotRig.foot[0]:p.isMomonga?.135:.20)-(isFront?side*m.step*.06:0);foot.position.z*=.55;}
    if(!isFront&&sw&&p.powerSwing)foot.rotation.x=-.20*Math.sin(Math.PI*swing);
    this.poseLeg(p,i,[sign*.15,.46,0],[foot.position.x,foot.position.y+.035,foot.position.z]);
   }
   // All styles share the same swing clock. Only the visible stance, load,
   // stride and finish vary; the ball contact judgment stays in game.js.
   const startTilt=m.batTilt+wagC*.075;
   p.bat.position.set(side*(sw?.34-.14*swing:.34),m.batHeight+wag*.012-(sw?.10*swing:0),.27+(sw?.10*swing:0));
   p.bat.rotation.set(.12+wag*.085,sw?-side*swing*3.5*turn:0,side*(sw?startTilt+(-m.finish*turn-startTilt)*swing:startTilt));
   if(sw&&finish&&!p.bunting){
    p.bat.position.z+=.20*(finish.reach||0)-.16*(finish.bend||0);
    p.bat.rotation.y+=side*.46*(finish.slice||0);
   }
   if(p.bunting){
    const give=sw?Math.sin(Math.PI*clamp(swing*1.2,0,1)):0;
    p.bat.position.set(-side*.05,.82-.018*give,.42-.065*give);p.bat.rotation.set(0,0,side*Math.PI/2);
   }
   // Attach both hands to the grip rather than leaving them in a fixed pose.
   if(p.isMomonga){
    // Lower the grip, pull the bat in front of the torso and shorten the cross-body reach.
    p.bat.position.set(side*(p.bunting?.03:.16-.055*swing),p.bunting?.63:clamp(m.batHeight-.20,.58,.70)-.025*swing,p.bunting?.43:.43+.025*swing);
   }else if(p.isMochi)p.bat.position.z+=.20;
   const grip=new T.Vector3(0,1,0).applyEuler(p.bat.rotation);
   for(let i=0;i<2;i++){
    const offset=batGripOffset(p,i);
    p.hands[i].position.copy(p.bat.position).addScaledVector(grip,offset);
   }
   if(!p.isMochi&&!p.bunting&&sw&&swing>.74&&V.hash(p.profileId||p.no)%3===0){
    const off=1-front,sign=off?1:-1,w=V.smooth((swing-.74)/.26);
    p.hands[off].position.lerp(new T.Vector3(sign*.38,.73,.18),w*.85);
   }
   const elbows=[0,1].map(i=>this.poseArm(p,i,[i?.245:-.245,.94,0],p.hands[i].position.toArray()));
   if(p.elbowGuard){
    const leadElbow=elbows[front];
    p.elbowGuard.position.set(leadElbow[0],leadElbow[1],leadElbow[2]+.03);
   }
  }
  if(!introMotion&&!motionReduced())Motion391.actorMotion(this,p,pose,time);
  this.finishHumanTorso(p);this.finishHumanExpression(p);
 }
 actionPivot(player,kind,lower){
  player._surfacePose=kind;
  const pivot=new T.Vector3(0,.46,0),rotated=pivot.clone().multiply(player.body.scale).applyQuaternion(player.body.quaternion);
  player.body.position.set(pivot.x-rotated.x,pivot.y-rotated.y-lower,pivot.z-rotated.z);
 }
 actionHand(player,index,point){
  player.body.updateMatrix();const local=new T.Vector3(...point).applyMatrix4(new T.Matrix4().copy(player.body.matrix).invert());
  player.hands[index].position.copy(local);this.poseArm(player,index,[index?.245:-.245,.94,0],local.toArray());
 }
 poseRunner(player,runner,elapsed,ball,homeRun=false,direction=null){
  const m=player.motionStyle||window.NightGame.movementStyle({no:player.no});
  const slideAge=runner.slide?(elapsed-runner.slide.time)*.48/(runner.slide.span||.48):-1;
  if(slideAge>=0&&slideAge<.48){
   const slide=window.NightGame.actionEnvelope(slideAge,.48),head=runner.slide.returning||m.slide==='head';
   player.body.rotation.x=(head?1.23:-1.02)*slide;
   player.body.rotation.z=(head?.10:-.18)*slide;this.actionPivot(player,'slide',(head?.16:.21)*slide);
   for(let i=0;i<2;i++){
    const sign=i?1:-1;player.feet[i].position.z=(head?-.44:(i?.39:.62))*slide;
    player.feet[i].position.y=(player.mascotRig?.foot?.[1]??(player.isMochi?.145:.12))+(head?.10:.035)*slide;player.feet[i].rotation.x=(head?-.28:.14)*slide;
    this.poseLeg(player,i,[sign*.15,.46,0],player.feet[i].position.toArray());
    this.actionHand(player,i,[sign*.27,.70-slide*(head?.52:.43),.15+(head?1.03:-.44)*slide]);
   }
  }else if(homeRun&&runner.batter&&runner.progress>=.15&&runner.progress<3.999){
   const wave=window.NightGame.actionEnvelope(runner.progress%1,1);
   const kind=player.isMochi?'mochi-wave':(direction?.gesture||m.celebration);
   if(player.isMochi)mochiExpression(this,player,'happy');
   if(kind==='quiet')return;
   const indices=kind==='clap'||kind==='mochi-wave'?[0,1]:[1];
   for(const i of indices){
    const side=i?1:-1;
    const hand=kind==='mochi-wave'?[side*.43,.73+wave*.30,.16]:kind==='clap'?[side*(.12+.09*Math.abs(Math.sin(elapsed*9))),1.01,.35]:kind==='salute'?[side*.26,1.16+wave*.13,.24]:kind==='wave'?[side*(.32+.08*Math.sin(elapsed*7)),.87+wave*.36,.13]:[side*.31,.85+wave*(kind==='point'?.57:.36),.20+wave*.15];
    player.hands[i].position.set(...hand);this.poseArm(player,i,[side*.245,.94,0],hand);
   }
  }else if(runner.runTurn&&elapsed-runner.runTurn.time>=0&&elapsed-runner.runTurn.time<.24){
   const brake=window.NightGame.actionEnvelope(elapsed-runner.runTurn.time,.24);
   player.body.rotation.x-=.28*brake;player.body.position.y-=.10*brake;
   for(let i=0;i<2;i++){const sign=i?1:-1;player.feet[i].position.x=sign*(.15+.14*brake);this.poseLeg(player,i,[sign*.15,.46,0],player.feet[i].position.toArray());}
  }else if(runner.readingFly||runner.needsTag){
   const facing=Math.atan2(ball.x-runner.x,ball.y-runner.y)-player.root.rotation.y;
   player.head.rotation.y=clamp(Math.atan2(Math.sin(facing),Math.cos(facing)),-.75,.75);
   if(!runner.running){
    player.body.rotation.x=.16;player.body.position.y=-.11;for(let i=0;i<2;i++){const sign=i?1:-1;player.feet[i].position.x=sign*.24;this.poseLeg(player,i,[sign*.15,.46,0],player.feet[i].position.toArray());}
   }
  }
  if(!motionReduced())Motion391.runMotion(this,player,runner,elapsed,homeRun);
  const tagAge=elapsed-(runner.taggedAt??-10);if(tagAge>=0&&tagAge<.32){const w=Math.sin(Math.PI*tagAge/.32);player.body.rotation.z+=.26*w;player.body.rotation.x-=.18*w;player.head.rotation.y+=.25*w;}
 }
 poseIdleMatch(g,time){
  if(!g||!this.pitcher||motionReduced())return;
  const fatigue=g.pitchFatigue(),pressure=g.crowdExcitement?.()||0,P=NightMatchPolish;
  const pitcher=this.pitcher,p=P.idlePose(g.pitcher,'pitcher',time,g.phaseTime,pressure,fatigue),batter=this.batter,b=P.idlePose(g.batter,'batter',time,g.phaseTime,pressure,0);
  if(!pitcher.isMochi&&!pitcher.simpleVariety){
   const idle=V.idle(g.pitcher,'pitcher',g.phaseTime,time);
   pitcher.body.rotation.x+=p.lean+idle.breath;pitcher.body.position.y+=p.bob;pitcher.head.rotation.y=p.look+(idle.variant===0?idle.look*idle.gesture:0);
   const gloveIndex=pitcher.throwHand==='L'?1:0,glove=pitcher.hands[gloveIndex];
   if(idle.variant===1){glove.position.y+=idle.gesture*.15;glove.position.z+=idle.gesture*.04;this.poseArm(pitcher,gloveIndex,[gloveIndex?.245:-.245,.94,0],glove.position.toArray());}
   const handIndex=pitcher.throwHand==='L'?0:1,hand=pitcher.hands[handIndex];
   if(g.regularPlay&&fatigue>=.40){
    const strength=clamp((fatigue-.35)/.55,0,1),t=g.phaseTime/1000;
    const breath=(.5-.5*Math.cos(t*5.6))*strength;
    pitcher.body.rotation.x+=.13*breath;pitcher.body.position.y-=.045*breath;
    pitcher.head.rotation.x+=.16*breath;
    const cycle=(t+.18)%4.6,sign=handIndex?1:-1;
    const stroke=Math.sin(Math.PI*clamp(cycle/1.25,0,1))**2;
    const wipe=(g.pitchingLine(g.pitcher)?.pitches||0)%2===0;
    if(stroke>0){
     const target=wipe?[sign*(.08+.14*Math.cos(cycle*3)),1.27,.31]:[sign*(.39+.09*Math.sin(cycle*5)),.91-.18*Math.cos(cycle*5),.32];
     hand.position.lerp(new T.Vector3(...target),stroke);
     pitcher.body.rotation.z+=sign*.10*stroke;
     pitcher.head.rotation.x+=wipe?.18*stroke:0;
     this.poseArm(pitcher,handIndex,[sign*.245,.94,0],hand.position.toArray());
    }
   }else if((fatigue>.36||idle.variant===3)&&g.phaseTime<650){
    const sign=handIndex?1:-1;pitcher.body.rotation.x+=.24*p.gesture;pitcher.body.position.y-=.16*p.gesture;hand.position.set(sign*(.26+.08*p.gesture),.71-.38*p.gesture,.14+.08*p.gesture);
    this.poseArm(pitcher,handIndex,[sign*.245,.94,0],hand.position.toArray());
    if(!this.rosinBag){this.rosinBag=this.ellipsoid(this.scene,[.095,.045,.075],[.48,.20,18.94],this.mat('rosin-pouch',0xe4dfcf,.95),true);this.rosinBag.name='rosin-pouch';this.rosinBag.castShadow=false;this.rosinBag.userData.dynamic=true;}
   }
  }
  if(!batter.isMochi&&!batter.simpleVariety&&!batter.bunting){
   const idle=V.idle(g.batter,'batter',g.phaseTime,time);
   batter.head.rotation.y=b.look+idle.look*idle.gesture;
   if(idle.variant===2){const i=batter.batHand==='L'?1:0,sign=i?1:-1,foot=batter.feet[i];foot.position.z-=idle.step*.11;foot.position.y+=idle.step*.025;this.poseLeg(batter,i,[sign*.15,.46,0],foot.position.toArray());}
   if(idle.variant===2&&!g.touch){const step=idle.step*.26;batter.root.position.x+=(batter.batHand==='L'?1:-1)*step;batter.body.rotation.y+=(batter.batHand==='L'?1:-1)*step;}
   const tilt=(b.batTap*.13+(idle.variant===0?.32*idle.gesture:idle.variant===3?-.18*idle.gesture:0))*(batter.batHand==='L'?-1:1);
   batter.bat.rotation.x+=tilt;const grip=new T.Vector3(0,1,0).applyEuler(batter.bat.rotation);
   const front=batter.batHand==='L'?1:0;
   for(let i=0;i<2;i++){batter.hands[i].position.copy(batter.bat.position).addScaledVector(grip,i===front?.015:-.135);this.poseArm(batter,i,[i?.245:-.245,.94,0],batter.hands[i].position.toArray());}
  }
  Motion391.idleMotion(this,g,pitcher,'ritual');
  Motion391.idleMotion(this,g,batter,'entry');
  if(!this.catcher.isMochi&&!this.catcher.simpleVariety){
   const c=P.idlePose(g.fielder('C',g.side==='home'?'away':'home'),'catcher',time,g.phaseTime,pressure,0),hand=this.catcher.hands[1];
   hand.position.set(.12,.42-.10*c.signal,.29);this.poseArm(this.catcher,1,[.245,.94,0],hand.position.toArray());
  }
 }
 posePlayReaction(player,kind,age,span=.76){
  if(!player||player.simpleVariety)return;
  const r=NightPlayFeel.reactionPose(kind,age,span),variant=(NightMatchPolish.hash(player.profileId||player.no)+Math.floor(age/span))%3;
  if(r.weight<=0)return;
  if(humanRig(player))player._faceMood=(r.happy?1:-1)*r.weight;
  if(player.isMochi)mochiExpression(this,player,r.happy?'happy':'worried');
  player.head.rotation.x+=r.slump;player.body.rotation.x+=r.slump;
  if(!r.happy){if(variant===1){const h=player.hands[1];h.position.set(.28,1.10+r.weight*.26,.20);this.poseArm(player,1,[.245,.94,0],h.position.toArray());}return;}
  const i=variant===1?0:1,sign=i?1:-1,hand=player.hands[i];hand.position.set(sign*(player.isMochi?.34:.28),.84+r.raise*(variant===2?.38:.57),.24+r.raise*.08);
  this.poseArm(player,i,[sign*.245,.94,0],hand.position.toArray());
  if(variant===2){const h=player.hands[0];h.position.set(-.32,1.03+r.raise*.40,.26);this.poseArm(player,0,[-.245,.94,0],h.position.toArray());}
  if(!motionReduced())Motion391.eventMotion(this,player,'cheer',age/span);
 }
 poseFielder(player,index,f,elapsed){
  if(player.simpleVariety){if(f.holder===index)player.arms[0].rotation.x=-1.3;return;}
  const th=f.throw,m=f.manual,b=f.ball;
  const receiving=th?.receiver===index;
  const holding=th?.fromIndex===index||m?.secured&&m.holder===index;
  const chasing=!th&&!m?.secured&&f.chaser===index;
  const distance=Math.hypot(player.root.position.x-b.x,player.root.position.z-b.y);
  const model=f.fielders[index],action=model.action,age=action?elapsed-action.time:-1,glove=player.hands[0];
  if(humanRig(player))player._faceFocus=clamp((chasing||receiving?.45:0)+(action&&age>=0&&age<.92?.35:0),0,1);
  const closed=holding||action&&['catch','pickup'].includes(action.type)&&age>=0&&age<.25;player.glove.scale.x=closed?.70:1;
  const motion=player.motionStyle||window.NightGame.movementStyle({no:player.no});
  
  if(action&&age>=0&&age<.92&&['jump','dive','wall','robbery','stop','bobble'].includes(action.type)){
   if((player.isMie||player.isMomonga||player.isYosi)&&action.type==='bobble')mochiExpression(this,player,'worried');
   const kind=action.type,jump=['jump','wall','robbery'].includes(kind),dive=['dive','stop'].includes(kind);
   if(jump||dive){
    const t=clamp(age/.92,0,1),launch=Math.min(1,t*5),land=clamp((t-.39)/.61,0,1),extend=launch*(1-land),reach=Math.sin(Math.PI*clamp(t*1.65,0,1));
    if(Math.hypot(action.dx||0,action.dy||0)>.03)player.root.rotation.y=Math.atan2(action.dx,action.dy);
    if(jump){player._airborne=reach>.012;player.root.position.y+=(kind==='robbery'?1.0:.72)*reach;player.body.rotation.x=-.16*extend;glove.position.set(-.29,1.14+.86*extend,.26+.18*extend);if(kind==='wall'||kind==='robbery'){const h=player.hands[1];h.position.set(.35,.84+.34*extend,.46+.23*extend);this.poseArm(player,1,[.245,.94,0],h.position.toArray());player.body.rotation.z=.18*extend;}}
    else{player.body.rotation.x=1.45*extend;this.actionPivot(player,'dive',.16*extend);player.root.position.y+=.12*reach;for(let i=0;i<2;i++){player.feet[i].position.z-=.50*extend;player.feet[i].position.y+=.10*extend;player.feet[i].rotation.x=-.28*extend;this.poseLeg(player,i,[i?.15:-.15,.46,0],player.feet[i].position.toArray());}this.actionHand(player,0,[-.26,.48-.26*extend,.46+.76*extend]);this.actionHand(player,1,[.30,.67-.47*extend,.10+.80*extend]);}
    this.poseArm(player,0,[-.245,.94,0],glove.position.toArray());return;
   }
   const extension=window.NightGame.actionEnvelope(age,.43);
   if(action.type==='jump'){
    player.root.position.y+=.68*extension;
    glove.position.set(-.26,1+.62*extension,.33);
   }else{
    player.body.rotation.x=(action.type==='dive'?1.25:.62)*extension;
    player.body.position.y=-.40*extension;
    glove.position.set(-.28,.46,.40+.45*extension);
    const support=player.hands[1];support.position.set(.34,.53,.28+.35*extension);this.poseArm(player,1,[.245,.94,0],support.position.toArray());
   }
   this.poseArm(player,0,[-.245,.94,0],glove.position.toArray());
   return;
  }
  if(chasing&&!f.wallHit&&!b.bounces&&f.trajectory!=='ground'){
   const intercept=model.intercept,near=intercept?Math.hypot(model.x-intercept.x,model.y-intercept.y):distance;
   if(near<6&&b.z>1.15){
    const ready=clamp(1-near/6,0,1);
    const overShoulder=model.running&&Math.abs(player.head.rotation.y)>.56;
    const basket=!overShoulder&&b.z<2.6&&near<2.2;
    glove.position.set(basket?-.08:-.30,basket?.62+ready*.24:.89+ready*.68,.33+(overShoulder?.22:basket?.16:0));if(basket){const h=player.hands[1];h.position.set(.13,.64+ready*.19,.46);this.poseArm(player,1,[.245,.94,0],h.position.toArray());}
    player.body.rotation.x=overShoulder?-.18*ready:.07*ready;
    this.poseArm(player,0,[-.245,.94,0],glove.position.toArray());
    if(!action||age>.30)return;
   }
  }
  if(!receiving&&!holding&&(!chasing||distance>3)&&(!action||age>.22))return;
  const release=holding&&th?clamp(th.t/Math.max(.07,th.release||.28),0,1):0;
  const ready=receiving?clamp(1-(th.duration-th.t)*3.1,0,1):0;
  if(holding&&th&&release<1){
   player._braceFoot=0;
   const hand=player.hands[1],plant=player.feet[0],weight=Math.sin(release*Math.PI),style=th.throwStyle||'overhand',sidearm=style==='sidearm',running=style==='running',crow=style==='crow-hop'||style==='bounce';
   const charge=th.power?1.28:1,transfer=1-clamp(release/.30,0,1),stride=motion.stride||1;
   glove.position.set(-.27+.18*transfer,.85+.11*transfer,.33);this.poseArm(player,0,[-.245,.94,0],glove.position.toArray());
   hand.position.set(.27+.10*weight*motion.arm*charge+(sidearm?.34*weight:0)-.33*transfer,.81+weight*(sidearm?.12:.41)*charge,.05+release*.48+.20*transfer);
   if(crow||style==='jump-throw'){player._airborne=true;}
   if(crow||style==='jump-throw')player.root.position.y+=(style==='jump-throw'?.42:model.pickupStyle==='backhand'?.22:.13)*weight;
   if(style==='jump-throw'){
    player.body.rotation.z=-.28*weight;player.feet[1].position.y+=.30*weight;
    hand.position.y+=.20*weight;plant.position.y+=.12*weight;
   }
   if(running){
    player.body.rotation.x=.22*weight;player._braceFoot=null;
    const step=Math.sin(release*Math.PI*2);
    plant.position.z+=.28*step;player.feet[1].position.z-=.28*step;
    player.feet[1].position.y+=.19*Math.max(0,step);plant.position.y+=.19*Math.max(0,-step);
   }
   player.body.rotation.y=(release*.72-.38)*charge;
   plant.position.z+=weight*.34*stride*charge;player.feet[1].position.z-=weight*.14;player.body.position.y-=weight*.10;
   this.poseLeg(player,1,[.15,.46,0],player.feet[1].position.toArray());
   this.poseLeg(player,0,[-.15,.46,0],plant.position.toArray());
   this.poseArm(player,1,[.245,.94,0],hand.position.toArray());
  }
  if(holding&&th&&release>=1&&th.t<(th.release||.28)+.32){
   const finish=1-clamp((th.t-(th.release||.28))/.32,0,1),hand=player.hands[1];
   player.body.rotation.y=.40*finish;player.body.rotation.x=.25*finish;
   hand.position.set(.16-.23*finish,.66,.37+.18*finish);this.poseArm(player,1,[.245,.94,0],hand.position.toArray());
  }else if(holding&&!th&&m?.secured){
   const transfer=clamp((elapsed-(m.pickupAt??elapsed))/.28,0,1),hand=player.hands[1];
   const near=Math.sin(transfer*Math.PI);hand.position.set(.29-.32*near,.73+.14*near,.18+.17*near);
   this.poseArm(player,1,[.245,.94,0],hand.position.toArray());
  }
  if((chasing&&b.z<1.05)||(action?.type==='pickup'&&age>=0&&age<.30)){
   const reach=Math.max(clamp(1-distance/3,0,1),action?.type==='pickup'?window.NightGame.actionEnvelope(age,.30):0);
   player.body.rotation.x=.22+reach*.37;
   player.body.position.y=-.23*reach;
   const backhand=model.pickupStyle==='backhand',charge=model.pickupStyle==='charge';
   if(f.wallHit){player.body.rotation.x+=.18*reach;player.head.rotation.y*=.6;}
   glove.position.set(backhand?.20+.16*reach:-.32,.55-.34*reach,.31+.15*reach+(charge?.16:0));
   if(backhand)player.body.rotation.z=-.23*reach;
   if(charge)player.body.rotation.x+=.10*reach;
  }else if(ready||holding||action?.type==='catch'){
   const catchBeat=action?.type==='catch'?window.NightGame.actionEnvelope(age,.30):0;
   glove.position.set(-.27,.79+ready*.26+catchBeat*.22,.34+catchBeat*.10);
   if(catchBeat>0){player.body.position.z-=catchBeat*.085;player.body.rotation.x-=catchBeat*.10;const hand=player.hands[1];hand.position.lerp(glove.position,catchBeat*.45);this.poseArm(player,1,[.245,.94,0],hand.position.toArray());}
  }
  const tag=model.tagPose,tagAge=tag?elapsed-tag.time:-1;
  if(tagAge>=0&&tagAge<.38){
   const beat=window.NightGame.actionEnvelope(tagAge,.38);
   player.root.rotation.y=Math.atan2(tag.x-model.x,tag.y-model.y);
   player.body.rotation.x=.42*beat;this.actionPivot(player,'tag',.12*beat);
   glove.position.set(-.27,.78-.32*beat,.33+.43*beat);
  }
  if(receiving&&model.name==='1B'&&ready>0){
   // The base-side sole remains on the bag while the other leg and mitt
   // extend toward the actual incoming throw. No catch/base time is changed.
   player._braceFoot=0;player.body.rotation.x+=.18*ready;player.body.position.z+=.055*ready;player.body.position.y-=.065*ready;
   player.feet[0].position.x*=1-ready;player.feet[0].position.z*=1-ready;
   player.feet[1].position.z+=.27*ready;player.feet[1].position.x+=.055*ready;
   for(let i=0;i<2;i++)this.poseLeg(player,i,[i?.15:-.15,.46,0],player.feet[i].position.toArray());
   glove.position.z+=.22*ready;glove.position.y-=.06*ready;
  }
  this.poseArm(player,0,[-.245,.94,0],glove.position.toArray());
 }
 applyCloseBall(){
  const plan=this._closeBall,point=this._closeBallPoint??=new T.Vector3(),next=this._closeBallNext??=new T.Vector3();
  const measure=(anchor,out)=>{
   const a=this.fielders[anchor.actor],hand=a.hands[anchor.hand],glove=a.glove;
   // Measure the small pocket offset in the local axes of the glove.
   if(glove?.parent===hand)glove.localToWorld(out.set(0,.005,.035));
   else hand.getWorldPosition(out);
   return this.scene.worldToLocal(out);
  };
  measure(plan.a,point);
  if(plan.b)point.lerp(measure(plan.b,next),plan.mix);
  if(plan.endpoint&&plan.align>0)point.lerp(next.fromArray(plan.endpoint),plan.align);
  if(Number.isFinite(point.x+point.y+point.z))this.ball.position.copy(point);
 }
 finishPlayerPresentation(g,time){
  for(const actor of this.players)if(actor.root.visible)poseGear(actor);
  for(const actor of this.players)if(actor.root.visible){this.finishHumanTorso(actor);this.finishHumanExpression(actor,g);}
  const floorAt=this.matchFloor||presentationGround;
  const normal=(g?.regularPlay||g?.mode==='pennant')&&!g.variety&&!g.realBoard&&!g.derby;
  if(!normal||g.phase==='intro'||g.phase==='cinematic')return;
  const replay=!!g.replayView;
  const scenePoint=this._presentationPoint??=new T.Vector3(),local=this._presentationLocal??=new T.Vector3();
  for(const actor of this.players){
   if(!actor.root.visible||actor.simpleVariety)continue;
   actor.root.updateWorldMatrix(true,true);
   const playing=actor._plantPlay,changed=actor._lastPlantPlay!==playing||actor._lastPlantId!==actor.presentationIdentity||time<(actor._lastPlantTime??-1);
   if(!replay){if(changed){actor.footAnchors=[];actor._footState=[];actor._footSerial=0;actor._lastPlantPlay=playing;actor._lastPlantId=actor.presentationIdentity;}actor._lastPlantTime=time;}
   const baseY=actor.mascotRig?.foot?.[1]??(actor.isMomonga?.12:actor.isMochi?.145:.12);
   const sliding=actor._surfacePose==='slide'||actor._surfacePose==='dive';
   const contact=actor.feet.map((foot,i)=>!actor._airborne&&!sliding&&foot.position.y<=baseY+.035&&(!actor._running||actor._footGrounded?.[i]));
   if(actor._airborne||sliding){
    // A jump starts at the local field height; its flight offset is retained.
    // Sliding feet are free to trail the torso and are not planted in place.
    let floorOffset=-Infinity;
    for(const foot of actor.feet){const box=(this._presentationFootBox??=new T.Box3()).setFromObject(foot);scenePoint.copy(foot.position).applyMatrix4(actor.root.matrix);const restingSole=box.min.y-actor.root.position.y-(foot.position.y-baseY)*actor.root.scale.y;floorOffset=Math.max(floorOffset,floorAt(scenePoint.x,scenePoint.z,g.park)+.008-restingSole);}
    if(Number.isFinite(floorOffset)&&Math.abs(floorOffset)<.5){if(actor._surfacePose==='slide')actor.root.position.y=floorOffset;else actor.root.position.y+=floorOffset;actor.root.updateWorldMatrix(false,true);}
   }
   if(contact.some(Boolean)){
    // Only soles set the floor, never a swinging bat, shadow or glove.
    let correction=-Infinity;
    for(let i=0;i<2;i++)if(contact[i]){const foot=actor.feet[i];scenePoint.copy(foot.position).applyMatrix4(actor.root.matrix);const floor=floorAt(scenePoint.x,scenePoint.z,g.park),sole=(this._presentationFootBox??=new T.Box3()).setFromObject(foot).min.y;correction=Math.max(correction,floor+.008-sole);}
    if(Number.isFinite(correction)&&Math.abs(correction)<.38){actor.root.position.y+=correction;actor.root.updateMatrix();actor.root.updateWorldMatrix(false,true);}
   }
   // Replay still needs the same stateless sole/body floor corrections.
   // Plant history and foley belong only to the live play, never to a seek.
   if(!replay){actor.footAnchors??=[];actor._footState??=[];
   for(let i=0;i<2;i++){
    const foot=actor.feet[i];scenePoint.copy(foot.position).applyMatrix4(actor.root.matrix);
    const pitchBrace=actor.role==='pitcher'&&i===(actor.throwHand==='L'?0:1)&&['windup','pitch'].includes(g.phase),batBrace=actor.role==='batter'&&i===(actor.batHand==='L'?0:1)&&['windup','pitch','field'].includes(g.phase),brace=pitchBrace||batBrace||actor._braceFoot===i;
    const sample=plantFoot(actor.footAnchors[i],{world:scenePoint.toArray(),grounded:contact[i],time,key:actor.presentationIdentity+'/'+(brace?'brace':'step'),maxTravel:actor.isMochi?.32:.52});actor.footAnchors[i]=sample;
    if(actor._closeFootLock!==2&&actor._closeFootLock!==i&&sample.valid&&sample.locked&&humanRig(actor)&&(actor._running||brace)){
     local.fromArray(sample.anchor);const inverse=this._presentationInverse??=new T.Matrix4();inverse.copy(actor.root.matrix).invert();local.applyMatrix4(inverse);
     foot.position.x=local.x;foot.position.z=local.z;
     this.poseLeg(actor,i,[i?.15:-.15,.46,0],[foot.position.x,foot.position.y+.035,foot.position.z]);
    }
    if(contact[i]&&!actor._footState[i]&&(actor._running||actor.role==='pitcher'&&['windup','pitch'].includes(g.phase)||actor.role==='batter'&&g.swingAge>=0&&g.swingAge<300)&&!changed&&this.foleyContacts.length<16){
     const serial=++actor._footSerial,point=sample.anchor;this.foleyContacts.push({id:actor.profileId,role:actor.role,foot:i,x:point[0],y:point[2],surface:globalThis.NightMatchPolish?.visualSurface(g.park,point[0],point[2])||'grass',time,key:actor.presentationIdentity+'/'+serial+'/'+time});
    }
    actor._footState[i]=contact[i];
   }
   }
   if(actor._surfacePose){
    // Constrain the actual visible contact part, not the standing soles. A
    // prone torso pivots at its hips; glove/hand/helmet vertices may support
    // it while the trailing feet remain airborne. The official actor never moves.
    actor.root.updateWorldMatrix(true,true);let lift=0;
    actor.body.traverseVisible(mesh=>{if(!mesh.isMesh)return;const points=mesh.geometry.attributes.position;if(!points)return;const matrix=this._presentationVertexMatrix??=new T.Matrix4();for(let n=0;n<(mesh.isInstancedMesh?mesh.count:1);n++){if(mesh.isInstancedMesh){mesh.getMatrixAt(n,matrix);matrix.premultiply(mesh.matrixWorld);}else matrix.copy(mesh.matrixWorld);for(let i=0;i<points.count;i++){scenePoint.fromBufferAttribute(points,i).applyMatrix4(matrix);if(scenePoint.y<.54)lift=Math.max(lift,floorAt(scenePoint.x,-scenePoint.z,g.park)+.008-scenePoint.y);}}});
    if(lift>0&&Number.isFinite(lift)){actor.body.position.y+=lift/actor.root.scale.y;for(let i=0;i<2;i++)this.poseLeg(actor,i,[i?.15:-.15,.46,0],actor.feet[i].position.toArray());actor.root.updateWorldMatrix(false,true);}
   }
   const baseFloor=floorAt(actor.root.position.x,actor.root.position.z,g.park)||0;
   const shadowLift=Math.max(0,actor.root.position.y-baseFloor);
   actor.shadow.position.y=baseFloor+.008;actor.shadow.material.opacity=(this.matchContactStrength||1)*(this.contactShadowTex?(this.gl?.shadowMap?.enabled?.56:.71):.24)*(1-clamp(shadowLift*.55,0,.65));
  }
 }
 renderScene(g){
  prepareParkFrame(this,g);
  if(this.realBoards&&g)paintVisible(this,g);
  const info=this.gl.info,prior=info?.autoReset;
  if(info){info.autoReset=false;info.reset();}
  try{if(this._lineupReadyCandidate)this.renderLineupPresentation(g);else if(!this.cinematic?.render(g))this.gl.render(this.scene,this.camera);}
  finally{if(info){this.renderStats={audience:this.realAudience?.submitted??Number(this.canvas.dataset.spectators||0),calls:info.render.calls,triangles:info.render.triangles,lines:info.render.lines,points:info.render.points,geometries:info.memory.geometries,textures:info.memory.textures,programs:info.programs?.length||0,passes:this.canvas.dataset.cinematicDof==='on'?2:1,quality:this.qualityBudget?.name,ratio:this.graphicsRatio};info.autoReset=prior;}}
 }
 getRenderStats(){return this.renderStats?{...this.renderStats}:null;}
 replayLighting(g){return replayLighting(this,g);}
 homeRunCamera(g,time){
  const f=g.field,r=f.runners.find(r=>r.batter&&!r.out),p=V.trotPlan(g,r);
  if(!p||!r)return false;
  const bases=g.baseCoords||NightGame.BASES,a=bases[p.leg],b=bases[p.leg+1],dx=b.x-a.x,dz=-(b.y-a.y),len=Math.hypot(dx,dz)||1,fx=dx/len,fz=dz/len;
  const profile=g.lineups[g.side].find(q=>q.id===r.id)||g.batter,model=g.characterClub(g.side,profile)?.customModel;
  const wide=!!model&&model!=='human',scale=wide?1.45:1,portrait=this.camera.aspect<.85,still=motionReduced();
  const trip=!still&&RoundTrip.tracking(g,r,this.camera.aspect);
  const shot=trip?.name||(p.home?'home':still?'broadcast':p.shot);
  const presets={side:[-10,0,3.6,45],front:[-2,9,3.3,44],rear:[3,-10,3.5,43],base:[-7,5,4.5,49],broadcast:[-12,6,7,48],wide:[-14,5,13,54],home:[-7,8,4.3,49]};
  const [side,forward,height,fov]=presets[shot],target=this.fieldFocus.set(r.x,wide?1.6:1.12,-r.y);
  if(shot==='base'&&!p.home){target.x=target.x*.8+b.x*.2;target.z=target.z*.8-b.y*.2;}
  const pos=this.fieldPosition.set(target.x+(fz*side+fx*forward)*scale,height*scale,target.z+(-fx*side+fz*forward)*scale);
  if(trip){target.set(trip.x,trip.y,trip.z);pos.set(trip.x+trip.dx,trip.height,trip.z+trip.dz);}
  const roof=domeCameraLimit(this,pos,NightPlayers.roofSurface(g.park,pos.x,-pos.z)-3.5);
  if(Number.isFinite(roof))pos.y=Math.min(pos.y,roof);
  if(pos.y<.85||!prepareFieldCamera(this).clearCamera(pos,target))return false;
  const key=[p.seed,p.leg,shot].join('/'),fresh=this.cameraPlay!==f||this._hrShot!==key;
  const dt=clamp((time-this.lastTime)/1000,0,.07),w=trip||fresh?1:1-Math.exp(-dt*9);
  this._hrShot=key;this.cameraPlay=f;this.camera.position.lerp(pos,w);this.cameraFocus.lerp(target,w);this.camera.fov=trip?trip.fov:fov+(portrait?9:0);this.camera.lookAt(this.cameraFocus);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
  this.canvas.dataset.homerCamera=shot;return true;
 }
 followPlay(g,time){
  const f=g.field,trot=g.phase==='result'&&f.outcome==='hr'&&!g.derby&&!g.realBoard;
  // Keep the live ball camera until landing. Each confirmed homer uses a
  // distinct planned stadium shot; wider views fit actual emitter positions.
  if(g.derby?.enhanced&&g.phase==='result'&&f.outcome==='hr'&&!g.replayView){this.derbyCamera(g);this.cameraPlay=f;return;}
  if(trot&&g.regularPlay&&g.resultCutsEnabled&&!g.replayView&&!f.hrSkipped&&this.homeRunCamera(g,time))return;
  const h=g.replayView&&g.replayHighlight,a=h&&f.fielders[h.fielder];
  if(a&&Math.abs(f.elapsed-h.time)<1.2){const shot=g.replayChallenge?0:g.replayAngle||0,alternate=shot===1,low=shot===2,side=(a.x>0?-1:1)*(alternate?-1:1);this.camera.position.set(a.x+side*(low?4.9:alternate?7:5),low?1.9:alternate?3.7:5.8,-a.y+(low?6.6:alternate?5:8));this.camera.lookAt(a.x,low?.9:1.55,-a.y);this.camera.fov=this.camera.aspect<.85?48:40;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);this.cameraPlay=null;return;}
  const moment=g.replayView?g.replayCloseMoment:g.phase==='play-call'?f.reviewMoment:null;
  const close=moment&&(g.baseCoords||NightGame.BASES)[moment.base]&&(g.replayChallenge||Math.abs(f.elapsed-moment.time)<1.1);
  if(close){
   const base=(g.baseCoords||NightGame.BASES)[moment.base],r=f.runners.find(p=>p.id===moment.runnerId);
   const shot=g.replayView&&!g.replayChallenge?g.replayAngle||0:0,alternate=shot===1,low=shot===2,sign=(moment.base===3?1:-1)*(alternate?-1:1),portrait=this.camera.aspect<.95;
   const rx=r?clamp(r.x-base.x,-3,3):0,ry=r?clamp(r.y-base.y,-3,3):0;
   const target=this.fieldFocus.set(base.x+rx*.25,.8,-base.y-ry*.25);
   const camera=this.fieldPosition.set(base.x+sign*(low?5.8:portrait?7:6),low?1.9:alternate?3.4:portrait?6.8:5.8,-base.y+(low?6.2:alternate?5.5:7.6));
   const fresh=this.cameraPlay!==f||!this.closeReplay||this.closeAngle!==shot;this.closeAngle=shot;
   const dt=clamp((time-this.lastTime)/1000,0,.07);
   this.cameraPlay=f;this.closeReplay=true;
   // Cut to the base for the review; subsequent frames ease with the runner.
   this.camera.position.lerp(camera,fresh?1:1-Math.exp(-dt*12));
   this.cameraFocus.lerp(target,fresh?1:1-Math.exp(-dt*12));
   this.camera.fov=portrait?48:42;this.camera.lookAt(this.cameraFocus);
   this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
   return;
  }
  if(this.closeReplay){this.closeReplay=false;this.cameraPlay=null;}
  const th=trot?null:f.throw,manual=f.manual;
  const selected=Array.isArray(manual?.selection)?manual.selection[0]:manual?.selection;
  const runner=f.runners.find(r=>r.id===selected&&!r.out&&!r.scored)
   ||f.runners.find(r=>r.batter&&!r.out&&!r.scored&&r.progress<3.999)||f.runners.find(r=>!r.out&&!r.scored&&r.running);
  const b=trot?{x:runner?.x??0,y:runner?.y??0,z:0,bounces:1}:f.ball;
  const returning=!!th||!!manual?.secured||b.bounces>0||f.wallHit;
  // Keep the ball as the primary subject, especially on long outfield plays.
  const outfield=!trot&&(Math.hypot(b.x,b.y)>40||f.maxTravel>44||b.z>8||f.wallHit||f.overFence);
  let x=b.x,z=b.y,span=0;
  const bias=(px,pz,weight,limit)=>{
   const dx=px-x,dz=pz-z,d=Math.hypot(dx,dz);
   const amount=Math.min(weight,limit/Math.max(.001,d));
   x+=dx*amount;z+=dz*amount;return d;
  };
  if(th)span=bias(th.to.x,th.to.y,th.base!=null?.40:outfield?.16:.32,th.base!=null?20:outfield?5:14);
  if(runner){
   const weight=outfield?.07:selected===runner.id?.43:returning?.30:.20;
   const d=bias(runner.x,runner.y,weight,outfield?3:18);
   span=Math.max(span,outfield?Math.min(22,d):d*(returning?1.26:1.05));
  }
  if(outfield)span=Math.min(35,span);
  const portrait=this.camera.aspect<.95,park=g.park;
  const infield=trot||f.trajectory==='ground'&&f.maxTravel<44&&!f.wallHit&&(!th||th.base===1);
  const replay=g.replayView,broadcast=park.id==='tokyo-dome';
  const groundView=!trot&&!g.realBoard&&!g.derby&&(!replay||replay==='flight'&&!g.replayAngle)&&!f.pitchLoose;
  const plan=groundView?NightFieldVisuals.cameraPlan(f,b,span,portrait,returning):null;
  const aimLanding=!trot&&!returning&&!g.realBoard&&!g.derby&&!g.replayView&&['fly','blooper','liner'].includes(f.trajectory)&&!f.foul&&!f.overFence&&f.landing;
   // Keep the aerial ball, its shadow and the landing area visible together.
   // Bias toward the landing only as it comes within a useful framing range.
   const landingGap=aimLanding?Math.hypot(f.landing.x-b.x,f.landing.y-b.y):0;
   if(aimLanding&&landingGap<55)bias(f.landing.x,f.landing.y,groundView?.22:.26,groundView?10:12);
   const height=clamp((infield?16:29)+span*(portrait?.57:.37)+b.z*(outfield?.76:.20)+(aimLanding?Math.min(13,landingGap*.19):0),infield?15:28,68);
  const centerZ=outfield?z+clamp((b.vy||0)*.07,-2,3):clamp(z+Math.min(5,Math.max(0,b.vy||0)*.12),f.pitchLoose||f.looseBall?-Math.max(18,park.foulWidth||18):2,g.derby?140:park.center+3);
  const highFly=!returning&&b.z>5&&(f.trajectory==='fly'||f.trajectory==='blooper');
  const aerial=broadcast?!returning&&!infield&&b.z>5:highFly;
  let baseSide=0;
  if(infield)baseSide=8;
  else if(broadcast)baseSide=aerial?clamp(b.x*.24,-16,16):clamp(-b.x*.36,-21,21);
  else if(highFly)baseSide=clamp(b.x*.16,-12,12);
  else if(th)baseSide=clamp((b.x-th.to.x)*.10,-9,9);
  const side=replay?(g.replayAngle===1?24:g.replayAngle===2?-30:replay==='infield'?20:broadcast?-26:-22):trot?(runner?.progress>2?-9:9):baseSide;
  const target=this.fieldFocus.set(x,plan?plan.focusHeight:Math.max(0,b.z*(aimLanding?.48:outfield?.82:.43)),-centerZ);
  const camera=this.fieldPosition.set(plan?x+plan.side:x*.91+side,plan?plan.height:height,-centerZ+(plan?plan.back:height*(infield?.84:aerial?.76:.63)));
  // Move along the spray ray, then drop behind the ball near the actual
  // fence. The normal projection fit, roof and obstacle checks still run.
  if(g.regularPlay&&!motionReduced()&&!replay&&!returning&&!trot&&!f.foul&&outfield&&f.trajectory!=='ground'){
   const depth=Math.hypot(b.x,b.y),wall=NightPlayers.wallDistance(park,Math.atan2(b.x,b.y));
   const glide=T.MathUtils.smoothstep(depth,40,Math.max(64,wall-23));
   const low=T.MathUtils.smoothstep(depth,wall-31,wall-3);
   const nx=b.x/(depth||1),nz=b.y/(depth||1),back=36-low*13;
   const eyeHeight=24+.42*b.z;
   camera.x+=(b.x-nx*back+nz*5-camera.x)*glide;
   camera.z+=(-b.y+nz*back+nx*5-camera.z)*glide;
   camera.y+=(eyeHeight+(4.2+.12*b.z-eyeHeight)*low-camera.y)*glide;
   target.x+=(b.x-target.x)*glide;
   target.z+=(-b.y-target.z)*glide;
   target.y+=(b.z*(.58+.26*low)+.6-target.y)*glide;
  }
  const roofLimit=(position)=>domeCameraLimit(this, position, NightPlayers.roofSurface(park,position.x,-position.z)-3.5);
  const squeeze=Math.max(0,camera.y-roofLimit(camera));
  if(squeeze){
   camera.z+=Math.min(10,squeeze*.65);
   camera.y=Math.min(camera.y,roofLimit(camera));
  }
  if(this.cameraPlay!==f){
   this.cameraPlay=f;
   if(plan){this.camera.position.copy(camera);this.cameraFocus.copy(target);this.camera.fov=plan.fov;}
   else{
   if(park.id==='sky')this.camera.position.set(0,25,17);
   else this.camera.position.set(0,36,24);
   this.cameraFocus.set(0,0,-12);
   this.camera.fov=portrait?58:47;
   }
  }
  const dt=clamp((time-this.lastTime)/1000,0,.07);
  this.camera.position.lerp(camera,1-Math.exp(-dt*(plan?6.5:outfield?10:6)));
  this.camera.position.y=Math.min(this.camera.position.y,roofLimit(this.camera.position));
  this.cameraFocus.lerp(target,1-Math.exp(-dt*(plan?9:outfield?17:10)));
  const fov=(plan?plan.fov:trot?(portrait?50:41):portrait?56:47)+Math.min(10,squeeze*.46)+(aimLanding&&!plan?4:0);
  this.camera.fov+=(fov-this.camera.fov)*(1-Math.exp(-dt*4));
  this.camera.lookAt(this.cameraFocus);
  this.camera.updateProjectionMatrix();
  this.camera.updateMatrixWorld(true);
  if(plan){
   this.fitLiveFieldFrame(g,b,aimLanding&&landingGap<42,roofLimit,fov);
  }else if(aimLanding&&landingGap<55){
   let required=0;
   for(const p of [new T.Vector3(b.x,b.z+.08,-b.y),new T.Vector3(f.landing.x,.12,-f.landing.y)]){
    p.applyMatrix4(this.camera.matrixWorldInverse);
    const depth=-p.z;
    if(depth>this.camera.near)required=Math.max(required,Math.abs(p.x)/(depth*this.camera.aspect*.80),Math.abs(p.y)/(depth*.78));
   }
   const fit=clamp(T.MathUtils.radToDeg(2*Math.atan(required)),fov,78);
   if(fit>this.camera.fov){this.camera.fov=fit;this.camera.updateProjectionMatrix();}
  }
  // Check the real ball after interpolation and roof constraints. The scene
  // is mirrored on Z. Correct only when the ball risks leaving the frame.
  if(!trot){
   const world=(this.fieldBallWorld??=new T.Vector3()).set(b.x,b.z+.08,-b.y);
   const ndc=(this.fieldBallNdc??=new T.Vector3()).copy(world).project(this.camera);
   if(!Number.isFinite(ndc.x)||!Number.isFinite(ndc.y)||Math.abs(ndc.x)>.78||Math.abs(ndc.y)>.72||ndc.z<-1||ndc.z>1){
    if(world.distanceTo(this.camera.position)<8||ndc.z>1){
     this.camera.position.copy(camera);
     this.camera.position.y=Math.min(this.camera.position.y,roofLimit(this.camera.position));
    }
    if(plan){
     // Never recenter solely on the airborne ball: that loses the ground
     // reference. Frame the midpoint, then widen/back off under the roof.
     this.cameraFocus.set(b.x,Math.max(.08,b.z*.46),-b.y);
     this.camera.lookAt(this.cameraFocus);this.camera.updateMatrixWorld(true);
     this.fitLiveFieldFrame(g,b,aimLanding&&landingGap<35,roofLimit,fov);
    }else{
     this.cameraFocus.copy(world);
     this.camera.lookAt(this.cameraFocus);
     this.camera.updateMatrixWorld(true);
    }
   }
  }
  if(this.keyLight){
   const fx=clamp(this.cameraFocus.x,-45,45),fz=clamp(-this.cameraFocus.z,0,105);
   this.keyLight.target.position.set(fx,0,fz);
   this.keyLight.position.set(fx-27,55,fz-20);
   this.keyLight.target.updateMatrixWorld();
  }
 }
 // Fit the true ball and its ground projection as a pair. A nearby
 // landing/receiver is a secondary reference; never replace the shadow with it.
 fitLiveFieldFrame(g,b,includeLanding,roofLimit,baseFov){
  const f=g.field,c=this.camera,points=[new T.Vector3(b.x,b.z+.08,-b.y),new T.Vector3(b.x,.10,-b.y)];
  for(const p of NightMatchQuality.subjects(f,b,includeLanding))points.push(new T.Vector3(p.x,p.z,-p.y));
  if(includeLanding&&f.landing){
   points.push(new T.Vector3(f.landing.x,.12,-f.landing.y));
   const chaser=f.fielders?.[f.chaser];
   if(chaser&&Math.hypot(chaser.x-f.landing.x,chaser.y-f.landing.y)<9)points.push(new T.Vector3(chaser.x,1.5,-chaser.y));
  }
  if(f.throw?.to&&Math.hypot(f.throw.to.x-b.x,f.throw.to.y-b.y)<25){points.push(new T.Vector3(f.throw.to.x,1.2,-f.throw.to.y));const runner=f.runners?.find(r=>r.id===f.throw.runnerId&&!r.out&&!r.scored);if(runner&&Math.hypot(runner.x-f.throw.to.x,runner.y-f.throw.to.y)<10)points.push(new T.Vector3(runner.x,1.3,-runner.y));}
  const needed=()=>{
   let ratio=0;
   for(const p of points){
    const v=(this.frameFitScratch??=new T.Vector3()).copy(p).applyMatrix4(c.matrixWorldInverse),depth=-v.z;
    if(depth<=c.near)return 130;
    ratio=Math.max(ratio,Math.abs(v.x)/(depth*c.aspect*.83),Math.abs(v.y)/(depth*.81));
   }
   return T.MathUtils.radToDeg(2*Math.atan(ratio));
  };
  let fit=needed();
  // Back away horizontally in the rare extreme shot rather than raise the
  // camera or tilt straight up. Keep the same roof clearance as normal play.
  for(let n=0;n<3&&fit>82;n++){
   const away=new T.Vector3(c.position.x-this.cameraFocus.x,0,c.position.z-this.cameraFocus.z);
   if(away.lengthSq()<.1)away.set(0,0,1);away.normalize();
   c.position.addScaledVector(away,clamp((fit-78)*.65,4,25));
   c.position.y=Math.min(c.position.y,roofLimit(c.position));
   c.lookAt(this.cameraFocus);c.updateMatrixWorld(true);fit=needed();
  }
  const required=clamp(fit,baseFov,84);
  if(required>c.fov){c.fov=required;c.updateProjectionMatrix();}
 }
 setGraphicsQuality(value,force=false){
  const name=graphicsQuality(value);if(!force&&this.graphicsQuality===name)return;
  this.graphicsQuality=name;this.qualityState=null;this.applyQualityBudget(qualityBudget(name,null,!!this.onlineQuality),true);
 }
 applyQualityBudget(budget,force=false){
  const previous=this.qualityBudget;this.qualityBudget=budget;
  this.canvas.dataset.graphicsQuality=budget.requested;this.canvas.dataset.graphicsLevel=budget.name;
  const max=Math.min(globalThis.devicePixelRatio||1,this.hero?1.25:budget.maxRatio),ratio=clamp(this.qualityState?.ratio??max,Math.min(max,budget.minRatio),max);
  if(force||Math.abs(ratio-this.graphicsRatio)>.025){this.graphicsRatio=ratio;this.gl.setPixelRatio(ratio);if(this.width&&this.height)this.gl.setSize(this.width,this.height,false);this.canvas.dataset.renderRatio=ratio.toFixed(2);}
  if(this.crowdQuality!==budget.crowd)this.setSupporterDetail(budget.crowd);
  if(this.keyLight?.shadow){
   const shadow=this.keyLight.shadow,size=this.hero?512:Math.min(budget.shadowSize,this.gl.capabilities?.maxTextureSize||2048);
   if(shadow.mapSize.x!==size){shadow.map?.dispose();shadow.map=null;shadow.mapSize.set(size,size);shadow.needsUpdate=true;}
   this.gl.shadowMap.enabled=!this.hero&&!this.gl.isSoftwareRenderer;
   this.gl.shadowMap.autoUpdate=false;this._shadowNext=0;
  }
  if(this.grassUniforms?.uSurfaceDetail)this.grassUniforms.uSurfaceDetail.value=budget.detail;
  if(this.dirtUniforms?.uSurfaceDetail)this.dirtUniforms.uSurfaceDetail.value=budget.detail;
  if(previous?.dof&&!budget.dof)this.cinematic?.dispose?.();
 }
 adaptResolution(frameMs){
  if(this.gl.isSoftwareRenderer||!this.width)return;
  // One long frame may be a tab switch or texture upload. Consecutive long
  // frames are real overload; do not discard every sample below 10 FPS.
  const active=!globalThis.document?.hidden&&!this._presentationPaused;
  this.slowFrames=active&&frameMs>100?(this.slowFrames||0)+1:0;
  const sample=this.slowFrames>=3?100:frameMs;
  this.qualityState=advanceQuality(this.qualityState,sample,this.graphicsQuality,{online:!!this.onlineQuality,active,dpr:globalThis.devicePixelRatio||1});
  this.frameAvg=this.qualityState.avg;
  const budget=qualityBudget(this.graphicsQuality,this.qualityState.level,!!this.onlineQuality);
  // A single policy owns resolution, crowd LOD, shadows, and effect ceilings.
  // Attendance and all simulation/update frequencies remain untouched.
  const changed=this.qualityBudget?.name!==budget.name||this.qualityBudget?.maxRatio!==budget.maxRatio;
  if(changed||Math.abs(this.qualityState.ratio-this.graphicsRatio)>.025)this.applyQualityBudget(budget);
 }
 adaptOnlineQuality(ms,active){
  const changed=!!this.onlineQuality!==!!active;
  this.onlineQuality=active?{level:this.qualityState?.level===0?2:0}:null;
  if(changed){this.qualityState=null;this.applyQualityBudget(qualityBudget(this.graphicsQuality,null,active));}
  if(active)this.adaptResolution(ms);
 }
 // Long-lens center-field shot: compose the plate on the right and the
 // pitcher in the lower-left. Retain the legacy shot as first candidate
 // and fallback. Never change a player's transform to frame the shot.
 centerPitchCamera(g){
  const c=this.camera,park=g.park,w=this.width,h=this.height,portrait=w<h,lens=pitchLens(g);
  const key=[this.parkKey,this.parkSig,w,h,park.center,lens?.id||'-'].join('/');
  if(this.centerPitchPose?.key!==key){
   const obstacles=prepareFieldCamera(this),plate=new T.Vector3(0,1.25,-.6);
   const box=(xs,ys,zs)=>xs.flatMap(x=>ys.flatMap(y=>zs.map(z=>new T.Vector3(x,y,z))));
   const mound=box([-1.45,1.45],[.05,3.45],[-19.8,-17.0]);
   const batters=box([-2.85,2.85],[.05,3.1],[-1.0,1.2]);
   const catcher=box([-.9,.9],[.05,2.0],[.8,2.1]);
   const points=[...mound,...batters,...catcher],scratch=new T.PerspectiveCamera(30,w/h,.8,750);
   const deck=globalThis.NightPitchPicker?.fixedDefenseDeck(w,h);
   // Reserve the picker lane once per viewport, independent of player/chart.
   const ax=portrait?.585:deck?.portrait===false?.77:.57;
   const defaultY=portrait?(h/w>1.55?.51:.48):.375;
   const ay=portrait&&deck?Math.min(.70,Math.max(defaultY,(deck.bottom+14+Math.min(w*.14,h*.10))/h)):defaultY;
   const anchorX=w*ax,anchorY=h*ay,offsetX=w*(.5-ax),offsetY=h*(.5-ay);
   const d=clamp((park.center||122)*.71,68,91);
   const candidates=[[d,-.115*d,17.5],[d,-.125*d,19],[d-5,-.115*(d-5),17],[d-10,-.115*(d-10),16],[60,-6.8,13.5],[52,-5.8,11.5]];
   let best=null;
   for(const [distance,x,height] of candidates){
    const p=new T.Vector3(x,height,-distance),roof=domeCameraLimit(this,p,NightPlayers.roofSurface(park,p.x,-p.z)-3.5);
    p.y=Math.min(height,Number.isFinite(roof)?roof:height);if(p.y<8)continue;
    scratch.position.copy(p);scratch.lookAt(plate);scratch.updateMatrixWorld(true);
    const depth=plate.clone().applyMatrix4(scratch.matrixWorldInverse).z*-1;
    // Aim for a larger plate (roughly 20% of a portrait screen), not a fixed
    // FOV. Fit both handednesses and the full windup without cropping.
    let focal=Math.min(clamp(w*.205,60,116),h*.15)*depth/1.36;
    for(const q of points){
     const v=q.clone().applyMatrix4(scratch.matrixWorldInverse),z=-v.z;
     if(z<=scratch.near)continue;
     const u=v.x/z,dy=-v.y/z;
     if(Math.abs(u)>.00001)focal=Math.min(focal,(u>0?w*.975-anchorX:anchorX-w*.035)/Math.abs(u));
     if(Math.abs(dy)>.00001)focal=Math.min(focal,(dy>0?h*.94-anchorY:anchorY-h*.12)/Math.abs(dy));
    }
    // The entire legal aim rectangle, not only the painted strike zone,
    // must stay clear of the fixed controls. Adjust only camera magnification.
    if(deck){
     for(const q of box([-1.55*.68,1.55*.68],[1.25-1.55*.62,1.25+1.55*.62],[-.6])){
      const v=q.clone().applyMatrix4(scratch.matrixWorldInverse),z=-v.z;
      if(z<=scratch.near)continue;
      const u=v.x/z,dy=-v.y/z;
      if(portrait&&dy<-.00001)focal=Math.min(focal,(anchorY-deck.bottom-14)/-dy);
      if(!portrait&&u<-.00001)focal=Math.min(focal,(anchorX-deck.left-deck.width-14)/-u);
     }
    }
    const fov=clamp(2*Math.atan(h/(2*Math.max(1,focal)))*180/Math.PI,6,38);
    scratch.fov=fov;scratch.setViewOffset(w,h,offsetX,offsetY,w,h);
    const projected=q=>{const v=q.clone().project(scratch);return{x:(v.x*.5+.5)*w,y:(.5-v.y*.5)*h};};
    const bounds=pts=>{const v=pts.map(projected);return{left:Math.min(...v.map(p=>p.x)),right:Math.max(...v.map(p=>p.x)),top:Math.min(...v.map(p=>p.y)),bottom:Math.max(...v.map(p=>p.y))};};
    const zone=bounds(box([-.68,.68],[.63,1.87],[-.6])),pitcher=bounds(mound);
    const clear=obstacles.clearCamera(p,plate)&&!obstacles.blocked(p,new T.Vector3(0,1.6,-18.4));
    const gap=pitcher.top-zone.bottom,sep=(zone.left+zone.right-pitcher.left-pitcher.right)/2;
    // Reject obstructed shots first; favor the intended long-lens composition.
    const score=(clear?0:10000)+Math.max(0,6-gap)*40+Math.max(0,w*.10-sep)*15-(zone.right-zone.left)*1.5;
    const pose={key,p,t:plate.clone(),fov,clear,offsetX,offsetY,score};
    if(!best||score<best.score)best=pose;
   }
   if(lens)best=fitPitchLens(lens,{w,h,deck,park,plate,points,mound,scratch,box,obstacles,key,
    ceiling:p=>domeCameraLimit(this,p,NightPlayers.roofSurface(park,p.x,-p.z)-3.5)})||best;
   this.centerPitchPose=best||{key,p:new T.Vector3(-7,13,-60),t:plate,fov:15,offsetX,offsetY,clear:false};
  }
  const pose=this.centerPitchPose;c.position.copy(pose.p);this.cameraFocus.copy(pose.t);c.lookAt(pose.t);
  if(c.fov!==pose.fov||!c.view?.enabled||c.view.fullWidth!==w||c.view.fullHeight!==h||c.view.offsetX!==pose.offsetX||c.view.offsetY!==pose.offsetY){c.fov=pose.fov;c.setViewOffset(w,h,pose.offsetX,pose.offsetY,w,h);}
  c.updateMatrixWorld(true);this.canvas.dataset.cameraClear=String(pose.clear);
  if(!pose.bounds){
   const projectBox=(xs,ys,zs)=>{const points=xs.flatMap(x=>ys.flatMap(y=>zs.map(z=>this.project(x,y,z))));return{left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};};
   const bounds=projectBox([-1.55*.68,1.55*.68],[1.25-1.55*.62,1.25+1.55*.62],[.6]);
   bounds.subjects=[projectBox([-1.45,1.45],[.05,3.45],[17,19.8]),projectBox([-2.85,-.95],[.05,3.1],[-1.2,1]),projectBox([.95,2.85],[.05,3.1],[-1.2,1]),projectBox([-.9,.9],[.05,2],[-2.1,-.8])];
   pose.bounds=bounds;
  }
 }
 pitchLayoutBounds(g){if(this._lossView)return this._lossView.pitchLayoutBounds(g);return g?.centerFieldView&&this.canvas.dataset.cameraView==='center-field'?this.centerPitchPose?.bounds:null;}
 posePitchReaction(g){
  const r=g.pitchReaction?.();if(!r||r.weight<=0||this.batter.simpleVariety)return;
  const a=this.batter,w=r.weight,inside=r.inside,variant=(Number(a.no)||0)%3;
  if(r.kind==='hbp'||r.kind==='avoid'){
   const hit=r.kind==='hbp',strength=hit?1:.68;
   a.root.position.x+=inside*.30*w*strength;a.body.rotation.z+=inside*.20*w*strength;
   a.body.rotation.x-=.16*w*strength;a.head.rotation.y+=inside*.30*w;
   a.head.rotation.x+=.12*w;
   if(hit&&a.isMochi)mochiExpression(this,a,'worried');
  }else if(r.kind==='close'){
   a.head.rotation.y+=inside*(variant===0?.32:.16)*w;a.head.rotation.x-=.07*w;
  }else{
   a.head.rotation.x+=(variant===0?.26:.12)*w;a.body.rotation.x+=(r.kind==='miss'?.13:.07)*w;
   if(r.kind==='called'&&variant===1)a.head.rotation.y+=inside*.28*w;
  }
 }
 poseCenterCatcher(g){
  const a=this.catcher;a.body.scale.y=.83;a.body.position.y-=a.isMochi?.16:.27;a.body.rotation.x=.16;
  const p=g.pitch,u=p?.progress??0,live=['pitch','miss','result','abs-call'].includes(g.phase)&&!!p;
  const t=live?clamp((u-.48)/.52,0,1):0,ease=t*t*(3-2*t),aim=live?g.pitchAt(clamp(u,0,1.24)):g.cursor;
  const physical=globalThis.BbgPlateLife?.regular(g)?globalThis.BbgPlateLife.stance(g):null;
  const tx=physical?.x??(live?(aim?.x||0)*ease:(aim?.x||0)*.32),ty=physical?.y??(live?(aim?.y||0)*ease:(aim?.y||0)*.32);
  const low=physical?physical.low*.68:clamp((ty-.45)*.55,0,.68),reach=clamp((Math.abs(tx)-.45)*.53,0,.55);
  const block=physical?.block??(p?.bounceAt&&live?clamp((u-.60)/.34,0,1):0);
  a.body.position.y-=low*.16+block*.10;a.body.position.z+=block*.12;a.body.rotation.x+=low*.30+block*.16;a.body.rotation.z-=Math.sign(tx)*reach*.28;
  a.head.rotation.y+=clamp(tx*.15,-.30,.30);
  const x=clamp(tx*(a.isMochi?.31:.39),-.62,.62),y=clamp(.59-ty*.28-block*.15,.16,1.02);
  for(let i=0;i<2;i++){const s=i?1:-1;a.feet[i].position.x=s*((a.isMochi?.24:.29)+block*.09);this.poseLeg(a,i,[s*.15,.32,0],[a.feet[i].position.x,.15,.15]);}
  const received=physical?.receive??(live&&u>=1&&!g.field&&!p.hitBatter&&!p.hitByPitch&&!p.foulTip),impact=physical?.impact??(received?Math.sin(Math.PI*clamp((u-1)/.18,0,1)):0);
  a.glove.scale.x=received?.72+.10*(1-impact):1;a.body.position.z-=impact*.035;
  const mitt=a.hands[0],off=a.hands[1];mitt.position.set(x,y,(a.isMochi?.40:.44)+reach*.11+block*.09);off.position.set(.28,.37-block*.12,.10+block*.24);
  this.poseArm(a,0,[-.245,.94,0],mitt.position.toArray());this.poseArm(a,1,[.245,.94,0],off.position.toArray());
 }
 resetCamera(){
  if(this.camera.view?.enabled)this.camera.clearViewOffset();
  if(this.hero){this.camera.position.set(18,22,35);this.camera.lookAt(0,1,-36);}
  else{this.camera.position.set(.18,3.6,8.8);this.camera.lookAt(0,1.05,-18.4);}
  this.camera.updateMatrixWorld();
  if(this.keyLight){
   this.keyLight.position.set(-27,55,-20);
   this.keyLight.target.position.set(0,0,0);
   this.keyLight.target.updateMatrixWorld();
  }
 }
 // Frame the actual jets and the entire aerial burst envelope, not just
 // the point of landing.  Eight distinct shots work in both aspect ratios.
 derbyCamera(g){
  const plan=NightGame.derbyShowPlan(g),park=g.park,portrait=this.camera.aspect<.95;
  const {anchors,shells}=this.vfx.derbyShow.layout(g,plan),a=plan.center,r=NightPlayers.wallDistance(park,a),h=NightPlayers.fenceHeight(park,a);
  const sx=Math.sin(a),sz=Math.cos(a),lx=Math.cos(a),lz=-Math.sin(a);
  const average=(list,k)=>list.reduce((n,p)=>n+p[k],0)/list.length;
  const tx=average(anchors,'x'),tz=average(anchors,'z')-1,ty=(average(anchors,'y')+average(shells,'y'))*.5+2;
  let cx,cz,height,baseFov;const kind=plan.kind;
  if(plan.wide){
   // Elevated infield shot keeps the entire outfield in frame; no net or
   // empty seats in the foreground. The taller jets remain visible.
   cx=0;cz=portrait?-9:8;height=kind==='victory'?21:17;baseFov=portrait?89:63;
  }else if(kind==='vision'){
   cx=tx-6;cz=tz-(portrait?56:43);height=Math.max(3,average(anchors,'y')-8);baseFov=portrait?60:45;
  }else if(kind==='stands'){
   cx=tx-sx*49-lx*plan.direction*19;cz=tz-sz*49-lz*plan.direction*19;height=Math.max(13,average(anchors,'y')+7);baseFov=portrait?65:49;
  }else if(kind==='field'){
   cx=tx-sx*43;cz=tz-sz*43;height=2.6;baseFov=portrait?61:48;
  }else if(kind==='sideline'){
   cx=tx-sx*47+lx*plan.direction*30;cz=tz-sz*47+lz*plan.direction*30;height=h+7;baseFov=portrait?65:49;
  }else{
   const sweep=kind==='sweep',fan=kind==='fan',side=sweep?plan.direction*14:fan?-plan.direction*19:0;
   const back=fan?57:sweep?52:portrait?46:37;
   cx=sx*(r-back)+lx*side;cz=sz*(r-back)+lz*side;height=h+(fan?23:sweep?11:6);baseFov=portrait?60:46;
  }
  const roof=NightPlayers.roofSurface(park,cx,cz);height=Math.min(height,Number.isFinite(roof)?roof-3.5:Infinity);
  this.camera.position.set(cx,height,-cz);this.cameraFocus.set(tx,ty,-tz);
  this.camera.lookAt(this.cameraFocus);this.camera.updateMatrixWorld(true);
  let required=0;
  const fit=(x,y,z)=>{const v=new T.Vector3(x,y,-z).applyMatrix4(this.camera.matrixWorldInverse),depth=-v.z;if(depth>1)required=Math.max(required,Math.abs(v.x)/(depth*this.camera.aspect*.87),Math.abs(v.y)/(depth*.66));};
  for(const p of anchors){fit(p.x,p.y,p.z);fit(p.x,p.y+Math.min(8*p.lane.height,p.clearance*.72),p.z);}
  for(const p of shells){fit(p.x-p.radius,p.y,p.z);fit(p.x+p.radius,p.y,p.z);fit(p.x,p.y+p.radius,p.z);fit(p.x,p.y-p.radius,p.z);}
  this.camera.fov=clamp(Math.max(baseFov,T.MathUtils.radToDeg(2*Math.atan(required))),40,114);
  this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
  if(this.keyLight){this.keyLight.target.position.set(sx*r,0,-sz*r);this.keyLight.target.updateMatrixWorld();}
 }
 // Camera coordinates are world-space; actors use reflected local Z.
 renderLiveCut(g,time,cut=g.broadcastCut){
  if(!cut)return;
  this._cutFocus=null;
  const u=clamp((cut.preview?0:g.phaseTime-(cut.startAt||0))/cut.duration,0,1),still=motionReduced(),p=still?.5:u,club=g.teams[cut.side],kit=g.uniformKits?.[cut.side];
  for(const a of this.players){a.root.visible=false;a.shadow.visible=false;}
  this.ball.visible=this.ballHalo.visible=this.ballShadow.visible=this.trail.visible=this.landing.visible=this.landingInner.visible=false;
  let x=0,z=18.4,tx=0,tz=18.4,wide=false;
  const pitcher=club.pitchers.find(a=>a.id===cut.playerId)||g.pitcher,batter=club.batters.find(a=>a.id===cut.playerId)||g.batter;
  const place=(a,profile,xx,zz,angle,run=false)=>{this.styleGamePlayer(a,g,cut.side,profile);a.motionStyle=window.NightGame.movementStyle(profile||{no:1});this.animatePlayer(a,xx,zz,angle,time+g.phaseTime,run&&!still,0,.7);if(['catch','homer','walkoff','walkoff-party','strikeout'].includes(cut.kind))mochiExpression(this,a,'happy');};
  if(['doubleplay','inning-end','batter-intro','big-hit','steal','steal-out'].includes(cut.kind)){
   const shot=V.shot(cut.kind,[cut.playerId,g.inning,g.half,cut.id].join('/'),p,this.camera.aspect);
   if(cut.kind==='doubleplay'||cut.kind==='inning-end'){
    x=tx=0;z=tz=24;wide=true;
    const roster=cut.kind==='doubleplay'?[g.fielder('SS',cut.side),g.fielder('2B',cut.side)]:g.lineups[cut.side].filter(a=>a).slice(0,4);
    roster.forEach((profile,i)=>{
     const a=this.fielders[i],offset=i-(roster.length-1)/2,move=V.smooth(p);
     place(a,profile,offset*(cut.kind==='doubleplay'?4.5-1.0*move:4.2),24+(cut.kind==='inning-end'?7*move:0),cut.kind==='inning-end'?Math.PI:(i?-.55:.55),cut.kind==='inning-end'&&!still);
     if(cut.kind==='doubleplay'){
      const j=i?0:1,sign=j?1:-1,w=V.beat(p,.22,.93);const hand=[sign*(.31+.39*w),.91+.31*w,.20+.26*w];a.hands[j].position.set(...hand);this.poseArm(a,j,[sign*.245,.94,0],hand);
     }
    });
    tz+=cut.kind==='inning-end'?7*V.smooth(p):0;
   }else if(cut.kind==='batter-intro'){
    x=tx=batter.hand==='L'?1.65:-1.65;z=tz=7;
    const a=this.batter;a.swingActive=false;a.bunting=false;a.batHand=batter.hand||'R';a.pitchProgress=0;place(a,batter,x,z,Math.PI,false);
    if(!a.isMochi&&a.bat){const w=V.beat(p,.12,.94);a.bat.rotation.x+=.25*w;const grip=new T.Vector3(0,1,0).applyEuler(a.bat.rotation);for(let i=0;i<2;i++){const sign=i?1:-1;a.hands[i].position.copy(a.bat.position).addScaledVector(grip,i?.015:-.135);this.poseArm(a,i,[sign*.245,.94,0],a.hands[i].position.toArray());}}
   }else{
    const bag=(g.baseCoords||NightGame.BASES)[cut.base||2],a=this.runners[0],safe=cut.kind!=='steal-out';
    x=tx=bag.x;z=tz=bag.y;place(a,batter,x,z,shot.sign*.35,false);
    const w=V.beat(p,0,.76);a.body.rotation.x=(safe?-.45:.35)*w;a.body.position.y=-.18*w;
    for(let i=0;i<2;i++){const sign=i?1:-1,hand=[sign*(.28-.10*w),.65+.15*w,.18+.20*w];a.hands[i].position.set(...hand);this.poseArm(a,i,[sign*.245,.94,0],hand);}
    if(cut.kind!=='big-hit'){
     const other=cut.side==='home'?'away':'home',def=g.fielder(cut.base===3?'3B':'SS',other),fd=this.fielders[1];
     this.styleGamePlayer(fd,g,other,def);this.animatePlayer(fd,x+shot.sign*3.5,z+1.0,-shot.sign*Math.PI/2,time,false);if(!safe){const w=V.beat(p,.12,.92);fd.hands[0].position.set(-.32,.61,.40+.27*w);this.poseArm(fd,0,[-.245,.94,0],fd.hands[0].position.toArray());}
    }
   }
   this.camera.position.set(tx+shot.x+shot.drift,shot.height,-tz+shot.back);this.camera.lookAt(tx,wide?1.5:1.65,-tz);this.camera.fov=shot.fov;
   this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);this._cutFocus=new T.Vector3(tx,1.65,-tz);this.canvas.dataset.cameraView='broadcast-'+cut.kind;return;
  }else if(cut.kind==='relief'||cut.kind==='pressure'||cut.kind==='final-inning'){
   const entrance=cut.kind==='relief'?clamp(p/.85,0,1):1;
   x=cut.kind==='relief'?7*(1-entrance):0;z=cut.kind==='relief'?26-7.6*entrance:18.4;
   this.pitcher.throwHand=pitcher.hand||'R';this.pitcher.releaseProgress=null;this.pitcher.fromSet=false;place(this.pitcher,pitcher,x,z,cut.kind==='relief'&&entrance<1?Math.atan2(-7,-7.6):Math.PI,cut.kind==='relief'&&entrance<1);
   tx=x;tz=z;
   if(cut.kind==='relief'&&p>.68){const a=this.pitcher,w=V.beat(p,.68,1),i=a.throwHand==='L'?0:1,s=i?1:-1,h=a.hands[i];h.position.set(s*.26,.68+.34*w,.30+.25*w);this.poseArm(a,i,[s*.245,.94,0],h.position.toArray());}
   if(cut.kind==='pressure'&&cut.base){const b=(g.baseCoords||NightGame.BASES)[cut.base],s=g.side,profile=g.lineups[s].find(a=>a.id===g.baseIds[cut.base-1]),a=this.runners[0];this.styleGamePlayer(a,g,s,profile);this.animatePlayer(a,b.x,b.y,Math.PI,time,false);
    if(p>.58){tx=b.x;tz=b.y;}}
  }else if(cut.kind==='strikeout'||cut.kind==='momonga-conceded'){
   x=tx=0;z=tz=18.4;const actor=this.pitcher;actor.throwHand=pitcher.hand||'R';actor.releaseProgress=null;actor.fromSet=false;place(actor,pitcher,x,z,Math.PI);
   if(actor.isMomonga){
    const crying=cut.kind==='momonga-conceded',reaction=cut.preview?'neutral':crying?'cry':cut.momongaReaction==='victory-smile'?'victory-smile':'peace';
    const peace=reaction==='peace',smile=reaction==='victory-smile';
    mochiExpression(this,actor,reaction);
    animateMomongaForm(actor,0,0,false,still?0:Math.sin(p*Math.PI*2)*(crying?-.6:1));
    if(crying||peace||smile){actor._reactionGlove=actor.glove.visible;actor.glove.visible=false;}
    if(peace){
     const bounce=still?0:.014*Math.sin(p*Math.PI*4);
     // Palms lie alongside the lower cheeks, forward of the body surface.
     // Mirror the solid inward-facing V-paws, with the fingers clear of the eyes.
     for(let i=0;i<2;i++){
      const sign=i?1:-1,hand=[sign*.49,.69+bounce,.52];
      actor.hands[i].position.set(...hand);this.poseArm(actor,i,[sign*.43,.59,.04],hand);
      const gesture=actor.mochiParts.momonga.peace[i];gesture.position.copy(actor.hands[i].position);gesture.rotation.set(-.06,sign*-.08,0);
     }
    }else if(smile){
     const bounce=still?0:.035*Math.sin(p*Math.PI*2);
     actor.body.rotation.x=-.025;actor.root.position.y=Math.max(0,bounce);
     for(let i=0;i<2;i++){const sign=i?1:-1,hand=[sign*.41,.58+bounce,.51];actor.hands[i].position.set(...hand);this.poseArm(actor,i,[sign*.43,.59,.04],hand);}
    }else if(crying){
     const tremble=still?0:Math.sin(p*Math.PI*14)*.018;
     actor.root.position.x+=tremble;actor.body.rotation.x=.075;actor.body.rotation.z=tremble;
     for(let i=0;i<2;i++){const sign=i?1:-1,hand=[sign*.55,.35+tremble*sign,.25];actor.hands[i].position.set(...hand);this.poseArm(actor,i,[sign*.43,.59,.04],hand);}
    }
   }else{
    const i=pitcher.hand==='L'?0:1,sign=i?1:-1,beat=cut.preview?0:Math.sin(Math.PI*clamp(p*1.2,0,1)),lift=cut.level>=3?.73:.43,hand=[sign*(.28+.17*beat),.86+lift*beat,.18+.12*beat];
    actor.hands[i].position.set(...hand);this.poseArm(actor,i,[sign*.245,.94,0],hand);actor.body.rotation.x=-.08*beat;
    if(cut.kind==='strikeout'&&g.regularPlay&&!cut.preview&&!still&&p<=.68)Motion391.eventMotion(this,actor,'cheer',p/.68);
    if(cut.kind==='strikeout'&&g.regularPlay&&!cut.preview&&!still&&p>.68){
     actor.root.visible=actor.shadow.visible=false;const b=this.batter,profile=g.batter,left=profile.hand==='L'?-1:1,xx=-left*1.65,age=(p-.68)/.32;
     this.styleGamePlayer(b,g,g.side,profile);b.batHand=profile.hand||'R';b.swingActive=false;b.bunting=false;b.pitchProgress=0;
     this.animatePlayer(b,xx,4.4,Math.PI,time,false);b.head.rotation.x=.28*V.smooth(age);b.body.rotation.x+=.12*V.smooth(age);
     const j=left===1?1:0,sgn=j?1:-1;b.hands[j].position.set(sgn*.34,.69-.18*V.smooth(age),.21);this.poseArm(b,j,[sgn*.245,.94,0],b.hands[j].position.toArray());
     Motion391.eventMotion(this,b,'strikeout',age);
     this.camera.position.set(xx+left*2.9,2.6,1.2);this.camera.lookAt(xx,1.55,-4.4);this.camera.fov=this.camera.aspect<.85?49:40;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);this._cutFocus=new T.Vector3(xx,1.55,-4.4);return;
    }
   }
   }else if(cut.kind==='catch'){
   
   x=cut.x??0;z=cut.z??35;tx=x;tz=z;const a=this.fielders[cut.fielder??0]||this.fielders[0];
   const profile=club.batters.find(b=>b.id===cut.playerId)||club.pitchers.find(b=>b.id===cut.playerId)||g.fielder(cut.pos||'CF',cut.side);
   place(a,profile,x,z,Math.PI);const beat=Math.sin(Math.PI*clamp(p*1.2,0,1));a.hands[0].position.set(-.42,1.25+.52*beat,.20);this.poseArm(a,0,[-.245,.94,0],a.hands[0].position.toArray());
   a.hands[1].position.set(.38,.91+.38*beat,.18);this.poseArm(a,1,[.245,.94,0],a.hands[1].position.toArray());a.body.rotation.y=.18*beat;
  }else if(cut.kind==='homer'&&g.derby){
   x=tx=batter.hand==='L'?1.65:-1.65;z=tz=.4;
   const actor=this.runners[0];place(actor,batter,x,z,Math.PI*.12,false);
   const beat=still?.82:Math.sin(Math.PI*clamp(p*.72+.19,0,1)),i=batter.hand==='L'?0:1,sign=i?1:-1;
   const hand=[sign*.57,1.25+.52*beat,.16];actor.hands[i].position.set(...hand);
   this.poseArm(actor,i,[sign*.245,.94,0],hand);actor.head.rotation.y=-.12*sign;actor.body.rotation.y=.12*sign;
  }else if(['walkoff','walkoff-party'].includes(cut.kind)){
   x=tx=0;z=tz=3;wide=true;const a=this.runners[0];place(a,batter,0,3,Math.PI);
   const celebrate=(actor,beat)=>{
    for(let k=0;k<2;k++){
     const hand=[k?.38:-.38,1.37+beat*.18,.15];
     actor.hands[k].position.set(...hand);this.poseArm(actor,k,[k?.245:-.245,.94,0],hand);
    }
   };
   celebrate(a,still?1:Math.sin(16*p));
   const teammates=g.lineups[cut.side].filter(b=>b.id!==batter.id).slice(0,7);
   teammates.forEach((b,i)=>{
    const actor=this.fielders[i],angle=(i-3)*.88,dist=2.15+.18*(i%2);
    const u=still?1:clamp((p-.026*i)/.64,0,1),ease=u*(2-u);
    const endX=Math.sin(angle)*dist,endZ=3+Math.cos(angle)*dist;
    const xx=endX+(12+i*.7-endX)*(1-ease),zz=endZ+(6+i*.72-endZ)*(1-ease)+Math.sin(Math.PI*u)*(i-3)*1.25;
    place(actor,b,xx,zz,Math.atan2(-xx,3-zz),u<.92);
    if(u>.74){
     const jump=still?0:Math.max(0,Math.sin(24*p+i));
     actor.root.position.y+=jump*.26;celebrate(actor,jump);
    }
   });
   const losers=cut.side==='home'?'away':'home';
   for(let i=0;i<2;i++){
    const actor=this.fielders[7+i],profile=i?g.lineups[losers][0]:g.pitcher;
    this.styleGamePlayer(actor,g,losers,profile);
    this.animatePlayer(actor,i?4.5:-4.5,8+i*2,i?Math.PI+.52:Math.PI-.52,0,false,0,0);
    actor.head.rotation.x=.42;actor.body.rotation.x=.13;mochiExpression(this,actor,'sad');
   }
  }else{
   const sequencePose=!still&&cut.kind==='homer'&&RoundTrip.cutPose(g,p);
   const hrPose=cut.kind==='homer'&&!g.derby?sequencePose||V.homerCutPose(cut.director||{style:V.celebration(batter,g,cut.tag)},p):null;
   const stride=hrPose?hrPose.travel*hrPose.motion:3.8*p;
   x=cut.kind==='homer'?1+stride:-3+2*p;z=cut.kind==='homer'?1+stride:0;tx=x;tz=z;
   const a=cut.kind==='homer'?this.runners[0]:this.batter;
   a.swingActive=false;a.bunting=false;a.batHand=batter.hand||'R';place(a,batter,x,z,cut.kind==='homer'?Math.PI/4:Math.PI,(cut.kind==='homer'&&(hrPose?.running??true))||cut.kind==='pinch-hit');if(cut.kind==='homer'){
    const style=sequencePose?.style||cut.director?.style||V.celebration(batter,g,cut.tag),beat=V.beat(p,.06,.95),i=batter.hand==='L'?0:1,sign=i?1:-1;
    this.canvas.dataset.homerStyle=style;
    const mascot=a.isMochi||a.isMomonga||a.isMie||a.isYosi,raise=hrPose?.raise??(.44*beat);
    const hand=[sign*(mascot?.34:.32+.14*beat),mascot?.78+Math.min(.28,raise):.87+raise,.20+.08*beat];a.hands[i].position.set(...hand);this.poseArm(a,i,[sign*.245,.94,0],hand);a.head.rotation.y=sign*(hrPose?.look??.35*beat);a.body.rotation.y+=sign*.12*beat;
    if(hrPose&&!still){a.body.rotation.x+=hrPose.lean*.22;a.root.position.y+=hrPose.jump*(mascot?.5:1);if(hrPose.celebrateBoth){const j=1-i,h=a.hands[j];h.position.set(-sign*.31,mascot?.85:.89+raise,.22);this.poseArm(a,j,[-sign*.245,.94,0],h.position.toArray());}}
    if(!still){
     Motion391.eventMotion(this,a,'homer',p);
     if(sequencePose)RoundTrip.finishSwing(this,g,a,p);
    }
    if(!sequencePose&&['team','walkoff','grand-slam'].includes(style)){
     const mates=g.lineups[cut.side].filter(b=>b.id!==batter.id).slice(0,2);
     mates.forEach((b,i)=>{const mate=this.fielders[i],side=i?1:-1;place(mate,b,x+side*4.2,z+2.5,Math.PI+side*.6,true);this.posePlayReaction(mate,'hit',p*.72,.76);});wide=true;
    }
   }
  }
  if(!still&&RoundTrip.bench(this,g,cut,p,place,(eye,goal)=>prepareFieldCamera(this).clearCamera(eye,goal)))return;
  // Fit the entire actual visible actor in world space, including the
  // twofold player scale, tail, ears and either gesture or relaxed paws.
  if(cut.kind==='homer'&&!g.derby&&!wide&&(this.runners[0].isMochi||this.runners[0].isMomonga||this.runners[0].isYosi||this.runners[0].isMie)){this.frameMomongaReaction(this.runners[0]);return;}
  if((cut.kind==='strikeout'||cut.kind==='momonga-conceded')&&this.pitcher.isMomonga){
   this.frameMomongaReaction(this.pitcher);return;
  }
  const side=cut.kind==='strikeout'?(pitcher.hand==='L'?-1:1):cut.kind==='homer'&&cut.variant==='liner'?-1:tx>10?-1:1,dist=wide?13:cut.kind==='homer'&&cut.variant==='deep'?8:cut.kind==='catch'?4.5:6.2;
  const angleVariant=(cut.director?.seed??NightMatchPolish.hash([cut.playerId,g.inning,g.outs,cut.id||0].join('/')))%3;
  const directed=cut.kind==='homer'&&!g.derby&&cut.director?(!still&&RoundTrip.cutPose(g,p)||V.homerCutPose(cut.director,p)).camera:null;
  if(directed){const [ox,oy,oz,of]=directed,goal=new T.Vector3(tx,wide?1.4:1.3,-tz),pos=new T.Vector3(tx+ox,oy,-tz+oz);const roof=domeCameraLimit(this,pos,NightPlayers.roofSurface(g.park,pos.x,-pos.z)-3.5);if(Number.isFinite(roof))pos.y=Math.min(pos.y,roof);if(pos.y>.85&&prepareFieldCamera(this).clearCamera(pos,goal)){this.camera.position.copy(pos);this.camera.lookAt(goal);this.camera.fov=of+(this.camera.aspect<.85?7:0);this._cutFocus=goal;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);return;}}
  this.camera.position.set(tx+side*(wide?5:angleVariant===1?3.1:angleVariant===2?1.5:2.4-.8*p),wide?6.2:cut.kind==='strikeout'?1.65:cut.variant==='tower'||angleVariant===1?3.6:2.6,-tz+(cut.kind==='strikeout'?4.7:dist));
  this.camera.lookAt(tx-(cut.preview?.65:0),wide?1.4:1.65,-tz);this.camera.fov=wide?53:this.camera.aspect<.85?47:38;
  this._cutFocus=new T.Vector3(tx,wide?1.4:1.65,-tz);
  this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
 }
 frameMomongaReaction(actor){
  const fov=43,tan=Math.tan(fov*Math.PI/360),aspect=Math.max(.2,this.camera.aspect);
  const bounds=new T.Box3(),part=new T.Box3();actor.root.updateWorldMatrix(true,true);
  // Exclude invisible human placeholders, glove and folded gesture meshes.
  actor.root.traverseVisible(mesh=>{
   if(!mesh.isMesh||!mesh.geometry)return;
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   part.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);bounds.union(part);
  });
  if(bounds.isEmpty())return;
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  // Keep horizontal breathing room on tall phones and clear the top skip
  // control / lower result caption, even when the paws or tail move.
  const distance=Math.max(size.x/(2*tan*aspect*.93),size.y/(2*tan*.72),2.7);
  const y=center.y-distance*tan*.10;
  this.camera.position.set(center.x,y,bounds.max.z+distance);this.camera.lookAt(center.x,y,bounds.max.z);
  this.camera.fov=fov;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
 }
 broadcastCamera(g){
  this.overviewCamera(g.park);
  if(globalThis.NightIntro?.enabled(g)){
   const f=NightIntro.frame(g),still=motionReduced();
   this.canvas.dataset.introVariant=String(f.programIndex);this.canvas.dataset.introProgram=f.program;this.canvas.dataset.introShot=f.shot[0];
   const key=[this.parkKey,this.parkSig,this.width,this.height,f.seed,f.index,!!still].join('/');
   if(this.introRoute?.key!==key){
    const obstacles=prepareFieldCamera(this);
    const safe=[0,.25,.5,.75,1].every(progress=>{
     const shot=NightIntro.camera(f,this.camera.aspect,progress,still),pos=new T.Vector3(...shot.position),target=new T.Vector3(...shot.target);
     const roof=domeCameraLimit(this,pos,NightPlayers.roofSurface(g.park,pos.x,-pos.z)-3.5);
     return pos.y>=.85&&(!Number.isFinite(roof)||pos.y<=roof)&&obstacles.clearCamera(pos,target);
    });
    this.introRoute={key,safe};
   }
   if(this.introRoute.safe){
    const s=NightIntro.camera(f,this.camera.aspect,f.progress,still);
    this.camera.position.set(...s.position);this.cameraFocus.set(...s.target);this.camera.lookAt(this.cameraFocus);
    this.camera.fov=f.kind==='playball'&&g.park.id==='dome'?54:s.fov;
    this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
   }else this.canvas.dataset.introShot='safe-overview';
   return;
  }
  const t=g.phaseTime,still=motionReduced();if(still&&(t<4000||t>=7000))return;
  const variant=NightMatchPolish.hash([g.conditionSeed,g.park.id,g.teams.away.id,g.teams.home.id].join('/'))%6;
  this.canvas.dataset.introVariant=String(variant);
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  const overview=this.camera.position.clone(),focus=new T.Vector3(0,1.1,-(globalThis.NightStadium?.mochi(g.park)?(NightStadium.artLayout(g.park).maxZ+NightStadium.artLayout(g.park).minZ)/2:(g.park.pro?proOverview(g.park):OVERVIEW_FRAMES[g.park.id]||DEFAULT_OVERVIEW).target)),fov=this.camera.fov;
  if(t<4000){const p=smooth(t/4000),side=variant%2?-1:1;
   if(variant===0){this.camera.position.x+=-5+10*p;this.camera.position.y*=1-.08*p;}
   else if(variant===1){this.camera.position.lerp(new T.Vector3(side*9,9,14),.40+.35*p);focus.set(0,1.5,-18.4);}
   else if(variant===2){this.camera.position.lerp(new T.Vector3(side*20,7,7),.38+.32*p);focus.set(0,1,-15);}
   else if(variant===3){this.camera.position.x+=side*(12-7*p);focus.x=side*12;focus.z=-45;}
   else if(variant===4){this.camera.position.lerp(new T.Vector3(side*6,5,10),.55+.22*p);focus.set(0,1.4,-12);}
   else{this.camera.position.lerp(new T.Vector3(side*4,3.6,9),.60+.24*p);focus.set(0,1.1,-18.4);}
   this.camera.lookAt(focus);}
  else if(t<7000){const p=still?0:smooth(((t-4000)%1500)/1500),side=t<5500?-1:1;/* The scene reflects local Z: mound +18.4 is world -18.4. */this.camera.position.set(side*(variant===1?3.5-1.0*p:variant===4?1.0+.5*p:2.1-.65*p),variant===5?1.65:variant===3?3.1:2.1,-12.4-.5*p+(variant===2?1.4:0));this.camera.lookAt(0,1.68,-18.4);this.camera.fov=this.camera.aspect<.85?48:40;}
  else if(t<9000){const p=smooth((t-7000)/2000);
   if(g.regularPlay){this.camera.position.set((variant%2?-1:1)*(8-2*p),5.6,-13);this.camera.lookAt(0,1.6,-25);this.camera.fov=this.camera.aspect<.85?59:48;}
   else{this.camera.position.x=(variant%2?-1:1)*(4+variant)*(1-p);this.camera.position.y*=1-(variant%3)*.07*p;this.camera.lookAt(focus);}
  }
  else{const p=smooth((t-9000)/1500);this.camera.position.copy(overview.lerp(new T.Vector3(.18,3.6,8.8),p));this.camera.lookAt(focus.lerp(new T.Vector3(0,1.05,-18.4),p));this.camera.fov=fov+((g.park.id==='dome'?54:49)-fov)*p;}
  this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
 }
 // Opening-only poses reuse the existing rigs; official simulation is read-only.
 renderIntroActors(g,time){
  if(!globalThis.NightIntro?.enabled(g))return;
  const f=NightIntro.frame(g),still=motionReduced(),u=still?.5:f.progress,t=still?0:f.elapsed,focus=NightIntro.focus(f.kind);
  for(const a of this.players){this.resetActorPresentation(a);a.root.visible=a.shadow.visible=false;}
  this.ball.visible=this.ballHalo.visible=this.ballShadow.visible=this.trail.visible=this.landing.visible=this.landingInner.visible=false;
  // Stadium and matchup shots precede the defensive entrance. The ground
  // must be empty, including shadows and equipment attached to player roots.
  // Crowds and stadium decorations are not player actors and stay visible.
  if(['venue','field','crowd','versus'].includes(f.kind))return;
  const roster=s=>g.lineups[s]||[],starter=s=>g.introStarter(s);
  const place=(a,s,profile,x,z,angle=0,run=false,swing=0,pace=.78,clockRate=1,introMotion=null)=>{
   if(!a||!profile)return null;
   this.styleGamePlayer(a,g,s,profile);a.motionStyle=NightGame.movementStyle(profile);a.liveGait=null;
   if(a.role==='pitcher'){a.throwHand=profile.hand||'R';a.pitchForm=NightGame.pitchingForm(profile);a.releaseProgress=null;a.fromSet=false;a.deliveryRhythm=null;a.deliveryLeg=null;}
   if(a.role==='batter'){a.batHand=profile.hand==='L'?'L':'R';a.batForm=NightGame.battingForm(profile);a.swingActive=swing>0;a.bunting=false;a.contactVisual=null;a.pitchProgress=0;a.missedSwing=false;a.powerSwing=false;}
   this.animatePlayer(a,x,z,angle,t*clockRate+posePhaseNumber(a)*13,run&&!still,swing,pace,introMotion);
   return a;
  };
  const gesture=(a,m,phase=u)=>{
   if(!a||a.simpleVariety||still)return;
   if(f.kind==='lineup'&&a.isMochi){a.head.rotation.y+=.09*m.side*Math.sin(Math.PI*phase);return;}
   const id=m.id,s=m.side,i=s>0?1:0,w=Math.sin(Math.PI*clamp(phase,0,1)),wave=Math.sin((phase+m.phase)*Math.PI*4),low=a.isMochi?.20:0;
   const hand=(j,x,y,z)=>{const h=a.hands[j];h.position.set(x,y-low,z);this.poseArm(a,j,[j?.245:-.245,.94,0],h.position.toArray());};
   const raise=a.isMochi?.22:.46;
   // Do not detach either hand from the bat during a batter's pose.
   if(a.role==='batter'){
    if(id==='grip'||id==='bat-tap')a.head.rotation.x+=.10*w;
    else if(id==='look')a.head.rotation.y+=s*.26*w;
    else if(id==='shoulder'||id==='stretch')a.body.rotation.x+=.08*w;
    return;
   }
   switch(id){
    case'cap':hand(i,s*.29,.87+raise*w,.15);a.head.rotation.x=-.12*w;break;
    case'glove-set':hand(0,-.18,.70+.22*w,.30);hand(1,.16,.70+.22*w,.30);break;
    case'stretch':a.body.rotation.z=s*.11*w;hand(i,s*(.31+.15*w),.72+raise*w,.14);break;
    case'nod':a.head.rotation.x=.20*w;break;
    case'warm-throw':hand(i,s*.28,.72+raise*w,.15+.32*w);a.body.rotation.y=s*.18*w;break;
    case'breath':a.body.position.y+=.025*w;break;
    case'rosin':a.body.rotation.x=.23*w;hand(i,s*.28,.66-.22*w,.24);break;
    case'shoulder':a.body.rotation.y=s*.22*w;hand(i,s*.34,.80+.12*w,.17);break;
    case'mitt':hand(0,-.24,.65+.22*w,.42);break;
    case'crouch':a.body.position.y-=.13*w;a.body.rotation.x+=.20*w;break;
    case'signal':hand(1,.13,.49-.10*w,.25);a.head.rotation.x=.12*w;break;
    case'return-ready':hand(i,s*.27,.75+.23*w,.36);break;
    case'practice-swing':case'grip':case'bat-tap':hand(i,s*.24,.74,.28);break;
    case'look':a.head.rotation.y=.32*s*w;break;
    case'jog':a.body.rotation.x+=.08*w;break;
    case'wave':hand(i,s*.35,.86+raise*w,.18+.07*wave);break;
    case'point':hand(i,s*.38,.81+.16*w,.32);a.head.rotation.y=s*.19*w;break;
    case'bounce':a.root.position.y+=Math.abs(wave)*(a.isMochi?.13:.055);break;
    case'cheer':hand(0,-.32,.83+raise*w,.22);hand(1,.32,.83+raise*w,.22);break;
    case'clap':hand(0,-.14-.10*Math.abs(wave),.83,.38);hand(1,.14+.10*Math.abs(wave),.83,.38);break;
    case'fist':hand(i,s*.31,.85+raise*w,.20);break;
    case'high-five':hand(i,s*.34,.85+raise*w,.33);break;
    case'grounder':a.body.position.y-=.12*w;a.body.rotation.x+=.30*w;hand(0,-.23,.57-.24*w,.36);break;
    case'side-throw':a.body.rotation.y=s*.32*w;hand(i,s*(.31+.12*w),.84,.13+.36*w);break;
    case'fold':hand(0,-.16,.68,.30);hand(1,.16,.68,.30);break;
    case'cleats':a.body.rotation.x=.16*w;a.head.rotation.x=.24*w;break;
    case'ready':a.head.rotation.y=.10*s*w;break;
   }
  };
  // Distinct approach and full-body finish. Only presentation transforms
  // change; keep actual field positions and the compact mascot rig.
  const arrivalPose=(a,entry,run,sign,profile)=>{
   if(still)return;
   const id=entry.motion,gait=entry.gait,t=entry.travelProgress,p=entry.poseProgress,j=sign>0?1:0;
   const wave=Math.sin((run?t:p)*Math.PI*4),w=Math.sin(Math.PI*p),hold=NightIntro.smooth(clamp(p*2.5,0,1)),moving=entry.gaitWeight;
   const jump=t>.30?Math.sin(Math.PI*clamp((t-.30)/.70,0,1))**2:0,brake=NightIntro.smooth(clamp((t-.76)/.24,0,1));
   const hops=Math.sin(Math.PI*t*2)**2*moving;
   if(a.simpleVariety){
    if(run){
     if(id==='walk-wave'||gait==='cheer'){a.arms[0].rotation.x-=1.3*moving;a.arms[1].rotation.x-=1.3*moving;}
     if(gait==='hop')a.root.position.y+=.55*jump;
     if(gait==='skip'||gait==='cheer')a.root.position.y+=.36*hops;
     if(gait==='dash')a.body.rotation.x+=.24*moving;
     if(gait==='shuffle')a.body.rotation.x+=.10*moving;
     if(gait==='spin')for(let n=0;n<2;n++)a.arms[n].rotation.z=(n?1:-1)*.65*moving;
     return;
    }
    if(['ready','shuffle','ground-ball','catcher-set','hop-land'].includes(id)){a.body.rotation.x+=.40*hold;a.arms[0].rotation.x=-.8*hold;a.arms[1].rotation.x=-.8*hold;}
    else if(['walk-wave','mascot-cheer','fist-pump'].includes(id)){a.arms[0].rotation.x=-1.55*hold;a.arms[1].rotation.x=-1.55*hold;a.root.position.y+=.20*w;}
    else if(['fly-catch','glove-salute'].includes(id)){a.arms[0].rotation.x=-1.8*hold;a.head.rotation.x=-.30*hold;}
    else if(id==='pitch-windup'||id==='quick-throw'){a.arms[1].rotation.x=-2*w;a.body.rotation.x+=.36*w;}
    else if(id==='first-stretch'){a.legs[0].rotation.x=.65*hold;a.arms[0].rotation.x=-1.4*hold;}
    else if(id==='dash-brake'){a.body.rotation.x-=.3*w;}
    else if(id==='cool-fold'){a.arms[0].rotation.x=a.arms[1].rotation.x=-.76*hold;}
    else if(id==='back-turn'||id==='spin-land'){a.arms[j].rotation.x=-1.15*hold;}
    return;
   }
   const small=a.isMochi,short=small?.48:1;
   const hand=(i,dx,dy,dz,k=1)=>{
    const v=a.hands[i].position;v.x+=dx*short*k;v.y+=dy*short*k;v.z+=dz*short*k;
    this.poseArm(a,i,[i?.245:-.245,.94,0],v.toArray());
   };
   const foot=(i,dx,dy,dz,k=1)=>{
    const v=a.feet[i].position,legScale=small?.55:1;v.x+=dx*legScale*k;v.y+=dy*legScale*k;v.z+=dz*legScale*k;
    this.poseLeg(a,i,[i?.15:-.15,.46,0],[v.x,v.y+.035,v.z]);
   };
   const spread=(amount,k)=>{foot(0,-amount,0,0,k);foot(1,amount,0,0,k);};
   const armsUp=k=>{hand(0,-.22,.72,.08,k);hand(1,.22,.72,.08,k);a.head.rotation.x-=.14*k;};
   const crouch=(depth,k)=>{
    a.body.position.y-=depth*(small?.42:1)*k;a.body.rotation.x+=.38*k;spread(.12,k);
    hand(0,-.08,-.20,.24,k);hand(1,.02,-.17,.21,k);
   };
   const throwPose=(weight,fast=false)=>{
    const side=profile?.hand==='L'?-1:1,arm=side===1?1:0,lead=1-arm;
    const lift=Math.sin(Math.PI*clamp(p/(fast?.46:.58),0,1));
    const release=NightIntro.smooth(clamp((p-.36)/.42,0,1));
    foot(lead,0,fast?.18:.42,-.16,lift);hand(arm,side*.19,.72-.26*release,-.25+.70*release,weight);
    hand(lead,-side*.12,.29,.21,weight);a.body.rotation.y+=side*(.72*lift-.52*release);
    a.body.rotation.x+=.28*release;
   };
   if(run){
    switch(gait){
     case'dash':
      a.body.rotation.x+=(.25*(1-brake)-.23*brake)*moving;
      a.body.position.y-=.045*brake*moving;spread(.14,brake*moving);break;
     case'walk':
      a.body.rotation.x*=1-.75*moving;a.body.rotation.z*=1-.65*moving;
      if(id==='walk-wave'){armsUp(moving*(.86+.12*wave));a.head.rotation.y+=sign*.40*wave*moving;}
      else if(id==='glove-salute'){hand(0,.10,.22,.30,moving);hand(1,-.17,.25,.28,moving*(.65+.35*wave));}
      else if(id==='back-turn'){a.head.rotation.y+=sign*.26*moving*Math.sin(Math.PI*t);}
      else if(id==='cool-fold'){hand(0,.25,.19,.05,moving);hand(1,-.25,.19,.05,moving);}
      break;
     case'hop':
      a.root.position.y+=(small?.43:.65)*jump;a.body.rotation.x-=.24*jump;
      foot(0,0,.12,-.12,jump);foot(1,0,.12,-.12,jump);armsUp(jump*.67);break;
     case'skip':{
      const stride=Math.sin(t*Math.PI*4);
      a.root.position.y+=(small?.25:.36)*hops;
      foot(stride>=0?0:1,0,.24,.12,Math.abs(stride)*moving);
      hand(j,sign*.22,.32,.04,moving*(.6+.3*wave));a.body.rotation.z+=sign*.13*wave*moving;break;
     }
     case'cheer':
      a.root.position.y+=(small?.38:.43)*hops;armsUp(moving*(.90+.10*wave));
      a.body.rotation.z+=sign*.12*wave*moving;spread(.09,hops);break;
     case'spin':
      hand(0,-.36,.26,.07,moving);hand(1,.36,.26,.07,moving);
      a.root.position.y+=(small?.15:.26)*jump;spread(.12,jump);break;
     case'shuffle':
      // Root faces sideways; actual steps alternate laterally, not a forward
      // running animation with only a torso twist.
      for(let n=0;n<2;n++){const v=a.feet[n].position,side=n?1:-1;foot(n,side*.13*wave,0,-(v.z-(small?.03:.10)),moving);}
      a.body.rotation.x+=.10*moving;spread(.13,(.55+.35*Math.abs(wave))*moving);
      hand(0,-.08,.06,.18,.60*moving);hand(1,.08,.06,.18,.60*moving);break;
     case'retreat':
      for(let n=0;n<2;n++){const v=a.feet[n].position;foot(n,0,0,-2*(v.z-(small?.03:.10)),moving);}
      a.body.rotation.x-=.25*moving;hand(0,-.10,.55,.20,moving);a.head.rotation.x-=.30*moving;break;
    }
    return;
   }
   switch(id){
    case'ready':crouch(.16,hold);a.head.rotation.x-=.12*hold;break;
    case'dash-brake':a.body.rotation.x-=.34*w;a.body.position.y-=.09*w;spread(.18,w);hand(0,-.20,.08,.06,w);hand(1,.20,.08,.06,w);break;
    case'walk-wave':armsUp(hold*(.90+.10*wave));a.head.rotation.y+=sign*.38*wave*hold;break;
    case'hop-land':crouch(.19,w);a.body.rotation.x+=.12*w;break;
    case'fist-pump':hand(0,-.39,.30,.08,hold);hand(1,.39,.30,.08,hold);a.body.rotation.x-=.18*hold;a.head.rotation.x-=.22*hold;break;
    case'shuffle':crouch(.22,hold);a.body.rotation.y+=sign*.24*w;break;
    case'glove-salute':{
     hand(0,.08,.18,.24,hold);hand(1,-.28,.18,.27,hold*(.55+.45*Math.abs(wave)));
     a.head.rotation.x+=.13*hold;a.body.rotation.x+=.14*hold;break;
    }
    case'cool-fold':hand(0,.31,.23,.04,hold);hand(1,-.31,.24,.04,hold);a.body.rotation.y+=sign*.29*hold;a.head.rotation.y-=sign*.34*hold;break;
    case'back-turn':hand(j,sign*.10,.49,.12,hold);a.head.rotation.y+=sign*.15*hold;break;
    case'skip-step':foot(j,0,.20,-.10,w);hand(j,sign*.16,.37,.05,hold);a.body.rotation.z-=sign*.13*w;break;
    case'spin-land':spread(.17,hold);hand(0,-.29,.23,.06,hold);hand(1,.29,.23,.06,hold);a.body.rotation.x-=.13*hold;break;
    case'mascot-cheer':armsUp(hold);a.root.position.y+=(small?.24:.28)*w*w;break;
    case'pitch-windup':throwPose(w);break;
    case'catcher-set':
     crouch(.30,hold);spread(.11,hold);hand(0,-.03,.25,.25,hold);hand(1,-.16,.16,.19,w);a.head.rotation.x-=.12*hold;break;
    case'first-stretch':
     foot(0,-.13,0,.46,hold);foot(1,.14,0,-.38,hold);a.body.rotation.x+=.25*hold;
     hand(0,-.11,.22,.64,hold);a.body.position.y-=.12*(small?.5:1)*hold;break;
    case'quick-throw':throwPose(w,true);break;
    case'backhand':
     a.body.rotation.x+=.28*hold;a.body.rotation.z-=.21*hold;a.body.rotation.y+=.26*hold;hand(0,.42,-.18,.24,hold);hand(1,-.05,-.06,.10,hold);foot(0,-.10,0,-.12,hold);foot(1,.14,0,.20,hold);a.head.rotation.y=-.22*hold;break;
    case'relay-throw':
     throwPose(w,true);a.body.rotation.y+=.26*w;a.body.rotation.z-=.10*w;foot(0,-.12,0,.19,w);foot(1,.11,0,-.15,w);a.head.rotation.y=.25*hold;break;
    case'ground-ball':
     crouch(.23,w);hand(0,-.08,-.23,.23,w);a.body.rotation.x+=.20*w;a.head.rotation.x+=.12*w;break;
    case'fly-catch':
     a.root.position.y+=(small?.32:.45)*w*w;hand(0,-.12,.83,.27,w);hand(1,-.11,.38,.16,w);a.head.rotation.x-=.31*w;a.body.rotation.x-=.18*w;break;
   }
   if(small&&['walk-wave','hop-land','fist-pump','mascot-cheer','skip-step'].includes(id)&&p>.12&&p<.88)mochiExpression(this,a,'happy');
  };
  const decorate=(a,i)=>{if(a)gesture(a,NightIntro.motion(f,a.profileId||a.no,i));};
  if(f.kind.endsWith('-pitcher')||f.kind==='detail'){
   const s=f.kind==='away-pitcher'?'away':'home',profile=starter(s);
   const a=place(this.pitcher,s,profile,0,18.4,Math.PI,false,still?0:.68*Math.sin(Math.PI*u));decorate(a,0);
  }else if(f.kind==='batter'){
   const profile=roster('away').slice(0,9).reduce((a,b)=>!a||(b.power||0)>(a.power||0)?b:a,null);
   const a=place(this.batter,'away',profile,0,1.6,Math.PI+(f.shot[1]>0?-.42:.42),false,still?0:Math.max(0,Math.sin((u-.22)*Math.PI*2))*.75);decorate(a,0);
  }else if(f.kind==='battery'||f.kind==='playball'){
   const throwCycle=still?0:clamp((u-.13)/.72,0,1),warm=f.kind==='battery',field=f.half==='bottom'?'away':'home',bat=field==='home'?'away':'home',a=place(this.pitcher,field,starter(field),0,18.4,Math.PI,false,warm?.72*Math.sin(Math.PI*throwCycle):0);
   const c=place(this.catcher,field,g.fielder('C',field),0,-1.45,0);if(c){c.body.position.y-=c.isMochi?.10:.20;gesture(c,{id:'mitt',side:-1,phase:0});}
   if(warm&&throwCycle>.46&&throwCycle<.92){const q=(throwCycle-.46)/.46;this.ball.visible=true;this.ball.position.set(.16*(1-q),2.0-.9*q+Math.sin(Math.PI*q)*.26,17.4-18.7*q);this.ballShadow.position.set(this.ball.position.x,.04,this.ball.position.z);this.ballShadow.visible=true;}
   if(!warm){
    // Only after both lineup boards have finished, populate the field for
    // PLAY BALL with the nine defenders and the actual first batter.
    const positions=g.defensiveFieldPositions||NightGame.positions(g.park);
    for(let i=0;i<positions.length;i++){const [pos,x,z]=positions[i];if(pos==='P'||pos==='C')continue;place(this.fielders[i],field,g.fielder(pos,field),x,z,Math.PI);}
    const profile=roster(bat)[(g.battingIndex?.[bat]||0)%9]||roster(bat)[0],left=profile?.hand==='L';
    place(this.batter,bat,profile,left?1.65:-1.65,-.25,left?-.65:.65);decorate(a,0);
   }
  }else if(f.kind==='faceoff'){
   decorate(place(this.pitcher,'home',starter('home'),-2,20,Math.PI-.18),0);
   decorate(place(this.batter,'away',roster('away')[0],2,20,Math.PI+.18),1);
  }else if(f.kind==='lineup'&&globalThis.NightStartingLineup){
   const S=NightStartingLineup,sel=S.selection(f),rows=S.roster(g,sel.side,sel.role);
   if(!sel.style.startsWith('3d-'))return;
   const key=S.presentationKey(f,rows);if(this._lineupFailedKey===key)return;
   try{
    const actors=[...this.fielders.slice(0,9),...this.runners],shown=[];
    const large=rows.some(row=>S.appearance(g,sel.side,row.player).model!=='human');
    for(const item of S.formation(rows,sel,this.camera.aspect<.92,large,!!still,NightGame.positions(g.park),g.park)){
     const {row,i,x,z,run,angle,progress,anchorX,entry}=item;
     const pace=entry?.pace??.78,clockRate=entry?.gait==='walk'?.60:entry?.gait==='dash'?1.18:entry?.gait==='shuffle'?.85:1;
     const actor=place(actors[i],sel.side,row.player,x,z,angle,run,0,pace,clockRate,sel.style==='3d-entrance'?entry:null);
     if(actor){
      actor._lineupIndex=i;actor._lineupAnchorX=anchorX;actor._lineupEntry=entry||null;actor._lineupMotionEnvelope=null;actor._lineupGroundBox=null;
      const sign=i%2?1:-1,w=still?0:Math.sin(Math.PI*progress),wave=still?0:Math.sin(progress*Math.PI*2+i*.5);
      if(sel.style==='3d-entrance'){
       // Measure the rig across the complete shot once, before choosing the
       // camera. Do not reframe each jump, crouch or raised glove.
       const bounds=S.groupBounds(sel,rows)[S.groupFor(sel,rows)],duration=(f.duration||20000)*(bounds[1]-bounds[0]);
       const draw=v=>{
        this.animatePlayer(actor,v.x,v.z,v.angle,v.progress*duration+posePhaseNumber(actor)*13,v.run&&!still,0,v.entry.pace,v.entry);
        arrivalPose(actor,v.entry,v.run,sign,row.player);
        return this.groundLineupActor(actor,g.park);
       };
       const cache=this._lineupArrivalBounds;
       if(cache?.game!==g||cache.key!==key||cache.still!==!!still||cache.style!==actor.styleKey){
        const full=new T.Box3();
        const stop=entry.camera.stop,samples=still?[1]:[...new Set([...Array.from({length:17},(_,j)=>j/16),stop,stop+(1-stop)*.5,stop*.84])];
        for(const u of samples){
         const elapsed=bounds[0]+(bounds[1]-bounds[0])*Math.min(u,.999999);
         const v=S.formation(rows,{...sel,elapsed},this.camera.aspect<.92,large,!!still,NightGame.positions(g.park),g.park)[0];
         if(!v||v.i!==i)continue;
         const box=draw(v),base=actor.root.getWorldPosition(new T.Vector3());
         if(box)full.union(box.translate(new T.Vector3(-base.x,0,-base.z)));
        }
        this._lineupArrivalBounds={game:g,key,still:!!still,style:actor.styleKey,box:full.isEmpty()?null:full};
       }
       actor._lineupGroundBox=draw(item);
       const base=actor.root.getWorldPosition(new T.Vector3()),box=this._lineupArrivalBounds.box;
       actor._lineupMotionEnvelope=box?.clone().translate(new T.Vector3(base.x,0,base.z))||null;
      }else if(actor.isMochi){
       // Native chibi rigs: no human shoulder/arm offsets. Keep paws attached.
       if(!still){
        actor.head.rotation.y+=sign*.16*w;
        actor.head.rotation.x+=sel.style==='3d-defense'?.15*w:-.07*w;
        actor.body.rotation.z+=sign*(actor.isMomonga?.055:.08)*w;
        if(sel.style==='3d-hero'){actor.root.position.y+=.12*Math.max(0,wave);actor.head.rotation.y+=sign*.18*w;actor.body.rotation.y+=sign*.13*w;}
        if(sel.style==='3d-defense'){actor.body.rotation.x+=.23*w;actor.body.position.y-=.075*w;actor.head.rotation.x-=.08*w;}
        if(actor.isYosi||actor.isMie||actor.isMomonga||sel.style==='3d-hero')mochiExpression(this,actor,progress>.18&&progress<.84?'happy':'neutral');
       }
      }else{
       const poses=sel.style==='3d-team'?['cap','nod','fold']:sel.style==='3d-hero'?['fist','wave','shoulder']:['glove-set','grounder','warm-throw'];
       if(!run)gesture(actor,{id:poses[i%poses.length],side:sign,phase:i*.13},progress);
      }
      if(sel.style!=='3d-entrance')actor._lineupGroundBox=this.groundLineupActor(actor,g.park);
      shown.push(actor);
     }
    }
    const idx=S.groupFor(sel,rows),boxes=S.entryOverview(sel,rows)?shown.map(a=>this.measureLineupActor(a)):this.packLineupActors(shown,key,sel.style);
    if(shown.length&&boxes?.every(Boolean)&&this.frameLineupActors(g,shown,sel.style,sel.side,idx,boxes,S.groupProgress(sel,rows)))this._lineupReadyCandidate=key;
    else{
     // A failed cut must not alternate between model and portrait.
     if(sel.style==='3d-entrance')this._lineupFailedKey=key;
     for(const a of shown){a.root.visible=a.shadow.visible=false;}
    }
   }catch(error){
    this._lineupFailedKey=key;this._lineupCamera=null;
    for(const a of this.players){a.root.visible=a.shadow.visible=false;}
    console.warn('Lineup model fallback',error);
   }
  }else if(['entrance','huddle','practice'].includes(f.kind)){
   const groupSide=f.kind==='lineup'?'away':'home',list=roster(groupSide).slice(0,6);
   list.forEach((profile,i)=>{
    const angle=i*2*Math.PI/Math.max(1,list.length),circle=f.kind==='huddle',entrance=f.kind==='entrance';
    let x=circle?Math.sin(angle)*3.45:(i%3-1)*3.8,z=circle?24+Math.cos(angle)*3.45:focus[2]+Math.floor(i/3)*3.5-1.5;
    let facing=circle?Math.atan2(-x,24-z):Math.PI;
    if(entrance){const startX=(i%3-1)*2.2-14,startZ=4+Math.floor(i/3)*2.4,k=NightIntro.smooth(clamp((u-i*.035)/.88,0,1)),dx=x-startX,dz=z-startZ;x=startX+dx*k;z=startZ+dz*k;facing=Math.atan2(dx,dz);}
    const a=place(this.fielders[i],groupSide,profile,x,z,facing,entrance&&u<.93);decorate(a,i);
   });
  }else{
   (g.defensiveFieldPositions||NightGame.positions(g.park)).slice(2).forEach(([pos,x,z],i)=>{const a=place(this.fielders[i+2],'home',g.fielder(pos,'home'),x,z,Math.PI);if(f.kind==='field')decorate(a,i);});
  }
 }
 renderHomerCompanions(g,time){
  const f=g.field,r=f.runners.find(r=>r.batter&&!r.out);
  if(!r||motionReduced())return;
  if(RoundTrip.companions(this,g,time,mochiExpression))return;
  const p=V.trotPlan(g,r),bases=g.baseCoords||NightGame.BASES,used=new Set(f.runners.map(r=>r.id));
  const mates=g.lineups[g.side].filter(q=>!used.has(q.id));
  if(!p||!mates.length)return;
  const home=p.home,third=r.progress>2.73&&r.progress<3.24;
  if(!home&&!third)return;if(home&&(f.hrHomeAt==null||g.phaseTime>=f.hrHomeAt+(f.homerCelebration?.director?.holdMs??950)))return;
  const count=home?(f.homerCelebration?.level>=3?4:2):1;
  const base=bases[home?4:3],age=home?Math.max(0,(g.phaseTime-f.hrHomeAt)/1000):Math.max(0,1-Math.abs(r.progress-3)*4);
  for(let j=0;j<Math.min(count,mates.length);j++){
   const actor=this.fielders[8-j],profile=mates[j],sign=j%2?1:-1;
   const x=base.x+sign*(home?2.0+Math.floor(j/2)*2.5:1.55),z=base.y+(home?-2.5:1.0);
   this.styleGamePlayer(actor,g,g.side,profile);actor.motionStyle=NightGame.movementStyle(profile);actor.liveGait=null;
   this.animatePlayer(actor,x,z,Math.atan2(r.x-x,r.y-z),time,false);
   this.posePlayReaction(actor,'hit',age,home?1.5:.9);mochiExpression(this,actor,'happy');
   if(!home&&Math.abs(r.progress-3)<.045&&!actor.isMochi&&!actor.isMomonga&&!actor.isMie&&!actor.isYosi){const runner=this.runners[f.runners.indexOf(r)];if(runner&&!runner.isMochi&&!runner.isMomonga&&!runner.isMie&&!runner.isYosi){const w=1-Math.abs(r.progress-3)/.045,tx=(x+r.x)/2,tz=(z+r.y)/2;this.alignHand(actor,1,tx,1.15,tz,w);this.alignHand(runner,0,tx,1.15,tz,w);}}
  }
 }
 // Presentation-only terrain contact. Use the actual lowest visible mesh
 // after all gestures and rotations, not the human rig's nominal origin.
 // Never lower a jumping player or alter match / base / ball coordinates.
 groundLineupActor(actor,park){
  const S=NightStartingLineup,box=this.measureLineupActor(actor);
  if(!box)return null;
  const samples=[[actor.root.position.x,actor.root.position.z]];
  for(const foot of actor.feet||[]){const p=foot.getWorldPosition(new T.Vector3());samples.push([p.x,-p.z]);}
  const floor=Math.max(...samples.map(([x,z])=>S.arrivalGround(x,z,park))),lift=S.groundCorrection(box.min.y,floor);
  if(lift>0){actor.root.position.y+=lift;actor.root.updateWorldMatrix(true,true);box.translate(new T.Vector3(0,lift,0));}
  actor.shadow.position.y=floor+.016;
  actor._lineupGroundFloor=floor;actor._lineupGroundLift=lift;
  return box;
 }
 // Measure actual visible mesh bounds, including ears, tails, gloves and paws.
 measureLineupActor(actor){
  actor.root.updateWorldMatrix(true,true);const box=new T.Box3(),part=new T.Box3();
  actor.root.traverseVisible(m=>{
   if(!m.isMesh||!m.geometry||m.material?.visible===false||m.material?.opacity===0)return;
   if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
   if(m.geometry.boundingBox)box.union(part.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
  });
  return box.isEmpty()||![...box.min.toArray(),...box.max.toArray()].every(Number.isFinite)?null:box;
 }
 packLineupActors(actors,key,style){
  const boxes=actors.map(a=>a._lineupGroundBox||this.measureLineupActor(a));
  if(!actors.length||boxes.some(b=>!b))return null;
  if(actors.length===1)return boxes;
  const center=actors.reduce((n,a)=>n+a.root.position.x,0)/actors.length;
  // Use the larger horizontal extent, including rotation room. Quantize and
  // only grow within a cut so idle animation cannot make players shuffle.
  const extents=boxes.map((box,i)=>{
   // Bounds are world-space: the stadium scene mirrors Z, so use world-space actor origins too.
   const p=actors[i].root.getWorldPosition(new T.Vector3()),r=Math.max(Math.abs(box.min.x-p.x),Math.abs(box.max.x-p.x),Math.abs(box.min.z-p.z),Math.abs(box.max.z-p.z));
   return Math.ceil((r+.12)*5)/5;
  });
  if(this._lineupPack?.key!==key)this._lineupPack={key,extents};
  else this._lineupPack.extents=extents.map((r,i)=>Math.max(r,this._lineupPack.extents[i]||0));
  const radii=this._lineupPack.extents,worldGap=style==='3d-entrance'?.55:.48;
  const targets=NightStartingLineup.packWidths(radii.map(r=>({left:r,right:r})),worldGap,center);
  for(let i=0;i<actors.length;i++){
   const actor=actors[i],dx=targets[i]-actor.root.position.x;
   actor.root.position.x+=dx;actor.shadow.position.x+=dx;actor.root.updateWorldMatrix(true,true);
   boxes[i].translate(new T.Vector3(dx,0,0));
  }
  return boxes;
 }
 frameLineupActors(g,actors,style,side,index,worldBoxes,progress,retry=false){
  const stage=this.canvas.closest('.game-stage'),slot=stage?.querySelector('.match-intro .nbsl-model-window')?.getBoundingClientRect(),cv=this.canvas.getBoundingClientRect();
  if(!slot||slot.width<60||slot.height<55||!cv.width||!cv.height)return false;
  const w=this.width,h=this.height,pad=6;
  const safe={left:Math.max(pad,slot.left-cv.left+pad),right:Math.min(w-pad,slot.right-cv.left-pad),top:Math.max(pad,slot.top-cv.top+pad),bottom:Math.min(h-pad,slot.bottom-cv.top-pad)};
  if(safe.right-safe.left<48||safe.bottom-safe.top<42)return false;
  const ox=w/2-(safe.left+safe.right)/2,oy=h/2-(safe.top+safe.bottom)/2;
  const entrance=style==='3d-entrance',hero=style==='3d-hero',defense=style==='3d-defense',sign=index%2?1:-1;
  const wide=!!actors[0]._lineupEntry?.overview,tracking=entrance&&!wide;
  const entry=actors[0]._lineupEntry,origin=tracking?actors[0].root.getWorldPosition(new T.Vector3()):null;
  const preferred=tracking?entry.camera:null;
  const gap=wide?1:Math.max(5,Math.min(12,(safe.right-safe.left)*.025));
  const corners=box=>{const out=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])out.push(new T.Vector3(x,y,z));return out;};
  const boxes=worldBoxes.map(corners),subjects=worldBoxes.map((b,i)=>(tracking&&actors[i]._lineupMotionEnvelope||b).getCenter(new T.Vector3()));
  const rect=(points,camera)=>{
   const r={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
   for(const p of points){const q=p.clone().project(camera);if(!Number.isFinite(q.x+q.y+q.z)||q.z<=-1||q.z>=1)return null;
    const x=(q.x*.5+.5)*w,y=(-q.y*.5+.5)*h;r.left=Math.min(r.left,x);r.right=Math.max(r.right,x);r.top=Math.min(r.top,y);r.bottom=Math.max(r.bottom,y);}
   return r;
  };
  const fits=(r,p=0)=>r&&r.left>=safe.left-p&&r.right<=safe.right+p&&r.top>=safe.top-p&&r.bottom<=safe.bottom+p;
  const separated=(rs,min=gap)=>rs.every(Boolean)&&NightStartingLineup.rectGap(rs)>=min;
  const packSig=wide?'wide':actors.length>1?(this._lineupPack?.extents||[]).join(','):'solo';
  const key=[g.conditionSeed,this.parkKey,this.parkSig,style,side,index,tracking?entry.segment+'/'+entry.motion+'/'+actors[0].styleKey+'/'+actors[0]._lineupIndex:'',packSig,w,h,...Object.values(safe).map(v=>Math.round(v))].join('/');
  if(this._lineupCamera?.key!==key){
   const bounds=new T.Box3(),safeBoxes=[],paths=[];
   // Track one runner without zooming out to fit the entire travel path.
   // For establishing shots, reserve the bounds of the players' short movement.
   const trackDeltas=tracking?[0,.25,.5,.75,1].map(u=>new T.Vector3(entry.from[0]+(entry.to[0]-entry.from[0])*u-origin.x,0,-(entry.from[1]+(entry.to[1]-entry.from[1])*u)-origin.z)):[new T.Vector3()];
   for(let i=0;i<worldBoxes.length;i++){
    const box=worldBoxes[i],motionBox=tracking?actors[i]._lineupMotionEnvelope:null;
    const envelope=(motionBox||box).clone().expandByScalar(wide?.25:tracking?.23:.20);
    if(tracking&&!motionBox)envelope.max.y+=.40;
    if(wide){
     const motion=actors[i]._lineupEntry,root=actors[i].root.getWorldPosition(new T.Vector3());
     for(const [x,z] of [motion.from,motion.to])envelope.union(box.clone().translate(new T.Vector3(x-root.x,0,-z-root.z)));
    }
    bounds.union(envelope);safeBoxes.push(corners(envelope));
   }
   paths.push(tracking?safeBoxes:boxes);
   const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
   const scratch=new T.PerspectiveCamera(46,w/h,this.camera.near,this.camera.far),obstacles=prepareFieldCamera(this);
   const fw=(safe.right-safe.left)/w,fh=(safe.bottom-safe.top)/h,candidates=[];
   // Explicit composition differences: paired frontal team photo, close
   // three-quarter hero, lateral arrival, and a higher field-position view.
   const yawList=wide?[0,.36,-.36,.72,-.72]:tracking?[...new Set([sign*(preferred?.yaw??0),-sign*(preferred?.yaw??0),0,.42,-.42,.85,-.85,1.57,-1.57,2.35,-2.35,Math.PI])]:hero?[sign*.40,sign*.23,0]:defense?[sign*.24,0,-sign*.24]:[0,sign*.10,-sign*.10];
   const tiltList=wide?[1.45,.90,2.1,.60]:tracking?[...new Set([preferred?.tilt??.18,.18,.36,.55])]:hero?[.08,.16,.30]:defense?[.58,.40,.26]:[.10,.20,.35];
   for(const fov of (wide?[51,63,72]:tracking?[...new Set([preferred?.fov??45,40,50,60])]:hero?[35,43,54,64]:defense?[44,54,64]:[42,51,62])){
    const tan=Math.tan(fov*Math.PI/360),d=Math.max(1.4,size.x/(2*tan*(w/h)*fw),size.y/(2*tan*fh),size.z*.24);
    for(const tilt of tiltList)for(const yaw of yawList){
     for(const factor of [.46,.58,.70,.83,.97,1.12,1.30,1.52,1.8,2.1]){
      const distance=d*factor;
      const travelRadius=distance+size.z*.5;
      const pos=tracking?new T.Vector3(center.x+(entry.dx*Math.cos(yaw)-entry.dz*Math.sin(yaw))*travelRadius,center.y+distance*tilt,center.z+(-entry.dz*Math.cos(yaw)-entry.dx*Math.sin(yaw))*travelRadius):new T.Vector3(center.x+distance*yaw,center.y+distance*tilt,center.z+size.z*.5+distance);
      const roof=domeCameraLimit(this,pos,NightPlayers.roofSurface(g.park,pos.x,-pos.z)-3.5);
      if(pos.y<.85||(Number.isFinite(roof)&&pos.y>roof))continue;
      scratch.position.copy(pos);scratch.lookAt(center);scratch.fov=fov;scratch.setViewOffset(w,h,ox,oy,w,h);scratch.updateProjectionMatrix();scratch.updateMatrixWorld(true);
      if(!safeBoxes.every(b=>fits(rect(b,scratch))))continue;
      const rs=(tracking?safeBoxes:boxes).map(b=>rect(b,scratch));
      // No overlap is allowed. Checking path endpoints also prevents two
      // large bodies from touching halfway through an entrance pan.
      if(!separated(rs)||!paths.every(group=>separated(group.map(b=>rect(b,scratch)))))continue;
      const heights=rs.map(r=>r.bottom-r.top),minHeight=Math.min(...heights),avg=heights.reduce((a,b)=>a+b,0)/heights.length;
      const depth=Math.max(...safeBoxes.flat().map(p=>-p.clone().applyMatrix4(scratch.matrixWorldInverse).z));
      const composition=preferred?1/(1+2.5*Math.abs(Math.abs(yaw)-preferred.yaw)+1.5*Math.abs(tilt-preferred.tilt)+.016*Math.abs(fov-preferred.fov)):(1-.025*tiltList.indexOf(tilt))*(1-.035*yawList.indexOf(yaw));
      candidates.push({key,pos,target:center.clone(),origin:origin?.clone(),fov,ox,oy,minHeight,depth,yaw,tilt,quality:(minHeight+avg*.10)*composition});
     }
    }
   }
   candidates.sort((a,b)=>b.quality-a.quality);
   let shot=null;
   const minimum=wide?7:Math.max(16,Math.min(64,(safe.bottom-safe.top)*.26,(safe.right-safe.left)*.40/actors.length));
   for(const s of candidates){
    const pos=s.pos;if(s.minHeight<minimum||!obstacles.clearCamera(pos,center)||subjects.some(p=>obstacles.blocked(pos,p)))continue;
    if(tracking&&!trackDeltas.every(delta=>{const cp=pos.clone().add(delta),ct=center.clone().add(delta);return obstacles.clearCamera(cp,ct)&&!obstacles.blocked(cp,subjects[0].clone().add(delta));}))continue;
    shot=s;break;
   }
   if(shot&&!entrance&&!wide){
    const dx=Math.min(hero?.20:.32,shot.pos.distanceTo(center)*.028)*sign;
    const canSweep=[-1,0,1].every(q=>{
     scratch.position.copy(shot.pos);scratch.position.x+=dx*q;scratch.lookAt(shot.target);scratch.fov=shot.fov;scratch.setViewOffset(w,h,ox,oy,w,h);scratch.updateProjectionMatrix();scratch.updateMatrixWorld(true);
     return safeBoxes.every(b=>fits(rect(b,scratch)))&&paths.every(group=>separated(group.map(b=>rect(b,scratch))))&&obstacles.clearCamera(scratch.position,center)&&!subjects.some(p=>obstacles.blocked(scratch.position,p));
    });shot.sweep=canSweep?dx:0;
   }
   this._lineupCamera=shot||{key,rejected:{candidates:candidates.length,minimum,wide}};
  }
  const shot=this._lineupCamera;if(!shot?.pos)return false;
  const still=!!motionReduced(),u=still?.5:progress*progress*(3-2*progress);
  this.camera.position.copy(shot.pos);this.camera.position.x+=(shot.sweep||0)*(u*2-1);
  this.cameraFocus.copy(shot.target);
  if(tracking&&shot.origin){const delta=origin.clone().sub(shot.origin);delta.y=0;this.camera.position.add(delta);this.cameraFocus.add(delta);}
  this.camera.lookAt(this.cameraFocus);this.camera.fov=shot.fov+(still||wide?0:tracking?(preferred?.zoom??0)*(1-u):hero?1.2*(1-u):.5*(1-u));
  this.camera.setViewOffset(w,h,shot.ox,shot.oy,w,h);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
  // Validate the actual frame, not just the cached initial camera shot.
  let rs=boxes.map(b=>rect(b,this.camera));
  if(!rs.every(r=>fits(r,1))||!separated(rs,wide?0:gap-1)){
   if(tracking){
    // Widen only if an exceptional mesh protrudes; never choose a different
    // camera angle or snap back in during the same player introduction.
    const zoom=still?0:(preferred?.zoom??0)*(1-u),base=shot.fov;
    let fit=false;
    for(let extra=2;extra<=12;extra+=2){
     this.camera.fov=base+extra+zoom;this.camera.updateProjectionMatrix();
     rs=boxes.map(b=>rect(b,this.camera));
     if(rs.every(r=>fits(r,1))){shot.fov=base+extra;fit=true;break;}
    }
    if(!fit)return false;
   }else{
    if(retry)return false;
    this._lineupCamera=null;return this.frameLineupActors(g,actors,style,side,index,worldBoxes,progress,true);
   }
  }
  const actualGap=NightStartingLineup.rectGap(rs.filter(Boolean));
  const tags=actors.map((actor,i)=>{const r=rs[i];return {i:actor._lineupIndex,x:((r.left+r.right)/2-(slot.left-cv.left))/slot.width,y:(r.bottom-(slot.top-cv.top))/slot.height};});
  this._lineupFocusDepth=shot.depth+.5;
  this.canvas.dataset.lineupTags=JSON.stringify(tags);
  this.canvas.dataset.lineupModelGap=Number.isFinite(actualGap)?actualGap.toFixed(2):'solo';
  this.canvas.dataset.lineupDirection=NightStartingLineup.shotTypes[style];
  this.canvas.dataset.introShot=style;this.canvas.dataset.lineupModelHeight=String(Math.round(Math.min(...rs.map(r=>r.bottom-r.top))));return true;
 }
 // A separate, reversible lighting treatment for lineup shots only.
 renderLineupPresentation(g){
  let lights=this._lineupLights;
  if(!lights){
   const key=new T.DirectionalLight(0xfff3df,.92),rim=new T.DirectionalLight(0xb4dcff,1.0);
   key.visible=rim.visible=false;this.scene.add(key,key.target,rim,rim.target);lights=this._lineupLights={key,rim};
  }
  const {key,rim}=lights,focus=this.cameraFocus,dir=this.camera.position.clone().sub(focus).normalize();
  const at=(light,x,y,z)=>{light.position.set(x,y,-z);light.target.position.set(focus.x,focus.y,-focus.z);light.target.updateMatrixWorld();};
  at(key,focus.x+dir.x*7-3,focus.y+5,focus.z+dir.z*7);
  at(rim,focus.x-dir.x*5+3,focus.y+4,focus.z-dir.z*5);
  const prior=[this.keyLight.intensity,this.skyLight.intensity,this.rimLight.intensity,this.gl.toneMappingExposure];
  key.visible=rim.visible=true;this.keyLight.intensity*=.78;this.skyLight.intensity*=.94;this.rimLight.intensity*=.82;
  this.gl.toneMappingExposure=prior[3]*1.025;
  try{if(!this.cinematic?.render(g))this.gl.render(this.scene,this.camera);this.canvas.dataset.lineupLighting='portrait';}
  finally{key.visible=rim.visible=false;[this.keyLight.intensity,this.skyLight.intensity,this.rimLight.intensity,this.gl.toneMappingExposure]=prior;}
 }
 overviewCamera(park){
  if(globalThis.NightStadium?.mochi(park)){
   const l=NightStadium.artLayout(park),target=(l.maxZ+l.minZ)/2,aspect=this.camera.aspect;
   this.camera.fov=62;const d=Math.max((l.width+(NightStadium.momonga(park)?100:76))/aspect,l.height+(NightStadium.momonga(park)?100:76))/(2*Math.tan(31*Math.PI/180));
   this.camera.position.set(0,d*.98,-target+d*.20);this.camera.lookAt(0,0,-target);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();return;
  }
  const frame=park.pro?proOverview(park):OVERVIEW_FRAMES[park.id]||DEFAULT_OVERVIEW;
  this.camera.position.set(.1,frame.height,frame.behind);
  this.camera.lookAt(0,1.1,-frame.target);
  const aspect=this.camera.aspect;
  const vertical=aspect<.85?frame.portrait:frame.landscape;
  const fit=frame.minHorizontal?T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(frame.minHorizontal/2))/aspect)):0;
  this.camera.fov=Math.min(115,Math.max(vertical,fit));
  this.camera.updateProjectionMatrix();
  this.camera.updateMatrixWorld();
 }
 resize(){
  const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  const dpr=globalThis.devicePixelRatio||1,changedDpr=this._displayDpr!==dpr,previousDpr=this._displayDpr||dpr;this._displayDpr=dpr;
  if(changedDpr&&this.qualityBudget){
   if(this.qualityState)this.qualityState.ratio*=dpr/previousDpr;
   this.applyQualityBudget(this.qualityBudget,true);
  }
  if(this.width===r.width&&this.height===r.height&&!changedDpr)return;
  if(this.width!==r.width||this.height!==r.height)this.centerPitchPose=null;
  this.width=r.width;this.height=r.height;this.heroRendered=false;this.gl.setSize(r.width,r.height,false);this.camera.aspect=r.width/r.height;this.camera.updateProjectionMatrix();
  if(this.hud){const d=Math.min(dpr,2);this.hud.width=r.width*d;this.hud.height=r.height*d;this.hud.style.width=r.width+'px';this.hud.style.height=r.height+'px';}
 }
 screenToAim(x,y,g){if(this._lossView)return this._lossView.screenToAim(x,y,g);if(g?.phase==='aim'){if(g.centerFieldView)this.centerPitchCamera(g);else if(this.canvas.dataset.cameraView==='center-field'){this.camera.fov=g.park.id==='dome'?54:49;this.camera.updateProjectionMatrix();this.resetCamera();}}this.camera.updateMatrixWorld();this.raycaster.setFromCamera(new T.Vector2(x/this.width*2-1,1-y/this.height*2),this.camera);const point=new T.Vector3();if(!this.raycaster.ray.intersectPlane(this.aimPlane,point))return{x:0,y:0};return{x:point.x/.68,y:(1.25-point.y)/.62};}
 project(x,y,z){const p=new T.Vector3(x,y,-z).project(this.camera);return{x:(p.x*.5+.5)*this.width,y:(-.5*p.y+.5)*this.height};}
 fieldBallRadius(ball,throwing){
  const depth=-(this.ballDepthScratch??=new T.Vector3()).set(ball.x,ball.z+.08,-ball.y).applyMatrix4(this.camera.matrixWorldInverse).z;
  return NightFieldVisuals.projectedBallRadius(BALL_RADIUS*NightFieldVisuals.BALL_MESH_SCALE,depth,this.height*this.camera.projectionMatrix.elements[5]/2,this.camera.near);
 }
 aimPoint(x,y){return this.project(x*.68,1.25-y*.62,.6);}
 drawPitchGuide(g){
  const guide=g.pitchGuidePoint();
  const point=this.aimPoint(guide.x,guide.y);
  const edge=this.aimPoint(guide.x+BALL_RADIUS*1.25/.68,guide.y);
  const radius=clamp(Math.abs(edge.x-point.x),4.5,9);
  if(this.ball.visible){const bp=this.ball.position,actual=this.project(bp.x,bp.y,bp.z);if(Math.hypot(actual.x-point.x,actual.y-point.y)<radius+9)return;}
  const c=this.ctx;
  c.save();
  c.translate(point.x,point.y);
  const u=g.pitch.progress;
  c.globalAlpha=.40*Math.max(0,Math.min(1,u/.075,(1-u)/.08));
  c.beginPath();c.arc(0,0,radius,0,Math.PI*2);
  c.fillStyle='#fff6ea';c.fill();
  c.lineWidth=1;c.strokeStyle='#563737';c.stroke();
  c.rotate(-.38);
  c.beginPath();
  for(const side of [-1,1]){
   c.moveTo(side*radius*.37,-radius*.82);
   c.quadraticCurveTo(side*radius*.84,0,side*radius*.37,radius*.82);
  }
  c.lineWidth=Math.max(1,radius*.17);c.strokeStyle='#b73e3a';c.stroke();
  c.restore();
 }
 drawHUD(g){
  const c=this.ctx,d=this.hud.width/this.width;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,this.width,this.height);if(!g||this.overviewMode||g.phase==='cinematic')return;if(this.fieldMode){
   const field=g.field,b=field.ball,th=field.throw;
   const visible=(p,padding)=>p.x>=padding&&p.x<=this.width-padding&&p.y>=padding&&p.y<=this.height-padding;
   // Ground markers are part of the depth-tested scene, not the HUD.
   const impact=field.impact,age=impact?field.elapsed-impact.time:1;
   if(impact&&age<.42&&age>=0&&!field.resolved){
    const p=this.project(impact.x,impact.type==='wall'?2:.13,impact.y);
    if(visible(p,2)){
     c.save();c.globalAlpha=(1-age/.42)*.61;c.fillStyle=impact.type==='wall'?'#f6db9f':'#d9a270';
     for(let i=0;i<(impact.type==='wall'?9:7);i++){
      const a=i*2.4,r=5+age*(40+(i%3)*15),size=Math.max(1,3.8-age*5);
      c.beginPath();c.arc(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.54-age*9,size,0,Math.PI*2);c.fill();
     }
     c.restore();
    }
   }
   // A short, localized dust puff at a slide; it follows the base action,
   // not the ball, and uses the same recorded clock in a replay.
   for(const r of field.runners||[]){
    const slideAge=r.slide?field.elapsed-r.slide.time:-1;
    if(slideAge<0||slideAge>.45)continue;
    const p=this.project(r.x,.10,r.y);if(!visible(p,4))continue;
    c.save();c.globalAlpha=.40*(1-slideAge/.45);c.fillStyle='#d6b184';
    for(let i=0;i<5;i++){const a=i*2.4,rad=3+slideAge*22;c.beginPath();c.ellipse(p.x+Math.cos(a)*rad,p.y+Math.sin(a)*rad*.45,2+slideAge*5,1.5+slideAge*3,0,0,Math.PI*2);c.fill();}
    c.restore();
   }
   return;
  }

  // Umpire mode: the strike-zone frame must not give the pitch away, so the
  // whole aiming overlay is suppressed while a pitch is live; the zone is
  // drawn only for the post-call reveal window (umpireCallReveal).
  const umpireReveal=g.umpireMode?g.umpireCallReveal?.():null;
  const aiming=!g.derbyVictory&&!(g.derby?.enhanced&&g.phase==='intro'&&!g.derbyCountdownActive)&&!g.replayView&&((['aim','windup','pitch','miss','intro'].includes(g.phase)&&!g.umpireMode)||!!umpireReveal);if(!aiming)return;
  const centerView=this.canvas.dataset.cameraView==='center-field';
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>this.aimPoint(x,y));
  const left=Math.min(...corners.map(p=>p.x)),right=Math.max(...corners.map(p=>p.x));
  const top=Math.min(...corners.map(p=>p.y)),bottom=Math.max(...corners.map(p=>p.y));
  const zw=right-left,zh=bottom-top;
  c.save();
  c.fillStyle=centerView?'rgba(9,26,40,.12)':'rgba(205, 236, 255, 0.042)';
  c.strokeStyle='rgba(255, 255, 255, 0.36)';c.lineWidth=1.05;
  c.beginPath();
  if(centerView){corners.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();}else if(c.roundRect)c.roundRect(left,top,zw,zh,4);else c.rect(left,top,zw,zh);
  c.fill();c.strokeStyle='rgba(6,18,29,.57)';c.lineWidth=2.6;c.stroke();c.strokeStyle=centerView?'rgba(255,255,255,.94)':'rgba(255,255,255,.58)';c.lineWidth=centerView?1.6:1.05;c.stroke();
  c.strokeStyle='rgba(255, 255, 255, 0.20)';c.lineWidth=.85;c.beginPath();
  for(const f of [1/3,2/3]){
   if(centerView){const a=this.aimPoint(-1+2*f,-1),b=this.aimPoint(-1+2*f,1),d=this.aimPoint(-1,-1+2*f),e=this.aimPoint(1,-1+2*f);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.moveTo(d.x,d.y);c.lineTo(e.x,e.y);}else{c.moveTo(left+zw*f,top+2);c.lineTo(left+zw*f,bottom-2);c.moveTo(left+2,top+zh*f);c.lineTo(right-2,top+zh*f);}
  }
  c.stroke();
  const arm=Math.min(11,zw*.14);
  c.strokeStyle='rgba(255, 255, 255, 0.90)';c.lineWidth=2.2;c.beginPath();
  if(!centerView)for(const [cx,cy,sx,sy] of [[left,top,1,1],[right,top,-1,1],[right,bottom,-1,-1],[left,bottom,1,-1]]){
   c.moveTo(cx+sx*arm,cy);c.lineTo(cx,cy);c.lineTo(cx,cy+sy*arm);
  }
  c.stroke();
  c.restore();
  if(umpireReveal){
   // Answer check: plot the pitch's true crossing point (the reveal's
   // stored target coordinates, unshifted) inside the now-visible zone.
   const p=this.aimPoint(umpireReveal.x,umpireReveal.y),marker=umpireReveal.strike?'#7dff8a':'#ff9a7d';
   c.save();c.beginPath();c.arc(p.x,p.y,9,0,Math.PI*2);c.strokeStyle='#14252d';c.lineWidth=3;c.stroke();
   c.beginPath();c.arc(p.x,p.y,7,0,Math.PI*2);c.fillStyle=marker;c.fill();
   c.beginPath();c.arc(p.x,p.y,2.2,0,Math.PI*2);c.fillStyle='#14252d';c.fill();c.restore();
   return;
  }

  if(centerView&&g.phase!=='aim')return;
  c.save();
  if(this.ball.visible&&['pitch','miss'].includes(g.phase)){const bp=this.ball.position,q=this.project(bp.x,bp.y,bp.z),r=Math.max(4,this.fieldBallRadius({x:bp.x,y:bp.z,z:bp.y-.08})*this.ball.scale.x/NightFieldVisuals.BALL_MESH_SCALE+2);if(Number.isFinite(q.x+q.y+r)){c.beginPath();c.rect(0,0,this.width,this.height);c.moveTo(q.x+r,q.y);c.arc(q.x,q.y,r,0,Math.PI*2);c.clip('evenodd');}}
  const center=this.aimPoint(g.cursor.x,g.cursor.y),size=g.batSize,px=this.aimPoint(g.cursor.x+size.rx,g.cursor.y),py=this.aimPoint(g.cursor.x,g.cursor.y+size.ry);
  let rx=Math.max(9,Math.abs(px.x-center.x)),ry=Math.max(8,Math.abs(py.y-center.y));
  if(g.defending)rx=ry=centerView?clamp(zw*.13,6,10):11;
  const color=g.defending?'#ffce96':g.power?'#ff9233':'#ffec47';
  c.save();
  c.shadowBlur=centerView?5:3;c.shadowColor='#101a24';c.strokeStyle=color;
  c.fillStyle=g.defending?'#ffce9608':g.power?'#ff92330b':'#ffed4008';c.lineWidth=2;
  c.beginPath();c.ellipse(center.x,center.y,rx,ry,0,0,Math.PI*2);c.fill();c.stroke();
  if(!g.defending){
   c.shadowBlur=0;c.strokeStyle=g.power?'#ffd79cd8':'#fffac2bf';c.lineWidth=1.2;
   c.beginPath();c.ellipse(center.x,center.y,rx*.42,ry*.42,0,0,Math.PI*2);c.stroke();
  }
  c.shadowBlur=3;c.shadowColor='#000';c.lineWidth=1.9;c.strokeStyle='#fff';c.beginPath();
  c.moveTo(center.x-6,center.y);c.lineTo(center.x-2,center.y);
  c.moveTo(center.x+2,center.y);c.lineTo(center.x+6,center.y);
  c.moveTo(center.x,center.y-6);c.lineTo(center.x,center.y-2);
  c.moveTo(center.x,center.y+2);c.lineTo(center.x,center.y+6);
  c.stroke();c.restore();
  if(g.touch){const tx=g.touch.x/480*this.width,ty=g.touch.y/540*this.height;c.strokeStyle='#efffd74d';c.lineWidth=1;c.setLineDash([2,5]);c.beginPath();c.moveTo(tx-3,ty-3);c.lineTo(center.x+5,center.y+5);c.stroke();c.setLineDash([]);c.fillStyle='#efffd72b';c.beginPath();c.arc(tx,ty,12,0,Math.PI*2);c.fill();}
  const preview=g.pitchAimPreview?.();
  if(preview){
   const from=this.aimPoint(preview.start.x,preview.start.y),to=this.aimPoint(preview.end.x,preview.end.y);
   const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
   c.save();c.lineWidth=1.6;c.strokeStyle='#96e9ff';c.fillStyle='#96e9ff';c.shadowColor='#081827';c.shadowBlur=3;
   if(len>5){
    c.setLineDash([4,3]);c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y);c.stroke();c.setLineDash([]);
    c.beginPath();c.arc(from.x,from.y,5,0,Math.PI*2);c.stroke();
    const a=Math.atan2(dy,dx),ex=to.x-Math.cos(a)*13,ey=to.y-Math.sin(a)*13;
    if(len>19){c.beginPath();c.moveTo(ex-6*Math.cos(a-.6),ey-6*Math.sin(a-.6));c.lineTo(ex,ey);c.lineTo(ex-6*Math.cos(a+.6),ey-6*Math.sin(a+.6));c.stroke();}
   }
   if(!centerView){c.setLineDash([2,3]);c.beginPath();c.arc(to.x,to.y,15,0,Math.PI*2);c.stroke();c.setLineDash([]);}
   if(!centerView){c.font='bold 10px sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#071523';const label=window.NightI18n?.text('到達予想')||'到達予想';c.strokeText(label,to.x,to.y+27);c.fillText(label,to.x,to.y+27);}c.restore();
  }
  if(!g.replayView&&g.pitch&&g.phase==='pitch'&&!g.defending&&!g.hardcore&&window.nightSettings?.timingGuide!==false)this.drawPitchGuide(g);
  c.restore();
 }
 render(g,time,fieldBreak=null){
  if(this._lossView){
   this.resize();
   if(this._renderGame?.park!==g?.park&&g?.park)this._lossView.prepareMatch(g);
   this._renderGame=g;this._lossView.render(g,time);
   this.canvas.dataset.cameraView=this.hud.dataset.cameraView||'play';this.renderStats=null;return;
  }
  this._heldBallActor=null;this._heldBallHand=0;this._closeBall=null;
  this.foleyContacts=[];this._renderGame=g;this._presentationPaused=!!g?.paused||!!g?.replayView||!!g?.fastForward;this.setGraphicsQuality(globalThis.nightSettings?.graphicsQuality??this.graphicsQuality);
  // Reduce background work before compromising ball or input timing.
  const critical=['windup','pitch','field'].includes(g?.phase)&&!g?.field?.homerCelebration;
  const targetHz=this.qualityBudget?.shadowHz||30;
  const shadowHz=critical?Math.min(targetHz,this.frameAvg>22?12:20):targetHz;
  const shadowTime=Number.isFinite(time)?time:0;if(this.gl.shadowMap&&!this._presentationPaused&&(shadowTime<this._shadowLast||shadowTime>=(this._shadowNext||0))){this.gl.shadowMap.needsUpdate=true;this._shadowNext=shadowTime+1000/shadowHz;}this._shadowLast=shadowTime;
  this.resize();if(g?.phase!=='board-extension')delete this.canvas.dataset.finalShot;delete this.canvas.dataset.lineupReadyKey;delete this.canvas.dataset.lineupModelHeight;delete this.canvas.dataset.lineupTags;delete this.canvas.dataset.lineupLighting;delete this.canvas.dataset.lineupModelGap;delete this.canvas.dataset.lineupDirection;this._lineupReadyCandidate=null;this._lineupFocusDepth=null;if(!this.width||this.hero&&this.heroRendered)return;const introFrame=globalThis.NightIntro?.enabled(g)?NightIntro.frame(g):null,lineupFrame=introFrame?.kind==='lineup';if(this.batFragment)this.batFragment.visible=false;if(this.rosinBag)this.rosinBag.visible=!!g?.inMatch&&!g.realBoard&&!g.derby&&!g.variety;const field=!!g?.field&&['field','result','play-call','play-review'].includes(g.phase);if(g){this.derbyCrowdWanted=!!g.derby||!!g.realBoard;this.setPark(g.park,g.replayView&&g.replayLighting?gameLightingMode(g.replayLighting.mode):window.nightSettings?.gameLighting);applyMatchWeather(this,g.park,g.weather);if(this.parkDecor.visible){if(this.supporterDerby!==this.derbyCrowdWanted)this.prepareSupporters(this.derbyCrowdWanted);this.updateSupporters(g);}if(!lineupFrame){const atk=g.side,def=atk==='home'?'away':'home';this.styleGamePlayer(this.batter,g,atk,g.batter);const introSide=g.broadcastIntro&&!globalThis.NightIntro?.enabled(g)&&g.phaseTime>=4000&&g.phaseTime<7000?(g.phaseTime<5500?'away':'home'):null;const shownSide=introSide||def,shownPitcher=introSide?g.introStarter(introSide)||g.pitcher:g.pitcher;this.styleGamePlayer(this.pitcher,g,shownSide,shownPitcher);this.styleGamePlayer(this.catcher,g,def,g.fielder('C',def));const far=!!g.variety?.effects.far;for(const pad of this.basePads?.[0]||[]){pad.position.x=far?38.8:19.4;pad.position.z=far?38.8:19.4;}if(this.varietyDirt)this.varietyDirt.visible=far;if(this.varietyPath)this.varietyPath.visible=far;
   const positions=field?g.field.fielders.map(p=>[p.name]):g.defensiveFieldPositions||g.varietyFieldPositions||NightGame.positions(g.park);
   while(this.fielders.length<positions.length){const actor=this.makeVarietyFielder(this.fielders.length+1);this.fielders.push(actor);this.players.push(actor);}
   const party=field&&!motionReduced()&&RoundTrip.confirmed(g);
   for(let i=0;i<positions.length;i++){if(party&&(i===1||i>=4))continue;const profile=g.fielder(positions[i][0],def);this.styleGamePlayer(this.fielders[i],g,def,profile);if(!this.fielders[i].motionStyle)this.fielders[i].motionStyle=window.NightGame.movementStyle(profile);}}}
  updateTokyoDerbyCrowd(this,g);
  const score=g?.displayScore?.();
  this.liveFeed=stadiumFeed(this,g,motionReduced());
  this._boardTick=!this.realBoards&&g?.regularPlay&&!motionReduced()&&!this.gl.isSoftwareRenderer&&
    ['result','cinematic','change'].includes(g.phase)?Math.min(30,Math.floor((g.phaseTime||0)*.012)):0;
  const boardKey=g?[this.liveFeed?.key,this._boardTick,!this.realBoards&&g.regularPlay?sceneFor(g):'',g.teams.home.name,g.teams.away.name,g.inning,g.half,score?.home,score?.away,
   g.homeHits,g.awayHits,g.homeErrors,g.awayErrors,g.home?.join(','),g.away?.join(','),g.park.id,g.derby?.turnHR,g.derby?.streak,g.derby?.enhanced&&g.phase==='result'&&g.hit?.kind==='hr'?Math.floor(g.phaseTime/200):0,
   ...((g.park.pro||VENUE_VISION_PARKS.has(g.park.id))?[g.balls,g.strikes,g.outs,g.batter.id,g.pitcher.id,g.batter.no,g.pitcher.no,g.teams.home.customModel,g.teams.away.customModel,globalThis.NightUniforms?.revision(),
    g.pitchingStats?.[g.pitcher.id]?.pitches,g.lineups.away.map(p=>p.id).join(','),g.lineups.home.map(p=>p.id).join(',')]:[])].join('/'):'hero';
  const boardCall=varietyVisionCard(g)?'variety/'+g.variety.last.serial:g?.phase==='cinematic'?g.broadcastCut?.kind:g?.phase==='result'?(g.pitch?.strikeCelebration?'strikeout':g?.hit?.kind):g?.pitch?.speed?Math.round(g.pitch.speed):null;
  const language=globalThis.NightI18n?.language;
  if(this.boardKey!==boardKey||this.boardCall!==boardCall||this.boardLanguage!==language){
   this.drawBoard(g);this.boardKey=boardKey;this.boardCall=boardCall;this.boardLanguage=language;
  }
  this.parkDecor.userData.parkDisplay?.update?.(g,time);
  this.overviewMode=g?.phase==='intro'&&(g.derby?.enhanced?g.phaseTime<1000:g.realBoard||g.broadcastIntro||g.park.pro||VENUE_VISION_PARKS.has(g.park.id));
   const victory=g?.derbyVictory,derbyHR=g?.derby?.enhanced&&g.phase==='result'&&g.field?.outcome==='hr',celebration=g?.field?.homerCelebration;
   const derbyPlan=derbyHR?NightGame.derbyShowPlan(g):null;
   const derbyCutAt=derbyHR&&celebration?.walkoff&&(g.derby.round===2||g.derby.mode==='online')?2450:Infinity;
   const derbyCut=derbyHR&&g.phaseTime>=derbyCutAt;
   const centerPitch=!!g?.centerFieldView&&!field&&!this.overviewMode&&['aim','windup','pitch','miss','result','abs-call'].includes(g.phase)&&!(g.phase==='result'&&g.pitch?.strikeCelebration)&&!g.absCalledStrikeout;
   const activeCard=varietyVisionCard(g),cameraView=activeCard?'variety-'+activeCard.id:victory?'derby-victory':derbyHR?(derbyCut?'derby-batter-celebration':'derby-'+derbyPlan.kind):g?.derby?.enhanced&&g.phase==='intro'&&!this.overviewMode?(g.phaseTime<2000?'derby-batter-intro':'derby-ready'):g?.absCalledStrikeout||g?.phase==='result'&&g.pitch?.strikeCelebration||g?.phase==='cinematic'&&['strikeout','momonga-conceded'].includes(g.broadcastCut?.kind)?'pitcher-closeup':this.overviewMode?'overview':centerPitch?'center-field':'play';
  if(this.canvas.dataset.cameraView!==cameraView)this.canvas.dataset.cameraView=cameraView;
  if(!g?.field||g.field.outcome!=='hr'){delete this.canvas.dataset.homerCamera;this._hrShot=null;}
  if(!g?.broadcastIntro){delete this.canvas.dataset.introProgram;delete this.canvas.dataset.introShot;delete this.canvas.dataset.introVariant;this.introRoute=null;this._lineupCamera=null;this._lineupFailedKey=null;this._lineupPack=null;this._lineupArrivalBounds=null;}
  if(!centerPitch&&this.camera.view?.enabled)this.camera.clearViewOffset();
  const batting=cameraView==='play'&&!field&&!this.overviewMode&&!g?.broadcastIntro&&!g?.replayView&&!this.hero&&['aim','windup','pitch','miss','result','abs-call'].includes(g?.phase);
  const clip=batting?plateClip(g?.park):.8;
  if(this.camera.near!==clip){this.camera.near=clip;this.camera.updateProjectionMatrix();}
  if(victory)this.derbyCamera(g);
  else if(activeCard){this.overviewCamera(g.park);if(!motionReduced()){const age=Math.max(0,g.phaseTime-(g.variety.window.revealUntil-g.variety.window.revealDuration)),p=Math.min(1,age/1600),a=(activeCard.serial%2?1:-1)*Math.sin(p*Math.PI)*5.5;this.camera.position.x+=a;this.camera.updateMatrixWorld(true);}}
  else if(field){
   const stable=this.cameraPlay===g.field&&this.fieldMode&&!this.closeReplay;
   const previous=stable?{p:this.camera.position.clone(),t:this.cameraFocus.clone(),fov:this.camera.fov}:null;
   const roof=p=>domeCameraLimit(this,p,NightPlayers.roofSurface(g.park,p.x,-p.z)-3.5);
   if(!applyReplayCamera(this,g,roof)){
    this.followPlay(g,time);guardFieldCamera(this,g,roof);
    stabilizeFieldCamera(this,g,previous,clamp((time-this.lastTime)/1000,0,.07),roof);
   }
  }
  else if(g?.replayView&&applyReplayCamera(this,g,p=>domeCameraLimit(this,p,NightPlayers.roofSurface(g.park,p.x,-p.z)-3.5))){}
  else if(g?.broadcastIntro)this.broadcastCamera(g);
  else if(this.overviewMode||g?.phase==='variety-window'&&(g.variety?.window?.kind==='half'||['four','repeat','rewind'].includes(g.variety?.last?.id)&&g.variety?.last?.window===g.variety?.window?.id))this.overviewCamera(g.park);
  else if(centerPitch)this.centerPitchCamera(g);
  else if(g?.derby?.enhanced&&g.phase==='intro'){
   if(g.phaseTime<2000){const x=g.batter.hand==='L'?1.65:-1.65;this.camera.position.set(x+3.0,2.3,4.6);this.camera.lookAt(x,1.2,.25);this.camera.fov=44;this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);}
   else{this.camera.fov=g.park.id==='dome'?54:49;this.camera.updateProjectionMatrix();this.resetCamera();}
  }
  else if(this.fieldMode||!this.hero){this.camera.fov=g?.park.id==='dome'?54:49;this.camera.updateProjectionMatrix();this.resetCamera();}
  if(!field){this.cameraPlay=null;this.closeReplay=false;this.fieldCameraSafe=null;}
  this.lastTime=time;
  this.fieldMode=field;
  for(const m of this.fieldMarkers)m.visible=false;
  for(const p of this.players){this.resetActorPresentation(p);p.root.visible=false;p.shadow.visible=false;}
  if(fieldBreak){fieldBreak.draw(this,time);return;}
  if(field){
   const f=g.field,closePlay=closePlayEnabled(g);
   const elapsed=closePlay&&Number.isFinite(g.closePlayClock)?g.closePlayClock:f.elapsed+(g.phase==='result'?g.phaseTime/1000:0);
   const poseTime=closePlay&&g.replayView?elapsed*1000:time;
   const contact=(!g.replayView||!!f.contact3D)&&g.phase==='field'&&f.elapsed<.23&&!f.pitchLoose;
   const feel=NightPlayFeel;
   const party=!motionReduced()&&RoundTrip.confirmed(g);
   f.fielders.forEach((p,i)=>{
    if(party&&(i===1||i>=4||Math.hypot(p.x,p.y)<5||Math.hypot(p.x-this.camera.position.x,p.y+this.camera.position.z)<5.2||f.runners.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<4)))return;
    const actor=this.fielders[i],seek=closePlay&&g.replayView,dx=seek?p.moveX||0:p.x-actor.lastX,dz=seek?p.moveY||0:p.y-actor.lastZ;
    if(seek)actor.ikState=null;
    const focus=f.throw?.fromIndex===i?f.throw.to:f.ball;
    const angle=p.running&&Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):
     Math.hypot(focus.x-p.x,focus.y-p.y)>.05?Math.atan2(focus.x-p.x,focus.y-p.y):seek?Math.PI:actor.root.rotation.y;
    const turning=seek?0:Math.atan2(Math.sin(angle-actor.root.rotation.y),Math.cos(angle-actor.root.rotation.y));
    const motion=feel.movePose(p.moveSpeed??p.speed,p.running,turning);
    const gait=clamp(motion.pace||.55,.35,1.27);actor.liveGait=!g.replayView&&!g.realBoard&&!g.variety?f:null;this.animatePlayer(actor,p.x,p.y,angle,poseTime,p.running,0,gait);actor.liveGait=null;
    if(!actor.simpleVariety&&p.running){actor.body.rotation.x+=motion.lean*.42;actor.body.rotation.z+=motion.bank;}
    if(!actor.simpleVariety&&!f.resolved&&!f.manual?.secured&&!f.throw){
     const ballFacing=Math.atan2(f.ball.x-p.x,f.ball.y-p.y)-angle;
     actor.head.rotation.y=clamp(Math.atan2(Math.sin(ballFacing),Math.cos(ballFacing)),-.95,.95);
     actor.head.rotation.x=-clamp(Math.atan2(f.ball.z-1.2,Math.max(1,Math.hypot(f.ball.x-p.x,f.ball.y-p.y))),-.18,.72);
    }
    this.poseFielder(actor,i,f,elapsed);
    if(f.noDoubt&&!g.replayView&&i===0&&f.elapsed<.8){actor.head.rotation.x=-.36;actor.head.rotation.y=clamp(Math.atan2(f.noDoubt.x,f.noDoubt.y)-angle,-.8,.8);actor.body.rotation.x=.08;}
    if(g.isFixture&&!g.realBoard&&!g.variety&&!actor.isMochi&&!actor.simpleVariety){
     const th=f.throw,a=p.action,age=a?elapsed-a.time:Infinity;
     if(th?.fromIndex===i&&Math.abs(th.t-(th.release||0))<.10){const w=1-NightMatchQuality.ease(Math.abs(th.t-(th.release||0))/.10);this.alignHand(actor,1,th.from.x,1.65,th.from.y,w);}
     else if(!th&&['catch','pickup','jump','dive','wall','robbery','stop'].includes(a?.type)&&a.success!==false&&age>=0&&age<.16&&Math.hypot(f.ball.x-p.x,f.ball.y-p.y)<1.55&&!f.manual?.secured){const w=1-NightMatchQuality.ease(age/.16);this.alignHand(actor,0,f.ball.x,Math.max(.12,f.ball.z),f.ball.y,w,.48);}
    }
    if(!g.replayView&&!g.derby&&!g.realBoard&&g.phase==='result'&&f.resolved){
     const age=g.phaseTime/1000,defOut=['groundout','flyout','forceout','doubleplay'].includes(f.outcome);
     if(f.greatPlay?.confirmed&&f.greatPlay.fielder===i)this.posePlayReaction(actor,'great',age,.72);
     else if(f.outcome==='hr'&&i===0)this.posePlayReaction(actor,'conceded',age,1.1);
     else if(f.misplay&&p.action?.type==='bobble')this.posePlayReaction(actor,'error',age,.70);
     else if(defOut&&i===f.chaser)this.posePlayReaction(actor,'out',age,.55);
    }
    actor.lastX=p.x;actor.lastZ=p.y;
   });
   if(contact||f.pitchLoose||!g.regularPlay&&f.noDoubt&&f.elapsed<.8&&!g.replayView&&!f.resolved){
    const left=g.battingHand==='L';this.batter.batHand=g.battingHand;this.batter.pitchProgress=0;this.batter.batForm=window.NightGame.battingForm(g.batter);this.batter.swingActive=!f.pitchLoose;this.batter.bunting=!f.pitchLoose&&(!!g.hit?.buntContact||!!g.bunt);this.batter.powerSwing=!!g.hit?.powerContact;this.batter.contactVisual=feel.swingVisual(g.hit,f.elapsed);
    if(g.hit?.swingStyle&&!motionReduced()){
     const pose=this.batter.contactVisual,beat=Math.sin(Math.PI*clamp(f.elapsed/.32,0,1));
     switch(g.hit.swingStyle){
      case 'jam': pose.turn=.46;pose.brace=.31*beat;pose.bend=.4*beat;break;
      case 'reach': pose.turn=1.15;pose.brace=.35*beat;pose.reach=.42*beat;break;
      case 'late': pose.turn=.69;pose.slice=-.44*beat;pose.bend=-.48*beat;break;
      case 'tip': pose.reach=.38*beat;pose.turn=.84;break;
      case 'cut': pose.turn=.52;pose.slice=.54*beat;break;
     }
    }
    this.batter.missedSwing=false;this.batter.swingTiming=0;
    this.animatePlayer(this.batter,left?1.65:-1.65,f.pitchLoose?1.2:-.25,left?-.65:.65,time,false,f.pitchLoose?0:.13+f.elapsed*1.5);
    if(f.brokenBat&&f.elapsed<.23){const a=this.batter;a._batPresentation=brokenGear(a);for(const m of a._batPresentation)m.visible=false;}
    if(!g.regularPlay&&f.noDoubt&&f.elapsed>.20&&!g.replayView){const a=this.batter,v=f.noDoubt.variant,style=f.noDoubt.style||'watch',p=clamp((f.elapsed-.20)/.60,0,1);a.swingActive=false;a.head.rotation.y=(left?-1:1)*.45*p;a.body.rotation.x=-.06*p;if(!a.simpleVariety){const i=left?0:1,sign=i?1:-1,hand=[sign*(.34+.10*p),.82+(v===1?.38:.12)*Math.sin(p*Math.PI),.20];if(style==='fist'){a.hands[i].position.set(...hand);this.poseArm(a,i,[sign*.245,.94,0],hand);}else if(a.bat&&style==='flip'&&!a.isMochi){a.bat.position.x+=(left?-1:1)*p*.40;a.bat.position.y+=Math.sin(p*Math.PI)*.30;a.bat.rotation.z+=(left?-1:1)*p*Math.PI*.70;}else if(a.bat){const grip=new T.Vector3(0,1,0).applyEuler(a.bat.rotation),front=left?1:0;for(let j=0;j<2;j++){a.hands[j].position.copy(a.bat.position).addScaledVector(grip,j===front?.015:a.isMomonga?-.095:-.135);this.poseArm(a,j,[j?.245:-.245,.94,0],a.hands[j].position.toArray());}}}}
   }
   if(f.brokenBat&&f.elapsed<1.05){if(!this.batFragment){this.batFragment=this.mesh(new T.CylinderGeometry(.12,.065,1.0,10),this.mat('broken-maple',0xe7c694,.60));this.batFragment.name='broken-bat-fragment';this.batFragment.castShadow=false;this.batFragment.userData.dynamic=true;}const t=f.elapsed,s=f.batFragmentSide||1;this.batFragment.visible=true;this.batFragment.position.set(s*(.35+t*3.4),Math.max(.11,1.4+2*t-5.1*t*t),.65+t*5.8);this.batFragment.rotation.set(t*12,0,s*t*9);}
   if(!f.foul)f.runners.forEach((r,i)=>{
    const actor=this.runners[i],profile=g.lineups[g.side].find(b=>b.id===(r.id||(r.batter?g.batter.id:g.baseIds[r.start-1])));
    this.styleGamePlayer(actor,g,g.side,profile||g.batter);if(!actor.motionStyle)actor.motionStyle=window.NightGame.movementStyle(profile||{id:r.id,no:actor.no});
    if((contact||!g.regularPlay&&f.noDoubt&&f.elapsed<.8&&!g.replayView&&!f.resolved)&&r.batter)return;
    const drawn=runnerRenderPose(r,g.baseCoords||NightGame.BASES,elapsed);
    const leg=g.baseCoords||NightGame.BASES,seek=closePlay&&g.replayView&&Number.isFinite(r.progress);
    const prevTouch=seek&&r.touchedAt?.[Math.round(r.progress)],recentTouch=Number.isFinite(prevTouch)&&elapsed-prevTouch<.84&&Math.abs(r.progress-Math.round(r.progress))<1e-5;
    const seg=seek?Math.max(0,Math.min(3,Math.floor(r.progress-(recentTouch?1e-5:0)))):0;
    if(seek)actor.ikState=null;
    const backward=r.lastRunDirection<0||(r.command??r.target??r.progress)<r.progress,directionSign=backward?-1:1;
    const dx=seek?(leg[seg+1].x-leg[seg].x)*directionSign:drawn.x-actor.lastX;
    const dz=seek?(leg[seg+1].y-leg[seg].y)*directionSign:drawn.y-actor.lastZ;
    const facing=Math.hypot(dx,dz)>.002?Math.atan2(dx,dz):actor.root.rotation.y;
    const target=r.target??r.progress,distance=Math.abs(target-r.progress)*27.44;
    const brake=target===1&&r.batter?1:clamp(.42+distance/4, .42,1);
    const turnAge=elapsed-(r.runTurn?.time??-10),turn=turnAge>=0&&turnAge<.24?1-.35*Math.sin(Math.PI*turnAge/.24):1;
    const pace=brake*clamp(r.speed/7.45,.62,1.18)*turn*(1+(r.runBoost||0)*1.6);
    actor.liveGait=!g.replayView&&!g.realBoard&&!g.variety?f:null;this.animatePlayer(actor,drawn.x,drawn.y,facing,poseTime,drawn.running,0,pace);actor.liveGait=null;
    const hr=g.phase==='result'&&f.outcome==='hr'&&!g.derby;const direction=hr&&g.regularPlay?V.trotPlan(g,r):null;
    this.poseRunner(actor,r,elapsed,f.ball,hr,direction);
    if(!actor.isMochi&&!actor.simpleVariety&&!r.slide){const base=Math.round(r.progress),age=elapsed-(r.touchedAt?.[base]??-10);if(base>=1&&base<=3&&age>=0&&age<.18&&Math.abs(r.progress-base)<.05){const w=1-NightMatchQuality.ease(age/.18);actor.feet[0].position.y*=1-w*.5;this.poseLeg(actor,0,[-.15,.46,0],actor.feet[0].position.toArray());}}
    if(!g.replayView&&g.phase==='result'&&f.resolved&&r.batter&&!r.out&&!r.scored&&!drawn.running&&['single','double','triple','buntsingle'].includes(f.outcome))this.posePlayReaction(actor,'hit',g.phaseTime/1000,.65);
    const sliding=r.slide&&elapsed-r.slide.time>=0&&elapsed-r.slide.time<.48;
    const tagged=r.taggedAt!=null&&elapsed-r.taggedAt>=0&&elapsed-r.taggedAt<.32;
    const homeParty=hr&&g.regularPlay&&!f.hrSkipped&&r.batter&&!r.out&&r.progress>=3.999&&(g.homeRunCelebrationPending||g.mirror&&f.hrHomeAt!=null&&g.phaseTime<f.hrHomeAt+(f.homerCelebration?.director?.holdMs??950));
    if(homeParty){const age=Math.max(0,(g.phaseTime-(f.hrHomeAt??g.phaseTime))/1000);this.posePlayReaction(actor,'hit',age,1.3);if(!motionReduced()){const leap=V.beat(age/1.1,.05,.8);actor.root.position.y+=(actor.isMomonga||actor.isMochi?.15:.30)*leap;}}
    if((r.out||r.progress>=3.999&&!homeParty)&&!sliding&&!tagged){actor.root.visible=false;actor.shadow.visible=false;}
    actor.lastX=drawn.x;actor.lastZ=drawn.y;
   });
   if(g.regularPlay&&g.phase==='result'&&f.outcome==='hr'&&!f.hrSkipped&&g.resultCutsEnabled&&!g.replayView)this.renderHomerCompanions(g,time);
   if(closePlay){
    // Legacy poses continue to target the usual glove during idle animations.
    // Only move the equipment attachment when one of the authored field poses
    // is active; the next reset restores the original legacy pose/parent.
    const th=f.throw,receipt=closeReception(f),pickup=closePickup(f),visualClock=closePresentationClock(g,elapsed);
    const active=[th?.fromIndex,th?.receiver,receipt?.receiver,pickup?.receiver,f.manual?.holder,...(th||f.manual?.secured?[]:[f.chaser])];
    for(let i=0;i<active.length;i++){
     const a=this.fielders[active[i]];if(!a?.glove||a._closeThrowHand!=='L')continue;
     if(a.glove.parent!==a.hands[1]){a.hands[1].add(a.glove);a._closeGloveMoved=true;}
    }
    const home=poseHome(this,g,visualClock),infield=poseInfield(this,g,f,visualClock);
    for(const a of this.fielders)a._closeHandPose=true;for(const a of this.runners)a._closeHandPose=true;
    this._closeBall=closeBallPlan(f,visualClock,this.fielders,infield||home);
   }
   const held=f.manual?.secured&&!f.throw?f.manual.holder:f.throw&&f.throw.t<(f.throw.release||0)?f.throw.fromIndex:null;
   const holder=held==null?null:this.fielders[held],showBall=!(g.phase==='result'&&f.outcome==='hr'&&!g.derby)&&(!f.resolved||!!holder||!!this._closeBall);
   const ballSize=NightFieldVisuals.BALL_MESH_SCALE;
   this.ball.position.set(f.ball.x,f.ball.z+.08,f.ball.y);
   const contactPoint=f.contact3D?.point;if(contactPoint&&f.elapsed>=0&&f.elapsed<.07){const p=contactHandoff(this.ball.position,contactPoint,f.elapsed,{x:f.ball.vx,y:f.ball.vz,z:f.ball.vy});this.ball.position.set(p.x,p.y,p.z);}
   this.ball.scale.setScalar(ballSize);
   if(!closePlay&&holder&&!holder.isMochi&&!holder.simpleVariety){this._heldBallActor=holder;this._heldBallHand=f.throw?1:0;const hand=holder.hands[this._heldBallHand],position=hand.getWorldPosition(this.heldBallScratch??=new T.Vector3());this.ball.position.copy(this.scene.worldToLocal(position));}
   // Use elapsed flight time so pausing, replaying and seeking preserve seam phase.
   const rotation=f.elapsed*Math.PI*2/60;this.ball.rotation.set(rotation*(f.ball.spinSide||0),0,rotation*(f.ball.spinBack||600));
   this.ball.visible=showBall;this.ballHalo.visible=false;
   const shadowStyle=NightFieldVisuals.shadowStyle(f.ball.z);
   this.ballShadow.position.set(f.ball.x,.06,f.ball.y);this.ballShadow.visible=showBall&&!holder&&!this._closeBall;this.ballShadow.scale.setScalar(shadowStyle.scale);this.ballShadow.material.opacity=shadowStyle.worldAlpha;
   this.trail.visible=false; // no flight path overlay in the live camera or replay
   const indicator=g.replayView||g.realBoard?null:g.landingIndicator(),marker=NightFieldVisuals.landingStyle(indicator);
   this.landing.visible=!!marker;this.landingInner.visible=this.landing.visible;
   if(marker){
    this.landing.position.set(indicator.x,.09,indicator.y);
    this.landing.scale.setScalar(4.0);
    this.landing.material.color.setHex(marker.imminent?0xfff5b3:0xffdc69);
    this.landingInner.position.copy(this.landing.position);
    this.landingInner.scale.setScalar(4*.71*marker.inner/.47);
   }
   if(!g.replayView&&!g.derby&&!g.realBoard&&!f.resolved){
    let i=0;
    const ring=(x,y,color,radius=1.2)=>{const m=this.fieldMarkers[i++];if(!m)return;m.position.set(x,.095,y);m.scale.setScalar(radius);m.material.color.setHex(color);m.visible=true;};
    if(!f.manual?.secured&&!f.throw){const chaser=f.fielders?.[f.chaser];if(chaser)ring(chaser.x,chaser.y,0xb4f4ff);}
    if(!f.foul)for(const r of f.runners||[]){const selected=(Array.isArray(f.manual?.selection)?f.manual.selection:[f.manual?.selection]).includes(r.id);if(!r.out&&!r.scored&&r.progress<3.999&&(r.needsTag||selected||r.readingFly&&r.running))ring(r.x,r.y,r.needsTag?0xff7777:r.readingFly?0xb4f4ff:0xffc676,selected?1.05:.8);}
    if(f.throw?.receiver!=null)ring(f.throw.to.x,f.throw.to.y,0x9ae9ee,1.15);
   }
  }else if(!introFrame){
   const left=(g?.battingHand||g?.batter.hand)==='L',swing=g&&g.swingAge<380?g.swingAge/760:0;
   this.pitcher.fatigueVisual=g?.regularPlay?g.pitchFatigue():0;
   this.pitcher.throwHand=g?.pitch?.throwHand||g?.pitcher.hand||'R';this.pitcher.releaseProgress=g&&['pitch','miss'].includes(g.phase)?g.pitch?.progress??0:null;
   this.pitcher.pitchForm=g?.pitch?.form||(g?.pitch?'overhand':g?.derby?'overhand':window.NightGame?.pitchingForm(g?.pitcher))||'overhand';
   this.pitcher.fromSet=g?.pitch?.fromSet??!!(g?.inMatch&&g?.bases?.some(Boolean));this.pitcher.deliveryRhythm=g?.pitch?.deliveryRhythm||null;this.pitcher.deliveryLeg=g?.pitch?.deliveryLeg;
   const introWarm=g?.broadcastIntro&&!globalThis.NightIntro?.enabled(g)&&g.phaseTime>=4000&&g.phaseTime<7000&&Number(this.canvas.dataset.introVariant)%3===1;
   this.animatePlayer(this.pitcher,0,18.4,Math.PI,time,false,introWarm?.70*Math.sin(Math.PI*clamp((g.phaseTime-4000)%1500/1500,0,1)):g?.phase==='windup'?Math.min(1,g.phaseTime/(g.pitch?.windupMs??(g.derby?380:700))):0);
   this.batter.batHand=left?'L':'R';this.batter.pitchProgress=g&&['pitch','miss'].includes(g.phase)?g.pitch?.progress??0:0;this.batter.batForm=window.NightGame.battingForm(g?.batter);this.batter.swingActive=!!g&&g.swingAge<380;this.batter.contactVisual=null;this.batter.missedSwing=g?.phase==='miss';this.batter.swingTiming=g?.pitch?.swingTiming||0;this.batter.powerSwing=!!(g?.pitch?.swingPower??g?.power);this.batter.bunting=!!g?.bunt;this.animatePlayer(this.batter,(left?1:-1)*(1.65+(centerPitch&&this.batter.isMomonga?.24:0)),-.25,left?-.65:.65,time,false,swing);
   if(g&&!g.derby&&!g.realBoard&&!g.replayView)this.posePitchReaction(g);
   this.animatePlayer(this.catcher,0,-1.45,0,time,false);this.catcher.body.scale.y=.83;
   if(g?.inMatch&&!g.replayView&&!g.derby&&!g.realBoard&&!g.variety&&g.phase==='aim')this.poseIdleMatch(g,time);if(centerPitch||g?.replayView&&['pitcher','batter','contact'].includes(g.replayView))this.poseCenterCatcher(g);else if(!this.hero&&!(activeCard&&g.variety?.effects.all)){this.catcher.root.visible=false;this.catcher.shadow.visible=false;}const k=g?.phase==='result'&&g.pitch?.strikeCelebration;if(k){const p=clamp(g.phaseTime/800,0,1),beat=Math.sin(Math.PI*p);this.batter.head.rotation.y=(k.swung?-.22:.48)*beat;this.batter.body.rotation.x=(k.swung?.18:.06)*beat;const i=this.pitcher.throwHand==='L'?0:1,sign=i?1:-1,hand=[sign*.30,.86+.26*beat,.18];this.pitcher.hands[i].position.set(...hand);this.poseArm(this.pitcher,i,[sign*.245,.94,0],hand);}
   if(k&&!g.resultCutsEnabled&&!g.replayView&&!motionReduced())Motion391.eventMotion(this,this.batter,'strikeout',g.phaseTime/800);
   if(g?.phase==='miss'&&!g.replayView&&g.swingAge<380&&!this.batter.simpleVariety){const w=V.beat(g.swingAge/380);this.batter.head.rotation.x=.22*w;this.batter.body.rotation.x+=.10*w;}
   const positions=g?.derby||g?.realBoard?[]:(g?.defensiveFieldPositions||g?.varietyFieldPositions||window.NightGame?.positions(g?.park)||[]);positions.forEach(([name,x,z],i)=>{if(i<2)return;const actor=this.fielders[i];this.animatePlayer(actor,x,z,Math.PI,time);if(g?.phase==='aim'&&!g.derby&&!g.realBoard&&!g.variety&&!actor.simpleVariety&&!motionReduced()){const p=NightMatchPolish.idlePose(actor.polishIdentity,'fielder',time,g.phaseTime,0,0);actor.head.rotation.y=p.look;actor.body.rotation.x+=.022*p.breath;}});
   if(g&&g.inMatch)g.bases.forEach((occupied,i)=>{if(!occupied)return;const p=this.runners[i],base=(g.baseCoords||NightGame.BASES)[i+1],profile=g.lineups[g.side].find(b=>b.id===g.baseIds[i]);this.styleGamePlayer(p,g,g.side,profile);if(!p.motionStyle)p.motionStyle=window.NightGame.movementStyle(profile||{no:p.no});const next=(g.baseCoords||NightGame.BASES)[i+2],length=Math.hypot(next.x-base.x,next.y-base.y)||1,lead=['aim','windup','pitch'].includes(g.phase)?Math.min(.15,(g.runnerLeadMeters?.(i+1)||0)/length):0,x=base.x+(next.x-base.x)*lead,y=base.y+(next.y-base.y)*lead;this.animatePlayer(p,x,y,lead>0?Math.atan2(next.x-base.x,next.y-base.y):Math.PI,time,false);
    if(lead>0&&!p.isMochi&&!p.simpleVariety){p.body.position.y-=.065;p.body.rotation.x=.17;p.head.rotation.y=-.38;for(let j=0;j<2;j++){const sign=j?1:-1;p.feet[j].position.x=sign*.24;this.poseLeg(p,j,[sign*.15,.46,0],p.feet[j].position.toArray());}}
    p.lastX=x;p.lastZ=y;});
   if(g?.regularPlay&&g.broadcastIntro&&!globalThis.NightIntro?.enabled(g)&&g.phaseTime>=7000&&g.phaseTime<9000){
    for(const a of this.players)a.root.visible=a.shadow.visible=false;
    const roster=g.lineups[g.userSide].slice(0,6);
    roster.forEach((profile,i)=>{const a=this.fielders[i],angle=i*Math.PI*2/roster.length,x=Math.sin(angle)*3.6,z=25+Math.cos(angle)*3.6;this.styleGamePlayer(a,g,g.userSide,profile);this.animatePlayer(a,x,z,Math.atan2(-x,25-z),time,false);this.posePlayReaction(a,'hit',(g.phaseTime-7000)/1000,1.5);});
   }
   this.ball.visible=false;this.ballHalo.visible=false;this.ballShadow.visible=false;this.trail.visible=false;this.landing.visible=false;this.landingInner.visible=false;
   // Only the center-field view shows the actual catcher and return throw.
   // Never place a second ball over an active pitch, replay, or result cut.
   if(g?.regularPlay&&g.phase==='result'&&g.pitch&&!g.pitch.hitBatter&&!g.pitch.strikeCelebration&&!g.pitch.loosePitch&&!g.replayView&&!g.fastForward&&!g.broadcastCut){
    const p=g.pitch,age=g.phaseTime;
    if(g.batFinished&&p.resultKind==='ball'){
     const a=this.batter,t=clamp(age/650,0,1),s=g.battingHand==='L'?1:-1;
     const start={x:s*(1.65+(centerPitch&&a.isMomonga?.24:0)),y:-.25},base=(g.baseCoords||NightGame.BASES)[1],dx=base.x-start.x,dy=base.y-start.y,len=Math.hypot(dx,dy)||1;
     this.animatePlayer(a,start.x+dx/len*t*2.9,start.y+dy/len*t*2.9,Math.atan2(dx,dy),time,t>.08);
     a.bat.visible=false;a._batPresentation=[];a.shadow.position.set(a.root.position.x,.04,a.root.position.z);
    }else if(centerPitch&&this.catcher.root.visible&&!g.batFinished&&p.catchSound&&age>=180&&age<730&&!p.bounceAt&&!p.foulTip){
     const t=clamp((age-180)/550,0,1),a=this.catcher,h=a.hands[1],w=Math.sin(Math.PI*t);
     h.position.set(.28,.55+.48*w,.12+.36*w);this.poseArm(a,1,[.245,.94,0],h.position.toArray());
     this.ball.visible=true;this.ball.position.set(.36*(1-t),1.10+.40*t+Math.sin(Math.PI*t)*1.7,-.92+19.3*t);
     this.ballShadow.visible=false;
    }
   }
   if(g&&['pitch','miss'].includes(g.phase)&&g.pitch){
    const pitch=g.pitch;
    const u=Math.min(1.24,pitch.progress+(g.phase==='miss'?g.phaseTime/pitch.duration:0)),p=g.pitchAt(u);
    this.ball.position.set(p.x*.68,g.pitchVisualHeight?.(u)??(2.10-.85*u-p.y*.62),(g.realBoard?16.64:17.2)*(1-u)+.6);
    if(pitch.foulTip&&u>=1){const q=clamp((u-1)/.14,0,1);this.ball.position.set(pitch.targetX*.68*(1-q),Math.max(.45,1.25-pitch.targetY*.62+.14*q),.6-1.8*q);}
    if(g.isFixture&&!g.realBoard&&!g.variety&&g.phase==='pitch'&&u<.13){const at=g.pitchAt(0);this.alignHand(this.pitcher,pitch.throwHand==='L'?0:1,at.x*.68,2.10-at.y*.62,17.8,1-NightMatchQuality.ease(u/.13));}
    this.ball.scale.setScalar(NightFieldVisuals.BALL_MESH_SCALE);
    const spin=(pitch.spinRpm??2000)*u*pitch.duration/60000;
    this.pitchSpinAxis.set(1,(pitch.bx||0)*.62,(pitch.throwHand==='L'?-1:1)*(.68+Math.min(.35,Math.abs(pitch.by||0)*.14))).normalize();
    this.ball.quaternion.setFromAxisAngle(this.pitchSpinAxis,spin*Math.PI*2);
    this.ball.visible=true;
    this.ballShadow.position.set(this.ball.position.x,.05,this.ball.position.z);
    this.ballShadow.scale.setScalar(.88);this.ballShadow.material.opacity=this.contactShadowTex?.72:.38;this.ballShadow.visible=true;
   }
  }
   // The confirmed-home-run reaction stays on the batter; the live camera
   // remains owned by followPlay/guardFieldCamera so the ball never vanishes.
   // Dedicated home-run shots still run after the result is decided.
  if(globalThis.NightIntro?.enabled(g))this.renderIntroActors(g,time);
  if(victory){this.ball.visible=this.ballHalo.visible=this.ballShadow.visible=this.trail.visible=this.landing.visible=this.landingInner.visible=false;}
   else if(derbyCut){this.renderLiveCut(g,time,{kind:'homer',side:g.side,playerId:g.batter.id,level:celebration.level,variant:'standard',startAt:derbyCutAt,duration:1150});}
  else if(g?.phase==='cinematic'&&!g.replayView)this.renderLiveCut(g,time);
  else if(g&&!g.replayView&&(g.absCalledStrikeout||g.phase==='result'&&g.pitch?.strikeCelebration)&&!g.fastForward&&!g.spectate&&!g.autoDefense&&!g.autoBatting){const k=g.pitch?.strikeCelebration,side=g.side==='home'?'away':'home';this.renderLiveCut(g,time,{kind:'strikeout',side,playerId:g.pitcher.id,level:k?.level||1,momongaReaction:k?.momongaReaction,duration:1500,preview:g.phase==='abs-call'});}
  if(g)applyBroadcastDusk(this,g);
  const wet=window.NightGame.rainLevel(g)/3;
  if(this.grassUniforms?.uWet)this.grassUniforms.uWet.value=wet;
  if(this.dirtUniforms?.uDirtWet)this.dirtUniforms.uDirtWet.value=wet;
  if(this.dryDirtColor)this.dirt.color.copy(this.dryDirtColor).multiplyScalar(1-wet*.26);
  updateAtmosphere(this,g);
  this.vfx?.update(g,time,field);
  if(this.lightGlows?.length&&this.lightsLit){
   const hrShow=g&&g.phase==='result'&&g.field?.outcome==='hr'&&(g.derby||(g.field.homerCelebration?.level||1)>=3);
   const card=varietyVisionCard(g);const reduced=!!motionReduced();
   const pulse=card?.id? .67+(reduced?0:.20*Math.sin(time*.018)):hrShow&&time>0?.50+(reduced?0:.16*Math.sin(time*.018)):.48;
   for(const lg of this.lightGlows)lg.material.opacity=pulse;
  }
  if(g?.phase==='result'&&g.pitch?.strikeCelebration)mochiExpression(this,this.batter,'sad');
  if(g?.phase==='result'&&(g.field?.outcome==='hr'||g.hit?.kind==='hr')){mochiExpression(this,this.batter,'happy');for(const a of this.runners)if(a.root.visible)mochiExpression(this,a,'happy');}
  if(g?.phase==='result'&&['single','double','triple'].includes(g.hit?.kind)&&(this.batter.isMie||this.batter.isMomonga||this.batter.isYosi))mochiExpression(this,this.batter,'happy');
  if(victory)mochiExpression(this,this.batter,'happy');
  if(g?.phase==='ended'&&!g.derby&&g.homeScore!==g.awayScore)for(const a of this.players)if(a.root.visible&&a.isMochi){const won=a.team===(g.homeScore>g.awayScore?'home':'away');mochiExpression(this,a,won?'happy':'sad');if(won&&!motionReduced())a.root.position.y+=Math.max(0,Math.sin(time*.008+posePhaseNumber(a)))*.14;}
  if(g?.realBoard){this.pitcher.root.visible=this.pitcher.shadow.visible=this.catcher.root.visible=this.catcher.shadow.visible=false;for(const p of this.fielders){p.root.visible=p.shadow.visible=false;}if(g.phase==='result'&&g.field?.boardResult){this.landing.visible=this.landingInner.visible=false;}}renderRealBoard(this,g);if(this.interviewMic)this.interviewMic.visible=false;if(g?.phase==='board-extension')renderBoardCeremony(this,g,mochiExpression);renderFestivalStage(this,g);renderVarietyStage(this,g,time);if(this.ball.visible){const q=this.ball.position,raw=this.fieldBallRadius({x:q.x,y:q.z,z:q.y-.08});this.ball.scale.setScalar(NightFieldVisuals.meshBallScale(raw));}this.ballHalo.visible=false;this.finishPlayerPresentation(g,time);if(this.ball.visible&&this._closeBall)this.applyCloseBall();if(this.ball.visible&&this._heldBallActor){const hand=this._heldBallActor.hands[this._heldBallHand];this.ball.position.copy(this.scene.worldToLocal(hand.getWorldPosition(this.heldBallScratch)));}if(g?.phase==='field'&&g.isFixture&&!g.realBoard&&!g.variety&&!g.field?.pitchLoose&&this.batter.root.visible)this.alignBatContact(this.batter,g.field.elapsed,g.field.contact3D);this.life?.update(g,time);this.updateHomerPath(g?.replayView&&g.field?g.homerPath:null);this.reactToStandBall(g);syncPlateUmpire(this,g);this.renderScene(g);if(this._lineupReadyCandidate&&!this.gl.getContext?.()?.isContextLost?.())this.canvas.dataset.lineupReadyKey=this._lineupReadyCandidate;if(this.hero)this.heroRendered=true;if(this.hud)this.drawHUD(g);
 }
}

// Uniform editor: a lightweight three-dimensional player-only stage. The
// same player factory, material definitions and texture mapping as live play.
// Register rather than importing StadiumRenderer from the editor (avoids a cycle).
CustomParkPreview.pitchCamera=StadiumRenderer.prototype.centerPitchCamera;

export class UniformPreview {
 constructor(canvas){
  this.canvas=canvas;
  const r=this.r=Object.create(StadiumRenderer.prototype);r.isUniformPreview=true;r.refreshKit=()=>this.render();
  try{r.gl=new T.WebGLRenderer({canvas,antialias:true,alpha:false});}catch{r.gl=new CanvasSceneRenderer({canvas});}
  canvas.dataset.graphics=r.gl.isSoftwareRenderer?'canvas-3d':'webgl-3d';
  r.gl.setPixelRatio(Math.min(1.75,globalThis.devicePixelRatio||1));r.gl.outputColorSpace=T.SRGBColorSpace;
  r.gl.setClearColor?.(0x101b2c);r.gl.toneMapping=T.ACESFilmicToneMapping;r.gl.toneMappingExposure=1.12;
  r.scene=new T.Scene();r.scene.scale.z=-1;r.scene.background=new T.Color(0x152339);
  r.materials=new Map();r.geometries={sphere:new T.SphereGeometry(1,32,24),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};
  r.scene.add(new T.HemisphereLight(0xe7f1ff,0x5a6271,2.2));
  const key=new T.DirectionalLight(0xfff5e9,3.2);key.position.set(3,5,-4);r.scene.add(key);
  const rim=new T.DirectionalLight(0xa8d3ff,1.5);rim.position.set(-4,3,4);r.scene.add(rim);
  this.camera=new T.PerspectiveCamera(33,1,.1,30);
  this.players={};
  for(const role of ['pitcher','batter','catcher']){
   const p=r.makePlayer(role,'home',18);decorateChibiPlayer(r,p);p.root.visible=false;p.bat.visible=false;p.glove.visible=false;this.players[role]=p;
  }
  if(!r.gl.isSoftwareRenderer)loadMatchModel('jersey').then(model=>{
   if(this.closed||!model)return;
   for(const p of Object.values(this.players)){
    const jersey=model.clone();jersey.traverse(m=>{if(m.name==='Uniform'){r.uniformGLBGeometry??=jerseyUV(m.geometry);m.geometry=r.uniformGLBGeometry;m.material=p.torsoMat;}else if(m.name==='Piping')m.visible=false;});
    p.body.add(jersey);p.normalJersey=jersey;jersey.visible=!p.isMochi;p.jerseyPlaceholder.visible=false;
   }
   this.render();
  });
 }
 update(club,side,kit,role='pitcher',angle=0,no=18,formOverride=null,profile=null){
  this.role=role;this.angle=angle;
  for(const [key,p] of Object.entries(this.players)){p.root.visible=key===role;if(p.root.visible)this.r.stylePlayer(p,side,no,club,kit,formOverride,profile);}
  this.render();
 }
 render(){
  if(this.closed)return;
  const w=Math.max(180,this.canvas.clientWidth||300),h=Math.max(180,this.canvas.clientHeight||240),r=this.r;
  if(this.w!==w||this.h!==h){this.w=w;this.h=h;r.gl.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  const a=(this.angle||0)*Math.PI/180,actor=this.players[this.role],momo=!!(actor?.isMomonga||actor?.isYosi);let d=momo?Math.max(8.1,7.4/this.camera.aspect):6.55,cx=actor?.isYosi?0:momo?-.17:0,cy=momo?1.78:1.62;
  if(actor?.isStudioUG||(actor?.isMomonga&&actor.momongaForm!=='normal')){actor.root.updateWorldMatrix(true,true);const bounds=new T.Box3(),box=new T.Box3();actor.root.traverseVisible(o=>{if(o.isMesh&&o.geometry){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);bounds.union(box);}});if(!bounds.isEmpty()){const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),tan=Math.tan(this.camera.fov*Math.PI/360);cx=center.x;cy=center.y;d=Math.max(d,size.y/(2*tan*.83)+size.z*.5,Math.hypot(size.x,size.z)/(2*tan*this.camera.aspect*.82)+size.z*.5);}}
  this.camera.position.set(cx+Math.sin(a)*d,cy+.32,-Math.cos(a)*d);this.camera.lookAt(cx,cy,0);r.gl.render(r.scene,this.camera);
 }
 dispose(){
  closeKitArt(this.r);
  this.closed=true;const r=this.r,geometries=new Set(),materials=new Set(),textures=new Set();
  r.scene.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material);if(o.material.map)textures.add(o.material.map);}});
  for(const e of r.uniformTextures?.values()||[])textures.add(e.texture);
  for(const t of textures)t.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
  r.gl.dispose?.();r.gl.forceContextLoss?.();
 }
}

