// Presentation-only maths. No game RNG, browser clock, scoring, or collision writes.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite3=v=>Array.isArray(v)&&v.length>=3&&v.slice(0,3).every(Number.isFinite);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const add=(a,b,s=1)=>a.map((v,i)=>v+b[i]*s);
const length=a=>Math.hypot(...a);
const unit=(a,fallback)=>{const n=length(a);return n>1e-8?a.map(v=>v/n):fallback.slice();};
export function visualSeed(value){let n=2166136261;for(const c of String(value??''))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
export function humanRig(actor){return !!actor&&!actor.simpleVariety&&!actor.isMochi&&!actor.isMie&&!actor.isMomonga&&!actor.isYosi&&!actor.isStudioUG&&!actor.mascotRig;}
const smooth=x=>{const n=clamp(x,0,1);return n*n*(3-2*n);};
export function deliveryPose(wind,release,progress){
 const w=clamp(wind,0,1),f=smooth(progress),lift=smooth((w-.10)/.30)*(1-smooth((w-.42)/.34));
 return {lift:release?0:lift,stride:release?1:smooth((w-.42)/.44),arm:release?1:smooth((w-.68)/.32),follow:f,
  brace:release?1-f:smooth((w-.68)/.18),hip:release?1:smooth((w-.60)/.25),chest:release?1:smooth((w-.73)/.27),wrist:release?1:smooth((w-.86)/.14)};
}

// Preserve the official displacement during the short pitch-to-field handoff.
// Blending FROM a stationary contact point to a moving ball reverses weak balls.
// Here only the difference between the two coordinate origins is removed.
export function contactHandoff(physical,point,elapsed,velocity=null){
 if(!point||![point.x,point.y,point.z,elapsed].every(Number.isFinite)||elapsed<0||elapsed>=.07)return {...physical};
 const offset=[point.x,point.y-1.08,point.z],v=velocity&&[velocity.x,velocity.y,velocity.z],speed=finite3(v)?length(v):0;
 const forward=speed>1e-6?Math.max(0,dot(offset,v)/speed):0;
 // Fast contact can ease both ends. Slow bunts remove the offset linearly
 // so the correction never outruns the ball's outgoing velocity.
 const easing=forward>1e-6?clamp(2*(speed*.94*.07/forward-1),0,1):1,u=elapsed/.07,weight=1-(u+(smooth(u)-u)*easing);
 return {x:physical.x+offset[0]*weight,y:physical.y+offset[1]*weight,z:physical.z+offset[2]*weight};
}

// Analytic two-bone solve. The pole is a direction in the SAME local space.
// Keep a valid previous pole in a degeneracy, never replace invalid input with zero.
export function twoBoneIK(origin,target,pole,upper,lower,previousPole=null){
 if(!finite3(origin)||!finite3(target)||!Number.isFinite(upper+lower)||upper<=0||lower<=0)return {valid:false,reason:'invalid-bone'};
 const raw=sub(target,origin),rawLength=length(raw),axis=unit(raw,[0,-1,0]);
 const epsilon=Math.min(1e-5,Math.min(upper,lower)*.001),distance=clamp(rawLength,Math.abs(upper-lower)+epsilon,upper+lower-epsilon);
 let bend=finite3(pole)?sub(pole,axis.map(v=>v*dot(pole,axis))):[0,0,0];
 if(length(bend)<1e-6&&finite3(previousPole))bend=sub(previousPole,axis.map(v=>v*dot(previousPole,axis)));
 if(length(bend)<1e-6){const fallback=Math.abs(axis[2])<.85?[0,0,1]:[1,0,0];bend=sub(fallback,axis.map(v=>v*dot(fallback,axis)));}
 bend=unit(bend,[1,0,0]);
 // Avoid a 180-degree flip at the pole's singularity. A clearly requested
 // opposite pose remains possible on a new action (caller drops history).
 if(finite3(previousPole)&&dot(bend,previousPole)<0&&length(finite3(pole)?sub(pole,axis.map(v=>v*dot(pole,axis))):[0,0,0])<.04)bend=bend.map(v=>-v);
 const along=(upper*upper-lower*lower+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,upper*upper-along*along));
 return {valid:true,joint:add(add(origin,axis,along),bend,height),end:add(origin,axis,distance),pole:bend,residual:Math.abs(rawLength-distance),reachable:rawLength<=upper+lower&&rawLength>=Math.abs(upper-lower)};
}

