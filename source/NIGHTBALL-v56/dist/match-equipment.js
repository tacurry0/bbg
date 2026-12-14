import * as T from './vendor/three.module.min.js';
import {humanRig,visualSeed} from './visual-foundation.js?v=383';

// Keep THREE's UUID generation on an isolated synchronous visual stream.
let resourceSeed=0xca671a0;
function resources(fn){
 const old=Math.random;
 try{Math.random=()=>{resourceSeed=(Math.imul(resourceSeed,1664525)+1013904223)>>>0;return resourceSeed/4294967296;};return fn();}
 finally{Math.random=old;}
}
// Packed static glTFs. One named scene per LOD; no hierarchy, skin or extensions.
export function decodeGear(bytes) {
 const h=new DataView(bytes),u=i=>h.getUint32(i,true),base=28+u(12);
 if(u(0)!==0x46546c67||u(4)!==2||u(8)!==bytes.byteLength||u(16)!==0x4e4f534a||u(base-4)!==0x004e4942||base+u(base-8)!==bytes.byteLength)throw Error('Gear: bad GLB');
 const d=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,u(12))));
 function attr(id,n,code,C){
  const a=d.accessors[id],b=d.bufferViews[a.bufferView],start=b.byteOffset||0;
  if(a.componentType!==code||b.byteLength!==a.count*n*C.BYTES_PER_ELEMENT||!a.count||a.count>1e5||start<0||start+b.byteLength>u(base-8))throw Error('Gear: bad accessor');
  return new T.BufferAttribute(new C(bytes,base+start,n*a.count),n,!!a.normalized);
 }
 if(d.scenes?.length!==2)throw Error('Gear: LOD missing');
 const model=resources(()=>d.scenes.map(s=>s.nodes.map(i=>{
  const o=d.nodes[i],m=d.meshes[o.mesh].primitives[0],a=m.attributes,finish=d.materials[m.material].pbrMetallicRoughness;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',attr(a.POSITION,3,5126,Float32Array));
  geometry.setAttribute('normal',attr(a.NORMAL,3,5126,Float32Array));
  geometry.setAttribute('color',attr(a.COLOR_0,4,5121,Uint8Array));
  if(a.TEXCOORD_0!=null)geometry.setAttribute('uv',attr(a.TEXCOORD_0,2,5126,Float32Array));
  geometry.setIndex(attr(m.indices,1,5123,Uint16Array));
  const scale=o.extras.metersPerLocalUnit;
  if(!Array.isArray(o.extras.tintRanges)||!o.extras.tintRanges.every(([start,end,id])=>start>=0&&end<=geometry.attributes.color.count&&end>start&&id>=1&&id<=3)||geometry.attributes.position.count!==geometry.attributes.color.count||geometry.attributes.position.count!==geometry.attributes.normal.count||!geometry.attributes.normal.array.every(Number.isFinite))throw Error('Gear: corrupt data');
  if(scale.some(x=>!(x>0&&x<=4))||geometry.index.count%3||!geometry.index.array.every(k=>k<geometry.attributes.position.count)||!geometry.attributes.position.array.every(Number.isFinite))throw Error('Gear: corrupt shape');
  geometry.scale(...scale.map(x=>1/x));geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return {name:o.name,part:o.extras.part,geometry,roughness:finish.roughnessFactor,metalness:finish.metallicFactor,tints:o.extras.tintRanges};
 })));
 return model;
}


