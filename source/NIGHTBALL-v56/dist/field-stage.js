import {gap,dances,linked,throws,walking,arrows} from './field-games.js?v=412';
import {icons} from './field-controls.js?v=412';
import {mochiExpression} from './mochi-model.js?v=405';

const {sin,cos,abs,PI}=Math;
const unit=x=>Math.max(0,Math.min(1,x));
const arc=t=>4*t*(1-t);
const envelope=t=>Math.min(1,t*5,(1-t)*5);
export function pose(r,a,p,s,i,now,restore){
 const k=s.kind,guest=i!==s.lead,age=Math.max(0,now-s.at);
 const u=unit((now-p.moveAt)/(p.span||1)),w=envelope(u),m=p.move;
 const dancing=k==='dance'||k==='duet'||p.active&&dances(p.emote);
 const e=k==='dance'||k==='duet'?s.track:p.active?p.emote:-1;
 const time=k==='dance'||k==='duet'?age:now-p.at;
 const t=unit(time/1800),v=envelope(t),phase=(Number.isFinite(time)?time:0)*PI/500;
 const beat=sin(phase),bounce=abs(beat),sw=sin(phase*2),side=guest?1:-1;
 const body=a.body,rot=body.rotation,head=a.head.rotation;
 const hand=(index,x,y,z)=>{
  const h=a.hands[index].position;
  h.set(x,y,z);r.poseArm(a,index,[index?.245:-.245,.94,0],h.toArray());
 };
 const pair=(x,y,z,dy=0)=>{hand(0,-x,y-dy,z);hand(1,x,y+dy,z);};
 const foot=(j,y,z,x=.17)=>{
  const f=a.feet[j].position;
  f.set(j?x:-x,y,z);r.poseLeg(a,j,[j?.15:-.15,.46,0],f.toArray());
 };
 function face(happy){
  a._faceMood=happy?1:-1;
  if(a.isMochi)mochiExpression(r,a,happy?'happy':'worried');
 }
 function crouch(depth){
  body.position.y-=depth;rot.x+=depth*.95;
  for(let j=0;j<2;j++)foot(j,.12,.13,.21);
 }
 function recline(x,amount){
  rot.x=x*amount;
  r.actionPivot(a,x>0?'dive':'slide',.18*amount);
  for(let j=0;j<2;j++)foot(j,.14,(x>0?-.45:.56)*amount);
 }
 function bat(flip){
  if(!a.bat)return;
  const b=a.bat,old=b.visible,pos=b.position.clone(),angle=b.rotation.clone();
  restore.push(()=>{b.visible=old;b.position.copy(pos);b.rotation.copy(angle);});
  b.visible=true;
  if(flip){
   b.position.set(.41+t*.81,.95+arc(t)*1.4-.58*t,.32);
   b.rotation.set(t*PI*4,0,-.4-t*3);hand(1,.44,1.1,.35);
  }else{
   b.position.set(.28-.67*t,.87,.32+.22*sin(t*PI));b.rotation.set(.2+t*1.1,0,-1.1+t*2.3);
   for(let j=0;j<2;j++)hand(j,b.position.x,.84+.08*j,b.position.z);
  }
 }
 let rise=0,roll=0;
 if(p.low)crouch(.25);
 if(p.dash)rot.x+=.18;
 if(dancing){
  face(true);
  for(let j=0;j<2;j++){
   const step=Math.max(0,(j?1:-1)*beat);
   foot(j,.13+step*.15,.12+.17*step,.19);
  }
 }
 switch(e){
  case 0:rise=1.4*arc(t);break;
  case 1:a.root.rotation.y+=t*PI*2;break;
  case 2:rot.x+=v*.95;break;
  case 3:rot.z=.38*beat;rise=.4*bounce;pair(.54,1.05,.12,.42*beat);break;
  case 4:hand(1,.48+sw*.21,1.38,.23);head.z=.1*beat;break;
  case 5:pair(.09+.27*abs(sw),.91,.52);break;
  case 6:rot.z+=v*beat*.48;rot.x+=v*cos(phase)*.38;break;
  case 7:a.root.rotation.y+=t*PI*4;rise=2.1*arc(t);pair(.72,1,.1);break;
  case 8:face(true);rot.x=-.25+.21*sw;pair(.22,.69,.36);head.x=-.25;break;
  case 9:face(false);pair(.21,1.33,.45,.09*sw);rot.x=.24;break;
  case 10:face(false);pair(.46,1,.35,.25*sw);rise=.18*abs(sw);rot.x=.18;break;
  case 11:head.z=.29;head.x=.24;pair(.32,1.19,.3);rot.y=.38*beat;break;
  case 12:pair(.64,1.41,.08);rise=.62*arc(t);rot.x=-.16;break;
  case 13:face(false);head.x=.42;rot.x=.35;crouch(.13);break;
  case 14:face(true);head.x=-.24;rot.y=.42;hand(1,.37,.63,.16);hand(0,-.21,1.08,.41);break;
  case 15:face(true);pair(.115,1.52,.46);rot.z=.12*beat;break;
  case 16:recline(1.33,1);pair(.24,1.45,.16);head.x=.4;break;
  case 17:hand(1,.29,1.13,.42+.17*sw);rot.z=.15*beat;head.y=.28;break;
  case 18:recline(-1.51,1);pair(.74,.87,0);break;
  case 19:recline(-1.39,.97);rot.z=.24;pair(.32,1.25,-.17);head.y=.29;break;
  case 20:recline(-1.13,v);pair(.46,.9,.51,.33*sw);foot(0,.37+.25*sw,.5);foot(1,.37-.25*sw,.5);break;
  case 21:pair(.51,1.29,.13);rot.y=.38*beat;face(true);break;
  case 22:head.z=.45*beat;head.y=.27;pair(.48,1.25,.26);if(a.eyes?.length)a.eyes[0].scale.y=.1;break;
  case 23:hand(1,.27,1.46,.4);rot.x=.08;break;
  case 24:rot.y=.48*beat;pair(.28,1.21+.2*beat,.46,.26*cos(phase));body.position.x=.14*beat;break;
  case 25:{const snap=Math.round(beat*2)*.5;head.y=-snap*.55;rot.y=.36*snap;pair(.41,.97,.4,.45*snap);break;}
  case 26:rot.x=.22;hand(1,.25,1.51,.39);foot(0,.13+.1*Math.max(0,beat),.34*cos(phase));foot(1,.13+.1*Math.max(0,-beat),-.34*cos(phase));break;
  case 27:recline(-1.2,1);a.root.rotation.y+=phase*2;foot(0,.46,.65,.46);foot(1,.24,.43,.56);pair(.65,.82,-.18);break;
  case 28:body.position.x=.26*beat;rot.z=-.18*beat;pair(.37,.59,.11);break;
  case 29:body.position.x=.27*beat;pair(.61,.89,.32,.28*beat);rise=.19*bounce;break;
  case 30:rot.z=.38*beat;head.z=-.58*beat;rot.y=.32*cos(phase);pair(.61,1.18,.18,.22*sw);break;
  case 31:pair(.77,.99,.03);foot(0,.15+.27*Math.max(0,beat),.43);foot(1,.15+.27*Math.max(0,-beat),.43);rise=.16*bounce;break;
  case 32:head.x=-.33;head.y=.46;rot.x=-.14;hand(1,.34,1.22,.43);break;
  case 33:bat(true);rot.y=.39*v;break;
  case 34:face(true);hand(1,.36,1.55-.54*t,.27);rise=.45*arc(t);break;
  case 35:bat(false);rot.y=1.23*sin((t-.15)*PI);rot.x=.36*t;head.x=t*.47;break;
  case 36:hand(1,.53,1.33,.22);rot.y=-.36;break;
  case 37:pair(.82,.92,.04);crouch(.16);break;
  case 38:rot.y=.56*beat;hand(1,.46,1.05+.4*cos(t*PI),-.5+1.14*t);foot(0,.12+.46*v,.17);hand(0,-.3,1.05,.39);break;
  case 39:hand(1,.46,1.54,.32);hand(0,-.53,.62,.16);head.x=-.22;face(true);rise=.52*arc(t);break;
 }
 switch(m){
  case 'jump':rise=1.65*arc(u);pair(.54,1.03,.1);break;
  case 'glide':rise=2.6*arc(u);rot.x=.66*w;pair(.83,.89,.1);break;
  case 'slide':recline(-1.01,w);pair(.53,.7,-.25);break;
  case 'dive':recline(1.36,w);pair(.25,1.51,.15);rise=.53*arc(unit(u*2));break;
  case 'brake':rot.x=-.46*w;pair(.59,.73,.33);break;
  case 'hit':case 'wall':recline(-1.32,w);rise=1.36*arc(unit(u*1.78));pair(.66,1.07,.05);face(false);break;
  case 'sit':crouch(.34);rot.x=-.08;foot(0,.14,.48);foot(1,.14,.48);pair(.22,.48,.46);break;
  case 'pose':hand(1,.22,1.6,.14);hand(0,-.48,.62,.19);foot(0,.67,.24);rot.y=.55;break;
  case 'tail':if(a.isMomonga){const tail=a.mochiParts.momonga.tail;tail.rotation.y=1.4*sin(u*22);tail.rotation.z=.53*cos(u*22);}rot.y=.52*sin(u*22);break;
  case 'punch':hand(1,.25,.84,.22+.59*abs(sin(u*PI*3)));rot.y=-.37*w;break;
  case 'groom':hand(0,-.34,1.02+.22*sin(u*18),.46);rot.z=.17*cos(u*18);break;
  case 'hiss':pair(.57,1.03,.35,.1*sin(u*35));rot.x=.31*w;rise=.25*arc(u);break;
  case 'stretch':body.scale.x*=1+.26*sin(u*16);body.scale.y*=1-.29*sin(u*16);break;
  case 'roll':roll=4*PI*u;break;
  case 'puff':
   for(const mesh of [a.mochiParts?.face,a.mochiParts?.rear,a.mochiParts?.edge]){
    if(mesh?.morphTargetInfluences?.length)mesh.morphTargetInfluences[0]=2.3*w;
   }
   body.scale.x*=1+.2*w;pair(.52,.76,.29);break;
 }
 if(k==='back'){
  face(true);rot.x=-.08;head.y=side*.51;
  hand(guest?1:0,side*.52,1.36+.035*sin(age*.007),.22);
  hand(guest?0:1,-side*.31,.63,.18);
 }
 if(k==='spin'){
  face(true);pair(.25,.88,.57);rot.x=-.12;
  for(let j=0;j<2;j++)foot(j,.12+.17*Math.max(0,sin(age*.016+j*PI)),.08+.21*cos(age*.016+j*PI),.22);
 }
 if(k==='toss'){
  const cycle=(age%1200)/1200,lift=arc(unit((cycle-.16)/.84));
  face(true);
  if(guest){
   rise=lift*3.25;rot.z=.34*lift;pair(.69,.9+lift*.55,.19);
   for(let j=0;j<2;j++)foot(j,.12+lift*.28,.16+.21*lift);
  }else{
   const reach=sin(PI*unit(cycle/.66));
   crouch(.31*Math.max(0,1-reach*2));pair(.24,.61+reach*.95,.54);
  }
 }
 if(k==='look'&&!s.end){
  const dir=s.show[i],dx=dir===1?1:dir===3?-1:0,dy=dir===0?1:dir===2?-1:0;
  if(!s.reveal)hand(1,.29,.97+.16*sin(age*.012),.34);
  else if(s.it===i)hand(dx<0?0:1,dx*.58,1.08+dy*.55,.49);
  else{head.y=dx*1.1;head.x=-dy*.76;rot.z=-dx*.16;}
 }
 if(k==='bomb'&&!s.end){
  const u=s.fly?unit((now-s.fly)/(s.land-s.fly)):1;
  pair(.18,.95+(s.ball===i?.18:.37)*sin(u*PI),.54);rot.x=s.ball===i?-.1:.18;
 }
 if(k==='five'){
  const tap=sin(unit(age/1600)*PI);
  hand(1,side*.13,1.04+.34*tap,.16+.4*tap);rise=.4*tap;face(true);
 }
 if(k==='hug'){pair(.38,.85,.52);head.z=side*.18;face(true);}
 if(k==='arm')hand(guest?0:1,-side*.71,1.03,-.18);
 if(k==='ride'||k==='head'){
  if(guest){
   rise=k==='head'?3.5:1.44;
   if(k==='ride'){pair(.37,.88,.56);foot(0,.31,.43,.34);foot(1,.31,.43,.34);rot.x=.19;}
   else pair(.7,.94,.05);
   a.shadow.visible=false;
  }else if(k==='ride'){rot.x=.16;pair(.35,.58,-.33);}
 }
 if(k==='photo'){face(true);hand(guest?0:1,-side*.53,1.28,.32);head.z=.12*side;}
 if(k==='rps'){hand(1,.26,s.end?.86:1+.24*sin(age*.014),.55);}
 if(k==='push'){pair(.23,.92,.53);rot.x=.22+.04*sin(age*.03);crouch(.11);}
 if(k==='catch'){
  const toss=unit((now-s.fly)/Math.max(1,s.land-s.fly));
  hand(1,.27,s.ball===i?.97:1.16+.28*cos(PI*toss),.36);
 }
 if(s.win>=0){
  if(i!==s.win){recline(-1.42,unit((now-s.end+2300)/420));face(false);}
  else{face(true);pair(.43,1.44,.2);}
 }
 a.root.position.y+=rise;
 if(rise>0||dancing||roll)a._airborne=true;
 return roll;
}

