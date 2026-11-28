/* Custom team definitions use compact, validated deltas on the Samsung roster.
   Local edits never mutate the league clubs; remote definitions are session-only. */
(()=>{
'use strict';
const KEY='nightball.customTeams',DEFAULT_ID='custom-team-mochinyami',BASE='kbo-ss';
const ID=/^custom-team-[a-z0-9-]{1,64}$/, MODELS=['mochi','mochi-lion','normal'];
const fields={b:['contact','power','run','field','arm'],p:['velocity','control','movement','stamina']};
const base=NightTeams.get(BASE),originalGet=NightTeams.get.bind(NightTeams);
const cleanText=(v,max)=>typeof v==='string'?v.replace(/[<>&"'\x00-\x1f]/g,'').trim().slice(0,max):'';
const defaultDef={id:DEFAULT_ID,name:'もちにゃみライオンズ',short:'もちにゃみ',model:'mochi',park:globalThis.NightStadium?.MOCHI_FACE_ID||base.park,parkRevision:1,nameRevision:1,edits:{}};
const MOCHI_NAME='もちにゃみ';
const mochiDefault=d=>d.id===DEFAULT_ID||d.model==='mochi'||d.model==='mochi-lion';
const players=[...base.batters,...base.pitchers],byId=new Map(players.map(p=>[p.id,p]));
const local=new Map(),remote=new Map();
function validate(raw){
 if(!raw||typeof raw.id!=='string'||!ID.test(raw.id)||!cleanText(raw.name,24)||!MODELS.includes(raw.model))return null;
 const edits={};
 for(const [id,e] of Object.entries(raw.edits&&typeof raw.edits==='object'&&!Array.isArray(raw.edits)?raw.edits:{}).slice(0,players.length+10)){
  const p=byId.get(id);if(!p||!e||typeof e!=='object')continue;
  const delta={},name=cleanText(e.name,24);if(name&&name!==(mochiDefault(raw)?MOCHI_NAME:p.name)&&!(raw.id===DEFAULT_ID&&raw.nameRevision!==1))delta.name=name;
  for(const k of fields[p.pos==='P'?'p':'b']){
   const n=e[k];if(typeof n==='number'&&Number.isFinite(n)){
    const v=Math.max(k==='velocity'?100:1,Math.min(k==='velocity'?165:99,Math.round(n)));
    if(v!==p[k])delta[k]=v;
   }
  }
  if(Object.keys(delta).length)edits[id]=delta;
 }
 return {id:raw.id,name:cleanText(raw.name,24),short:cleanText(raw.short,12)||cleanText(raw.name,12),model:raw.model,nameRevision:1,parkRevision:1,
  park:raw.id===DEFAULT_ID&&raw.parkRevision!==1&&raw.park===base.park?defaultDef.park:NightPlayers.parks.some(p=>p.id===raw.park&&(!p.custom||p.preset))?raw.park:defaultDef.park,edits};
}
const clone=v=>JSON.parse(JSON.stringify(v));
function make(raw){
 const d=validate(raw);if(!d)return null;
 const pid=id=>d.id+'/'+id;
 const copy=p=>{
  const alias=mochiDefault(d)?MOCHI_NAME:p.name,name=d.edits[p.id]?.name||alias;
  return {...clone(p),...d.edits[p.id],name,...(mochiDefault(d)?{romanizedName:name===MOCHI_NAME?'Mochinyami':name}:{}),
   id:pid(p.id),sourcePlayerId:p.id,teamId:d.id,club:d.name};
 };
 return {...base,id:d.id,name:d.name,short:d.short,mark:'SL',scoreMark:null,logo:'./assets/clubs/mochi-lions.svg',
  color:'#1259ab',accent:'#ffffff',park:d.park,custom:true,customModel:d.model,uniformBaseId:BASE,customDefinition:d,
  batters:base.batters.map(copy),pitchers:base.pitchers.map(copy),startingOrder:base.startingOrder.map(pid),
  startingFielding:Object.fromEntries(Object.entries(base.startingFielding).map(([pos,id])=>[pos,pid(id)])),
  startingPitcherId:base.startingPitcherId?pid(base.startingPitcherId):undefined,previousStartingOrder:base.previousStartingOrder?.map(pid)};
}
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[];}catch{return [];}}
function refresh(){
 const defs=[defaultDef,...load()];local.clear();
 for(const d of defs.slice(0,33)){const c=make(d);if(c)local.set(c.id,c);}
 NightTeams.custom=[...local.values()];
 for(const key of ['matchTeams','playable']){
  const list=NightTeams[key];if(!list)continue;
  list.splice(0,list.length,...list.filter(c=>!ID.test(c.id)),...NightTeams.custom);
 }
 // Revalidate stored custom leagues when another team is added.
 globalThis.NightLeague?.register();
}
function persist(defs){try{localStorage.setItem(KEY,JSON.stringify(defs));refresh();return true;}catch{return false;}}
function upsert(raw){
 const d=validate(raw);if(!d)return null;
 const defs=load().filter(x=>x?.id!==d.id&&validate(x));
 if(defs.length>=32||!persist([...defs,d]))return null;
 return local.get(d.id);
}
function create(raw=defaultDef){
 if(local.size>=32)return null;
 let id;do{id='custom-team-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);}while(local.has(id));
 return upsert({...raw,id});
}
function reset(id){return id===DEFAULT_ID?persist(load().filter(x=>x?.id!==id)):false;}
function wire(club){return club?.customDefinition?clone(club.customDefinition):null;}
function receive(id,def){
 if(!ID.test(String(id)))return (NightTeams.matchTeams||[]).find(c=>c.id===id)||null;
 const c=make(def);if(!c||c.id!==id)return null;
 remote.set(c.id,c);if(remote.size>16)remote.delete(remote.keys().next().value);
 return c;
}
NightTeams.get=id=>local.get(id)||remote.get(id)||originalGet(id);
const api={KEY,DEFAULT_ID,fields,MODELS,validate,make,upsert,create,reset,refresh,wire,receive,clearRemote:()=>remote.clear(),get:id=>local.get(id),list:()=>[...local.values()],original:id=>byId.get(id)};
globalThis.NightCustomTeams=window.NightCustomTeams=api;
refresh();
})();
