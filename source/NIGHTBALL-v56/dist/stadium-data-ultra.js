/* Local-only stadium workspace. Loaded before stadium-editor.js so registration
   also understands saved extensions. Components are shaped independently of
   the final 5/9-point playing geometry; history only ever holds references. */
(()=>{
'use strict';
const G=globalThis, S=()=>G.NightStadium;
const PREFIX='nightball.stadium.v2.', DRAFT=PREFIX+'draft', PREVIOUS=PREFIX+'previous', PARTS=PREFIX+'parts';
const LABELS={all:'球場全体',colors:'配色',stands:'スタンド',ads:'看板',facilities:'設備・演出'};
const ERR='保存できませんでした。空き容量と保存権限を確認して再試行するか、ファイルに書き出してください。';
const BAD='球場データが壊れているか、この版では読み込めません。';
const TOO_LONG='20,000文字を超えるため、ファイルで共有してください。';
const PART_SIZE=32, MAX_LENGTH=20000, SPEC_LIMIT=131072, FILE_LIMIT=48*1024*1024;
const ASSET=/^su-[0-9a-f]{64}$/, CUSTOM=/^custom-[A-Za-z0-9_-]{1,120}$/;
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const fail=m=>{throw new Error(m||BAD);};
const test=(ok,m)=>{if(!ok)fail(m);};
const label=(s,n=40)=>String(s||'').replace(/[<>&"'\u0000-\u001f]/g,'').trim().slice(0,n);
const parse=t=>{try{return JSON.parse(t);}catch{fail();}};
const json=JSON.stringify;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>own(obj||{},k)&&obj[k]!==undefined).map(k=>[k,obj[k]]));
const stamp=s=>Number(s?.ultra?.updatedAt||s?.updatedAt||0);
// Corruption/truncation check, not a signature. Files separately verify each asset's SHA-256.
function sum(text){
 let n=0x811c9dc5;
 for(let i=0;i<text.length;i++)n=Math.imul(n^text.charCodeAt(i),0x01000193);
 return (n>>>0).toString(16).padStart(8,'0');
}
const versioned=value=>({v:1,check:sum(json(value)),value});
function unpack(packet){test(packet?.v===1&&packet.value!=null&&sum(json(packet.value))===packet.check);return packet.value;}
function cleanTree(obj,{max=SPEC_LIMIT,limit=7000}={}){
 let count=0,chars=0;
 function visit(v,d){
  test(d<=14&&++count<=limit);
  if(v===null||typeof v==='boolean')return v;
  if(typeof v==='number'){test(Number.isFinite(v)&&Math.abs(v)<1e16);return v;}
  if(typeof v==='string'){
   chars+=v.length;test(v.length<=640&&chars<=max);
   test(!/[\x00-\x08\x0b-\x1f<>]|(?:^|\s)(?:[a-z][a-z0-9+.-]*:(?:\/\/|\\)|javascript:|vbscript:|data:|blob:|file:|\/\/|\/(?:Users|home|var|tmp|sdcard)\/)|(?:^|\/)\.\.(?:\/|\\)/i.test(v),'URL・端末のパス・画像データは入力できません。');
   return v;
  }
  if(Array.isArray(v)){test(v.length<=512);return v.map(item=>visit(item,d+1));}
  test(object(v));const o={};
  for(const [k,item] of Object.entries(v)){
   if(item===undefined)continue;
   test(k.length>0&&k.length<=128&&!/[\x00-\x1f<>"'\\]/.test(k)&&!/(?:^|\.)(?:__proto__|constructor|prototype)(?:\.|$)/i.test(k));
   o[k]=visit(item,d+1);
  }
  return o;
 }
 const o=visit(obj,0);test(json(o).length<=max);return o;
}
const META_FIELDS=['v','template','generation','variant','locks','terraces','sections','landscape','canopy','backstop','finish','boardShift','boardDepth','lightTurn','benches','mowAngle','brand','ads','vision','events','updatedAt'];
function validateSettings(u){
 const range=(v,a,b)=>test(Number.isFinite(v)&&v>=a&&v<=b);
 const check=(o,k,choices)=>{if(own(o,k))test(choices.includes(o[k]));};
 const bound=(o,k,lo,hi)=>{if(own(o,k))range(o[k],lo,hi);};
 const color=v=>test(typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v));
 const zones=['lf','lc','cf','rc','rf','first','third','home'];
 const shape=(o,keys)=>test(object(o)&&Object.keys(o).every(k=>keys.includes(k)));
 const checkImg=s=>{if(s)test(typeof s==='string'&&ASSET.test(s));};
 check(u,'template',['harbor','dome','classic','local','asymmetric','team','taiwan','major','mountain','river','sand','small','large','empty']);
 check(u,'finish',['pads','metal','concrete']);bound(u,'boardShift',-15,15);bound(u,'boardDepth',0,28);bound(u,'lightTurn',-30,30);
 check(u,'variant',[1,2,3]);
 check(u,'canopy',['none','infield','first','third','membrane','truss','partial']);
 check(u,'backstop',['broadcast','close','dark']);
 bound(u,'mowAngle',-360,360);bound(u,'generation',0,2147483647);
 for(const [k,v] of Object.entries(u.locks||{}))test(/^[a-zA-Z0-9_.:-]{1,128}$/.test(k)&&typeof v==='boolean');
 for(const [id,block] of Object.entries(u.sections||{})){
  test(zones.includes(id));shape(block,['type','tiers','rows','slope','color','accent','crowd','covered']);
  check(block,'type',['standard','lawn','cheer','box','standing','deck','concourse','none']);
  check(block,'covered',[true,false]);check(block,'tiers',[1,2,3]);bound(block,'rows',1,64);bound(block,'slope',8,42);bound(block,'crowd',0,100);
  for(const k of ['color','accent'])if(own(block,k))color(block[k]);
 }
 for(const [id,block] of Object.entries(u.benches||{})){
  test(id==='first'||id==='third');shape(block,['roof','seats','rail','color','interior','bullpen']);
  check(block,'bullpen',['inside','outside','none']);
  for(const k of ['roof','seats','rail'])check(block,k,[true,false]);
  for(const k of ['color','interior'])if(own(block,k))color(block[k]);
 }
 if(u.landscape){
  const l=u.landscape;shape(l,['features','angle','distance','elevation']);
  if(own(l,'features'))test(Array.isArray(l.features)&&l.features.length<=6&&l.features.every(x=>['sea','bridge','rail','mountains','city','town'].includes(x)));
  bound(l,'distance',160,380);bound(l,'elevation',-10,50);bound(l,'angle',-360,360);
 }
 for(const [side,t] of Object.entries(u.terraces||{})){
  test(side==='left'||side==='right');shape(t,['depth','dist','heights','detailShape']);
  range(t.depth,.01,12);check(t,'detailShape',[true,false]);
  test([t.dist,t.heights].every(a=>Array.isArray(a)&&a.length===4));
  for(let i=0;i<4;i++){
   const k=S().DISTANCES[side==='left'?3-i:5+i];
   range(t.dist[i],...S().LIMITS[k]);range(t.heights[i],.5,25);
  }
 }
 if(u.brand){
  shape(u.brand,['team','initials','frame','mark','placement','scale','angle','word']);
  if(u.brand.team)shape(u.brand.team,['name','short','primary','accent','logo']);
  checkImg(u.brand.mark);
 }
 if(u.ads){
  shape(u.ads,['mode','text','image','style','zones','faces']);checkImg(u.ads.image);
  check(u.ads,'mode',['team','real','custom','minimal','off']);
  for(const k of ['faces','zones']){
   if(own(u.ads,k))test(object(u.ads[k]));
   for(const [id,ad] of Object.entries(u.ads[k]||{})){
    test(/^(lf|lc|cf|rc|rf|first|third|home|dug1|dug3|upper|large|ribbon|field)$/.test(id.split(':')[0]));
    test(k==='faces'?/^[a-zA-Z0-9]+:[01]$/.test(id):!id.includes(':'));
    shape(ad,['mode','lock','locked','text','image','bg','logo','idx','style']);checkImg(ad.image);
   }
  }
 }
 if(u.vision)shape(u.vision,['clock','ribbon','aux','leftScale','rightScale','leftOffset','rightOffset']);
 if(u.events){
  shape(u.events,['preset','volume','homeOnly','start','score','hr']);check(u.events,'preset',['off','subtle','festive']);bound(u.events,'volume',0,100);
  for(const k of ['start','score','hr'])if(own(u.events,k)){
   const e=u.events[k];shape(e,['board','ribbon','lights','fireworks','track']);
   if(own(e,'track'))test(typeof e.track==='string'&&(e.track==='off'||ASSET.test(e.track)||/^preset:[a-zA-Z0-9-]+$/.test(e.track)));
  }
 }
}
function meta(input,{strict=false}={}){
 test(object(input)&&input.v===1,'新しい形式の球場です。対応する最新版に更新してください。');
 const u=cleanTree(input);
 if(strict)test(Object.keys(u).every(k=>META_FIELDS.includes(k)),'未対応の球場設定が含まれます。最新版で開いてください。');
 for(const k of ['locks','terraces','sections','landscape','benches','brand','ads','vision','events'])if(own(u,k))test(object(u[k]));
 if(own(u,'updatedAt'))test(Number.isSafeInteger(u.updatedAt)&&u.updatedAt>=0);
 if(strict)validateSettings(u);
 return u;
}
function savedShape(v){
 test(object(v)&&typeof v.id==='string'&&CUSTOM.test(v.id));
 if(own(v,'ultra'))meta(v.ultra,{strict:true});
 // Never reinterpret invalid source objects as numbers, colours or executable properties.
 for(const [key,x] of Object.entries(v))if(key!=='ultra')test(x===null||['number','boolean','string'].includes(typeof x));
 return v;
}
function strictSpec(spec,full=true){
 test(object(spec));
 if(full){
  test(typeof spec.name==='string'&&spec.name.trim().length>0);
  for(const k of ['left','leftCenter','center','rightCenter','right','wallHeight'])test(Number.isFinite(spec[k]));
 }
 cleanTree(spec);
 if(own(spec,'ultra'))meta(spec.ultra,{strict:true});
 const normalized=S().clampSpec(spec);
 const allowed=new Set([...Object.keys(normalized),'ultra']);
 for(const [k,v] of Object.entries(spec)){
  test(allowed.has(k));
  if(k!=='ultra')test(typeof v===typeof normalized[k]&&v===normalized[k]);
 }
 return full?normalized:spec;
}
function store(custom){
 try{if(custom)return custom;if(G.localStorage)return G.localStorage;}catch{}
 fail('この端末では保存を利用できません。ファイルに書き出してください。');
}
function raw(k,st){try{return st.getItem(k);}catch{fail('保存データを読み込めません。既存のデータは変更していません。');}}
function records(st=store()){
 const v=parse(raw(S().KEY,st)??'[]');test(Array.isArray(v));const ids=new Set();
 for(const spec of v){savedShape(spec);test(!ids.has(spec.id));ids.add(spec.id);}
 return v;
}
// localStorage.setItem replaces one value atomically. For an explicit multi-key
// restore retain old strings and roll back on quota, denied write or readback failure.
function commit(entries,st=store()){
 const prior=entries.map(([k,val])=>[k,raw(k,st),val]).filter(([,v,t])=>v!==t);
 const done=[];
 try{
  for(const [k,old,v] of prior){
   if(v==null)st.removeItem(k);else st.setItem(k,v);
   done.push([k,old]);if(st.getItem(k)!==v)fail();
  }
 }catch{
  let failed=false;
  for(const [k,old] of done.reverse())try{if(old===null)st.removeItem(k);else st.setItem(k,old);}catch{failed=true;}
  fail(failed?'書込エラーのため復元を完了できません。編集中の球場をファイルに書き出してください。':ERR);
 }
}
function nextId(ids){
 let id;
 do{
  const salt=G.crypto?.randomUUID?.()||[Date.now().toString(36),(++nextId.count).toString(36)].join('-');
  id='custom-ultra-'+salt;
 }while(ids.has(id));
 return id;
}
nextId.count=0;
function unique(name,taken){
 if(!taken.has(name))return name;
 for(let n=2;n<100000;n++){const suffix=' ('+n+')',result=name.slice(0,40-suffix.length)+suffix;if(!taken.has(result))return result;}
 fail();
}
function list(storage){
 const st=store(storage);
 return records(st).map(s=>({id:s.id,...S().clampSpec(s),updatedAt:stamp(s)})).sort((a,b)=>stamp(b)-stamp(a));
}
function revisions(st){
 const val=raw(PREVIOUS,st);if(val===null)return [];
 const v=unpack(parse(val));test(Array.isArray(v)&&v.length<=8);v.forEach(savedShape);return v;
}
function history(id,storage){return revisions(store(storage)).find(x=>x.id===id)||null;}
function persist(st,all,prev){
 const writes=[];
 if(prev){
  const recent=[prev,...revisions(st).filter(s=>s.id!==prev.id)].slice(0,8);
  writes.push([PREVIOUS,json(versioned(recent))]);
 }
 writes.push([S().KEY,json(all)]);commit(writes,st);
 S().register(st);
}
function save(spec,{asNew=false,storage}={}){
 const st=store(storage),all=records(st);
 test(object(spec));if(spec.ultra!=null)meta(spec.ultra,{strict:true});
 const prior=!asNew&&!S().isPreset(spec.id)&&spec.id?all.find(s=>s.id===spec.id):null;
 if(!asNew&&spec.id&&!S().isPreset(spec.id)&&!prior)fail('元の球場が削除されています。別名で保存してください。');
 if(prior&&stamp(prior)>0&&stamp(spec)>0&&stamp(spec)!==stamp(prior))fail('別の画面で更新された球場です。別名で保存してください。');
 const id=prior?.id||nextId(new Set(all.map(s=>s.id))),clean=S().clampSpec(spec);
 clean.name=unique(clean.name,new Set(S().effectiveSpecs(st).filter(s=>s.id!==id).map(s=>s.name)));
 const now=Math.max(Date.now(),stamp(prior)+1);
 if(clean.ultra)clean.ultra.updatedAt=now;
 const entry={id,...clean,updatedAt:now};
 if(prior)all[all.indexOf(prior)]=entry;else all.push(entry);
 persist(st,all,prior);return entry;
}
function remove(id,storage){
 const st=store(storage),all=records(st),prev=all.find(s=>s.id===id);
 if(!prev)return false;
 persist(st,all.filter(s=>s.id!==id),prev);return true;
}
function restore(id,storage){
 const st=store(storage),prev=history(id,st);test(prev,'直前の版がありません。');
 const current=records(st).find(v=>v.id===id),old={...prev,updatedAt:stamp(current)};
 if(old.ultra)old.ultra={...old.ultra,updatedAt:stamp(current)};
 return save(old,{asNew:!current,storage:st});
}
function draft(state,storage){
 const st=store(storage);test(object(state)&&object(state.spec));
 const value=cleanTree({...state,updatedAt:Date.now()},{max:1800000,limit:150000});
 if(value.spec.ultra)meta(value.spec.ultra,{strict:true});
 commit([[DRAFT,json(versioned(value))]],st);return value.updatedAt;
}
function checkDraft(text){
 const d=unpack(parse(text));test(object(d)&&object(d.spec));
 cleanTree(d,{max:1800000,limit:150000});
 for(const s of [d.spec,d.baseline,...(d.history?.past||[]),...(d.history?.future||[])])if(s?.ultra)meta(s.ultra,{strict:true});
 if(d.editId)test(CUSTOM.test(d.editId));
 return d;
}
function recover(storage){const r=raw(DRAFT,store(storage));return r===null?null:checkDraft(r);}
function discardDraft(storage){commit([[DRAFT,null]],store(storage));}
function restoreBackup(bundle,storage){
 test(bundle?.app==='nightball'&&bundle.version===1&&object(bundle.data));
 const st=store(storage),changes=[];
 for(const [key,v] of Object.entries(bundle.data)){
  if(!key.startsWith('nightball.'))continue;
  test(typeof v==='string');
  if(key===S().KEY)records({getItem:()=>v});
  if(key===DRAFT)checkDraft(v);
  if(key===PREVIOUS)revisions({getItem:()=>v});
  if(key===PARTS)copies(null,{getItem:()=>v});
  changes.push([key,v]);
 }
 test(changes.length>0);commit(changes,st);S().register(st);return changes.length;
}

// Parts are actual subsets: no unrelated team names, sounds, locks, or face art.
const PART_DEF={
 colors:{base:['wallColor','railColor','seatColor','adColor','turfColor','trackColor','clayColor','eyeColor','dugoutColor','roofColor'],ultra:['brand'],seat:['color','accent']},
 stands:{base:['standLayout','standRows','standSlope','crowd','seatColor'],ultra:[],seat:['type','tiers','rows','slope','color','accent','crowd','covered']},
 ads:{base:['adText','adColor'],ultra:['ads']},
 facilities:{base:['venue','roofShape','roofOpen','roofHeight','roofColor','boardPosition','boardWidth','boardHeight','boardElevation','boardStyle','lightCount','lightHeight','lightLayout','bullpen','dugoutOffset','dugoutSize','dugoutColor','eyeWidth','eyeHeight','eyeColor'],ultra:['backstop','benches','vision','events','canopy']}
};
function partial(s,part){
 const def=PART_DEF[part];test(own(PART_DEF,part));
 const out=pick(s,def.base),u=s.ultra;
 if(u){
  out.ultra={v:1,...pick(u,def.ultra)};
  if(part==='colors'&&u.benches)out.ultra.benches=Object.fromEntries(Object.entries(u.benches).map(([k,q])=>[k,pick(q,['color','interior'])]));
  if(def.seat&&u.sections)out.ultra.sections=Object.fromEntries(Object.entries(u.sections).map(([k,q])=>[k,pick(q,def.seat)]));
 }
 return out;
}
function pack(spec,part){
 const out=S().clampSpec(spec);
 if(out.ultra){delete out.ultra.updatedAt;meta(out.ultra,{strict:true});}
 return part==='all'?out:partial(out,part);
}
function checkedPayload(payload){
 test(payload?.v===2&&payload.kind==='park'&&own(LABELS,payload.part));
 const {data,part}=payload;
 test(payload.check===sum(json([part,data])));
 const spec=strictSpec(data,part==='all');
 if(part==='all')test(Object.keys(spec).length===Object.keys(data).length);
 if(part!=='all')test(json(partial(spec,part))===json(spec)&&Object.keys(spec).length>0);
 return {spec,part};
}
function payload(spec,part='all'){
 const data=pack(spec,part);const block={v:2,kind:'park',part,data,check:sum(json([part,data]))};
 checkedPayload(block);return block;
}
function applyPart(base,packet){
 test(object(packet)&&own(LABELS,packet.part));
 const {spec:s,part}=packet;
 if(part==='all')return strictSpec(s);
 const patch=partial(strictSpec(s,false),part),u=cleanTree(base.ultra||{v:1});
 const target={...base,ultra:u};
 const assign=(from,to,root='')=>{
  for(const [key,v] of Object.entries(from)){
   const k=root+key;
   if(key==='v'&&to===u)continue;
   if(u.locks?.[k]||u.locks?.['ultra.'+k]||(/^ads\.faces\.[^.]+$/.test(k)&&(to[key]?.lock||to[key]?.locked)))continue;
   if(object(v)){
    if(!object(to[key]))to[key]={};
    assign(v,to[key],k+'.');
   }else to[key]=v;
  }
 };
 const {ultra,...fields}=patch;
 assign(fields,target);if(ultra)assign(ultra,u);
 return {...S().clampSpec(target),...(base.id?{id:base.id}:{}),...(base.updatedAt?{updatedAt:base.updatedAt}:{})};
}
function copies(part=null,storage){
 const txt=raw(PARTS,store(storage));if(txt===null)return [];
 const items=unpack(parse(txt));test(Array.isArray(items)&&items.length<=PART_SIZE);
 return items.map(x=>({...checkedPayload(x.packet),title:label(x.title),updatedAt:x.updatedAt})).filter(x=>!part||x.part===part);
}
function savePart(spec,part,title,storage){
 const st=store(storage);
 test(own(PART_DEF,part));
 const prev=copies(null,st);test(prev.length<PART_SIZE,'部品棚がいっぱいです。不要な部品を削除してから保存してください。');
 const row={packet:payload(spec,part),title:label(title)||LABELS[part],updatedAt:Math.max(Date.now(),(prev[0]?.updatedAt||0)+1)};
 commit([[PARTS,json(versioned([row,...prev.map(x=>({packet:payload(x.spec,x.part),title:x.title,updatedAt:x.updatedAt}))]))]],st);
 return row.updatedAt;
}
function removePart(updatedAt,storage){
 const st=store(storage),txt=raw(PARTS,st);if(!txt)return;
 const arr=unpack(parse(txt));commit([[PARTS,json(versioned(arr.filter(x=>x.updatedAt!==updatedAt)))]],st);
}
function b64(bytes){
 let binary='';for(let n=0;n<bytes.length;n+=0x4000)binary+=String.fromCharCode(...bytes.subarray(n,n+0x4000));
 return btoa(binary);
}
function un64(s){try{const raw=atob(s),buf=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i);return buf;}catch{fail();}}
function share(spec,part='all'){
 const packed=payload(spec,part);
 const code='NB2.PARK.'+b64(new TextEncoder().encode(json(packed))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 test(code.length<=MAX_LENGTH,TOO_LONG);return code;
}
function decode(code){
 const text=String(code||'').trim();test(text.length<=MAX_LENGTH,TOO_LONG);
 if(text.startsWith('NB1.PARK.')){
  const p=G.NightShare.decode(text);test(p.ok,p.error);test(p.kind==='park'&&!own(p.data,'ultra'));
  return {part:'all',spec:S().clampSpec(p.data)};
 }
 test(/^NB2\.PARK\.[\w-]+$/.test(text),'球場用の NB1 / NB2 コードを入力してください。');
 const body=text.slice(9).replace(/-/g,'+').replace(/_/g,'/');
 const bytes=un64(body);test(b64(bytes).replace(/=+$/,'')===body);
 return checkedPayload(parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
// Only resolved dimensions and bundled appearance properties cross the network.
// The guest must acknowledge this exact, validated manifest before starting.
// No media IDs, advertising text, local paths, generation history or saved IDs.
function online(spec){
 const {ultra,adText,...data}=S().clampSpec(spec);
 if(ultra){
  const view=pick(ultra,['template','mowAngle','canopy','backstop','finish','boardShift','boardDepth','lightTurn']);
  if(Array.isArray(ultra.landscape?.features))view.landscape=pick(ultra.landscape,['features','angle','distance','elevation']);
  if(ultra.sections){
   view.sections={};
   for(const key of ['lf','lc','cf','rc','rf','first','third','home'])if(ultra.sections[key])view.sections[key]=pick(ultra.sections[key],PART_DEF.stands.seat);
  }
  // A terrace is decorative after committing: the nine actual anchors are
  // already in data. Its former position is only for building the rear deck.
  if(ultra.terraces){
   view.terraces={};
   for(const k of ['left','right'])if(ultra.terraces[k])view.terraces[k]=pick(ultra.terraces[k],['depth','dist','heights','detailShape']);
  }
  data.ultra={v:1,...view};
 }
 return {...data,parkProtocol:1,parkCheck:sum(json(data))};
}
function fromOnline(packet){
 test(object(packet)&&packet.parkProtocol===1);
 const {parkProtocol,parkCheck,...data}=packet;
 // Canonical field order is generated locally, including all nine heights.
 const normal=online(strictSpec(data));test(parkCheck===normal.parkCheck&&json(normal)===json(packet));
 return S().clampSpec(data);
}
// Media never enters localStorage. Assets are content-addressed; only explicitly
// checked and rights-confirmed items enter an exported bundle, not their filenames.
const TYPES={
 'image/png':'png','image/jpeg':'jpg','image/webp':'webp',
 'audio/wav':'wav','audio/x-wav':'wav','audio/ogg':'ogg','audio/mpeg':'mp3','audio/webm':'webm','audio/mp4':'m4a'
};
const bytesLimit=type=>(type.startsWith('image/')?5:12)*1024*1024;
const MEDIA_MSG='画像はPNG・JPEG・WebP（5MB以内）、音声はMP3・WAV・OGG・WebM・M4A（12MB以内）を選んでください。';
async function hash(bytes){
 test(G.crypto?.subtle,'安全な接続またはローカル環境で素材を取り込んでください。');
 const digest=await G.crypto.subtle.digest('SHA-256',bytes);
 return 'su-'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
async function inspect(file){
 const {type,size}=file||{};test(own(TYPES,type)&&size>10&&size<=bytesLimit(type),MEDIA_MSG);
 const bytes=new Uint8Array(await file.arrayBuffer()),sig=String.fromCharCode(...bytes.subarray(0,12));
 const valid={
  png:sig.startsWith('\x89PNG\r\n\x1a\n'),jpg:sig.startsWith('\xff\xd8\xff'),webp:sig.startsWith('RIFF')&&sig.endsWith('WEBP'),
  wav:sig.startsWith('RIFF')&&sig.endsWith('WAVE'),ogg:sig.startsWith('OggS'),mp3:sig.startsWith('ID3')||bytes[0]===255&&(bytes[1]&224)===224,
  webm:sig.startsWith('\x1aE\xdf\xa3'),m4a:sig.slice(4,8)==='ftyp'
 };
 test(valid[TYPES[type]]&&size===bytes.length,MEDIA_MSG);
 if(type.startsWith('image/')){
  test(typeof G.createImageBitmap==='function','この端末では画像を確認できません。');
  if(type==='image/png'){const dv=new DataView(bytes.buffer);test(size>=24&&dv.getUint32(16)*dv.getUint32(20)<=16777216,'画像が大きすぎます。');}
  const img=await G.createImageBitmap(file).catch(()=>fail('画像を展開できません。'));
  const ok=img.width&&img.height&&img.width<=8192&&img.height<=8192&&img.width*img.height<=16777216;
  img.close();test(ok,'画像が大きすぎます。1,677万画素以内に縮小してください。');
 }else{
  test(typeof G.Audio==='function','この端末では音声を確認できません。');
  await new Promise((resolve,reject)=>{
   const a=new G.Audio(),url=URL.createObjectURL(file);
   const end=ok=>{clearTimeout(timeout);a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');a.load();URL.revokeObjectURL(url);if(ok)resolve();else reject(new Error('音声を再生できません。10分以内の対応ファイルを選択してください。'));};
   const timeout=setTimeout(()=>end(false),8000);
   a.onloadedmetadata=()=>end(a.duration>0&&a.duration<=600);a.onerror=()=>end(false);a.preload='metadata';a.src=url;
  });
 }
 const id=await hash(bytes);
 return {id,type,size,name:label(String(file.name||'').split(/[\\/]/).pop(),90)||('素材-'+id.slice(3,10)+'.'+TYPES[type]),blob:file};
}
function db(){
 return new Promise((resolve,reject)=>{
  const req=G.indexedDB?.open('nightball-stadium-assets',1);
  const bad=()=>reject(new Error('素材保存を利用できません。端末の保存権限を確認してください。'));
  if(!req){bad();return;}
  req.onupgradeneeded=()=>req.result.createObjectStore('assets',{keyPath:'id'});
  req.onerror=bad;req.onblocked=bad;req.onsuccess=()=>resolve(req.result);
 });
}
async function transact(mode,run){
 const instance=await db();
 try{return await new Promise((resolve,reject)=>{
  const tx=instance.transaction('assets',mode),os=tx.objectStore('assets');let req;
  tx.oncomplete=()=>resolve(req?.result);tx.onerror=tx.onabort=()=>reject(new Error(ERR));
  try{req=run(os);}catch(e){tx.abort();reject(e);}
 });}finally{instance.close();}
}
const details=x=>pick(x,['id','name','type','size']);
async function putAsset(file){const x=await inspect(file);await transact('readwrite',s=>s.put(x));return details(x);}
async function rowFor(id){
 if(!ASSET.test(id))return null;
 try{return await transact('readonly',s=>s.get(id))||null;}catch{return null;}
}
async function asset(id){return (await rowFor(id))?.blob||null;}
function refs(obj){
 const found=new Set();
 function walk(v){
  if(typeof v==='string'&&ASSET.test(v))found.add(v);
  else if(v&&typeof v==='object')Object.values(v).forEach(walk);
 }
 walk(obj);return [...found];
}
async function assets(spec){
 const rows=[];
 for(const id of refs(spec?.ultra)){const r=await rowFor(id);rows.push(r?details(r):{id,missing:true,name:'未取得の素材 '+id.slice(3,10),size:0});}
 return rows;
}
async function exportFile(spec,selectedIds=[],part='all'){
 const packet=payload(spec,part),wanted=new Set(selectedIds),media=[];
 test(wanted.size<=24,'素材は最大24点までです。');
 const available=refs(packet.data.ultra);let size=0;
 for(const id of wanted){
  test(available.includes(id),'選択範囲に含まれない素材です。');
  const row=await rowFor(id);test(row,'指定の素材が見つかりません。');
  size+=row.size;test(size<=32*1024*1024,'素材は合計32MB以内にしてください。');
  const bytes=new Uint8Array(await row.blob.arrayBuffer());test(await hash(bytes)===id);
  media.push({id,type:row.type,bytes:b64(bytes)});
 }
 const text=json({app:'nightball.park',version:2,packet,media});
 const name=(label(spec.name)||'球場').replace(/[\\/:*?"<>|]/g,'_');
 return new File([text],name+'-'+LABELS[part]+'.nbpark',{type:'application/json'});
}
async function importFile(file){
 test(file?.size>0&&file.size<=FILE_LIMIT,'球場ファイルは48MB以内です。');
 const doc=parse(await file.text());
 test(doc?.app==='nightball.park'&&doc.version===2&&Array.isArray(doc.media)&&doc.media.length<=24);
 const packet=checkedPayload(doc.packet),available=new Set(refs(packet.spec.ultra)),rows=[];
 let size=0;
 for(const entry of doc.media){
  const {id,type,bytes}=entry;
  test(available.delete(id)&&ASSET.test(id)&&own(TYPES,type)&&typeof bytes==='string'&&bytes.length<=bytesLimit(type)*4/3+8);
  const arr=un64(bytes);size+=arr.length;test(size<=32*1024*1024);
  const row=await inspect(new File([arr],'共有素材-'+id.slice(3,10)+'.'+TYPES[type],{type}));
  test(row.id===id,'素材の内容が一致しません。取込を中止しました。');rows.push(row);
 }
 // No IndexedDB writes until *all* references, sizes, file types and hashes match.
 if(rows.length)await transact('readwrite',os=>{for(const row of rows){const q=os.get(row.id);q.onsuccess=()=>{if(!q.result)os.add(row);};}});
 return {...packet,included:rows.length,omitted:available.size};
}

// The editor owns navigation, history and dirty state; this panel only commits
// storage operations and hands validated results to the editor's callbacks.
function panel(host,opts){
 const {spec,section='save',onSave,onError,onMatch,onDelete,notify,update}=opts;
 const root=document.createElement('div');root.className='nbsd';host.replaceChildren(root);
 const alive=()=>root.parentNode===host&&host.isConnected;
 const el=(tag,txt,cls,parent=root)=>{
  const n=document.createElement(tag);if(txt!=null)n.textContent=txt;
  if(cls)n.className='nbsd-'+cls;parent.append(n);return n;
 };
 const note=(s,p)=>el('p',s,'note',p);
 const error=el('p','','error');error.hidden=true;error.setAttribute('role','alert');
 const report=e=>{
  if(!alive())return;
  error.textContent=e?.message||BAD;error.hidden=false;
  error.scrollIntoView({block:'nearest'});onError?.(e instanceof Error?e:new Error(BAD));
 };
 const protect=fn=>async e=>{
  error.hidden=true;
  try{await fn(e);}catch(err){report(err);}
 };
 const btn=(id,s,handler,parent=root,cls='')=>{
  const b=el('button',s,cls,parent);b.type='button';b.dataset.nbsd=id;
  b.addEventListener('click',protect(handler));return b;
 };
 const wrap=(s,field,p=root)=>{
  const l=el('label',s,'label',p);l.append(field);return field;
 };
 const input=(name,txt,val='',p=root)=>{
  const f=document.createElement('input');f.type='text';f.dataset.nbsd=name;f.maxLength=40;f.value=val;return wrap(txt,f,p);
 };
 const statuses=el('div','','status');statuses.setAttribute('role','status');
 const status=s=>{statuses.textContent=s;notify?.(s);};
 const pretty=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
 const compact=t=>new Date(t).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
 const id=spec.id||opts.editId;
 const existing=id&&!S().isPreset(id);
 const current=()=>({...spec,id:existing?id:undefined});
 const name=()=>label(spec.name)||'マイスタジアム';
 const apply=(packet)=>{
  const full=packet.part==='all',title=LABELS[packet.part];
  const next=full?packet.spec:applyPart(spec,packet);
  update(next,full?'共有球場を開く':title+'を取り込む',{asNew:full});

 };
 if(section==='save'){
  el('h4',existing?'保存先：'+name():'新しい球場を保存');
  note('「保存」では使用球場は変わりません。対戦に使うときだけ、試合設定に引き継ぎます。');
  btn('match','保存してこの球場で対戦',()=>{const saved=save(current());onSave?.(saved);onMatch(saved);},root,'main');
  const alt=input('copy-name','別名で保存',name());
  btn('copy','複製して保存',()=>{
   test(label(alt.value),'別名を入力してください。');
   const saved=save({...spec,name:alt.value},{asNew:true});
   onSave(saved);notify?.('「'+saved.name+'」を別の球場として保存しました。');
  });
  if(existing){
   try{
    const prev=history(id);
    if(prev){
     el('h4','直前の保存版');note(prev.name+(stamp(prev)?' · '+compact(stamp(prev)):'')+'（最近更新した8球場まで）');
     btn('restore','直前の版を編集画面に戻す',()=>{
      const recovered=S().clampSpec(prev);
      if(recovered.ultra)recovered.ultra.updatedAt=stamp(spec);
      update({...recovered,id,updatedAt:stamp(spec)},'直前の保存版へ戻す');
     });
    }
   }catch(e){report(e);}
   btn('delete','この球場を削除',()=>{
    if(!G.confirm('「'+name()+'」を保存一覧から削除しますか？'))return;
    test(remove(id),'この球場はすでに削除されています。');
    onDelete?.(id);
   },root,'danger');
  }
  note('空き容量が足りない場合は「共有」からファイルに書き出せます。部品の保存・再利用も「共有」から。');
 }else if(section==='import'){
  el('h4','球場・部品を読み込む');
  note('球場全体は新規として開きます。部品は編集中の球場に適用し、固定した項目は残します。');
  const area=wrap('共有コード',document.createElement('textarea'));area.rows=4;area.placeholder='NB1.PARK.… / NB2.PARK.…';area.dataset.nbsd='paste';area.spellcheck=false;
  btn('read','コードを読み込む',()=>apply(decode(area.value)),root,'main');
  el('h4','素材付きファイルにも対応');
  const f=document.createElement('input');f.type='file';f.accept='.nbpark,application/json';f.dataset.nbsd='file';
  wrap('球場ファイル（.nbpark）',f);
  btn('import','ファイルを読み込む',async()=>{
   const file=f.files?.[0];test(file,'先に球場ファイルを選んでください。');
   test(file.size<=FILE_LIMIT,'球場ファイルは48MB以内です。');
   if(!G.confirm('「'+file.name+'」('+pretty(file.size)+') を開き、含まれる画像・音源を端末に保存しますか？'))return;
   const result=await importFile(file);
   if(!alive())return;
   apply(result);
   if(result.included||result.omitted)notify?.(result.included+'点の素材を取り込み、'+result.omitted+'点は同梱なし。未取得の場合は標準表示・音に切り替わります。');
  });
  note('20,000文字を超えるコードや、画像・音源付きの作品はファイルで受け取ってください。');
 }else{
  el('h4','共有する範囲');
  const select=el('select');select.dataset.nbsd='part';select.setAttribute('aria-label','共有する範囲');
  for(const [k,v] of Object.entries(LABELS)){const opt=el('option',v,null,select);opt.value=k;}
  const partArea=el('div','','group');
  const title=input('part-name','部品名','',partArea);
  btn('shelf-save','この端末の部品棚に保存',()=>{
   savePart(spec,select.value,title.value||name()+'・'+LABELS[select.value]);title.value='';drawShelf();status('部品を保存しました。');
  },partArea);
  const shelf=el('div','','shelf',partArea);
  function drawShelf(){
   shelf.replaceChildren();
   try{
    const items=copies(select.value);
    if(!items.length){note('この種類の部品はまだありません。',shelf);return;}
    for(const item of items){
     const row=el('div','','row',shelf);
     btn('shelf-use',item.title+' を適用',()=>apply(item),row);
     const del=btn('shelf-del','削除',()=>{
      if(G.confirm('部品「'+item.title+'」を削除しますか？')){removePart(item.updatedAt);drawShelf();}
     },row,'danger');del.setAttribute('aria-label',item.title+'を削除');
    }
   }catch{note('部品棚は利用できません。ファイルへの書き出しは可能です。',shelf);}
  }
  const area=wrap('共有コード（画像・音源なし）',document.createElement('textarea'));
  area.dataset.nbsd='code';area.readOnly=true;area.rows=2;area.onfocus=()=>area.select();
  const count=note('');
  const copy=btn('copy-code','コードをコピー',async()=>{
    area.select();
    try{await G.navigator.clipboard.writeText(area.value);status('コードをコピーしました。');}
    catch{status('コードを選択しました。端末のコピー操作を使ってください。');}
  });
  el('h4','ファイルに書き出す');
  const media=el('div','','media');
  const selected=new Map();
  const totals=note('');
  const rightsBox=el('label',null,'check'),rights=el('input',null,null,rightsBox);
  rights.type='checkbox';rights.dataset.nbsd='rights';el('span','選択した素材を再配布する権利があります',null,rightsBox);
  const download=btn('download','球場ファイルを保存',async()=>{
   test(!selected.size||rights.checked,'再配布できる素材だけを選択してください。');
   const gen=sequence,file=await exportFile(spec,[...selected.keys()],select.value);
   if(!alive()||sequence!==gen)return;
   const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);status('書き出しを開始しました（'+pretty(file.size)+'）。');
  },root,'main');
  const tally=()=>{
   const n=[...selected.values()].reduce((sum,m)=>sum+m.size,0);
   totals.textContent=selected.size?'選択：'+selected.size+'点 · '+pretty(n)+' ／ 32 MBまで':'素材ファイルは含めません。';
   rightsBox.hidden=selected.size===0;download.disabled=n>32*1024*1024||selected.size>24||!!selected.size&&!rights.checked;
  };
  rights.onchange=tally;
  let sequence=0;
  async function render(){
   const gen=++sequence,part=select.value;
   partArea.hidden=part==='all';if(!partArea.hidden)drawShelf();
   area.value='';statuses.textContent='';error.hidden=true;
   try{area.value=share(spec,part);count.textContent=area.value.length.toLocaleString('ja-JP')+' / 20,000 文字';}
   catch(e){count.textContent=e.message;}
   copy.disabled=!area.value;area.hidden=!area.value;
   selected.clear();media.replaceChildren();rights.checked=false;tally();
   const rows=await assets(pack(spec,part));
   if(!alive()||gen!==sequence)return;
   if(!rows.length)note('持ち込んだ画像や音源はありません。',media);
   else note('含めたい画像・音源だけを選択。未取得の素材は標準表示・音になります。',media);
   for(const row of rows){
    const line=el('label',null,'check',media),check=el('input',null,null,line);check.type='checkbox';check.disabled=!!row.missing;
    el('span',row.name+(row.missing?' · 未取得':' · '+pretty(row.size)),null,line);
    check.onchange=()=>{if(check.checked)selected.set(row.id,row);else selected.delete(row.id);rights.checked=false;tally();};
   }
  }
  select.onchange=protect(render);render().catch(report);
 }
 return ()=>root.remove();
}
G.NightStadiumData=Object.freeze({meta,records,savedShape,save,remove,list,history,restore,draft,recover,discardDraft,restoreBackup,share,decode,applyPart,copies,savePart,removePart,online,fromOnline,putAsset,asset,assets,exportFile,importFile,panel,parts:LABELS});
})();
