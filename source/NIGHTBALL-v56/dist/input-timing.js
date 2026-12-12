/* Wall-clock input -> the pitch the player actually saw. No simulation writes. */
(()=>{
'use strict';
if(globalThis.NightInputTiming)return;
const states=new WeakMap(),LIMIT=24,MAX_GAP=50,MAX_EVENT_AGE=250;
const finite=Number.isFinite;
const now=()=>globalThis.performance?.now?.()??Date.now();
function identity(g){return [g?.pitch,g?.plateAppearanceKey,g?.inning,g?.half,g?.balls,g?.strikes,g?._mirrorPitchSeq,g?._mirrorEpoch];}
const same=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
function eligible(g){return !!g?.qualityMatch&&!g.paused&&!g.startBlocked&&!g.replayView&&!g.spectate&&!g.fastForward&&!g.autoBatting&&!g.defending&&!g.umpireMode;}
function rate(g){return (g.fastForward?4:1)*(g.autoDefense&&g.defending?g.defenseSpeed||1:1);}
function advance(g,start,dt,assist){return globalThis.NightGame?.advancePitchTime?.(start,dt,g.pitch.duration,assist)??start+dt;}
function generation(g){return g?states.get(g)?.generation||0:0;}
function reset(g,reason='reset'){if(g){const previous=states.get(g);states.set(g,{segments:[],key:identity(g),epoch:previous?.epoch,generation:(previous?.generation||0)+1,invalidatedAt:now(),reason});}}
function normalizeEventTime(event,wallNow=now(),timeOrigin=globalThis.performance?.timeOrigin||0){
 const raw=Number(event?.timeStamp);
 if(!finite(raw)||raw<=0)return {time:wallNow,fallback:true,reason:'invalid-stamp'};
 let time=raw;
 if(finite(timeOrigin)&&timeOrigin>0&&Math.abs(raw-timeOrigin-wallNow)<Math.abs(raw-wallNow))time=raw-timeOrigin;
 if(time>wallNow+8)return {time:wallNow,fallback:true,reason:'future-stamp'};
 if(wallNow-time>MAX_EVENT_AGE)return {time:null,reason:'stale-event'};
 return {time:Math.min(time,wallNow),fallback:false,reason:''};
}
function begin(g,wallStart,wallEnd,{blocked=false,epoch}={}){
 if(!g)return null;
 const key=identity(g),active=eligible(g)&&!blocked&&['windup','pitch'].includes(g.phase)&&g.pitch&&!g.pitch.swung;
 let state=states.get(g);
 if(!state||!same(state.key,key)||state.epoch!==epoch){state={segments:[],key,epoch,generation:state?.generation||0};states.set(g,state);}
 if(!active){if(state.active)state.generation++;state.active=false;state.segments.length=0;state.invalidatedAt=wallEnd;state.reason=blocked?'blocked':'inactive';return null;}
 state.active=true;
 const span=Math.max(0,wallEnd-wallStart),clipped=span>MAX_GAP;
 return {key,epoch,pitch:g.pitch,phase:g.phase,sim:g.phaseTime,wallStart:clipped?wallEnd-MAX_GAP:wallStart,wallEnd,clipped,rate:rate(g),assist:!!g.battingAssist&&!g.defending,mirror:!!g.mirror,ptAt:g._ptAt,ptBase:g._ptBase};
}
function end(g,frame){
 if(!g||!frame)return;
 const state=states.get(g);
 if(!state||!same(frame.key,identity(g))||frame.epoch!==state.epoch||!eligible(g)||g.phase!=='pitch'||g.pitch.swung){if(state)state.segments.length=0;return;}
 let start=frame.wallStart,sim=frame.sim;
 if(frame.phase==='windup'){
  start+=(Math.max(0,frame.pitch.windupMs??700)-frame.sim)/frame.rate;sim=0;
  if(start>frame.wallEnd+1e-6)return;
 }
 if(frame.clipped){state.segments.length=0;state.invalidatedAt=frame.wallStart;}
 const predicted=frame.mirror?sim+(frame.wallEnd-start):advance(g,sim,(frame.wallEnd-start)*frame.rate,frame.assist);
 // A mirror correction is a new local anchor, never a license to rewind a call.
 const correction=frame.mirror&&Math.abs(predicted-g.phaseTime)>2;
 if(correction){state.segments.length=0;start=frame.wallEnd;sim=g.phaseTime;state.invalidatedAt=start;}
 const segment={wallStart:start,wallEnd:frame.wallEnd,simStart:sim,simEnd:g.phaseTime,rate:frame.rate,assist:frame.assist,mirror:frame.mirror,ptAt:g._ptAt,ptBase:g._ptBase};
 state.key=identity(g);state.segments.push(segment);if(state.segments.length>LIMIT)state.segments.shift();state.reason='';
}
function input(g,event,{wallNow=now(),timeOrigin=globalThis.performance?.timeOrigin||0,blocked=false,epoch}={}){
 if(!g?.qualityMatch)return undefined;
 const reject=reason=>{const s=states.get(g);if(s)s.reason=reason;return {rejected:true,reason};};
 if(!eligible(g)||blocked||g.phase!=='pitch'||!g.pitch||g.pitch.swung)return reject('inactive');
 const stamp=normalizeEventTime(event,wallNow,timeOrigin);
 if(stamp.time==null)return reject(stamp.reason);
 const state=states.get(g),key=identity(g);
 if(state&&(!same(state.key,key)||state.epoch!==epoch))return reject('new-pitch-or-epoch');
 if(state?.invalidatedAt!=null&&stamp.time<state.invalidatedAt-1e-6)return reject('discontinuity');
 let sim=g.phaseTime,source='current';
 const segments=state?.segments||[],last=segments.at(-1);
 const segment=segments.findLast(s=>stamp.time>=s.wallStart-1e-6&&stamp.time<=s.wallEnd+1e-6);
 if(segment){sim=segment.mirror?segment.simStart+(stamp.time-segment.wallStart):advance(g,segment.simStart,Math.max(0,stamp.time-segment.wallStart)*segment.rate,segment.assist);source='segment';}
 else if(last&&stamp.time>=last.wallEnd&&stamp.time-last.wallEnd<=MAX_GAP){
  sim=last.mirror?Math.min((g._ptBase??last.simEnd)+Math.max(0,stamp.time-(g._ptAt??last.wallEnd)),(g._ptBase??last.simEnd)+5000):advance(g,last.simEnd,(stamp.time-last.wallEnd)*rate(g),!!g.battingAssist);
  source='tail';
 }else if(last&&stamp.time<last.wallStart)return reject('outside-history');
 // Long stalls and unsupported clocks use the current valid simulation time.
 if(!finite(sim)||sim<0||sim>g.pitch.duration*1.24+1e-6)return reject('outside-flight');
 if(state)state.reason=stamp.fallback?stamp.reason:'';
 return {pitch:g.pitch,pitchSeq:g._mirrorPitchSeq,plate:g.plateAppearanceKey,inning:g.inning,half:g.half,balls:g.balls,strikes:g.strikes,phaseTime:sim,source,stampFallback:stamp.fallback};
}
function inspect(g){const s=states.get(g);return s?{segments:s.segments.length,reason:s.reason,last:s.segments.at(-1)&&{...s.segments.at(-1)}}:{segments:0};}
globalThis.NightInputTiming=Object.freeze({begin,end,input,reset,generation,normalizeEventTime,inspect});
})();