const groups={
 battery:{pitcher:5,catcher:3,mask:3,armour:3},
 defense:{infield:5,outfield:3,first:3},
 common:{cleat:5,shades:5},
 lineup:{batting:5,helmet:3,elbow:3,shin:3},
 wood:{wood:8},alloy:{alloy:3}
};
const counts=Object.assign({},...Object.values(groups));
const idsOf=kind=>Array.from({length:counts[kind]},(_,i)=>kind+'-'+String(i+1).padStart(2,'0'));
const catalog=Object.fromEntries(Object.keys(counts).map(kind=>[kind,idsOf(kind)]));
const roles={
 pitcher:['glove'],catcher:['glove'],infield:['glove'],outfield:['glove'],first:['glove'],
 mask:['mask'],armour:['chest','shoulder','knee','shin'],cleat:['shoe'],shades:['frame','lenses'],
 batting:['palm'],helmet:['crown'],elbow:['elbow'],shin:['shin'],wood:['barrel','grip'],alloy:['barrel','grip']
};
// Static, localised wear and occlusion before kit tinting. Geometry and its
// vertex colours are shared by the whole roster, never edited while playing.
function finishGear(p,lod){
 const {part,geometry:g}=p,{position,normal,color}=g.attributes,{min,max}=g.boundingBox;
 const crown=part==='crown',wood=part==='barrel'&&p.name.startsWith('wood-');
 if(crown){p.metalness=.12;p.roughness=.27;}
 else if(part==='barrel'){p.metalness=wood?.028:.54;p.roughness=wood?.41:.28;}
 else if(part==='glove'){p.roughness=.61;}
 else if(part==='grip'){p.roughness=.84;}
 else if(part==='palm'||part==='shoe'){p.roughness=.58;}
 else if(!['chest','knee','shin','elbow','shoulder'].includes(part))return;
 const w=1/Math.max(.001,max.x-min.x),h=1/Math.max(.001,max.y-min.y);
 for(let i=0;i<position.count;i++){
  const x=(position.getX(i)-min.x)*w-.5,y=(position.getY(i)-min.y)*h;
  const ny=normal.getY(i),nx=normal.getX(i);
  let shade=1.,warm=0;
  if(crown){
   shade=.89+.17*ny+.16*y-.22*Math.max(0,-ny);
   shade+=.18*Math.max(0,1.-Math.abs(y-.64+nx*.16)*5.);
  }else if(part==='glove'){
   const pocket=Math.max(0,1.-(x*x*6.7+(y-.44)**2*7.));
   shade=1.08+.11*ny-.45*pocket;
   warm=.05*pocket;
  }else if(part==='barrel'){
   const streak=Math.sin(nx*13.+Math.sin(y*3.5)*1.4);
   shade=.94+.135*nx+(wood&&!lod?.077*streak:.0);
   warm=wood?.066*streak:0;
  }else if(part==='grip'||part==='palm'){
   shade=.83+.13*ny+.19*Math.abs(x)+(part==='grip'&&!lod?.105*Math.cos(y*55.+x*4.):0);
  }else if(part==='shoe'){
   shade=.70+.29*Math.min(1,y*3.7)+.13*ny;
  }else shade=.92+.15*ny+.13*Math.abs(nx);
  const bytes=color.array,n=i*4;
  for(let c=0;c<3;c++)bytes[n+c]=Math.min(255,Math.round(bytes[n+c]*(shade+warm*(1-c))));
 }
}
// Use the last presented camera (before animation reposes actors). A band of
// hysteresis avoids reallocating kit tint buffers during a slow tracking shot.
export function distantGear(r,a,wasFar){
 const low=r.qualityBudget?.level===0||globalThis.nightSettings?.graphicsQuality==='low';
 if(low||r.life?.extra?.includes(a))return true;
 const c=r.camera,m=c?.matrixWorldInverse?.elements,h=r.height,p=a.root?.position;
 const fallback=a.role==='fielder'||a.role==='runner';
 if(!m||!p||!h||!a.root.visible)return fallback;
 const depth=-(m[2]*p.x+m[6]*(p.y+.9)-m[10]*p.z+m[14]);
 if(depth<.01)return fallback;
 const projection=c.projectionMatrix.elements;
 if(fallback){
  // The telephoto camera puts out-of-frame fielders very close to the
  // lens. Their shadows don't need the foreground glove and shoe meshes.
  const x=m[0]*p.x+m[4]*(p.y+.9)-m[8]*p.z+m[12];
  const y=m[1]*p.x+m[5]*(p.y+.9)-m[9]*p.z+m[13];
  if(Math.abs(x*projection[0]-depth*projection[8])>depth+1.5*projection[0]||
     Math.abs(y*projection[5]-depth*projection[9])>depth+1.5*projection[5])return true;
 }
 const px=.94*h*projection[5]*a.root.scale.y/depth,high=r.qualityBudget?.level>=2;
 const threshold=fallback?(high?128:170):(high?48:62);
 return px<(wasFar?threshold+23:threshold);
}
function decodePack(name,bytes){
 const view=new DataView(bytes),map=new Map();let i=0;
 while(i<bytes.byteLength){
  const length=view.getUint32(i+8,true);
  if(length<128||length%4||i+length>bytes.byteLength)throw Error('Gear: invalid member');
  const levels=decodeGear(bytes.slice(i,i+length)),id=levels[0][0].name.split('/')[0],kind=id.split('-')[0];
  if(!Object.hasOwn(groups[name],kind)||!catalog[kind].includes(id)||map.has(id))throw Error('Gear: wrong pack');
  for(const [lod,parts] of levels.entries()){
   if(parts.length!==roles[kind].length||!parts.every((p,k)=>p.part===roles[kind][k]&&p.name===id+'/'+p.part+'/'+(lod?'low':'high')))throw Error('Gear: part mismatch');
   for(const part of parts)finishGear(part,lod);
  }
  map.set(id,levels);i+=length;
 }
 if(map.size!==Object.values(groups[name]).reduce((a,b)=>a+b,0))throw Error('Gear: incomplete');
 return map;
}
export async function loadEquipmentPack(name,base=import.meta.url){
 if(!Object.hasOwn(groups,name))throw Error('Gear: unknown group');
 const url=new URL('./assets/match/equipment/'+name+'.pack?v=391',base);
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),4400);
 try{
  const res=await fetch(url,{signal:abort.signal});
  if(!res.ok)throw Error('Gear: missing '+name);
  const b=await res.arrayBuffer();
  const magic=new DataView(b).getUint16(0);
  const bytes=magic===0x1f8b?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b;
  if(bytes.byteLength>1600000)throw Error('Gear: invalid size');
  return decodePack(name,bytes);
 }finally{clearTimeout(timeout);}
}
// One bounded pool per renderer. Only shapes are shared, never player/match state.
export async function prepareGear(r,g){
 const ticket=r._gearTicket=(r._gearTicket||0)+1;
 if(!(g?.regularPlay||g?.mode==='pennant')||g.derby||g.realBoard||g.variety||globalThis.NIGHTBALL_EQUIPMENT===false){r.matchGear=null;return;}
 const cache=r._gearPool??=new Map(),use=['battery','lineup','common','defense',g.variantRules?.metalBat?'alloy':'wood'];
 const staged=new Map(),failed=[];
 const requests=use.map(async name=>{
  if(!cache.has(name))cache.set(name,loadEquipmentPack(name));
  try{
   const pack=await cache.get(name);
   for(const [id,models] of pack)staged.set(id,models);
  }catch{failed.push(name);cache.delete(name);}
 });
 // Never delay play for slow or unavailable extras; late models stay cached for next match only.
 let timer,done=false;
 const budget=Promise.resolve(r.parkReady).catch(()=>{}).then(()=>done?undefined:new Promise(resolve=>{timer=setTimeout(resolve,550);}));
 await Promise.race([Promise.all(requests),budget]);done=true;
 clearTimeout(timer);if(ticket!==r._gearTicket)return;
 r.matchGear={models:new Map(staged),failed:failed.slice(),ticket};
}
export function chooseGear(profile,kind,slot=kind){
 const eq=profile?.equipment||{},given=eq[slot]??eq[kind],list=catalog[kind];
 if(given===false||given==='none')return null;
 if(list.includes(given))return given;
 return list[visualSeed('atelier-01:'+kind+':'+(profile?.id??profile?.no??0))%list.length];
}
function reference(r,a){
 const legacy={
  glove:a.glove.children.slice(),bat:a.bat.children.slice(),
  helmet:a.head.children.filter(c=>['batting-helmet','visor','helmet-ear-cover'].includes(c.name)),
  mask:a.head.children.filter(c=>c.material&&c.material===r.materials.get('catcherCage')),
  armour:[...a.body.children,...a.root.children].filter(c=>c.material&&c.material===a.gearMat),
  batting:a.hands.flatMap(h=>h.children.filter(c=>c.isMesh&&!c.name)),
  cleat:a.feet.flatMap(f=>f.children.filter(c=>c.isMesh&&!c.name))
 };
 return {legacy,slots:new Map(),hidden:new Map(),swaps:new Map(),knee:[],enabled:false};
}
function restore(a,s){
 for(const o of s.slots.values())o.visible=false;
 for(const [o,vis] of s.hidden){
  // Character switches have their own visibility masks, but always retain the original bat/glove.
  if(!humanRig(a)&&!s.legacy.bat.includes(o)&&!s.legacy.glove.includes(o))continue;
  o.visible=o.name==='helmet-ear-cover'?o.userData.side===(a.styleHand==='L'?1:-1):vis;
 }
 for(const [o,before] of s.swaps){
  o.geometry=before.geo;
  if(o.material===before.applied)o.material=before.mat;
 }
 s.swaps.clear();s.hidden.clear();s.glove=null;s.barrel=null;s.knee.length=0;s.enabled=false;
}
function colors(part,palette){
 const source=part.geometry.attributes.color;
 const attr=source.clone(),data=attr.array;
 for(const [start,end,id] of part.tints){
  const {base,tint}=palette[id]||palette[1];
  for(let c=0;c<3;c++){
   const ratio=tint[c]/Math.max(.003,base[c]);
   for(let n=start;n<end;n++){
    const i=4*n+c;data[i]=Math.min(255,Math.round(data[i]*ratio));
   }
  }
 }
 return attr;
}
const tint=(tint,base)=>({tint:new T.Color(tint).toArray(),base:new T.Color(base).toArray()});
function material(r,part){
 const lit=part.part==='lenses',wood=part.name.startsWith('wood-')&&part.part==='barrel',leather=part.part==='glove'||part.part==='palm'||part.part==='shoe';
 const key=[part.metalness,part.roughness,lit,wood,leather,!!part.geometry.attributes.uv].join(':');
 const bank=r._gearMaterials??=new Map();
 if(!bank.has(key)){
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:part.metalness,roughness:part.roughness});
  if(lit){mat.transparent=true;mat.side=T.DoubleSide;mat.forceSinglePass=true;mat.opacity=.22;mat.depthWrite=false;}
  if(part.geometry.attributes.uv&&r.finishMaps&&(wood||leather)){
   mat.bumpMap=wood?r.finishMaps.wood:r.finishMaps.leather;mat.bumpScale=wood?.004:.006;
  }
  if(part.geometry.attributes.uv&&leather)mat.map=threadMap(r);
  bank.set(key,mat);
 }
 return bank.get(key);
}
function threadMap(r){
 if(r._gearThread)return r._gearThread;
 // White means neutral. Two inset saddle-stitch rows, interleaved with a fine dimple grain.
 const w=512,pixels=new Uint8Array(w*w*4);
 for(let j=0;j<w;j++)for(let i=0;i<w;i++){
  const d=Math.min(Math.abs(i-123),Math.abs(i-133),Math.abs(i-379),Math.abs(i-389)),off=(i+w*j)*4;
  const shade=(d<=1.7&&j%19<12)?159:d<3?219:247+((i*9+j*7+(i^j)*3)&7);
  pixels[off]=pixels[off+1]=pixels[off+2]=shade;pixels[off+3]=255;
 }
 const map=r._gearThread=new T.DataTexture(pixels,w,w);map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;return map;
}
const handL=a=>(a.batHand||a.styleHand)==='L';
export function syncGear(r,a,g,profile){
 if(!a||a.simpleVariety)return;
 const bank=r.matchGear,allowed=bank&&(g?.regularPlay||g?.mode==='pennant')&&!g.variety&&!g.realBoard&&!g.derby&&humanRig(a)&&globalThis.NIGHTBALL_EQUIPMENT!==false;
 if(!allowed){if(a._gear?.enabled)restore(a,a._gear);return;}
 const s=a._gear??=reference(r,a),role=a.role,bat=role==='batter',run=role==='runner',catcher=role==='catcher',pid=profile?.id??a.profileId??a.no;
 const far=distantGear(r,a,s.far);
 const left=bat?(g.battingHand||profile?.hand)==='L':run?profile?.hand==='L':role==='pitcher'?(g.pitch?.throwHand||profile?.hand)==='L':profile?.throwHand==='L';
 const id=role==='fielder'?r.fielders?.indexOf(a):-1;
 const pos=id>=0?(g.field?.fielders?.[id]?.name||g.defensiveFieldPositions?.[id]?.[0]||['P','C','1B','2B','SS','3B','LF','CF','RF'][id]):profile?.pos;
 if(s.enabled&&s.key===a.styleKey&&s.owner===bank&&s.left===left&&s.pos===pos&&s.far===far&&s.eq===profile?.equipment&&s.alloy===!!g.variantRules?.metalBat)return;
 resources(()=>{
  if(s.enabled)restore(a,s);
  Object.assign(s,{key:a.styleKey,owner:bank,left,pos,far,eq:profile?.equipment,enabled:true,alloy:!!g.variantRules?.metalBat});
  const eq=profile?.equipment||{},kit=a.capMat.color,trim=tint(a.accentMat.color,0xebaa38),visor=tint(a.visorMat.color,0x3a567a);
  const general=tint(kit,0x32496b);
  function lookup(kind,slot){
   const id=chooseGear(profile,kind,slot);
   return id?bank.models.get(id)?.[far?1:0]:undefined;
  }
  function hide(key){for(const o of s.legacy[key]){s.hidden.set(o,o.visible);o.visible=false;}}
  function make(slot,part,parent,paint=general,swap=false){
   const mat=material(r,part);
   let o;
   if(swap){
    o=parent;
    s.swaps.set(o,{geo:o.geometry,mat:o.material,applied:mat});
   }else{
    o=s.slots.get(slot);
    if(!o){o=new T.Mesh(part.geometry,mat);o.castShadow=slot==='barrel'||slot==='crown';o.receiveShadow=true;s.slots.set(slot,o);}
    if(o.parent!==parent)parent.add(o);
    o.name=part.name;o.visible=true;o.scale.set(1,1,1);o.rotation.set(0,0,0);
   }
   const shared=part.geometry;shared.name=part.name;
   let geometry=shared;
   if(part.tints.length){
    // At most two entries per slot, not one per camera cut. Changing a
    // palette replaces that slot's tint, never a teammate's shared shape.
    const levels=o._tintLevels??=[null,null],index=far?1:0;
    const colorKey=paint.tint.join(',')+'|'+trim.tint.join(',')+'|'+visor.tint.join(',');
    const entry=levels[index];
    if(entry?.part===part&&entry.colorKey===colorKey)geometry=entry.geometry;
    else{
     entry?.geometry.dispose();
     geometry=new T.BufferGeometry();geometry.name=part.name;
     geometry.index=shared.index;
     for(const attr of Object.keys(shared.attributes))geometry.setAttribute(attr,shared.attributes[attr]);
     geometry.setAttribute('color',colors(part,{1:paint,2:trim,3:visor}));
     geometry.boundingBox=shared.boundingBox;geometry.boundingSphere=shared.boundingSphere;
     levels[index]={part,colorKey,geometry};
    }
   }
   o.geometry=geometry;o.material=mat;
   return o;
  }
  const boot=lookup('cleat','cleats');
  if(boot){hide('cleat');for(const f of a.feet)make('shoe',boot[0],f,general,true);}
  if(!bat&&!run){
   const kind=catcher||pos==='C'?'catcher':role==='pitcher'||pos==='P'?'pitcher':pos==='1B'?'first':['LF','CF','RF'].includes(pos)?'outfield':'infield';
   const glove=lookup(kind,'glove');
   if(glove){
    hide('glove');
    s.glove=make('glove',glove[0],a.glove,tint(eq.gloveColor??a.polishIdentity?.glove??0xab6c42,0xab6c42));
    s.glove.scale.x=left?-1:1;
   }
  }
  if(bat||run||catcher){
   const crown=lookup('helmet');
   if(crown){hide('helmet');const o=make('crown',crown[0],a.head);o.scale.x=left?-1:1;}
  }
  if(bat){
   const materialClass=s.alloy?'alloy':'wood';
   const pair=lookup(materialClass,'bat');
   if(pair){
    hide('bat');
    s.barrel=make('barrel',pair[0],a.bat,tint(eq.batColor??(s.alloy?0xb7c5d9:a.polishIdentity?.bat??0xe8c795),s.alloy?0xb7c5d9:0xe8c795));
    make('grip',pair[1],a.bat);
   }
   const palms=lookup('batting','battingGloves');
   if(palms){hide('batting');for(const hand of a.hands)make('palm',palms[0],hand,general,true);}
   const elbow=lookup('elbow','elbowGuard'),shin=lookup('shin','shinGuard');
   if(elbow&&a.elbowGuard)make('elbow',elbow[0],a.elbowGuard,general,true);
   if(shin&&a.shins?.length)s.knee.push(make('shin',shin[0],a.shins[left?1:0]));
  }
  if(catcher){
   const mask=lookup('mask');
   if(mask){hide('mask');make('mask',mask[0],a.head);}
   const plates=lookup('armour');
   if(plates){
    hide('armour');make('chest',plates[0],a.body);
    for(const k of [0,1]){
     make('shoulder'+k,plates[1],a.arms[k]);
     s.knee.push(make('kneecap'+k,plates[2],a.shins[k]),make('shinguard'+k,plates[3],a.shins[k]));
    }
   }
  }
  if(!catcher&&(eq.sunglasses??(role==='fielder'&&visualSeed('shade:'+pid)%4===0))){
   const shades=lookup('shades','sunglasses');
   if(shades){make('frame',shades[0],a.head);make('lenses',shades[1],a.head);}
  }
  poseGear(a);
 });
}
const forward=new T.Vector3(),temp=new T.Quaternion();
export function poseGear(a){
 const s=a._gear;if(!s?.enabled)return;
 if(s.glove){
  const fold=Math.max(0,Math.min(1,(1-a.glove.scale.x)/.3)),sign=s.left?-1:1;
  s.glove.rotation.set(.17+.11*fold,-sign*(.25+.49*fold),sign*(.08-.18*fold));
 }
 if(a.role==='batter'&&s.knee.length){
  const leg=a.shins[handL(a)?1:0],guard=s.knee[0];if(leg!==guard.parent)leg.add(guard);
  const crown=s.slots.get('crown');if(crown)crown.scale.x=handL(a)?-1:1;
 }
 for(const pad of s.knee){
  // Rotate about the long axis only. The original rig remains in charge of both joints.
  forward.set(0,0,1).applyQuaternion(temp.copy(pad.parent.quaternion).invert());
  if(Math.abs(forward.x)+Math.abs(forward.z)>.0001)pad.rotation.y=Math.atan2(forward.x,forward.z);
 }
}
export function brokenGear(a){
 const barrel=a._gear?.barrel;
 return barrel?[barrel]:a._gear?.legacy?.bat.slice(0,2)||a.bat.children.slice(0,2);
}
