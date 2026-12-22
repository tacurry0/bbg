// Historical tendencies are game estimates. Never write through to a roster,
// saved player or the original Round 2 effects (also used by CPU models).
(()=>{
 'use strict';
 const registry=globalThis.NightTraits26;
 if(!registry)return;
 const entries=Object.create(null), definitions={}, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 // Cutoffs refer to the stated counting statistic divided by opportunities.
 // They are design thresholds, not observed results in the trigger situation.
 function define(id,name,metric,num,den,min,limits,when,stat,step){
  definitions[id]={name,metric,num,den,min,limits,when,stat,step};
 }
 define('T01','巧打の技','打率','h','ab',220,[.275,.29,.305,.32,.34],'通常打ちでストライクを打つ','sweetSpotWidth',1.5);
 define('T02','追い込まれて粘る','三振／打席','so','pa',200,[.16,.14,.12,.10,.08],'2ストライクで通常打ち','timingWindowMs',2);
 define('T03','一発の力','本塁打／打席','hr','pa',240,[.03,.04,.05,.06,.07],'強振で芯に近い打球','exit',.45);
 define('T04','二塁打の技','二塁打／打席','2b','pa',220,[.047,.054,.061,.068,.075],'通常打ちで芯に近いライナー','exit',.4);
 define('T05','見極め','四球／打席','bb','pa',240,[.10,.12,.14,.16,.18],'2ボール以上で際どいストライクを通常打ち','sweetSpotWidth',2);
 define('T06','盗塁の技','盗塁成功率','sb',['sb','cs'],15,[.74,.78,.82,.86,.90],'二盗を試みた時','stealSuccess',1.5);
 define('T07','送りバント','犠打／打席','sh','pa',180,[.04,.06,.08,.10,.12],'2アウト未満で一塁または二塁に走者がいるバント','sacrifice',.8);
 define('T08','三振注意','三振／打席','so','pa',300,[.27,.29,.31,.33,.35],'2ストライクで強振','timingWindowMs',-2);
 define('T09','三塁打の脚','三塁打／打席','3b','pa',350,[.009,.012,.015,.018,.021],'落下予測が65m以上のフェア打球','running',1);
 define('P01','三振を奪う球','奪三振／対戦打者','so','bf',180,[.23,.255,.28,.305,.33],'2ストライクで相手がスイング','rivalTime',-2);
 define('P02','制球の技','与四球／対戦打者','bb','bf',200,[.07,.06,.05,.04,.03],'2ボール以上','control',1.5);
 define('P03','一発封じ','被本塁打／対戦打者','hr','bf',350,[.016,.013,.010,.007,.004],'強振で上がった打球','exit',-.45);
 define('P04','荒れ球注意','与四球／対戦打者','bb','bf',280,[.11,.12,.13,.14,.15],'2ボール以上','control',-1.5);
 define('P05','被弾注意','被本塁打／対戦打者','hr','bf',400,[.035,.04,.045,.05,.055],'強振で上がった打球','exit',.4);
 define('P06','終盤の抑え','セーブ／登板','sv','g',30,[.2,.3,.4,.5,.6],'最終回以降、1～3点リード','control',1.5);
 define('P07','継投の柱','ホールド／登板','hld','g',35,[.2,.25,.30,.35,.4],'中盤以降、最終回前の同点または3点以内のリード','control',1.5);
 define('P08','ロングイニング','投球アウト／登板','outs','g',20,[15,16,17,18,19],'投球疲労が50%以上','control',1.5);
 define('P09','安打封じ','被安打／対戦打者','h','bf',300,[.21,.20,.19,.18,.17],'相手が通常打ちでストライクを打つ','rivalWidth',-1);
 // A split is an estimate of bat-to-ball skill, never a claim about AVG.
 // Require the direction to repeat in two independent windows. Do not
 // award an effect from the same count being tested multiple times.
 const context={
  X01:['左腕に粘る','左投手'],X02:['右腕に粘る','右投手'],X03:['好機に粘る','得点圏'],
  X04:['左打者に決め球','登録左打者'],X05:['右打者に決め球','登録右打者'],X06:['ピンチで奪三振','得点圏']
 };
 function splits(pit,person){
  const source=globalThis.NightSplitSamples?.[person],out=[];
  if(!source)return out;
  for(const axis of ['risp','hand']){
   const years=source[(pit?'pit_':'bat_')+axis];
   if(!years?.[2026])continue;
   const now=years[2026],all=Object.values(years).reduce((s,row)=>s.map((x,i)=>x+row[i]),[0,0,0,0]);
   const past=all.map((x,i)=>x-now[i]);
   const diff=([a,b,c,d])=>(a/b-c/d)*(pit?1:-1);
   const adequate=(x,n)=>x[1]>=n&&x[3]>=n;
   if(!adequate(now,45)||!adequate(past,65)||!adequate(all,160))continue;
   const gap=diff(all),direction=Math.sign(gap);
   if(Math.abs(gap)<.05||direction*diff(now)<.02||direction*diff(past)<.02||axis==='risp'&&gap<0)continue;
   const id='X0'+((pit?3:0)+(axis==='risp'?3:gap>0?1:2));
   const [name,trigger]=context[id],metric=pit?'奪三振率':'三振率';
   const level=Math.abs(gap)>=.1?3:Math.abs(gap)>=.075?2:1;
   const labels=axis==='risp'?['得点圏','その他']:pit?['左打','右打']:['左投','右投'];
   const evidence='NPB '+Object.keys(years).join('・')+'年 '+metric+' · '+labels[0]+' '+all[0]+'/'+all[1]+'、'+labels[1]+' '+all[2]+'/'+all[3];
   registry.rules[id]=[name,trigger+'で2ストライク'+(pit?'':'・通常打ち'),metric];
   out.push({abilityId:id,mode:'PLAY',level,stat:pit?'rivalTime':'timingWindowMs',amount:(pit?-1:1)*level*3,
    unit:'ms',evidence,years:Object.keys(years).length});
  }
  return out;
 }
 const sum=(s,k)=>Array.isArray(k)?k.reduce((v,x)=>v+(s[x]??NaN),0):s[k];
 function grade(id,rows,official,league){
  const {num,den,min,limits,stat,step}=definitions[id];
  const valid=s=>Number.isFinite(s[num])&&Number.isFinite(sum(s,den))&&sum(s,den)>0;
  const seasons=rows.filter(r=>valid(r.s));
  const aggregate=rs=>[rs.reduce((n,r)=>n+r.s[num],0),rs.reduce((n,r)=>n+sum(r.s,den),0)];
  const [total,n]=aggregate(seasons);
  // Never add a total to its component years. Require exact reconciliation
  // before describing an aggregate as an official career total.
  if(n<min)return;
  const certified=official&&official[num]===total&&sum(official,den)===n;
  const recent=seasons.filter(r=>r.year>=2024);
  const [part,m]=aggregate(recent);
  const rate=total/n,ascending=limits[0]<limits[1];
  const band=v=>limits.filter(x=>ascending?v>=x:v<=x).length;
  // A recent sample can moderate a career result, never manufacture a skill.
  const weight=0.4*Math.min(m/min,1);
  const adjusted=m?rate*(1-weight)+part/m*weight:rate;
  const cap=seasons.length===1||league.endsWith('二軍')?1:n<2*min?2:n<3*min?3:5;
  const level=Math.min(cap,band(rate),band(adjusted));
  if(!level||seasons.every(r=>r.year<2022))return;
  const period=certified?'通算':seasons.length===1?seasons[0].year+'年':'確認'+seasons.length+'年計';
  const evidence=league+' '+period+' · '+definitions[id].metric+' '+total+'/'+n+
    (m&&m<n?'（2024～26年 '+part+'/'+m+'）':'');
  return {abilityId:id,mode:'PLAY',level,stat,amount:Math.round(step*level*100)/100,
   unit:stat==='exit'?'speed':stat==='control'?'rating':stat.endsWith('Ms')||stat==='rivalTime'?'ms':
    ['stealSuccess','sacrifice'].includes(stat)?'pt':'relative_pct',evidence,years:seasons.length};
 }
 function build(players,roster){
  for(const p of players){
   const pit=p.pos==='P',kind=pit?'pitching':'batting',history=roster.history(p,kind);
   const preferred=roster.league(p);
   const leagues=[...new Set([preferred,'NPB','CPBL','KBO','MLB'])].filter(l=>['NPB','KBO','CPBL','MLB','NPB 二軍','KBO 二軍','CPBL 二軍'].includes(l));
   const groups=leagues.map(league=>{
    const source=history.filter(r=>r[0]===league);
    const rows=source.filter(r=>Number.isInteger(r[1])&&r[1]<=2026).map(r=>({year:r[1],s:roster.stats(kind,r)}));
    const line=source.find(r=>r[1]==='通算');
    return {league,rows,official:line&&roster.stats(kind,line),volume:rows.reduce((a,r)=>a+(r.s[pit?'bf':'pa']||0),0)};
   }).filter(g=>g.volume>0);
   // One competition per slot, even when the same person played abroad.
   const group=groups.find(g=>g.league===preferred&&g.volume>=180)||groups.sort((a,b)=>b.volume-a.volume)[0];
   if(!group)continue;
   const list=splits(pit,roster.info(p)?.key);
   for(const [key,d] of Object.entries(definitions)){
    if(pit!==(key[0]==='P'))continue;
    const e=grade(key,group.rows,group.official,group.league);
    if(!e)continue;
    list.push(e);
    registry.rules[key]=[d.name,d.when,d.metric];
   }
   if(list.length)entries[p.id]=list.sort((a,b)=>b.level-a.level||a.abilityId.localeCompare(b.abilityId));
  }
 }
 const get=p=>entries[p?.id]||[];
 const enabled=g=>globalThis.NightEffects26?.enabled(g)&&!g.variety&&!g.realBoard&&!g.derby&&!g.challenge&&!g.career;
 function signal(g,p,e){
  if(e)g.emit?.('career-skill',{id:p.id,abilityId:e.abilityId,name:registry.rules[e.abilityId][0],negative:['T08','P04','P05'].includes(e.abilityId)});
 }
 function control(g,base,show=false){
  if(!enabled(g))return base;
  const lead=g[g.side==='home'?'awayScore':'homeScore']-g[g.side+'Score'];
  // One command boost per pitch. Highest level wins among eligible roles.
  const e=get(g.pitcher).find(e=>{
   switch(e.abilityId){
    case 'P02':case 'P04':return g.balls>=2;
    case 'P06':return g.inning>=g.totalInnings&&lead>=1&&lead<=3;
    case 'P07':return g.inning>g.totalInnings/2&&g.inning<g.totalInnings&&lead>=0&&lead<=3;
    case 'P08':return g.pitchFatigue()>=.5;
    default:return false;
   }
  });
  if(!e)return base;
  const limit=g.pitcher.control;
  const result=clamp(base+e.amount,Math.max(0,limit-8),Math.min(100,limit+8));
  if(show&&result!==base)signal(g,g.pitcher,e);
  return result;
 }
 function swing(g,power,prior){
  if(!enabled(g)||g.bunt||g.steal||g.pitch?.cpuBunt||g.pitchBodyRisk?.()>.08)return prior;
  const p=g.pitch,edge=Math.max(Math.abs(p.targetX),Math.abs(p.targetY));
  const b=get(g.batter),a=get(g.pitcher),two=g.strikes===2,risp=g.bases[1]||g.bases[2];
  // Select one effect per player and dimension. Specific skills take
  // precedence over broad ones; a platoon split never stacks with RISP.
  const choose=(list,...keys)=>keys.map(key=>key&&list.find(e=>e.abilityId===key)).find(Boolean);
  const vs=(hand,l,r)=>hand==='L'?l:hand==='R'?r:null;
  const widthBat=!power&&p.isStrike&&choose(b,g.balls>=2&&edge>=.8&&'T05','T01');
  const widthArm=!power&&p.isStrike&&choose(a,'P09');
  const timeBat=two&&(power?choose(b,'T08'):choose(b,risp&&'X03',vs(g.pitcher.hand,'X01','X02'),'T02'));
  const timeArm=two&&choose(a,risp&&'X06',vs(g.batter.hand,'X04','X05'),'P01');
  if(!widthBat&&!widthArm&&!timeBat&&!timeArm)return prior;
  signal(g,g.batter,widthBat);signal(g,g.batter,timeBat);
  signal(g,g.pitcher,widthArm);signal(g,g.pitcher,timeArm);
  const width=((widthBat?.amount||0)+(widthArm?.amount||0))/100;
  const time=(timeBat?.amount||0)+(timeArm?.amount||0);
  const adjust=v=>clamp((v??1)+width,.9,1.1);
  return {x:adjust(prior?.x),y:adjust(prior?.y),cut:prior?.cut??0,
   window:p.duration>0?clamp((prior?.window??0)*p.duration+time,-12,12)/p.duration:prior?.window??0};
 }
 function impact(g,power,core,launch,cut){
  if(!enabled(g)||cut||g.bunt||g.steal||g.pitch?.cpuBunt||g.pitchBodyRisk?.()>.08)return 0;
  const bat=core>=.65&&get(g.batter).find(e=>power?e.abilityId==='T03':e.abilityId==='T04'&&launch>=8&&launch<=28);
  const arm=power&&launch>=15&&get(g.pitcher).find(e=>['P03','P05'].includes(e.abilityId));
  signal(g,g.batter,bat);signal(g,g.pitcher,arm);
  return clamp((bat?.amount||0)+(arm?.amount||0),-2.5,2.5);
 }
 function bonus(g,p,key){
  if(!enabled(g))return 0;
  const e=get(p).find(e=>e.abilityId===key);
  if(!e)return 0;
  signal(g,p,e);
  return e.amount/100;
 }
 globalThis.NightHistorySkills=Object.freeze({build,entries,get,control,swing,impact,bonus});
})();