function effects(ui,s,ps,now,points){
 const canvas=ui.fx,ctx=canvas.getContext('2d');
 if(!ctx)return;
 if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight;}
 ctx.clearRect(0,0,canvas.width,canvas.height);
 if(globalThis.nightSettings?.reduceMotion)return;
 const dot=(x,y,size,color)=>{
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,size,0,PI*2);ctx.fill();
 };
 ps.forEach((p,i)=>{
  if(!['slide','dive','brake','wall','hit'].includes(p.move))return;
  const u=unit((now-p.moveAt)/p.span),{x,y}=points[i];
  ctx.globalAlpha=.45*(1-u);
  for(let n=0;n<16;n++)dot(x+sin(n*7)*u*74,y-u*(12+n*2),3+8*u,'#ffddaf');
 });
 const age=now-s.boom;
 if(age>=0&&age<2400)for(let j=0;j<4;j++){
  const t=unit((age-j*320)/1400);if(!t||t===1)continue;
  ctx.globalAlpha=1-t;
  const x=canvas.width*[.23,.76,.42,.59][j],y=canvas.height*(.24+j%2*.11);
  for(let n=0;n<42;n++){
   const a=n*2.4,d=(36+n*2)*Math.sqrt(t);
   dot(x+cos(a)*d,y+sin(a)*d+55*t*t,2.6,['#fff492','#75fff4','#ff8eb5','#ffffff'][(n+j)%4]);
  }
 }
 ctx.globalAlpha=1;
}

