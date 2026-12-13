/* The engine owns the play. This layer only poses existing actors, in the
 * pre-mirror scene frame (field x,y -> scene x,z); no timers or pose history. */
import {humanRig,presentationGround} from './visual-foundation.js?v=383';
import {closePickup,closeReception,closeContact} from './close-play-state.js?v=393';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=(from,to,n)=>{const t=clamp((n-from)/(to-from),0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const turn=(a,b,t)=>a+t*Math.atan2(Math.sin(b-a),Math.cos(b-a));
const sign=i=>i?1:-1;
const arm=a=>a._closeThrowHand==='L'?0:1;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const toward=(a,b)=>Math.atan2(b.x-a.x,b.y-a.y);
const isBase=b=>b===1||b===2;
const active=a=>a?.root?.visible&&!a.simpleVariety&&a.hands?.length===2;
const between=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
// Predict the same support correction as finishPlayerPresentation. The
// final support pass still measures the shoe mesh (including kit cleats).
function support(a,floor){
 return floor+.008-(hipBase(a)-a.feet[0].scale.y)*a.root.scale.y;
}
const hipBase=a=>a.mascotRig?.foot?.[1]??(a.isMomonga?.12:a.isMochi?.145:.12);
function local(a,x,y,z){
 const root=a.root,dx=x-root.position.x,dz=z-root.position.z,c=Math.cos(root.rotation.y),s=Math.sin(root.rotation.y);
 return [(c*dx-s*dz)/root.scale.x,(y-root.position.y)/root.scale.y,(s*dx+c*dz)/root.scale.z];
}
function position(a,x,z,angle,w=1){
 const root=a.root;
 root.position.x=mix(root.position.x,x,w);root.position.z=mix(root.position.z,z,w);
 root.rotation.y=turn(root.rotation.y,angle,w);
 a.shadow.position.x=root.position.x;a.shadow.position.z=root.position.z;
}
function torso(a,lean,twist,tilt,lower,w=1){
 // Turn the hips ahead of the chest. Keep the feet in the root frame:
 // moving the shirt must not move a sole already bearing on the bag.
 const b=a.body;
 b.rotation.x=mix(b.rotation.x,lean,w);b.rotation.y=mix(b.rotation.y,twist,w);b.rotation.z=mix(b.rotation.z,tilt,w);
 b.position.set(mix(b.position.x,-tilt*.16,w),mix(b.position.y,-lower,w),mix(b.position.z,-lean*.16,w));
 a._hipYaw=mix(a._hipYaw||0,twist*.52,w);
 a.head.rotation.x=mix(a.head.rotation.x,-lean*.62,w);
 a.head.rotation.y=mix(a.head.rotation.y,-twist*.68,w);
 a._faceFocus=Math.max(a._faceFocus||0,w*.86);
}
function sole(r,a,i,at,lift=0,w=1){
 const f=a.feet[i];
 f.position.set(mix(f.position.x,at[0],w),mix(f.position.y,at[1]+lift,w),mix(f.position.z,at[2],w));
 f.rotation.x=mix(f.rotation.x,Math.min(.28,lift*1.6),w);
 a._footGrounded[i]=lift<.003;
 a._closeFootLock=2;
 r.poseLeg(a,i,[sign(i)*.15,.46,0],[f.position.x,f.position.y+.035,f.position.z]);
}
function hand(r,a,i,p,w=1){
 if(w<1){
  a.body.updateMatrix();
  const old=a.hands[i].position.clone().applyMatrix4(a.body.matrix);
  p=[mix(old.x,p[0],w),mix(old.y,p[1],w),mix(old.z,p[2],w)];
 }
 if(humanRig(a)){r.actionHand(a,i,p);return;}
 // Rounded characters use shoulder locations from their own rig, not the
 // human hand solver. Cap the arc and let the ball keep its real endpoint.
 const h=a.hands[i],m=a.mascotRig?.arm;
 h.position.set(...p).sub(a.body.position).applyQuaternion(a.body.quaternion.clone().invert()).divide(a.body.scale);
 const anchor=[sign(i)*(m?.[0]??(a.isMomonga?.44:a.isMie?.31:.42)),m?.[1]??(a.isMomonga?.56:a.isMie?.61:.66),h.position.z>.25?(m?.18:a.isMomonga?.23:.26):(m?.025:a.isMomonga?.06:.04)];
 const len=Math.hypot(h.position.x-anchor[0],h.position.y-anchor[1],h.position.z-anchor[2]);
 if(len>.43)h.position.set(...between(anchor,h.position.toArray(),.43/len));
 r.poseArm(a,i,anchor,h.position.toArray());
}
function pickup(r,a,p,ball,age,w){
 if(!humanRig(a)||!ball||ball.z>1.1||w<=0)return;
 const bare=arm(a),s=sign(bare),mitt=1-bare,back=p.pickupStyle==='backhand',charge=p.pickupStyle==='charge';
 const through=1-ease(.01,charge?.137:.174,age),bend=w*through;
 const distance=gap(p,ball),facing=distance>.03?toward(p,ball):Math.atan2(-p.x,-p.y);
 // A forehand fields between the feet; a backhand plays across the lead knee.
 const angle=facing+(back?-.32:.13)*s;
 position(a,p.x,p.y,angle,w);
 torso(a,.08+.59*through,(back?-.23:.04)*s*through,(back?-.215:.02)*s*through,.042+.158*through,w);
 a.head.rotation.x+=.53*bend;
 if(w>.7){a._running=false;a._airborne=false;}
 for(let i=0;i<2;i++)sole(r,a,i,[sign(i)*(.18+.084*through),.12,(i===mitt?-.055:.045)+through*(i===mitt?-.07:.155)],0,w);
 a.glove.scale.x=age>=0?.70:1;
 // Before collection the real ball may still be several metres away:
 // aim along its bearing rather than following it beyond the rig.
 const d=Math.min(1,distance>0?1.36/distance:1);
 const target={x:mix(p.x,ball.x,d),y:mix(p.y,ball.y,d),z:Math.max(.20,ball.z)};
 const q=local(a,target.x,target.z+.08,target.y);q[2]-=.056;
 hand(r,a,mitt,between([-s*.115,.82,.34],q,through),w);
 hand(r,a,bare,between([s*.115,.83,.32],[(back?.33:.15)*s,.41,.39],through),w);
}

function receive(r,g,a,p,th,age,arrived){
 const bag=g.baseCoords?.[th.base];if(!bag||!th.from||!th.to)return;
 const first=th.base===1,secondBaseman=th.receiver===3;
 const d=gap(p,bag),off=gap(th.to,bag),human=humanRig(a),i=arm(a),s=sign(i);
 const flight=arrived?1:ease(0,.105,th.t);
 const ready=flight*ease(first?-.80:-.44,first?-.39:-.105,age)*(1-ease(.39,.65,age));
 if(!ready)return;
 // Possession and touching the base are distinct engine events. A defender
 // covering late may reach the ball but must keep BOTH feet off the base.
 const onBag=arrived?th.onBag&&d<=.48:d<=.48;
 const incoming=toward(th.to,th.from);
 const vx=Math.sin(incoming),vz=Math.cos(incoming);
 const close=ease(2.75,.48,d);
 const stretch=ease(first?-.37:-.23,-.025,age)*(1-ease(first?.11:.02,first?.33:.20,age));
 const caught=arrived&&th.caught;
 const collect=caught?ease(first?.115:.035,first?.33:.205,age):0;
 const high=th.to.z??1.65;
 // A short hop can be ankle high en route and chest high when received.
 // Follow the actual rising/falling ball; never replace the endpoint.
 const low=clamp((1.40-high)*.77,0,1);
 const hop=!arrived&&th.throwStyle==='bounce'?ease(-.39,-.17,age)*(1-ease(-.125,-.01,age))*clamp((1.65-g.field.ball.z)/1.57,0,1):0;
 const drop=Math.max(low*stretch,hop);
 const miss=arrived&&!th.caught;
 const wide=clamp(off/1.2,0,1);
 const offsetX=first?.04-.045*stretch:secondBaseman?.25:-.43;
 const offsetZ=first?.845+.17*stretch:secondBaseman?.76:.71;
 const radius=human?1:.68;
 let x=p.x,z=p.y;
 if(onBag||!arrived&&off<.12&&d<2.75){
  x=bag.x+offsetX*radius+clamp(th.to.x-bag.x,-.26,.26)*stretch;
  z=bag.y+offsetZ*radius+clamp(th.to.y-bag.y,-.24,.24)*stretch;
  if(!onBag){
   // Carry the running path into the stance instead of snapping a late
   // cover man to the bag or slowing him to a stop prematurely.
   x=p.x+(x-bag.x+(bag.x-p.x)*.48/d)*close;
   z=p.y+(z-bag.y+(bag.y-p.y)*.48/d)*close;
  }
 }else{
  // Ease into the covering stance without pulling a late man onto the bag.
  const radial=Math.atan2(p.x-bag.x,p.y-bag.y);
  x+=Math.sin(radial)*Math.max(0,.88-d);
  z+=Math.cos(radial)*Math.max(0,.88-d);
 }
 const toBall=Math.atan2(th.to.x-x,th.to.y-z);
 const facing=onBag||!arrived&&off<.12?turn(toBall,incoming,.38):turn(incoming,toBall,clamp(1-gap(p,th.to)/2,.25,.93));
 const angle=human?turn(incoming,facing,close):turn(incoming,toBall+s*.78,close);
 // First move into a receiving stance, then solve the mitt from the
 // actual throw endpoint. The glove cuff faces the incoming line.
 const ground=onBag?.15:presentationGround(x,z,g.park);
 a.root.position.y=mix(a.root.position.y,support(a,ground),ready);
 position(a,x,z,angle,ready);
 const tilt=clamp(((th.to.x-bag.x)*Math.cos(angle)-(th.to.y-bag.y)*Math.sin(angle))*.15,-.16,.16);
 a.head.rotation.y=clamp(turn(angle,incoming,1)-angle,-.88,.88)*(1-collect)*ready;
 a.glove.scale.x=caught?.70:1;
 if(!human){
  torso(a,.04,-.04*s,.02*s,.005,ready);
  // Rounded mascots retain their own shoulder anchors, stride and short paws.
  const target=local(a,th.to.x,Math.max(.48,high+.08)-hop*.58,th.to.y);
  target[2]-=.05;
  hand(r,a,1-i,between([-s*.30,.66,.32],target,stretch),ready);
  hand(r,a,i,[s*.32,.62,.14],ready);
  if(onBag){
   const anchor=1-i,fixed=local(a,bag.x-.08,0,bag.y+.08);fixed[1]=hipBase(a);
   sole(r,a,anchor,fixed,0,ready);
   sole(r,a,i,[s*.17,hipBase(a)-.053,.11*stretch],0,ready);
  }
  return;
 }
 const head=a.head.rotation.y;
 torso(a,.08+.19*stretch+.29*drop,-.14*s*stretch,-tilt-.06*s*stretch,.04+.064*stretch+.084*drop,ready);
 a.head.rotation.y=head;a.head.rotation.x+=.32*drop*ready;
 if(ready>.60&&(onBag||arrived)){a._airborne=false;a._running=false;}
 if(onBag){
  // The 2B takes the feed on his inside shoe, SS replaces it from the
  // opposite side. At first the anchor stays put while the free leg reaches.
  const anchor=first?0:secondBaseman?1:0;
  const fixed=local(a,bag.x+(first?-.105:secondBaseman?.112:-.112),0,bag.y+(first?.108:.065));
  fixed[1]=.12;
  a._braceFoot=anchor;
  sole(r,a,anchor,fixed,.09*Math.sin(Math.PI*ready),ready);
  const step=first?.63:.42;
  const spread=sign(1-anchor)*.18;
  const travel=local(a,x+vx*step,0,z+vz*step);
  const swing=Math.sin(Math.PI*stretch)*.06;
  const stride=first?[spread+travel[0]*stretch*.60,.066,.008+travel[2]*stretch]:[sign(1-anchor)*.245,.066,.05+.025*stretch];
  sole(r,a,1-anchor,stride,swing,ready);
 }else{
  const radial=Math.atan2(x-bag.x,z-bag.y);
  for(let k=0;k<2;k++){
   const angle=radial+sign(k)*Math.PI*.5;
   const free=local(a,x+Math.sin(angle)*.33,0,z+Math.cos(angle)*.33);
   free[1]=.12;sole(r,a,k,free,0,ready*(arrived?1:ease(1.25,.48,d)));
  }
 }
 const target=local(a,th.to.x,Math.max(.29,high+.08)-hop*.76,th.to.y);
 const mitt=a.hands[1-i];
 const openAngle=clamp(turn(angle,incoming,1)-angle,-1.2,1.2);
 mitt.rotation.y=openAngle*(1-collect)*ready;
 mitt.rotation.x=(.36*drop-.18)*(1-collect)*ready;
 // Parent scales include the original ellipsoid that holds the mitt.
 const depth=a._gear?.glove?.visible?.033:.047;
 const tip=mitt.position.clone().set(0,0,depth).applyQuaternion(mitt.quaternion).multiply(a.body.scale).applyQuaternion(a.body.quaternion);
 target[0]-=tip.x;target[1]-=tip.y;target[2]-=tip.z;
 // Follow a miss with an open glove, never close on the missed ball.
 const align=ease(-.22,-.01,age)*(1-collect)*(miss?1-ease(0,.16,age):1);
 const open=between([-s*(.24+.075*wide),.81-.30*drop,.34+.14*stretch],target,align);
 hand(r,a,1-i,between(open,[-s*.115,.82,.34],collect),ready);
 hand(r,a,i,[s*mix(.34+.07*stretch,.115,collect),mix(.645-.09*drop,.83,collect),mix(.12,.32,collect)],ready);
}

// Use only the active throw, not a speculative doublePlay or relay plan.
// A long release often includes time waiting for cover; the throwing motion
// itself lives at the very end of that wait, not in slow motion across it.
function deliver(r,g,a,p,th,receipt){
 const release=th.release||0,offset=th.t-release;
 if(!th.from||!th.to||offset>.42||release<=0)return;
 const i=arm(a),s=sign(i),other=1-i;
 const pivot=receipt?.caught&&receipt.receiver===th.fromIndex&&receipt.base===2&&gap(p,g.baseCoords[2])<.70;
 const toss=th.base===2&&gap(th.from,th.to)<12.8&&!['sidearm','jump-throw','bounce'].includes(th.throwStyle)&&p.pickupStyle!=='backhand';
 const side=th.throwStyle==='sidearm'||(!toss&&p.pickupStyle==='backhand');
 const quick=release<.215,run=th.throwStyle==='running',jump=th.throwStyle==='jump-throw';
 const moving=ease(0,Math.min(release*.445,.17),th.t);
 const end=1-ease(.17,.42,offset),w=moving*end;
 if(w<=0)return;
 const face=toward(th.from,th.to);
 const wind=Math.min(release,toss?.225:side?.27:.315);
 const swing=clamp(1+offset/wind,0,1);
 const drive=ease(.55,1,swing),load=ease(.24,.66,swing)*(1-drive),finish=ease(0,.135,offset);
 const x0=th.from.x,z0=th.from.y;
 const stride=run?.87:pivot?.64:.57;
 const cross=pivot?(th.fromIndex===3?.24:-.23):0;
 const forward=-stride+.09*(1-drive)+finish*(run?.84:.52);
 const across=mix(cross,-.24*s,ease(.02,.86,swing));
 position(a,x0+Math.sin(face)*forward+Math.cos(face)*across,z0+Math.cos(face)*forward-Math.sin(face)*across,face-.19*s*load,w);
 a._running=false;
 a._airborne=jump&&swing>.34&&offset<.115;
 const jumpLift=jump?.35*Math.sin(Math.PI*clamp((offset+wind*.66)/(wind*.66+.115),0,1)):0;
 a.root.position.y=mix(a.root.position.y,jumpLift+support(a,presentationGround(a.root.position.x,a.root.position.z,g.park)),w);
 const exchange=ease(Math.min(.075,release*.16),Math.min(.075,release*.16)+Math.min(.19,release*.52),th.t);
 const meet=ease(0,.31,exchange)*(1-ease(.68,.99,exchange));
 const separate=ease(.47,.735,swing);
 if(!humanRig(a)){
  const aim=local(a,th.from.x,1.73,th.from.y);
  torso(a,.042+.065*drive,s*(.13*load-.09*drive),-.055*s*load,.012,w);
  const open=.235-.15*meet;
  hand(r,a,i,between([s*(open+.14*load*separate),.64+.12*load*separate,.27],aim,drive*(1-finish)),w);
  hand(r,a,other,[-s*(open+.10*drive),.64,.27],w);
  return;
 }
 const windAngle=toss?.13:side?.46:quick?.21:.35;
 torso(a,.08+drive*.16+finish*.10+(toss?.22:0)*load,s*(windAngle*load-.34*drive-.19*finish),s*((side?-.22:jump?-.27:.06)*load+finish*.08),.046+.04*load+.035*finish,w);
 a._hipYaw=mix(a._hipYaw,s*(.16*load-.24*ease(.39,.86,swing)-.15*finish),w);
 const replace=ease(.02,.75,swing),step=Math.sin(replace*Math.PI);
 // Two different pivots: 2B steps across with the feed-side shoe; SS
 // replaces and opens from the shortstop side before planting to throw.
 const plant=pivot&&th.fromIndex===3?1:0;
 for(let j=0;j<2;j++){
  const lead=j===other;
  let foot=[sign(j)*(.17+.044*drive),.12,lead?.035+.25*replace:-.12-.095*drive+.37*finish];
  if(pivot&&j===plant&&receipt.onBag){
   const bag=g.baseCoords[2],anchor=local(a,bag.x+(plant?.112:-.112),0,bag.y+.065);
   anchor[1]=.12;foot=between(anchor,foot,replace);
  }
  sole(r,a,j,foot,(pivot&&j===plant?.107:lead?.06:.025)*step+(!lead?.078*Math.sin(finish*Math.PI):0),w);
 }
 a.glove.scale.x=.70+.30*ease(.32,.78,swing);
 // Match the renderer's exchange window; both hands first meet below the
 // sternum. Start separating only after the ball is on the throwing side.
 a.hands[other].rotation.y*=1-w;
 const mitt=[-s*(.113-.058*meet+.24*separate),.815-.15*drive,.34+.09*load*separate-.22*finish];
 hand(r,a,other,mitt,w);
 const gather=[s*(.115-.060*meet),.825,.32];
 const cock=toss?[s*.28,.46,.04]:side?[s*.67,.77,-.075]:[s*(quick?.36:.43),quick?1.06:1.245,-.08];
 const aim=local(a,th.from.x,1.73,th.from.y);
 const follow=[-s*(toss?.04:.18),toss?1.025:.60,toss?.49:.415];
 const driveHand=between(between(gather,cock,separate),aim,drive);
 hand(r,a,i,between(driveHand,follow,finish),w);
}

// Solve the last strides by distance remaining, not wall time or accumulated
// animation phases. The near shoe lands on the outside corner at the actual
// touch time. After a close out we may finish that stride in the existing
// result tail, without moving the simulator's runner or extending its clock.
function throughFirst(r,g,f,t,contact){
 const bag=g.baseCoords?.[1],home=g.baseCoords?.[0];if(!bag||!home)return;
 const j=f.runners.findIndex(x=>x.batter),a=r.runners[j],runner=f.runners[j];
 if(!runner||!a||a.simpleVariety||runner.scored||runner.readingFly||runner.blocked||runner.needsTag||runner.slide||runner.requestNext||runner.progress>1.00001||runner.lastRunDirection<0)return;
 if((runner.command??runner.target)!==1&&!runner.out)return;
 const c=contact?.base===1&&contact.runnerId===runner.id&&contact.type==='batter'?contact:null;
 if(runner.out&&!c)return;
 const dx=bag.x-home.x,dz=bag.y-home.y,length=Math.hypot(dx,dz)||1;
 const speed=runner.speed*(1+(runner.runBoostTarget===1?clamp(runner.runBoost||0,0,.06):0));
 if(!(speed>0))return;
 const left=(1-runner.progress)*(runner.legLengths?.[0]??27.44);
 const touch=c?.touch??runner.touchedAt?.[1];
 const age=Number.isFinite(touch)?t-touch:runner.out?t-c.time-left/speed:-left/speed;
 if(runner.out&&(left>2.5||age>.57))return;
 if(!runner.out&&!runner.running&&!Number.isFinite(touch))return;
 const approach=ease(-7,-3.6,age*speed);
 const exit=runner.out?0:ease(.52,1.18,age),w=approach*(1-exit);
 if(w<=0)return;
 const nx=dx/length,nz=dz/length,angle=Math.atan2(nx,nz);
 // Full pace through the cushion, then brake in foul territory. Don't
 // reuse the old short overrun curve: it reverses at +0.4 seconds.
 const braking=clamp(age-.20,0,.34);
 const span=speed*(Math.min(age,.20)+braking-braking*braking/.68);
 const lane=(humanRig(a)?.61:.465)+ease(.12,.54,age)*.53;
 const along=(age<0?-(1-runner.progress)*length:span)-.28;
 const course=age<0&&(runner.out||Number.isFinite(touch))?speed*age-.28:along;
 if(runner.out){a.root.visible=true;a.shadow.visible=true;}
 position(a,bag.x+nx*course+nz*lane,bag.y+nz*course-nx*lane,angle+ease(.46,.93,age)*2.66,w);
 if(!humanRig(a)){
  // Retain each mascot's own gait. Route one short step onto the bag
  // without borrowing the human stride or stretching its legs.
  const plant=ease(-.37,0,span)*(1-ease(.42,.79,span));
  if(plant>0){
   const foot=local(a,bag.x+.13,0,bag.y-.13);foot[1]=hipBase(a);
   sole(r,a,0,foot,0,w*plant);
  }
  return;
 }
 const pace=1-ease(.24,.61,age);
 const cycle=span/3.38,step=Math.sin(cycle*Math.PI*2);
 torso(a,.09+.135*pace,.11*step*pace,.055*step*pace,.038+.042*pace,w);
 a._running=pace>.25;a._airborne=false;
 const onBag=span>=0&&span<.88;
 if(onBag)a._braceFoot=0;
 for(let k=0;k<2;k++){
  const phase=cycle+k*.5-Math.floor(cycle+k*.5);
  const planted=phase<.26;
  const u=clamp((phase-.26)/.74,0,1);
  const swing=Math.sin(Math.PI*u);
  const travel=planted?.14-1.69*phase:mix(-.2994,.14,ease(0,.84,u))+.144*Math.sin(Math.PI*u);
  const lift=planted?0:Math.min(.175,.16*swing+.09*Math.sin(2*Math.PI*u)**2+.04*ease(.9,1,u));
  const grounded=k===0&&onBag;
  sole(r,a,k,[sign(k)*.203,grounded?.12:.12-.053*(onBag?1:0),mix(.05,travel,pace)],lift*pace,w);
  hand(r,a,k,[sign(k)*.285,.72+pace*.128+sign(k)*.084*step*pace,.115-travel*.76*pace],w);
 }
}

export function poseInfield(r,g,f,elapsed){
 if(!f?.fielders||!f.runners||!g.baseCoords||f.overFence||f.outcome==='hr')return null;
 const th=f.throw&&f.throw.t<f.throw.duration?f.throw:null,m=f.manual,receipt=closeReception(f),pick=closePickup(f),contact=closeContact(f);
 throughFirst(r,g,f,elapsed,contact);
 const thrower=th?.fromIndex;
 const delivers=th&&isBase(th.base)&&thrower>=0&&thrower<6;
 // Between flight and the next sampled engine frame the replay journal
 // can already contain a reception while manual.holder is still stale.
 const arrival=g.replayView&&!th&&f.throw&&receipt&&isBase(receipt.base)&&
  receipt.receiver===f.throw.receiver&&receipt.fromIndex===f.throw.fromIndex&&elapsed>=receipt.arrival-1e-7;
 const holder=arrival?(receipt.caught?receipt.receiver:null):m?.secured&&!th?m.holder:null;
 const fielding=!th&&!m?.secured&&!f.resolved;
 const index=fielding?f.chaser:delivers?thrower:holder;
 const a=r.fielders[index],p=f.fielders[index];
 const recent=receipt&&(!pick||receipt.arrival>=pick.time);
 if(p&&active(a)&&index<6&&index!==1&&!(recent&&receipt.receiver===index)){
  const b=fielding?f.ball:pick?.receiver===index&&pick.type==='pickup'?pick.point:null;
  const age=fielding?-1:elapsed-(pick?.time??-1);
  const w=b?(fielding?ease(3.6,1.44,gap(p,b)):1-ease(.32,.53,age)):0;
  if(w>0&&!a._surfacePose&&!a._airborne)pickup(r,a,p,b,age,w);
 }
 if(recent&&isBase(receipt.base)&&elapsed>=receipt.arrival-1e-7){
  const k=receipt.receiver,actor=r.fielders[k],model=f.fielders[k];
  if(model&&active(actor)&&(!th||delivers&&thrower===k)&&(!receipt.caught||holder===k||thrower===k||f.resolved)){
   receive(r,g,actor,model,receipt,elapsed-receipt.arrival,true);
  }
 }
 if(delivers&&active(a)&&p)deliver(r,g,a,p,th,receipt);
 if(th&&isBase(th.base)&&th.receiver!==thrower&&th.t<th.duration){
  const actor=r.fielders[th.receiver],model=f.fielders[th.receiver];
  if(model&&active(actor))receive(r,g,actor,model,th,th.t-th.duration,false);
 }
 return Number.isInteger(holder)&&active(a)&&holder<6&&holder!==1&&(!recent||isBase(receipt.base))?{holderIndex:holder,hand:1-arm(a)}:null;
}
