/* Online draft v2: simultaneous hidden nominations, alternating lottery draw order,
 * original-club appearance and kits. Draft state is session-only. */
(()=>{
'use strict';
const SLOTS=['C','SS','2B','CF','3B','1B','LF','RF','DH','BENCH','BENCH','BENCH','P','P','P'];
const GROUPS=['cpbl','npb','kbo','custom'],LABELS={cpbl:'CPBL',npb:'NPB',kbo:'KBO',custom:'カスタム'};
const STAMPS=Object.freeze({
 'stamp-peace':['./assets/menu/momonga-v309-peace.webp','ナイス！'],
 'stamp-smile':['./assets/menu/momonga-v309-smile.webp','やった！'],
 'stamp-cry':['./assets/menu/momonga-v309-cry.webp','くやしい！'],
 'stamp-mochi':['./assets/clubs/mochi-lions.svg','もちにゃみ'],
 'stamp-mie':['./assets/clubs/miichan.svg','みーちゃん'],
 'stamp-yosi':['./assets/clubs/yosistamp.svg','ヨッシースタンプ']
});
const clone=x=>JSON.parse(JSON.stringify(x));
const own=(o,k)=>Object.hasOwn(o,k);
function groups(custom=NightTeams.custom||[]){
 return {cpbl:NightTeams.all||[],npb:NightTeams.npb||[],kbo:NightTeams.kbo||[],custom};
}
function entries(clubs,slot){
 const out=new Map();
 for(const c of clubs||[])for(const p of slot==='P'?c.pitchers||[]:c.batters||[]){
  if(!p?.id||out.has(p.id)||!eligible(p,slot))continue;
  out.set(p.id,{p,club:c});
 }
 return [...out.values()];
}
function eligible(p,slot){
 return slot==='P'?p.pos==='P':p.pos!=='P'&&!p.openingPitcherBatter&&(slot==='BENCH'||NightRandomRoster.eligible(p,slot));
}
function customPool(defs){
 if(!Array.isArray(defs)||defs.length>36)return null;
 const map=new Map();
 for(const d of defs){const c=NightCustomTeams.make(d);if(!c||map.has(c.id))return null;map.set(c.id,c);}
 return [...map.values()];
}
function dreamWire(club){
 if(club?.id!=='dream-custom')return null;
 return club.dreamDefinitions||((NightTeams.custom||[]).map(c=>NightCustomTeams.wire(c)).filter(Boolean));
}
function receiveClub(id,def,defs){
 if(typeof id!=='string')return null;
 if(id==='online-draft-host'||id==='online-draft-guest')return teams.get(id)||null;
 if(id==='dream-custom'){
  const pool=customPool(defs);
  const c=pool&&NightDream.get(id,pool);
  return c?{...c,dreamDefinitions:clone(defs)}:null;
 }
 if(id.startsWith('custom-team-'))return NightCustomTeams.receive(id,def);
 if(NightDream.group(id))return NightDream.get(id);
 return [...(NightTeams.all||[]),...(NightTeams.npb||[]),...(NightTeams.kbo||[])].find(c=>c.id===id)||null;
}
const SIDES=['host','guest'],teams=new Map(),databases=new WeakMap();
const other=side=>side==='host'?'guest':'host';
const teamId=side=>'online-draft-'+side;
const cleanName=(v,side)=>String(v||'').replace(/[<>&"'\x00-\x1f]/g,'').trim().slice(0,24)||(side==='host'?'ホスト':'ゲスト');
function team(side,name){
 const id=teamId(side),label=cleanName(name,side),old=teams.get(id);
 if(old&&old.name===label)return old;
 const c={id,name:label,short:label,mark:side==='host'?'H':'G',scoreMark:side==='host'?'H':'G',color:side==='host'?'#3265a1':'#b34b48',accent:'#fff',park:'tokyo-dome',logo:null,batters:[],pitchers:[],startingOrder:[],startingFielding:{},onlineDraft:true};
 teams.set(id,c);return c;
}
const previousGet=NightTeams.get.bind(NightTeams);
NightTeams.get=id=>teams.get(id)||previousGet(id);
function reset(){teams.clear();}
function create(id,rng=Math.random,names={}){
 const leagues=groups(),used=new Set(),definitions=new Map(),rounds=[],kits={};
 const first=rng()<.5?'host':'guest';
 for(const slot of SLOTS){
  const options=[];
  for(const league of GROUPS){
   const pool=entries(leagues[league],slot).filter(r=>!used.has(r.p.id));
   if(!pool.length)return null;
   const row=pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];
   used.add(row.p.id);options.push({league,id:row.p.id});
   if(league==='custom')definitions.set(row.club.id,NightCustomTeams.wire(row.club));
   if(!own(kits,row.club.id))kits[row.club.id]={home:NightUniforms.snapshot(row.club,'home'),away:NightUniforms.snapshot(row.club,'away')};
  }
  rounds.push({slot,options});
 }
 return {v:2,id,first,names:{host:cleanName(names.host,'host'),guest:cleanName(names.guest,'guest')},rounds,defs:[...definitions.values()],kits,picks:[],lotteries:[],locked:{host:false,guest:false},retry:null};
}
const complete=s=>!!s&&s.picks.length===SLOTS.length*2;
const roundIndex=s=>Math.floor(s.picks.length/2);
const round=s=>s?.rounds[roundIndex(s)]||null;
function canPick(s,side,id){
 return !!s&&!complete(s)&&SIDES.includes(side)&&!s.locked[side]&&(!s.retry||s.retry.winner!==side&&s.retry.id!==id)&&!!round(s)?.options.some(o=>o.id===id);
}
// The secret nominations are deliberately NOT part of the shared state.
// Only lock flags are transmitted until both people have nominated.
function submit(s,secrets,side,id,index,rng=Math.random){
 if(!s||index!==roundIndex(s)||!canPick(s,side,id))return false;
 secrets[side]=id;s.locked[side]=true;
 if(!s.locked.host||!s.locked.guest)return true;
 if(s.retry){
  secrets[s.retry.winner]=s.retry.id;
 }else if(secrets.host===secrets.guest){
  const first=s.lotteries.length%2?other(s.first):s.first,draw=rng()<.5?0:1,winner=draw===0?first:other(first);
  s.retry={round:index,id,winner,first,draw};s.locked={host:winner==='host',guest:winner==='guest'};
  delete secrets[other(winner)];return true;
 }
 if(!round(s).options.some(o=>o.id===secrets.host)||!round(s).options.some(o=>o.id===secrets.guest)||secrets.host===secrets.guest)return false;
 s.picks.push(secrets.host,secrets.guest);
 if(s.retry)s.lotteries.push(s.retry);
 s.retry=null;s.locked={host:false,guest:false};delete secrets.host;delete secrets.guest;return true;
}
function maps(s){
 if(databases.has(s))return databases.get(s);
 const custom=customPool(s.defs);if(!custom)return null;
 const result={};
 for(const [key,clubs] of Object.entries(groups(custom))){
  result[key]=new Map(clubs.flatMap(c=>[...(c.batters||[]),...(c.pitchers||[])].map(p=>[p.id,{p,club:c}])));
 }
 databases.set(s,result);return result;
}
function entry(s,option,db=maps(s)){return db?.[option.league]?.get(option.id)||null;}
function validate(raw){
 if(!raw||raw.v!==2||typeof raw.id!=='string'||!raw.id||raw.id.length>100||!SIDES.includes(raw.first)||!Array.isArray(raw.rounds)||raw.rounds.length!==SLOTS.length||!Array.isArray(raw.picks)||raw.picks.length>SLOTS.length*2||raw.picks.length%2||!Array.isArray(raw.lotteries)||raw.lotteries.length>SLOTS.length||!raw.names||SIDES.some(side=>typeof raw.names[side]!=='string'||cleanName(raw.names[side],side)!==raw.names[side])||!raw.locked||SIDES.some(side=>typeof raw.locked[side]!=='boolean'))return null;
 const db=maps(raw);if(!db)return null;
 const used=new Set(),rounds=[],kits={};
 for(let i=0;i<SLOTS.length;i++){
  const r=raw.rounds[i];if(r?.slot!==SLOTS[i]||!Array.isArray(r.options)||r.options.length!==GROUPS.length)return null;
  const options=[];
  for(let j=0;j<GROUPS.length;j++){
   const o=r.options[j];if(o?.league!==GROUPS[j]||typeof o.id!=='string'||used.has(o.id))return null;
   const e=entry(raw,o,db);if(!e||!eligible(e.p,r.slot))return null;
   const k=raw.kits?.[e.club.id];
   if(!own(kits,e.club.id)){if(!k?.home||!k?.away)return null;kits[e.club.id]={home:NightUniforms.cleanKit(k.home),away:NightUniforms.cleanKit(k.away)};}
   used.add(o.id);options.push({league:o.league,id:o.id});
  }
  rounds.push({slot:r.slot,options});
 }
 const s={v:2,id:raw.id,first:raw.first,names:{host:raw.names.host,guest:raw.names.guest},rounds,defs:clone(raw.defs),kits,picks:raw.picks.slice(),lotteries:[],locked:{host:raw.locked.host,guest:raw.locked.guest},retry:null};
 for(let i=0;i<roundIndex(s);i++){
  const h=s.picks[i*2],g=s.picks[i*2+1],opts=rounds[i].options;
  if(h===g||!opts.some(o=>o.id===h)||!opts.some(o=>o.id===g))return null;
 }
 function checkLottery(l,completed){
  if(!l||!Number.isInteger(l.round)||l.round<0||l.round>=SLOTS.length||l.round<=(s.lotteries.at(-1)?.round??-1)||!SIDES.includes(l.winner)||!rounds[l.round].options.some(o=>o.id===l.id)||![0,1].includes(l.draw))return null;
  const first=s.lotteries.length%2?other(s.first):s.first;
  if(l.first!==first||l.winner!==(l.draw===0?first:other(first)))return null;
  if(completed?(l.round>=roundIndex(s)||s.picks[l.round*2+(l.winner==='guest'?1:0)]!==l.id):l.round!==roundIndex(s))return null;
  return {round:l.round,id:l.id,winner:l.winner,first,draw:l.draw};
 }
 for(const l of raw.lotteries){const valid=checkLottery(l,true);if(!valid)return null;s.lotteries.push(valid);}
 if(raw.retry){const valid=checkLottery(raw.retry,false);if(!valid||!s.locked[valid.winner]||s.locked[other(valid.winner)]||complete(s))return null;s.retry=valid;}
 else if(s.locked.host&&s.locked.guest||complete(s)&&(s.locked.host||s.locked.guest))return null;
 databases.set(s,db);return s;
}
function roster(s,side){
 const db=maps(s),out=[];
 for(let i=0;i<roundIndex(s);i++){
  const r=s.rounds[i],o=r.options.find(o=>o.id===s.picks[i*2+(side==='guest'?1:0)]),e=o&&entry(s,o,db);
  if(e)out.push({slot:r.slot,league:o.league,p:e.p,club:e.club});
 }
 if(s.retry?.winner===side){const r=round(s),o=r.options.find(o=>o.id===s.retry.id),e=entry(s,o,db);out.push({slot:r.slot,league:o.league,p:e.p,club:e.club});}
 return out;
}
function candidates(s){
 const db=maps(s);return (round(s)?.options||[]).map(o=>({...o,...entry(s,o,db),taken:s.retry?.id===o.id}));
}
function build(s,side){
 if(!complete(s)||!SIDES.includes(side))return null;
 const id=teamId(side),key=s.id+'/'+s.picks.join('|'),old=teams.get(id);
 if(old?.draftKey===key)return old;
 const base=team(side,s.names[side]),rows=roster(s,side),fielding={},batters=[],pitchers=[],sources={};
 for(const {slot,p,club} of rows){
  sources[p.id]=club;
  const player={...p,draftSourceId:club.id};
  if(slot==='P')pitchers.push(player);
  else {batters.push(player);if(slot!=='BENCH')fielding[slot]=player.id;}
 }
 if(batters.length!==12||pitchers.length!==3||Object.keys(fielding).length!==9)return null;
 const c={...base,batters,pitchers,startingOrder:Object.values(fielding),startingFielding:fielding,startingPitcherId:pitchers[0].id,draftSources:sources,draftKits:s.kits,draftKey:key};
 teams.set(id,c);return c;
}
function appearance(club,player){return club?.onlineDraft?(club.draftSources?.[player?.id]||club):club;}
function uniform(club,player,side,wire){const source=appearance(club,player);return club?.onlineDraft?club.draftKits?.[source.id]?.[side]||null:wire;}
function source(game,side,id){const club=game?.teams?.[side];return appearance(club,typeof id==='object'?id:{id});}
globalThis.NightOnlineDraft={SLOTS,GROUPS,LABELS,STAMPS,create,validate,canPick,roundIndex,round,submit,complete,roster,candidates,build,team,teamId,reset,appearance,uniform,source,dreamWire,receiveClub};
})();
