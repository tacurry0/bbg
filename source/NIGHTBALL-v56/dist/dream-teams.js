/* The dream roster uses only the selected league; local custom edits invalidate its cache. */
(()=>{
'use strict';
const groups=['cpbl','npb','kbo','custom'],labels={cpbl:'CPBL',npb:'NPB',kbo:'KBO',custom:'カスタム'};
const cache=new Map(),clubs=g=>g==='cpbl'?NightTeams.all:g==='npb'?NightTeams.npb:g==='kbo'?NightTeams.kbo:NightTeams.custom;
const batting=p=>p.contact*.28+p.power*.22+p.run*.16+p.field*.18+p.arm*.16;
const pitching=p=>p.control*.35+p.stamina*.2+p.movement*.35+(p.velocity-100)*.2;
function group(id){return id==='dream'?'cpbl':groups.find(g=>id==='dream-'+g);}
function get(id,override){
 const g=group(id);if(!g)return null;
 const pool=override||clubs(g)||[];if(!pool.length)return null;
 const old=cache.get(g);if(!override&&old&&old.pool.length===pool.length&&old.pool.every((c,i)=>c===pool[i]))return old.club;
 const distinct=ps=>[...new Map(ps.map(p=>[p.id,p])).values()];
 const batters=distinct(pool.flatMap(c=>c.batters)).filter(p=>p.pos!=='P'&&!p.openingPitcherBatter).sort((a,b)=>batting(b)-batting(a));
 const pitchers=distinct(pool.flatMap(c=>c.pitchers)).sort((a,b)=>pitching(b)-pitching(a));
 if(batters.length<9||!pitchers.length)return null;
 const selected=[],fielding={};
 for(const pos of ['C','SS','2B','CF','3B','RF','LF','1B','DH']){
  const free=batters.filter(p=>!selected.includes(p));
  const p=(pos==='DH'?free:free.filter(p=>p.pos===pos||p.positions?.includes(pos)))[0]||free[0];
  selected.push(p);fielding[pos]=p.id;
 }
 const lead=selected.slice().sort((a,b)=>(b.contact+b.run*.6)-(a.contact+a.run*.6))[0];
 const order=[lead,...selected.filter(p=>p!==lead).sort((a,b)=>(b.contact+b.power*.8)-(a.contact+a.power*.8))];
 const sp=pitchers.find(p=>p.role==='SP')||pitchers[0];
 const staff=distinct([sp,...['RP','CL'].flatMap(role=>pitchers.filter(p=>p.role===role).slice(0,2)),...pitchers]).slice(0,10);
 const club={id:'dream-'+g,name:labels[g]+' オールスター',short:'オールスター',park:'tokyo-dome',color:'#7a5cff',accent:'#ffd34d',scoreMark:null,mark:'★',logo:'./assets/clubs/all-star.svg',batters:distinct([...selected,...batters]).slice(0,24),pitchers:staff,startingPitcherId:sp.id,startingOrder:order.map(p=>p.id),startingFielding:fielding};
 if(!override)cache.set(g,{pool:pool.slice(),club});return club;
}
const prior=NightTeams.get.bind(NightTeams);
NightTeams.get=id=>get(id)||prior(id);
globalThis.NightDream={get,group,appearance:(club,p)=>club?.id==='dream-custom'&&p?.teamId?.startsWith('custom-team-')?prior(p.teamId):club,ids:()=>groups.map(g=>'dream-'+g).filter(id=>get(id))};
})();
