/* v331: deterministic presentation and conservative offline CPU decisions.
   Never consume the simulation RNG from a render frame. */
(()=>{
'use strict';
if(globalThis.NightMatchQuality)return;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),num=(v,d=0)=>Number.isFinite(v)?v:d;
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const lerp=(a,b,t)=>a+(b-a)*t;
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const gaitStates=new WeakMap();
// Distance-driven gait: ground speed, not display time, advances foot contact.
// Stable while paused; reset on new plays, substitutions or position jumps.
function gait(actor,{x,z,time,running,pace=1,angle,play,id}){
 const prev=gaitStates.get(actor),t=num(time),dx=prev?x-prev.x:0,dz=prev?z-prev.z:0,dist=Math.hypot(dx,dz),dt=prev?t-prev.t:0;
 const reset=!prev||prev.play!==play||prev.id!==id||dt<0||dt>350||dist>4;
 const speed=reset?0:dt>0?clamp(dist*1000/dt,0,12):prev.speed;
 const blend=reset?1:dt>0?1-Math.exp(-dt/75):0;
 const v=reset?0:lerp(prev.speed,speed,blend);
 const phase=reset?0:prev.phase+(running?dist/Math.max(.8,1.80+.45*clamp(pace,.4,1.3))*Math.PI*2:0);
 const weight=reset?0:lerp(prev.weight,running?clamp(v/3,.25,1):0,blend);
 const facing=reset?angle:prev.angle+angleDelta(angle,prev.angle)*Math.min(1,dt/48);
 const state={x,z,t,phase,speed:v,weight,angle:facing,play,id};gaitStates.set(actor,state);
 return {...state,turn:angleDelta(angle,facing)};
}
function foot(phase,side,weight,stride){
 const u=(phase/(Math.PI*2)+(side===1?.5:0)+10000)%1;
 // Plant through 58% of the stride and recover forward while airborne.
 const grounded=u<.58,progress=grounded?u/.58:(u-.58)/.42;
 const z=(grounded?lerp(.30,-.30,progress):lerp(-.30,.30,ease(progress)))*weight*stride;
 const lift=grounded?0:Math.sin(Math.PI*progress)*.17*weight;
 return {z,lift,roll:grounded?lerp(.12,-.10,progress)*weight:-.15*Math.sin(Math.PI*progress)*weight};
}
function delivery(wind,release,progress){
 const w=clamp(wind,0,1),f=clamp(progress,0,1),stride=ease((w-.43)/.57);
 return {lift:Math.sin(Math.PI*w),stride,rotation:release?ease(f):Math.sin(Math.PI*w),follow:ease(f),brace:Math.sin(Math.PI*stride)};
}
function swingShape(age,miss,delta){
 const t=clamp(age/.38,0,1),timing=clamp(num(delta),-.5,.5);
 return {finish:ease(t),weight:Math.sin(Math.PI*t),over:miss?clamp(1+timing*.45,.82,1.16):1,
  lean:miss?Math.sin(Math.PI*t)*timing*.26:0};
}
function subjects(f,b,includeLanding){
 const points=[],near=(p,d)=>p&&Number.isFinite(p.x+p.y)&&Math.hypot(p.x-b.x,p.y-b.y)<=d;
 const add=(p,h)=>{if(p)points.push({x:p.x,y:p.y,z:h});};
 if(!f||f.resolved)return points;
 if(!f.throw&&!f.manual?.secured){const c=f.fielders?.[f.chaser];if(near(c,f.trajectory==='ground'?16:24))add(c,1.35);if(includeLanding&&near(f.landing,43))add(f.landing,.12);}
 if(f.throw?.to&&near(f.throw.to,32)){
  add(f.throw.to,1.3);
  const r=f.runners?.find(r=>!r.out&&!r.scored&&r.id===f.throw.runnerId)||f.runners?.find(r=>!r.out&&!r.scored&&Math.hypot(r.x-f.throw.to.x,r.y-f.throw.to.y)<7);
  if(near(r,35))add(r,1.35);
 }
 return points;
}
function fieldStatus(g){
 const f=g?.field;if(!f)return '';
 if(f.foul)return 'ファウル';
 if(f.resolved)return '';
 if(f.throw){const base=f.throw.base;return base?['','一塁へ送球','二塁へ送球','三塁へ送球','本塁へ送球'][base]||'送球中':'中継プレー';}
 if(f.manual?.secured)return f.runners?.some(r=>!r.out&&!r.scored&&r.needsTag)?'捕球・帰塁に注意':'捕球・次の送球';
 return f.trajectory==='ground'?'ゴロを処理':f.ball?.bounces?'打球を追走':f.trajectory==='liner'?'ライナーを追走':'落下地点へ移動';
}
function regularCpu(g){return !!g?.isFixture&&g.mode==='match'&&g.cpuLevel==='ultimate'&&!g.onlineGame&&!g.remoteSide&&!g.mirror&&!g.career&&!g.challenge&&!g.derby&&!g.realBoard&&!g.variety&&!g.umpireMode&&!g.boardLocal&&!g.fastForward&&!g.spectate;}
// Use completed outcomes and shrink small samples toward neutral. No hidden
// cursor reads or extra random draws.
function pitchAdjustment(rows,id){const a=(rows||[]).filter(r=>r.id===id&&r.result!=='ball'&&r.result!=='hbp');let score=0;for(const r of a){if(['miss','strike','foul','take'].includes(r.result))score+=1;else if(['single','double','triple','hr'].includes(r.result))score-=r.result==='hr'?2:1.25;else score+=.15;}return clamp(1+score/(a.length+10)*.36,.78,1.25);}
function courseAdjustment(rows,id,x,y){const a=(rows||[]).filter(r=>r.id===id&&Number.isFinite(r.x+r.y)&&Math.hypot(r.x-x,r.y-y)<.55);if(a.length<3)return 0;let score=0;for(const r of a){score+=['miss','strike','foul','take'].includes(r.result)?1:['double','triple','hr'].includes(r.result)?-2:r.result==='single'?-1:0;}return clamp(score/(a.length+6),-.45,.45);}
function situationalBat(ctx){const {outs=0,outsNeeded=3,bases=[],balls=0,strikes=0,inning=1,total=9,lead=0,contact=65,power=65}=ctx;const late=inning>=Math.floor(total*2/3)+1,close=Math.abs(lead)<=1,advance=outs<outsNeeded-1&&!!bases[2]&&late&&close&&lead<=0;return {powerScale:advance?.45:late&&lead<0&&!bases.some(Boolean)&&power>=78?1.13:1,contactBias:advance?.08:0,selective:balls===3&&strikes<2?.035:0};}
function benchChoice(lineup,bench,ctx){
 const {slot,kind,inning,total,lead,outs,outsNeeded,bases=[]}=ctx;
 if(inning<Math.floor(total*2/3)+1||Math.abs(lead)>2||outs>=outsNeeded)return null;
 const current=lineup?.[slot];if(!current)return null;
 const pos=current.fieldPos||current.pos;
 const eligible=(bench||[]).filter(p=>p.id!==current.id&&(pos==='DH'||p.pos===pos||p.positions?.includes(pos)));
 const grade=p=>kind==='run'?num(p.run,60):kind==='defense'?num(p.field,60)*.72+num(p.arm,60)*.28:num(p.contact,60)*.62+num(p.power,60)*.38;
 if(kind==='hit'&&(lead>0||!bases.some(Boolean)&&lead===0))return null;
 if(kind==='run'&&(lead>0||outs>=outsNeeded||!bases[1]&&!bases[2]))return null;
 if(kind==='defense'&&lead<=0)return null;
 const min=kind==='run'?17:kind==='defense'?15:12;
 const rank=p=>grade(p)+(ctx.preference?.(p,kind)??0);
 return eligible.filter(p=>grade(p)-grade(current)>=min).sort((a,b)=>rank(b)-rank(a))[0]||null;
}
function crowdDetail(state,avg,ratio,ms){
 const s={level:state?.level??1,slow:state?.slow??0,good:state?.good??0};
 if(!Number.isFinite(ms)||ms<=0||ms>240)return s;
 if(avg>33&&ratio<=1.03){s.slow+=ms;s.good=0;}else if(avg<19){s.good+=ms;s.slow=0;}else{s.slow=0;s.good=0;}
 if(s.slow>1800){s.level=Math.max(.55,s.level-.20);s.slow=0;}else if(s.good>9000){s.level=Math.min(1,s.level+.15);s.good=0;}
 return s;
}
function turningPoint(line){let best=null;const n=Math.max(line.away?.length||0,line.home?.length||0);let away=0,home=0;for(let i=0;i<n;i++){for(const side of ['away','home']){const v=line[side]?.[i];if(!Number.isFinite(v))continue;const before=home-away;if(side==='away')away+=v;else home+=v;const after=home-away;if(v>0){const swing=(before===0||Math.sign(before)!==Math.sign(after)?3:0)+v+(i+1)/Math.max(1,n);if(!best||swing>best.swing)best={side,inning:i+1,runs:v,away,home,swing};}}}return best;}
globalThis.NightMatchQuality=Object.freeze({ease,gait,foot,delivery,swingShape,subjects,fieldStatus,regularCpu,pitchAdjustment,courseAdjustment,situationalBat,benchChoice,crowdDetail,turningPoint});
})();
