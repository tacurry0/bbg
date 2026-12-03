/* A run keeps player IDs and a generated route. Roster templates remain immutable. */
(()=>{
'use strict';
const CARDS={barrel:['power','contact'],wheels:['run','field'],command:['control','movement']};
const LEVELS=['casual','standard','pro'];
const pick=rows=>rows[Math.floor(Math.random()*rows.length)];
const teams=()=>NightPennant.clubPool().filter(c=>!c.custom&&c.batters.length>=9&&c.pitchers.length);
const allPlayers=()=>new Map(teams().flatMap(c=>[...c.batters,...c.pitchers].map(p=>[p.id,p])));
function create(team,starter,difficulty,history=[],rotationId,cleanupId){
 const club=teams().find(c=>c.id===team);
 if(!club||!LEVELS.includes(difficulty)||!club.batters.some(p=>p.id===starter))return null;
 const depth=7,deck=['recruit','train','rest','event','match'];
 const map=Array.from({length:depth},(_,i)=>{
  const kinds=i===0?['recruit','match','train']:i===depth-1?['boss']:['match',pick(deck.slice(0,4)),pick(deck)];
  return kinds.map((type,lane)=>({type,lane,opponent:pick(teams().filter(c=>c.id!==team)).id}));
 });
 const order=[...new Set([starter,...(club.startingOrder||[]),...club.batters.map(p=>p.id)])];
 if(cleanupId&&cleanupId!==starter&&order.includes(cleanupId)){
  order.splice(order.indexOf(cleanupId),1);order.splice(3,0,cleanupId);
 }
 const rotation=club.pitchers.map(p=>p.id);
 if(rotation.includes(rotationId)){rotation.splice(rotation.indexOf(rotationId),1);rotation.unshift(rotationId);}

 return {id:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),team,difficulty,map,path:[],lane:1,stage:0,status:'active',choice:null,
  batters:order.slice(0,10),pitchers:rotation.slice(0,3),
  captain:starter,energy:100,cards:{barrel:0,wheels:0,command:0},wins:0,history,
  legacy:Math.min(5,history.filter(r=>r.status==='cleared').length),last:null};
}
function reachable(s,lane){
 const row=s.map[s.stage];return s.status==='active'&&!s.choice&&!!row?.[lane]&&(row.length===1||Math.abs(s.lane-lane)<=1);
}
function enter(s,lane){
 if(!reachable(s,lane))return false;
 const node=s.map[s.stage][lane];s.lane=lane;s.path.push(lane);s.choice={...node};
 if(node.type==='recruit'){
  const owned=new Set([...s.batters,...s.pitchers]),pool=Array.from(allPlayers().values()).filter(p=>!owned.has(p.id));
  s.choice.offers=[];
  for(let i=0;i<3&&pool.length;i++)s.choice.offers.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0].id);
 }
 return true;
}
function advance(s){s.stage++;s.choice=null;}
function recruit(s,id,replace){
 const choice=s.choice,p=allPlayers().get(id);
 if(choice?.type!=='recruit'||!choice.offers.includes(id)||!p)return false;
 const list=p.velocity?s.pitchers:s.batters,slot=list.indexOf(replace);
 if(slot<0)return false;
 list[slot]=id;if(replace===s.captain)s.captain=id;advance(s);return true;
}
function take(s,action){
 const type=s.choice?.type;
 if((type==='train'||type==='reward')&&Object.hasOwn(CARDS,action)){s.cards[action]++;advance(s);return true;}
 if(type==='rest'&&action==='recover'){s.energy=Math.min(100,s.energy+35);advance(s);return true;}
 if(type==='event'){
  if(action==='camp')s.energy=Math.min(100,s.energy+20);
  else if(action==='coach'){s.energy=Math.max(0,s.energy-15);s.cards.command++;}
  else return false;
  advance(s);return true;
 }
 return false;
}
function finish(s,won,score){
 if(!['match','boss'].includes(s.choice?.type))return false;
 const boss=s.choice.type==='boss';s.energy=Math.max(0,s.energy-18);s.last=score;
 if(won)s.wins++;
 if(!won||boss){
  s.status=won?'cleared':'lost';
  s.history.unshift({id:s.id,status:s.status,wins:s.wins,depth:s.stage+1,difficulty:s.difficulty,date:new Date().toISOString()});
  s.history=s.history.slice(0,100);s.choice=null;
 }else s.choice={type:'reward'};
 return true;
}
function matchup(s){
 const node=s.choice;if(!['match','boss'].includes(node?.type))return null;
 const db=allPlayers(),base=NightTeams.get(s.team),opponent=NightTeams.get(node.opponent);
 const adjust=(p,delta,bonuses={})=>{
  const copy={...p};
  for(const key of ['power','contact','run','field','arm','stamina','control','movement'])
   if(Number.isFinite(p[key]))copy[key]=Math.max(20,Math.min(99,p[key]+delta+(bonuses[key]||0)));
  return copy;
 };
 const upgrade=id=>{
  const bonuses={},p=db.get(id);
  for(const [card,keys] of Object.entries(CARDS))for(const k of keys)bonuses[k]=s.cards[card]*4;
  return adjust(p,s.legacy+(id===s.captain?4:0)-Math.floor((100-s.energy)/10),bonuses);
 };
 const boost=LEVELS.indexOf(s.difficulty)*3+s.stage+(node.type==='boss'?8:0)-3;
 return {home:{...base,batters:s.batters.map(upgrade),pitchers:s.pitchers.map(upgrade),startingOrder:s.batters.slice(0,9),startingFielding:{}},
  away:{...opponent,batters:opponent.batters.map(p=>adjust(p,boost)),pitchers:opponent.pitchers.map(p=>adjust(p,boost))}};
}
window.NightExpedition={create,enter,reachable,recruit,take,finish,matchup,teams,allPlayers,CARDS,LEVELS};
})();
