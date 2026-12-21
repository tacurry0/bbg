import {humanRig,visualSeed,presentationGround} from './visual-foundation.js?v=383';
import * as T from './vendor/three.module.min.js';
import './match-polish.js?v=383';
import './broadcast-visuals.js?v=383';
import './match-sound.js?v=391';
import {updateLife,trimStaff} from './match-stands.js?v=391';
const P=globalThis.NightMatchPolish,V=globalThis.NightBroadcastVisuals,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// THREE assigns UUIDs with Math.random while constructing textures/materials
// and meshes. Keep these synchronous mark allocations off the game's RNG.
// The override never spans a frame, promise, game method or external callback.
let markResourceSeed=visualSeed('ballpark-mark-resources-v383');
const markResourceRandom=()=>{markResourceSeed=(Math.imul(markResourceSeed,1664525)+1013904223)>>>0;return markResourceSeed/4294967296;};
export function markResources(create){const previous=Math.random;Math.random=markResourceRandom;try{return create();}finally{Math.random=previous;}}
const reduced=()=>!!globalThis.nightSettings?.reduceMotion||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const visible=(r,x,y,z,pad=.16)=>{
 const p=new T.Vector3(x,y,-z).project(r.camera);return p.z>=-1&&p.z<=1&&Math.abs(p.x)<1+pad&&Math.abs(p.y)<1+pad;
};
function mesh(parent,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;}
function mat(color,roughness=.88){return new T.MeshStandardMaterial({color,roughness});}
// Retain the title's chibi silhouettes and all official contact/release
// endpoints. Only visual hair/face proportions, shirt cut and equipment vary.
export function polishPlayer(r,actor,profile){
 if(!profile||actor.simpleVariety)return;
 const key=String(profile.id??profile.no??'')+'/'+actor.styleKey+'/'+Number(!!actor.isMochi);
 const changed=actor.polishKey!==key;
 if(changed){
  const identity=P.personality(profile);actor.polishKey=key;actor.polishIdentity=identity;actor.profileId=String(profile.id??profile.no??'');
  actor.motionStyle=globalThis.NightGame?.movementStyle(profile);actor.bodyBuild=humanRig(actor)?clamp(identity.build,.94,1.06):1;actor.bodyDepth=humanRig(actor)?1+(visualSeed(profile.id??profile.no)%7-3)*.008:1;
  actor.polishHeadBase??=actor.head.scale.clone();
  // Ordinary players deliberately have no separate hair geometry.
  if(actor.polishHair){actor.polishHair.removeFromParent();actor.polishHair=null;}
  actor.head.scale.copy(actor.polishHeadBase);
  if(humanRig(actor)){
   actor.head.scale.x*=identity.headWidth;actor.head.scale.y*=identity.headHeight;
   const leather=actor.glove?.children[0];if(leather?.isMesh)leather.material=r.mat('player-glove-'+identity.glove,identity.glove,.76);
   const barrel=actor.bat?.children[0];if(barrel?.isMesh)barrel.material=r.mat('player-bat-'+identity.bat,identity.bat,.34,.02);
   const seed=visualSeed(profile.id??profile.no),gear=profile.equipment||{};
   actor.presentationEquipment={synthetic:!profile.equipment,wrist:gear.wristband??seed%4,necklace:gear.necklace??seed%13===0};
   actor.wristbands?.forEach((band,i)=>{band.visible=(!profile.style04&&actor.role==='batter')||actor.presentationEquipment.wrist===i||actor.presentationEquipment.wrist===3;});
   if(actor.presentationEquipment.necklace&&!actor.necklace){const pts=[];for(let i=0;i<=18;i++){const a=(i/18-.5)*Math.PI*1.6;pts.push(new T.Vector3(Math.sin(a)*.125,1.035-Math.cos(a)*.095,.105+Math.cos(a)*.14));}actor.necklace=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),18,.006,4,false),r.mat('subtle-necklace',0xccc3a5,.46,.45));actor.necklace.name='presentation-necklace';actor.necklace.castShadow=false;actor.body.add(actor.necklace);}
   if(actor.necklace)actor.necklace.visible=!!actor.presentationEquipment.necklace;
  }
  if(!humanRig(actor)){if(actor.necklace)actor.necklace.visible=false;actor.wristbands?.forEach(b=>b.visible=false);}
 }
 // The GLB uniform may finish loading after a player has been styled.
 const jersey=actor.normalJersey||actor.jerseyPlaceholder;
 if(jersey&&actor.polishJersey!==jersey||changed&&jersey){
  if(actor.polishJersey!==jersey){actor.polishJersey=jersey;actor.polishJerseyBase=jersey.scale.x;}
  jersey.scale.x=actor.polishJerseyBase*(actor.isMochi?1:actor.polishIdentity?.build||1);
 }
}
function texture(kind){
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');if(!x)return null;
 const g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,kind==='slide'?'rgba(61,32,18,.46)':'rgba(69,37,21,.46)');g.addColorStop(.58,'rgba(94,57,32,.26)');g.addColorStop(1,'rgba(110,64,33,0)');
 x.fillStyle=g;
 if(kind==='slide'){x.fillRect(0,0,64,64);x.fillStyle='rgba(241,199,145,.19)';for(let i=5;i<61;i+=7)x.fillRect(i,8+(i%3),2,46);}
 else{x.beginPath();x.ellipse(32,31,13,26,0,0,2*Math.PI);x.fill();x.fillStyle='rgba(59,34,18,.20)';for(let y=14;y<49;y+=8)x.fillRect(23,y,18,2);}
 return new T.CanvasTexture(c);
}
function simpleStaff(r,role){
 const group=new T.Group();group.userData.dynamic=true;group.name='ballpark-'+role;
 const shirt=mat(role==='umpire'?0x182b40:0x40566b),pants=mat(role==='umpire'?0x343a43:0xe1e5e8),skin=mat(0xcda284),shoe=mat(0x23272b),geo=r.geometries;
 const body=mesh(group,geo.box,shirt,0,1.06,0);body.scale.set(.72,.94,.46);
 const head=mesh(group,geo.lowSphere,skin,0,1.79,0);head.scale.set(.30,.34,.29);
 const cap=mesh(group,geo.lowSphere,shirt,0,2.02,-.02);cap.scale.set(.34,.13,.32);
 const brim=mesh(group,geo.box,shirt,0,1.99,.22);brim.scale.set(.49,.06,.31);
 for(const sign of [-1,1]){const leg=mesh(group,geo.box,pants,sign*.18,.43,0);leg.scale.set(.25,.71,.26);const foot=mesh(group,geo.box,shoe,sign*.18,.09,.08);foot.scale.set(.28,.18,.40);}
 const arms=[];
 for(const sign of [-1,1]){
  const pivot=new T.Group();pivot.position.set(sign*.39,1.40,0);group.add(pivot);
  const arm=mesh(pivot,geo.box,shirt,0,-.25,0);arm.scale.set(.20,.55,.22);
  const hand=mesh(pivot,geo.lowSphere,skin,0,-.58,0);hand.scale.set(.10,.11,.10);arms.push(pivot);
 }
 r.scene.add(group);group.visible=false;return {group,shirt,cap,arms,role};
}
export class BallparkLife{
 constructor(renderer){
  this.r=renderer;this.owner=null;this.half='';this.play=null;this.marks=[];this.markCursor=0;this.stepKeys=new Map();this.slideMarks=new Map();this.dirt=new Map();this.stains=new Map();this.staff=[];this.extra=[];this.markMats=null;
 }
 clearSlideMarks(){
  for(const mark of this.marks)mark._slideEvent=null;
  this.slideMarks.clear();
 }
 reset(game){
  if(this.owner!==game){this.owner=game;this.dirt.clear();this.stains.clear();this.half='';this.play=null;this.stepKeys.clear();this.clearSlideMarks();}
  const half=game?game.inning+'/'+game.half+'/'+game.park?.id:'';
  if(this.half!==half){this.half=half;this.stepKeys.clear();this.clearSlideMarks();this.markCursor=0;for(const m of this.marks)m.visible=false;}
  // Times repeat each play; retain the half-inning wear but reset event deduplication.
  const play=game?.field||null;if(this.play!==play){this.play=play;this.stepKeys.clear();this.clearSlideMarks();}
 }
 slideShape(mark,x,z,angle,surface,wet,park,age,span=.48){
  span=Number.isFinite(span)&&span>0?clamp(span,.1,1):.48;
  age=Number.isFinite(age)?clamp(age,0,span):0;
  // Absolute action time, not the count or spacing of rendered frames.
  const u=age/span,progress=u*(2-u),length=.42+((wet?1.72:2.35)-.42)*progress;
  const base=this.markMats['slide/'+surface];
  // Each pool slot owns at most one slide material. Shared base materials and
  // textures stay immutable when another player's contact grows darker.
  if(!mark._slideMaterial)mark._slideMaterial=markResources(()=>base.clone());
  const material=mark._slideMaterial;material.map=base.map;material.color.copy(base.color);material.opacity=base.opacity*(.24+.76*progress)*(wet?1.08:1);mark.material=material;
  const cx=x-Math.sin(angle)*length*.5,cz=z-Math.cos(angle)*length*.5;
  mark.position.set(cx,((this.r.matchFloor||presentationGround)(cx,cz,park)||0)+.004,cz);mark.rotation.set(-Math.PI/2,0,-angle);mark.scale.set(.84,length,1);
  mark.userData.surface=surface;mark.userData.contactAge=age;mark.userData.contactSpan=span;
 }
 updateSlideMark(event,x,z,age,park,surface=event.surface){
  if(event.mesh._slideEvent!==event)return;
  age=Number.isFinite(age)?clamp(age,0,event.span):0;
  if(age<=event.age)return;
  event.age=age;event.x=x;event.z=z;event.surface=surface;
  this.slideShape(event.mesh,x,z,event.angle,event.surface,event.wet,park,age,event.span);
 }
 makeMark(kind,x,z,angle,surface='dirt',wet=false,park=null,contact=null){
  if(this.r.gl.isSoftwareRenderer)return;
  if(!this.markMats){
   markResources(()=>{const mats={};for(const k of ['foot','slide'])for(const surface of ['dirt','grass','artificial']){const alpha=surface==='dirt'?(k==='slide'?.67:.48):surface==='grass'?.16:.07;mats[k+'/'+surface]=new T.MeshBasicMaterial({map:texture(k),color:surface==='dirt'?0xffffff:0x718c63,transparent:true,opacity:alpha,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});}
    this.markMats=mats;this.markGeo=new T.PlaneGeometry(1,1);});
  }
  const i=this.markCursor++%32;let m=this.marks[i];
  if(!m){m=markResources(()=>mesh(this.r.scene,this.markGeo,this.markMats[kind+'/'+surface],0,.12,0));m.name='field-wear';m.userData.dynamic=true;m.renderOrder=1;this.marks[i]=m;}
  const previous=m._slideEvent;if(previous&&this.slideMarks.get(previous.id)===previous)this.slideMarks.delete(previous.id);m._slideEvent=null;
  m.material=this.markMats[kind+'/'+surface];m.visible=true;m.userData.at=this._markClock;m.position.set(x,((this.r.matchFloor||presentationGround)(x,z,park)||0)+.004,z);m.rotation.set(-Math.PI/2,0,-angle);m.scale.set(.32,.55,1);m.userData.surface=surface;m.userData.kind=kind;m.userData.contactAge=null;m.userData.contactSpan=null;
  if(kind==='slide')this.slideShape(m,x,z,angle,surface,wet,park,contact?.age??.48,contact?.span??.48);
  return m;
 }
 mark(actor,kind,x,z,key,g,contact=null){
  const id=actor?.profileId?actor.team+'/'+actor.profileId:null,fieldSurface=P.visualSurface(g.park,x,z),surface=fieldSurface==='natural'?'grass':fieldSurface;
  if(!id||!['dirt','grass','artificial'].includes(surface))return;
  // One slide may begin on grass and finish on the dirt around a base.
  // Keep its mark event unique, but apply soil wear once on first dirt contact.
  if(kind==='slide'&&surface==='dirt'&&this.stepKeys.get(id+'/wear')!==key){this.stepKeys.set(id+'/wear',key);this.dirt.set(id,clamp((this.dirt.get(id)||0)+(g.weather==='rain'?.24:.19),0,.72));}
  if(kind==='slide'&&this.stepKeys.get(id+'/stain')!==key){
   this.stepKeys.set(id+'/stain',key);
   const intensity=(surface==='dirt'?.38:surface==='grass'?.23:.10)*(g.weather==='rain'?1.25:1);
   this.stains.set(id,Math.min(.88,(this.stains.get(id)||0)+intensity));
  }
  const markId=id+'/'+kind;
  if(this.stepKeys.get(markId)===key){const event=this.slideMarks.get(markId);if(kind==='slide'&&event?.key===key)this.updateSlideMark(event,x,z,contact?.age??event.span,g.park,surface);return;}
  this.stepKeys.set(markId,key);
  const angle=Number.isFinite(contact?.angle)?contact.angle:actor.root.rotation.y,wet=g.weather==='rain';
  const m=this.makeMark(kind,x,z,angle,surface,wet,g.park,contact);
  if(kind==='slide'&&m){const event={id:markId,key,time:Number.isFinite(key)?key:null,mesh:m,x,z,angle,surface,wet,age:m.userData.contactAge,span:m.userData.contactSpan};m._slideEvent=event;this.slideMarks.set(markId,event);}
 }
 uniformWear(actor){
  if(!actor?.torsoMat||!actor.legMat||actor.isMochi)return;
  const id=actor.team+'/'+actor.profileId,d=Math.max(this.dirt.get(id)||0,this.stains.get(id)||0),key=actor.profileId+'/'+actor.styleKey+'/'+actor.pantsKey;
  if(actor.wearKey!==key){actor.wearKey=key;actor.wearLeg=new T.Color(actor.legMat.map?0xffffff:actor.uniformBasePants||0xffffff);actor.wearPants=new T.Color(actor.uniformBasePants||0xffffff);}
  if(!actor.wearLeg)return;
  const shirt=actor.normalJersey?.getObjectByName('Uniform')||actor.jerseyPlaceholder;
  if(actor.wearApplied===d&&actor.wearAppliedKey===key&&actor.wearShirt===shirt)return;
  actor.wearShirt=shirt;
  actor.wearApplied=d;actor.wearAppliedKey=key;
  // Only per-player materials are tinted. Never edit the shared kit atlas.
  actor.torsoMat.color.setHex(0xffffff).lerp(new T.Color(0xad7546),d*.48);
  if(actor.stainLayer)actor.stainLayer.visible=d>0;
  if(d&&actor.body&&typeof document!=='undefined'&&!this.r.gl?.isSoftwareRenderer){
   if(shirt&&shirt!==actor.stainLayer?.parent){
    if(!this.stainMap){
     const c=document.createElement('canvas');c.width=256;c.height=128;
     const ctx=c.getContext('2d');
     for(let j=0;j<160;j++){
      const x=(j%2?62:193)+Math.cos(j*4.1)*(j%38),y=88+Math.sin(j*3.7)*(j%29);
      ctx.fillStyle=j%3?'#89512e84':'#a97741b0';ctx.beginPath();ctx.ellipse(x,y,1+j%8,.6+j%4,-.52,0,Math.PI*2);ctx.fill();
     }
     this.stainMap=markResources(()=>new T.CanvasTexture(c));this.stainMap.colorSpace=T.SRGBColorSpace;
    }
    const layer=actor.stainLayer??=markResources(()=>new T.Mesh(shirt.geometry,new T.MeshBasicMaterial({map:this.stainMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));
    layer.geometry=shirt.geometry;layer.userData.dynamic=true;layer.renderOrder=2;shirt.add(layer);
   }
   if(actor.stainLayer)actor.stainLayer.material.opacity=d;
  }
  actor.legMat.color.copy(actor.wearLeg).lerp(new T.Color(0xb69a7d),d*.65);
  actor.pantsMat.color.copy(actor.wearPants).lerp(new T.Color(0x9a6d4d),d*.42);
 }
 hide(){
  if(this.box)this.box.group.visible=false;
  for(const s of this.staff)s.group.visible=false;
  for(const a of this.extra)if(a)a.root.visible=a.shadow.visible=false;
  for(const m of this.marks)m.visible=false;
 }
 readyStaff(){
  if(this.staff.length)return;
  for(const o of [...this.r.scene.children])if(o.name==='ballpark-umpire')this.r.scene.remove(o);
  this.staff=[simpleStaff(this.r,'coach'),simpleStaff(this.r,'coach'),simpleStaff(this.r,'umpire'),simpleStaff(this.r,'camera')];
  const op=this.staff[3],camMat=mat(0x27333d,.65),camera=mesh(op.group,this.r.geometries.box,camMat,.18,1.52,.38);camera.scale.set(.36,.29,.50);const lens=mesh(op.group,this.r.geometries.cylinder,camMat,.18,1.52,.71);lens.rotation.x=Math.PI/2;lens.scale.set(.12,.22,.12);
 }
 supportActor(index,g,side,profile,x,z,angle,time,kind,station){
  if(!profile||!visible(this.r,x,1.5,z,.08))return;
  const profileId=String(profile.id??profile.no??'');
  // A reserve must not duplicate a visible defender, runner, battery member
  // or another support role. In particular the active catcher cannot also
  // appear in the warm-up pocket during a field-result shot.
  if(this.r.players?.some(a=>!this.extra.includes(a)&&a.root.visible&&a.team===side&&a.profileId===profileId)||this.extra.some((a,i)=>i!==index&&a?.root.visible&&a.team===side&&a.profileId===profileId))return;
  let a=this.extra[index];
  // At most one new full actor per frame; keep them out of the main
  // fielders' indices and avoid extra geometry on software rendering.
  if(!a){if(this.allocated)return;this.allocated=true;a=markResources(()=>this.r.makePlayer(kind==='ondeck'?'batter':kind==='warmup-pitcher'?'pitcher':kind==='warmup-catcher'?'catcher':'fielder',side,profile.no||1));if(this.r.uniformModel)markResources(()=>this.r.attachUniformModel(a,this.r.uniformModel));this.extra[index]=a;}
  this.r.styleGamePlayer(a,g,side,profile);a.batHand=profile.hand==='L'?'L':'R';a.batForm=globalThis.NightGame?.battingForm(profile);a.swingActive=false;a.pitchProgress=0;a.bunting=false;
  const place=()=>{a.root.scale.setScalar(station?(station.size||1.18):1.72);if(station)a.root.position.y=station.y;a.shadow.visible=false;};
  this.r.animatePlayer(a,x,z,angle,time,false,0);place();
  if(kind==='warmup-pitcher'){a.throwHand=profile.hand||'R';a.pitchForm=globalThis.NightGame?.pitchingForm(profile);a.fromSet=true;const u=reduced()?0:(time%2100)/2100;a.releaseProgress=u>.52&&u<.82?(u-.52)/.30*.26:null;this.r.animatePlayer(a,x,z,angle,time,false,u<.52?u/.52:0);place();return;}
  if(kind==='warmup-catcher'){a.body.position.y=-.24;a.body.rotation.x=.22;return;}
  if(kind==='ondeck'&&!reduced()){const u=(time+V.hash(profile.id)%1700)%4500;a.swingActive=u>3100&&u<3550;this.r.animatePlayer(a,x,z,angle,time,false,a.swingActive?(u-3100)/900:0);place();}
  if(kind!=='ondeck'){a.body.rotation.x=.035;a.body.position.y=-.025;
   if(kind==='bench'&&index%2===1&&!a.isMochi&&g.phase!=='result'&&g.phase!=='cinematic'){a.body.position.y=-.08;a.body.rotation.x=.10;for(let i=0;i<2;i++){const s=i?1:-1;a.feet[i].position.set(s*.18,.11,.18);this.r.poseLeg(a,i,[s*.15,.46,0],a.feet[i].position.toArray());}}
   const live=(g.phase==='result'||g.phase==='cinematic')&&g.field?.resolved!==false,win=side===g.side&&['single','double','triple','hr','buntsingle'].includes(g.field?.outcome),goodDefense=side!==g.side&&['doubleplay','flyout','forceout'].includes(g.field?.outcome);
   const other=side==='home'?'away':'home',lead=(Number(g[side+'Score'])||0)-(Number(g[other+'Score'])||0),close=1-clamp(Math.abs(lead)/6,0,1);
   if(live&&!reduced()&&(win||goodDefense)){
    const span=1.10+.20*close+(lead<0?.05*close:0);this.r.posePlayReaction(a,'hit',(g.phaseTime/1000+(index%2)*.07)%span,span);a.body.rotation.x+=.035*close;
   }else if(live&&!reduced()&&side===g.side&&['groundout','doubleplay'].includes(g.field?.outcome)){
    const span=.76+.14*close;this.r.posePlayReaction(a,'error',g.phaseTime/1000,span);a.body.rotation.x+=.025*close;
   }
  }
 }
 update(g,time){
  updateLife(this,g,time,V.detail(this.r),markResources);
  if(g?.replayView){for(const s of this.staff)s.group.visible=false;for(const a of this.extra)if(a)a.root.visible=a.shadow.visible=false;return;}
  this.reset(g);this.allocated=false;
  this._markClock=time;
  for(const m of this.marks)if(m.visible&&time-m.userData.at>(m.userData.kind==='slide'?65000:38000))m.visible=false;
  for(const s of this.staff)s.group.visible=false;
  for(const a of this.extra)if(a)a.root.visible=a.shadow.visible=false;
  const normal=g?.inMatch&&!g.derby&&!g.realBoard&&!g.variety&&!g.umpireMode&&!g.spectate&&!g.fastForward;
  if(!normal){this.hide();return;}
  for(const contact of this.r.foleyContacts||[]){const actor=this.r.players.find(a=>a.root.visible&&a.profileId===contact.id&&a.role===contact.role);if(actor)this.mark(actor,'foot',contact.x,contact.y,contact.key,g);}
  if(['field','result','play-call','play-review'].includes(g.phase)&&g.field&&!g.field.foul){
   const f=g.field,elapsed=f.elapsed+(g.phase==='result'?g.phaseTime/1000:0);
   for(const [i,r] of f.runners.entries()){
    const a=this.r.runners[i];if(!a?.root.visible)continue;
    if(r.slide&&elapsed-r.slide.time>=0&&elapsed-r.slide.time<(r.slide.span||.55)){
     const bases=g.baseCoords||globalThis.NightGame?.BASES,to=bases?.[r.slide.base],from=bases?.[clamp(r.slide.base+(r.slide.returning?1:-1),0,4)],dx=to&&from?to.x-from.x:0,dz=to&&from?to.y-from.y:0;
     const angle=Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):a.root.rotation.y;
     this.mark(a,'slide',r.x,r.y,r.slide.time,g,{age:elapsed-r.slide.time,span:r.slide.span||.48,angle});
    }
    // Footprints are emitted by support-phase transitions above, not render time.
   }
   for(const [i,p] of f.fielders.entries()){
    const a=this.r.fielders[i];if(!a?.root.visible)continue;
    if(p.action&&['dive','stop','bobble'].includes(p.action.type)&&elapsed-p.action.time>=0&&elapsed-p.action.time<.55){
     const dx=p.action.dx||0,dz=p.action.dy||0,angle=Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):a.root.rotation.y;
     this.mark(a,'slide',p.x,p.y,p.action.time,g,{age:elapsed-p.action.time,span:p.action.type==='bobble'?.43:.55,angle});
    }
    // A chase changes neither the contact event count nor simulation RNG.
   }
   // A skipped final contact frame still completes the same slot. Keep its
   // last contact position: subsequent running must not drag the old trail.
   for(const event of this.slideMarks.values())if(event.time!=null&&elapsed-event.time>=event.span)this.updateSlideMark(event,event.x,event.z,event.span,g.park);
  }
  for(const a of this.r.players)this.uniformWear(a);
  // Existing batting/pitching and close-up camera paths are unobstructed.
  const budget=V.detail(this.r);
  // Background performers must never appear in live batting/pitching or
  // close-up result cuts; show them only in their own broad field shots.
  if(budget.low||!['field','result','intro','change','ended'].includes(g.phase)||g.broadcastCut||g.broadcastIntro||g.phase==='result'&&!g.field&&(!g.regularPlay||!['STRIKEOUT','FOUL'].includes(g.log?.at(-1)?.en))||g.phase==='field'&&g.field?.elapsed<.85)return;
  markResources(()=>this.readyStaff());
  // Normal pitch shots own one merged plate silhouette in bbg-plate-umpire.
  if(globalThis.BbgPlateLife?.plateVisible(g,this.r.canvas?.dataset.cameraView))return;
  const service=this.box?.group.visible?this.box:null;
  if(service)trimStaff(this,markResources);
  const signFor=side=>(side==='home'?1:-1)*(service?.id==='belluna-dome'?-1:1);
  const call=P.currentCall(g),ump=this.staff[2],last=g.phase==='result'?g.log?.at(-1):null;
  for(const s of this.staff)if(s.venueTrim)s.venueTrim.visible=!!service&&(s!==ump||!call||call.base===4);
  if(!call&&last&&['STRIKEOUT','FOUL'].includes(last.en)&&visible(this.r,2.5,1.5,-1.7,.08)){
   ump.group.visible=true;ump.group.position.set(2.5,0,-1.7);ump.group.rotation.y=.35;const e=reduced()?1:V.smooth(g.phaseTime/180);ump.arms[0].rotation.z=last.en==='FOUL'?-1.65*e:0;ump.arms[1].rotation.z=(last.en==='FOUL'?1.65:2.35)*e;
  }
  if(!g.field&&g.phase==='result')return;

  const atk=g.side,def=atk==='home'?'away':'home',order=g.lineups[atk]||[],idx=(g.battingIndex[atk]+1)%Math.max(1,order.length);
  const onDeckSign=signFor(atk);
  this.supportActor(0,g,atk,order[idx],onDeckSign*7.4,-3.6,-onDeckSign*.6,time,'ondeck');
  if(budget.extras>=6&&!g.park?.custom&&!globalThis.NightStadium?.mochi(g.park)){
   const operator=this.staff[3],x=-onDeckSign*10.1,z=-3.7;
   if(visible(this.r,x,1.5,z,.04)){operator.group.visible=true;operator.group.position.set(x,0,z);const focus=g.field?.ball||{x:0,y:18.4};operator.group.rotation.y=Math.atan2(focus.x-x,focus.y-z);operator.arms[0].rotation.x=operator.arms[1].rotation.x=-.85;}
  }
  const staffColor=new T.Color(g.teams[atk].color||'#40566b');
  for(const [i,sign] of [-1,1].entries()){
   const s=this.staff[i],x=sign*22.2,z=15.8;
   if(!visible(this.r,x,1,z,.05))continue;
   s.group.visible=true;s.group.position.set(x,0,z);s.group.rotation.y=-sign*.65;s.shirt.color.copy(staffColor);
   const runner=g.field?.runners?.find(r=>!r.out&&!r.scored&&r.running&&Math.sign(r.x)===sign),hr=g.field?.outcome==='hr',near=runner&&Math.hypot(runner.x-x,runner.y-z)<7;
   const wave=runner&&!reduced()?(hr&&near?1.38:.48+.32*Math.sin(time*.012)):0;
   s.arms[0].rotation.z=-wave;s.arms[1].rotation.z=wave;
  }
  // Place reserves only inside measured clearances. Keep the v390 fallback
  // on simple fields. In a visible pen, reserve the battery before seating.
  const active=new Set(g.lineups[def].map(p=>p.id));active.add(g.pitcher?.id);
  const pen=service?.sides.find(q=>q.sign===signFor(def))?.pen;
  const warm=budget.extras>=6&&['intro','change','result'].includes(g.phase)&&!call;
  const receiver=warm&&pen&&g.teams[def].batters.find(p=>!active.has(p.id)&&(p.pos==='C'||p.positions?.includes('C')));
  if(!g.park?.custom&&!globalThis.NightStadium?.mochi(g.park)){
   for(const [i,side] of ['home','away'].entries()){
    const used=new Set([...g.lineups[side].map(p=>p.id),g.pitcher?.id,...(g.field?.runners||[]).filter(r=>!r.out&&!r.scored).map(r=>r.id)]);
    if(receiver&&side===def)used.add(receiver.id);
    const sign=signFor(side),lane=service?.sides.find(q=>q.sign===sign);
    const list=g.teams[side].batters.filter(p=>!used.has(p.id));
    for(let k=0;k<(budget.extras>=6?2:1);k++){
     const seat=lane?.seats[k],x=seat?.x??sign*(12+3.1*k),z=seat?.z??-5.4;
     this.supportActor(i+1+k*2,g,side,list[k],x,z,seat?.yaw??sign*-.55,time,'bench',seat);
    }
   }
  }
  if(warm&&pen){
   const a=pen.pitcher,b=pen.catcher;
   const pitcher=g.teams[def].pitchers.find(p=>!active.has(p.id)&&p.id!==receiver?.id);
   this.supportActor(5,g,def,pitcher,a.x,a.z,a.yaw,time,'warmup-pitcher',a);
   this.supportActor(6,g,def,receiver,b.x,b.z,b.yaw,time,'warmup-catcher',b);
  }else if(warm&&!service&&!g.park?.pro&&!g.park?.custom&&!globalThis.NightStadium?.mochi(g.park)&&(g.park.foulWidth||18)>=18){
   const sign=def==='home'?1:-1,pitcher=g.teams[def].pitchers.find(p=>!active.has(p.id)),catcher=g.teams[def].batters.find(p=>!active.has(p.id)&&(p.pos==='C'||p.positions?.includes('C')));
   this.supportActor(5,g,def,pitcher,sign*15.5,2.0,Math.PI/2*sign,time,'warmup-pitcher');
   this.supportActor(6,g,def,catcher,sign*18.0,2.0,-Math.PI/2*sign,time,'warmup-catcher');
  }
  if(call){
   for(const s of this.staff.slice(0,2))s.group.visible=false;
   for(const a of this.extra)if(a)a.root.visible=a.shadow.visible=false;
   const bag=(g.baseCoords||NightGame.BASES)[call.base];
   if(bag){const sign=call.base===3?-1:1,x=bag.x+sign*2.6,z=bag.y+(call.base===4?-2.1:1.8);
    ump.group.visible=visible(this.r,x,1,z,.12);ump.group.position.set(x,0,z);ump.group.rotation.y=Math.atan2(bag.x-x,bag.y-z);
    const e=reduced()?1:clamp(call.age/.18,0,1);
    ump.arms[0].rotation.z=call.verdict==='safe'?-Math.PI*.49*e:0;
    ump.arms[1].rotation.z=call.verdict==='safe'?Math.PI*.49*e:Math.PI*.72*e;
   }
  }
 }
}
