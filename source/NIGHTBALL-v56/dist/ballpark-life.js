import {humanRig,visualSeed,presentationGround} from './visual-foundation.js?v=383';
import * as T from './vendor/three.module.min.js';
import './match-polish.js?v=383';
import './broadcast-visuals.js?v=383';
const P=globalThis.NightMatchPolish,V=globalThis.NightBroadcastVisuals,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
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
   actor.wristbands?.forEach((band,i)=>{band.visible=actor.role==='batter'||actor.presentationEquipment.wrist===i||actor.presentationEquipment.wrist===3;});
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
  this.r=renderer;this.owner=null;this.half='';this.play=null;this.marks=[];this.markCursor=0;this.stepKeys=new Map();this.dirt=new Map();this.staff=[];this.extra=[];this.markMats=null;
 }
 reset(game){
  if(this.owner!==game){this.owner=game;this.dirt.clear();this.half='';this.play=null;this.stepKeys.clear();}
  const half=game?game.inning+'/'+game.half+'/'+game.park?.id:'';
  if(this.half!==half){this.half=half;this.stepKeys.clear();this.markCursor=0;for(const m of this.marks)m.visible=false;}
  // Times repeat each play; retain the half-inning wear but reset event deduplication.
  const play=game?.field||null;if(this.play!==play){this.play=play;this.stepKeys.clear();}
 }
 makeMark(kind,x,z,angle,surface='dirt',wet=false,park=null){
  if(this.r.gl.isSoftwareRenderer)return;
  if(!this.markMats){
   const mats={};for(const k of ['foot','slide'])for(const surface of ['dirt','grass','artificial']){const alpha=surface==='dirt'?(k==='slide'?.67:.48):surface==='grass'?.16:.07;mats[k+'/'+surface]=new T.MeshBasicMaterial({map:texture(k),color:surface==='dirt'?0xffffff:0x718c63,transparent:true,opacity:alpha,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});}
   this.markMats=mats;this.markGeo=new T.PlaneGeometry(1,1);
  }
  const i=this.markCursor++%32;let m=this.marks[i];
  if(!m){m=mesh(this.r.scene,this.markGeo,this.markMats[kind+'/'+surface],0,.12,0);m.name='field-wear';m.userData.dynamic=true;m.renderOrder=1;this.marks[i]=m;}
  m.material=this.markMats[kind+'/'+surface];m.visible=true;m.position.set(x,(presentationGround(x,z,park)||0)+.004,z);m.rotation.set(-Math.PI/2,0,-angle);m.scale.set(kind==='slide'?.84:.32,kind==='slide'?(wet?1.72:2.35):.55,1);m.userData.surface=surface;
 }
 mark(actor,kind,x,z,key,g){
  const id=actor?.profileId?actor.team+'/'+actor.profileId:null,surface=P.visualSurface(g.park,x,z);
  if(!id||this.stepKeys.get(id+'/'+kind)===key||!['dirt','grass','artificial'].includes(surface))return;
  this.stepKeys.set(id+'/'+kind,key);
  this.makeMark(kind,x,z,actor.root.rotation.y,surface,g.weather==='rain',g.park);
  if(kind==='slide'&&surface==='dirt')this.dirt.set(id,clamp((this.dirt.get(id)||0)+(g.weather==='rain'?.24:.19),0,.72));
 }
 uniformWear(actor){
  if(!actor?.torsoMat||!actor.legMat||actor.isMochi)return;
  const d=this.dirt.get(actor.team+'/'+actor.profileId)||0,key=actor.profileId+'/'+actor.styleKey+'/'+actor.pantsKey;
  if(actor.wearKey!==key){actor.wearKey=key;actor.wearLeg=new T.Color(actor.legMat.map?0xffffff:actor.uniformBasePants||0xffffff);actor.wearPants=new T.Color(actor.uniformBasePants||0xffffff);}
  if(!actor.wearLeg)return;
  if(actor.wearApplied===d&&actor.wearAppliedKey===key)return;
  actor.wearApplied=d;actor.wearAppliedKey=key;
  actor.legMat.color.copy(actor.wearLeg).lerp(new T.Color(0xb69a7d),d*.65);
  actor.pantsMat.color.copy(actor.wearPants).lerp(new T.Color(0x9a6d4d),d*.42);
 }
 hide(){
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
 supportActor(index,g,side,profile,x,z,angle,time,kind){
  if(!profile||!visible(this.r,x,1.5,z,.08))return;
  let a=this.extra[index];
  // At most one new full actor per frame; keep them out of the main
  // fielders' indices and avoid extra geometry on software rendering.
  if(!a){if(this.allocated)return;this.allocated=true;a=this.r.makePlayer(kind==='ondeck'?'batter':kind==='warmup-pitcher'?'pitcher':kind==='warmup-catcher'?'catcher':'fielder',side,profile.no||1);if(this.r.uniformModel)this.r.attachUniformModel(a,this.r.uniformModel);this.extra[index]=a;}
  this.r.styleGamePlayer(a,g,side,profile);a.batHand=profile.hand==='L'?'L':'R';a.batForm=globalThis.NightGame?.battingForm(profile);a.swingActive=false;a.pitchProgress=0;a.bunting=false;
  this.r.animatePlayer(a,x,z,angle,time,false,0);a.root.scale.setScalar(1.72);a.shadow.visible=false;
  if(kind==='warmup-pitcher'){a.throwHand=profile.hand||'R';a.pitchForm=globalThis.NightGame?.pitchingForm(profile);a.fromSet=true;const u=reduced()?0:(time%2100)/2100;a.releaseProgress=u>.52&&u<.82?(u-.52)/.30*.26:null;this.r.animatePlayer(a,x,z,angle,time,false,u<.52?u/.52:0);a.root.scale.setScalar(1.72);a.shadow.visible=false;return;}
  if(kind==='warmup-catcher'){a.body.position.y=-.24;a.body.rotation.x=.22;return;}
  if(kind==='ondeck'&&!reduced()){const u=(time+V.hash(profile.id)%1700)%4500;a.swingActive=u>3100&&u<3550;this.r.animatePlayer(a,x,z,angle,time,false,a.swingActive?(u-3100)/900:0);a.root.scale.setScalar(1.72);a.shadow.visible=false;}
  if(kind!=='ondeck'){a.body.rotation.x=.035;a.body.position.y=-.025;
   if(kind==='bench'&&index%2===1&&!a.isMochi&&g.phase!=='result'&&g.phase!=='cinematic'){a.body.position.y=-.08;a.body.rotation.x=.10;for(let i=0;i<2;i++){const s=i?1:-1;a.feet[i].position.set(s*.18,.11,.18);this.r.poseLeg(a,i,[s*.15,.46,0],a.feet[i].position.toArray());}}
   const live=g.phase==='result'||g.phase==='cinematic',win=side===g.side&&['single','double','triple','hr','buntsingle'].includes(g.field?.outcome),goodDefense=side!==g.side&&['doubleplay','flyout','forceout'].includes(g.field?.outcome);
   if(live&&!reduced()&&(win||goodDefense))this.r.posePlayReaction(a,'hit',(g.phaseTime/1000+(index%2)*.07)%1.3,1.3);
   else if(live&&!reduced()&&side===g.side&&['groundout','doubleplay'].includes(g.field?.outcome))this.r.posePlayReaction(a,'error',g.phaseTime/1000,.9);
  }
 }
 update(g,time){
  if(g?.replayView){for(const s of this.staff)s.group.visible=false;for(const a of this.extra)if(a)a.root.visible=a.shadow.visible=false;return;}
  this.reset(g);this.allocated=false;
  for(const s of this.staff)s.group.visible=false;
  for(const a of this.extra)if(a)a.root.visible=a.shadow.visible=false;
  const normal=g?.inMatch&&!g.derby&&!g.realBoard&&!g.variety&&!g.umpireMode&&!g.spectate&&!g.fastForward;
  if(!normal){this.hide();return;}
  for(const contact of this.r.foleyContacts||[]){const actor=this.r.players.find(a=>a.root.visible&&a.profileId===contact.id&&a.role===contact.role);if(actor)this.mark(actor,'foot',contact.x,contact.y,contact.key,g);}
  if(g.phase==='field'&&g.field&&!g.field.foul){
   const f=g.field;
   for(const [i,r] of f.runners.entries()){
    const a=this.r.runners[i];if(!a?.root.visible||r.out)continue;
    if(r.slide&&f.elapsed-r.slide.time>=0&&f.elapsed-r.slide.time<.55)this.mark(a,'slide',r.x,r.y,r.slide.time,g);
    // Footprints are emitted by support-phase transitions above, not render time.
   }
   for(const [i,p] of f.fielders.entries()){
    const a=this.r.fielders[i];if(!a?.root.visible)continue;
    if(p.action&&['dive','stop','bobble'].includes(p.action.type)&&f.elapsed-p.action.time<.55)this.mark(a,'slide',p.x,p.y,p.action.time,g);
    // A chase changes neither the contact event count nor simulation RNG.
   }
  }
  for(const a of this.r.players)this.uniformWear(a);
  // Existing batting/pitching and close-up camera paths are unobstructed.
  const budget=V.detail(this.r);
  // Background performers must never appear in live batting/pitching or
  // close-up result cuts; show them only in their own broad field shots.
  if(budget.low||!['field','result','intro','change','ended'].includes(g.phase)||g.broadcastCut||g.broadcastIntro||g.phase==='result'&&!g.field||g.phase==='field'&&g.field?.elapsed<.85)return;
  this.readyStaff();
  const atk=g.side,def=atk==='home'?'away':'home',order=g.lineups[atk]||[],idx=(g.battingIndex[atk]+1)%Math.max(1,order.length);
  const onDeckSign=atk==='home'?1:-1;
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
  // Dugout facade positions differ across pro parks. Stage reserve players
  // only in a safe foul-territory pocket beside the on-deck circle.
  if(!g.park?.custom&&!globalThis.NightStadium?.mochi(g.park)){
   for(const [i,side] of ['home','away'].entries()){
    const used=new Set([...g.lineups[side].map(p=>p.id),g.pitcher?.id,...(g.field?.runners||[]).filter(r=>!r.out&&!r.scored).map(r=>r.id)]),reserve=g.teams[side].batters.find(p=>!used.has(p.id));
    const sign=side==='home'?1:-1;
    this.supportActor(i+1,g,side,reserve,sign*12,-5.4,sign*-.55,time,'bench');
    if(budget.extras>=6){const second=g.teams[side].batters.filter(p=>!used.has(p.id))[1];this.supportActor(i+3,g,side,second,sign*15.1,-5.4,sign*-.55,time,'bench');}
   }
  }
  // A compact warm-up battery in the existing foul-territory pocket;
  // keep it out of live play, custom venues and narrow parks.
  if(budget.extras>=6&&!g.park?.pro&&!g.park?.custom&&!globalThis.NightStadium?.mochi(g.park)&&['intro','change','result'].includes(g.phase)&&(g.park.foulWidth||18)>=18){
   const sign=def==='home'?1:-1,pitcher=g.teams[def].pitchers.find(p=>p.id!==g.pitcher.id),catcher=g.fielder('C',def);
   this.supportActor(5,g,def,pitcher,sign*15.5,2.0,Math.PI/2*sign,time,'warmup-pitcher');
   this.supportActor(6,g,def,catcher,sign*18.0,2.0,-Math.PI/2*sign,time,'warmup-catcher');
  }
  const call=P.currentCall(g),ump=this.staff[2],last=g.phase==='result'?g.log?.at(-1):null;
  if(!call&&last&&['STRIKEOUT','FOUL'].includes(last.en)&&visible(this.r,2.5,1.5,-1.7,.08)){
   ump.group.visible=true;ump.group.position.set(2.5,0,-1.7);ump.group.rotation.y=.35;const e=reduced()?1:V.smooth(g.phaseTime/180);ump.arms[0].rotation.z=last.en==='FOUL'?-1.65*e:0;ump.arms[1].rotation.z=(last.en==='FOUL'?1.65:2.35)*e;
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
