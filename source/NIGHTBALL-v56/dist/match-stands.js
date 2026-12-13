// Service level. All coordinates in metres. Surveyed in v390 GLB space;
// the Z reflection is applied once on parenting to the game's scene.
import * as T from './vendor/three.module.min.js';
import {decodeMatchModel} from './match-models.js?v=56';
// First base side near/far roof lips, floor and clear height. Mirror X for third.
export const benches=Object.freeze({
 'belluna-dome':[20.2,8.5,28.8,0,-.3,2.3],
 brick:[15.7,8.7,41.9,-17.5,-.2,2.7],
 'changwon-nc':[13.9,7.9,34.3,-12.4,0,2.5],
 'daegu-lions':[8.9,18.4,37.7,-10.4,-.5,1.9],
 'daejeon-hanwha':[11.8,16.5,34.7,-6.4,-.1,1.9],
 dome:[14.8,4,30.4,-15.2,-.43,1.9],
 'es-con':[18.9,5,35.8,-12,-.55,2.3],
 gocheok:[20.4,1.3,35.3,-14.2,-.2,2.4],
 'gwangju-kia':[11.3,14.4,29.3,-3.7,-.6,2.4],
 harbor:[14.7,11.1,34.7,-15.3,-.4,2.1],
 'incheon-landers':[21,7.9,32,-7.3,0,2.5],
 jamsil:[15,14.8,26.6,3.2,-.75,2.1],
 jingu:[23.6,3.8,32.9,-9.6,-.30,2.1],
 koshien:[17.7,7.8,28.3,-2.7,.02,1.5],
 'kyocera-dome':[14.9,11.5,29.7,-3.3,-.5,2.9],
 mazda:[14.2,10.2,27.2,-2.8,-.5,2.5],
 miyagi:[19.1,7.3,32.4,-6.1,0,2.5],
 'nagoya-dome':[21.9,9.7,39.1,-7.5,-.4,2.1],
 night:[19.9,8.9,38.9,-10.8,-.6,2.1],
 'niigata-eco':[17.9,16.4,32,2.3,-.34,2.3],
 'paypay-dome':[17.4,7.5,35.8,-10.9,0,2.1],
 river:[10.4,15.2,28.2,-2.6,-.6,2.4],
 sajik:[19.7,10.6,28.7,-2.2,0,2.7],
 'shimizu-ihara':[25.1,1.7,33.5,-10.2,-.4,2.3],
 sky:[14.9,10.5,40.4,-19.5,-.5,2],
 'suwon-kt':[21.9,5.3,33,-12.5,-.4,2.9],
 'taipei-dome':[19,7.9,37.5,-14.8,-.6,2.1],
 'tokyo-dome':[15.1,11.1,39.7,-13.1,-.38,2.4],
 toyama:[21.8,9,33.8,-6.1,-.4,2.3],
 yokohama:[18.2,16.9,33.4,-7.1,-.5,2],
 'zozo-marine':[20.5,9.9,42,-11.6,0,2]
});
// Verified open pens only. In other parks hidden or unconfirmed equipment stays hidden.
// Mound x,z / catch x,z / platform y / existing mound or plate.
export const pens=Object.freeze({
 'belluna-dome':[58.25,-52.51,46.99,-37.93,.089,true],
 'niigata-eco':[49.96,-15.73,38.82,-1.10,.035,false],
 sajik:[43.66,-26.10,35.06,-9.84,.074,true]
});
const nodes=['Dugout bat rack','Helmet cubbies','Water break','Next hitter','Warm-up mound','Pocket screen','Bullpen chair','Manager','Ball attendant','Rake crew','Hinged sleeve','Club pennant','Terrace sash','Plate mask','Staff trim'];
export function decodeService(bytes){
 const head=new DataView(bytes),size=head.getUint32(12,true),bin=28+size;
 if(head.getUint32(8,true)!==bytes.byteLength||bytes.byteLength>1000000||head.getUint32(16,true)!==0x4e4f534a)throw Error('bad service level');
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)));
 if(json.nodes.length!==nodes.length||json.nodes.some((a,i)=>a.name!==nodes[i]))throw Error('unknown service level');
 const model=decodeMatchModel(bytes);
 for(const node of json.nodes){
  const m=model.getObjectByName(node.name),a=json.accessors[json.meshes[node.mesh].primitives[0].attributes.COLOR_0],v=json.bufferViews[a.bufferView];
  if(!m||a.componentType!==5121||!a.normalized||a.type!=='VEC4'||a.count!==m.geometry.attributes.position.count)throw Error('bad ink');
  m.geometry.setAttribute('color',new T.BufferAttribute(new Uint8Array(bytes,bin+v.byteOffset,4*a.count),4,true));
  m.material.vertexColors=true;m.material.side=T.FrontSide;m.material.name=m.name;
  m.geometry.computeBoundingBox();
  if(!Number.isFinite(m.geometry.boundingBox.max.length())||m.geometry.boundingBox.max.length()>4)throw Error('bad part bounds');
 }
 return model;
}
let prepared=null,pending=null,failedUntil=0;
export function warmService(isolate){
 if(prepared||pending||Date.now()<failedUntil)return pending;
 pending=fetch(new URL('./assets/match/life/service-level.glb?v=391',import.meta.url),{priority:'low'})
 .then(r=>{if(!r.ok)throw Error('service fetch');return r.arrayBuffer();})
 .then(b=>{prepared=isolate(()=>decodeService(b));})
 .catch(()=>{failedUntil=Date.now()+15000;}).finally(()=>{pending=null;});
 return pending;
}
function actor(get,name){
 const body=get(name),arms=[];
 for(const sign of [-1,1]){
  const arm=get('Hinged sleeve');arm.position.set(.254*sign,.751,0);body.add(arm);arms.push(arm);
 }
 return {body,arms};
}
function makeBox(r){
 const group=new T.Group();group.name='Service level';group.userData.dynamic=true;
 const get=name=>prepared.getObjectByName(name).clone();
 const sides=[1,-1].map(sign=>{
  const rack=get(nodes[0]),shelf=get(nodes[1]),water=get(nodes[2]),gear=get(nodes[3]);
  const mound=get(nodes[4]),target=get(nodes[5]),chair=get(nodes[6]),boss=actor(get,'Manager'),helper=actor(get,'Ball attendant');
  const flag=get(nodes[11]),sash=get(nodes[12]);
  for(const item of [flag,sash])item.material=item.material.clone();
  group.add(rack,shelf,water,gear,boss.body,helper.body,mound,target,chair,flag,sash);
  return {sign,rack,shelf,water,gear,mound,target,chair,boss,helper,flag,sash};
 });
 const rake=actor(get,'Rake crew');group.add(rake.body);
 r.scene.add(group);return {group,sides,rake,get};
}
function sit(m,a,s=1){
 m.position.set(a.x,a.y,a.z);m.rotation.y=a.yaw;m.scale.setScalar(s);
}
function install(box,id){
 const [x,z,X,Z,floor,lip]=benches[id],dx=X-x,dz=z-Z,d=Math.hypot(dx,dz);
 const pen=pens[id];box.id=id;box.crowd=null;
 for(const lane of box.sides){
  const {sign}=lane;
  const place=(u,back=.84,y=floor)=>({x:sign*(x+u*dx+back*dz/d),y,z:-z+u*dz-back*dx/d,yaw:-sign*Math.atan2(dz,dx)});
  const s=Math.min(1,(lip-floor-.13)/1.48);
  sit(lane.rack,place(.128),s);sit(lane.shelf,place(.269),s);
  sit(lane.water,place(.828),s);sit(lane.gear,place(.062,-.12,Math.max(.025,floor)),s);
  sit(lane.boss.body,place(.485,.74),s);
  sit(lane.helper.body,place(.945,.71),s*.88);
  lane.seats=[place(.38),place(.638)].map(q=>({...q,size:Math.min(1.02,(lip-floor-.10)/1.98)}));lane.scale=s;lane.pen=null;
  if(pen){
    const [px,pz,cx,cz,h,keep]=pen,yaw=Math.atan2((cx-px)*sign,pz-cz);
    const pitcher={x:sign*px,z:-pz,y:keep?h+.065:h+.16,yaw},catcher={x:sign*cx,z:-cz,y:h,yaw:yaw+Math.PI};
    const chair={x:sign*(cx+1.19),z:-cz-.26,y:h,yaw:catcher.yaw};
    sit(lane.mound,{...pitcher,y:h});sit(lane.target,catcher);sit(lane.chair,chair);
    lane.pen={pitcher,catcher,keep};
  }
 }
}
function fans(box,r,g){
 const cr=r.realAudience;
 if(!cr?.sections?.length||!cr.mesh?.visible||!cr.mesh.count)return false;
 const stamp=[cr.mesh.count,g.teams.home.color,g.teams.away.color].join('/');
 if(box.crowd===cr.mesh.uuid&&box.stamp===stamp)return true;
 box.crowd=cr.mesh.uuid;box.stamp=stamp;
 for(const lane of box.sides){
   const {sign,flag,sash}=lane;
   // Use the same occupied rows, home share, and artist-only seed as crowd-stands.
   const hash=n=>((Math.imul(n+197,1597334677)>>>0)%104729)/104729;
   const f=cr.rows.find(q=>q.seed<cr.attendance&&sign*q.x>39&&q.z< -57&&q.z> -94&&q.y>6&&q.y<15&&
     (hash(Math.round(q.seed*100003)*13)<(q.x>0?.91:.19))===(sign>0));
   lane.fan=f;if(!f)continue;
   const yaw=Math.atan2(-f.x,51+f.z);
   for(const m of [flag,sash]){
    m.position.set(f.x,f.y,f.z*-1);
    m.rotation.y=yaw;
    m.material.color.set((sign>0?g.teams.home:g.teams.away)?.color||0x83aacc).lerp(new T.Color(0xe8edf5),.08);
   }
   sash.translateZ(.44);sash.translateY(-.17);
   flag.translateX(-1.32);
 }
 return true;
}
function gesture(a,t,wave=0,clap=false){
 const [l,r]=a.arms;
 l.rotation.x=clap?-1.6:-.20-wave*.32;r.rotation.x=clap?-1.6:-.18-wave*1.69;
 l.rotation.y=clap?.54+.22*Math.sin(t*13):0;r.rotation.y=-l.rotation.y;
 l.rotation.z=clap?0:-.13;r.rotation.z=clap?0:.11+wave*.34;
}
const still=()=>!!globalThis.nightSettings?.reduceMotion||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export function celebration(life,g,budget){
 const f=g.field,v=life.r.vfx;
 if(!v?.spawnSpark||!f||budget.low||!budget.particles||g.replayView||g.paused||g.presentationMode==='fast'||still())return;
 const contact=f.contact3D?.point;
 if(g.phase==='field'&&f.elapsed<.09&&f.elapsed>=0&&contact&&!f.pitchLoose&&!f.foul&&f.contact3D?.kind!=='bunt'&&life.chips!==f){
   life.chips=f;const sweet=g.hit?.perfect||g.hit?.contactCore>.71;
   for(let i=0;i<(sweet?5:3);i++){
    const s=i%2?1:-1;
    v.spawnSpark(contact.x+s*(.16+i*.02),contact.y-.165-.023*i,contact.z-.14,s*(.92+i*.189),-.105-i*.18,-.32,0xe5b472,.042,.119,5,2);
   }
 }
 if(g.phase!=='result'||f.outcome!=='hr'||f.resolved===false||life.confetti===f)return;
 life.confetti=f;
 const n=Math.min(14,budget.particles),color=/^#[a-f\d]{6}$/i.test(g.teams[g.side]?.color)?parseInt(g.teams[g.side].color.slice(1),16):0x94b2f3;
 for(let i=0;i<n;i++){
   const a=2.39996*i,s=i%2?-1:1;
   v.spawnSpark(s*(2.9+.84*Math.sin(a)),3.8+.6*Math.cos(a),-1+i*.24,Math.cos(a)*1.15,.37+(i%5)*.27,Math.sin(a)*.89,i%3?color:0xf3b947,.107,.89,5.1,1);
 }
 // Large grade-3 shows already use StadiumVFX. A smaller side shell only for grade 2 outdoors.
 if(!g.park?.roofHeight&&f.homerCelebration?.level===2&&budget.particles>20){
   for(let i=0;i<16;i++){
    const a=Math.PI*i/8,s=4+i%2;
    v.spawnSpark(-20,22,(g.park.center||120)+12,s*Math.cos(a),2+s*Math.sin(a),.73*Math.sin(a*3),i%2?color:0xf3b947,.27,.71,4,3);
   }
 }
}
export function updateLife(life,g,time,budget,isolate) {
 const r=life.r,id=g?.park?.id;
 if(life.box)life.box.group.visible=false;
 if(!g?.regularPlay||!g.inMatch||r.gl?.isSoftwareRenderer||g.replayView||g.derby||g.variety||g.realBoard||g.spectate||g.umpireMode||g.fastForward||r.qualityBudget?.level===0)return;
 celebration(life,g,budget);
 if(!Object.hasOwn(benches,id)||r.canvas?.dataset?.parkModel!==id+'-real'||r.parkDecor?.visible!==false)return;
 if(!prepared){if(!budget.low&&typeof fetch==='function'&&typeof window!=='undefined')warmService(isolate);return;}
 if(!life.box&&['pitch','windup','field','miss'].includes(g.phase))return;
 const box=life.box??=isolate(()=>makeBox(r));
 if(box.id!==id)install(box,id);
 const broad=['intro','result','change','ended'].includes(g.phase)&&!g.broadcastIntro&&!g.broadcastCut&&!g.baseCall?.pending;
 const detail=broad&&!budget.low&&g.presentationMode!=='fast';
 const pop=detail&&fans(box,r,g);
 const animate=detail&&!g.paused&&!still(),tick=animate?time*.001:0;
 box.group.visible=true;
 for(const lane of box.sides){
  const {rack,shelf,water,gear,mound,target,chair,boss,helper,flag,sash,pen,sign}=lane;
  const d=Math.hypot(r.camera.position.x-rack.position.x,r.camera.position.z+rack.position.z);
  const near=d<58||broad&&d<110;
  rack.visible=water.visible=near;shelf.visible=near&&id!=='gocheok';gear.visible=near&&broad;
  mound.visible=!!pen&&!pen.keep;target.visible=chair.visible=!!pen;
  boss.body.visible=near&&detail;
  helper.body.visible=boss.body.visible&&budget.extras>=4;
  if(detail){
    const side=(id==='belluna-dome'?-sign:sign)>0?'home':'away',out=g.field?.outcome;
    const win=animate&&g.phase==='result'&&g.field?.resolved!==false&&(side===g.side?['hr','double','triple','single','buntsingle'].includes(out):['flyout','forceout','doubleplay'].includes(out));
    gesture(boss,tick,animate?.45+.25*Math.sin(tick*2):.13,win);gesture(helper,tick+.28,.1,win);
  }
  flag.visible=sash.visible=!!(pop&&lane.fan&&['change','intro','ended'].includes(g.phase)&&!g.field);
  if(flag.visible){const phase=lane.fan.seed*55+tick*3.2;flag.rotation.z=animate?.19*Math.sin(phase):0;}
 }
 box.rake.body.visible=detail&&g.phase==='change'&&!g.field;
 if(box.rake.body.visible){
  const q=box.rake.body;q.position.set(4.55+(animate?.27*Math.sin(tick*2):0),.015,-2.2);q.rotation.y=-1.25;
  gesture(box.rake,tick,.16);box.rake.arms[1].rotation.x=-.71;
 }
}
export function trimStaff(life,isolate){
 const box=life.box;
 if(!box||box.staff||!life.staff.length)return;
 isolate(()=>{for(const s of life.staff){
   const trim=box.get(s.role==='umpire'?'Plate mask':'Staff trim');
   s.group.add(trim);s.venueTrim=trim;
 }});
 box.staff=true;
}
