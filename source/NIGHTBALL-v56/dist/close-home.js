import {closeContact,closePickup,closeReception} from './close-play-state.js?v=393';

// All targets here are scene-local (field X, height, field Y). The enclosing
// scene already mirrors Z. Positions are solved from this frame, not a previous
// render, so the same code also runs on a scrubbed recording.
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const angle=(a,b,t)=>a+t*Math.atan2(Math.sin(b-a),Math.cos(b-a));
const face=(p,q)=>Math.atan2(q.x-p.x,q.y-p.y);
const distance=(p,q)=>Math.hypot(q.x-p.x,q.y-p.y);
const side=a=>(a._closeThrowHand??a.throwHand)==='L'?-1:1;
const valid=a=>a&&!a.simpleVariety&&a.hands?.length===2&&a.feet?.length===2;
const sole=a=>a.mascotRig?.foot?.[1]??(a.isMomonga?.12:a.isMochi?.145:.12);
const thirdLine=Math.SQRT1_2;

function place(a,x,z,yaw,hop=0){
 a.root.position.set(x,hop,z);a.root.rotation.y=yaw;
 a.shadow.position.x=x;a.shadow.position.z=z;
 a._airborne=hop>.002;a._closeFootLock=2;a._running=false;a._hipYaw=0;
}
function stance(v,a,pitch,twist,bank,drop,kind){
 a.body.rotation.set(pitch,twist,bank);
 if(kind)v.actionPivot(a,kind,drop);
 else{a._surfacePose=null;a.body.position.set(0,-drop,0);}
 a.head.rotation.set(-pitch*.60,-twist*.68,-bank*.50);
}
function shoe(v,a,i,x,y,z,roll=0){
 a.feet[i].position.set(x,sole(a)+y,z);a.feet[i].rotation.x=roll;
 v.poseLeg(a,i,[i?.15:-.15,.46,0],[x,sole(a)+y+.035,z]);
}
// Target in ROOT space. The human solver enforces both segment lengths; a
// mascot needs its own reach limit since its arms are short rounded sleeves.
function reach(v,a,i,x,y,z,pitch=0,turn=0){
 const h=a.hands[i],sign=i?1:-1;
 h.position.set(x,y,z).sub(a.body.position).applyQuaternion(a.body.quaternion.clone().invert()).divide(a.body.scale);
 if(a.isMochi){
  const arm=a.mascotRig?.arm,hx=sign*(arm?.[0]??(a.isMomonga?.44:a.isMie?.31:.42)),hy=arm?.[1]??(a.isMomonga?.56:a.isMie?.61:.66);
  const hz=h.position.z>.25?(arm?.18:a.isMomonga?.23:.26):(arm?.025:a.isMomonga?.06:.04);
  const d=Math.hypot(h.position.x-hx,h.position.y-hy,h.position.z-hz),w=Math.min(1,.43/Math.max(.001,d));
  h.position.set(mix(hx,h.position.x,w),mix(hy,h.position.y,w),mix(hz,h.position.z,w));
 }
 v.poseArm(a,i,[sign*.245,.94,0],h.position.toArray());
 h.rotation.set(pitch,turn,0);
}
function local(a,x,y,z){
 const p=a.root.position,s=Math.sin(a.root.rotation.y),c=Math.cos(a.root.rotation.y);
 return [((x-p.x)*c-(z-p.z)*s)/a.root.scale.x,(y-p.y)/a.root.scale.y,((x-p.x)*s+(z-p.z)*c)/a.root.scale.z];
}
function fieldFoot(v,a,i,x,z,lift=0){
 const q=local(a,x,0,z);shoe(v,a,i,q[0],lift,q[2]);
}
function nextBase(g,base){
 return Number.isInteger(base)?(g.baseCoords||globalThis.NightGame?.BASES)?.[base]:null;
}