export const GRAPHICS_PROFILES=Object.freeze({
 low:Object.freeze({name:'low',level:0,maxRatio:1,minRatio:.65,crowd:.56,particles:12,extras:0,dof:false,shadowSize:512,shadowHz:15,detail:.3}),
 standard:Object.freeze({name:'standard',level:1,maxRatio:1.65,minRatio:.75,crowd:1,particles:32,extras:4,dof:false,shadowSize:1024,shadowHz:30,detail:.65}),
 high:Object.freeze({name:'high',level:2,maxRatio:2,minRatio:.8,crowd:1,particles:60,extras:6,dof:true,shadowSize:2048,shadowHz:60,detail:1}),
 ultra:Object.freeze({name:'ultra',level:3,maxRatio:2.5,minRatio:.8,crowd:1,particles:96,extras:7,dof:true,shadowSize:2048,shadowHz:60,detail:1})
});
export const graphicsQuality=value=>Object.hasOwn(GRAPHICS_PROFILES,value)?value:'standard';
export function qualityBudget(value,level=null,online=false){
 const chosen=GRAPHICS_PROFILES[graphicsQuality(value)],n=clamp(Number.isFinite(level)?level:chosen.level,0,Math.min(chosen.level,online?2:3));
 const p=GRAPHICS_PROFILES[['low','standard','high','ultra'][n]];
 return {...p,requested:chosen.name,maxRatio:Math.min(chosen.maxRatio,p.maxRatio,online?1.65:Infinity)};
}
export function advanceQuality(previous,frameMs,value,{online=false,active=true,dpr=1}={}){
 const chosen=GRAPHICS_PROFILES[graphicsQuality(value)],reset=!previous||previous.requested!==chosen.name;
 const state=reset?{requested:chosen.name,level:chosen.level,avg:16.7,slow:0,good:0,ratio:Math.min(dpr,chosen.maxRatio)}:{...previous};
 const b=qualityBudget(chosen.name,state.level,online);state.level=b.level;state.ratio=clamp(state.ratio,Math.min(dpr,b.minRatio),Math.min(dpr,b.maxRatio));
 if(!active||!Number.isFinite(frameMs)||frameMs<=0||frameMs>100)return state;
 const alpha=1-Math.exp(-frameMs/380);state.avg+=(frameMs-state.avg)*alpha;
 const slow=state.avg>(state.level===0?36:23),good=state.avg<17.8;
 if(slow){state.slow+=frameMs;state.good=0;}else if(good){state.good+=frameMs;state.slow=0;}else{state.slow=Math.max(0,state.slow-frameMs);state.good=0;}
 if(state.slow>=1100){state.slow=0;state.level=Math.max(0,state.level-1);const next=qualityBudget(chosen.name,state.level,online);state.ratio=Math.max(Math.min(dpr,next.minRatio),Math.min(next.maxRatio,state.ratio-.14));}
 if(state.good>=5500){state.good=0;state.level=Math.min(chosen.level,online?2:3,state.level+1);state.ratio=Math.min(dpr,qualityBudget(chosen.name,state.level,online).maxRatio,state.ratio+.12);}
 return state;
}

// The existing procedural ground has a low, flat-topped mound, base pads,
// infield turf, dirt, then field turf. This is visual terrain, never a game height.
export function presentationGround(x,z,park={}){
 if(!Number.isFinite(x+z))return null;
 const mound=Math.hypot(x,z-18.4);
 if(Math.abs(x)<.32&&Math.abs(z-18.4)<.08)return .202;
 if(mound<2.7)return .165;
 if(mound<2.98)return .165*(2.98-mound)/.28;
 for(const [bx,bz] of [[19.4,19.4],[0,38.8],[-19.4,19.4]])if(Math.abs(x-bx)+Math.abs(z-bz)<.39)return .15;
 if(Math.abs(x)+Math.abs(z)<.57)return .091;
 if(park.id==='tokyo-dome')return .035;
 if(!park.school&&Math.abs(x)+Math.abs(z-19.4)<15.3&&z>3.5)return .075;
 return Math.abs(x)<25&&z>-3&&z<47?.041:.008;
}
export function venueKind(park={}){
 if(park.custom)return 'custom';
 if(park.id==='tokyo-dome')return 'tokyo-dome';
 if(park.theme==='dome'||park.roofProfile)return 'dome';
 if(park.school)return 'school';
 if(park.customModel||park.faceArt||park.mochi)return 'character';
 if(park.pro)return 'pro-outdoor';
 return 'outdoor';
}

