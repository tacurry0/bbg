// v341: deterministic cosmetic directing. No simulation RNG, no physics,
// no new input or control path. The host owns actual broadcast-cut timing.
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
 const hash=value=>{let h=2166136261;for(const c of String(value??''))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
 const beat=(u,a=0,b=1)=>Math.sin(Math.PI*smooth((u-a)/Math.max(.001,b-a)));
 const presentationMode=g=>!g?.onlineGame&&['standard','fast'].includes(g?.presentationMode)?g.presentationMode:'full';
 function cutPolicy(g,kind,data={},duration=1400){
  // Live inputs and pending official decisions always outrank optional TV cuts.
  if(g?.paused||g?.startBlocked||g?.touch||g?.replayView||['pitch','miss','field','play-call','play-review','abs-call','abs-review'].includes(g?.phase)||g?.phase==='windup')return {allowed:false,duration:0};
  const mode=presentationMode(g);
  if(mode==='fast')return {allowed:false,duration:0};
  if(mode==='standard'){
   if(['momonga-conceded','inning-end','steal','steal-out'].includes(kind))return {allowed:false,duration:0};
   if(kind==='strikeout'&&(data.level||1)<2)return {allowed:false,duration:0};
   return {allowed:true,duration:Math.min(duration,kind==='homer'||kind==='walkoff'||kind==='walkoff-party'?1150:kind==='batter-intro'?650:850)};
  }
  return {allowed:true,duration};
 }
 const regular=g=>!!g?.regularPlay&&!g.replayView&&!g.fastForward&&!g.spectate&&!g.autoDefense&&!g.autoBatting;
 function celebration(player,g,tag=''){
  if(g?.walkoffWin||/WALK-OFF/.test(tag))return 'walkoff';
  if(/GO-AHEAD|GAME-TYING|GRAND SLAM/.test(tag))return 'team';
  const choices=['watch','flip','sprint','quiet','fist','watch','team'];
  return choices[hash([player?.id??player?.no??'player',g?.conditionSeed??'',g?.inning??'',g?.homeScore??'',g?.awayScore??'',g?.log?.length??''].join('/'))%choices.length];
 }
 const mix=n=>{n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0;};
 const homerStyles=['watch','flip','fist','quiet','sprint','deep','tower','liner','team','walkoff','grand-slam','edge'];
 const trotShots=['side','front','rear','base','broadcast','wide'];
 function homerPlan(g,h={}){
  const seed=mix(hash([g?.conditionSeed,g?.side,g?.batter?.id,g?.inning,g?.half,g?.homeScore,g?.awayScore,g?.log?.length,h.distance].join('/')));
  const ordinary=['watch','flip','fist','quiet','sprint','edge'];
  // The confirmed log already travels with ordinary snapshots. Read its last
  // directors instead of a local random/history counter, so reconnects and the
  // other peer choose the same plan without consuming simulation randomness.
  const recent=(g?.log||[]).filter(row=>row?.en==='HOME RUN'&&row.celebration?.director).slice(-3).map(row=>row.celebration.director);
  const repeated=new Set(recent.slice(-2).map(p=>p.style)),choices=ordinary.filter(style=>!repeated.has(style));
  const style=h.walkoff?'walkoff':h.runs===4?'grand-slam':h.tag?'team':h.variant==='deep'?'deep':h.variant==='tower'?'tower':h.variant==='liner'?'liner':h.distance<103?'edge':choices[seed%choices.length];
  let first=seed%trotShots.length;const step=(seed&16)?1:5,openings=new Set(recent.slice(-2).map(p=>p.shots?.[0]));
  while(openings.has(trotShots[first]))first=(first+1)%trotShots.length;
  const shots=Array.from({length:4},(_,n)=>trotShots[(first+n*step)%trotShots.length]);
  // Compose a take with the play's stakes. Avoid the previous three even
  // on consecutive solo shots. No calls to the simulation's random stream.
  const pool=['sky','charge','salute','wings','pump','hold'];
  const available=pool.filter(id=>!recent.some(q=>q.takeId===id));
  const preferred=h.walkoff?'wings':h.runs===4?'pump':h.variant==='deep'?'sky':h.variant==='liner'?'charge':null;
  const takeId=available.includes(preferred)?preferred:available[(seed>>>13)%available.length];
  const gestures=['fist','wave','clap','point','quiet','salute'];
  return {seed,style,shots,takeId,gestures:Array.from({length:4},(_,n)=>{let i=((seed>>>(n*5))>>>0)%gestures.length;if(recent.at(-1)?.gestures?.[n]===gestures[i])i=(i+1)%gestures.length;return gestures[i];}),cutMs:h.level===3?2700:h.level===2?2200:1650,holdMs:h.walkoff?2100:h.level===3?1600:950};
 }
 // Deliberately different silhouettes, pace and staging for each confirmed HR.
 const cutProfiles={
  watch:[.60,2.0,.08,.10,0,.70,2.2,2.8,7.5,40],
  flip:[.34,4.0,.38,.52,0,.50,3.8,2.3,6.0,42],
  fist:[.16,4.3,.25,.64,.16,.24,2.9,1.8,6.6,40],
  quiet:[.18,3.6,.04,.04,0,.10,4.8,3.2,9.2,46],
  sprint:[0,6.2,.55,.10,0,.08,5.2,2.2,8.5,43],
  deep:[.46,3.1,.18,.50,.10,.50,5.5,4.8,12,48],
  tower:[.51,2.5,.06,.30,0,.62,2.0,1.8,7.8,46],
  liner:[0,5.8,.48,.22,0,.16,-4.1,2.1,8.5,43],
  team:[.20,3.1,.20,.48,.18,.20,5.0,4.2,11.5,49],
  walkoff:[.26,3.2,.12,.58,.32,.32,-5.2,3.7,11.5,50],
  'grand-slam':[.20,3.7,.30,.62,.22,.32,5.8,4.8,13.8,52],
  edge:[.65,2.4,.04,.38,0,.70,-4.2,3.1,7.7,43]
 };
 function homerCutPose(plan,u){
  const style=plan?.style||'watch',p=clamp(u),[start,travel,lean,raise,jump,look,x,y,z,fov]=cutProfiles[style]||cutProfiles.watch;
  const motion=smooth((p-start)/Math.max(.01,1-start)),w=beat(p,.06,.92);
  return {style,motion,running:p>start,travel,lean:lean*motion,raise:raise*w,jump:jump*w,look:look*(1-motion),camera:[x,y,z,fov],celebrateBoth:['grand-slam','walkoff','team'].includes(style)};
 }
 function trotPlan(g,r){
  const h=g?.field?.homerCelebration;if(!h||!r)return null;
  const p=h.director||homerPlan(g,h),leg=Math.min(3,Math.max(0,Math.floor(r.progress)));
  return {leg,shot:p.shots[leg],gesture:p.gestures[leg],style:p.style,home:r.progress>=3.999,seed:p.seed};
 }
 function idle(player,role,phaseTime=0,time=0){
  const id=hash(player?.id??player?.no??role),cycle=(Math.max(0,phaseTime)+id%1300)%4300,u=cycle/4300;
  const variant=(id+Math.floor(Math.max(0,phaseTime)/4300))%4;
  return {variant,gesture:beat(u,.08,.48),breath:Math.sin(time*.0031+id%19)*.015,step:beat(u,.50,.77),look:Math.sin(u*Math.PI*2)*.22};
 }
 function motion(role,age,duration=.7){
  const u=clamp(age/Math.max(.001,duration));
  return {u,weight:beat(u),settle:1-smooth((u-.55)/.45),recover:smooth((u-.40)/.60),lift:beat(u,.18,.72),brace:beat(u,0,.48)};
 }
 function detail(r={}){
  const software=!!r.gl?.isSoftwareRenderer,avg=r.frameAvg||16.7,ratio=r.graphicsRatio||1,low=software||r.onlineQuality?.level===2||avg>33||ratio<.85;
  const b=r.qualityBudget;return {low:low||b?.level===0,extras:Math.min(low?0:avg>25?2:6,b?.extras??6),particles:Math.min(low?0:avg>25?18:42,b?.particles??42),dof:!low&&b?.dof!==false&&avg<25&&ratio>=1&&!r.hero};
 }
 function shot(kind,seed,progress,aspect=1){
  const n=hash(seed)%4,p=smooth(progress),portrait=aspect<.85;
  const family=kind==='doubleplay'||kind==='inning-end'?'group':kind==='steal'||kind==='steal-out'?'base':kind==='batter-intro'?'batter':kind==='walkoff'?'group':'portrait';
  const sign=n%2?1:-1;
  // Set framing once per shot; no random camera motion on a live ball.
  return {family,variant:n,sign,x:sign*(family==='group'?4.6:n===0?2.3:n===1?3.8:1.7),height:family==='group'?5.3:family==='base'?2.5:n===2?1.9:2.8,back:family==='group'?12.5:family==='base'?6.6:5.9,drift:(p-.5)*.45,fov:family==='group'?(portrait?62:51):portrait?48:39};
 }
 function resultCut(g){
  if(!regular(g)||g.phase!=='result'||!g.resultCutsEnabled)return null;
  const f=g.field,bat=g.batter,def=g.side==='home'?'away':'home',row=g.log?.at(-1);
  if(f?.resolved&&!f.foul){
   if(f.outcome==='doubleplay')return {kind:'doubleplay',side:def,name:'DOUBLE PLAY',duration:1100};
   if(g.outs>=g.outsNeeded&&f.outcome!=='hr')return {kind:'inning-end',side:def,name:g.teams?.[def]?.name,duration:1050};
   if(['double','triple'].includes(f.outcome)&&Math.abs(g.homeScore-g.awayScore)<=2&&g.inning>=Math.max(2,g.totalInnings-2)){
    const r=f.runners?.find(r=>r.batter);return {kind:'big-hit',side:g.side,playerId:r?.id||bat.id,name:f.batterName||bat.name,base:f.outcome==='double'?2:3,duration:1250};
   }
  }
  const steal=g._visualSteal;
  if(steal&&steal.inning===g.inning&&steal.half===g.half&&!steal.seen&&!g.pitch?.strikeCelebration)return {...steal,kind:steal.safe?'steal':'steal-out',duration:1050};
  if(!f&&row?.en==='STRIKEOUT'&&g.pitch?.strikeCelebration&&g.outs>=g.outsNeeded)return {kind:'inning-end',side:def,name:g.teams?.[def]?.name,duration:1000};
  return null;
 }
 function batterIntro(g){
  if(!regular(g)||!g.liveCutsEnabled||g.phase!=='aim'||g.balls||g.strikes||g.pitch||g.touch||g.batFinished||!g.batter||presentationMode(g)==='fast')return null;
  const record=g.box?.[g.batter.id]||{},pa=record.pa||0,important=!!(g.bases?.every(Boolean)||g.inning>=g.totalInnings&&Math.abs(g.homeScore-g.awayScore)<=1);
  if(presentationMode(g)==='standard'&&pa>0&&!important)return null;
  const legacyKey=g.side+'/'+g.batter.id,key=legacyKey+'/'+pa;
  if(g._visualBatterIntro?.[key]||pa===0&&g._visualBatterIntro?.[legacyKey])return null;
  const row=globalThis.NightStartingLineup?.roster?.(g,g.side,'attack')?.find(r=>r.player?.id===g.batter.id),order=(g.lineups?.[g.side]?.findIndex(p=>p.id===g.batter.id)??-1)+1;
  return {key,kind:'batter-intro',side:g.side,playerId:g.batter.id,name:g.batter.name,no:g.batter.no,pos:row?.pos||g.batter.fieldPos||g.batter.pos||'',order,first:pa===0,record:{ab:record.ab||0,h:record.h||0,hr:record.hr||0,rbi:record.rbi||0},duration:pa===0?950:650};
 }
 function batterIntroDetail(cut,language='ja'){
  const n=cut.record||{},ab=n.ab||0,h=n.h||0,stat=language==='zh-TW'?ab+'打數 '+h+'安打':language==='ko'?ab+'타수 '+h+'안타':ab+'打数 '+h+'安打';
  if(cut.first===false)return stat;
  return [cut.order?(language==='zh-TW'?'第'+cut.order+'棒':language==='ko'?cut.order+'번':cut.order+'番'):'',cut.pos,stat].filter(Boolean).join(' · ');
 }
 root.NightBroadcastVisuals=Object.freeze({presentationMode,cutPolicy,clamp,smooth,hash,beat,celebration,homerStyles,trotShots,homerPlan,homerCutPose,trotPlan,idle,motion,detail,shot,resultCut,batterIntro,batterIntroDetail,regular});
})(globalThis);