function gather(v,g,a,p,point,age){
 const s=side(a),arm=s>0?1:0,glove=1-arm;
 const dist=distance(p,point),near=age<0?ease((3.3-dist)/1.9):1,up=ease(age/.23);
 const dir=face(p,point),toward=nextBase(g,g.field.manual?.defenseTarget);
 const facing=angle(dir,toward?face(p,toward):Math.atan2(-p.x,-p.y),ease((age-.025)/.27));
 const scoop=near*(1-up);
 if(age<0){
  // Keep the original gait and ground solver through the last running step.
  a.root.rotation.y=angle(Math.atan2(p.moveX||0,p.moveY||-1),dir,near);
 }else{
  place(a,p.x,p.y,facing);
  shoe(v,a,glove,-s*.21,.085*Math.sin(Math.PI*up),.18-.11*up);
  shoe(v,a,arm,s*.22,0,-.06+.13*up);
 }
 const q=local(a,point.x,Math.max(.33,point.z+.08),point.y);
 const bend=a.isMochi?.42:.79;
 stance(v,a,.055+bend*scoop,-s*.25*Math.sin(up*Math.PI),s*.13*scoop,(a.isMochi?.08:.20)*scoop,scoop>.018?'pickup':null);
 a.head.rotation.x+=.33*scoop;
 const high=a.isMochi?.67:.84;
 reach(v,a,glove,mix(-s*.12,q[0],scoop),mix(high,q[1],scoop),mix(.36,Math.min(.71,q[2]),scoop),-.28*scoop);
 reach(v,a,arm,s*(.12+.24*scoop),high-.01-.28*scoop,.31+.05*scoop);
}

// Open toward the confirmed throw lane, bring the hands together while the
// ball changes custody, then plant across the body and follow through.
function send(v,a,th){
 const s=side(a),arm=s>0?1:0,glove=1-arm,rel=th.release||0,after=th.t-rel;
 const u=sat(th.t/Math.max(rel,.001)),load=ease(u/.24),cock=ease((u-.43)/.27),snap=ease((u-.7)/.30);
 const follow=ease(after/.155),recover=ease((after-.16)/.25),drive=1-recover;
 const crow=th.throwStyle==='crow-hop'||th.throwStyle==='bounce',sidearm=th.throwStyle==='sidearm',compact=rel<.2;
 const step=ease((u-.27)/.5),weight=Math.sin(step*Math.PI),back=cock-snap;
 const yaw=face(th.from,th.to),sin=Math.sin(yaw),cos=Math.cos(yaw),scale=a.root.scale.x;
 // A half-step behind the origin lets the throwing hand actually pass through
 // the prescribed release point instead of dragging the ball back to the hip.
 const rx=s*(a.isMochi?.27:.185),rz=a.isMochi?.35:.33;
 const along=(rz*step-.21*follow)*drive,across=rx*step*drive;
 const drift=after>0?.055*Math.sin(Math.PI*follow):0;
 place(a,th.from.x-scale*(sin*along+cos*across),th.from.y-scale*(cos*along-sin*across),yaw,(crow?.135:0)*weight);
 stance(v,a,.045+.18*follow*drive-.13*back,s*(.49*(load-snap)-.36*follow)*drive,-s*(sidearm?.20:.08)*back,.065*weight+.05*follow*drive);
 const fy=a.isMochi?.67:.84,high=a.isMochi?.90:sidearm?.89:compact?1.125:1.27;
 const releaseY=1.73/a.root.scale.y;
 const lead=step*drive,tail=Math.sin(Math.PI*follow);
 shoe(v,a,glove,-s*.20,(crow?.11:.055)*weight,.07+.24*lead-.20*follow*drive);
 shoe(v,a,arm,s*.20,.13*tail,.07-.21*lead+.17*follow*drive,-.32*tail);
 reach(v,a,glove,-s*(.12-.064*load+.21*cock),fy+.04*load-.22*snap,.36+.02*load-.18*snap,.10*load);
 const x=mix(.12-.06*load,(sidearm?.58:.43),cock),y=mix(fy-.01+.05*load,high,cock),z=mix(.31+.05*load,compact?.03:-.14,cock);
 reach(v,a,arm,mix(mix(mix(s*x,rx,snap),-s*.23,follow),s*.30,recover),mix(mix(mix(y,releaseY,snap),.56,follow),.63,recover),mix(mix(mix(z,rz,snap),.57,follow),.20,recover));
 a.head.rotation.y*=.55;a.head.rotation.x-=drift;
}