// A support foot keeps its world position for the contact part of a stride.
// The state is scoped by actor/play/identity by the renderer and reset on seek.
export function plantFoot(previous,{world,grounded,time,key,maxTravel=.52}){
 if(!finite3(world)||!Number.isFinite(time))return {valid:false};
 const reset=!previous||previous.key!==key||time<previous.time||time-previous.time>350||length(sub(world,previous.raw||world))>maxTravel*2;
 let anchor=reset||!previous.grounded||!grounded?world.slice():previous.anchor.slice();
 // Release an unreachable anchor rather than stretch a leg or drag the torso.
 const reach=length(sub(world,anchor));if(reach>maxTravel)anchor=world.slice();
 return {valid:true,key,time,grounded,anchor,raw:world.slice(),locked:grounded&&!reset&&!!previous.grounded};
}

export function duskProgress(g){
 if(!g||!Number.isFinite(g.inning)||!Number.isFinite(g.totalInnings))return 0;
 // Only completed half innings advance the target. A one-inning game has
 // one gentle transition; an input, a pause, or replay cannot alter it.
 const complete=(Math.max(1,g.inning)-1)*2+(g.half==='bottom'?1:0),halves=Math.max(4,g.totalInnings*2);
 return clamp((complete-1)/Math.max(4,halves-2),0,1);
}
export function duskStep(previous,g,time){
 const target=duskProgress(g),key=String(g?.inning)+'/'+g?.half,reset=!previous||time<previous.time||previous.owner!==g;
 let s=reset?{owner:g,key,time,value:target,target,start:target,elapsed:0}:{...previous};
 if(!reset&&s.key!==key){s.key=key;s.start=s.value;s.target=target;s.elapsed=0;}
 const dead=!!g&&!g.replayView&&['intro','change','ready','result','cinematic','ended'].includes(g.phase)&&!g.paused;
 const dt=reset?0:clamp(time-s.time,0,80);s.time=time;
 if(dead&&dt>0){s.elapsed+=dt;const p=clamp(s.elapsed/1800,0,1),u=p*p*(3-2*p);s.value=s.start+(s.target-s.start)*u;}
 return s;
}

// Event envelope can be reused by ambience and visual crowd. Only confirmed
// results choose a winner; a live ball increases anticipation on both sides.
export function crowdMoment(g){
 const f=g?.field,side=g?.side==='home'?1:-1,age=Math.max(0,(g?.phaseTime||0)/1000),resolved=!!f?.resolved&&g?.phase!=='play-call'&&g?.phase!=='play-review';
 let state='idle',strength=0,cheering=0;
 if(g?.phase==='play-call'||g?.phase==='play-review')state='review';
 else if(resolved){const hit=['single','double','triple','hr','buntsingle'].includes(f.outcome),out=['groundout','flyout','lineout','forceout','doubleplay','tripleplay'].includes(f.outcome);if(hit||out){state=g.walkoffWin?'walkoff':f.outcome==='hr'?'homer':hit?'hit':'catch';strength=(state==='walkoff'?1:state==='homer'?.95:hit?.65:.55)*Math.exp(-Math.max(0,age-.5)/3);cheering=hit?side:-side;}}
 else if(f&&!f.foul&&g?.phase==='field'){state=f.ball?.z>8?'flight':'contact';strength=(state==='flight'?.52:.30)*clamp(f.elapsed/.18,0,1);}
 else if(g?.bases?.some(Boolean)){state='chance';strength=.18;cheering=side;}
 return {state,strength,side:cheering,x:Number.isFinite(f?.ball?.x)?f.ball.x:0,z:Number.isFinite(f?.ball?.y)?f.ball.y:70,age:Number.isFinite(f?.elapsed)?f.elapsed:age};
}
