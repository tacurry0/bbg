/* Host-authoritative online draft. A round offers exactly one eligible player
 * per league; the other player chooses from the remaining candidates.
 * All rounds, picks and custom definitions are session-only, never saved. */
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
 if(id==='dream-custom'){
  const pool=customPool(defs);
  const c=pool&&NightDream.get(id,pool);
  return c?{...c,dreamDefinitions:clone(defs)}:null;
 }
 if(id.startsWith('custom-team-'))return NightCustomTeams.receive(id,def);
 if(NightDream.group(id))return NightDream.get(id);
 return [...(NightTeams.all||[]),...(NightTeams.npb||[]),...(NightTeams.kbo||[])].find(c=>c.id===id)||null;
}
function create(id,rng=Math.random){
 const leagues=groups(),used=new Set(),definitions=new Map(),rounds=[];
 const first=rng()<.5?'host':'guest';
 for(const slot of SLOTS){
  const options=[];
  for(const league of GROUPS){
   const pool=entries(leagues[league],slot).filter(r=>!used.has(r.p.id));
   if(!pool.length)return null;
   const row=pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];
   used.add(row.p.id);options.push({league,id:row.p.id});
   if(league==='custom')definitions.set(row.club.id,NightCustomTeams.wire(row.club));
  }
  rounds.push({slot,options});
 }
 return {v:1,id,first,rounds,defs:[...definitions.values()],picks:[]};
}
function other(side){return side==='host'?'guest':'host';}
function sideAt(s,index){
 if(index<0||index>=SLOTS.length*2)return null;
 const first=Math.floor(index/2)%2?other(s.first):s.first;
 return index%2?other(first):first;
}
const complete=s=>!!s&&s.picks.length===SLOTS.length*2;
const turn=s=>s?sideAt(s,s.picks.length):null;
const round=s=>s?.rounds[Math.floor(s.picks.length/2)]||null;
function pick(s,side,id,index=s?.picks.length){
 if(!s||index!==s.picks.length||turn(s)!==side||!round(s)?.options.some(o=>o.id===id)||s.picks.includes(id))return false;
 s.picks.push(id);return true;
}
function maps(s){
 const custom=customPool(s.defs);if(!custom)return null;
 const result={};
 for(const [key,clubs] of Object.entries(groups(custom))){
  result[key]=new Map(clubs.flatMap(c=>[...(c.batters||[]),...(c.pitchers||[])].map(p=>[p.id,p])));
 }
 return result;
}
function player(s,option,db=maps(s)){return db?.[option.league]?.get(option.id)||null;}
function validate(raw){
 if(!raw||raw.v!==1||typeof raw.id!=='string'||raw.id.length>100||!['host','guest'].includes(raw.first)||!Array.isArray(raw.rounds)||raw.rounds.length!==SLOTS.length||!Array.isArray(raw.picks)||raw.picks.length>SLOTS.length*2)return null;
 const db=maps(raw);if(!db)return null;
 const used=new Set(),rounds=[];
 for(let i=0;i<SLOTS.length;i++){
  const r=raw.rounds[i];if(r?.slot!==SLOTS[i]||!Array.isArray(r.options)||r.options.length!==GROUPS.length)return null;
  const options=[];
  for(let j=0;j<GROUPS.length;j++){
   const o=r.options[j];if(o?.league!==GROUPS[j]||typeof o.id!=='string'||used.has(o.id)||!eligible(player(raw,o,db)||{},r.slot)||!player(raw,o,db))return null;
   used.add(o.id);options.push({league:o.league,id:o.id});
  }
  rounds.push({slot:r.slot,options});
 }
 const s={v:1,id:raw.id,first:raw.first,rounds,defs:clone(raw.defs),picks:[]};
 for(const id of raw.picks)if(!pick(s,turn(s),id))return null;
 return s;
}
function roster(s,side){
 const db=maps(s),out=[];
 for(let i=0;i<s.picks.length;i++)if(sideAt(s,i)===side){
  const r=s.rounds[Math.floor(i/2)],o=r.options.find(o=>o.id===s.picks[i]);
  const p=o&&player(s,o,db);if(p)out.push({slot:r.slot,league:o.league,p});
 }
 return out;
}
function candidates(s){
 const db=maps(s);return (round(s)?.options||[]).map(o=>({...o,p:player(s,o,db),taken:s.picks.includes(o.id)}));
}
function build(s,side,base){
 if(!base||!complete(s))return null;
 const rows=roster(s,side),fielding={},batters=[],pitchers=[];
 for(const {slot,p} of rows){
  if(slot==='P')pitchers.push(p);
  else {batters.push(p);if(slot!=='BENCH')fielding[slot]=p.id;}
 }
 if(batters.length!==12||pitchers.length!==3||Object.keys(fielding).length!==9)return null;
 return {...base,batters,pitchers,startingOrder:Object.values(fielding),startingFielding:fielding,startingPitcherId:pitchers[0].id,onlineDraft:true};
}
globalThis.NightOnlineDraft={SLOTS,GROUPS,LABELS,STAMPS,create,validate,turn,round,pick,complete,roster,candidates,build,dreamWire,receiveClub};
})();
