// Situational effects are local to one decision. No writes to the rating,
// batter, repertoire or RNG. Entries arrive in priority, level, then ID order.
(()=>{
 'use strict';
 const data=globalThis.NightTraits26;
 if(!data)return;
 const {effects,models}=data, clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const enabled=g=>!!(g.regularPlay&&g.qualityMatch&&!g.onlineGame&&!g.remoteSide&&!g.mirror&&!g.remoteBatter&&!g.remotePitching&&
  !g.boardLocal&&!g.paused&&!g.replayView&&!g.substitution&&!g.startBlocked&&!g.broadcastIntro&&!g.variantRules?.noBreaking&&
  !g.variantRules?.metalBat&&!g.variantRules?.lowReboundBat&&!g.variantRules?.fullCount&&!g.variantRules?.twoOuts);
 const first=g=>!g.balls&&!g.strikes&&!g.atBatPitches?.length;
 function previous(g){
  const last=g.atBatPitches?.at(-1);
  return last?.pitcherId===g.pitcher.id&&last.batterId===g.batter.id?last:null;
 }
 const contrast=g=>Math.abs(g.pitch.speed-previous(g)?.speed)>=15;
 const safe=g=>!g.steal&&!g.bunt&&!g.pitch?.cpuBunt&&!(g.pitchBodyRisk?.()>.08);
 const family=(p,ids)=>ids.includes(p.id);
 const bound=(base,delta)=>clamp(base+clamp(delta,-.08,.08),0,1);
 function choose(player,mode,eligible){
  const seen=new Set(),selected=[];
  for(const e of effects[player.id]||[]){
   if(e.mode!==mode||seen.has(e.group)||!eligible(e.abilityId))continue;
   selected.push(e);seen.add(e.group);
  }
  return selected;
 }
 function signal(g,p,e){
  if(e)g.emit?.('career-skill',{id:p.id,abilityId:e.abilityId,cpu:e.mode==='CPU',name:data.rules[e.abilityId][0]});
 }
 function control(g,show=false){
  const p=g.pitcher;
  if(!enabled(g)||!effects[p.id])return p.control;
  const list=choose(p,'PLAY',id=>id==='H02'&&g.balls===3||id==='H07'&&(g.bases[1]||g.bases[2])||
   id==='H09'&&g.battingHand==='R');
  const bonus=list.reduce((n,e)=>n+e.amount,0);
  const value=clamp(p.control+clamp(bonus,-3,3),0,100);
  if(show&&value!==p.control)for(const e of list)signal(g,p,e);
  return value;
 }
 function contact(g,power,delta){
  if(!enabled(g)||!effects[g.batter.id]||!safe(g))return;
  const p=g.pitch,edge=Math.max(Math.abs(p.targetX),Math.abs(p.targetY));
  const list=choose(g.batter,'PLAY',id=>{
   switch(id){
    case 'A02':return !power&&p.isStrike;
    case 'A03':return !power&&g.strikes===2; // actual miss band is checked by protectiveCut
    case 'A05':return !power&&Math.abs(edge-1.06)<=.12;
    case 'B01':return p.id==='fast'&&p.speed>=150;
    case 'B02':return contrast(g);
    case 'B05':return p.targetY>1/3&&family(p,['fork','split']);
    case 'B06':return family(p,['slider','sweeper','slurve','vslider']);
    case 'B08':return family(p,['change','circlechange']);
    default:return false;
   }
  });
  if(!list.length)return;
  for(const e of list){
   if(e.stat==='foulConversionProbability'||e.stat==='earlyAllowanceMs'&&delta>=0||e.stat==='lateAllowanceMs'&&delta<0)continue;
   signal(g,g.batter,e);
  }
  const a=Object.fromEntries(list.map(e=>[e.stat,e.amount]));
  const time=(a.timingWindowMs||0)+(delta<0?a.earlyAllowanceMs||0:a.lateAllowanceMs||0);
  return {x:1+clamp(a.sweetSpotWidth||a.horizontalContactWidth||0,-8,8)/100,
   y:1+clamp(a.sweetSpotWidth||a.verticalContactWidth||0,-8,8)/100,
   window:p.duration>0?clamp(time,-5,5)/p.duration:0,cut:clamp(a.foulConversionProbability||0,-8,8)/100};
 }
 function pitchAim(g,base,waste){
  if(!enabled(g))return base;
  const [e]=choose(g.pitcher,'CPU',id=>waste?id==='I16'&&g.strikes===2&&g.balls<3:id==='H01'&&first(g));
  signal(g,g.pitcher,e);
  return e?bound(base,e.amount/100):base;
 }
 // Only one model per participant. Explicit abilities take precedence over KBO alternatives.
 function model(p){return !effects[p.id]&&models[p.id];}
 function weights(g,weighted,history){
  if(!enabled(g)||weighted.length<2)return weighted;
  const p=g.pitcher,last=previous(g),two=g.strikes===2;
  const [e]=choose(p,'CPU',id=>{
   switch(id){
    case 'I08':case 'I09':return first(g);
    case 'I10':return two;
    case 'I11':case 'I12':return !!last;
    default:return false;
   }
  });
  const ids=weighted.map(w=>w.type.id),raw=weighted.map(w=>w.weight),sum=ns=>ns.reduce((a,b)=>a+b,0);
  let adjusted;
  if(e){
   const repeat=['I11','I12'].includes(e.abilityId);
   const targets=repeat?[last.id]:e.pitchId?[e.pitchId]:e.groupIds;
   if(!targets?.length||targets.length>=ids.length||!targets.every(id=>ids.includes(id)))return weighted;
   adjusted=raw.map((w,i)=>{
    const id=ids[i];if(!targets.includes(id))return w;
    // Replace the appropriate legacy multiplier, retaining all independent tactics.
    let factor=1;
    if(e.abilityId==='I10'&&['fork','split','slider','vslider','curve','change'].includes(id))factor=1.6;
    if(repeat&&history.at(-1)?.id===id)factor=history.filter(x=>x.id===id).length>=2?.50:.78;
    return w*(factor+e.amount/100)/factor;
   });
  }else{
   const states=model(p);if(!states)return weighted;
   const count=first(g)?'0-0':two?'twoStrikes':g.balls===3?'threeBallsNonFull':'';
   const runners=last?.runners??g.bases.some(Boolean);
   const mix=states[count]||states['vs'+g.battingHand]||states[runners?'runnerAtPAStart':'basesEmptyAtPAStart']||states.allClassified;
   if(!mix||!Object.keys(mix).every(id=>ids.includes(id)))return weighted;
   adjusted=ids.map((id,i)=>raw[i]>0?mix[id]??0:0);
  }
  const total=sum(raw),next=sum(adjusted);if(!(total>0&&next>0))return weighted;
  const diff=raw.map((w,i)=>adjusted[i]/next-w/total);
  if(e&&diff.some(x=>Math.abs(x)>1e-9))signal(g,p,e);
  const scale=Math.min(e?1:.20,.08/Math.max(...diff.map(Math.abs)));
  return weighted.map((x,i)=>({...x,weight:x.weight+total*scale*diff[i]}));
 }
 function cpuBat(g,base,edge){
  const result={swing:base,spread:1,pull:0,ground:0};
  if(!enabled(g)||edge>1.42||!safe(g))return result;
  const p=g.pitch,b=g.batter,high=p.targetY < -1/3,low=p.targetY>1/3,out=!p.isStrike;
  const list=choose(b,'CPU',id=>{
   switch(id){
    case 'I01':case 'I02':return first(g)&&!out&&edge<=1;
    case 'A04':return out;
    case 'B15':case 'J04':return out&&high;
    case 'B16':return out&&low&&family(p,['fork','split']);
    case 'J03':return out&&low;
    case 'I04':case 'I06':return true;
    default:return false;
   }
  });
  for(const e of list){
   signal(g,b,e);
   if(e.stat==='swingProbability')result.swing=bound(base,e.amount/100);
   if(e.abilityId==='I04')result.pull=e.amount/100;
   if(e.abilityId==='I06')result.ground=e.amount/100;
  }
  const states=model(b);
  if(states){
   const count=first(g)?'0-0':g.strikes===2?'twoStrikes':'0/1str-afterFirst';
   const target=(g.balls===3&&g.strikes===2&&out?states['twoStrikes-fullCount-outZone']:null)??states[count+(out?'-outZone':'-inZone')];
   if(Number.isFinite(target))result.swing=bound(base,target-base);
  }
  const [timing]=choose(g.pitcher,'CPU',id=>id==='G16'&&contrast(g));
  signal(g,g.pitcher,timing);
  if(timing)result.spread=1+clamp(timing.amount,-8,8)/100;
  return result;
 }
 // Move only the CPU's decision boundary in its original uniform error sample.
 // Early timing favours pulling. A higher cursor (negative Y) favours grounders.
 function intent(sample,width,extra){
  if(!extra||width<=0)return sample;
  const quantile=(sample/width+1)/2,split=.5+clamp(extra,-.08,.08);
  return width*(quantile<split?quantile/split-1:(quantile-split)/(1-split));
 }
 function steal(g,runner,from,base){
  if(!enabled(g)||base<=0||from!==1||!g.bases[0]||g.bases[1]||!safe(g))return base;
  const [e]=choose(runner,'CPU',id=>id==='D10'||id==='D11');
  signal(g,runner,e);
  return e?bound(base,e.amount/100):base;
 }
 // Role badges only break close selection decisions; they never increase attributes.
 function preference(g,p,kind){
  if(!enabled(g))return 0;
  const tags=globalThis.NightBios26?.[p.id]?.tags||[];
  const relevant={run:['K09'],hit:['K01','K02','K03','K04','K05','K06','K08'],SP:['K15','K20'],RP:['K17','K20'],CP:['K18']};
  return Math.max(0,...tags.filter(([id])=>relevant[kind]?.includes(id)).map(([,lv])=>lv));
 }
 globalThis.NightEffects26=Object.freeze({enabled,control,contact,pitchAim,weights,cpuBat,steal,preference,intent});
})();
