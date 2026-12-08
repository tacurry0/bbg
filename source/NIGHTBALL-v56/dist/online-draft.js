/* Online draft v3: simultaneous hidden nominations, alternating manual ticket selection,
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
 return {v:3,id,first,names:{host:cleanName(names.host,'host'),guest:cleanName(names.guest,'guest')},rounds,defs:[...definitions.values()],kits,picks:[],lotteries:[],locked:{host:false,guest:false},lottery:null,retry:null};
}
const complete=s=>!!s&&s.picks.length===SLOTS.length*2;
const roundIndex=s=>Math.floor(s.picks.length/2);
const round=s=>s?.rounds[roundIndex(s)]||null;
function canPick(s,side,id){
 return !!s&&!complete(s)&&SIDES.includes(side)&&!s.lottery&&!s.locked[side]&&(!s.retry||s.retry.winner!==side&&s.retry.id!==id)&&!!round(s)?.options.some(o=>o.id===id);
}
// The nominations and the winning ticket remain private on the authority.
// Fix one winning ticket at collision time, BEFORE either player chooses.
// Reveal neither the winning ticket nor any winner until both have chosen.
function submit(s,secrets,side,id,index,rng=Math.random){
 if(!s||index!==roundIndex(s)||!canPick(s,side,id))return false;
 secrets[side]=id;s.locked[side]=true;
 if(!s.locked.host||!s.locked.guest)return true;
 if(s.retry){
  secrets[s.retry.winner]=s.retry.id;
 }else if(secrets.host===secrets.guest){
  const first=s.lotteries.length%2?other(s.first):s.first;
  secrets.winningTicket=rng()<.5?0:1;
  s.lottery={round:index,id,first,choices:{host:null,guest:null},winningTicket:null,winner:null,ack:{host:false,guest:false}};
  return true;
 }
 if(!round(s).options.some(o=>o.id===secrets.host)||!round(s).options.some(o=>o.id===secrets.guest)||secrets.host===secrets.guest)return false;
 s.picks.push(secrets.host,secrets.guest);
 if(s.retry)s.lotteries.push(s.retry);
 s.retry=null;s.locked={host:false,guest:false};delete secrets.host;delete secrets.guest;return true;
}
function drawTurn(s){
 const l=s?.lottery;
 if(!l||l.winner)return null;
 return l.choices[l.first]===null?l.first:other(l.first);
}
function canDraw(s,side,ticket,index=roundIndex(s)){
 const l=s?.lottery;
 return !!l&&index===roundIndex(s)&&drawTurn(s)===side&&[0,1].includes(ticket)&&!Object.values(l.choices).includes(ticket);
}
function draw(s,secrets,side,ticket,index){
 if(!canDraw(s,side,ticket,index)||![0,1].includes(secrets.winningTicket))return false;
 const l=s.lottery;l.choices[side]=ticket;
 if(l.choices.host!==null&&l.choices.guest!==null){
  l.winningTicket=secrets.winningTicket;
  l.winner=l.choices.host===l.winningTicket?'host':'guest';
  delete secrets.winningTicket;
 }
 return true;
}
function acknowledge(s,secrets,side,index){
 const l=s?.lottery;
 if(!l?.winner||index!==roundIndex(s)||!SIDES.includes(side)||l.ack[side])return false;
 l.ack[side]=true;
 if(l.ack.host&&l.ack.guest){
  const {round,id,first,choices,winningTicket,winner}=l;
  s.retry={round,id,first,choices:{...choices},winningTicket,winner};
  s.lottery=null;s.locked={host:winner==='host',guest:winner==='guest'};
  secrets[winner]=id;delete secrets[other(winner)];
 }
 return true;
}
function metrics(p){
 const grade=(label,value)=>({label,value:Number.isFinite(value)?NightPlayers.grade(value):'—',grade:Number.isFinite(value)?NightPlayers.grade(value):''});
 return p.pos==='P'?[{label:'球速',value:Number.isFinite(p.velocity)?p.velocity+' km/h':'—',grade:''},grade('制球',p.control),grade('スタミナ',p.stamina),grade('変化球',p.movement)]:[grade('ミート',p.contact),grade('パワー',p.power),grade('走力',p.run),grade('守備',p.field),grade('肩力',p.arm)];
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
 if(!raw||raw.v!==3||typeof raw.id!=='string'||!raw.id||raw.id.length>100||!SIDES.includes(raw.first)||!Array.isArray(raw.rounds)||raw.rounds.length!==SLOTS.length||!Array.isArray(raw.picks)||raw.picks.length>SLOTS.length*2||raw.picks.length%2||!Array.isArray(raw.lotteries)||raw.lotteries.length>SLOTS.length||!raw.names||SIDES.some(side=>typeof raw.names[side]!=='string'||cleanName(raw.names[side],side)!==raw.names[side])||!raw.locked||SIDES.some(side=>typeof raw.locked[side]!=='boolean'))return null;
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
 const s={v:3,id:raw.id,first:raw.first,names:{host:raw.names.host,guest:raw.names.guest},rounds,defs:clone(raw.defs),kits,picks:raw.picks.slice(),lotteries:[],locked:{host:raw.locked.host,guest:raw.locked.guest},lottery:null,retry:null};
 for(let i=0;i<roundIndex(s);i++){
  const h=s.picks[i*2],g=s.picks[i*2+1],opts=rounds[i].options;
  if(h===g||!opts.some(o=>o.id===h)||!opts.some(o=>o.id===g))return null;
 }
 function checkLottery(l,phase){
  if(!l||!Number.isInteger(l.round)||l.round<0||l.round>=SLOTS.length||l.round<=(s.lotteries.at(-1)?.round??-1)||!rounds[l.round].options.some(o=>o.id===l.id)||!l.choices)return null;
  const first=s.lotteries.length%2?other(s.first):s.first;
  if(l.first!==first||SIDES.some(side=>l.choices[side]!==null&&![0,1].includes(l.choices[side])))return null;
  const choices={host:l.choices.host,guest:l.choices.guest};
  if(choices[first]===null&&choices[other(first)]!==null||choices.host!==null&&choices.host===choices.guest)return null;
  const revealed=choices.host!==null&&choices.guest!==null;
  if(revealed?(![0,1].includes(l.winningTicket)||l.winner!==(choices.host===l.winningTicket?'host':'guest')):(l.winningTicket!==null||l.winner!==null))return null;
  if(phase!=='active'&&!revealed)return null;
  if(phase==='history'?(l.round>=roundIndex(s)||s.picks[l.round*2+(l.winner==='guest'?1:0)]!==l.id):l.round!==roundIndex(s))return null;
  const out={round:l.round,id:l.id,first,choices,winningTicket:l.winningTicket,winner:l.winner};
  if(phase==='active'){
   if(!l.ack||SIDES.some(side=>typeof l.ack[side]!=='boolean')||!revealed&&(l.ack.host||l.ack.guest)||l.ack.host&&l.ack.guest)return null;
   out.ack={host:l.ack.host,guest:l.ack.guest};
  }
  return out;
 }
 for(const l of raw.lotteries){const valid=checkLottery(l,'history');if(!valid)return null;s.lotteries.push(valid);}
 if(raw.lottery){
  const valid=checkLottery(raw.lottery,'active');
  if(!valid||raw.retry||!s.locked.host||!s.locked.guest||complete(s))return null;
  s.lottery=valid;
 }else if(raw.retry){
  const valid=checkLottery(raw.retry,'retry');
  if(!valid||!s.locked[valid.winner]||s.locked[other(valid.winner)]||complete(s))return null;s.retry=valid;
 }else if(s.locked.host&&s.locked.guest||complete(s)&&(s.locked.host||s.locked.guest))return null;
 databases.set(s,db);return s;
}
function roster(s,side){
 const db=maps(s),out=[];
 for(let i=0;i<roundIndex(s);i++){
  const r=s.rounds[i],o=r.options.find(o=>o.id===s.picks[i*2+(side==='guest'?1:0)]),e=o&&entry(s,o,db);
  if(e)out.push({slot:r.slot,league:o.league,p:e.p,club:e.club});
 }
 const result=s.retry||s.lottery;if(result?.winner===side){const r=round(s),o=r.options.find(o=>o.id===result.id),e=entry(s,o,db);out.push({slot:r.slot,league:o.league,p:e.p,club:e.club});}
 return out;
}
function candidates(s){
 const db=maps(s);return (round(s)?.options||[]).map(o=>({...o,...entry(s,o,db),taken:s.retry?.id===o.id||!!s.lottery?.winner&&s.lottery.id===o.id}));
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
globalThis.NightOnlineDraft={SLOTS,GROUPS,LABELS,STAMPS,create,validate,canPick,roundIndex,round,submit,drawTurn,canDraw,draw,acknowledge,metrics,complete,roster,candidates,build,team,teamId,reset,appearance,uniform,source,dreamWire,receiveClub};
})();