function relay(v,g,a,p,th,age){
 const s=side(a),arm=s>0?1:0,glove=1-arm,dist=distance(p,th.to);
 const ready=ease((age+.48)/.38)*ease((1.6-dist)/1.25);
 if(ready<=0||age>0&&!th.caught||p.running&&dist>.40)return;
 const from=face(th.to,th.from),next=nextBase(g,g.field.manual?.defenseTarget??th.continueBase);
 const yaw=angle(from,next?face(p,next):from,ease((age+.11)/.31));
 const pull=ease(age/.17),set=ready*(1-pull),c=Math.cos(from),n=Math.sin(from),sx=s*.41,sz=-.82;
 place(a,p.x+(c*sx+n*sz)*set,p.y+(-n*sx+c*sz)*set,yaw);
 stance(v,a,.09-.15*Math.sin(Math.PI*pull),-s*.16*set,0,.07*set);
 a.head.rotation.y=angle(yaw,from,set)-yaw;
 a.head.rotation.x=-Math.atan2(g.field.ball.z-1.65,Math.max(2,distance(g.field.ball,p)))*set;
 shoe(v,a,glove,-s*.21,0,.105);shoe(v,a,arm,s*.215,.085*Math.sin(Math.PI*pull),.07-.20*set);
 const q=local(a,th.to.x,(th.to.z??1.65)+.08,th.to.y),high=a.isMochi?.67:.84;
 reach(v,a,glove,mix(-s*.12,q[0],set),mix(high,q[1],set),mix(.36,q[2],set),-.22*set);
 reach(v,a,arm,s*(.12+.22*set),high-.01-.20*set,.31-.11*set);
}

const nextEdge=v=>(v.homePlate?.scale?.x??2.2)*.25;
function approach(v,a,r,th){
 if(!r.running||r.command!==4||r.lastRunDirection<0||r.progress<3.70||!th||th.runnerId!==r.id)return;
 // The game moves the runner reference to the bag, not the hips. Distribute
 // the registration offset across the approach rather than skating backwards
 // during the dive. Only an actual r.slide may lower the runner or extend an arm.
 const d=Math.hypot(r.x,r.y),remaining=th.duration-th.t;
 const contested=1-ease((Math.abs(d/Math.max(1,r.speed)-remaining)-.45)/.22);
 const offset=(nextEdge(v)+(a.motionStyle?.slide==='head'?.47:.40)*thirdLine)*ease((6.6-d)/3.8)*contested;
 a.root.position.x-=offset;a.root.position.z+=offset;
 a.shadow.position.x=a.root.position.x;a.shadow.position.z=a.root.position.z;
}
function slide(v,a,r,contact,t){
 const age=t-r.slide.time,tagged=contact?.runnerId===r.id&&contact.base===4?contact:null;
 const crossed=tagged?tagged.touch!=null&&tagged.touch<=tagged.time:r.touchedAt?.[4]!=null;
 const mark=tagged?.time??r.taggedAt??r.touchedAt?.[4],after=mark!=null?t-mark:-1;
 if(age<0||r.slide.returning||r.lastRunDirection<0&&!tagged)return;
 // During play-call the legacy field clock is frozen. Do not let that clock
 // revive the original slide on top of the catcher when our hold expires.
 if(after>.44||age>.96){
  if(after>.44&&(tagged||r.out||r.scored))a.root.visible=a.shadow.visible=false;
  return;
 }
 // A reviewed play can change r.out or delete a touch. Keep the pose based on
 // the observed runner point and the original clock, not either umpire call.
 const pt=tagged?.runnerPoint??r;
 const coast=crossed?.53*ease((t-(tagged?.touch??r.touchedAt[4]))/.24):0;
 const settle=ease((after-.155)/.24),head=a.motionStyle?.slide==='head',small=a.isMochi;
 const drop=ease(age/.195),extend=sat(age/.265),tip=head?a.hands[0]:a.feet[0];
 place(a,pt.x,pt.y,3*Math.PI/4);
 a.root.visible=a.shadow.visible=true;
 stance(v,a,(head?(small?.90:1.26):(small?-.66:-1.04))*drop*(1-.21*settle),.06*drop,(head?.065:-.14)*drop+.12*settle,(small?.08:head?.16:.205)*drop,'slide');
 a.head.rotation.x*=.50;
 if(head){
  shoe(v,a,0,-.13,.045*drop,.075-.50*drop,-.045*drop);
  shoe(v,a,1,.16,.13*drop,.075-.42*drop,-.053*drop);
  reach(v,a,0,-.19+.085*extend,.68-.545*drop,.21+(small?.46:.79)*extend,-a.body.rotation.x);
  reach(v,a,1,.25+.14*drop,.73-.52*drop+.07*settle,.08+.54*extend);
 }else{
  shoe(v,a,0,-.105,.006*drop,.10+.445*extend,.04*drop);
  shoe(v,a,1,.18+.09*drop,.116*drop,.05+.128*extend,-.035*drop);
  reach(v,a,0,-.28-.09*drop,.74-.47*drop,.10-.53*drop);
  reach(v,a,1,.28+.13*drop,.78-.21*drop+.07*settle,.13-.18*drop);
 }
 const q=tip.position.clone();
 if(head)q.multiply(a.body.scale).applyQuaternion(a.body.quaternion).add(a.body.position);
 // Register the front of the shoe / leading fingers against the corner of
 // the visible 2.2x plate. Never teleport the runner's centre onto the dish.
 const reachX=q.x*a.root.scale.x,reachZ=q.z*a.root.scale.z;
 const edge=nextEdge(v),front=head?.015:.20;
 const back=edge/thirdLine+reachZ+front-coast;
 a.root.position.x+=thirdLine*(reachX*extend-back);a.root.position.z+=thirdLine*(reachX*extend+back);
 a.shadow.position.x=a.root.position.x;a.shadow.position.z=a.root.position.z;
 const ankle=head?.12:.20;
 return {x:pt.x-edge-(ankle-coast)*thirdLine,y:pt.y+edge+(ankle-coast)*thirdLine,h:Math.max(.49,q.y*a.root.scale.y+.33),head};
}

