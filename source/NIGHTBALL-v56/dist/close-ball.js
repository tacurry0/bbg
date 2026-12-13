import {closeReception,closePickup} from './close-play-state.js?v=393';
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
const fixed=(p,y=p?.z)=>p&&Number.isFinite(p.x+p.y+y)?[p.x,y+.08,p.y]:null;
const grip=(actor,hand)=>({kind:'grip',actor,hand});
/** Visual ownership and transfer are driven only by the field clock. The
 * renderer evaluates two anchors on the SAME actor; there is only one ball. */
export function closeBallPlan(field,elapsed,actors,override){
 const th=field.throw,m=field.manual,receipt=closeReception(field),pick=closePickup(field);
 if(th){
  const release=th.release||0,offset=th.t-release;
  if(offset<0&&Number.isInteger(th.fromIndex)&&actors[th.fromIndex]?.hands?.length===2){
   const index=th.fromIndex,actor=actors[index],hand=actor._closeThrowHand==='L'?0:1;
   const exchange=smooth((th.t-Math.min(.075,release*.16))/Math.max(.001,Math.min(.19,release*.52)));
   const align=smooth((offset+.030)/.030);
   return {a:grip(index,1-hand),b:grip(index,hand),mix:exchange,endpoint:fixed(th.from,1.65),align};
  }
  if(offset<.018&&offset>=0)return null; // real trajectory is authoritative as soon as released
  if(th.t>=th.duration&&receipt?.receiver===th.receiver&&receipt.fromIndex===th.fromIndex&&!receipt.caught&&Math.abs(elapsed-receipt.arrival)<.25)return null;
 }
 let index=m?.secured&&!th?m.holder:null;
 // Non-manual plays retain the completed throw in the engine. The observed
 // reception establishes possession; the existing physics is not changed.
 if(th&&th.t>=th.duration&&receipt?.caught&&Math.abs(elapsed-receipt.arrival)<.5)index=receipt.receiver;
 if(index==null&&override&&(!th||th.t>=th.duration))index=override.holderIndex;
 if(!Number.isInteger(index)||!actors[index]?.hands?.length||th&&th.t<th.duration)return null;
 const hand=override?.holderIndex===index?override.hand:actors[index]._closeThrowHand==='L'?1:0;
 const picked=pick?.receiver===index&&pick.time<=elapsed+1e-7?pick:null;
 const received=receipt?.caught&&receipt.receiver===index&&receipt.arrival<=elapsed+1e-7?receipt:null;
 const stamp=received&&(!picked||received.arrival>=picked.time)?received:picked;
 const source=stamp?.to||stamp?.point;
 const age=elapsed-(stamp?.arrival??stamp?.time??-1);
 // Retain the actual arrival point at t=0; visually settle it in the pocket
 // during the receive motion. A miss never yields the receiver's glove.
 return {a:grip(index,hand),endpoint:fixed(source),align:age>=-1e-7?1-smooth(age/(stamp===received?.030:.040)):0};
}
