/* Finances belong to this franchise only. The pennant model owns the schedule,
   personnel moves, farm development and player ratings. Money is in ¥10,000. */
(()=>{
'use strict';
const SPONSORS={local:{base:520,win:80},national:{base:260,win:680}};
const players=c=>[...c.batters,...c.pitchers];
const wages=(league,p)=>Math.max(60,Math.round(league.playerValue(p)*1.35));
const capacity=s=>16000+s.level*4000;
const roster=l=>players(l.clubRoster(l.clubId));
function create(team){
 const league=new NightPennant(team,2);
 league.managed=true;
 return {version:1,league,cash:18000,level:0,sponsor:'local',contracts:{},years:[],ledger:[],last:null,startCash:18000,fans:0,homeGames:0,imports:[]};
}
function contracts(s){
 const l=s.league,next={};
 for(const p of roster(l))next[p.id]=s.contracts[p.id]||{salary:wages(l,p),end:l.season};
 s.contracts=next;
 return Object.values(next).reduce((sum,c)=>sum+c.salary,0);
}
function spend(s,amount){
 if(amount>s.cash)return false;
 s.cash-=amount;return true;
}
function upgrade(s){
 const cost=upgradeCost(s);
 if(s.level>=5||!spend(s,cost))return false;
 s.level++;return true;
}
function upgradeCost(s){return 2000+1200*s.level;}
function extend(s,id){
 const c=s.contracts[id];
 if(!c||c.end>s.league.season||!spend(s,Math.ceil(c.salary*.25)))return false;
 c.end+=2;return true;
}
function activeClub(l,id){
 const c=l.clubRoster(id),farm=new Set(l.farmIds(id)),injury=new Set(l.injuredIds(id));
 const available=(rows,min)=>{const regular=rows.filter(p=>!farm.has(p.id)),fit=regular.filter(p=>!injury.has(p.id));return fit.length>=min?fit:regular;};
 const batters=available(c.batters,9),pitchers=available(c.pitchers,1);
 const ids=new Set(batters.map(p=>p.id));
 const order=[...new Set([...(c.startingOrder||[]).filter(id=>ids.has(id)),...batters.map(p=>p.id)])].slice(0,9);
 return {...c,batters,pitchers,startingOrder:order,startingFielding:Object.fromEntries(Object.entries(c.startingFielding||{}).filter(([,id])=>ids.has(id)))};
}
function farm(s,id){
 const l=s.league,c=l.clubRoster(l.clubId),on=!l.farmMoves[id],pool=c.pitchers.some(p=>p.id===id)?c.pitchers:c.batters;
 if(on&&pool.filter(p=>!l.farmMoves[p.id]).length<=(pool===c.pitchers?2:9))return false;
 return l.setFarm(id,on);
}
function train(s,id){
 const l=s.league,p=roster(l).find(p=>p.id===id);
 if(!p||l.completed||s.trainingRound===l.round||!spend(s,140))return false;
 const mods=l.ratingMods[id]||={};
 for(const key of (p.velocity?['control','movement']:['contact','field']))mods[key]=(mods[key]||0)+2;
 s.trainingRound=l.round;return true;
}
function imports(s){
 const l=s.league,leagueIds=new Set(l.clubs.map(c=>c.id));
 return NightPennant.clubPool().filter(c=>!leagueIds.has(c.id)&&!c.custom&&
  (NightTeams.all.includes(c)?!NightTeams.all.some(x=>x.id===l.clubId):
  NightTeams.npb?.includes(c)?!NightTeams.npb.some(x=>x.id===l.clubId):
  NightTeams.kbo?.includes(c)&&!NightTeams.kbo.some(x=>x.id===l.clubId)))
 .flatMap(c=>[...c.batters.slice(8,10),...c.pitchers.slice(3,4)].map(p=>({p,club:c})))
 .filter(({p})=>!l.rosterMoves[p.id]&&!l.departed.includes(p.id));
}
function signImport(s,id){
 if(s.imports.length>=2)return false;
 const row=imports(s).find(r=>r.p.id===id);
 if(!row||!spend(s,wages(s.league,row.p)*3))return false;
 s.league.rosterMoves[id]=s.league.clubId;s.imports.push(id);contracts(s);return true;
}
function tradeTargets(s,playerId){
 const l=s.league,mine=roster(l).find(p=>p.id===playerId);
 if(!mine||l.offseason)return [];
 const value=l.playerValue(mine),role=mine.velocity?'pitchers':'batters';
 return l.clubs.filter(c=>c.id!==l.clubId).flatMap(c=>l.clubRoster(c.id)[role]
  .filter(p=>l.playerValue(p)<=value&&l.playerValue(p)>=value*.85)
  .map(p=>({club:c,p}))).sort((a,b)=>l.playerValue(b.p)-l.playerValue(a.p)).slice(0,16);
}
function offerTrade(s,giveId,getId){
 const l=s.league,offer=tradeTargets(s,giveId).find(r=>r.p.id===getId);
 if(!offer)return false;
 const mine=roster(l).find(p=>p.id===giveId);
 l.tradeOffer={fromClub:offer.club.id,giveId:getId,giveName:offer.p.name,takeId:giveId,takeName:mine.name,expiresRound:l.round};
 return trade(s);
}
function trade(s){
 const l=s.league,o=l.tradeOffer;if(!o||!l.acceptTrade())return false;
 // The base model uses a different ownership field for drafted players.
 for(const [id,team] of [[o.takeId,o.fromClub],[o.giveId,l.clubId]]){
  if(l.customPlayers[id])l.customPlayers[id].clubId=team;
  delete l.farmMoves[id];
 }
 contracts(s);return true;
}
function settle(s,score){
 const l=s.league,f=l.fixture;
 if(l.roundDone||l.completed)return false;
 const payroll=contracts(s),home=f.home===l.clubId,won=(score.homeScore>score.awayScore)===home;
 const standing=l.standings().find(r=>r.id===l.clubId);
 const fans=home?Math.min(capacity(s),Math.round(capacity(s)*(.62+.21*(1-(standing.rank-1)/(l.clubs.length-1))+.035*s.level))):0;
 const sponsor=SPONSORS[s.sponsor],income=Math.round(fans*.22)+sponsor.base+(won?sponsor.win:0),expense=Math.round(payroll/l.totalGames);
 if(!l.completeRound(score))return false;
 s.last={season:l.season,round:l.round+1,home:f.home,away:f.away,h:score.homeScore,a:score.awayScore,fans,income,expense};
 s.ledger.push(s.last);s.cash+=income-expense;s.fans+=fans;if(home)s.homeGames++;
 if(!l.completed)l.next();
 else {l.beginOffseason();l.runCpuPicks();}
 return true;
}
function simulate(s){
 const l=s.league;if(l.completed)return false;
 const score=l.simulate({...l.fixture,id:l.season+'-'+l.fixture.id});
 l.foldSimStats(score.stats);return settle(s,score);
}
function draft(s,id){
 const l=s.league;if(!l.draftUserPick(id))return false;
 l.runCpuPicks();if(l.draftDone)l.ensureFaMarket();contracts(s);return true;
}
function signFA(s,id){
 const l=s.league,p=l.offseason?.fa?.pool.find(p=>p.id===id);
 if(!p)return false;
 const cost=l.faCost(p)*12;
 if(cost>s.cash||!l.faSign(id))return false;
 s.cash-=cost;contracts(s);return true;
}
function nextYear(s){
 const l=s.league;if(!l.draftDone)return false;
 const rank=l.standings().find(r=>r.id===l.clubId).rank;
 s.years.unshift({year:l.season,rank,fans:s.fans,profit:s.cash-s.startCash,cash:s.cash});
 if(!l.startNextSeason())return false;
 l.faDone=false;l.farmGameRound=-1;
 for(const c of Object.values(s.contracts))if(c.end<l.season){c.salary=Math.round(c.salary*1.05);c.end=l.season;}
 contracts(s);s.startCash=s.cash;s.fans=0;s.homeGames=0;s.ledger=[];s.imports=[];s.trainingRound=null;return true;
}
window.NightFranchise={create,contracts,activeClub,capacity,upgrade,upgradeCost,extend,farm,train,imports,signImport,tradeTargets,offerTrade,trade,settle,simulate,draft,signFA,nextYear,wages,SPONSORS};
})();
