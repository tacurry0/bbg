/* Custom team definitions use compact, validated deltas on a validated source roster.
   Local edits never mutate the league clubs; remote definitions are session-only. */
(()=>{
'use strict';
const KEY='nightball.customTeams',DEFAULT_ID='custom-team-mochinyami',BASE='kbo-ss',MIE_ID='custom-team-miichan',MIE_BASE='npb-l',MOMONGA_ID='custom-team-momonga',MOMONGA_BASE='npb-g',YOSI_ID='custom-team-yosistamp',YOSI_BASE='npb-f',UG_ID='custom-team-studio-ug',UG_BASE='npb-db';
const ID=/^custom-team-[a-z0-9-]{1,64}$/, MODELS=['mochi','mochi-lion','mie','momonga','yosi','studio-ug','normal'];
const fields={b:['contact','power','run','field','arm'],p:['velocity','control','movement','stamina']};
const base=NightTeams.get(BASE),originalGet=NightTeams.get.bind(NightTeams);
const cleanText=(v,max)=>typeof v==='string'?v.replace(/[<>&"'\x00-\x1f]/g,'').trim().slice(0,max):'';
const defaultDef={id:DEFAULT_ID,name:'もちにゃみライオンズ',short:'もちにゃみ',model:'mochi',park:globalThis.NightStadium?.MOCHI_FACE_ID||base.park,parkRevision:1,nameRevision:1,edits:{}};
const mieBase=originalGet(MIE_BASE);
const mieDef={id:MIE_ID,baseId:MIE_BASE,name:'まいにちみーちゃん',short:'みーちゃん',model:'mie',park:globalThis.NightStadium?.MIE_FACE_ID||mieBase.park,parkRevision:1,nameRevision:1,edits:{}};
const momongaBase=originalGet(MOMONGA_BASE);
const momongaDef={id:MOMONGA_ID,baseId:MOMONGA_BASE,name:'モモンガ',short:'モモンガ',model:'momonga',park:globalThis.NightStadium?.MOMONGA_FACE_ID||momongaBase.park,parkRevision:2,nameRevision:1,edits:{}};
const yosiBase=originalGet(YOSI_BASE);
const yosiDef={id:YOSI_ID,baseId:YOSI_BASE,name:'ヨッシースタンプ',short:'ヨッシースタンプ',model:'yosi',park:globalThis.NightStadium?.YOSI_FACE_ID||yosiBase.park,parkRevision:1,nameRevision:1,edits:{}};
const ugBase=originalGet(UG_BASE);
const ugDef={id:UG_ID,baseId:UG_BASE,name:'スタジオUG',short:'UG',model:'studio-ug',park:'tokyo-dome',parkRevision:1,nameRevision:1,edits:{}};
const UG_TYPES=['rabbit','panda','kitten','mouse','grumpy','frog','kappa','fox','piko','tanuki'];
const UG_NAMES=['ラブラビット','ごきげんぱんだ','さえないこねこ','こねずみ','わるめのねこ','ぽけぽけかえる','かっぱ','金田こん','考えすぎぴこちゃん','たぬき'];
const ugPositions={CF:'rabbit','2B':'kitten',SS:'fox','1B':'panda','3B':'tanuki',LF:'mouse',RF:'grumpy',C:'kappa'};
const ugOrder=['rabbit','kitten','fox','panda','tanuki','mouse','grumpy','kappa','frog'];
const ugAssigned=new Map();
for(const [pos,type] of Object.entries(ugPositions)){const id=ugBase.startingFielding[pos];if(id)ugAssigned.set(id,type);}
for(const id of ugBase.startingOrder)if(!ugAssigned.has(id))ugAssigned.set(id,'frog');
ugAssigned.set(ugBase.startingPitcherId,'piko');
function studioUGTypeFor(club,profile){
 const type=profile?.ugCharacter??club?.ugModels?.[profile?.no];
 return UG_TYPES.includes(type)?type:'rabbit';
}
const ugType=p=>ugAssigned.get(p.id)||UG_TYPES[Math.max(0,[...ugBase.batters,...ugBase.pitchers].findIndex(q=>q.id===p.id))%10];
const YOSI_TYPES=['rabbit','bear','cat','pig','dog','chick'],YOSI_NAMES=['うさぎさん','くまさん','ぬこさま','ぶたさん','いぬさん','ひよこさん'],YOSI_ROMAN=['Usagi','Kuma','Nuko','Buta','Inu','Hiyoko'];
const yosiOrder=['rabbit','chick','cat','bear','pig','dog','rabbit','cat','bear'];
const yosiType=p=>{const i=yosiBase.startingOrder.indexOf(p.id);return i>=0?yosiOrder[i%9]:p.id===yosiBase.startingPitcherId?'pig':YOSI_TYPES[Math.max(0,[...yosiBase.batters,...yosiBase.pitchers].findIndex(q=>q.id===p.id))%6];};
const MOMONGA_NAME='モモンガ';
const MOMONGA_FORMS=['normal','mushroom','crab','broccoli','doctor','random'],MOMONGA_FORM_NAMES=['通常モモンガ','キノコモモンガ','カニモモンガ','ブロッコリーモモンガ','医者ンガ','ランダム'];
const MIE_FORMS=Object.freeze(['smile','round-eyes','brow-marks','blush','tears']);
const MIE_FORM_NAMES=Object.freeze(['にっこり','黒い丸目','おでこの線','ピンクのほっぺ','涙']);
function formHash(key){
 let h=2166136261;
 for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619);
 return h>>>0;
}
function resolveMomongaForm(form,seed='',id=''){
 if(form!=='random')return MOMONGA_FORMS.includes(form)?form:'normal';
 return MOMONGA_FORMS[formHash(seed+'/'+id)%5];
}
function momongaFormFor(club,profile,seed=''){
 if(club?.customModel!=='momonga')return 'normal';
 const form=profile?.momongaForm||club.momongaForms?.[profile?.no]||'random';
 return resolveMomongaForm(form,seed,profile?.id??(club.id+'/'+profile?.no));
}
function characterFormFor(club,profile,seed='',side=''){
 if(club?.customModel!=='mie')return momongaFormFor(club,profile,seed);
 const key=[seed,side,club.id,profile?.id??profile?.no].join('/');
 return MIE_FORMS[formHash(key)%MIE_FORMS.length];
}
const MOCHI_NAME='もちにゃみ',MIE_NAME='みーちゃん';
const baseFor=d=>originalGet(d.baseId||BASE);
const defaultsFor=d=>d.baseId===UG_BASE?ugDef:d.baseId===YOSI_BASE?yosiDef:d.baseId===MOMONGA_BASE?momongaDef:d.baseId===MIE_BASE?mieDef:defaultDef;
const aliasFor=(d,p)=>d.baseId===UG_BASE?UG_NAMES[UG_TYPES.indexOf(ugType(p))]:d.baseId===YOSI_BASE?YOSI_NAMES[YOSI_TYPES.indexOf(yosiType(p))]:d.baseId===MOMONGA_BASE?MOMONGA_NAME:d.baseId===MIE_BASE?MIE_NAME:mochiDefault(d)?MOCHI_NAME:p.name;
const mochiDefault=d=>d.id===DEFAULT_ID||d.model==='mochi'||d.model==='mochi-lion';
const roster=b=>[...b.batters,...b.pitchers];
const byId=new Map([...roster(base),...roster(mieBase),...roster(momongaBase),...roster(yosiBase),...roster(ugBase)].map(p=>[p.id,p]));
const local=new Map(),remote=new Map();
function validate(raw){
 if(!raw||typeof raw.id!=='string'||!ID.test(raw.id)||!cleanText(raw.name,24)||!MODELS.includes(raw.model))return null;
 const baseId=raw.baseId||(raw.id===UG_ID?UG_BASE:raw.id===YOSI_ID?YOSI_BASE:raw.id===MOMONGA_ID?MOMONGA_BASE:raw.id===MIE_ID?MIE_BASE:BASE);
 if(![BASE,MIE_BASE,MOMONGA_BASE,YOSI_BASE,UG_BASE].includes(baseId)||raw.id===DEFAULT_ID&&baseId!==BASE||raw.id===MIE_ID&&baseId!==MIE_BASE||raw.id===MOMONGA_ID&&baseId!==MOMONGA_BASE||raw.id===YOSI_ID&&baseId!==YOSI_BASE||raw.id===UG_ID&&baseId!==UG_BASE||raw.model==='studio-ug'&&baseId!==UG_BASE||raw.model==='yosi'&&baseId!==YOSI_BASE)return null;
 const source=baseFor({baseId}),template=defaultsFor({baseId}),players=roster(source),sourceById=new Map(players.map(p=>[p.id,p]));
 const edits={};
 for(const [id,e] of Object.entries(raw.edits&&typeof raw.edits==='object'&&!Array.isArray(raw.edits)?raw.edits:{}).slice(0,players.length+10)){
  const p=sourceById.get(id);if(!p||!e||typeof e!=='object')continue;
  const delta={},name=cleanText(e.name,24);if(baseId===UG_BASE&&UG_TYPES.includes(e.ugCharacter)&&e.ugCharacter!==ugType(p))delta.ugCharacter=e.ugCharacter;if(baseId===YOSI_BASE&&YOSI_TYPES.includes(e.mascot)&&e.mascot!==yosiType(p))delta.mascot=e.mascot;if(name&&name!==(baseId===UG_BASE?UG_NAMES[UG_TYPES.indexOf(delta.ugCharacter||ugType(p))]:baseId===YOSI_BASE?YOSI_NAMES[YOSI_TYPES.indexOf(delta.mascot||yosiType(p))]:aliasFor({...raw,baseId},p))&&!(raw.id===DEFAULT_ID&&raw.nameRevision!==1))delta.name=name;
  if(raw.model==='momonga'&&MOMONGA_FORMS.includes(e.momongaForm)&&e.momongaForm!=='random')delta.momongaForm=e.momongaForm;
  for(const k of fields[p.pos==='P'?'p':'b']){
   const n=e[k];if(typeof n==='number'&&Number.isFinite(n)){
    const v=Math.max(k==='velocity'?100:1,Math.min(k==='velocity'?165:99,Math.round(n)));
    if(v!==p[k])delta[k]=v;
   }
  }
  if(Object.keys(delta).length)edits[id]=delta;
 }
 const parkRevision=raw.id===MOMONGA_ID?2:1;
 const migratePark=[DEFAULT_ID,MOMONGA_ID].includes(raw.id)&&raw.parkRevision!==parkRevision&&raw.park===source.park;
 return {id:raw.id,baseId,name:cleanText(raw.name,24),short:cleanText(raw.short,12)||cleanText(raw.name,12),model:raw.model,nameRevision:1,parkRevision,
  park:migratePark?template.park:NightPlayers.parks.some(p=>p.id===raw.park&&(!p.custom||p.preset))?raw.park:template.park,edits};
}
const clone=v=>JSON.parse(JSON.stringify(v));
function make(raw){
 const d=validate(raw);if(!d)return null;
 const base=baseFor(d),mie=d.baseId===MIE_BASE,momonga=d.baseId===MOMONGA_BASE,yosi=d.baseId===YOSI_BASE,ug=d.baseId===UG_BASE;
 const pid=id=>d.id+'/'+id;
 const copy=p=>{
  const ugCharacter=ug?(d.edits[p.id]?.ugCharacter||ugType(p)):undefined,mascot=yosi?(d.edits[p.id]?.mascot||yosiType(p)):undefined,alias=ug?UG_NAMES[UG_TYPES.indexOf(ugCharacter)]:yosi?YOSI_NAMES[YOSI_TYPES.indexOf(mascot)]:aliasFor(d,p),name=momonga?MOMONGA_NAME:d.edits[p.id]?.name||alias;
  return {...clone(p),...d.edits[p.id],name,...(momonga||mie||mochiDefault(d)?{romanizedName:name===MOMONGA_NAME?'Momonga':name===MIE_NAME?'Miichan':name===MOCHI_NAME?'Mochinyami':name}:{}),
   ...(ug?{ugCharacter,romanizedName:ugCharacter}:{}),...(yosi?{mascot,romanizedName:YOSI_ROMAN[YOSI_TYPES.indexOf(mascot)]}:{}),...(d.model==='momonga'?{momongaForm:d.edits[p.id]?.momongaForm||'random'}:{}),id:pid(p.id),sourcePlayerId:p.id,teamId:d.id,club:d.name};
 };
 return {...base,id:d.id,name:d.name,short:d.short,mark:ug?'UG':yosi?'YS':momonga?'MM':mie?'MC':'SL',scoreMark:null,logo:ug?'./assets/clubs/studio-ug.svg':yosi?'./assets/clubs/yosistamp.svg':momonga?'./assets/clubs/momonga.webp':mie?'./assets/clubs/miichan.svg':'./assets/clubs/mochi-lions.svg',
  color:ug?'#e8a4c1':yosi?'#e8b7cb':momonga?'#94d2e7':mie?'#e59bb9':'#1259ab',accent:'#ffffff',park:d.park,custom:true,customModel:d.model,ugModels:ug?Object.fromEntries(roster(base).map(p=>[p.no,d.edits[p.id]?.ugCharacter||ugType(p)])):undefined,yosiModels:yosi?Object.fromEntries(roster(base).map(p=>[p.no,d.edits[p.id]?.mascot||yosiType(p)])):undefined,momongaForms:d.model==='momonga'?Object.fromEntries(roster(base).map(p=>[p.no,d.edits[p.id]?.momongaForm||'random'])):undefined,uniformBaseId:d.baseId,customDefinition:d,
  batters:base.batters.map(copy),pitchers:base.pitchers.map(copy),startingOrder:(ug?[...base.startingOrder].sort((a,b)=>ugOrder.indexOf(ugAssigned.get(a))-ugOrder.indexOf(ugAssigned.get(b))):base.startingOrder).map(pid),
  startingFielding:Object.fromEntries(Object.entries(base.startingFielding).map(([pos,id])=>[pos,pid(id)])),
  startingPitcherId:base.startingPitcherId?pid(base.startingPitcherId):undefined,previousStartingOrder:base.previousStartingOrder?.map(pid)};
}
function load(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[];}catch{return [];}}
function refresh(){
 const defs=[defaultDef,mieDef,momongaDef,yosiDef,ugDef,...load()];local.clear();
 for(const d of defs.slice(0,37)){const c=make(d);if(c)local.set(c.id,c);}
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
function reset(id){return [DEFAULT_ID,MIE_ID,MOMONGA_ID,YOSI_ID,UG_ID].includes(id)?persist(load().filter(x=>x?.id!==id)):false;}
function wire(club){return club?.customDefinition?clone(club.customDefinition):null;}
function receive(id,def){
 if(!ID.test(String(id)))return (NightTeams.matchTeams||[]).find(c=>c.id===id)||null;
 const c=make(def);if(!c||c.id!==id)return null;
 remote.set(c.id,c);if(remote.size>16)remote.delete(remote.keys().next().value);
 return c;
}
NightTeams.get=id=>local.get(id)||remote.get(id)||originalGet(id);
const api={KEY,DEFAULT_ID,MIE_ID,MOMONGA_ID,YOSI_ID,UG_ID,UG_BASE,UG_TYPES,UG_NAMES,studioUGTypeFor,YOSI_TYPES,YOSI_NAMES,MOMONGA_FORMS,MOMONGA_FORM_NAMES,resolveMomongaForm,momongaFormFor,MIE_FORMS,MIE_FORM_NAMES,characterFormFor,fields,MODELS,validate,make,upsert,create,reset,refresh,wire,receive,clearRemote:()=>remote.clear(),get:id=>local.get(id),list:()=>[...local.values()],original:id=>byId.get(id)};
globalThis.NightCustomTeams=window.NightCustomTeams=api;
refresh();
})();