function home(v,g,a,p,th,age,c,r,target,t){
 const s=side(a),arm=s>0?1:0,glove=1-arm,dist=distance(p,th.to);
 if(dist>1.55||p.running&&dist>.55||age<-.55)return;
 const ready=ease((age+.55)/.30),caught=age>=0&&th.caught;
 const onBase=age>=0?th.onBag:Math.hypot(p.x,p.y)<=.48;
 const chain=r&&r.start===3&&!g.field.manual?.fly&&g.field.manual?.initialBases?.slice(0,3).every(Boolean)&&!g.field.runners.some(b=>b.start<3&&b.out);
 const force=(c?c.type==='force':chain)&&onBase;
 const miss=age>=0&&!th.caught;
 const close=r&&Math.hypot(r.x,r.y)<1.60&&(r.lastRunDirection??1)>=0;
 const tag=caught&&r&&!force&&(c?.type==='tag'||close&&!r.needsTag&&(r.command===4||r.target===4||r.scored));
 const sweep=tag?ease(age/.105)*(1-ease(((c?t-c.time:age)-.255)/.24)):0;
 const easeOff=miss?ease(age/.20):0;
 const take=ready*(1-easeOff),set=onBase?take:0;
 const incoming=face(th.to,th.from),open=angle(incoming,-1.04,.62);
 const yaw=angle(incoming,open,set);
 const aim=target??(r&&{x:r.x,y:r.y,h:.79});
 const step=aim?Math.min(.72,Math.max(0,-aim.x*.60))*sweep:0;
 // Open the running lane. On a force the inside sole, not the glove, stays
 // on the plate. A missed or off-line throw never grants a false plant.
 place(a,p.x+.99*set-step,p.y+.45*set+.20*sweep,yaw);
 stance(v,a,(a.isMochi?.12:.21)*take+(a.isMochi?.22:.34)*sweep,s*(.18*take-.34*sweep),s*.11*sweep,(a.isMochi?.065:.125)*take+(a.isMochi?.04:.145)*sweep,'tag');
 const ball=g.field.ball,depth=Math.max(.75,distance(ball,p));
 a.head.rotation.x+=age<0?-Math.atan2(ball.z-1.7,depth)*.55:.29*sweep;
 a.head.rotation.y+=angle(yaw,incoming,(1-sweep)*.72)-yaw;
 if(onBase){
  fieldFoot(v,a,0,p.x+(force?.24:.79)*set,p.y+(force?.14:-.07)*set);
  fieldFoot(v,a,1,p.x+1.03*set-step*1.55,p.y+1.03*set,.06*Math.sin(sweep*Math.PI));
 }else{
  shoe(v,a,0,-.23,0,.15);shoe(v,a,1,.25,0,-.06);
 }
 // stepReturn's endpoint is 1.65 m even after a hop. Track the low approach
 // but do not grab a ball still in flight, or follow a long arc overhead.
 const incomingY=age<0&&th.throwStyle==='bounce'?Math.min(1.73,Math.max(.62,ball.z+.08)):1.73;
 const high=(th.to.z??1.65)+.08;
 const h=age<0?mix(incomingY,high,ease((age+.055)/.055)):high;
 const q=local(a,th.to.x,h,th.to.y),dest=sweep?local(a,aim.x,aim.h,aim.y):q;
 const low=a.isMochi?.59:.74;
 reach(v,a,glove,mix(-s*.31,mix(q[0],dest[0],sweep),take),mix(low,mix(q[1],dest[1],sweep),take),mix(.38,mix(q[2],dest[2],sweep),take),-.25*take+.96*sweep,angle(yaw,incoming,take*(1-sweep))-yaw);
 reach(v,a,arm,s*(.31+.17*sweep),low-.08-.19*sweep,.21-.23*sweep);
}

