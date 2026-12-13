// Local-pose tracks only. Game timestamps, controllers and field coordinates are read-only.
import {clips} from './motion-library.js?v=391';
import {humanRig,visualSeed} from './visual-foundation.js?v=383';
import {Vector3} from './vendor/three.module.min.js';
const slots=new Map(),index=new Map();
for(const c of clips){
 const slot=c.family+'/'+c.base;if(!slots.has(slot))slots.set(slot,[]);
 slots.get(slot).push(c);index.set(c.id,c);
}
const sat=x=>Math.min(1,Math.max(0,x)), ease=x=>{x=sat(x);return x*x*(3-2*x);};
const axis=new Vector3(),offset=new Vector3(),v=new Float64Array(16);
export function bindMotion(a,profile){
 a.motionPreference=profile?.motionIds;
 a.motionDominant=profile?.throwHand||profile?.hand;
 a.motionPosition=profile?.pos||profile?.position;
}
export function chooseMotion(a,family,base='any'){
 const slot=family+'/'+base,bank=slots.get(slot);if(!bank)return;
 const directed=index.get(a.motionPreviewId)||index.get(a.motionPreference?.[family]);
 if(directed?.family===family&&directed.base===base)return directed;
 const key=String(a.profileId??a.styleProfile??a.no);
 if(a.motionOwner!==key){a.motionOwner=key;a.motionSlots=Object.create(null);}
 return a.motionSlots[slot]??=bank[visualSeed('nightball.motion.391/'+slot+'/'+key)%bank.length];
}
// The scratch vector is consumed synchronously; it never belongs to an actor or a replay.
function sample(a,c,t){
 const paths=c.frames;t=sat(t);a.motionSample=c.id;let n=1;
 while(n<paths.length-1&&t>paths[n][0])n++;
 const l=paths[n-1],r=paths[n],w=ease((t-l[0])/(r[0]-l[0]));
 for(let k=1;k<l.length;k++)v[k-1]=(l[k]+(r[k]-l[k])*w)*.01;
}
function arm(r,a,i){
 const elbow=r.poseArm(a,i,[i?.245:-.245,.94,0],a.hands[i].position.toArray());
 if(a.role==='batter'&&a.elbowGuard&&i===(a.batHand==='L'?1:0))a.elbowGuard.position.set(elbow[0],elbow[1],elbow[2]+.03);
}
function leg(r,a,i){
 const b=a.feet[i].position;r.poseLeg(a,i,[i?.15:-.15,.46,0],[b.x,b.y+.035,b.z]);
}
// Fit the bat as a rigid whole to the intersection of both shoulder reach spheres.
// Never route official contact, a bunt or a broken bat through this helper.
function grip(r,a,front){
 const b=a.bat;axis.set(0,1,0).applyQuaternion(b.quaternion);
 for(let pass=0;pass<2;pass++)for(let i=0;i<2;i++){
  offset.copy(b.position).addScaledVector(axis,i===front?.015:-.135);offset.x-=i?.245:-.245;
  offset.y-=.94;const len=offset.length();if(len>.651)b.position.addScaledVector(offset,(.651-len)/len);
 }
 for(let i=0;i<2;i++){a.hands[i].position.copy(b.position).addScaledVector(axis,i===front?.015:-.135);arm(r,a,i);}
}
function pitch(r,a,pose){
 const c=chooseMotion(a,'pitch',a.pitchForm);if(!c)return;
 const side=a.throwHand==='L'?-1:1,j=side===1?1:0,i=1-j;
 const q=a.deliveryLeg??(a.fromSet?.42:1),after=a.releaseProgress!=null;
 const w=after?ease(a.releaseProgress/.18)*(1-ease((a.releaseProgress-.42)/.5)):(1-ease((pose-.67)/.26))*(a.fromSet?.56:1);
 if(w<=0)return;
 sample(a,c,pose);
 if(after)for(let n=0;n<9;n++)v[n]=c.finish[n]*.01;
 const roll=v[after?6:7]*side*w,yaw=v[after?7:8]*side*w;
 a.body.rotation.y+=yaw;a._hipYaw+=yaw*.87+.13*yaw*(1-ease(pose/.16));a.body.rotation.z+=roll;a.body.rotation.x+=v[after?8:9]*w;
 if(!after){
  const foot=a.feet[i].position;const off=ease((pose-.09)/.15)*(1-ease((pose-.51)/.2))*q;
  foot.y=Math.max(.12,foot.y+v[6]*off);foot.x-=side*v[11]*off;
  a.body.position.y-=v[10]*w;
  leg(r,a,i);
 }
 for(const k of [i,j]){
  const n=k===i?0:3,h=a.hands[k].position;
  h.lerp(offset.set((k===i?-side:side)*v[n],v[n+1],v[n+2]),w);arm(r,a,k);
 }
}
function bat(r,a,pose,time){
 if(a.bunting||r._renderGame?.field?.brokenBat)return;
 const c=chooseMotion(a,'bat',a.batForm);if(!c)return;
 const side=a.batHand==='L'?-1:1,front=side===1?0:1,u=sat(pose*2),swing=a.swingActive||u>0;
 const after=swing&&u>.50, w=!swing?1:after?ease((u-.50)/.45):1-ease(u/.20);
 if(w<=0)return;
 const clock=sat(a.pitchProgress??0);sample(a,c,clock);
 if(after)for(let n=0;n<9;n++)v[n]=c.finish[n]*.01;
 const wag=swing?0:Math.sin(time*.005)*(1-ease(clock/.4));
 a.bat.position.y+=v[0]*w;a.bat.position.z+=v[3]*w;
 a.bat.rotation.z+=side*(v[1]+v[2]*.37*wag)*w;a.bat.rotation.x+=(v[2]-v[1]*.28*wag)*w;
 a.body.position.y-=v[4]*w;a.body.rotation.x+=v[8]*w;
 a.body.rotation.y+=side*v[5]*w;a._hipYaw+=side*v[5]*w;
 const f=a.feet[front].position;
 if(!after){
  f.x-=side*v[6]*w;
  f.y=Math.max(.12,f.y+v[7]*w*ease(clock/.35));
  leg(r,a,front);
 }
 grip(r,a,front);
}
export function actorMotion(r,a,pose,time){
 const g=r._renderGame;a.motionSample=null;
 if(!g?.regularPlay||!humanRig(a))return;
 const phase=g.phase;
 if(a.role==='fielder'&&!a._running&&['aim','windup','pitch'].includes(phase))ready(r,g,a);
 if(a.role==='pitcher'&&['aim','windup','pitch','miss'].includes(phase))pitch(r,a,pose);
 if(a.role==='batter'&&['aim','windup','pitch','miss','field'].includes(phase))bat(r,a,pose,time);
}

