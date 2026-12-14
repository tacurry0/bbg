/* NIGHTBALL | Stadium workshop. All changes are pure transforms of a v396
   stadium spec, never of a registered park. Final play geometry is always
   stored at the top level; meta.terraces stores the recoverable old contour.
   No game RNG, storage writes, WebGL resources or time dependence here. */
(()=>{
'use strict';
const S=()=>globalThis.NightStadium, P=()=>globalThis.NightPlayers;
const D=['left','leftGap','leftCenter','leftDeep','center','rightDeep','rightCenter','rightGap','right'];
const H=D.map((_,i)=>'height'+i);
const LABEL=['左翼','左翼寄り','左中間','左中堅','中堅','右中堅','右中間','右翼寄り','右翼'];
const zoneNames={lf:'左翼',lc:'左中間',cf:'中堅',rc:'右中間',rf:'右翼',first:'一塁側',third:'三塁側',home:'本塁裏'};
const zones=Object.keys(zoneNames);
const zonePoints={lf:[0,1],lc:[2,3],cf:[4],rc:[5,6],rf:[7,8],left:[0,1,2,3],right:[5,6,7,8]};
const zoneSet=z=>z==='all'?zones:z==='left'?['lf','lc','third']:z==='right'?['rf','rc','first']:zones.includes(z)?[z]:[];
const sideIndices=side=>side==='left'?[3,2,1,0]:[5,6,7,8];
const sectionFields=['type','tiers','rows','slope','color','accent','crowd','covered'];
const benchFields=['color','roof','rail','interior','seats','bullpen'];
const sectionKeys=zs=>zs.flatMap(z=>sectionFields.map(f=>'sections.'+z+'.'+f));
const benchKeys=zs=>zs.filter(z=>z==='first'||z==='third').flatMap(z=>benchFields.map(f=>'benches.'+z+'.'+f));
const copyValue=v=>v===undefined||v===null||typeof v!=='object'?v:JSON.parse(JSON.stringify(v));
const has=(obj,key)=>obj!=null&&Object.prototype.hasOwnProperty.call(obj,key);
const number=(v,lo,hi,def)=>Number.isFinite(+v)?Math.max(lo,Math.min(hi,+v)):def;
const fixed=v=>Math.round(v*100)/100;
const own=(v,k)=>has(v,k)?v[k]:undefined;
const stringEqual=(a,b)=>a===b||(typeof a==='object'&&JSON.stringify(a)===JSON.stringify(b));
const cleanKey=k=>String(k).replace(/^ultra\./,'');
const visual=['landscape.features','landscape.angle','landscape.distance','landscape.elevation'];
const groups={
 shape:['fieldArt','detailShape','fenceShape','wallHeight','finish',...D,...H,'foulWidth'],
 ground:['surface','infield','mow','mowAngle','turfColor','clayColor','trackColor','trackWidth','infieldSize','bounce','roll','wallRebound'],
 stands:['standLayout','standRows','standSlope','seatColor','crowd',...sectionKeys(zones)],
 facilities:['boardShift','boardDepth','lightTurn','venue','roofShape','roofOpen','roofHeight','roofColor','canopy','boardPosition','boardStyle','boardWidth','boardHeight','boardElevation','lightLayout','lightCount','lightHeight','bullpen','dugoutOffset','dugoutSize','dugoutColor','eyeWidth','eyeHeight','eyeColor','backstop','vision',...benchKeys(zones)],
 colors:['turfColor','clayColor','trackColor','wallColor','railColor','seatColor','roofColor','dugoutColor','eyeColor','adColor',...sectionKeys(zones).filter(k=>/color|accent/.test(k)),...benchKeys(zones).filter(k=>/color|interior/.test(k))],
 ads:['adText','adColor','ads'],
 environment:['daylight','weather','windMode','windSpeed','windDirection',...visual],
 events:['events'],branding:['brand','ads','vision','adColor','adText'],
};
groups.all=[...new Set([...Object.values(groups).flat(),'name'])];
const aliases={seats:'stands',seat:'stands',equipment:'facilities',color:'colors',palette:'colors',geometry:'shape',dimensions:'shape',fence:'shape',field:'ground',env:'environment',design:'branding'};
const standard=new Set(groups.all.filter(k=>!k.includes('.')&&!['brand','ads','vision','events','canopy','backstop','mowAngle','finish','boardShift','boardDepth','lightTurn'].includes(k)));
const physics=new Set([...groups.shape,'bounce','roll','wallRebound','surface','infield','infieldSize','trackWidth','venue','roofShape','roofOpen','roofHeight','standRows','weather','windMode','windSpeed','windDirection','daylight']);
const propLabel={wallHeight:'全体の高さ',fenceShape:'壁の形状',detailShape:'補間',fieldArt:'フィールド形状',foulWidth:'ファウル幅',infieldSize:'内野土の広さ',surface:'地面',infield:'内野',bounce:'反発',roll:'転がり',wallRebound:'壁の反発',trackWidth:'トラック幅',venue:'球場タイプ',roofHeight:'天井高',roofShape:'屋根の形',roofOpen:'開閉',weather:'天候',windMode:'風の設定',windSpeed:'風速',windDirection:'風向',standRows:'基準列数',daylight:'昼夜',seatColor:'座席色',canopy:'庇',backstop:'本塁裏'};
Object.assign(propLabel,{finish:'壁の素材',boardShift:'ビジョンの向き',boardDepth:'ビジョン後退',lightTurn:'照明の向き',name:'球場名',mow:'芝の模様',mowAngle:'刈る向き',turfColor:'芝色',clayColor:'土の色',trackColor:'トラック色',wallColor:'壁色',railColor:'手すり色',standLayout:'観客席配置',standSlope:'傾斜',crowd:'観客率',roofColor:'屋根色',boardPosition:'ビジョン位置',boardStyle:'ビジョン意匠',boardWidth:'ビジョン幅',boardHeight:'ビジョン高さ',boardElevation:'ビジョン設置高',lightLayout:'照明配置',lightCount:'照明塔数',lightHeight:'照明高',bullpen:'ブルペン',dugoutOffset:'ベンチ位置',dugoutSize:'ベンチ幅',dugoutColor:'ベンチ色',eyeWidth:'バックスクリーン幅',eyeHeight:'バックスクリーン高さ',eyeColor:'バックスクリーン色',adText:'看板の文字',adColor:'広告背景色',ads:'看板配置',events:'演出',vision:'ビジョン',brand:'チーム意匠','landscape.features':'遠景','landscape.angle':'遠景の向き','landscape.distance':'遠景の距離','landscape.elevation':'遠景の高低差'});
const propUnit={foulWidth:'m',infieldSize:'m',trackWidth:'m',roofHeight:'m',wallHeight:'m',windDirection:'°',windSpeed:'m/s',standRows:'列'};
const zoneLabel={covered:'区画屋根',type:'席種',tiers:'階層',rows:'列数',slope:'傾斜',color:'席色',accent:'差し色',crowd:'観客率'};
const label=k=>{
 if(D.includes(k))return LABEL[D.indexOf(k)];
 if(H.includes(k))return LABEL[H.indexOf(k)]+'の高さ';
 const [base,z,f]=k.split('.');
 if(base==='benches')return (zoneNames[z]||'')+'のベンチ・'+(own({color:'色',roof:'屋根',rail:'手すり',interior:'内装',seats:'席',bullpen:'ブルペン'},f)||f);
 if(base==='sections')return (zoneNames[z]||'')+'の'+(zoneLabel[f]||f);
 return own(propLabel,k)||k;
};
const allowed=k=>typeof k==='string'&&k.length<=112&&!k.split('.').some(t=>['__proto__','constructor','prototype'].includes(t))&&
 (groups.all.includes(k)||/^(?:ads|brand|vision|events)(?:\.[A-Za-z0-9_:-]{1,42}){1,4}$/.test(k)||/^terraces\.(left|right)$/.test(k));
function keys(spec,group='all',zone='all'){
 group=own(aliases,group)||group;
 if(!has(groups,group))return [];
 const source=groups[group];
 if(zone==='all'||!zone)return source.slice();
 const zs=zoneSet(zone),ps=own(zonePoints,zone)||[];
 const kept=new Set([...sectionKeys(zs),...benchKeys(zs),...ps.flatMap(i=>[D[i],H[i]])]);
 if(zs.includes('home'))kept.add('backstop');
 return source.filter(k=>kept.has(k));
}
const raw=(s,k)=>standard.has(k)?s[k]:k.split('.').reduce((v,q)=>own(v,q),s.ultra);
function autoVisible(s,z){
 const layout=s.standLayout;
 if(layout==='none')return false;
 if(layout==='outfield')return zones.slice(0,5).includes(z);
 if(layout==='infield')return zones.slice(5).includes(z);
 if(layout==='left'||layout==='right')return zoneSet(layout).includes(z);
 return true;
}
function get(s,key){
 const k=cleanKey(key),v=raw(s,k);
 if(v!=null)return v;
 const [bucket,zone,slot]=k.split('.');
 if(bucket==='sections')return own({covered:false,type:autoVisible(s,zone)?'standard':'none',tiers:1,color:s.seatColor,accent:s.railColor,crowd:s.crowd,rows:s.standRows,slope:s.standSlope},slot);
 if(bucket==='benches')return own({color:s.dugoutColor,roof:true,rail:true,interior:'#25374b',seats:true,bullpen:s.bullpen},slot);
 return own({finish:'pads',boardShift:0,boardDepth:0,lightTurn:0,'canopy':'none','mowAngle':0,'backstop':'broadcast','landscape.features':[],'landscape.angle':0,'landscape.distance':230,'landscape.elevation':0},k);
}
function put(s,k,value){
 if(!allowed(k))return;
 if(standard.has(k)){if(value!==undefined)s[k]=value;return;}
 let ref=s.ultra;
 const path=k.split('.'),field=path.pop();
 for(const part of path){
  if(!has(ref,part)||!ref[part]||typeof ref[part]!=='object'){
   if(value===undefined)return;
   ref[part]={};
  }
  ref=ref[part];
 }
 if(value===undefined)delete ref[field];else ref[field]=copyValue(value);
}
// The six complete v396 seed specifications are encoded as deltas against
// NightStadium.DEFAULTS; the regression test can compare against the kit JSON.
const templates=[
 {id:'harbor',key:'bay',name:'港のボールパーク',shortName:'湾岸球場',feature:'右翼テラス',summary:'海と橋・白い照明塔',d:[99,105,112,119,122,119,112,106,100],h:3,base:{standRows:19,boardWidth:35,wallColor:'#154565',railColor:'#f2ecd3',seatColor:'#125785'},
  meta:{landscape:{features:['sea','bridge'],angle:0,distance:220,elevation:0},backstop:'broadcast',canopy:'none',sections:{lf:{rows:11},lc:{rows:9},cf:{rows:6},rc:{rows:8},rf:{rows:11},home:{type:'box'}}}},
 {id:'dome',key:'dome',name:'都市型ドーム',shortName:'ドーム',feature:'左翼デッキ',summary:'二層席・天井トラス・帯状LED',d:[101,106,114,121,125,121,114,106,101],h:4,base:{standRows:32,roofHeight:72,boardWidth:48,boardHeight:15,boardElevation:23,lightCount:0,surface:'artificial',infield:'cutouts',mow:'plain',venue:'dome',roofOpen:'closed',seatColor:'#25368a'},
  meta:{landscape:{features:['city'],angle:0,distance:240,elevation:0},canopy:'truss',backstop:'dark',sections:Object.fromEntries(zones.map(z=>[z,{tiers:2,...(z==='home'?{type:'box'}:{})}])),vision:{ribbon:true,clock:false}}},
 {id:'classic',key:'heritage',name:'伝統の野球場',shortName:'伝統球場',feature:'外野芝生席',summary:'内野の土・大屋根・時計',d:[96,104,114,117,118,117,114,104,96],h:2.5,base:{standRows:27,infield:'dirt',boardStyle:'classic',clayColor:'#91644a',wallColor:'#154534',seatColor:'#18765b'},
  meta:{landscape:{features:['town','rail'],angle:-6,distance:250,elevation:3},backstop:'close',canopy:'infield',sections:{lf:{type:'cheer'},rf:{type:'cheer'},home:{rows:23}},vision:{clock:true,ribbon:false}}},
 {id:'local',key:'local',name:'地方のナイター球場',shortName:'地方球場',feature:'三塁側の応援席',summary:'山並み・低い外野席・独立照明',d:[97,103,109,116,120,116,109,103,97],h:2.8,base:{standRows:12,boardWidth:25,boardHeight:9,infield:'dirt',lightLayout:'around',daylight:'night',seatColor:'#416b8a'},
  meta:{ads:{mode:'team',zones:{lf:{mode:'custom',text:'地元の野球を応援'},rf:{mode:'custom',text:'みんなで育てる地域のスポーツ'}}},landscape:{features:['mountains','town'],angle:9,distance:275,elevation:9},backstop:'dark',canopy:'none',sections:{lf:{rows:6},lc:{rows:5},cf:{rows:4},rc:{rows:5},rf:{rows:6}}}},
 {id:'asymmetric',key:'asym',name:'左右非対称の球場',shortName:'非対称',feature:'左翼壁上の客席',summary:'左翼11mの壁・深い右中間',d:[92,98,104,115,121,125,122,111,102],h:3,heights:[11,11,8,4,3,3,3,2.5,2.5],base:{standRows:22,fenceShape:'straight',mow:'diagonal',boardPosition:'right',wallColor:'#24473e',seatColor:'#365b6d'},
  meta:{landscape:{features:['rail','city'],angle:10,distance:235,elevation:2},backstop:'broadcast',canopy:'third',sections:{lf:{type:'standing',rows:4},lc:{type:'box',rows:8},rf:{tiers:2},home:{type:'standing'}}}},
 {id:'team',key:'club',name:'チーム専用球場',shortName:'チーム専用',feature:'座席の頭文字',summary:'チーム色・芝のマーク・ビジョン',d:[100,106,112,118,122,118,112,106,100],h:3,base:{boardWidth:41,mow:'checker',adText:'',wallColor:'#204882',railColor:'#fce6b0',seatColor:'#2263ac',dugoutColor:'#204882'},
  meta:{landscape:{features:['town','city'],angle:0,distance:215,elevation:0},backstop:'close',canopy:'partial',sections:{lf:{type:'cheer'},rf:{type:'cheer'},first:{tiers:2},third:{tiers:2},home:{type:'box'}},brand:{team:{name:'NIGHTBALL',short:'NB',primary:'#1353a7',accent:'#ffcf38',logo:''},initials:false,placement:'both'},vision:{ribbon:true,aux:'both'}}}
];
const seed=id=>templates.find(t=>t.id===id||t.key===id);
function normalizeMeta(meta={}){
 const m=meta&&typeof meta==='object'?meta:{},t=seed(m.template),locks={},terraces={};
 for(const [k,v] of Object.entries(m.locks||{}))if(v===true&&allowed(cleanKey(k)))locks[cleanKey(k)]=true;
 for(const side of ['left','right']){
  const t=m.terraces?.[side],indexes=sideIndices(side);
  if(!t||!Number.isFinite(t.depth)||t.depth<=0||t.depth>12)continue;
  if(![t.dist,t.heights].every(a=>Array.isArray(a)&&a.length===4&&a.every(Number.isFinite)))continue;
  const valid=t.dist.every((v,i)=>{const [lo,hi]=S().LIMITS[D[indexes[i]]];return v>=lo&&v<=hi;})&&t.heights.every(v=>v>=.5&&v<=25);
  if(valid)terraces[side]={depth:fixed(t.depth),dist:t.dist.map(fixed),heights:t.heights.map(fixed),detailShape:t.detailShape!==false};
 }
 const result={v:1,generation:Math.floor(number(m.generation,0,2147483647,0)),locks,terraces};
 if(t)result.template=t.id;else if(designs.some(d=>d.id===m.template))result.template=m.template;
 if([1,2,3].includes(m.variant))result.variant=m.variant;
 return result;
}
function normalized(input={}){
 const s=input||{},out=S().clampSpec(s),meta=copyValue(out.ultra||s.ultra||{});
 if(typeof s.id==='string'&&s.id.startsWith('custom-'))out.id=s.id;
 out.ultra={...meta,...normalizeMeta(meta)};
 return out;
}
function base(id,team){
 const t=seed(id)||templates[0],s={...S().DEFAULTS,...t.base,name:t.name,detailShape:true,wallHeight:t.h,
  ultra:{v:1,template:t.id,generation:0,locks:{},terraces:{},ads:{mode:'team'},events:{preset:'subtle'},...copyValue(t.meta)}};
 t.d.forEach((r,i)=>{s[D[i]]=r;s[H[i]]=t.heights?.[i]??t.h;});
 const start=normalized(s);
 return t.id==='team'&&team&&globalThis.NightBrand?.applyTeam?normalized(globalThis.NightBrand.applyTeam(start,team)):start;
}
function isLocked(s,key){
 const k=cleanKey(key),locks=s?.ultra?.locks;
 if(!locks)return false;
 if(k==='all'||has(groups,k)&&!groups[k].includes(k)){const list=keys(s,k);return list.every(q=>isLocked(s,q));}
 if(own(locks,k)===true)return true;
 const i=k.lastIndexOf('.');
 return i>0&&isLocked(s,k.slice(0,i));
}
// A generated local override must not defeat a pinned inherited value:
// after fixing the global chair colour, a new section with no manual colour
// should still show that global colour. An explicit zone edit remains valid.
function ownerLock(s,k){
 if(isLocked(s,k))return k;
 if(raw(s,k)!==undefined)return '';
 const [base,,field]=k.split('.');
 const parent=base==='sections'?own({type:'standLayout',rows:'standRows',slope:'standSlope',color:'seatColor',accent:'railColor',crowd:'crowd'},field):
  base==='benches'?own({color:'dugoutColor',bullpen:'bullpen'},field):null;
 return parent&&isLocked(s,parent)?parent:'';
}
function lock(spec,k,on=true){
 const s=normalized(spec),list=Array.isArray(k)?k:[k];
 for(const key of list){
  const name=cleanKey(key);
  for(const f of has(groups,name)?keys(s,name):[name]){
   if(!allowed(f))continue;
   if(!on){
    for(const held of Object.keys(s.ultra.locks))if(held===f||held.startsWith(f+'.'))delete s.ultra.locks[held];
    continue;
   }
   // Capture an inherited value now so editing the *global* palette or
   // changing templates later cannot silently repaint a locked section.
   if(raw(s,f)===undefined&&get(s,f)!==undefined)put(s,f,get(s,f));
   s.ultra.locks[f]=true;
  }
 }
 return s;
}
const factors=[1/6,4/6,1,1],heightFactors=[0,1/12,1/6,1/6];
function terraceInfo(spec,side='right',depth=6){
 const s=normalized(spec),left=side==='left',indices=sideIndices(side),current=s.ultra.terraces[side];
 const sideZones=left?['lf','lc']:['rf','rc'];
 const rowLocks=[...new Set(sectionKeys(sideZones).filter(k=>/\.(type|tiers|rows|slope)$/.test(k)).map(k=>ownerLock(s,k)).filter(Boolean))];
 const distanceLocks=indices.map(i=>D[i]).filter(k=>isLocked(s,k));
 if(isLocked(s,'terraces.'+side))distanceLocks.push('terraces.'+side);
 if(isLocked(s,'detailShape')&&!s.detailShape)distanceLocks.push('detailShape');
 const hardLimit=indices.reduce((limit,i,j)=>Math.min(limit,((current?.dist[j]??s[D[i]])-S().LIMITS[D[i]][0])/factors[j]),12);
 // Locked full rows may not be displaced. A shallow standing deck (<3 m)
 // fits into the front apron; deeper seating requires recalculation.
 const maxNoLocks=Math.max(0,Math.floor((hardLimit+1e-7)*100)/100);
 const maxDepth=Math.min(maxNoLocks,distanceLocks.length?current?.depth||0:rowLocks.length?Math.max(2.9,current?.depth||0):12);
 const requested=fixed(number(depth,0,100,6)),canApply=requested===0||requested===current?.depth||(!distanceLocks.length&&requested<=maxDepth);
 const lockedKeys=[...distanceLocks,...rowLocks];
 const reason=canApply?'':requested>maxNoLocks?'競技範囲の下限です。最大 '+maxNoLocks+' m。':distanceLocks.length?'フェンスが固定されています。固定を解除するか現在の輪郭を残してください。':'固定席の前には最大 '+maxDepth+' m のデッキが入ります。固定を解除すると席も再配置します。';
 return {maxDepth,reason,lockedKeys,canApply,maxNoLocks,requested,depth:current?.depth||0};
}
function terrace(spec,side='right',depth=6,options={}){
 let s=normalized(spec);if(!['left','right'].includes(side)||options.appearanceOnly||!Number.isFinite(+depth)||+depth<0)return s;
 const target=fixed(+depth),current=s.ultra.terraces[side],indices=sideIndices(side);
 if((current?.depth||0)===target)return s;
 const info=terraceInfo(s,side,target);
 if(!info.canApply){
  if(!options.unlock||target>info.maxNoLocks)return s;
  s=lock(s,info.lockedKeys,false);
 }
 if(!target){
  if(!current)return s;
  indices.forEach((i,j)=>{
   if(!isLocked(s,D[i]))s[D[i]]=current.dist[j];
   if(!isLocked(s,H[i]))s[H[i]]=current.heights[j];
  });
  delete s.ultra.terraces[side];
  if(!current.detailShape&&!Object.keys(s.ultra.terraces).length&&s.fieldArt==='standard'){
   const legacy=S().clampSpec({...s,detailShape:false});
   if(D.every((k,i)=>i%2===0||s[k]===legacy[k]))s.detailShape=false;
  }
  return normalized(s);
 }
 const src=current||{dist:indices.map(i=>s[D[i]]),heights:indices.map(i=>s[H[i]]),
  detailShape:s.ultra.terraces[leftOther(side)]?.detailShape??s.detailShape};
 s.ultra.terraces[side]={...src,depth:target};
 s.detailShape=true;
 indices.forEach((i,j)=>{
  s[D[i]]=fixed(src.dist[j]-factors[j]*target);
  if(!isLocked(s,H[i]))s[H[i]]=Math.max(.5,fixed(src.heights[j]-heightFactors[j]*target));
 });
 return normalized(s);
}
const leftOther=side=>side==='left'?'right':'left';
function flattenPatch(patch){
 const fields={};
 function walk(obj,prefix=''){
  for(const [q,v] of Object.entries(obj||{})){
   const k=cleanKey(prefix+q);
   if(!prefix&&q==='ultra'){walk(v);continue;}
   if(allowed(k))fields[k]=v;
   else if(['sections','benches','landscape'].includes(k.split('.')[0])&&k.split('.').length<=2&&v&&typeof v==='object')walk(v,k+'.');
  }
 }
 walk(patch);return fields;
}
// Resolve from a drag's immutable start spec. The UI decides when to commit
// its one history record (on pointerup, never on every move).
function edit(spec,patch,options={}){
 let s=normalized(spec);
 const p=flattenPatch(patch),explicit=new Set();
 const set=(k,v,direct=false)=>{
  if(!allowed(k)||v===undefined||options.appearanceOnly&&physics.has(k))return;
  if(!direct&&isLocked(s,k))return;
  if(standard.has(k)&&has(S().LIMITS,k)&&((v===''||v==null)||!Number.isFinite(+v)))return;
  put(s,k,v);if(direct)explicit.add(k);
 };
 for(const [k,v] of Object.entries(p))set(k,v,true);
 if(explicit.has('wallHeight'))for(const k of H)if(!has(p,k))set(k,p.wallHeight);
 if(explicit.has('wallHeight')&&options.lock!==false)for(const k of H)if(!isLocked(s,k))explicit.add(k);
 if(options.mirror){
  for(const k of [...explicit]){
   let other=null;
   if(D.includes(k))other=D[8-D.indexOf(k)];
   else if(H.includes(k))other=H[8-H.indexOf(k)];
   else if(/^(sections|benches)\./.test(k)){
    const [b,zone,f]=k.split('.'),z=own({lf:'rf',rf:'lf',lc:'rc',rc:'lc',third:'first',first:'third'},zone);
    if(z)other=b+'.'+z+'.'+f;
   }
   if(other&&other!==k&&!explicit.has(other)&&!isLocked(s,other)){set(other,raw(s,k));explicit.add(other);}
  }
 }
 if([...explicit].some(k=>D.includes(k)&&D.indexOf(k)%2===1))s.detailShape=true;
 if(options.simple&&[D[0],D[4],D[8]].some(k=>explicit.has(k))){
  // Three controls give two independent smooth flanks. The untouched half
  // and hand-edited interior anchors keep their exact existing measurements.
  for(const sign of [-1,1]){
   const pole=D[4+4*sign];
   if(!explicit.has('center')&&!explicit.has(pole))continue;
   for(let j=1;j<4;j++){
    const k=D[4+j*sign];if(explicit.has(k)||isLocked(s,k))continue;
    const t=j/4,blend=t*t*(2-t); // zero tangent at CF, one at the pole
    set(k,fixed(+s.center+(s[pole]-s.center)*blend));
   }
  }
  s.detailShape=true;
 }
 if(!s.detailShape&&[...explicit].some(k=>D.includes(k)||k==='fenceShape')&&D.some((k,i)=>i%2&&isLocked(s,k)))s.detailShape=true;
 // Global controls supersede only auto-generated section overrides. A local
 // decision pinned by the user remains an exception to the global style.
 for(const [parent,child] of Object.entries({standLayout:'type',standRows:'rows',standSlope:'slope',seatColor:'color',railColor:'accent',crowd:'crowd'})){
  if(!explicit.has(parent))continue;
  for(const z of zones){
   const k='sections.'+z+'.'+child;
   if(!explicit.has(k)&&!isLocked(s,k))put(s,k,undefined);
  }
 }
 for(const [parent,child] of Object.entries({dugoutColor:'color',bullpen:'bullpen'})){
  if(!explicit.has(parent))continue;
  for(const z of ['first','third']){
   const k='benches.'+z+'.'+child;
   if(!explicit.has(k)&&!isLocked(s,k))put(s,k,undefined);
  }
 }
 s=normalized(s);
 // Rebase a terrace when a user directly reshapes the same wall. Do not
 // resume subtracting the original terrace depth on every unrelated edit.
 for(const [side,t] of Object.entries(s.ultra.terraces)){
  const idx=sideIndices(side);
  idx.forEach((i,j)=>{
   if(s[D[i]]!==spec[D[i]])t.dist[j]=Math.min(S().LIMITS[D[i]][1],fixed(s[D[i]]+factors[j]*t.depth));
   if(s[H[i]]!==spec[H[i]])t.heights[j]=Math.min(25,fixed(s[H[i]]+heightFactors[j]*t.depth));
  });
 }
 return options.lock===false?s:lock(s,[...explicit],true);
}
// Copy only explicitly selected editable data. A real park donates measured
// fields through fromPark; neither its id nor its GLB is cloned.
function sourceSpec(p){
 const s=S().fromPark(p);
 if(p.customSpec)return s;
 const indoor=!!p.roofHeight&&p.roofProfile?.style!=='open-canopy';
 const venue=indoor?'dome':p.school?'school':'outdoor';
 const u={v:1,sections:{},canopy:p.roofProfile?.style==='open-canopy'?'infield':'none',landscape:{features:indoor?[]:p.school?['town']:['city']}};
 for(const [i,k] of D.entries())s[k]=fixed(P().wallDistance(p,(i-4)*Math.PI/16));
 const main=(p.stands||[]).find(row=>row&&Number.isFinite(row.rows));
 if(!p.school)for(const z of zones)u.sections[z]={tiers:indoor||p.pro&&['home','first','third'].includes(z)?2:1,...(z==='home'?{type:'box'}:{})};
 const board=p.board,colors={};
 for(const [k,v] of Object.entries({seatColor:main?.color??p.seats,roofColor:p.roofProfile?.color}))if(Number.isInteger(v))colors[k]='#'+v.toString(16).padStart(6,'0');
 return normalized({...s,...colors,detailShape:true,venue,roofOpen:indoor?'closed':'open',standLayout:p.school?'infield':'full',standRows:main?.rows??(indoor?31:p.pro?24:14),foulWidth:p.foulWidth??s.foulWidth,boardPosition:board?.[0]<-10?'left':board?.[0]>10?'right':'center',daylight:p.daylight?'day':'auto',ultra:u});
}
function from(source){
 if(source?.customSpec)return normalized(source.customSpec);
 if(source?.id&&!source.venue&&source.left!=null&&source.center!=null)return normalized(S().fromPark(source));
 return normalized(source);
}
function copy(spec,source,group='all',options={}){
 const s=normalized(spec),donor=from(source);
 group=own(aliases,group)||group;
 const zone=options.zone||'all',fields=keys(s,group,zone),full=group==='all'&&zone==='all';
 const out=options.unlock?lock(s,fields,false):s;
 const preserveFive=!s.detailShape&&isLocked(out,'detailShape');
 const frozen=preserveFive&&D.some((k,i)=>i%2&&isLocked(out,k));
 const changesShape=fields.some(k=>D.includes(k))&&!options.appearanceOnly&&!frozen;
 for(const k of fields){
  if(ownerLock(out,k)||options.appearanceOnly&&physics.has(k))continue;
  if(frozen&&(D.includes(k)||['fieldArt','fenceShape'].includes(k)))continue;
  if(k==='fieldArt'&&donor.fieldArt!=='standard'&&(preserveFive||isLocked(out,'fenceShape')&&out.fenceShape!=='straight'))continue;
  if(k==='name'&&options.keepName)continue;
  if((k==='brand'||k==='ads'||k==='vision'||k==='events')&&out.ultra[k]){
   const target=copyValue(donor.ultra[k])||{};
   // A handwritten ad or a locally locked screen is not dislodged by a
   // template switch. The new renderer computes placement from the wall.
   if(k==='ads'){
    for(const [id,face] of Object.entries(out.ultra.ads.faces||{}))if((face?.lock===true||face?.locked===true)&&/^[a-zA-Z0-9_:-]{1,42}$/.test(id)&&allowed('ads.faces.'+id)){
     (target.faces??={})[id]=copyValue(face);
    }
   }
   const held=Object.keys(out.ultra.locks).filter(q=>q.startsWith(k+'.')).map(q=>[q,get(out,q)]);
   put(out,k,Object.keys(target).length?target:undefined);
   for(const [q,val] of held)put(out,q,val);
  }else{
   const val=raw(donor,k);
   // Zone-only copies materialise the actual inherited seat colour/rows,
   // rather than accidentally inheriting unrelated defaults in the target.
   put(out,k,zone!=='all'&&val===undefined?get(donor,k):val);
  }
 }
 if(full){
  if(donor.ultra.template)out.ultra.template=donor.ultra.template;else delete out.ultra.template;
  if(!options.keepGeneration)out.ultra.generation=donor.ultra.generation;
  delete out.ultra.variant;
 }
 if(changesShape){
  if(!preserveFive&&(zone!=='all'||D.some((k,i)=>i%2&&isLocked(out,k))))out.detailShape=true;
  for(const side of ['left','right']){
   const idx=sideIndices(side),affected=idx.filter(i=>fields.includes(D[i]));
   if(!affected.length)continue;
   const existing=out.ultra.terraces[side],newT=donor.ultra.terraces[side];
   if(!existing&&!newT)continue;
   if(affected.length<4){
    // Resetting one zone must not amputate the adjacent part of the same
    // deck. Only rebase the changed anchors; keep the others reversible.
    if(existing)for(const i of affected){
     const j=idx.indexOf(i);
     if(!isLocked(out,D[i]))existing.dist[j]=out[D[i]];
     if(!isLocked(out,H[i]))existing.heights[j]=out[H[i]];
    }
    if(existing&&idx.every((i,j)=>existing.dist[j]===out[D[i]]))delete out.ultra.terraces[side];
    continue;
   }
   // A donor terrace is indivisible. Do not copy half of a new physical
   // contour while dropping its deck metadata due to a locked control.
   const blocked=isLocked(out,'terraces.'+side)||idx.some(i=>isLocked(out,D[i]))||
    newT&&(preserveFive||newT.depth>Math.max(2.9,existing?.depth||0)&&terraceInfo(spec,side,newT.depth).lockedKeys.some(k=>ownerLock(out,k)));
   if(blocked){
    for(const i of idx){out[D[i]]=spec[D[i]];out[H[i]]=spec[H[i]];}
   }else if(newT)out.ultra.terraces[side]=copyValue(newT);
   else delete out.ultra.terraces[side];
  }
  if(Object.keys(out.ultra.terraces).length)out.detailShape=true;
 }
 return normalized(out);
}
function template(id,current,options={}){
 const donor=designs.some(t=>t.id===id)?design(id):base(id,options.team);
 return current?copy(current,donor,'all',options):donor;
}
function reset(s,zone='all',group='all',options={}){
 if(zone==='all'&&group==='all'&&options.unlock&&!options.appearanceOnly){
  const start=s.ultra?.template?design(s.ultra.template):normalized(S().DEFAULTS);
  if(s.id)start.id=s.id;
  if(s.ultra?.updatedAt!=null)start.ultra.updatedAt=s.ultra.updatedAt;
  return start;
 }
 return copy(s,s.ultra?.template?design(s.ultra.template):S().DEFAULTS,group,{...options,zone});
}
function mirror(spec,fromSide='left',group='shape'){
 const s=normalized(spec),ids=sideIndices(fromSide),target=leftOther(fromSide);
 const transform=group==='all'||group==='shape'||group==='fence';
 if(transform){
  const source=s.ultra.terraces[fromSide],dest=s.ultra.terraces[target];
  if((source||dest)&&(isLocked(s,'terraces.'+target)||ids.some(i=>isLocked(s,D[8-i]))))return s;
  if(source&&source.depth>Math.max(2.9,dest?.depth||0)&&terraceInfo(s,target,source.depth).lockedKeys.length)return s;
  for(const i of ids){
   if(!isLocked(s,D[8-i]))s[D[8-i]]=s[D[i]];
   if(!isLocked(s,H[8-i]))s[H[8-i]]=s[H[i]];
  }
  if(s.ultra.terraces[fromSide]&&!ids.some(i=>isLocked(s,D[8-i])))s.ultra.terraces[target]=copyValue(s.ultra.terraces[fromSide]);
  else delete s.ultra.terraces[target];
 }
 if(group==='all'||!transform){
  const a=zoneSet(fromSide),b=zoneSet(target);
  a.forEach((zone,i)=>{
   for(const k of keys(s,group,zone)){
    if(!k.includes('.'+zone+'.'))continue;
    const other=k.replace('.'+zone+'.','.'+b[i]+'.');
    if(!ownerLock(s,other))put(s,other,get(s,k));
   }
  });
 }
 return normalized(s);
}
function suggest(spec,options={}){
 const s=normalized(spec),t=s.ultra.template;
 if(t==='harbor')return terrace(s,'right',6,options);
 const patch=t==='dome'?{'sections.lf.type':'deck','sections.lf.tiers':2}:
  t==='classic'?Object.fromEntries(zones.slice(0,5).map(z=>['sections.'+z+'.type','lawn'])):
  t==='local'?{'sections.third.type':'cheer','sections.third.rows':18}:
  t==='asymmetric'?{'sections.lf.type':'standard','sections.lf.rows':15,'sections.lf.tiers':2}:
  t==='team'?{'brand.initials':true}:{};
 return edit(s,Object.fromEntries(Object.entries(patch).filter(([k])=>options.unlock||!ownerLock(s,k))),{lock:options.lock!==false});
}
const palettes=[
 ['#164b68','#28718a','#efc86d','#143249','#1d4960','#427e4b','#b4764e'],
 ['#58334a','#923d49','#ffe4a4','#2d293c','#611e37','#4c8752','#ad725d'],
 ['#16463c','#127157','#ebdda8','#10322d','#0f594b','#568844','#92634e'],
 ['#253b63','#4b5793','#c6ddfa','#132346','#2c4067','#507948','#9d5e48'],
 ['#394e57','#80553b','#ffad55','#1e3238','#56402f','#4e8551','#bb8159'],
 ['#354567','#615683','#ffc1b0','#202845','#423b6b','#52804d','#a46752']
];
const variantNames=['手前に集う','奥行きを楽しむ','左右に変化'];
function variantName(s){return variantNames[s?.ultra?.variant-1]||'現在の案';}
// A private 32-bit generator. Generation number, template and scope are the
// only random inputs. No calls to NightGame, Date, crypto or Math.random.
function independentRandom(key){
 let u=2166136261;
 for(const ch of key)u=Math.imul(u^ch.charCodeAt(0),16777619);
 return ()=>{u=(Math.imul(u,1664525)+1013904223)>>>0;return u/4294967296;};
}
function variants(spec,options={}){
 const s=normalized(spec),group=options.group||'all',zone=options.zone||'all',scope=keys(s,group,zone);
 const generation=Math.floor(number(options.generation,0,2147483647,(s.ultra.generation+1)%2147483648));
 const keep=options.keepColors&&group!=='colors';
 const useFive=!s.detailShape&&isLocked(s,'detailShape');
 const protectShape=useFive&&D.some((k,i)=>i%2&&isLocked(s,k));
 const permit=new Set(scope.filter(k=>!ownerLock(s,k)&&!(options.appearanceOnly&&physics.has(k))&&
  !(keep&&groups.colors.includes(k))&&!(useFive&&D.indexOf(k)%2===1)&&!(protectShape&&groups.shape.includes(k))));
 if(!permit.size)return [];
 const rng=independentRandom([s.ultra.template,group,zone,generation,options.width,options.feature].join('|'));
 const offset=(generation+templates.findIndex(t=>t.id===s.ultra.template)+palettes.length)%palettes.length,scale=options.width==='small'?-5:options.width==='large'?5:0;
 const results=[],signatures=new Set();
 const signature=v=>JSON.stringify(scope.map(k=>get(v,k)));
 signatures.add(signature(s));
 for(let index=0;index<3;index++){
  const p={},add=(k,v)=>{if(permit.has(k))p[k]=v;};
  const palette=palettes[(offset+index*2)%palettes.length];
  const [wall,seat,rail,eye,bench,turf,clay]=palette;
  const highlight=options.feature;
  const jitter=n=>Math.round(rng()*2*n-n);
  for(const [k,v] of Object.entries({wallColor:wall,seatColor:seat,railColor:rail,eyeColor:eye,dugoutColor:bench,roofColor:['#b8c8da','#d9dfdf','#9db6ba'][index],turfColor:turf,clayColor:clay,adColor:bench,trackColor:clay,
   mow:['diagonal','checker','stripes'][index],mowAngle:[25,0,-35][index],standSlope:[20,26,30][index],
   boardPosition:['center','left','right'][index],boardWidth:[29,42,36][index]+jitter(3),boardHeight:[10,15,12][index]+jitter(1),boardElevation:[15,24,20][index]+jitter(2),
   backstop:['close','broadcast','dark'][index],lightLayout:['corners','around','outfield'][index],
   'landscape.angle':[16,-20,5][index]+jitter(7),'landscape.distance':[190,290,240][index]+jitter(20),'landscape.elevation':[1,11,5][index]+jitter(2),
   canopy:s.venue==='dome'?['truss','membrane','partial'][index]:['first','infield','third'][index]}))add(k,v);
  for(const [i,z] of zones.entries()){
   const key='sections.'+z+'.',outfield=i<5,deepOut=i===1||i===3;
   const style=outfield?['deck',deepOut?'lawn':'cheer',i<2?'standing':'box'][index]:['box','standard',z==='third'?'cheer':'deck'][index];
   const height=outfield?[1,1,i<2?2:1][index]:[1,2,3][index];
   add(key+'type',style);add(key+'tiers',height);
   add(key+'rows',Math.max(4,Math.min(48,Math.round(s.standRows*([.65,1.05,.88][index])+(outfield?-4:5)+rng()*4))));
   add(key+'slope',[20,24,30][index]);add(key+'color',i===index||i===5+index?wall:seat);add(key+'accent',rail);
   if(z==='first'||z==='third'){
    add('benches.'+z+'.color',bench);
    add('benches.'+z+'.interior',eye);
    add('benches.'+z+'.roof',index!==1);
    add('benches.'+z+'.rail',index!==0);
    add('benches.'+z+'.bullpen',['inside','outside','none'][index]);
   }
  }
  // Preserve signature changes even if wall strengths are separately locked.
  // A generated terrace is an explicit installation: don't move its stored
  // baseline, or its play radius, when moving a different sector.
  const skip=new Set(Object.keys(s.ultra.terraces).flatMap(sideIndices));
  for(let i=0;i<9;i++){
   if(skip.has(i))continue;
   const trend=[-4,5,(i-4)*1.65][index];
   add(D[i],fixed(s[D[i]]+trend+scale+Math.round(rng()*2-1)));
   add(H[i],fixed(Math.max(.5,s[H[i]]+[-.45,.65,i<3?2.1:-.2][index])));
  }
  if(permit.has('fenceShape')&&s.fieldArt==='standard')add('fenceShape',['curve','curve','straight'][index]);
  if(permit.has('foulWidth'))add('foulWidth',[14,22,18][index]);
  let next=edit(s,p,{lock:false,appearanceOnly:options.appearanceOnly});
  if(highlight&&group==='all'&&zone==='all'&&!options.appearanceOnly){
   if(['right','left','rightTerrace','leftTerrace'].includes(highlight))next=terrace(next,highlight.startsWith('left')?'left':'right',6);
   else if(highlight===true||highlight==='suggest')next=suggest(next,{lock:false});
  }
  const sig=signature(next);if(signatures.has(sig))continue;
  next.ultra.generation=generation;next.ultra.variant=index+1;
  signatures.add(sig);results.push(next);
 }
 return results;
}
function compare(before,after){
 const a=normalized(before),b=normalized(after),changes=[];
 for(const key of groups.all){
  const av=get(a,key),bv=get(b,key);
  if(!stringEqual(av,bv))changes.push({key,label:label(key),unit:D.includes(key)||H.includes(key)?'m':own(propUnit,key)||'',before:copyValue(av),after:copyValue(bv),physics:physics.has(key)});
 }
 return changes;
}
// 384 triangles bounded by the actual wall function. Fair area is a geometry
// measurement, not a prediction of scoring probability or home-run totals.
function profile(spec){
 const park=S().makePark(spec,'custom-layout-preview'),n=384,h=Math.PI/(2*n),f=.5*Math.sin(h);
 let left=0,right=0,shortest=Infinity,tallest=0,prev=0;
 for(let i=0;i<=n;i++){
  const a=-Math.PI/4+i*h,r=P().wallDistance(park,a),y=P().fenceHeight(park,a);
  if(i){if(i<=n/2)left+=prev*r*f;else right+=prev*r*f;}
  shortest=Math.min(shortest,r);tallest=Math.max(tallest,y);prev=r;
 }
 return {area:Math.round(left+right),leftArea:Math.round(left),rightArea:Math.round(right),shortest:fixed(shortest),tallest:fixed(tallest)};
}
function summary(before,after){
 const changes=compare(before,after);
 if(!changes.length){
  const from=Object.keys(before.ultra?.locks||{}).length,to=Object.keys(after.ultra?.locks||{}).length;
  return from===to?'変更なし':Math.abs(to-from)+'項目の固定を'+(from<to?'追加':'解除');
 }
 const phys=changes.filter(c=>c.physics);
 if(!phys.length)return '外観のみ・判定変更なし';
 const priority=['right','rightCenter','left','leftCenter','center',...H,...D];
 const ranked=phys.slice().sort((a,b)=>(priority.includes(a.key)?priority.indexOf(a.key):50)-(priority.includes(b.key)?priority.indexOf(b.key):50));
 const labels={curve:'曲線',straight:'直線',dome:'ドーム',outdoor:'屋外',retractable:'開閉式',school:'小型',closed:'閉',open:'開',grass:'天然芝',artificial:'人工芝',dirt:'土',random:'ランダム',rain:'雨',cloudy:'曇',clear:'晴',day:'昼',night:'夜',auto:'自動',fixed:'固定',true:'9点',false:'5点'};
 const fmt=x=>own(labels,x)??x;
 const out=ranked.slice(0,2).map(c=>c.label+' '+fmt(c.before)+'→'+fmt(c.after)+(c.unit?' '+c.unit:''));
 if(phys.some(c=>D.includes(c.key)||['fieldArt','fenceShape','detailShape'].includes(c.key))){
  const delta=profile(after).area-profile(before).area;
  if(delta)out.push('フェア面積 約'+(delta>0?'+':'−')+Math.abs(delta)+' m²');
 }
 return out.join('・');
}
function history(initialSpec,state={}){
 const take=stack=>Array.isArray(stack)?stack.slice(-32).filter(s=>s&&typeof s==='object'&&!Array.isArray(s)).map(copyValue):[];
 const past=take(state?.past),future=take(state?.future);
 let current=copyValue(initialSpec);
 function change(from,to){
  if(!from.length)return copyValue(current);
  to.push(current);current=from.pop();return copyValue(current);
 }
 return {
  // A save replaces the edit target's revision, not the undo step. Even a
  // later undo to a pre-save value must present the current version token
  // or the store will mistake our own save for an external modification.
  markSaved(saved){
   if(!saved?.id)return copyValue(current);
   const stamp=saved.ultra?.updatedAt??saved.updatedAt;
   for(const v of [...past,...future]){
    v.id=saved.id;
    if(stamp!=null){v.updatedAt=stamp;if(v.ultra)v.ultra.updatedAt=stamp;}
   }
   current=copyValue(saved);return copyValue(current);
  },
  get current(){return copyValue(current);},
  get canUndo(){return !!past.length;},get canRedo(){return !!future.length;},
  commit(next){
   if(next&&!stringEqual(next,current)){
    past.push(current);if(past.length>32)past.shift();
    current=copyValue(next);future.length=0;
   }
   return copyValue(current);
  },
  undo:()=>change(past,future),redo:()=>change(future,past),
  serialize:()=>copyValue({past,future})
 };
}
// Additional designs reuse the six original seeds, so shared stadiums remain
// independent of the template catalogue once materialized.
const designs=[
 ['taiwan','台湾式スタジアム','両翼の応援席と二層の内野','team',[99,106,113,119,122,119,113,106,99],{seatColor:'#197e87',canopy:'infield','sections.first.tiers':2,'sections.third.tiers':2,'sections.lf.type':'cheer','sections.rf.type':'cheer','landscape.features':['city','mountains']}],
 ['major','メジャー風ボールパーク','レンガ色のデッキと大型ビジョン','asymmetric',[94,101,109,119,124,123,117,108,99],{wallColor:'#144b40',seatColor:'#225146',railColor:'#af6c48',boardWidth:47,'sections.rf.type':'deck','sections.home.tiers':3}],
 ['mountain','山あいの球場','森と芝生の外野席','local',[92,98,104,110,115,110,104,98,92],{daylight:'day','landscape.features':['mountains'],'landscape.elevation':18,'sections.lf.type':'lawn','sections.rf.type':'lawn',seatColor:'#487c42'}],
 ['river','河川敷グラウンド','水辺と鉄橋・内野だけの客席','local',[83,88,93,99,103,99,93,88,83],{standLayout:'infield',standRows:4,lightCount:0,daylight:'day',crowd:18,'landscape.features':['sea','bridge','rail'],'landscape.distance':160,wallHeight:1.2,boardWidth:10,boardHeight:4,boardElevation:6}],
 ['sand','草野球場','土のグラウンドと小さなベンチ','local',[80,85,90,96,100,96,90,85,80],{venue:'school',standLayout:'none',crowd:0,surface:'dirt',lightCount:0,boardWidth:8,boardHeight:4,boardElevation:5,daylight:'day',wallHeight:1.5,'landscape.features':['town']}],
 ['small','超狭小球場','両翼55m・中堅70m','classic',[55,59,64,68,70,68,64,59,55],{standRows:8,boardWidth:16,wallHeight:2,foulWidth:9}],
 ['large','超巨大球場','両翼160m・中堅200m','team',[160,169,180,194,200,194,180,169,160],{standRows:32,boardWidth:58,boardHeight:19,wallHeight:6}],
 ['empty','白紙から作成','スタンド・照明・背景なし','local',[100,105,110,116,120,116,110,105,100],{standLayout:'none',crowd:0,lightCount:0,daylight:'day',adText:'','landscape.features':[],bullpen:'none'}]
].map(([id,name,summary,seed,d,patch])=>({id,name,summary,seed,d,patch}));
function design(id){
 const t=designs.find(v=>v.id===id);
 if(!t)return base(id);
 const s=id==='empty'?normalized({...S().DEFAULTS,ultra:{v:1}}):base(t.seed);
 if(['river','sand','empty'].includes(id)){s.ultra.sections={};delete s.ultra.ads;}
 const result=edit(s,{...t.patch,name:t.name,detailShape:true,...Object.fromEntries(D.map((k,i)=>[k,t.d[i]]))},{lock:false});
 result.ultra.template=id;
 return result;
}
function inspect(s){
 const issues=[],add=(zone,label,patch=null)=>issues.push({zone,label,patch});
 if(s.foulWidth<12)add('home','本塁裏が近いため打席カメラの手前を非表示');
 if(s.dugoutOffset>s.foulWidth-1.55&&s.dugoutOffset>5)add('first','ベンチの奥行きを調整',{dugoutOffset:Math.max(5,Math.floor(s.foulWidth-1.55))});
 if(s.center<90||s.center>150)add('cf','中堅 '+s.center+'m は特殊な広さです。寸法は維持します');
 if(s.fieldArt==='standard'&&D.some((k,i)=>i&&Math.abs(s[k]-s[D[i-1]])>24))add('cf','外野の距離差が大きいため輪郭の描画を細かくします');
 const indoor=s.venue==='dome'||s.venue==='retractable'&&s.roofOpen==='closed';
 let total=0,top=0;
 for(const z of zones){
  const g=k=>get(s,'sections.'+z+'.'+k);
  if(g('type')==='none')continue;
  const rows=g('rows'),tiers=g('tiers');
  total+=rows;
  const h=rows*Math.tan(g('slope')*Math.PI/180)*1.09+(tiers-1)*3.4+4;
  if(z===({center:'cf',left:'lc',right:'rc'})[s.boardPosition])top=h;
  if(rows<tiers)add(z,zoneNames[z]+'の列数が階層数未満',{['sections.'+z+'.rows']:tiers});
  if(indoor&&h>s.roofHeight*.68)add(z,zoneNames[z]+'の最上段と屋根が接近',{roofHeight:Math.min(100,Math.ceil(h/.68)),['sections.'+z+'.rows']:Math.min(rows,32)});
 }
 if(indoor&&Math.max(top,s.eyeHeight)+s.boardHeight+2>s.roofHeight*.65)add('cf','ビジョンと屋根の間隔が不足',{roofHeight:Math.min(100,Math.ceil((Math.max(top,s.eyeHeight)+s.boardHeight+3)/.65)),boardHeight:Math.min(s.boardHeight,12)});
 if(s.lightCount>4&&s.boardWidth>46&&s.lightLayout!=='around')add('cf','大型ビジョン周辺の照明を分散',{lightLayout:'around',lightCount:4});
 if(total>300)add('home','客席が多く描画負荷が高い可能性があります',Object.fromEntries(zones.map(z=>['sections.'+z+'.rows',Math.min(32,get(s,'sections.'+z+'.rows'))])));
 return issues;
}
function repair(s){
 const patch={};
 for(const i of inspect(s))if(i.patch)for(const [k,v] of Object.entries(i.patch))patch[k]=k==='roofHeight'?Math.max(s.roofHeight,patch[k]||0,v):v;
 return edit(s,patch,{lock:false});
}
globalThis.NightStadiumLayout=Object.freeze({sourceSpec,designs,design,inspect,repair,templates:templates.map(({id,key,name,shortName,feature,summary})=>({id,key,name,shortName,feature,summary})),zones,zoneNames,keys,
 get,template,normalizeMeta,edit,lock,isLocked,copy,mirror,reset,terraceInfo,terrace,suggest,variants,variantName,compare,summary,profile,history});
})();