export function poseHome(v,g,t){
 const f=g.field;if(!f||f.foul||f.pitchLoose||f.outcome==='hr'||f.overFence)return null;
 const th=f.throw,pick=closePickup(f),receive=closeReception(f),event=closeContact(f),m=f.manual;
 const active=th&&th.t<th.duration?th:null;
 let grip=null;
 if(active){
  const a=v.fielders[th.fromIndex];
  if(valid(a)&&(th.fromIndex>=6||th.base===4||th.base==null)&&th.t-(th.release||0)<.41)send(v,a,th);
 }else if(m?.secured&&m.holder>=6&&pick?.receiver===m.holder&&pick.point&&pick.time>=(receive?.arrival??-1)){
  const p=f.fielders[m.holder],a=v.fielders[m.holder];
  if(valid(a)&&!p.running&&pick.type==='pickup'&&t-pick.time<1.4)gather(v,g,a,p,pick.point,t-pick.time);
 }else if(!m?.secured&&f.chaser>=6&&!f.resolved&&f.ball.z<.78){
  const p=f.fielders[f.chaser],a=v.fielders[f.chaser];
  if(valid(a)&&distance(p,f.ball)<3.3&&!p.action?.type)gather(v,g,a,p,f.ball,-1);
 }
 const lane=active??receive;
 if(!lane||!lane.from||!lane.to||lane.base!==4&&lane.base!=null)return null;
 const p=f.fielders[lane.receiver],a=v.fielders[lane.receiver];
 if(!p||!valid(a))return null;
 const age=active?active.t-active.duration:t-lane.arrival;
 const c=event?.base===4&&event.receiver===lane.receiver&&event.time>=lane.arrival-.001?event:null;
 const id=c?.runnerId??lane.runnerId;
 const i=lane.base===4?f.runners.findIndex(r=>id!=null?r.id===id:r.slide?.base===4&&!r.slide.returning):-1;
 const r=f.runners[i],actor=v.runners[i];
 if(r&&valid(actor)&&r.slide?.base!==4)approach(v,actor,r,active);
 const target=r?.slide?.base===4&&valid(actor)?slide(v,actor,r,c,t):null;
 if(age<-.55||age>(lane.caught?.54:.25)&&(!c||t-c.time>.48)||!active&&m&&(!m.secured&&lane.caught||m.secured&&m.holder!==lane.receiver))return null;
 if(!active&&lane.caught)grip={holderIndex:lane.receiver,hand:side(a)>0?0:1};
 if(lane.base===4)home(v,g,a,p,lane,age,c,r,target,t);
 else relay(v,g,a,p,lane,age);
 return grip;
}
