/* Configurable round-robin seasons for CPBL, NPB and KBO. */
(()=>{
 'use strict';
 const P=NightPlayers;
 // IDs are retained so existing seasons and custom orders continue to load.
 const definitions=[
  ['owls','中信兄弟','兄弟','brothers','#f4bd13','#14263e','つなぐ打線','巧打とスピードで、一点をもぎ取る。','night'],
  ['foxes','味全ドラゴンズ','味全','dragons','#c40020','#fff0e4','攻守のバランス','厚い中軸と多彩な変化球を備える。','brick'],
  ['falcons','統一ライオンズ','統一','lions','#ee7f19','#fff4d2','最速の機動力','俊足の走者と広い守備範囲が武器。','sky'],
  ['mariners','富邦ガーディアンズ','富邦','guardians','#004b8d','#d5eeff','精密な野球','高い制球力と巧打で試合を組み立てる。','harbor'],
  ['wolves','樂天モンキーズ','樂天','monkeys','#790826','#ffe0bb','鉄壁の守り','強肩と守備力で、最後のアウトを奪う。','dome'],
  ['comets','台鋼ホークス','台鋼','hawks','#006043','#e7c36a','一発の破壊力','長打力のある打線と剛腕で押し切る。','river']
 ];
 const clubs=definitions.map(([id,name,mark,asset,color,accent,tag,description,park])=>({id,name,short:name,mark,logo:`./assets/clubs/${asset}.png`,color,accent,tag,description,park,...P.rosters[id]}));
 window.NightTeams={all:clubs,get:id=>clubs.find(c=>c.id===id)||clubs[0]};
 const leagues={cpbl:'CPBL', 'npb-central':'セ・リーグ','npb-pacific':'パ・リーグ',kbo:'KBO'};
 const isSplit=id=>id==='npb-central'||id==='npb-pacific';
 const otherLeague=id=>id==='npb-central'?'npb-pacific':'npb-central';
 // ---- Interleague play (v166, checker item "pennant-interleague"):
 // a mid-season block where every club of a league faces every club of
 // its partner league once. Built-in pairings mirror the real world
 // (セ・パ交流戦) plus a CPBL⇄KBO pairing so every built-in league has a
 // partner; custom leagues have no defined partner and get no block.
 const interleaguePartners={cpbl:'kbo',kbo:'cpbl','npb-central':'npb-pacific','npb-pacific':'npb-central'};
 // Complete bipartite schedule as a Latin-square rotation: with
 // L=max(|A|,|B|) rounds, round r pairs A[i] with B[(i+r) mod L], which
 // is a matching in every round and covers every A×B pair exactly once.
 // The smaller side's clubs sit out some rounds (byes); the larger
 // side's clubs play in every round. Home/away alternates by (r+i).
 function interleagueRounds(aIds,bIds){
  const L=Math.max(aIds.length,bIds.length),rounds=[];
  for(let r=0;r<L;r++){
   const pairs=[];
   for(let i=0;i<L;i++){
    const a=aIds[i],b=bIds[(i+r)%L];
    if(a===undefined||b===undefined)continue;
    pairs.push((r+i)%2?[b,a]:[a,b]);
   }
   rounds.push(pairs.map(([h,a],j)=>({id:`il${r+1}-${j+1}`,round:r,home:h,away:a,interleague:true})));
  }
  return rounds;
 }
 // ---- Custom leagues (v107, league-editor.js): user-built pennant leagues
 // whose clubs are drawn from the CPBL/NPB/KBO pool. Definitions live in a
 // registry here so clubsFor/standings/playoffs resolve them exactly like a
 // built-in league; league-editor.js owns persistence (localStorage) and
 // registers every stored definition. Built-in league ids never start with
 // 'custom-', so existing resolution is untouched.
 const customLeagues=new Map();
 const CUSTOM_MIN_CLUBS=4;
 const poolClubs=()=>{const seen=new Map();for(const c of [...clubs,...(NightTeams.npb||[]),...(NightTeams.kbo||[]),...(NightTeams.custom||[])])if(!seen.has(c.id))seen.set(c.id,c);return [...seen.values()];};
 function validateCustomLeague(def){
  const errors=[];
  if(!def||typeof def!=='object')return {ok:false,errors:['リーグ定義がありません'],def:null};
  const id=String(def.id||'');
  if(!/^custom-[a-z0-9-]+$/.test(id))errors.push('リーグIDが不正です');
  const name=String(def.name??'').replace(/[<>&"']/g,'').trim().slice(0,24);
  if(!name)errors.push('リーグ名を入力してください');
  const pool=new Map(poolClubs().map(c=>[c.id,c]));
  const clubIds=Array.isArray(def.clubIds)?def.clubIds.map(String):[];
  if(new Set(clubIds).size!==clubIds.length)errors.push('同じ球団が重複しています');
  if(clubIds.some(c=>!pool.has(c)))errors.push('球団プールにない球団が含まれています');
  if(clubIds.length<CUSTOM_MIN_CLUBS)errors.push(`球団数は${CUSTOM_MIN_CLUBS}球団以上にしてください`);
  else if(clubIds.length%2)errors.push('球団数は偶数にしてください（奇数だと毎節1球団が試合のない節になってしまうため）');
  if(clubIds.length>pool.size)errors.push('球団プールの球団数を超えています');
  const games=def.gamesPerOpponent;
  if(!Number.isInteger(games)||games<1||games>10)errors.push('対戦数は1〜10試合で指定してください');
  if(errors.length)return {ok:false,errors,def:null};
  return {ok:true,errors,def:{id,name,clubIds,gamesPerOpponent:games,dh:def.dh!==false,playoffs:def.playoffs!==false,...(Number.isInteger(def.foreignLimit)&&def.foreignLimit>=0?{foreignLimit:def.foreignLimit}:{})}};
 }
 function registerCustomLeague(def){
  const v=validateCustomLeague(def);
  if(!v.ok)return null;
  customLeagues.set(v.def.id,v.def);
  return v.def;
 }
 const clubsFor=id=>{
  if(customLeagues.has(id))return customLeagues.get(id).clubIds.map(cid=>NightTeams.get(cid));
  if(id==='cpbl')return clubs;
  if(isSplit(id)){
   const division=id.slice(4),farm=division==='central'?'npb-a':'npb-v';
   return (NightTeams.npb||[]).filter(c=>c.division===division||c.id===farm);
  }
  return ['npb','kbo'].includes(id)?NightTeams[id]||[]:[];
 };
 function roundRobin(ids,games,clubId,prefix='r'){
  const rotation=ids.slice();
  if(rotation.length%2)rotation.push(null);
  const rounds=rotation.length-1,base=[];
  for(let r=0;r<rounds;r++){
   const pairs=[];
   for(let i=0;i<rotation.length/2;i++){
    const a=rotation[i],b=rotation[rounds-i];
    if(a&&b)pairs.push((r+i)%2?[b,a]:[a,b]);
   }
   base.push(pairs);rotation.splice(1,0,rotation.pop());
  }
  // Put the controlled club's bye first so the season always ends with a playable round.
  const bye=clubId?base.findIndex(pairs=>!pairs.some(pair=>pair.includes(clubId))):-1;
  if(bye>0)base.unshift(...base.splice(bye,1));
  return Array.from({length:games*rounds},(_,r)=>{
   const reverse=Math.floor(r/rounds)%2;
   return base[r%rounds].map(([h,a],i)=>({id:`${prefix}${r+1}-${i+1}`,round:r,home:reverse?a:h,away:reverse?h:a}));
  });
 }
 function validSchedule(schedule,teamList,count){
  if(!Array.isArray(schedule))return false;
  const size=teamList.length,ids=new Set(teamList.map(c=>c.id));
  const rounds=size%2?size:size-1;
  if(schedule.length!==rounds*count)return false;
  const fixtureIds=new Set(),pairings=new Map();
  for(const round of schedule){
   if(!Array.isArray(round)||round.length!==Math.floor(size/2))return false;
   const playing=new Set(round.flatMap(f=>[f?.home,f?.away]));
   if(playing.size!==round.length*2||[...playing].some(id=>!ids.has(id)))return false;
   for(const f of round){
    if(typeof f.id!=='string'||fixtureIds.has(f.id))return false;
    fixtureIds.add(f.id);
    const pair=[f.home,f.away].sort().join('/');
    pairings.set(pair,(pairings.get(pair)||0)+1);
   }
  }
  return pairings.size===size*(size-1)/2&&[...pairings.values()].every(n=>n===count);
 }
 const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
 const random=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 // The annual format is BBG's own schedule, not a real season's calendar.
 // One copy of each fixture is shared by its table, simulator and controller.
 const annualIds={
  'npb-central':['npb-g','npb-db','npb-t','npb-c','npb-d','npb-s'],
  'npb-pacific':['npb-h','npb-f','npb-e','npb-m','npb-b','npb-l']
 };
 const annualClubs=id=>annualIds[id]?.map(cid=>clubsFor(id).find(c=>c.id===cid)).filter(Boolean)||[];
 const participant=(f,c)=>f.home===c||f.away===c;
 const annualSplit=55; // insert the IL after four complete series circuits
 function divisionRounds(leagueId,year){
  const ids=annualIds[leagueId],rounds=[];
  const pairings=roundRobin(ids,1,null);
  // Orient a six-vertex tournament (out-degree 2 or 3). Alternating
  // series hosts across nine circuits gives each pairing a 12/13 split.
  [3,3,2,3,3,3,2,3,3].forEach((days,circuit)=>{
   for(const group of pairings)for(let d=0;d<days;d++){
    const round=rounds.length;
    rounds.push(group.map(({home,away},j)=>{
     const i=ids.indexOf(home),k=ids.indexOf(away),delta=(k+6-i)%6;
     if((delta<3||delta===3&&i<k)!==!!((year+circuit)%2))[home,away]=[away,home];
     return {id:'y'+year+'-'+leagueId[4]+(round+1)+'-'+(j+1),round,home,away};
    }));
   }
  });
  return rounds;
 }
 function annualCross(year){
  const A=annualIds['npb-central'],B=annualIds['npb-pacific'],rounds=[];
  for(let s=0;s<6;s++)for(let d=0;d<3;d++){
   const round=rounds.length;
   rounds.push(A.map((a,i)=>{
    const b=B[(i+s)%6],[home,away]=(s+year)%2?[a,b]:[b,a];
    return {id:'y'+year+'-il'+(round+1)+'-'+(i+1),round,home,away,interleague:true};
   }));
  }
  return rounds;
 }
 function sameFixtures(raw,expected){
  return Array.isArray(raw)&&raw.length===expected.length&&expected.every((day,i)=>
   Array.isArray(raw[i])&&raw[i].length===day.length&&day.every((f,j)=>{
    const x=raw[i][j];return x&&f.id===x.id&&x.home===f.home&&x.away===f.away&&x.round===f.round;
   }));
 }
 function validResults(p,schedule,results){
  if(!results||Array.isArray(results)||typeof results!=='object')return false;
  let count=0;
  for(let r=0;r<schedule.length;r++){
   const fixtures=schedule[r],played=fixtures.filter(f=>Object.hasOwn(results,f.id));
   if((r<p.round&&played.length!==fixtures.length)||(r>p.round&&played.length)||(played.length&&played.length!==fixtures.length))return false;
   for(const f of played){
    const score=results[f.id];
    if(!score||score.id!==f.id||score.home!==f.home||score.away!==f.away||!p.validScore(score,f))return false;
    count++;
   }
  }
  return count===Object.keys(results).length;
 }
 const scoreFields=['pa','ab','h','hr','rbi','bb','doubles','triples','outs','k','runs','pitches'];
 // Compress only known v5 archival rows for storage. Each player/club
 // tuple occurs in the dictionary once per name/position, across 10
 // seasons. Unpacked objects (and pre-v5 saves) keep the original API.
 function packArchive(history){
  if(!history.length)return history;
  const people=[],byName=new Map(),seasons=[];
  for(const {season,stats} of history){
   const rows=[];
   for(const [key,r] of Object.entries(stats)){
    const who=[key,r.name,r.clubId,r.pos],id=JSON.stringify(who);
    if(!byName.has(id)){byName.set(id,people.length);people.push(who);}
    const line=[byName.get(id),...scoreFields.map(field=>r[field]??0)];
    while(line.length>1&&line.at(-1)===0)line.pop();
    rows.push(line);
   }
   seasons.push([season,rows]);
  }
  return {v:1,people,seasons};
 }
 function unpackArchive(a){
  if(a.v!==1||!Array.isArray(a.people)||!Array.isArray(a.seasons)||a.seasons.length>10)throw Error('Unknown archive format');
  return a.seasons.map(([season,rows])=>{
   const stats=Object.create(null);
   for(const [index,...numbers] of rows){
    const [key,name,clubId,pos]=a.people[index];
    if(typeof key!=='string'||!key.startsWith(clubId+'/')||stats[key]||numbers.length>scoreFields.length||
     numbers.some(n=>!Number.isSafeInteger(n)||n<0))throw Error('Invalid season record');
    const r=stats[key]={name,clubId,pos};
    scoreFields.forEach((field,i)=>r[field]=numbers[i]??0);
   }
   return {season,stats};
  });
 }
 const isCatcher=p=>p.pos==='C'||p.positions?.includes('C');
 const memberList=c=>[...c.batters,...c.pitchers];
 const playerId=k=>k.slice(k.indexOf('/')+1);
 class NightPennant{
  static leagues=leagues;
  static can143=clubId=>Object.keys(annualIds).every(id=>annualClubs(id).length===6)&&Object.values(annualIds).some(ids=>ids.includes(clubId));
  static clubsFor=clubsFor;
  static validSchedule=validSchedule;
  static validateCustomLeague=validateCustomLeague;
  static registerCustomLeague=registerCustomLeague;
  static unregisterCustomLeague=id=>customLeagues.delete(id);
  static customLeague=id=>customLeagues.get(id)||null;
  static clubPool=poolClubs;
  static CUSTOM_MIN_CLUBS=CUSTOM_MIN_CLUBS;
  static interleaguePartners=interleaguePartners;
  static interleagueRounds=interleagueRounds;
  constructor(clubId,gamesPerOpponent=4,options={}){
   const customDef=options?.customLeague?registerCustomLeague(options.customLeague):null;
   if(options?.customLeague&&!customDef)throw Error('Invalid custom league: '+validateCustomLeague(options.customLeague).errors.join(' / '));
   const leagueId=customDef?customDef.id:Object.keys(leagues).find(id=>clubsFor(id).some(c=>c.id===clubId));
   if(!leagueId)throw Error('Unknown club');
   if(customDef&&!customDef.clubIds.includes(clubId))throw Error('Club is not in the custom league');
   const annual=options?.scheduleType==='npb143';
   if(annual){
    if(customDef||!NightPennant.can143(clubId))throw Error('12球団の日程には参加できません。従来の日程を選んでください。');
    gamesPerOpponent=25;
   }
   if(!annual&&(!Number.isInteger(gamesPerOpponent)||gamesPerOpponent<1||gamesPerOpponent>10))throw Error('Choose 1–10 games per opponent');
   this.rotation={};this.playerStats={};this.history=[];this.injuries={};this.settledRound=-1;this.season=1;this.rosterMoves={};this.customPlayers={};this.departed=[];this.ratingMods={};this.ages={};this.news=[];this.tradeOffer=null;this.negotiationLog=[];this.offseason=null;this.titles=[];this.seasonArchive=[];this.mastery={};this.learnedPitches={};this.pitchLearning={};this.farmGameRound=-1;this.farmMoves={};this.farmProgress={};this.allstarPlayed=false;this.celebrated=false;this.faDone=false;this.schema=3;this.leagueId=leagueId;this.customLeague=customDef;this.dh=customDef?customDef.dh:true;this.playoffs=customDef?customDef.playoffs:true;this.gamesPerOpponent=gamesPerOpponent;this.id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);this.clubId=clubId;this.round=0;this.results={};this.pitcher=NightPlayers.defaultPitcherIndex?.(NightTeams.get(clubId))??0;this.currentGame=null;this.postseason=null;this.createdAt=new Date().toISOString();
   this.scheduleType=annual?'npb143':'standard';
   this.innings=options?.innings??1;
   this.maxInnings=this.innings===1||options?.maxInnings===null?null:options?.maxInnings??this.innings+3;
   if(!this.validFormat())throw Error('Invalid pennant innings or limit');
   if(!customDef){this.dh=options?.dh!==false;this.playoffs=options?.playoffs!==false;}
   this.schema=annual||options?.scheduleType||options?.innings?5:this.isNPB?4:3;
   if(Number.isInteger(options.foreignLimit)&&options.foreignLimit>=0)this.foreignLimit=options.foreignLimit;
   this.seasonHistory=[];this.careerStats={};
   this.installFixtures();
  }
  validFormat(){
   return [1,3,5,9].includes(this.innings)&&(this.maxInnings===null||this.innings>1&&Number.isInteger(this.maxInnings)&&this.maxInnings>=this.innings&&this.maxInnings<=12);
  }
  installFixtures(){
   const annual=this.scheduleType==='npb143';
   this.memberIds=this.clubs.map(c=>c.id);
   this.schedule=annual?divisionRounds(this.leagueId,this.season):roundRobin(this.memberIds,this.gamesPerOpponent,this.clubId);
   if(this.isNPB){
    this.partnerIds=this.divisionClubs(this.otherLeague).map(c=>c.id);
    this.otherSchedule=annual?divisionRounds(this.otherLeague,this.season):roundRobin(this.partnerIds,this.gamesPerOpponent,null,'other-r');
    this.otherResults={};this.advanceByes();
   }
   this.interleague=this.buildInterleague();
   this.preseason=this.buildPreseason();
  }
  divisionClubs(id){
   if(this.customLeague&&id===this.customLeague.id)return this.customLeague.clubIds.map(cid=>NightTeams.get(cid));
   return this.scheduleType==='npb143'?annualClubs(id):clubsFor(id);
  }
  rulesFor(f=this.activeFixture){
   const kind=f?.playoff?'playoff':f?.preseason?'preseason':f?.interleague?'interleague':'regular';
   const innings=f?.innings??(f?.playoff?1:this.innings);
   // Retain the old post-season (qualifier & final need a winner), as well
   // as the exact CS/Japan Series tie and advantage rules. No exhibition tie.
   const maxInnings=f?.playoff?(f.maxInnings??null):f?.preseason||innings===1?null:
    f?.maxInnings!==undefined?f.maxInnings:innings===this.innings?this.maxInnings:null;
   return {kind,innings,maxInnings,draws:maxInnings!==null,loadedStart:innings===1};
  }
  validScore(score,f){
   if(![score?.homeScore,score?.awayScore].every(n=>Number.isSafeInteger(n)&&n>=0))return false;
   const rule=this.rulesFor(f),n=score.inning??score.innings??rule.innings;
   if(!Number.isSafeInteger(n)||n<1||rule.maxInnings!==null&&n>rule.maxInnings)return false;
   return score.homeScore!==score.awayScore||rule.draws&&n===rule.maxInnings;
  }
  // Calendar day 1 = March 1. UTC date arithmetic is independent of the
  // device clock. Interleague and rests affect dates, never fixture count.
  calendar(all=false){
   const rows=[],me=this.clubId,il=this.interleague;
   const current=this.preseasonActive?this.preseasonFixture:this.activeFixture;
   const push=(f,day,kind,results)=>{
    if(!f||!all&&!participant(f,me))return;
    const result=results[f.id]||null;
    rows.push({id:f.id,day,date:new Date(Date.UTC(2025+this.season,2,day)).toISOString().slice(0,10),
     home:f.home,away:f.away,kind,result,played:!!result,active:current?.id===f.id,round:f.round});
   };
   if(!all)this.preseason?.games.forEach((f,i)=>push(f,12+i*4,'preseason',this.preseason.results));
   let day=28,run=0;
   const next=()=>{day++;if(++run===6){day++;run=0;}};
   for(let r=0;r<this.schedule.length;r++){
    if(r===il?.startRound){
     day++;run=0;
     for(const fields of il.rounds){for(const f of fields)push(f,day,'interleague',il.results);next();}
     day+=3;run=0;
    }else if(!il&&r===Math.floor(this.schedule.length/2)){day+=3;run=0;}
    for(const f of this.schedule[r])push(f,day,'regular',this.results);
    if(all&&this.isNPB)for(const f of this.otherSchedule[r])push(f,day,'regular',this.otherResults);
    next();
   }
   return rows;
  }
  // Fast progression resolves one REAL fixture at a time. The caller owns
  // pause/stage decisions; exhibition and postseason stats stay separate.
  simulateNext(){
   if(this.currentGame||this.offseason||this.postseasonCompleted)return false;
   if(this.preseasonActive)return this.simulatePreseasonGame();
   this.advanceInterleagueByes();
   const f=this.activeFixture;
   if(!f||this.activeRoundDone)return false;
   return this.completeActiveGame({...this.simulate(f),leagueFixtureId:f.id});
  }
  advanceCompleted(){
   if(this.currentGame||this.offseason||this.preseasonActive||!this.activeRoundDone)return false;
   return this.postseason?this.nextPlayoff():this.next();
  }
  // ---- Preseason (オープン戦, v137): a short exhibition slate played before
  // opening day. It lives entirely outside the regular schedule: results go
  // to preseason.results (never this.results), simulated stats are discarded
  // instead of folded into playerStats, and standings/totalGames never see
  // it. Three games against the first three other clubs, alternating
  // home/away. Farm-assigned players may appear in live games (app.js lifts
  // the farm exclusion for preseason fixtures) and earn a small development
  // credit, mirroring the v124 farm-game credit cadence at half size.
  static PRESEASON_COUNT=3;
  buildPreseason(){
   const others=this.clubs.filter(c=>c.id!==this.clubId);
   const games=others.slice(0,NightPennant.PRESEASON_COUNT).map((c,i)=>i%2?{id:'pre-'+(i+1),home:this.clubId,away:c.id,preseason:true}:{id:'pre-'+(i+1),home:c.id,away:this.clubId,preseason:true});
   return {games,index:0,results:{},done:games.length===0,skipped:false};
  }
  static normalizePreseason(raw,p){
   // Pre-v137 saves carry no preseason field: their season is already under
   // way, so the preseason is simply over (never re-opened mid-season).
   const over={games:[],index:0,results:{},done:true,skipped:false};
   if(!raw||typeof raw!=='object'||!Array.isArray(raw.games)||!raw.games.length)return over;
   const ids=new Set(p.clubs.map(c=>c.id)),games=[];
   for(const g of raw.games){
    if(!g||typeof g.id!=='string'||!ids.has(g.home)||!ids.has(g.away)||g.home===g.away||games.some(x=>x.id===g.id))return over;
    games.push({id:g.id,home:g.home,away:g.away,preseason:true});
   }
   const results={};
   if(raw.results&&typeof raw.results==='object')for(const g of games){
    const r=raw.results[g.id];
    if(r&&Number.isInteger(r.homeScore)&&Number.isInteger(r.awayScore)&&r.homeScore>=0&&r.awayScore>=0&&r.homeScore!==r.awayScore)results[g.id]={...g,homeScore:r.homeScore,awayScore:r.awayScore,innings:Number.isInteger(r.innings)?r.innings:1,credits:Array.isArray(r.credits)?r.credits.filter(x=>typeof x==='string'):[]};
   }
   const playedCount=Object.keys(results).length;
   // Results must be exactly the first N fixtures in order; anything else is
   // inconsistent, so fail safe to "preseason over" rather than trapping the
   // season behind a broken slate.
   if(games.slice(0,playedCount).some(g=>!results[g.id]))return {games,index:games.length,results:{},done:true,skipped:false};
   const index=Number.isInteger(raw.index)?Math.max(playedCount,Math.min(games.length,raw.index)):playedCount;
   if(index!==playedCount&&!(raw.done===true&&index===games.length))return {games,index:games.length,results:{},done:true,skipped:false};
   return {games,index,results,done:raw.done===true||index>=games.length,skipped:raw.skipped===true};
  }
  get preseasonActive(){return !!this.preseason&&!this.preseason.done;}
  get preseasonFixture(){if(!this.preseasonActive)return null;return this.preseason.games[this.preseason.index]||null;}
  get preseasonPlayed(){return Object.keys(this.preseason?.results||{}).length;}
  // One development step (half the v124 farm-game credit) for each of the
  // user's farm-assigned players who actually appeared in a live preseason
  // game, stepped through the same every-4-rounds bonus cadence.
  preseasonCredit(game){
   if(!game)return [];
   const mine=new Set(this.farmIds(this.clubId));
   const appeared=new Set([...Object.keys(game.box||{}),...Object.keys(game.pitchingStats||{})]);
   const credited=[];
   this.farmProgress=this.farmProgress||{};this.ratingMods=this.ratingMods||{};
   for(const id of mine){
    if(!appeared.has(id))continue;
    const prog=this.farmProgress[id]||(this.farmProgress[id]={rounds:0,bonus:0});
    prog.rounds++;
    if(prog.rounds%4===0&&prog.bonus<6)this._farmBonus(id,prog,this.clubId);
    credited.push(id);
   }
   return credited;
  }
  completePreseasonGame(score,game){
   const pre=this.preseason,f=this.preseasonFixture;
   if(!pre||!f||!score||pre.results[f.id])return false;
   if(!this.validScore(score,f)||score.leagueFixtureId&&score.leagueFixtureId!==f.id)return false;
   if(score.teams&&(score.teams.home.id!==f.home||score.teams.away.id!==f.away))return false;
   const credits=game?this.preseasonCredit(game):[];
   pre.results[f.id]={...f,homeScore:score.homeScore,awayScore:score.awayScore,innings:score.inning||score.innings||this.innings,credits};
   pre.index++;this.currentGame=null;
   if(pre.index>=pre.games.length){pre.done=true;this.pushNews('オープン戦が終了し、ペナントレースが開幕した');}
   else this.pushNews(`オープン戦 第${pre.index}戦が終了（残り${pre.games.length-pre.index}試合）`);
   return true;
  }
  simulatePreseasonGame(){
   const f=this.preseasonFixture;if(!f)return false;
   // The sim's player stats are deliberately discarded: preseason numbers
   // never enter the season's playerStats.
   const s=this.simulate(f);
   return this.completePreseasonGame({homeScore:s.homeScore,awayScore:s.awayScore,inning:s.innings});
  }
  skipPreseason(){
   const pre=this.preseason;
   if(!pre||pre.done)return false;
   pre.done=true;pre.skipped=true;this.currentGame=null;
   this.pushNews('オープン戦をスキップして開幕した');
   return true;
  }
  // ---- Interleague block (v166, checker item "pennant-interleague"):
  // a self-contained phase layered on the regular season exactly like
  // the postseason: it activates when the regular schedule reaches its
  // midpoint round (startRound) and the regular round does not advance
  // while it runs. Every club of this league plays every partner-league
  // club once (INTERLEAGUE_GAMES per opponent), so the user's club adds
  // partnerClubs.length games to its season. Results live in
  // interleague.results (never this.results/otherResults, whose
  // validators assume same-league fixtures) and are INTEGRATED: the
  // wins/losses count in both leagues' standings and the simulated
  // games' player stats fold into playerStats, so category races,
  // awards, playoff seeds and the NPB Climax Series all see them. The
  // DH rule is the league's own (this.dh), unchanged for cross games —
  // every built-in league plays with the DH, as in the regular season.
  // Clubs of the smaller league sit out some rounds; a round in which
  // the user's club has no game is simulated whole and skipped over by
  // advanceInterleagueByes(), which runs at every phase entry point
  // (dashboard render, the interleague APIs, restore) — but never from
  // next(), so seasons driven purely through the classic
  // completeRound/next path are untouched by the block.
  static INTERLEAGUE_GAMES=1;
  buildInterleague(){
   const partner=interleaguePartners[this.leagueId];
   if(!partner)return null;
   // Fail safe: if the partner league's club data is unavailable in
   // this runtime (e.g. a career context that never loads the KBO/NPB
   // roster files), there is nobody to play — no block at all, rather
   // than a block of empty rounds that would trap the season.
   const partnerClubs=this.divisionClubs(partner);
   if(!partnerClubs.length||!this.clubs.length)return null;
   const rounds=this.scheduleType==='npb143'?annualCross(this.season):interleagueRounds(this.clubs.map(c=>c.id),partnerClubs.map(c=>c.id));
   let startRound=this.scheduleType==='npb143'?annualSplit:Math.floor(this.schedule.length/2);
   // A seven-team standard league opens each circuit with the user's bye.
   // advanceByes settles that day atomically. Show and validate the break at
   // the first playable round, not in the middle of that transaction.
   if(this.schema===5)while(!this.schedule[startRound].some(f=>participant(f,this.clubId)))startRound++;
   return {partner,startRound,index:0,rounds,results:{},done:false,started:false};
  }
  static normalizeInterleague(raw,p){
   // Pre-v166 saves carry no interleague field: their season is already
   // under way, so no block is injected mid-season (null); the next
   // season built by startNextSeason gets one. A malformed block in a
   // newer save also fails safe to null rather than trapping the season.
   if(!raw||typeof raw!=='object')return null;
   const partner=interleaguePartners[p.leagueId];
   if(!partner||raw.partner!==partner)return null;
   const canonical=p.buildInterleague();
   if(!canonical||raw.startRound!==canonical.startRound)return null;
   const expected=canonical.rounds;
   if(!Array.isArray(raw.rounds)||raw.rounds.length!==expected.length)return null;
   for(let r=0;r<expected.length;r++){
    const round=raw.rounds[r],exp=expected[r];
    if(!Array.isArray(round)||round.length!==exp.length)return null;
    for(let j=0;j<exp.length;j++){const f=round[j];if(!f||f.id!==exp[j].id||f.home!==exp[j].home||f.away!==exp[j].away)return null;}
   }
   if(!raw.results||typeof raw.results!=='object'||Array.isArray(raw.results))return null;
   const byId=new Map(expected.flat().map(f=>[f.id,f])),results={};
   for(const [id,res] of Object.entries(raw.results)){
    const f=byId.get(id);if(!f||!res||typeof res!=='object')return null;
    if(!p.validScore(res,f)||['home','away','id'].some(k=>(p.schema===5||Object.hasOwn(res,k))&&res[k]!==f[k]))return null;
    results[id]={...f,homeScore:res.homeScore,awayScore:res.awayScore,innings:Number.isInteger(res.innings)?res.innings:1,...(res.weather?{weather:res.weather}:{}),...(res.cold?{cold:true}:{}),...(res.report?{report:res.report}:{})};
   }
   const index=Number.isInteger(raw.index)?raw.index:-1;
   if(index<0||index>expected.length)return null;
   // Invariant of every reachable state: rounds before index are fully
   // resulted, the current round is untouched or fully resulted (a live
   // game in progress has no result yet; completing it sims the rest of
   // the round at once), and later rounds are untouched.
   for(let r=0;r<expected.length;r++){
    const ids=expected[r].map(f=>f.id),n=ids.filter(id=>results[id]).length;
    if(r<index&&n!==ids.length)return null;
    if(r===index&&n!==0&&n!==ids.length)return null;
    if(r>index&&n!==0)return null;
   }
   if(p.schema===5&&raw.done!==(index===expected.length))return null;
   return {partner,startRound:raw.startRound,index,rounds:expected,results,done:raw.done===true||index>=expected.length,started:raw.started===true};
  }
  get interleagueActive(){
   const il=this.interleague;
   return !!il&&!il.done&&!this.postseason&&!this.completed&&this.round>=il.startRound;
  }
  get interleagueFixture(){
   if(!this.interleagueActive)return null;
   const fixtures=this.interleague.rounds[this.interleague.index]||[];
   return fixtures.find(f=>[f.home,f.away].includes(this.clubId))||null;
  }
  get interleagueGames(){
   const il=this.interleague;if(!il)return 0;
   return il.rounds.flat().filter(f=>[f.home,f.away].includes(this.clubId)).length;
  }
  get totalGamesAll(){return this.totalGames+this.interleagueGames;}
  advanceInterleagueByes(){
   const il=this.interleague;if(!il||il.done)return;
   if(this.interleagueActive&&!il.started){il.started=true;this.pushNews(`交流戦が開幕（${leagues[il.partner]||il.partner}との対戦）`);}
   while(this.interleagueActive&&il.index<il.rounds.length&&!il.rounds[il.index].some(f=>[f.home,f.away].includes(this.clubId))){
    this.simulateRound(il.rounds[il.index],il.results);il.index++;
   }
   if(il.index>=il.rounds.length&&!il.done){il.done=true;this.pushNews('交流戦が終了し、ペナントレースが再開した');}
  }
  completeInterleagueGame(score){
   this.advanceInterleagueByes();
   const il=this.interleague;if(!this.interleagueActive)return false;
   const f=this.interleagueFixture;if(!f||il.results[f.id])return false;
   if(!this.validScore(score,f))throw Error('Invalid interleague score');
   if(score.leagueFixtureId&&score.leagueFixtureId!==f.id)return false;
   if(score.teams&&(score.teams.home.id!==f.home||score.teams.away.id!==f.away))return false;
   il.results[f.id]=this.scoreLine(f,score);
   if(score.stats)this.foldSimStats(score.stats);
   this.advanceRotation(f);this.pitcher=this.starterIndexFor(this.clubId);
   this.simulateRound(il.rounds[il.index],il.results);
   this.currentGame=null;
   this.noteGame(f,il.results[f.id],score);
   return true;
  }
  simulateInterleagueGame(){
   this.advanceInterleagueByes();
   if(!this.interleagueActive||!this.interleagueFixture||this.interleague.results[this.interleagueFixture.id])return false;
   const s=this.simulate(this.interleagueFixture);
   return this.completeInterleagueGame(s);
  }
  nextInterleague(){
   const il=this.interleague;if(!il||il.done||!this.interleagueActive)return false;
   const fixtures=il.rounds[il.index]||[],f=fixtures.find(x=>[x.home,x.away].includes(this.clubId));
   if(f&&!il.results[f.id])return false;
   if(!f)this.simulateRound(fixtures,il.results);
   il.index++;this.currentGame=null;
   if(il.index>=il.rounds.length){il.done=true;this.pushNews('交流戦が終了し、ペナントレースが再開した');}
   this.advanceInterleagueByes();
   return true;
  }
  static restore(raw){
   try{
    if(![1,2,3,4,5].includes(raw?.schema))return null;
    // Migrations operate on a detached value; opening a slot must not edit
    // the caller's object or move bytes between slots.
    return NightPennant.readSeason(JSON.parse(JSON.stringify(raw)));
   }catch{return null;}
  }
  static readSeason(s){
   const leagueId=s.schema<3?'cpbl':s.leagueId,count=s.schema===1?4:s.gamesPerOpponent;
   const split=isSplit(leagueId),modern=s.schema===5,annual=modern&&s.scheduleType==='npb143';
   if(!modern&&split!==(s.schema===4)||!Number.isInteger(count)||(annual?count!==25||!split:count<1||count>10))return null;
   const custom=s.customLeague?validateCustomLeague(s.customLeague).def:null;
   if(s.customLeague&&custom?.id!==leagueId||leagueId.startsWith('custom-')&&!custom)return null;
   const p=Object.create(NightPennant.prototype);
   for(const [key,val] of Object.entries(s)){
    if(key in NightPennant.prototype||['__proto__','prototype','constructor'].includes(key))return null;
    p[key]=val;
   }
   p.schema=modern?5:split?4:3;p.leagueId=leagueId;p.gamesPerOpponent=count;
   p.customLeague=custom;p.scheduleType=annual?'npb143':'standard';p.season??=1;
   if(!modern){p.innings=1;p.maxInnings=null;}
   if(!p.validFormat()||!Number.isSafeInteger(p.season)||p.season<1||p.season>7000)return null;
   if(modern&&!['standard','npb143'].includes(s.scheduleType))return null;
   const members=p.clubs;
   if(!members.some(c=>c.id===s.clubId)||!validSchedule(s.schedule,members,count)||!Number.isInteger(s.round)||s.round<0||s.round>=s.schedule.length)return null;
   if(!s.schedule[s.round].some(f=>participant(f,s.clubId)))return null;
   if(split&&!validSchedule(s.otherSchedule,p.divisionClubs(p.otherLeague),count))return null;
   const ordered=members.map(c=>c.id),other=split?p.divisionClubs(p.otherLeague).map(c=>c.id):[];
   if(modern&&(JSON.stringify(ordered)!==JSON.stringify(s.memberIds)||split&&JSON.stringify(other)!==JSON.stringify(s.partnerIds)))return null;
   if(annual&&(!sameFixtures(s.schedule,divisionRounds(leagueId,p.season))||!sameFixtures(s.otherSchedule,divisionRounds(p.otherLeague,p.season))))return null;
   p.memberIds=ordered;if(split)p.partnerIds=other;
   p.dh=custom||modern?s.dh!==false:true;p.playoffs=custom||modern?s.playoffs!==false:true;
   p.results ||= {};p.postseason ||= null;p.rotation ||= {};p.playerStats ||= {};p.history ||= [];p.injuries ||= {};p.settledRound ??= -1;p.season ??= 1;p.rosterMoves ||= {};p.customPlayers ||= {};p.departed ||= [];p.ratingMods ||= {};p.ages ||= {};p.news ||= [];p.tradeOffer ??= null;p.negotiationLog=(Array.isArray(p.negotiationLog)?p.negotiationLog.filter(e=>e&&typeof e==='object'&&typeof e.kind==='string').slice(0,40):[]);p.offseason ??= null;p.titles ||= [];p.seasonArchive ||= [];p.mastery ||= {};p.learnedPitches=(p.learnedPitches&&typeof p.learnedPitches==='object'&&!Array.isArray(p.learnedPitches))?Object.fromEntries(Object.entries(p.learnedPitches).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v.filter(x=>typeof x==='string')] )):{};p.pitchLearning=(p.pitchLearning&&typeof p.pitchLearning==='object'&&!Array.isArray(p.pitchLearning))?p.pitchLearning:{};p.farmGameRound ??= -1;p.farmMoves ||= {};p.farmProgress ||= {};p.allstarPlayed ??= false;p.celebrated ??= false;p.faDone ??= false;p.preseason=NightPennant.normalizePreseason(p.preseason,p);const originalIL=p.interleague;
   p.interleague=NightPennant.normalizeInterleague(p.interleague,p);
   if(modern&&(originalIL||p.buildInterleague())&&!p.interleague)return null;
   if(modern&&!Array.isArray(p.seasonArchive))p.seasonArchive=unpackArchive(p.seasonArchive);
   if(p.interleague)p.advanceInterleagueByes();
   if(split)p.otherResults ||= {};
   if(modern){
    if(!validResults(p,p.schedule,p.results)||split&&(!validResults(p,p.otherSchedule,p.otherResults)||!!p.otherResults[p.otherSchedule[p.round][0].id]!==p.roundDone))return null;
    if(p.interleague&&p.round>p.interleague.startRound&&!p.interleague.done)return null;
    if(p.interleague&&p.round<p.interleague.startRound&&(p.interleague.index||Object.keys(p.interleague.results).length))return null;
    if(p.currentGame&&!p.validCheckpoint())return null;
    if(p.currentGame?.useTeamStaff===true){
     const g=p.currentGame.state;
     if(!Array.isArray(g.teams.home.pitchers)||!Array.isArray(g.teams.away.pitchers))return null;
     g.pitchingStaff={home:g.teams.home.pitchers,away:g.teams.away.pitchers};
     delete p.currentGame.useTeamStaff;
    }
   }
   if(p.postseason&&!(split?NightNPBPostseason.valid(p):p.validPostseason()))return null;
   p.seasonHistory??=[];p.careerStats??=p.accumulateArchive();
   if(!Array.isArray(p.seasonHistory)||!Array.isArray(p.seasonArchive)||!Array.isArray(p.departed))return null;
   if(custom)registerCustomLeague(custom);
   if(p.managed)window.NightPennantOffice?.onRestore?.(p);
   return p;
  }
  validCheckpoint(){
   const g=this.currentGame?.state,f=this.preseasonActive?this.preseasonFixture:this.activeFixture;
   if(!f||!g||this.offseason||!this.preseasonActive&&this.activeRoundDone)return false;
   const rule=this.rulesFor(f);
   return [3,4].includes(this.currentGame.schema)&&g.mode==='pennant'&&g.leagueFixtureId===f.id&&
    g.teams?.home?.id===f.home&&g.teams?.away?.id===f.away&&g.totalInnings===rule.innings&&
    (g.maxInnings??null)===rule.maxInnings&&g.phase!=='ended'&&!!g.preseasonGame===!!f.preseason;
  }
  // One statistical line per player and season, even if traded midyear.
  aggregateRows(stats,division=null){
   const lines=Object.create(null);
   for(const [key,v] of Object.entries(stats||{})){
    const pid=playerId(key);
    if(!pid||division&&!division.has(v.clubId))continue;
    const row=lines[pid]||={pid,name:v.name,pos:v.pos,clubs:[]};
    if(!row.clubs.includes(v.clubId))row.clubs.push(v.clubId);
    row.clubId=v.clubId;
    for(const field of scoreFields)row[field]=(row[field]||0)+(v[field]||0);
   }
   return lines;
  }
  accumulateArchive(archive=this.seasonArchive,career=Object.create(null)){
   for(const year of archive){
    for(const v of Object.values(this.aggregateRows(year.stats))){
     if(!v.pa&&!v.outs&&!v.pitches&&!v.runs)continue;
     const r=career[v.pid]||={pid:v.pid,name:v.name,pos:v.pos,seasons:0};
     r.clubId=v.clubId;r.seasons++;
     for(const field of scoreFields)r[field]=(r[field]||0)+v[field];
    }
   }
   return career;
  }
  qualification(){
   // A loaded two-out inning offers only one defensive out instead of
   // three; these are game thresholds, not professional-league rules.
   const capacity=this.totalGamesAll*(this.innings===1?1:3*this.innings);
   return {pa:Math.max(1,Math.ceil(capacity*3.1/27)),outs:Math.max(1,Math.ceil(capacity/9))};
  }
  magic(id=this.clubId){
   if(this.completed)return this.playoffSeeds()[0]?.clubId===id?0:null;
   const rows=this.standings(),leader=rows[0];
   if(leader.id!==id)return null;
   const left=this.totalGamesAll-leader.played;
   if(left<0)return null;
   const direct={};
   for(const day of this.schedule)for(const f of day)if(!this.results[f.id]&&participant(f,id)){
    const x=f.home===id?f.away:f.home;direct[x]=(direct[x]||0)+1;
   }
   // Worst case for each rival: lose all non-wins, win all non-direct
   // games first. This maximises rival wins while minimising our pct.
   // A tie on every fixed criterion still allows an unknown run margin:
   // don't announce a clinch on that basis.
   const compare=(w,l,rw,rl)=>(this.isNPB||this.maxInnings?w/(w+l||1)-rw/(rw+rl||1):0)||w-rw||rl-l;
   // No light while any rival can overtake us by winning out, even if
   // we win all non-direct games. Preserve ambiguity on a tiebreak.
   if(rows.slice(1).some(r=>{
    const d=direct[r.id]||0;
    return compare(leader.wins+left-d,leader.losses+d,r.wins+this.totalGamesAll-r.played,r.losses)<=0;
   }))return null;
   const clinches=n=>rows.slice(1).every(r=>{
    const forced=Math.max(0,n-(left-(direct[r.id]||0))),remain=this.totalGamesAll-r.played;
    const w=leader.wins+n,l=leader.losses+left-n,rw=r.wins+remain-forced,rl=r.losses+forced;
    return compare(w,l,rw,rl)>0;
   });
   if(!clinches(left))return null;
   let lo=0,hi=left;
   while(lo<hi){const n=(lo+hi)>>1;if(clinches(n))hi=n;else lo=n+1;}
   return lo;
  }
  get totalGames(){return this.gamesPerOpponent*(this.clubs.length-1);}
  get clubs(){return this.divisionClubs(this.leagueId);}
  get isNPB(){return isSplit(this.leagueId);}
  get otherLeague(){return this.isNPB?otherLeague(this.leagueId):null;}
  get club(){return NightTeams.get(this.clubId);}
  get fixture(){return this.schedule[this.round].find(f=>[f.home,f.away].includes(this.clubId));}
  get roundDone(){return !!this.results[this.fixture?.id];}
  get completed(){return this.round===this.schedule.length-1&&this.roundDone;}
  get played(){let n=Object.values(this.results).filter(r=>[r.home,r.away].includes(this.clubId)).length;const il=this.interleague;if(il?.results)n+=Object.values(il.results).filter(r=>[r.home,r.away].includes(this.clubId)).length;return n;}
  next(){
   // A driver advancing the season with completeActiveGame + next()
   // (the classic career does exactly this) moves the interleague
   // block forward with the same call once the current interleague
   // round is fully resulted. An untouched block (no interleague
   // results yet) falls through to the regular advance, so seasons
   // driven purely through completeRound/next never engage it.
   if(this.interleagueActive){const il=this.interleague,fixtures=il.rounds[il.index]||[];if(fixtures.length&&fixtures.every(f=>il.results[f.id]))return this.nextInterleague();}
   if(!this.roundDone||this.completed||this.currentGame)return false;this.round++;this.currentGame=null;this.advanceByes();if(this.schema===5)this.advanceInterleagueByes();return true;
  }
  starterIndexFor(clubId,club=this.clubRoster(clubId)){
   if(!club)return 0;
   const out=new Set(this.injuredIds(clubId));
   let pool=club.pitchers.map((p,i)=>i).filter(i=>club.pitchers[i].role==='SP'&&!out.has(club.pitchers[i].id)&&!(this.farmMoves||{})[club.pitchers[i].id]);
   if(!pool.length)pool=club.pitchers.map((p,i)=>i).filter(i=>!out.has(club.pitchers[i].id)&&!this.farmMoves?.[club.pitchers[i].id]);
   const list=pool.length?pool:club.pitchers.map((_,i)=>i).slice(0,4);
   if(this.season===1&&club.startingPitcherId){const opening=club.pitchers.findIndex(p=>p.id===club.startingPitcherId);if(opening>=0&&!out.has(club.startingPitcherId)&&!(this.farmMoves||{})[club.startingPitcherId]){const i=list.indexOf(opening);if(i>=0)list.splice(i,1);list.unshift(opening);}}
   const depth=this.schema===5?Math.min(list.length,5):list.length;
   return list[(this.rotation[clubId]||0)%depth];
  }
  clubRoster(clubId){
   const club=NightTeams.get(clubId);if(!club)return club;
   const moves=this.rosterMoves||{},custom=this.customPlayers||{},gone=new Set(this.departed||[]),mods=this.ratingMods||{};
   const keep=p=>!gone.has(p.id)&&(!moves[p.id]||moves[p.id]===clubId);
   const batters=club.batters.filter(keep),pitchers=club.pitchers.filter(keep);
   const incoming=new Set(Object.keys(moves).filter(id=>moves[id]===clubId&&!custom[id]));
   if(incoming.size)for(const src of poolClubs()){
    if(src.id===clubId)continue;
    for(const p of src.batters||[])if(incoming.has(p.id)&&!gone.has(p.id))batters.push(p);
    for(const p of src.pitchers||[])if(incoming.has(p.id)&&!gone.has(p.id))pitchers.push(p);
   }
   for(const p of Object.values(custom))if(p.clubId===clubId&&!gone.has(p.id))(p.pos==='P'?pitchers:batters).push(p);
   const adj=p=>{const m=mods[p.id],learned=(this.learnedPitches||{})[p.id];if(!m&&!learned?.length)return this.managed||this.schema===5?{...p}:p;const o={...p};if(m)for(const k of Object.keys(m))o[k]=k==='velocity'?Math.max(100,Math.min(170,(o[k]||140)+m[k])):Math.max(20,Math.min(99,(o[k]||60)+m[k]));if(learned?.length&&(p.pos==='P'||p.velocity))o.pitches=[...(p.pitches||['fast']),...learned.filter(id=>!(p.pitches||[]).includes(id))];return o;};
   const out={...club,batters:batters.map(adj),pitchers:pitchers.map(adj)};
   const avail=new Set(out.batters.map(p=>p.id));
   out.startingOrder=(club.startingOrder||[]).filter(id=>avail.has(id));
   for(const p of [...out.batters].sort((a,b)=>(b.contact+b.power)-(a.contact+a.power)))if(out.startingOrder.length>=9)break;else if(!out.startingOrder.includes(p.id))out.startingOrder.push(p.id);
   out.startingFielding=Object.fromEntries(Object.entries(club.startingFielding||{}).filter(([,id])=>avail.has(id)));
   return this.managed&&this.office?window.NightPennantOffice?.form?.(this,out)||out:out;
  }
  rosterSafe(clubId,players,excluded=new Set()){
   const out=new Set(this.injuredIds(clubId));
   const field=players.filter(q=>!excluded.has(q.id)&&!this.farmMoves?.[q.id]&&!out.has(q.id)&&
     !(this.injuries?.[q.id]?.returnRound>this.round));
   const bats=field.filter(q=>q.pos!=='P'&&!q.velocity),arms=field.filter(q=>q.pos==='P'||q.velocity);
   return bats.length>=10&&bats.some(isCatcher)&&arms.length>=4&&arms.some(q=>q.role==='SP'||!q.role);
  }
  exchange(a,x,b,y){
   if(!x||!y||x===y)return false;
   return this._move(a,x,b,y);
  }
  transfer(a,x,b){return this._move(a,x,b,null);}
  _move(a,x,b,y){
   if(!x||a===b||this.currentGame||![a,b].every(id=>this.clubs.some(c=>c.id===id)))return false;
   const office=window.NightPennantOffice;
   const A=memberList(this.clubRoster(a)),B=memberList(this.clubRoster(b));
   const find=(list,id)=>list.find(q=>q.id===id),X=find(A,x),Y=y&&find(B,y);
   if(!X||find(B,x)||y&&(!Y||find(A,y)))return false;
   const moves=y?[[x,a,b],[y,b,a]]:[[x,a,b]];
   for(const [id,from,to] of moves)if(this.offseason?.retiring?.some(q=>q.id===id)||
    office?.protected?.(this,id)||office?.canMove?.(this,id,to)===false)return false;
   if(!this.rosterSafe(a,A.filter(q=>q!==X).concat(Y?[Y]:[]))||
      !this.rosterSafe(b,B.filter(q=>q!==Y).concat(X)))return false;
   // Preflight both sides first. Write only local copies so a hook error
   // cannot leave a partially traded club or a partially charged contract.
   const before={rosterMoves:this.rosterMoves,customPlayers:this.customPlayers,farmMoves:this.farmMoves,
    injuries:this.injuries,office:this.office?JSON.parse(JSON.stringify(this.office)):this.office,pitcher:this.pitcher,
    order:this.order,fielding:this.fielding,tradeOffer:this.tradeOffer};
   try{
    for(const key of ['rosterMoves','customPlayers','farmMoves','injuries'])this[key]={...this[key]};
    for(const [id,from,to] of moves){
     if(this.customPlayers[id]){this.customPlayers[id]={...this.customPlayers[id],clubId:to};delete this.rosterMoves[id];}
     else this.rosterMoves[id]=to;
     if(this.farmMoves[id])this.farmMoves[id]=to;
     if(this.injuries[id])this.injuries[id]={...this.injuries[id],clubId:to};
    }
    for(const [id,from,to] of moves)office?.onMove?.(this,id,from,to);
    if(a===this.clubId||b===this.clubId)this.pitcher=this.starterIndexFor(this.clubId);
    if(this.tradeOffer&&moves.some(([id])=>[this.tradeOffer.giveId,this.tradeOffer.takeId].includes(id)))this.tradeOffer=null;
    return true;
   }catch{Object.assign(this,before);return false;}
  }
  playerValue(p){
   if(!p)return 0;
   return p.pos==='P'||p.velocity?(p.velocity||0)+(p.control||0)+(p.stamina||0)*.6+(p.movement||0)*.8:(p.contact||0)+(p.power||0)+(p.run||0)*.6+(p.field||0)*.5;
  }
  pushNews(text){(this.news||(this.news=[])).unshift({round:this.round,text});this.news=this.news.slice(0,10);}
  maybeTradeOffer(){
   const randomEvent=random(hash(this.id+'/maybeTradeOffer/'+this.season+'/'+this.round));
   if(this.tradeOffer||this.completed||this.round<2||this.round>this.schedule.length-4||randomEvent()>=.3)return;
   const others=this.clubs.filter(c=>c.id!==this.clubId),from=others[Math.floor(randomEvent()*others.length)];
   const mine=this.clubRoster(this.clubId),theirs=this.clubRoster(from.id);
   const allow=(p,c)=>!window.NightPennantOffice?.protected?.(this,p.id)&&window.NightPennantOffice?.canMove?.(this,p.id,c)!==false;
   const myPool=[...mine.batters.slice(2,12),...mine.pitchers.slice(1,6)].filter(q=>allow(q,from.id));
   const theirPool=[...theirs.batters.slice(2,12),...theirs.pitchers.slice(1,6)].filter(q=>allow(q,this.clubId));
   const give=theirPool[Math.floor(randomEvent()*theirPool.length)];if(!give||!myPool.length)return;
   const want=myPool.map(p=>({p,d:Math.abs(this.playerValue(p)-this.playerValue(give))})).sort((a,b)=>a.d-b.d)[0].p;
   this.tradeOffer={fromClub:from.id,giveId:give.id,giveName:give.name,takeId:want.id,takeName:want.name,expiresRound:this.round+2};
   this.pushNews(`${from.short}からトレード提案が届いた`);
  }
  acceptTrade(){
   const o=this.tradeOffer;if(!o)return false;
   return this._executeTrade(o.takeId,false);
  }
  _executeTrade(takeId,negotiated){
   const o=this.tradeOffer;if(!o)return false;
   let takeName=o.takeName;
   if(takeId!==o.takeId){
    const mine=this.clubRoster(this.clubId);
    const t=[...mine.batters,...mine.pitchers].find(x=>x.id===takeId);if(!t)return false;
    takeName=t.name;
   }
   if(this.round>o.expiresRound||!this.exchange(this.clubId,takeId,o.fromClub,o.giveId))return false;
   this._negLog({kind:'trade',targetId:o.giveId,targetName:o.giveName,clubId:o.fromClub,offer:takeName,response:'accepted',negotiated:!!negotiated});
   this.pushNews(`トレード成立: ${o.giveName} ⇄ ${takeName}`);this.tradeOffer=null;return true;
  }
  declineTrade(){if(!this.tradeOffer)return;this._negLog({kind:'trade',targetId:this.tradeOffer.giveId,targetName:this.tradeOffer.giveName,clubId:this.tradeOffer.fromClub,offer:this.tradeOffer.takeName,response:'declined'});this.pushNews('トレード提案を見送った');this.tradeOffer=null;}
  _negLog(entry){
   this.negotiationLog=this.negotiationLog||[];
   this.negotiationLog.unshift({season:this.season||1,round:this.round,...entry});
   this.negotiationLog=this.negotiationLog.slice(0,40);
  }
  // ---- Trade negotiation (v165, checker item "negotiation-dialogue"):
  // the incoming offer (maybeTradeOffer) used to be accept/decline only.
  // The user may instead counter with a DIFFERENT player of their own:
  // the partner club evaluates the swap with the same playerValue metric
  // that built the original offer. A rejection is recorded on the offer
  // (rejectedTakeIds), the same player can never be re-proposed, and the
  // partner answers with a concrete counter demand (counterTakeId: the
  // roster player closest in value to what they give up). At most
  // TRADE_NEG_MAX rounds; a third rejection breaks the talks down and
  // the offer is withdrawn. The offer's existing expiry still applies.
  static TRADE_NEG_MAX=3;
  tradeNegotiation(){
   const o=this.tradeOffer;if(!o)return null;
   o.negotiation=o.negotiation&&typeof o.negotiation==='object'?o.negotiation:{rounds:0,history:[],rejectedTakeIds:[],counterTakeId:null,counterTakeName:null,status:'open'};
   return o.negotiation;
  }
  tradeNegChance(takeValue,giveValue){
   const r=giveValue>0?takeValue/giveValue:0;
   return r>=.9?1:r>=.75?.6:r>=.6?.25:.05;
  }
  tradeNegotiate(takeId,roll){
   const o=this.tradeOffer;if(!o)return false;
   const neg=this.tradeNegotiation();
   if(neg.status!=='open'||neg.rounds>=NightPennant.TRADE_NEG_MAX)return {response:'closed',rounds:neg.rounds};
   if(takeId===o.takeId)return {response:'original',rounds:neg.rounds};
   if(neg.rejectedTakeIds.includes(takeId))return {response:'blocked',reason:'same-condition',rounds:neg.rounds};
   const mine=this.clubRoster(this.clubId),theirs=this.clubRoster(o.fromClub);
   const take=[...mine.batters,...mine.pitchers].find(x=>x.id===takeId);
   const give=[...theirs.batters,...theirs.pitchers].find(x=>x.id===o.giveId);
   if(!take||!give||this.round>o.expiresRound||window.NightPennantOffice?.protected?.(this,take.id))return false;
   const chance=takeId===neg.counterTakeId?1:this.tradeNegChance(this.playerValue(take),this.playerValue(give));
   const r=roll===undefined?random(hash(this.id+'/trade-neg/'+(this.season||1)+'/'+o.giveId+'/'+takeId+'/'+neg.rounds))():roll;
   if(!(r>=0&&r<1))return false;
   if(r<chance){
    if(!this._executeTrade(takeId,true))return false;
    neg.history.push({takeId,takeName:take.name,response:'accepted',round:this.round});
    return {response:'accepted',takeId,takeName:take.name,chance,rounds:neg.rounds};
   }
   neg.rounds++;neg.rejectedTakeIds.push(takeId);
   // Concrete counter demand: from the same pool maybeTradeOffer draws
   // from, the not-yet-rejected player closest in value to the give.
   const pool=[...mine.batters.slice(2,12),...mine.pitchers.slice(1,6)].filter(x=>x.id!==takeId&&!neg.rejectedTakeIds.includes(x.id)&&!window.NightPennantOffice?.protected?.(this,x.id));
   const gv=this.playerValue(give);
   const counter=pool.map(x=>({x,d:Math.abs(this.playerValue(x)-gv),ok:this.playerValue(x)>=gv*.7})).sort((a,b)=>(b.ok-a.ok)||a.d-b.d)[0]?.x||null;
   neg.counterTakeId=counter?counter.id:null;neg.counterTakeName=counter?counter.name:null;
   neg.history.push({takeId,takeName:take.name,response:'rejected',counterTakeId:neg.counterTakeId,round:this.round});
   this._negLog({kind:'trade',targetId:o.giveId,targetName:o.giveName,clubId:o.fromClub,offer:take.name,response:'rejected',counter:neg.counterTakeName});
   if(neg.rounds>=NightPennant.TRADE_NEG_MAX){
    neg.status='broken';
    this._negLog({kind:'trade',targetId:o.giveId,targetName:o.giveName,clubId:o.fromClub,offer:take.name,response:'broken'});
    this.pushNews(`${o.giveName}のトレード交渉は決裂した`);
    this.tradeOffer=null;
    return {response:'broken',takeId,chance,rounds:neg.rounds};
   }
   this.pushNews(`${o.giveName}のトレード交渉: ${take.name}では合意できず、相手は${neg.counterTakeName||o.takeName}を要求`);
   return {response:'counter',takeId,chance,rounds:neg.rounds,counterTakeId:neg.counterTakeId,counterTakeName:neg.counterTakeName};
  }
  cpuTrade(){
   const randomEvent=random(hash(this.id+'/cpuTrade/'+this.season+'/'+this.round));
   if(randomEvent()>=.15)return;
   const cs=this.clubs.filter(c=>c.id!==this.clubId);if(cs.length<2)return;
   const a=cs[Math.floor(randomEvent()*cs.length)],b=cs[Math.floor(randomEvent()*cs.length)];if(!a||!b||a.id===b.id)return;
   const ra=this.clubRoster(a.id),rb=this.clubRoster(b.id);
   const pa=ra.batters[8+Math.floor(randomEvent()*5)],pb=rb.batters[8+Math.floor(randomEvent()*5)];if(!pa||!pb)return;
   if(this.tradeOffer&&[pa.id,pb.id].includes(this.tradeOffer.giveId)||!this.exchange(a.id,pa.id,b.id,pb.id))return;
   this.pushNews(`${a.short}と${b.short}の間でトレード成立（${pa.name} ⇄ ${pb.name}）`);
  }
  makeRookie(season,idx){
   const rand=random(hash(this.id+'/rookie/'+season+'/'+idx));
   const sur=['佐藤','鈴木','高橋','田中','渡辺','伊藤','山本','中村','小林','加藤','吉田','山田','佐々木','山口','松本','井上','木村','林','斎藤','清水','陳','王','張','李','劉','黄','呉','蔡','楊','徐'];
   const giv=['翔太','蓮','陽翔','悠真','健太','大輝','拓海','颯太','悠斗','陸','冠宇','子豪','柏融','坤宇','浩宇','承翰','宇翔','家輝','俊逸','哲源'];
   const name=sur[Math.floor(rand()*sur.length)]+giv[Math.floor(rand()*giv.length)],tier=rand();
   const base=tier<.12?74:tier<.45?64:55,v=()=>Math.round(base+(rand()*16-6)),id='draft-'+season+'-'+idx;
   if(idx%3===2){const vel=138+Math.round(rand()*14);return {id,name,no:90+idx,pos:'P',hand:rand()<.25?'L':'R',velocity:vel,control:v(),stamina:v(),movement:v(),pitches:['fast','slider','change'],pitchDetails:{fast:{speed:vel}},stats:{games:0,pa:0}};}
   const poss=['C','1B','2B','3B','SS','LF','CF','RF'];
   return {id,name,no:90+idx,pos:poss[Math.floor(rand()*poss.length)],hand:rand()<.3?'L':'R',contact:v(),power:v(),run:v(),field:v(),arm:v(),trait:'新人',stats:{games:0,pa:0,ab:0,h:0,hr:0,rbi:0,avg:0,slg:0}};
  }
  ageOf(id){return this.ages?.[id]??(21+hash(this.id+'/'+id)%13);}
  retirementList(){
   if(this.offseason?.retiring)return this.offseason.retiring.slice();
   const entries=[];
   for(const c of this.clubs){
    const roster=this.clubRoster(c.id),players=memberList(roster);
    for(const q of players){
     const age=this.ageOf(q.id);
     if(age<36||this.office?.contracts?.[q.id]?.until>this.season)continue;
     if(age<43&&random(hash(this.id+'/retire/'+this.season+'/'+q.id))()>=.35)continue;
     entries.push({id:q.id,name:q.name,clubId:c.id,pos:q.pos||'P'});
    }
   }
   return entries;
  }
  beginOffseason(){
   if(!this.completed||this.offseason||this.currentGame||this.postseason&&!this.postseasonCompleted)return false;
   const order=this.standings().slice().reverse().map(r=>r.id);
   this.offseason={order,retiring:this.retirementList(),pool:Array.from({length:order.length*2+4},(_,i)=>this.makeRookie(this.season||1,i)),picks:[],pickIndex:0,rounds:2};
   return true;
  }
  applyDraftPick(clubId,p){
   const d=this.offseason;d.picks.push({clubId,playerId:p.id,name:p.name,pos:p.pos});
   this.customPlayers=this.customPlayers||{};this.customPlayers[p.id]={...p,clubId};
   if(this.ages)this.ages[p.id]=18+hash(this.id+'/draftage/'+p.id)%4;
   d.pickIndex++;
   window.NightPennantOffice?.onDraft?.(this,clubId,p);
  }
  draftCpuPick(){
   const d=this.offseason;if(!d||this.draftDone)return false;
   const clubId=d.order[d.pickIndex%d.order.length];if(clubId===this.clubId)return false;
   const taken=new Set(d.picks.map(k=>k.playerId)),pool=d.pool.filter(p=>!taken.has(p.id));
   if(!pool.length)return false;
   this.applyDraftPick(clubId,pool.sort((a,b)=>this.playerValue(b)-this.playerValue(a))[0]);return true;
  }
  runCpuPicks(){let n=0;while(this.draftCpuPick())n++;return n;}
  draftUserPick(playerId){
   const d=this.offseason;if(!d||this.draftDone)return false;
   if(d.order[d.pickIndex%d.order.length]!==this.clubId)return false;
   const p=d.pool.find(x=>x.id===playerId&&!d.picks.some(k=>k.playerId===playerId));if(!p)return false;
   this.applyDraftPick(this.clubId,p);return true;
  }
  get draftDone(){const d=this.offseason;return !!d&&d.pickIndex>=d.order.length*d.rounds;}
  applyDevelopment(){
   this.ratingMods=this.ratingMods||{};this.departed=this.departed||[];this.ages=this.ages||{};this.customPlayers=this.customPlayers||{};
   const rand=random(hash(this.id+'/dev/'+(this.season||1)));
   for(const club of this.clubs){
    const roster=this.clubRoster(club.id);
    for(const p of [...roster.batters,...roster.pitchers]){
     if(this.ages[p.id]==null)this.ages[p.id]=this.ageOf(p.id);
     const age=++this.ages[p.id],m={...(this.ratingMods[p.id]||{})};
     const swing=()=>Math.round((rand()*2-1)*1.5)+(age<=24?1:age>=30?-1:0);
     if(p.pos==='P'||p.velocity){m.velocity=(m.velocity||0)+swing();m.control=(m.control||0)+swing();m.stamina=(m.stamina||0)+(age>=33?-2:swing());}
     else{m.contact=(m.contact||0)+swing();m.power=(m.power||0)+swing();m.run=(m.run||0)+(age>=31?-2:swing());m.field=(m.field||0)+swing();}
     this.ratingMods[p.id]=m;

    }
   }
   const retired=this.offseason?.retiring||this.retirementList();
   for(const {id} of retired){
    if(!this.departed.includes(id))this.departed.push(id);
    for(const key of ['farmMoves','farmProgress','mastery','learnedPitches','pitchLearning','ratingMods','rosterMoves','customPlayers'])delete this[key][id];
   }
   // Use numeric prospect indices so replacement pitchers receive a real
   // pitch repertoire. Each club/year has a disjoint range from the draft.
   for(const [index,club] of this.clubs.entries()){
    const roster=this.clubRoster(club.id);
    const base=3000+index*300;
    let catchers=roster.batters.filter(isCatcher).length;
    const nSp=roster.pitchers.filter(q=>q.role==='SP').length;
    for(const [count,target,position] of [[roster.batters.length,Math.max(15,roster.batters.length+2-catchers),0],
     [roster.pitchers.length,Math.max(10,roster.pitchers.length+4-nSp),2]]){
     for(let n=count;n<target;n++){
      const player=this.makeRookie((this.season||1)+1,base+n*3+position);
      if(position===0&&catchers<2){player.pos='C';catchers++;}
      if(position===2)player.role=n-count+nSp<4?'SP':'RP';
      this.customPlayers[player.id]={...player,no:60+n,clubId:club.id};this.ages[player.id]=20;
     }
    }
    const candidates=memberList(this.clubRoster(club.id));
    for(const q of candidates.filter(q=>this.farmMoves[q.id]).sort((a,b)=>Number(isCatcher(b))-Number(isCatcher(a)))){
     if(this.rosterSafe(club.id,candidates))break;
     delete this.farmMoves[q.id];
    }
   }
  }
  startNextSeason(){
   if(!this.offseason||!this.draftDone)return false;
   if(!this.faDone){this.ensureFaMarket();this.runFaCpu();this.faDone=true;}
   const champion=this.postseason?.champion||this.playoffSeeds()[0]?.clubId||null;
   const {mvp,bestPitcher,rookie,bestNine}=this.seasonAwards();
   const retired=this.offseason.retiring??=this.retirementList();
   this.seasonHistory.push({season:this.season,format:this.scheduleType,innings:this.innings,games:this.totalGamesAll,
    champion,regularChampion:this.playoffSeeds()[0]?.clubId||null,table:this.standings(),awards:{mvp,bestPitcher,rookie,bestNine},
    picks:this.offseason.picks.slice(),retired});
   this.titles.push({season:this.season,champion});
   const line={season:this.season,stats:{}};
   for(const [key,r] of Object.entries(this.playerStats)){
    // Preserve all columns for the stat API; retain the totals separately
    // before trimming the rolling window, including traded-player splits.
    const row=line.stats[key]={name:r.name,clubId:r.clubId,pos:r.pos};
    for(const k of scoreFields)row[k]=r[k]||0;
   }
   this.seasonArchive.push(line);this.accumulateArchive([line],this.careerStats);
   if(this.seasonArchive.length>10)this.seasonArchive.splice(0,this.seasonArchive.length-10);
   window.NightPennantOffice?.onSeasonEnd?.(this);
   this.applyDevelopment();
   this.season++;
   this.results={};this.round=0;this.playerStats={};this.history=[];this.injuries={};this.rotation={};this.postseason=null;
   this.currentGame=null;this.settledRound=-1;this.tradeOffer=null;this.offseason=null;this.news=[];this.allstarPlayed=false;
   this.celebrated=false;this.faDone=false;this.farmGameRound=-1;this.interleague=null;this.latestHeadline=null;
   for(const x of Object.values(this.pitchLearning))x.round=-1;
   this.installFixtures();this.pitcher=this.starterIndexFor(this.clubId);
   window.NightPennantOffice?.onSeasonStart?.(this);
   return true;
  }
  // Pre-game scouting data for one club: the rotation starter, the last
  // five results (chronological), this season's category leaders from
  // playerStats, and the current standing line.
  // Fold a finished game's pitch usage into the persistent mastery map.
  addMasteryFromGame(game){
   if(!game||!game.pitchUsage)return 0;
   this.mastery=this.mastery||{};
   return NightGame.applyMastery(this.mastery,game.pitchUsage);
  }
  // ---- New-pitch learning (v164, checker item "new-pitch-learning"):
  // unlike mastery (v121, existing pitches get better), this ADDS a pitch
  // the pitcher does not throw yet. User-club pitchers only. Any of the
  // game's pitch types may be targeted (no aptitude gating), but a
  // pitcher holds at most LEARN_MAX_PITCHES pitches in total, may train
  // only once per round, and each attempt succeeds probabilistically:
  // chance scales with movement (and farm assignment helps, tying the
  // system into the v124 farm layer); the 4th attempt on the same target
  // always succeeds, so progress is never a dead end. The default roll is
  // seeded from the league id + player + pitch + attempt count, so a
  // save's outcomes are reproducible; tests may inject a roll instead.
  // Learned pitches persist in learnedPitches ({playerId: [pitchId]})
  // and clubRoster folds them into the pitcher's repertoire, so they
  // appear in the in-game pitch deck and can actually be thrown.
  static LEARN_MAX_PITCHES=5;
  static LEARN_PITY_ATTEMPTS=3;
  learnablePitches(playerId){
   const roster=this.clubRoster(this.clubId);if(!roster)return [];
   const p=roster.pitchers.find(x=>x.id===playerId);if(!p)return [];
   const owned=p.pitches||[];
   if(owned.length>=NightPennant.LEARN_MAX_PITCHES)return [];
   return NightGame.TYPES.filter(t=>!owned.includes(t.id)).map(t=>t.id);
  }
  learnChance(playerId){
   const roster=this.clubRoster(this.clubId);if(!roster)return 0;
   const p=roster.pitchers.find(x=>x.id===playerId);if(!p)return 0;
   const farm=(this.farmMoves||{})[playerId]===this.clubId?.1:0;
   return Math.max(.2,Math.min(.6,.3+(p.movement-55)*.004+farm));
  }
  trainNewPitch(playerId,pitchId,roll){
   this.learnedPitches=this.learnedPitches||{};this.pitchLearning=this.pitchLearning||{};
   if(!NightGame.TYPES.some(t=>t.id===pitchId))return false;
   if(!this.learnablePitches(playerId).includes(pitchId))return false;
   const state=this.pitchLearning[playerId];
   if(state&&state.round===this.round)return false;
   const attempts=state&&state.pitch===pitchId?state.attempts||0:0;
   const chance=attempts>=NightPennant.LEARN_PITY_ATTEMPTS?1:this.learnChance(playerId);
   const r=roll===undefined?random(hash(this.id+'/learn/'+playerId+'/'+pitchId+'/'+attempts))():roll;
   if(!(r>=0&&r<1))return false;
   const roster=this.clubRoster(this.clubId),p=roster.pitchers.find(x=>x.id===playerId);
   if(r<chance){
    (this.learnedPitches[playerId]??=[]).push(pitchId);
    this.pitchLearning[playerId]={pitch:pitchId,attempts:0,round:this.round,learned:true};
    this.pushNews(`${p.name}が新球種「${NightGame.TYPES.find(t=>t.id===pitchId).name}」を習得した`);
    return {learned:true,pitch:pitchId,chance,attempts:attempts+1};
   }
   this.pitchLearning[playerId]={pitch:pitchId,attempts:attempts+1,round:this.round};
   return {learned:false,pitch:pitchId,chance,attempts:attempts+1};
  }
  scoutingReport(clubId){
   const known=[...NightTeams.all,...(NightTeams.npb||[]),...(NightTeams.kbo||[])].some(c=>c.id===clubId);
   if(!known)return null;
   const club=this.clubRoster(clubId);if(!club)return null;
   const starter=club.pitchers[this.starterIndexFor(clubId)]||club.pitchers[0]||null;
   const form=[];
   const recent=this.calendar(true).filter(f=>f.result&&participant(f,clubId)).slice(-5).map(f=>f.result);
   for(const r of recent){
    const home=r.home===clubId,forRuns=home?r.homeScore:r.awayScore,against=home?r.awayScore:r.homeScore;
    form.push({opponent:home?r.away:r.home,win:forRuns>against,...(forRuns===against?{draw:true}:{}),for:forRuns,against});
   }
   const rows=Object.values(this.playerStats||{}).filter(r=>r.clubId===clubId);
   const top=(list,fn)=>list.length?list.reduce((a,b)=>fn(b)>fn(a)?b:a):null;
   const leaders={
    hr:top(rows.filter(r=>(r.hr||0)>0),r=>r.hr),
    avg:top(rows.filter(r=>(r.ab||0)>=3),r=>r.h/Math.max(1,r.ab)),
    era:top(rows.filter(r=>(r.outs||0)>=9),r=>-(r.runs*27/Math.max(1,r.outs))),
   };
   const standing=this.standings().find(r=>r.id===clubId)||null;
   return {clubId,starter,form,leaders,standing};
  }
  // Per-season lines for one player: archived finished seasons (oldest
  // first) plus the current season's live playerStats, flagged current.
  playerSeasonHistory(playerId){
   const find=stats=>this.aggregateRows(stats)[playerId];
   const out=[];
   for(const a of this.seasonArchive||[]){const r=find(a.stats);if(r)out.push({season:a.season,current:false,...r});}
   const cur=find(this.playerStats);
   if(cur)out.push({season:this.season||1,current:true,...cur});
   return out;
  }
  // ---- Farm (二軍): assignment layer over clubRoster. Farm players sit out
  // first-team games and sims, gain small periodic rating growth, and injured
  // players on rehab assignment come back sooner.
  farmIds(clubId){return Object.entries(this.farmMoves||{}).filter(([,c])=>c===clubId).map(([id])=>id);}
  farmRoster(clubId){const ids=new Set(this.farmIds(clubId));const roster=this.clubRoster(clubId);return [...roster.batters,...roster.pitchers].filter(p=>ids.has(p.id));}
  setFarm(playerId,on){
   const roster=this.clubRoster(this.clubId);
   if(![...roster.batters,...roster.pitchers].some(p=>p.id===playerId))return false;
   this.farmMoves=this.farmMoves||{};
   if(on&&!this.rosterSafe(this.clubId,memberList(roster),new Set([playerId])))return false;
   if(on)this.farmMoves[playerId]=this.clubId;else delete this.farmMoves[playerId];
   return true;
  }
  farmDevelop(){
   this.farmMoves=this.farmMoves||{};this.farmProgress=this.farmProgress||{};this.ratingMods=this.ratingMods||{};
   for(const club of this.clubs){
    if(club.id===this.clubId)continue;
    const roster=this.clubRoster(club.id),age=p=>this.ages[p.id]??25,farm=this.farmRoster(club.id);
    const fb=farm.filter(p=>p.pos!=='P'&&!p.velocity).length,fp=farm.length-fb;
    const fill=(list,have,want)=>{if(have>=want)return;[...list].filter(p=>!this.farmMoves[p.id]).sort((a,b)=>age(a)-age(b)).slice(0,want-have).forEach(p=>{if(this.rosterSafe(club.id,memberList(roster),new Set([p.id])))this.farmMoves[p.id]=club.id;});};
    fill(roster.batters.slice(9),fb,3);fill(roster.pitchers.slice(4),fp,2);
   }
   for(const [id,clubId] of Object.entries(this.farmMoves)){
    const inj=this.injuries?.[id];
    if(inj&&inj.returnRound>this.round+1)inj.returnRound--;
    const prog=this.farmProgress[id]||(this.farmProgress[id]={rounds:0,bonus:0});
    prog.rounds++;
    if(prog.rounds%4===0&&prog.bonus<6)this._farmBonus(id,prog,clubId);
   }
  }
  _farmBonus(id,prog,clubId){
   const roster=this.clubRoster(clubId);if(!roster)return;
   const p=[...roster.batters,...roster.pitchers].find(x=>x.id===id);if(!p)return;
   const m={...(this.ratingMods[id]||{})};
   if(p.pos==='P'||p.velocity){const k=prog.bonus%2?'velocity':'control';m[k]=(m[k]||0)+1;}
   else{const k=prog.bonus%2?'power':'contact';m[k]=(m[k]||0)+1;}
   this.ratingMods[id]=m;prog.bonus++;
  }
  // ---- Playable farm games: one per round, against the farm side of the
  // club the first team faces that round (or the first other club on a
  // bye). Lineups lead with the assigned farm players and fill out with
  // the youngest bench players so a side always fields nine.
  farmGameOpponent(){
   const f=this.activeFixture;
   if(f&&(f.home===this.clubId||f.away===this.clubId))return f.home===this.clubId?f.away:f.home;
   return (this.clubs.find(c=>c.id!==this.clubId)||{}).id||null;
  }
  canPlayFarmGame(){return !this.completed&&!this.currentGame&&this.farmGameRound!==this.round&&!!this.farmGameOpponent();}
  farmClub(clubId){
   const base=this.clubRoster(clubId);if(!base)return null;
   const farm=new Set(this.farmIds(clubId)),young=(a,b)=>(this.ages[a.id]??25)-(this.ages[b.id]??25);
   const batters=[...base.batters.filter(p=>farm.has(p.id)),...base.batters.filter(p=>!farm.has(p.id)).sort(young)].slice(0,10);
   const pitchers=[...base.pitchers.filter(p=>farm.has(p.id)),...base.pitchers.filter(p=>!farm.has(p.id)).sort(young)].slice(0,5);
   return {...base,name:base.name+' 二軍',batters,pitchers,startingOrder:batters.slice(0,9).map(p=>p.id),startingFielding:{}};
  }
  // A played farm game credits each appearing farm player with two rounds
  // of development (stepped one round at a time so the every-4-rounds
  // bonus cadence matches farmDevelop exactly). One credit per round.
  farmGameCredit(game){
   if(!game||this.farmGameRound===this.round)return [];
   this.farmGameRound=this.round;
   const mine=new Set(this.farmIds(this.clubId));
   const appeared=new Set([...Object.keys(game.box||{}),...Object.keys(game.pitchingStats||{})]);
   const credited=[];
   this.farmProgress=this.farmProgress||{};this.ratingMods=this.ratingMods||{};
   for(const id of mine){
    if(!appeared.has(id))continue;
    const prog=this.farmProgress[id]||(this.farmProgress[id]={rounds:0,bonus:0});
    for(let s=0;s<2;s++){prog.rounds++;if(prog.rounds%4===0&&prog.bonus<6)this._farmBonus(id,prog,this.clubId);}
    credited.push(id);
   }
   return credited;
  }
  // ---- Free-agent market: runs after the draft in the offseason. Signing
  // uses points (100 per club per offseason), not money; cost scales with
  // playerValue. Released CPU bench players join generated veterans in the
  // pool, and CPU clubs sign from the same pool.
  makeVeteran(season,idx){
   const rand=random(hash(this.id+'/fa/'+season+'/'+idx));
   const sur=['佐藤','鈴木','高橋','田中','渡辺','伊藤','山本','中村','小林','加藤','吉田','山田','佐々木','山口','松本','井上','木村','林','斎藤','清水','陳','王','張','李','劉','黄','呉','蔡','楊','徐'];
   const giv=['翔太','蓮','陽翔','悠真','健太','大輝','拓海','颯太','悠斗','陸','冠宇','子豪','柏融','坤宇','浩宇','承翰','宇翔','家輝','俊逸','哲源'];
   const name=sur[Math.floor(rand()*sur.length)]+giv[Math.floor(rand()*giv.length)],tier=rand();
   const base=tier<.15?76:tier<.5?69:62,v=()=>Math.round(base+(rand()*14-5)),id='fa-'+season+'-'+idx;
   if(idx%3===2){const vel=140+Math.round(rand()*13);return {id,name,no:70+idx,pos:'P',hand:rand()<.25?'L':'R',velocity:vel,control:v(),stamina:v(),movement:v(),pitches:['fast','slider','change'],pitchDetails:{fast:{speed:vel}},stats:{games:0,pa:0}};}
   const poss=['C','1B','2B','3B','SS','LF','CF','RF'];
   return {id,name,no:70+idx,pos:poss[idx%8],hand:rand()<.3?'L':'R',contact:v(),power:v(),run:v(),field:v(),arm:v(),trait:'FA',stats:{games:0,pa:0,ab:0,h:0,hr:0,rbi:0,avg:0,slg:0}};
  }
  faCost(p){return Math.max(12,Math.min(60,Math.round(this.playerValue(p)/6)));}
  ensureFaMarket(){
   const d=this.offseason;if(!d||!this.draftDone||this.faDone)return false;
   if(d.fa)return true;
   const pool=[],points={},season=this.season||1;
   for(const c of this.clubs)points[c.id]=100;
   for(let i=0;i<this.clubs.length+3;i++){const p=this.makeVeteran(season,i);pool.push(p);this.ages[p.id]=26+Math.floor(random(hash(this.id+'/faage/'+season+'/'+i))()*9);}
   for(const c of this.clubs){
    if(c.id===this.clubId)continue;
    const roster=this.clubRoster(c.id),bench=[...roster.batters.slice(10),...roster.pitchers.slice(5)];
    const rand=random(hash(this.id+'/farel/'+season+'/'+c.id)),n=bench.length?(rand()<.7?1:2):0;
    for(let k=0;k<n&&bench.length;k++){
     const p=bench.splice(Math.floor(rand()*bench.length),1)[0];
     if(!p||(this.departed||[]).includes(p.id)||pool.some(x=>x.id===p.id))continue;
     if(this.office?.contracts?.[p.id]?.until>season||d.retiring?.some(x=>x.id===p.id)||
      window.NightPennantOffice?.protected?.(this,p.id)||!this.rosterSafe(c.id,memberList(this.clubRoster(c.id)),new Set([p.id])))continue;
     if(this.customPlayers?.[p.id])this.customPlayers[p.id]={...this.customPlayers[p.id],clubId:'fa'};
     else{this.rosterMoves=this.rosterMoves||{};this.rosterMoves[p.id]='fa';}
     delete this.farmMoves[p.id];
     if(this.injuries[p.id])this.injuries[p.id].clubId='fa';
     pool.push({...p,previousClub:c.id});
    }
   }
   d.fa={pool,points,signed:[]};
   return true;
  }
  get faActive(){const d=this.offseason;return !!d&&this.draftDone&&!this.faDone&&!!d.fa;}
  faSign(playerId,clubId=this.clubId){
   if(!this.faActive)return false;
   const fa=this.offseason.fa,i=fa.pool.findIndex(p=>p.id===playerId);if(i<0)return false;
   return this._faSignAt(playerId,clubId,this.faCost(fa.pool[i]));
  }
  _faSignAt(playerId,clubId,cost){
   if(!this.faActive)return false;
   const fa=this.offseason.fa,i=fa.pool.findIndex(p=>p.id===playerId);if(i<0)return false;
   const p=fa.pool[i];
   if(!Number.isInteger(cost)||cost<1||!this.clubs.some(c=>c.id===clubId)||(fa.points[clubId]??0)<cost||
      window.NightPennantOffice?.canMove?.(this,p.id,clubId)===false)return false;
   const before={office:this.office?JSON.parse(JSON.stringify(this.office)):this.office,
    rosterMoves:this.rosterMoves,customPlayers:this.customPlayers,injuries:this.injuries,order:this.order,fielding:this.fielding};
   try{
    if(p.id.startsWith('fa-')&&!this.customPlayers?.[p.id])this.customPlayers={...this.customPlayers,[p.id]:{...p,clubId}};
    else if(this.customPlayers?.[p.id])this.customPlayers={...this.customPlayers,[p.id]:{...this.customPlayers[p.id],clubId}};
    else this.rosterMoves={...this.rosterMoves,[p.id]:clubId};
    if(this.injuries[p.id])this.injuries={...this.injuries,[p.id]:{...this.injuries[p.id],clubId}};
    window.NightPennantOffice?.onMove?.(this,p.id,p.previousClub||'fa',clubId);
   }catch{Object.assign(this,before);return false;}
   // Settle points, pool membership and signing only once all roster and
   // contract hooks are successful. Keep the negotiated session object.
   fa.points[clubId]-=cost;fa.pool.splice(i,1);fa.signed.push({clubId,playerId:p.id,name:p.name,pos:p.pos,cost});
   if(clubId===this.clubId)this.pushNews(`FAで${p.name}を獲得（${cost}pt）`);
   return true;
  }
  // ---- FA negotiation (v165, checker item "negotiation-dialogue"):
  // faSign stays the instant route at the asking price (faCost, the
  // existing evaluation). faNegotiate layers a dialogue on top of it:
  // offer fewer points and the player answers accept / reject with a
  // concrete counter demand (counter points, which drop slightly each
  // round as a concession). A rejected offer is recorded in the session
  // history and in negotiationLog; the same or a lower offer can never
  // be re-presented to that player — the next offer must improve on it.
  // Offering at or above the current demand (ask, or the counter after
  // a rejection) always signs, executed through _faSignAt so the
  // roster/points bookkeeping is exactly faSign's. At most FA_NEG_MAX
  // rejected rounds per player per offseason (faActive already confines
  // talks to the offseason FA window); after that the player refuses
  // further talks, though the instant full-price faSign remains.
  static FA_NEG_MAX=3;
  faNegotiation(playerId){
   if(!this.faActive)return null;
   const fa=this.offseason.fa;
   fa.negotiations=fa.negotiations&&typeof fa.negotiations==='object'?fa.negotiations:{};
   return fa.negotiations[playerId]||null;
  }
  faNegChance(offer,ask){
   const r=ask>0?offer/ask:0;
   return r>=1?1:r>=.95?.75:r>=.85?.5:r>=.7?.25:.08;
  }
  faNegotiate(playerId,offer,roll){
   if(!this.faActive)return false;
   const fa=this.offseason.fa,p=fa.pool.find(x=>x.id===playerId);if(!p)return false;
   if(!Number.isInteger(offer)||offer<1||offer>(fa.points[this.clubId]??0))return false;
   const ask=this.faCost(p);
   let ses=this.faNegotiation(playerId);
   if(ses&&ses.status==='closed')return {response:'closed',rounds:ses.rounds};
   if(!ses)ses=fa.negotiations[playerId]={playerId,rounds:0,status:'open',ask,counter:null,history:[]};
   const last=ses.history[ses.history.length-1];
   if(last&&last.response!=='accepted'&&offer<=last.offer)return {response:'blocked',reason:'same-or-lower',rounds:ses.rounds};
   const demand=ses.counter??ask;
   const chance=offer>=demand?1:this.faNegChance(offer,ask);
   const r=roll===undefined?random(hash(this.id+'/fa-neg/'+(this.season||1)+'/'+playerId+'/'+ses.rounds))():roll;
   if(!(r>=0&&r<1))return false;
   if(r<chance){
    if(!this._faSignAt(playerId,this.clubId,offer))return false;
    ses.history.push({offer,response:'accepted',round:this.round});
    ses.status='signed';
    this._negLog({kind:'fa',targetId:p.id,targetName:p.name,clubId:this.clubId,offer,response:'accepted'});
    return {response:'accepted',cost:offer,ask,chance,rounds:ses.rounds};
   }
   ses.rounds++;
   const counter=ses.rounds>=NightPennant.FA_NEG_MAX?null:Math.max(offer+1,Math.min(ask,Math.ceil(ask*(1-.03*ses.rounds))));
   ses.counter=counter;
   ses.history.push({offer,response:'rejected',counter,round:this.round});
   this._negLog({kind:'fa',targetId:p.id,targetName:p.name,clubId:this.clubId,offer,response:'rejected',counter});
   if(ses.rounds>=NightPennant.FA_NEG_MAX){
    ses.status='closed';
    this.pushNews(`${p.name}とのFA交渉は決裂した`);
    return {response:'broken',ask,chance,rounds:ses.rounds};
   }
   return {response:'counter',ask,chance,rounds:ses.rounds,counter};
  }
  faCpuSign(){
   const randomEvent=random(hash(this.id+'/faCpuSign/'+this.season+'/'+this.round+'/'+(this.offseason?.fa?.signed?.length||0)));
   if(!this.faActive)return false;
   const fa=this.offseason.fa;if(!fa.pool.length)return false;
   const buyers=this.clubs.filter(c=>c.id!==this.clubId&&(fa.points[c.id]??0)>=12);
   if(!buyers.length)return false;
   const club=buyers[Math.floor(randomEvent()*buyers.length)];
   const p=[...fa.pool].sort((a,b)=>this.playerValue(b)-this.playerValue(a)).find(x=>this.faCost(x)<=(fa.points[club.id]??0));
   if(!p)return false;
   return this.faSign(p.id,club.id);
  }
  runFaCpu(){let n=0;while(this.faCpuSign())n++;return n;}
  faFinish(){if(!this.faActive)return false;this.runFaCpu();this.faDone=true;return true;}
  // ---- All-Star exhibition at the schedule midpoint.
  get allstarDue(){return !this.allstarPlayed&&!this.postseason&&(this.scheduleType==='npb143'?this.interleague?.done:this.round>=Math.floor(this.schedule.length/2));}
  allstarClubs(){
   const awards=this.seasonAwards();
   const statsOf=(clubId,pid)=>this.playerStats?.[clubId+'/'+pid];
   const batters=[],pitchers=[];
   for(const club of this.clubs){
    const roster=this.clubRoster(club.id);
    for(const p of roster.batters){const s=statsOf(club.id,p.id);batters.push({p,score:Math.max(s?awards.batScore(s):0,this.playerValue(p)*.4)});}
    for(const p of roster.pitchers){const s=statsOf(club.id,p.id);pitchers.push({p,score:Math.max(s?awards.pitScore(s):0,this.playerValue(p)*.4)});}
   }
   const A={batters:[],pitchers:[]},B={batters:[],pitchers:[]};
   let flip=false;
   for(const pos of ['C','1B','2B','3B','SS','LF','CF','RF','DH']){
    batters.filter(x=>x.p.pos===pos).sort((a,b)=>b.score-a.score).slice(0,2)
     .forEach((x,i)=>{(i===0?(flip?A:B):(flip?B:A)).batters.push(x.p);});
    flip=!flip;
   }
   const used=new Set([...A.batters,...B.batters].map(p=>p.id));
   for(const x of [...batters].sort((a,b)=>b.score-a.score)){
    if(A.batters.length>=13&&B.batters.length>=13)break;
    if(used.has(x.p.id))continue;
    (A.batters.length<=B.batters.length?A:B).batters.push(x.p);used.add(x.p.id);
   }
   [...pitchers].sort((a,b)=>b.score-a.score).slice(0,12).forEach((x,i)=>(i%2?A:B).pitchers.push(x.p));
   const mk=(side,s)=>{
    const club={id:'allstar-'+side,name:side==='a'?'オールスター A':'オールスター B',short:'AS-'+side.toUpperCase(),mark:'★',color:side==='a'?'#c40020':'#004b8d',accent:'#ffffff',logo:'',park:this.club.park,batters:s.batters,pitchers:s.pitchers};
    club.startingOrder=s.batters.slice(0,9).map(p=>p.id);
    club.startingFielding=Object.fromEntries(s.batters.slice(0,9).map(p=>[p.pos,p.id]));
    return club;
   };
   return {away:mk('a',A),home:mk('b',B)};
  }
  simAllstar(){
   const {home,away}=this.allstarClubs();
   const strength=c=>c.batters.slice(0,9).reduce((s,p)=>s+this.playerValue(p),0)+c.pitchers.slice(0,3).reduce((s,p)=>s+this.playerValue(p),0);
   const rand=random(hash(this.id+'/allstar/'+(this.season||1)));
   let hs=Math.max(0,Math.round(strength(home)/Math.max(1,strength(away))*4+rand()*5-1)),as=Math.max(0,Math.round(4+rand()*5-1));
   if(hs===as)hs++;
   return {homeScore:hs,awayScore:as};
  }
  completeAllstar(){if(this.allstarPlayed)return false;this.allstarPlayed=true;this.pushNews('オールスターゲームが開催された');return true;}
  injuredIds(clubId){
   if(!this.injuries)return [];
   return Object.entries(this.injuries).filter(([,i])=>i.clubId===clubId&&i.returnRound>this.round&&this.round>i.fromRound).map(([id])=>id);
  }
  foldSimStats(stats){
   if(!stats)return;
   const mine=this.playerStats||(this.playerStats={});
   for(const [key,s] of Object.entries(stats)){
    const r=mine[key]||(mine[key]={name:s.name,clubId:s.clubId,pos:s.pos||'DH',pa:0,ab:0,h:0,hr:0,rbi:0,outs:0,k:0,runs:0,pitches:0,bb:0,doubles:0,triples:0});
    if(s.pos&&!r.pos)r.pos=s.pos;
    for(const f of ['pa','ab','h','hr','rbi','bb','doubles','triples','outs','k','runs','pitches'])r[f]=(r[f]||0)+(s[f]||0);
   }
  }
  settleRound(){
   if(!this.managed||this.settledRound===this.round)return;
   this.settledRound=this.round;
   const entry={round:this.round,ranks:{},user:{avg:null,era:null}};
   for(const r of this.standings())entry.ranks[r.id]=r.rank;
   const mine=Object.values(this.playerStats||{}).filter(r=>r.clubId===this.clubId);
   const ab=mine.reduce((s,r)=>s+(r.ab||0),0),h=mine.reduce((s,r)=>s+(r.h||0),0),outs=mine.reduce((s,r)=>s+(r.outs||0),0),runs=mine.reduce((s,r)=>s+(r.runs||0),0);
   entry.user={avg:ab?h/ab:null,era:outs?runs*27/outs:null};
   (this.history||(this.history=[])).push(entry);
   this.rollInjuries();this.farmDevelop();
   if(this.tradeOffer&&this.round>this.tradeOffer.expiresRound){this.pushNews('トレード提案は期限切れになった');this.tradeOffer=null;}
   this.maybeTradeOffer();this.cpuTrade();
  }
  rollInjuries(){
   const randomEvent=random(hash(this.id+'/rollInjuries/'+this.season+'/'+this.round));
   const rate=NightPennant.injuryRate||'normal';if(rate==='off')return;
   this.injuries=this.injuries||{};
   for(const [id,inj] of Object.entries(this.injuries))if(inj.returnRound<=this.round)delete this.injuries[id];
   const chance=(rate==='low'?.012:.025)*Math.max(.25,Math.min(1.5,40/this.totalGamesAll));
   for(const club of this.clubs){
    const out=Object.values(this.injuries).filter(i=>i.clubId===club.id).length;
    if(out>=2||randomEvent()>=chance)continue;
    const roster=this.clubRoster(club.id),pool=[...roster.batters.slice(0,12),...roster.pitchers.slice(0,6)].filter(p=>!this.injuries[p.id]&&!this.farmMoves?.[p.id]);
    if(!pool.length)continue;
    const p=pool[Math.floor(randomEvent()*pool.length)],span=2+Math.floor(randomEvent()*4);
    if(!this.rosterSafe(club.id,memberList(roster),new Set([p.id])))continue;
    this.injuries[p.id]={clubId:club.id,name:p.name,fromRound:this.round,returnRound:this.round+span};
   }
  }
  seasonAwards(){
   const rows=Object.values(this.aggregateRows(this.playerStats,new Set(this.memberIds)));
   const findP=r=>{const club=this.clubRoster(r.clubId);return [...(club?.batters||[]),...(club?.pitchers||[])].find(p=>p.id===r.pid);};
   const posOf=r=>r.pos||findP(r)?.pos||'DH';
   const avg=r=>r.ab?r.h/r.ab:0,slg=r=>r.ab?(r.h+(r.doubles||0)+2*(r.triples||0)+3*r.hr)/r.ab:0;
   const batScore=r=>avg(r)*300+slg(r)*200+r.hr*6+r.rbi*1.5+(r.bb||0)*.5;
   const era=r=>r.outs?r.runs*27/r.outs:99,pitScore=r=>(27-era(r))*4+(r.k||0)*1.2+r.outs*.4;
   const q=this.qualification(),bat=rows.filter(r=>r.pa>=q.pa&&r.pos!=='P'),pit=rows.filter(r=>r.outs>=q.outs);
   const mvp=bat.length?[...bat].sort((a,b)=>batScore(b)-batScore(a))[0]:null;
   const bestPitcher=pit.length?[...pit].sort((a,b)=>pitScore(b)-pitScore(a))[0]:null;
   const bestNine=[];
   for(const pos of ['C','1B','2B','3B','SS','LF','CF','RF','DH']){
    const cand=rows.filter(r=>r.pa>=1&&posOf(r)===pos).sort((a,b)=>batScore(b)-batScore(a))[0];
    if(cand)bestNine.push({pos,player:cand});
   }
   if(bestPitcher)bestNine.unshift({pos:'P',player:bestPitcher});
   const eligible=r=>{if(this.careerStats?.[r.pid]?.seasons)return false;const p=findP(r);return (p?.stats?.pa??999)<150||(p?.stats?.games??99)<=25;};
   const rookieBat=bat.filter(eligible).sort((a,b)=>batScore(b)-batScore(a))[0]||null;
   const rookiePit=pit.filter(eligible).sort((a,b)=>pitScore(b)-pitScore(a))[0]||null;
   const rookie=rookieBat&&rookiePit?(batScore(rookieBat)>=pitScore(rookiePit)?rookieBat:rookiePit):rookieBat||rookiePit;
   return {mvp,bestPitcher,bestNine,rookie,batScore,pitScore,avg,slg,era};
  }
  advanceRotation(f){if(!f)return;for(const id of [f.home,f.away])if(id)this.rotation[id]=(this.rotation[id]||0)+1;}
  simulateRound(fixtures,results){
   for(const f of fixtures)if(!results[f.id]){const s=this.simulate(f);this.foldSimStats(s.stats);results[f.id]={...f,homeScore:s.homeScore,awayScore:s.awayScore,innings:s.innings,weather:s.weather,cold:s.cold};this.advanceRotation(f);}
  }
  advanceByes(){
   while(!this.fixture){
    this.simulateRound(this.schedule[this.round],this.results);
    this.simulateRound(this.otherSchedule[this.round],this.otherResults);
    this.settleRound();
    this.round++;
   }
  }
  scoreLine(f,score){
   return {...f,homeScore:score.homeScore,awayScore:score.awayScore,innings:score.inning||score.innings||this.innings,
    ...(score.weather?{weather:score.weather}:{}),...(score.cold?{cold:true}:{})};
  }
  noteGame(f,result,score){
   if(!this.managed)return;
   // The latest game report is kept for the result screen. Older
   // standings retain their scoreline but not a full pitch-by-pitch log.
   if(this.schema===5){
    const reports=[...Object.values(this.results),...Object.values(this.interleague?.results||{})].filter(r=>r.report);
    for(const r of reports.slice(0,Math.max(0,reports.length-2)))delete r.report;
   }
   window.NightPennantOffice?.onGame?.(this,f,result,score);
  }
  completeRound(score){
   const f=this.fixture;if(!f||this.roundDone||this.schema===5&&this.interleagueActive)return false;
   if(score.leagueFixtureId&&score.leagueFixtureId!==f.id)return false;
   if(score.teams&&(score.teams.home.id!==f.home||score.teams.away.id!==f.away))return false;
   if(!this.validScore(score,f))throw Error('Invalid pennant score');
   this.results[f.id]=this.scoreLine(f,score);
   if(score.stats)this.foldSimStats(score.stats);
   this.advanceRotation(f);this.pitcher=this.starterIndexFor(this.clubId);
   this.simulateRound(this.schedule[this.round],this.results);
   if(this.isNPB)this.simulateRound(this.otherSchedule[this.round],this.otherResults);
   this.currentGame=null;this.settleRound();this.noteGame(f,this.results[f.id],score);return true;
  }
  // Regular season records remain separate from postseason games.
  get regularCompleted(){return this.completed;}
  get activeSeries(){
   if(!this.postseason)return null;
   return this.isNPB?NightNPBPostseason.activeSeries(this):this.postseason.stage==='qualifier'?this.postseason.qualifier:this.postseason.final;
  }
  get activeFixture(){
   if(!this.postseason)return this.interleagueActive?this.interleagueFixture:this.fixture;
   const series=this.activeSeries;if(!series)return null;
   if(this.postseason.awaitingNext||series.winner)return series.games.at(-1)||null;
   if(this.isNPB)return NightNPBPostseason.fixture(series);
   const index=series.games.length,upperHome=series.id==='qualifier'?[true,false,true][index]:[true,true,false,false,true,false,true][index];
   return {id:'po-'+series.id+'-'+(index+1),home:upperHome?series.higher:series.lower,away:upperHome?series.lower:series.higher,playoff:true,series:series.id,game:index+1};
  }
  get activeResult(){if(!this.postseason)return this.interleagueActive?(this.interleagueFixture?this.interleague.results[this.interleagueFixture.id]||null:null):this.results[this.fixture.id]||null;return this.activeSeries?.games.find(g=>g.id===this.activeFixture?.id)||null;}
  get activeRoundDone(){return !!this.activeResult;}
  get postseasonCompleted(){return this.postseason?.stage==='complete';}
  get userInActiveFixture(){const f=this.activeFixture;return !!f&&[f.home,f.away].includes(this.clubId);}
  playoffSeeds(leagueId=this.leagueId){
   const rows=this.standings(leagueId);
   const results=leagueId===this.leagueId?this.results:this.otherResults;
   const direct=(a,b)=>Object.values(results).filter(g=>[g.home,g.away].includes(a)&&[g.home,g.away].includes(b)).reduce((sum,g)=>sum+(g.homeScore===g.awayScore?0:(g.homeScore>g.awayScore?g.home:g.away)===a?1:-1),0);
   // Reuse league ranking, resolve a completely tied cutoff by head-to-head, runs scored, then club order.
   const order=this.divisionClubs(leagueId).map(c=>c.id);
   if(!this.isNPB)rows.sort((a,b)=>(this.maxInnings?b.pct-a.pct:0)||b.wins-a.wins||a.losses-b.losses||b.diff-a.diff||-direct(a.id,b.id)||b.for-a.for||order.indexOf(a.id)-order.indexOf(b.id));
   return rows.slice(0,3).map((r,i)=>({clubId:r.id,seed:i+1}));
  }
  startPlayoffs(){
   if(this.playoffs===false)return false;
   if(!this.regularCompleted||this.postseason)return false;
   if(this.preseason)this.preseason.done=true;
   if(this.isNPB)return NightNPBPostseason.start(this);
   const seeds=this.playoffSeeds(),make=(id,higher,lower,target)=>({id,higher,lower,target,wins:{[higher]:0,[lower]:0},games:[],winner:null});
   this.postseason={schema:1,seeds,stage:'qualifier',qualifier:make('qualifier',seeds[1].clubId,seeds[2].clubId,2),final:null,awaitingNext:false,champion:null};this.currentGame=null;return true;
  }
  completeActiveGame(score){return this.postseason?this.completePlayoffGame(score):this.interleagueActive?this.completeInterleagueGame(score):this.completeRound(score);}
  completePlayoffGame(score){
   if(!this.postseason||this.postseasonCompleted||this.postseason.awaitingNext)return false;
   if(this.isNPB){
    const f=this.activeFixture,ok=NightNPBPostseason.complete(this,score);
    if(ok){this.advanceRotation(f);this.pitcher=this.starterIndexFor(this.clubId);}
    return ok;
   }
   const f=this.activeFixture,series=this.activeSeries;
   if(!f||![score.homeScore,score.awayScore].every(n=>Number.isInteger(n)&&n>=0)||score.homeScore===score.awayScore)throw Error('A playoff game needs a winner');
   if(score.leagueFixtureId&&score.leagueFixtureId!==f.id)return false;
   if(score.teams&&(score.teams.home.id!==f.home||score.teams.away.id!==f.away))return false;
   const result={...f,homeScore:score.homeScore,awayScore:score.awayScore,innings:score.inning||score.innings||1},winner=score.homeScore>score.awayScore?f.home:f.away;this.advanceRotation(f);this.pitcher=this.starterIndexFor(this.clubId);
   series.games.push(result);series.wins[winner]++;if(series.wins[winner]>=series.target)series.winner=winner;
   this.postseason.awaitingNext=true;this.currentGame=null;
   if(series.id==='final'&&series.winner){this.postseason.stage='complete';this.postseason.champion=series.winner;}
   return true;
  }
  nextPlayoff(){
   const p=this.postseason;if(!p||!p.awaitingNext||this.postseasonCompleted)return false;
   if(this.isNPB)return NightNPBPostseason.next(this);
   if(p.stage==='qualifier'&&p.qualifier.winner){const higher=p.seeds[0].clubId,lower=p.qualifier.winner;p.final={id:'final',higher,lower,target:4,wins:{[higher]:0,[lower]:0},games:[],winner:null};p.stage='final';}
   p.awaitingNext=false;this.currentGame=null;return true;
  }
  simulatePlayoffGame(){
   if(!this.postseason||this.postseasonCompleted||this.activeRoundDone||this.userInActiveFixture)return false;
   return this.completePlayoffGame(this.simulate(this.activeFixture));
  }
  validPostseason(){
   const p=this.postseason;if(p.schema!==1||!this.regularCompleted||!Array.isArray(p.seeds)||p.seeds.length!==3||new Set(p.seeds.map(s=>s.clubId)).size!==3||p.seeds.some((s,i)=>s.seed!==i+1||!this.clubs.some(c=>c.id===s.clubId))||!['qualifier','final','complete'].includes(p.stage)||typeof p.awaitingNext!=='boolean')return false;
   const valid=(s,id,target,higher,lower)=>{
    if(!s||s.id!==id||s.target!==target||s.higher!==higher||s.lower!==lower||higher===lower||!Array.isArray(s.games)||s.games.length>target*2-1)return false;
    const counts={[higher]:0,[lower]:0};let won=null;
    for(const [i,g]of s.games.entries()){
     const upper=id==='qualifier'?[true,false,true][i]:[true,true,false,false,true,false,true][i],home=upper?higher:lower,away=upper?lower:higher;
     if(won||g.id!=='po-'+id+'-'+(i+1)||g.home!==home||g.away!==away||![g.homeScore,g.awayScore].every(n=>Number.isInteger(n)&&n>=0)||g.homeScore===g.awayScore)return false;
     const winner=g.homeScore>g.awayScore?g.home:g.away;if(++counts[winner]===target)won=winner;
    }
    return s.wins?.[higher]===counts[higher]&&s.wins?.[lower]===counts[lower]&&s.winner===won;
   };
   if(!valid(p.qualifier,'qualifier',2,p.seeds[1].clubId,p.seeds[2].clubId))return false;
   if(p.stage==='qualifier')return !p.final&&!p.champion&&(!p.qualifier.winner||p.awaitingNext);
   if(!p.qualifier.winner||!valid(p.final,'final',4,p.seeds[0].clubId,p.qualifier.winner))return false;
   return p.stage==='complete'?p.champion===p.final.winner&&!!p.champion&&p.awaitingNext:!p.champion&&!p.final.winner;
  }
  forecast(f=this.preseasonActive?this.preseasonFixture:this.activeFixture){
   if(!f)return null;
   const park=NightPlayers.parks?.find(p=>p.id===NightTeams.get(f.home).park);
   const dice=random(hash(this.id+'/weather/'+this.season+'/'+f.id));
   if(window.NightGame?.rollForecast)return NightGame.rollForecast(park,dice,false);
   const inside=park?.theme==='dome'||['tokyo-dome','taipei-dome'].includes(park?.id),r=dice();
   const weather=inside||r<.55?'clear':r<.85?'cloudy':'rain';
   return {weather,weatherLabel:{clear:'晴れ',cloudy:'曇り',rain:'雨'}[weather],wind:inside?0:park?.wind||0,windDirection:null,park:park?.id||null};
  }
  simulate(f){
   const seed=this.season===1?this.id:this.id+'/season/'+this.season;
   const rand=random(hash(seed+'/'+f.id)),orders={home:0,away:0},scores={home:0,away:0};let innings=0;
   const rules=this.rulesFor(f),regulation=rules.innings,full=!rules.loadedStart,limit=rules.maxInnings??Infinity;
   const {weather}=this.forecast(f);
   const cold=weather==='rain'&&regulation===9&&!f.playoff&&random(hash(seed+'/cold/'+f.id))()<.3;
   let effRegulation=cold?5:regulation;
   const stats={};const srand=random(hash(seed+'/stats/'+f.id));const sRow=(clubId,p)=>stats[clubId+'/'+p.id]||={name:p.name,clubId,pos:p.pos||'P',pa:0,ab:0,h:0,hr:0,rbi:0,bb:0,doubles:0,triples:0,outs:0,k:0,runs:0,pitches:0};
   // Build a lineup only once per game (not once per half inning).
   const sideFor=clubId=>{
    const club=this.clubRoster(clubId),injured=new Set(this.injuredIds(clubId));
    const eligible=p=>p&&!injured.has(p.id)&&(f.preseason||!this.farmMoves?.[p.id]);
    const avail=club.batters.filter(eligible);
    const pool=avail.length>=9?avail:club.batters;
    const order=clubId===this.clubId&&this.order||club.startingOrder||[];
    const hitters=order.map(id=>pool.find(p=>p.id===id)).filter(Boolean);
    for(const p of pool)if(hitters.length<9&&!hitters.includes(p))hitters.push(p);
    // Historic saves may not have position-complete orders.
    if(!hitters.slice(0,9).some(isCatcher)&&pool.some(isCatcher))hitters[8]=pool.find(isCatcher);
    const starter=clubId===this.clubId&&eligible(club.pitchers[this.pitcher])?
     club.pitchers[this.pitcher]:club.pitchers[this.starterIndexFor(clubId,club)];
    const relief=club.pitchers.filter(q=>q!==starter&&eligible(q));
    const closer=relief.find(p=>p.role==='CP')||relief.at(-1)||starter;
    const middle=relief.filter(p=>p!==closer&&p.role!=='SP');
    if(!middle.length)middle.push(relief[0]||starter);
    const duration=regulation===9?Math.min(7,Math.max(4,Math.round((starter.stamina||70)/13))):regulation;
    const pitcherAt=inning=>inning<=duration?starter:inning===regulation?closer:
     middle[(Math.max(0,inning-duration-1)+(this.rotation[clubId]||0))%middle.length];
    return {club,hitters,pitcherAt};
   };
   const teams={home:sideFor(f.home),away:sideFor(f.away)};
   const half=(side)=>{
    const walkOff=side==='home'&&innings>=effRegulation;
    const runsToEnd=scores.away+(f.drawClinches&&innings===limit?0:1);
    const offense=teams[side],defense=teams[side==='home'?'away':'home'];
    const defClub=defense.club,pitcher=defense.pitcherAt(innings);
    const hitters=offense.hitters;
    if(this.dh===false){
     const arm=offense.pitcherAt(innings);
     if(isCatcher(hitters[8])&&!hitters.slice(0,8).some(isCatcher))hitters[7]=hitters[8];
     hitters[8]={...arm,contact:arm.contact??32,power:arm.power??28,run:arm.run??40};
    }
    const prow=sRow(defClub.id,pitcher),kProb=Math.min(.34,Math.max(.06,.16+(pitcher.velocity-140)*.004+(70-pitcher.control)*.001));
    let outs=full?0:2,bases=Array(3).fill(!full);
    while(outs<3){const b=hitters[orders[side]++%9],v=rand(),walk=.07+(80-pitcher.control)*.0006,hit=.24+(b.contact-75)*.002+(145-pitcher.velocity)*.001,hr=.017+Math.max(0,b.power-65)*.001;
     const brow=sRow(f[side],b),scoreBefore=scores[side],outsBefore=outs;let n=0;
     if(v<walk){if(bases.every(Boolean))scores[side]++;if(bases[0]&&bases[1])bases[2]=true;if(bases[0])bases[1]=true;bases[0]=true;}
     else if(v<walk+hit){n=v<walk+hr?4:rand()<.20?2:rand()<.025?3:1;for(let i=2;i>=0;i--)if(bases[i]){bases[i]=false;if(i+n>=3)scores[side]++;else bases[i+n]=true;}if(n===4)scores[side]++;else bases[n-1]=true;if(walkOff&&n!==4&&scores.home>=runsToEnd)scores.home=runsToEnd;}
     else outs++;
     prow.pitches+=v<walk?4:2+Math.floor(srand()*4);brow.pa++;brow.rbi+=scores[side]-scoreBefore;prow.runs+=scores[side]-scoreBefore;prow.outs+=outs-outsBefore;
     if(v<walk)brow.bb++;else{brow.ab++;if(n){brow.h++;if(n===2)brow.doubles++;else if(n===3)brow.triples++;else if(n===4)brow.hr++;}}
     for(let o=outsBefore;o<outs;o++)if(srand()<kProb)prow.k++;
     if(walkOff&&scores.home>=runsToEnd)break;
    }
   };
   do{
    innings++;
    half('away');
    if(innings<effRegulation||scores.home<scores.away||
     scores.home===scores.away&&!(f.drawClinches&&innings===limit))half('home');
    if(cold&&innings===5&&scores.home===scores.away)effRegulation=regulation;
   }while(innings<effRegulation||scores.home===scores.away&&innings<limit);
   return {homeScore:scores.home,awayScore:scores.away,innings,weather,cold:cold&&innings<regulation,stats};
  }
  standings(leagueId=this.leagueId){
   const order=this.divisionClubs(leagueId).map(c=>c.id),results=leagueId===this.leagueId?this.results:this.otherResults||{};
   const rows=order.map(id=>({id,played:0,wins:0,losses:0,draws:0,for:0,against:0}));
   const byId=Object.fromEntries(rows.map(r=>[r.id,r]));
   // Interleague results (v166) are integrated: a cross game counts for
   // the side that belongs to this league, in both leagues' tables.
   const games=Object.values(results),il=this.interleague;
   if(il?.results){const ids=new Set(order);for(const g of Object.values(il.results))if(ids.has(g.home)!==ids.has(g.away))games.push(g);}
   for(const g of games){const h=byId[g.home],a=byId[g.away],homeWon=g.homeScore>g.awayScore;
    if(h){h.played++;h.for+=g.homeScore;h.against+=g.awayScore;if(g.homeScore===g.awayScore)h.draws++;else if(homeWon)h.wins++;else h.losses++;}
    if(a){a.played++;a.for+=g.awayScore;a.against+=g.homeScore;if(g.homeScore===g.awayScore)a.draws++;else if(homeWon)a.losses++;else a.wins++;}}
   rows.forEach(r=>{r.pct=r.wins/(r.wins+r.losses||1);r.diff=r.for-r.against;});
   const tied=new Map();
   if(this.isNPB)for(const g of Object.values(results)){
    if(g.homeScore===g.awayScore||byId[g.home].pct!==byId[g.away].pct||byId[g.home].wins!==byId[g.away].wins)continue;
    const winner=g.homeScore>g.awayScore?g.home:g.away;
    tied.set(winner,(tied.get(winner)||0)+1);
   }
   rows.sort((a,b)=>(this.isNPB||this.maxInnings?b.pct-a.pct:0)||b.wins-a.wins||a.losses-b.losses||
    (this.isNPB?(tied.get(b.id)||0)-(tied.get(a.id)||0):0)||b.diff-a.diff||order.indexOf(a.id)-order.indexOf(b.id));
   rows.forEach((r,i)=>{const prev=rows[i-1];r.rank=!this.isNPB&&prev&&r.wins===prev.wins&&r.losses===prev.losses&&r.diff===prev.diff?prev.rank:i+1;r.behind=((rows[0].wins-r.wins)+(r.losses-rows[0].losses))/2;});return rows;
  }
 }
 // ---- Multiple save slots per league (v136, checker "pennant-save-slots").
 // Three slots per league. Slot 1 is an alias for the legacy key
 // (nightball.pennant for CPBL, nightball.pennant.<leagueId> otherwise), so
 // every pre-v136 save is slot 1 with no migration and no data movement:
 // the bytes stay exactly where they were. Slots 2 and 3 add new keys
 // (<base>.slot2 / <base>.slot3) that did not exist before, so nothing old
 // can be overwritten by them. The last-used slot per league is remembered
 // under <base>.activeSlot. All of these keys start with "nightball.", so
 // the save-data backup (which exports/imports every nightball.* key)
 // covers the extra slots automatically.
 const PENNANT_SLOT_COUNT=3;
 const pennantBaseKey=id=>id==='cpbl'?'nightball.pennant':'nightball.pennant.'+id;
 const normSlot=slot=>{const n=Number(slot);return Number.isInteger(n)&&n>=1&&n<=PENNANT_SLOT_COUNT?n:1;};
 const pennantSlotKey=(id,slot)=>{const n=normSlot(slot);return n===1?pennantBaseKey(id):pennantBaseKey(id)+'.slot'+n;};
 const defaultStorage=()=>{try{return localStorage;}catch{return null;}};
 function slotInfo(storage,id,slot){
  const key=pennantSlotKey(id,slot);let raw=null;
  try{raw=storage?.getItem(key)??null;}catch{}
  if(raw===null)return {slot,key,exists:false,valid:false,clubId:null,clubShort:null,season:null,played:null,totalGames:null,savedAt:null,createdAt:null};
  let parsed=null;try{parsed=JSON.parse(raw);}catch{}
  const restored=parsed?NightPennant.restore(parsed):null;
  const ok=!!restored&&restored.leagueId===id;
  return {slot,key,exists:true,valid:ok,
   clubId:ok?restored.clubId:(parsed?.clubId||null),
   clubShort:ok?(NightTeams.get(restored.clubId)?.short||restored.clubId):null,
   season:ok?(restored.season||1):(parsed?.season||null),
   played:ok?restored.played:null,totalGames:ok?(restored.schema===5?restored.totalGamesAll:restored.totalGames):null,totalGamesAll:ok?restored.totalGamesAll:null,
   savedAt:parsed?.updatedAt||parsed?.createdAt||null,createdAt:parsed?.createdAt||null};
 }
 // Keep a single validated byte string per Storage instance to avoid
 // reparsing the last good save on every boundary of fast progression.
 const verified=new WeakMap();
 const NightPennantSlots={
  COUNT:PENNANT_SLOT_COUNT,
  baseKey:pennantBaseKey,
  key:pennantSlotKey,
  activeKey:id=>pennantBaseKey(id)+'.activeSlot',
  getActive(storage,id){storage=storage||defaultStorage();try{return normSlot(storage?.getItem(NightPennantSlots.activeKey(id)));}catch{return 1;}},
  setActive(storage,id,slot){storage=storage||defaultStorage();const n=normSlot(slot);try{storage?.setItem(NightPennantSlots.activeKey(id),String(n));}catch{}return n;},
  restore(storage,id,slot){
   storage=storage||defaultStorage();
   let raw=null;try{raw=storage?.getItem(pennantSlotKey(id,slot))??null;}catch{}
   if(!raw)return null;
   let parsed=null;try{parsed=JSON.parse(raw);}catch{return null;}
   const restored=NightPennant.restore(parsed);
   return restored&&restored.leagueId===id?restored:null;
  },
  // Stamps updatedAt so slot lists can show the last-saved time; older saves
  // without the field fall back to createdAt. Returns false on quota errors
  // so the caller can warn instead of silently losing progress.
  write(storage,id,slot,data){
   storage=storage||defaultStorage();if(!storage||!data)return false;
   const key=pennantSlotKey(id,slot);
   NightPennantSlots.error=null;
   try{
    const prev=storage.getItem(key),memo=verified.get(storage);
    if(prev!=null&&(memo?.key!==key||memo?.raw!==prev)&&!NightPennantSlots.restore(storage,id,slot)){
     NightPennantSlots.error='unreadable';return false;
    }
    const stamp=new Date().toISOString(),save=typeof data==='string'?null:{...data,updatedAt:stamp};
    if(save?.schema===5){
     save.seasonArchive=packArchive(save.seasonArchive);
     const g=save.currentGame?.state;
     // A live snapshot normally serializes each team's entire staff twice.
     // Never omit divergent arrays: these can contain substitutions.
     if(g?.pitchingStaff&&['home','away'].every(k=>g.pitchingStaff[k]===g.teams?.[k]?.pitchers)){
      save.currentGame={...save.currentGame,state:{...g},useTeamStaff:true};
      delete save.currentGame.state.pitchingStaff;
     }
    }
    const raw=save?JSON.stringify(save):data;
    const parsed=JSON.parse(raw);
    if(![1,2,3,4,5].includes(parsed?.schema)||NightPennant.readSeason(parsed)?.leagueId!==id){NightPennantSlots.error='invalid';return false;}
    // setItem is atomic on quota failure. Do not delete the slot first.
    storage.setItem(key,raw);verified.set(storage,{key,raw});
    if(typeof data==='object')data.updatedAt=stamp;
    return true;
   }catch(e){NightPennantSlots.error=e?.name==='QuotaExceededError'?'quota':'write';return false;}
  },
  remove(storage,id,slot){storage=storage||defaultStorage();try{storage?.removeItem(pennantSlotKey(id,slot));return true;}catch{return false;}},
  info:(storage,id,slot)=>slotInfo(storage||defaultStorage(),id,slot),
  list(storage,id){storage=storage||defaultStorage();return Array.from({length:PENNANT_SLOT_COUNT},(_,i)=>slotInfo(storage,id,i+1));},
  anyExists(storage,id){return NightPennantSlots.list(storage,id).some(s=>s.exists);},
 };
 window.NightPennant=NightPennant;
 window.NightPennantSlots=NightPennantSlots;
})();
