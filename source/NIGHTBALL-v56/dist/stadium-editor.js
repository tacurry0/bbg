/* Custom stadium editor (v107): user-built parks stored in localStorage.
   A custom park is a plain park object in the exact shape NightPlayers.parks
   already uses, so NightPlayers.wallDistance / fenceHeight, the 2D renderer
   (which samples wallDistance) and the 3D wall builder (which also samples
   wallDistance / fenceHeight) all consume it unchanged. The generic 3D
   stands/board come from a fixed template below; only the fence geometry
   follows the custom dimensions. */
(()=>{
'use strict';
const KEY='nightball.customParks';
// Clamp ranges keep every custom park inside the envelope the engine and
// renderers already handle: the smallest built-in park is the 70 m school
// yard and the deepest built-in centre field is 125 m (Jamsil), while the
// tallest built-in wall is 5 m (Yokohama). The ranges below stay near that
// envelope while still allowing clearly shallow / deep custom parks.
const DISTANCES=['left','leftGap','leftCenter','leftDeep','center','rightDeep','rightCenter','rightGap','right'];
const HEIGHTS=Array.from({length:9},(_,i)=>'height'+i);
const LIMITS={left:[55,160],leftGap:[55,180],leftCenter:[60,180],leftDeep:[60,200],center:[70,200],rightDeep:[60,200],rightCenter:[60,180],rightGap:[55,180],right:[55,160],wallHeight:[.5,25],foulWidth:[5,35],trackWidth:[0,12],infieldSize:[24,45],bounce:[.55,1.45],roll:[.5,1.5],wallRebound:[.05,.85],standRows:[3,45],standSlope:[10,38],crowd:[0,100],roofHeight:[30,100],boardWidth:[8,60],boardHeight:[4,24],boardElevation:[4,35],lightCount:[0,8],lightHeight:[15,60],dugoutOffset:[5,30],dugoutSize:[6,20],eyeWidth:[4,40],eyeHeight:[1,15],windSpeed:[0,15],windDirection:[0,359]};
for(const k of HEIGHTS)LIMITS[k]=LIMITS.wallHeight;
const OPTIONS={fieldArt:['standard','mochi-face','mochi-logos','mie-face','mie-logos','momonga-face','momonga-logos','yosi-face','yosi-logos'],fenceShape:['curve','straight'],surface:['grass','artificial','dirt'],infield:['grass','dirt','cutouts'],mow:['stripes','checker','diagonal','plain'],venue:['outdoor','dome','retractable','school'],standLayout:['full','outfield','infield','left','right','none'],roofShape:['arch','gable','barrel'],roofOpen:['open','closed'],boardPosition:['left','center','right'],boardStyle:['digital','classic'],lightLayout:['around','outfield','corners'],bullpen:['outside','inside','none'],daylight:['auto','day','night'],weather:['random','clear','cloudy','rain'],windMode:['random','fixed']};
const COLORS={turfColor:'#5d8a4a',clayColor:'#c28770',trackColor:'#9e5d4a',wallColor:'#264f54',railColor:'#e5c568',seatColor:'#325e71',roofColor:'#9eafbf',dugoutColor:'#264f54',eyeColor:'#132924',adColor:'#24414c'};
const DEFAULTS={fieldArt:'standard',left:100,leftCenter:110,center:120,rightCenter:110,right:100,wallHeight:2.8,foulWidth:18,trackWidth:3.5,infieldSize:38,bounce:1,roll:1,wallRebound:.25,standRows:18,standSlope:24,crowd:65,roofHeight:62,boardWidth:33,boardHeight:12,boardElevation:16,lightCount:6,lightHeight:32,dugoutOffset:12,dugoutSize:12,eyeWidth:18,eyeHeight:5,windSpeed:0,windDirection:0,fenceShape:'curve',surface:'grass',infield:'grass',mow:'stripes',venue:'outdoor',standLayout:'full',roofShape:'arch',roofOpen:'open',boardPosition:'center',boardStyle:'digital',lightLayout:'outfield',bullpen:'outside',daylight:'auto',weather:'random',windMode:'random',adText:'NIGHTBALL',...COLORS};
// Each mascot’s pair of built-in parks shares the same fair/foul geometry.
const MOCHI_FACE_ID='custom-mochinyami-face',MOCHI_LIONS_ID='custom-mochinyami-lions';
const MIE_FACE_ID='custom-miichan-face',MIE_LOGOS_ID='custom-miichan-logos';
const MOMONGA_FACE_ID='custom-momonga-face',MOMONGA_LOGOS_ID='custom-momonga-logos';
const YOSI_FACE_ID='custom-yosistamp-face',YOSI_LOGOS_ID='custom-yosistamp-logos',YOSI_LOGO='./assets/clubs/yosistamp.svg',YOSI_FACE_ART='./assets/parks/yosistamp-face-turf.svg';
const MOMONGA_LOGO='./assets/clubs/momonga.png',MOMONGA_FACE_ART='./assets/parks/momonga-face-turf.svg';
const MIE_LOGO='./assets/clubs/miichan.svg',MIE_FACE_ART='./assets/parks/miichan-face-turf.svg';
const MOCHI_LOGO='./assets/clubs/mochi-lions.svg',MOCHI_FACE_ART='./assets/parks/mochi-face-turf.svg';
const MOCHI={left:98,leftGap:114,leftCenter:138,leftDeep:116,center:120,rightDeep:116,rightCenter:138,rightGap:114,right:98,
 detailShape:true,fenceShape:'straight',wallHeight:3,foulWidth:28,trackWidth:2.2,standRows:24,standSlope:23,crowd:100,
 venue:'outdoor',standLayout:'full',surface:'artificial',railColor:'#e7edf6',seatColor:'#245da3',dugoutColor:'#144982',adColor:'#1259ab',
 boardWidth:39,boardHeight:15,boardElevation:16,lightCount:6,lightHeight:35,eyeWidth:18,eyeHeight:5,
 adText:'MOCHINYAMI LIONS',bullpen:'outside',dugoutOffset:17,dugoutSize:16,clayColor:'#bc936e'};
// Rounded, wide ears with an almost horizontal crown, unlike Mochinyami's sharper ears.
const MIE={...MOCHI,leftGap:119,leftCenter:145,leftDeep:124,center:117,rightDeep:124,rightCenter:145,rightGap:119,
 railColor:'#fff4fa',seatColor:'#e5a8c3',dugoutColor:'#af648a',adColor:'#925778',adText:'MAINICHI MIICHAN',clayColor:'#bd937f'};
// Broad rounded ears and a slightly higher right ear silhouette for the tail.
const MOMONGA={...MOCHI,leftGap:125,leftCenter:145,leftDeep:127,center:116,rightDeep:130,rightCenter:152,rightGap:130,
 standRows:30,standSlope:26,railColor:'#d7ecf5',seatColor:'#6cabc8',dugoutColor:'#427e9c',adColor:'#376f8c',adText:'MOMONGA STADIUM',clayColor:'#9b785f'};
const YOSI={...MIE,leftGap:118,leftCenter:150,leftDeep:125,center:117,rightDeep:125,rightCenter:150,rightGap:118,seatColor:'#e3b8ca',wallColor:'#b6819d',railColor:'#fff8fb',adColor:'#b6819d',dugoutColor:'#c98ba9',adText:'YOSISTAMP STADIUM'};
const PRESETS=[
 {id:YOSI_FACE_ID,...YOSI,name:'ヨッシースタンプスタジアム FACE',fieldArt:'yosi-face',infield:'cutouts',mow:'plain',turfColor:'#fffefd',trackColor:'#e6bccd'},
 {id:YOSI_LOGOS_ID,...YOSI,name:'ヨッシースタンプスタジアム LOGOS',fieldArt:'yosi-logos',infield:'grass',mow:'stripes',turfColor:'#4a8a52',trackColor:'#e6bccd'},
 {id:MOCHI_FACE_ID,...MOCHI,name:'もちにゃみスタジアム FACE',fieldArt:'mochi-face',infield:'cutouts',mow:'plain',turfColor:'#fffdf9',trackColor:'#a19d91',wallColor:'#14171c'},
 {id:MOCHI_LIONS_ID,...MOCHI,name:'もちにゃみスタジアム LIONS',fieldArt:'mochi-logos',infield:'grass',mow:'stripes',turfColor:'#4a8a52',trackColor:'#a38866',wallColor:'#1259ab'},
 {id:MIE_FACE_ID,...MIE,name:'まいにちみーちゃんスタジアム FACE',fieldArt:'mie-face',infield:'cutouts',mow:'plain',turfColor:'#fffdfd',trackColor:'#ecaac7',wallColor:'#b16f95'},
 {id:MIE_LOGOS_ID,...MIE,name:'まいにちみーちゃんスタジアム LOGOS',fieldArt:'mie-logos',infield:'grass',mow:'stripes',turfColor:'#4a8a52',trackColor:'#d3aebf',wallColor:'#b16f95'},
 {id:MOMONGA_FACE_ID,...MOMONGA,name:'モモンガスタジアム FACE',fieldArt:'momonga-face',infield:'cutouts',mow:'plain',turfColor:'#d2d9da',trackColor:'#91b8c9',wallColor:'#376f8c'},
 {id:MOMONGA_LOGOS_ID,...MOMONGA,name:'モモンガスタジアム LOGOS',fieldArt:'momonga-logos',infield:'grass',mow:'stripes',turfColor:'#376f43',trackColor:'#91b8c9',wallColor:'#376f8c'}
];
const mie=p=>['mie-face','mie-logos'].includes(p?.customSpec?.fieldArt);
const momonga=p=>['momonga-face','momonga-logos'].includes(p?.customSpec?.fieldArt);
const yosi=p=>['yosi-face','yosi-logos'].includes(p?.customSpec?.fieldArt);
const mochi=p=>yosi(p)||momonga(p)||['mochi-face','mochi-logos','mie-face','mie-logos'].includes(p?.customSpec?.fieldArt);
const faceArt=p=>['mochi-face','mie-face','momonga-face','yosi-face'].includes(p?.customSpec?.fieldArt);
const logoFor=p=>yosi(p)?YOSI_LOGO:momonga(p)?MOMONGA_LOGO:mie(p)?MIE_LOGO:MOCHI_LOGO;
const faceFor=p=>yosi(p)?YOSI_FACE_ART:momonga(p)?MOMONGA_FACE_ART:mie(p)?MIE_FACE_ART:MOCHI_FACE_ART;
const isPreset=id=>PRESETS.some(p=>p.id===id);
// Radii at nine fair angles. Preserve the original mascot outlines; Momonga
// uses denser, monotone cubic samples for a softer rounded ear silhouette.
function mochiAnchors(s){
 const base=DISTANCES.map(k=>s[k]),at=(i,t)=>{const a=base[i],b=base[i+1],step=Math.PI/16;return a*b*Math.sin(step)/(b*Math.sin(step*(1-t))+a*Math.sin(step*t));};
 const out=[];
 if(s.fieldArt.startsWith('momonga-')){
  const slopes=base.map((r,i)=>{
   const a=i?r-base[i-1]:base[1]-r,b=i===8?r-base[7]:base[i+1]-r;
   return a*b>0?2*a*b/(a+b):0;
  });
  for(let i=0;i<8;i++)for(let j=0;j<12;j++){
   const t=j/12,t2=t*t,t3=t2*t;
   out.push(base[i]*(2*t3-3*t2+1)+base[i+1]*(-2*t3+3*t2)+slopes[i]*(t3-2*t2+t)+slopes[i+1]*(t3-t2));
  }
  return [...out,base[8]];
 }
 for(let i=0;i<8;i++)for(let j=0;j<4;j++){const t=j/4;
  out.push((s.fieldArt.startsWith('mie-')||s.fieldArt.startsWith('yosi-')||i===3||i===4)?base[i]+(base[i+1]-base[i])*(3*t*t-2*t*t*t):at(i,t));}
 return [...out,base[8]];
}
// Foul-territory cheeks and the backstop form a rounded face, not a wedge.
// Radius is measured from home. The first point is the ACTUAL foul pole.
const foulAnchors=new WeakMap();
function mochiFoulAnchors(p,side){
 const cached=foulAnchors.get(p)?.[side];if(cached)return cached;
 const pole=side<0?p.left:p.right,w=p.foulWidth;
 const base=[[45,pole],[55,110*pole/98],[65,117*pole/98],[80,107*(.75*pole/98+.25*w/28)],
 [95,88*(.5*pole/98+.5*w/28)],[110,65*(.30*pole/98+.70*w/28)],[130,42*(.12*pole/98+.88*w/28)],[150,30*w/28],[170,28.3*w/28],[180,w]].map(([a,r])=>[a*Math.PI/180,r]);
 const slopes=base.map(([a,r],i)=>{if(i===base.length-1)return 0;if(i===0)return (base[1][1]-r)/(base[1][0]-a);const before=(r-base[i-1][1])/(a-base[i-1][0]),after=(base[i+1][1]-r)/(base[i+1][0]-a);return before*after>0?2*before*after/(before+after):0;});
 const anchors=base.flatMap(([a,r],i)=>{if(i===base.length-1)return [[a,r]];const [b,q]=base[i+1],d=b-a;return Array.from({length:4},(_,j)=>{const u=j/4,u2=u*u,u3=u2*u;return [a+d*u,r*(2*u3-3*u2+1)+q*(-2*u3+3*u2)+d*(slopes[i]*(u3-2*u2+u)+slopes[i+1]*(u3-u2))];});});
 const cache=foulAnchors.get(p)||{};cache[side]=anchors;foulAnchors.set(p,cache);return anchors;
}
function boundary(p,a){
 if(!mochi(p)||Math.abs(a)<=Math.PI/4)return NightPlayers.wallDistance(p,a);
 const anchors=mochiFoulAnchors(p,Math.sign(a)),angle=Math.min(Math.PI,Math.abs(a));
 let i=anchors.findIndex((q,i)=>i>0&&angle<=q[0]);if(i<0)i=anchors.length-1;
 const [a0,r0]=anchors[i-1],[a1,r1]=anchors[i],step=a1-a0,t=angle-a0;
 return r0*r1*Math.sin(step)/(r1*Math.sin(step-t)+r0*Math.sin(t));
}
function point(p,a){const r=boundary(p,a);return [Math.sin(a)*r,Math.cos(a)*r];}
function fairOutline(p){return Array.from({length:97},(_,i)=>point(p,-Math.PI/4+i*Math.PI/192));}
function foulOutline(p){
 // Preserve each corner of the actual foul boundary and sample straight
 // edges consistently with the radial collision test.
 const angles=[...mochiFoulAnchors(p,1).map(x=>x[0]),...mochiFoulAnchors(p,-1).slice(0,-1).reverse().map(x=>2*Math.PI-x[0])];
 return angles.map(a=>point(p,a>Math.PI?a-2*Math.PI:a));
}
function outline(p){return [...fairOutline(p),...foulOutline(p).slice(1,-1)];}
const layouts=new WeakMap();
function artLayout(p){
 if(layouts.has(p))return layouts.get(p);
 const pts=outline(p),xs=pts.map(q=>q[0]),zs=pts.map(q=>q[1]);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),width=maxX-minX,height=maxZ-minZ;
 const decals=faceArt(p)?[{src:faceFor(p),x:minX,z:maxZ,w:width,h:height}]:
 [-1,1].map(sign=>{const a=sign*Math.PI/8,r=NightPlayers.wallDistance(p,a)*.73,size=Math.min(27,r*.27);return {src:logoFor(p),x:Math.sin(a)*r-size/2,z:Math.cos(a)*r+size/2,w:size,h:size};});
 if(!faceArt(p)){const size=Math.min(16,p.foulWidth*.7);decals.push({src:logoFor(p),x:-size/2,z:-p.foulWidth*.50+size/2,w:size,h:size});}
 const layout={minX,maxX,minZ,maxZ,width,height,decals};layouts.set(p,layout);return layout;
}
const images=new Map();
function artImage(src,ready){
 if(typeof Image!=='function')return null;
 let item=images.get(src);if(!item){const img=new Image();item={img,callbacks:new Set()};images.set(src,item);img.onload=()=>{for(const cb of item.callbacks)cb();item.callbacks.clear();};img.onerror=()=>item.callbacks.clear();img.src=src;}
 if(item.img.complete&&item.img.naturalWidth)return item.img;
 if(ready)item.callbacks.add(ready);return null;
}
function paintArt(c,p,project,ready){
 for(const d of artLayout(p).decals){const img=artImage(d.src,ready);if(img){const a=project(d.x,d.z),b=project(d.x+d.w,d.z-d.h);c.drawImage(img,a.x,a.y,b.x-a.x,b.y-a.y);}}
}
const num=(value,fallback)=>value!==null&&value!==''&&Number.isFinite(Number(value))?Number(value):fallback;
function clampSpec(spec={}){
 const out={...DEFAULTS};
 for(const [field,[lo,hi]] of Object.entries(LIMITS)){
  const i=DISTANCES.indexOf(field),fallback=DEFAULTS[field]??(HEIGHTS.includes(field)?num(spec.wallHeight,2.8):i%2?(num(spec[DISTANCES[i-1]],DEFAULTS[DISTANCES[i-1]])+num(spec[DISTANCES[i+1]],DEFAULTS[DISTANCES[i+1]]))/2:110);
  out[field]=Math.round(Math.max(lo,Math.min(hi,num(spec[field],fallback)))*100)/100;
 }
 out.lightCount=Math.round(out.lightCount/2)*2;
 for(const k of ['standRows','crowd','windDirection'])out[k]=Math.round(out[k]);
 for(const [k,values] of Object.entries(OPTIONS))if(values.includes(spec[k]))out[k]=spec[k];
 for(const k of Object.keys(COLORS))if(/^#[0-9a-f]{6}$/i.test(spec[k]))out[k]=spec[k].toLowerCase();
 const clean=(v,n)=>String(v??'').replace(/[<>&"']/g,'').trim().slice(0,n);
 out.name=clean(spec.name,40)||'マイスタジアム';out.adText=clean(spec.adText??DEFAULTS.adText,40);
 out.detailShape=out.fieldArt!=='standard'||spec.detailShape===true||(spec.detailShape!==false&&DISTANCES.some((k,i)=>i%2&&spec[k]!=null));
 if(out.fieldArt!=='standard')out.fenceShape='straight';
 if(!out.detailShape&&typeof NightPlayers!=='undefined')for(let i=1;i<9;i+=2)out[DISTANCES[i]]=Math.round(NightPlayers.wallDistance({...out,straightFence:out.fenceShape==='straight'},-Math.PI/4+i*Math.PI/16)*100)/100;
 if(spec.ultra!=null)out.ultra=globalThis.NightStadiumData?globalThis.NightStadiumData.meta(spec.ultra):JSON.parse(JSON.stringify(spec.ultra));
 return out;
}
function makePark(spec,id){
 const s=clampSpec(spec),hex=k=>parseInt(s[k].slice(1),16),feet=m=>Math.round(m*3.28084);
 const indoor=s.venue==='dome'||s.venue==='retractable'&&s.roofOpen==='closed',school=s.venue==='school';
 const p={id:String(id),custom:true,preset:isPreset(id),customSpec:s,alleysVerified:true,name:s.name,left:s.left,leftCenter:s.leftCenter,center:s.center,rightCenter:s.rightCenter,right:s.right,corner:Math.min(s.left,s.right),wallHeight:s.wallHeight,
  leftFeet:feet(s.left),centerFeet:feet(s.center),rightFeet:feet(s.right),fenceAnchors:s.detailShape?DISTANCES.map(k=>s[k]):null,heightAnchors:HEIGHTS.map(k=>s[k]),straightFence:s.fenceShape==='straight',foulWidth:s.foulWidth,
  theme:indoor?'dome':school?'school-yard':'night',school,daylight:s.daylight==='day',wind:0,turf:hex(s.surface==='dirt'?'clayColor':'turfColor'),clay:hex('clayColor'),track:hex('trackColor'),foulTrack:hex('trackColor'),trackWidth:s.trackWidth,mowing:[s.mow==='diagonal'?1:.5,s.mow==='plain'?0:1],seats:hex('seatColor'),wall:hex('wallColor'),rail:hex('railColor'),infield:s.infield,cutouts:s.infield==='cutouts',stands:[],board:[0,s.boardElevation,s.center+8,s.boardWidth,s.boardHeight]};
 if(mochi(p)){p.fenceAnchors=mochiAnchors(s);p.straightFence=true;p.capacity=30000;}
 if(indoor){p.roofHeight=s.roofHeight;p.roofProfile={style:s.roofShape,radiusX:Math.max(...DISTANCES.map(k=>s[k]))+s.standRows+18,radiusZ:Math.max(...DISTANCES.map(k=>s[k]))+s.standRows+18,edge:s.roofHeight*.58,height:s.roofHeight};}
 return p;
}
function fromPark(p){
 if(p.customSpec)return {...p.customSpec};
 const spec={name:p.name,left:p.left,leftCenter:p.leftCenter,center:p.center,rightCenter:p.rightCenter,right:p.right,wallHeight:p.wallHeight??2.8,venue:p.roofHeight?'dome':p.school?'school':'outdoor',roofHeight:p.roofHeight??62,fenceShape:p.straightFence?'straight':'curve',roofShape:p.roofProfile?.style??'arch',infield:p.cutouts?'cutouts':p.infield??'grass',trackWidth:p.trackWidth,boardWidth:p.board?.[3],boardHeight:p.board?.[4],boardElevation:p.board?.[1],standLayout:p.stands?.length?'full':'none'};
 for(const [k,v] of Object.entries({turfColor:p.turf,clayColor:p.clay,trackColor:p.track,wallColor:p.wall,railColor:p.rail,seatColor:p.seats}))if(Number.isFinite(v))spec[k]='#'+v.toString(16).padStart(6,'0');
 HEIGHTS.forEach((k,i)=>{spec[k]=NightPlayers.fenceHeight(p,-Math.PI/4+i*Math.PI/16);});
 return clampSpec(spec);
}
function storageOr(storage){
 if(storage)return storage;
 try{return typeof localStorage!=='undefined'?localStorage:null;}catch{return null;}
}
function loadSpecs(storage){
 const store=storageOr(storage);if(!store)return [];
 try{const raw=JSON.parse(store.getItem(KEY)||'[]');return Array.isArray(raw)?raw.filter(s=>s&&typeof s==='object'&&s.id):[];}catch{return [];}
}
function saveSpecs(specs,storage){
 const store=storageOr(storage);if(!store)return false;
 try{store.setItem(KEY,JSON.stringify(specs));return true;}catch{return false;}
}
// (Re)register every stored custom park in NightPlayers.parks. Existing
// custom entries are replaced in place so a game or renderer holding the
// parks array sees the edited dimensions under the same id.
function effectiveSpecs(storage){
 const merged=new Map(PRESETS.map(s=>[s.id,s]));
 for(const s of loadSpecs(storage)){
  // A damaged or newer item must neither hide other parks nor replace a
  // built-in park. Leave the raw library intact for a later recovery.
  try{globalThis.NightStadiumData?.savedShape(s);clampSpec(s);}catch{continue;}
  if(String(s.id).startsWith('custom-'))merged.set(s.id,s);
 }
 return [...merged.values()];
}
function editableSpecs(storage){
 const D=globalThis.NightStadiumData;
 return D?D.records(storage):loadSpecs(storage);
}
function register(storage){
 if(typeof NightPlayers==='undefined'||!Array.isArray(NightPlayers.parks))return [];
 const specs=effectiveSpecs(storage),parks=specs.map(s=>makePark(s,s.id)),ids=new Set(parks.map(p=>p.id));
 for(let i=NightPlayers.parks.length-1;i>=0;i--)if(NightPlayers.parks[i].custom&&!ids.has(NightPlayers.parks[i].id))NightPlayers.parks.splice(i,1);
 for(const park of parks){const at=NightPlayers.parks.findIndex(p=>p.id===park.id);if(at>=0)NightPlayers.parks[at]=park;else NightPlayers.parks.push(park);}
 return parks;
}
function upsert(spec,storage){
 let specs;try{specs=editableSpecs(storage);}catch{return null;}
 const id=spec.id&&String(spec.id).startsWith('custom-')?String(spec.id):'custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 let clean;try{clean={id,...clampSpec(spec)};globalThis.NightStadiumData?.savedShape(clean);}catch{return null;}
 const at=specs.findIndex(s=>s.id===id);if(at>=0)specs[at]=clean;else specs.push(clean);
 if(!saveSpecs(specs,storage))return null;
 register(storage);
 return makePark(clean,id);
}
function remove(id,storage){
 let specs;try{specs=editableSpecs(storage).filter(s=>s.id!==id);}catch{return null;}
 if(!saveSpecs(specs,storage))return null;
 register(storage);
 return specs;
}
const api={KEY,LIMITS,OPTIONS,COLORS,DEFAULTS,DISTANCES,HEIGHTS,MOCHI_FACE_ID,MOCHI_LIONS_ID,MOCHI_LOGO,MOCHI_FACE_ART,MIE_FACE_ID,MIE_LOGOS_ID,MIE_LOGO,MIE_FACE_ART,MOMONGA_FACE_ID,MOMONGA_LOGOS_ID,MOMONGA_LOGO,MOMONGA_FACE_ART,YOSI_FACE_ID,YOSI_LOGOS_ID,YOSI_LOGO,YOSI_FACE_ART,yosi,momonga,mie,mochi,faceArt,logoFor,isPreset,mochiAnchors,boundary,fairOutline,foulOutline,outline,artLayout,artImage,paintArt,effectiveSpecs,clampSpec,makePark,fromPark,loadSpecs,saveSpecs,register,upsert,remove,
 templateSpec:id=>clampSpec(PRESETS.find(s=>s.id===id)),
 list:storage=>effectiveSpecs(storage).map(s=>makePark(s,s.id))};
if(typeof window!=='undefined')window.NightStadium=api;
if(typeof globalThis!=='undefined')globalThis.NightStadium=api;
register();
})();