export function drawBreak(r,g,ui,ps,s,side,now,t){
 const me=ps[side],peer=ps[1-side],c=r.camera,ctrl=ui.input;
 const photo=s.kind==='photo',duo=!!s.kind&&!walking(s.kind);
 const yaw=photo?0:ctrl.yaw,pitch=photo?.14:ctrl.pitch,fx=sin(yaw),fy=cos(yaw);
 const x=duo?s.x:me.x,y=duo?s.y:me.y;
 const radius=photo?Math.max(6,3.3/c.aspect):duo?Math.max(ctrl.zoom,(s.kind==='bomb'?7:s.kind==='rps'?5.5:4.6)/c.aspect):
  Math.max(ctrl.zoom,linked(s.kind)?10:me.size*5.1);
 const h=(s.kind==='toss'?3.1:s.kind==='head'?3.4:s.kind==='ride'?2.4:1.69*(!s.kind?me.size:1))+(ui.park?.height(side)||0),back=radius*cos(pitch);
 c.clearViewOffset();c.fov=54;
 c.position.set(x-fx*back,h+radius*sin(pitch),fy*back-y);
 r.cameraFocus.set(x,h,-y);c.lookAt(r.cameraFocus);c.updateProjectionMatrix();c.updateMatrixWorld(true);
 r.ball.visible=r.ballHalo.visible=r.ballShadow.visible=r.trail.visible=r.landing.visible=r.landingInner.visible=false;
 const runner=r.runners[3],pitcher=r.fielders[0];
 r.styleGamePlayer(runner,g,g.side,g.batter);
 r.styleGamePlayer(pitcher,g,g.side==='home'?'away':'home',g.pitcher);
 const rect=r.canvas.getBoundingClientRect(),points=[],restore=[],rolls=[];
 try{
  for(let i=0;i<2;i++){
   const p=ps[i],other=ps[1-i],a=((i===side)===g.defending)?pitcher:runner;
   p.model=a.isMomonga?'momonga':a.isMie?'mie':a.isMochi&&!a.mascotRig?'mochi':'';
   const angle=s.kind==='catch'?Math.atan2(other.x-p.x,other.y-p.y):p.a;
   r.animatePlayer(a,p.x,p.y,angle,t,p.running&&(!p.move||p.move==='glide'),0,p.dash?1.25:p.low?.5:.84);
   const scale=a.root.scale.clone(),rot=a.root.rotation.clone();
   restore.push(()=>{a.root.scale.copy(scale);a.root.rotation.copy(rot);});
   if(a.glove){
    const show=a.glove.visible;restore.push(()=>a.glove.visible=show);
    a.glove.visible=s.kind==='catch'&&!a.isMochi;
   }
   if(!s.kind)a.root.scale.multiplyScalar(p.size);
   const roll=pose(r,a,p,s,i,now,restore);
   ui.park?.actor(r,a,i,restore);
   if(roll)rolls.push([a,roll]);
   const point=r.project(p.x,a.root.position.y+3.85*(!s.kind?p.size:1),p.y),tag=ui.tags[i===side?0:1];
   const behind=(p.x-x)*fx+(p.y-y)*fy < -back;
   tag.hidden=photo||behind||point.x<0||point.x>r.width||point.y<20||point.y>r.height;
   tag.textContent=s.kind==='tag'&&s.it===i?'👹':s.kind==='rps'&&s.end?throws[s.show[i]]:
     s.kind==='look'&&s.reveal?arrows[s.show[i]]:s.kind==='bomb'&&s.ball===i&&!s.end?'💣':['dance','duet'].includes(s.kind)?icons[s.track]:p.active?icons[p.emote]:i===side?'🔹':'🔶';
   tag.style.left=rect.left+point.x+'px';tag.style.top=rect.top+point.y+'px';
   const feet=r.project(p.x,.13,p.y);points.push({x:rect.left+feet.x,y:rect.top+feet.y});
   if(i!==side){
    const dx=peer.x-me.x,dy=peer.y-me.y,angle=Math.atan2(dx,dy)-yaw;
    ui.guide.hidden=duo||linked(s.kind)||!tag.hidden;
    ui.guide.textContent=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/PI)%8+8)%8]+' 相手 '+Math.round(gap(me,peer))+' m';
   }
  }
  if(s.kind==='catch'||s.kind==='bomb'&&!s.end){
   const u=s.fly&&s.land>now?unit((now-s.fly)/(s.land-s.fly)):1;
   const a=ps[1-s.ball],b=ps[s.ball],d=gap(a,b);
   const f=Math.min(.32,.82/Math.max(d,1)),q=f+(1-2*f)*u;
   r.ball.position.set(a.x+(b.x-a.x)*q,1.95+arc(u)*(1+d*.12),a.y+(b.y-a.y)*q);
   const original=r.ball.scale.clone();restore.push(()=>r.ball.scale.copy(original));
   r.ball.scale.setScalar(s.kind==='bomb'?3.8:1.8);r.ball.visible=true;
  }
  r.finishPlayerPresentation(g,t);
  for(const [a,roll] of rolls){
   const heading=a.root.rotation.y;
   a.root.rotateX(roll);a.root.position.y+=1.55*(1-cos(roll));
   a.root.position.x-=1.55*sin(roll)*sin(heading);
   a.root.position.z-=1.55*sin(roll)*cos(heading);
  }
  ui.park?.props(r,restore);
  r.renderScene(g);effects(ui,s,ps,now,points);
 }finally{for(const undo of restore)undo();}
}