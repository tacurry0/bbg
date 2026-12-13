/* Presentation observations only. Weak keys keep the engine state, network
 * packets, saves and match random stream entirely independent of this journal. */
const observations=new WeakMap();
const point=p=>p&&Number.isFinite(p.x+p.y)?{x:p.x,y:p.y,...(Number.isFinite(p.z)?{z:p.z}:{})}:null;
const pocket=f=>{let p=observations.get(f);if(!p){p={};observations.set(f,p);}return p;};
export function closePlayMode(g){
 if(!g||g.onlineGame||g.mirror||g.realBoard||g.variety||g.derby||g.competition||g.career||g.challenge)return false;
 if(g.replayView&&typeof g.closePlayPresentationEnabled==='boolean')return g.closePlayPresentationEnabled;
 return typeof g.qualityMatch==='boolean'?g.qualityMatch:g.regularPlay===true;
}
export const closePlayEnabled=g=>closePlayMode(g)&&!g.field?.pitchLoose&&!g.field?.foul;
export function noteClosePlay(f,kind,data,gameTime){
 if(!f||!data)return;
 const state=pocket(f);
 if(kind==='pickup'){
  const [receiver,type]=data;
  state.pickup={receiver,time:f.elapsed,type,point:point(f.ball)};
 }else if(kind==='receive'){
  const [th,base,caught,onBag,r]=data;
  const from=point(th.from),to=point(f.ball)||point(th.to);
  if(!from||!to)return;
  const arrival=f.elapsed-Math.max(0,th.t-th.duration);
  state.reception={from,to,gameTime,base:base>=1&&base<=4?base:null,receiver:th.receiver,fromIndex:th.fromIndex,
   runnerId:r?.id??th.runnerId??null,throwStyle:th.throwStyle||'overhand',throwArc:th.throwArc,
   arrival,caught:!!caught,onBag:!!onBag,touch:r?.touchedAt?.[base]??null};
 }else if(kind==='contact'){
  const [base,time,touch,type,r,receiver]=data;
  if(!Number.isFinite(time)||!Number.isInteger(base)||base<1||base>4||!r)return;
  state.contact={base,time,gameTime,touch:Number.isFinite(touch)?touch:null,type,runnerId:r.id,receiver,
   runnerPoint:point(r)};
 }
}
export const closeReception=f=>f?.closeVisual?.reception??(f&&observations.get(f)?.reception)??null;
export const closePickup=f=>f?.closeVisual?.pickup??(f&&observations.get(f)?.pickup)??null;
export const closeContact=f=>f?.closeVisual?.contact??(f&&observations.get(f)?.contact)??null;
export const closeFrame=f=>f?.closeVisual??(f&&observations.get(f))??null;
// Do not copy camera, actors, WebGL resources or future observations into play snapshots.
export function closePresentationClock(g,elapsed){
 // Replay uses the recorder's play clock, not current game or wall time.
 if(g.replayView||!['play-call','play-review','result'].includes(g.phase))return elapsed;
 const f=g.field,contact=closeContact(f),receive=closeReception(f),event=contact&&contact.time>=(receive?.arrival??-Infinity)?contact:receive;
 const at=event?.time??event?.arrival;
 if(!Number.isFinite(at+event?.gameTime+g.time)||Math.abs(f.elapsed-at)>.37)return elapsed;
 return Math.max(elapsed,at+Math.min(.48,Math.max(0,g.time-event.gameTime)/1000));
}
export const closeFrameKey=f=>{
 const p=closeFrame(f);return p?[p.pickup?.time,p.reception?.arrival,p.contact?.time,p.contact?.base].join('/'):'';
};
export const throwKey=t=>t?[t.fromIndex,t.receiver,t.base,t.runnerId,t.throwStyle,t.duration,t.release,t.from?.x,t.from?.y,t.to?.x,t.to?.y].join('/'):'';
export function interpolateCloseThrow(a,b,u){
 if(!a||!b||!Number.isFinite(a.t+b.t)||b.t<a.t||throwKey(a)!==throwKey(b))return a;
 return {...a,t:a.t+(b.t-a.t)*u};
}
// game.js is a legacy script and can run in a headless VM without this module.
// The live UI registers the observer without making it a dependency of play.
globalThis.NightClosePlayObserver=noteClosePlay;