// Generic pair of absolute hand targets. G/H refer to the non-dominant/dominant side.
function pair(r,a,c,t,side,w){
 sample(a,c,t);const i=side===1?0:1;
 for(let k=0;k<2;k++){
  const n=k===i?0:3;a.hands[k].position.lerp(offset.set((k===i?-side:side)*v[n],v[n+1],v[n+2]),w);arm(r,a,k);
 }
 a.body.rotation.x+=(v[6]-a.body.rotation.x)*w;
 a.head.rotation.y+=(side*v[7]-a.head.rotation.y)*w;
 a.head.rotation.x+=(v[8]-a.head.rotation.x)*w;
 a.body.rotation.y+=(side*v[9]-a.body.rotation.y)*w;
 a.body.position.y-=(v[10]+a.body.position.y)*w;
}
function batGesture(r,a,c,t){
 const side=a.batHand==='L'?-1:1,front=side>0?0:1;
 sample(a,c,t);
 a.bat.position.x+=side*v[4];a.bat.position.y+=v[0];a.bat.position.z+=v[3];
 a.bat.rotation.z+=side*v[1];a.bat.rotation.x+=v[2];
 a.body.rotation.x+=v[5];a.head.rotation.y+=side*v[6];a.head.rotation.x+=v[7];a.body.rotation.y+=side*v[8];a.body.position.y-=v[9];
 const b=a.feet[front].position;b.y+=v[11];b.z+=v[10]*ease(v[11]/.045);leg(r,a,front);
 grip(r,a,front);
}
// Called inside the existing idle function, after the fatigue and breathing layers.
// Rear arm, both mobile hands, and cue timing are local; controllers are not touched.
export function idleMotion(r,g,a,f){
 if(!g?.regularPlay||!humanRig(a)||g.phase!=='aim'||a.bunting||g.phaseTime>=840)return;
 const c=chooseMotion(a,f);if(!c)return;
 const t=sat(g.phaseTime/840);
 if(f==='entry'){batGesture(r,a,c,t);return;}
 pair(r,a,c,t,a.throwHand==='L'?-1:1,ease(t/.26)*ease((1-t)/.28)*(a.fromSet?.62:1));
}
function ready(r,g,a){
 const c=chooseMotion(a,'ready');if(!c)return;
 const t=g.phase==='aim'?0:g.phase==='windup'?sat(g.phaseTime/(g.pitch?.windupMs||700)):1;
 const w=g.phase==='pitch'?1-ease(((g.pitch?.progress||0)-.64)/.36):1;
 const glove=a.glove.parent===a.hands[1]?-1:1;
 pair(r,a,c,t,glove,w);
 const outfield=/^(?:LF|CF|RF|OF)$/.test(a.motionPosition);
 const corner=/^(?:1B|3B)$/.test(a.motionPosition);
 a.body.rotation.x+=w*(outfield?-.046:corner?.046:0);a.body.position.y+=w*(outfield?.013:corner?-.009:0);
 for(let k=0;k<2;k++){a.feet[k].position.x=(k?1:-1)*c.width*.01;leg(r,a,k);}
}
export function runMotion(r,a,m,elapsed,homeRun){
 if(!r._renderGame?.regularPlay||!a._running||!humanRig(a)||homeRun||m.slide||m.readingFly||m.needsTag||m.taggedAt!=null||m.runTurn&&elapsed-m.runTurn.time<.24)return;
 const c=chooseMotion(a,'run');if(!c)return;
 const phase=((a._gaitPhase/(2*Math.PI))%1+1)%1;
 sample(a,c,phase);
 const s=Math.sin(phase*2*Math.PI),w=Math.abs(s);
 const turn=Number.isFinite(m.progress)?Math.max(0,1-Math.abs(m.progress-Math.round(m.progress))/.20):0;
 a.body.rotation.x=v[6];a.body.rotation.y=v[7]*s;a.body.rotation.z=.062*s+v[9]*turn;a.body.position.y-=v[8]*w;
 for(let k=0;k<2;k++){
  const sign=k?1:-1,q=(1-sign*s)*.5;
  a.hands[k].position.set(sign*(v[3]+(v[0]-v[3])*q),v[4]+(v[1]-v[4])*q,v[5]+(v[2]-v[5])*q);arm(r,a,k);
  if(!a._footGrounded[k]){
   const foot=a.feet[k].position;foot.y+=v[10]*ease((foot.y-.12)/.13);leg(r,a,k);
  }
 }
}
const fallenBat=new Vector3(),upBat=new Vector3(0,1,0);
// Existing cinematic runner already owns a normally hidden bat. A single hand
// holds it up to the clip marker, then it settles on the infield behind him.
// Use the shot's diagonal travel directly; there is no persistent thrown object.
function homerBat(a,c,t,side){
 const [release,angle,spacing]=c.finish,b=a.bat,hand=a.hands[side===1?1:0].position;
 if(!b.visible){a._batPresentation=[];b.visible=true;}
 const drop=ease((t-release)/.25),yaw=side*angle*.01;
 b.rotation.set(.15,-side*.16,yaw);b.position.copy(hand).addScaledVector(axis.set(0,1,0).applyQuaternion(b.quaternion),.135);
 if(drop>0){
  const travel=Math.SQRT2*(a.root.position.x-1)/a.root.scale.z;
  a.body.updateMatrix();fallenBat.set(side*spacing*.01,(.17-a.root.position.y)/a.root.scale.y,1.3-travel).sub(a.body.position);
  fallenBat.applyQuaternion(b.quaternion.copy(a.body.quaternion).invert()).divide(a.body.scale);
  b.position.lerp(fallenBat,drop);
  axis.set(-side,.0,.12).applyQuaternion(b.quaternion).divide(a.body.scale).normalize();
  offset.set(0,1,0);b.rotation.set(.15,-side*.16,yaw);offset.applyQuaternion(b.quaternion);
  axis.lerpVectors(offset,axis,drop).normalize();b.quaternion.setFromUnitVectors(upBat,axis);
 }
}
export function eventMotion(r,a,f,t){
 const g=r._renderGame;
 if(!g?.regularPlay||!humanRig(a)||g.broadcastCut?.preview||g.phase==='intro')return;
 if(f==='homer'&&!(g.phase==='cinematic'&&g.broadcastCut?.kind==='homer'&&g.field?.resolved&&g.field.outcome==='hr'))return;
 if(f==='strikeout'&&!((g.phase==='cinematic'&&g.broadcastCut?.kind==='strikeout')||(g.phase==='result'&&g.pitch?.strikeCelebration)))return;
 const c=chooseMotion(a,f);if(!c)return;
 t=sat(t);
 if(f==='strikeout'){
  if(a.bunting)return;
  batGesture(r,a,c,t);a._faceMood=-Math.sin(Math.PI*t);return;
 }
 const hero=f==='homer',side=(hero?a.batHand:a.motionDominant)==='L'?-1:1;
 const w=ease(t/.20)*ease((1-t)/.22);
 pair(r,a,c,t,side,hero?1-ease((t-.66)/.32):w);
 if(hero)homerBat(a,c,t,side);
 a._faceMood=w;
}
