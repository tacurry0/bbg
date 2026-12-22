// ROUND TRIP • normal matches only. The real field, cut, network packet and saved log
// are read-only. In particular noDoubt is NOT evidence that a ball has left the park.
const sat=v=>Math.max(0,Math.min(1,v)),ease=u=>(u=sat(u),u*u*(3-2*u));
const between=(v,a,b)=>ease((v-a)/(b-a)),bell=(v,a,b,c)=>between(v,a,b)*(1-between(v,b,c));
const TAU=Math.PI*2;
// opener | tell on first | turn at second | plate reception | radius / lift / azimuth | bench timing, size
const book={
 solo:      ['quiet',    'nod',   'wave',   'tap',    9.6, 3.1,.49,.57,2],
 first:     ['fist',     'punch', 'look',   'fist',   9.8, 3.8,.68,.43,2],
 equalizer: ['watch',    'point', 'punch',  'wave',  10.2, 4.8,.81,.26,3],
 lead:      ['flip',     'wave',  'point',  'tap',    9.1, 3.5,.85,.32,3],
 rally:     ['team',     'punch', 'spread', 'spread',11.6, 6.4,.68,.18,4],
 basesFull: ['grand-slam','point','wave',   'lift',  13.8, 7.5,.46,.12,4],
 walkoff:   ['walkoff',  'spread','point',  'lift',  12.3, 6.0,.72,.04,5],
 deep:      ['deep',     'look',  'point',  'wave',   9.4, 2.6,.53,.38,3],
 liner:     ['liner',    'nod',   'punch',  'fist',   8.7, 2.7,.89,.42,2],
 scrape:    ['sprint',   'look',  'nod',    'tap',   10.0, 4.7,.37,.54,2],
 highArc:   ['tower',    'point', 'look',   'spread',11.7, 3.1,.43,.35,3],
 insurance:['fist',      'wave',  'nod',    'wave',  12.5, 6.0,.52,.41,3]
};
export const sequences=Object.freeze(Object.keys(book));
export function confirmed(g){
 const f=g?.field;
 return !!(g?.regularPlay&&g.qualityMatch!==false&&!g.apbcFixtureId&&!g.ctFixture&&!g.scrimmageGame&&!g.survival&&!g.onlineGame&&!g.mirror&&
   !g.replayView&&!g.fastForward&&!g.spectate&&!g.autoDefense&&!g.autoBatting&&!g.touch&&g.presentationMode!=='fast'&&
   (g.phase==='result'||g.phase==='cinematic'&&g.broadcastCut?.kind==='homer'&&!g.broadcastCut.preview)&&
   f?.resolved&&f.homerCelebration&&f.outcome==='hr'&&g.hit?.kind==='hr'&&!f.foul&&!f.wallHit&&!f.groundRule&&
   !f.hrSkipped&&!g.baseCall?.pending&&f.runners?.some(p=>p.batter&&!p.out));
}
// A concession of one metre is NOT assumed to be a wall measurement.
// Scrape = landing no more than four metres past the wall on that bearing.
function choose(g,h){
 const ours=g[g.side+'Score'],theirs=g[g.side==='away'?'homeScore':'awayScore'],before=ours-h.runs;
 if(h.walkoff&&g.walkoffWin&&ours>theirs&&g.half==='bottom')return 'walkoff';
 if(h.runs===4)return 'basesFull';
 if(before<theirs&&ours>theirs)return 'rally';
 if(before<theirs&&ours===theirs)return 'equalizer';
 if(before===0&&theirs===0)return 'first';
 if(before===theirs&&ours>theirs)return 'lead';
 const b=g.field.ball,wall=b&&globalThis.NightPlayers?.wallDistance?.(g.park,Math.atan2(b.x,b.y));
 if(Number.isFinite(wall)&&h.distance>=wall-.5&&h.distance<=wall+4.5)return 'scrape';
 if(h.distance>=135)return 'deep';
 if(Number.isFinite(g.hit.launchAngle)&&g.hit.launchAngle<=22)return 'liner';
 if(g.hit.launchAngle>=36)return 'highArc';
 return h.runs>1?'insurance':'solo';
}
// Camera offsets, first/second/home gestures, final cutaway and reception.
const looks={
 sky:    {eye:[2.4,1.04,5.6,43],gestures:['look','point','sky'],end:'pitcher',lane:'arc'},
 charge: {eye:[-6.6,2.0,2.5,39],gestures:['punch','wave','punch'],end:'run',lane:'gate'},
 salute: {eye:[3.2,2.5,-6.5,39],gestures:['salute','nod','salute'],end:'bench',lane:'line'},
 wings:  {eye:[6.7,7.8,-5.4,36],gestures:['spread','wave','spread'],end:'bench',lane:'gate'},
 pump:   {eye:[-5.8,1.72,-4.5,42],gestures:['fist','punch','lift'],end:'pitcher',lane:'arc'},
 hold:   {eye:[3.1,2.5,4.6,43],gestures:['nod','look','tap'],end:'run',lane:'line'}
};
const directs=new WeakMap();
export function sequence(g){
 if(!confirmed(g))return null;
 const f=g.field,h=f.homerCelebration,c=directs.get(f);
 if(c&&c.h===h&&c.home===g.homeScore&&c.away===g.awayScore)return c.p;
 const id=choose(g,h),[open,one,two,plate,radius,up,yaw,delay,extras]=book[id],seed=(h.director?.seed||0)>>>0;
 // The same event always resolves to the same take. The score and play count
 // already participate in the director seed. Keep the stakes, vary the gestures.
 const take=(seed^(seed>>>12))%3,used=new Set(f.runners.map(q=>q.id)),all=g.lineups[g.side];
 const reserves=[],add=q=>{if(q?.id&&!used.has(q.id)){reserves.push(q);used.add(q.id);}};
 for(const q of g.teams[g.side].batters||[])if(!all.some(b=>b.id===q.id)&&!g.removedPlayers?.[g.side]?.includes(q.id))add(q);
 for(const q of all)add(q);
 const unit=1+(g.characterClub?.(g.side,g.batter)?.customModel? .54:0);
 const takeId=h.director?.takeId||Object.keys(looks)[seed%6],look=looks[takeId]||looks.hold;
 const p={id,open,one:look.gestures[0],two:look.gestures[1],plate:['walkoff','basesFull'].includes(id)?plate:look.gestures[2],
  radius,up,yaw,delay,extras:Math.max(extras,look.lane==='gate'?4:look.lane==='arc'?3:2),seed,takeId,look,take:Math.abs(take),unit,reserves,
  leads:f.runners.filter(q=>!q.out&&!q.batter).sort((a,b)=>a.start-b.start)};
 directs.set(f,{h,home:g.homeScore,away:g.awayScore,p});return p;
}
export function cutPose(g,t){
 const p=sequence(g); if(!p)return;
 const pose=globalThis.NightBroadcastVisuals.homerCutPose({style:p.open},t);
 if(p.id==='scrape'){pose.look=.74*between(t,.63,.97);pose.lean=.52*(1-between(t,.58,.94));}
 if(p.id==='deep'){pose.motion=between(t,.55,1)*.59;pose.running=t>.86;}
 if(p.id==='walkoff'||p.id==='basesFull')pose.jump=0;
 const [x,y,z,f]=p.look.eye,u=between(t,0,1);
 pose.camera=[x+(p.takeId==='wings'?-4:1)*u,y+(p.takeId==='wings'?-2:.5)*u,z+(p.takeId==='hold'?-1:1)*u,f];
 if(p.takeId==='sky'||p.takeId==='hold'){
  const wait=p.takeId==='sky'?.48:.62;
  pose.motion=between(t,wait,1);pose.running=t>wait;pose.travel=3;pose.look=.79*(1-pose.motion);
 }else if(p.takeId==='charge'){
  pose.motion=between(t,0,1);pose.running=true;pose.travel=7;pose.lean=.72;pose.jump=0;
 }
 return pose;
}
// Front/three-quarter orbit on one side of the running line. No frame-delta
// integration or random rotations. At third and home include the greeting lane.
export function tracking(g,r,aspect){
 const p=sequence(g);if(!p)return;
 const n=r.progress,home=between(n,3.27,3.98),coach=bell(n,2.5,2.99,3.51),team=p.leads.length;
 const arc=(n-.5)*TAU/4+p.yaw+(p.take-1)*.09;
 const closing=between(n,1.58,3.56),heading=arc*(1-closing)+(TAU+.08)*closing;
 const group=team?bell(n,.4,1.26,2.38):0,portrait=Math.max(1,Math.min(2.45,.93/Math.max(.2,aspect)));
 const span=Math.max(p.extras,team+1),width=(6.5+span*1.55)*p.unit;
 const range=((1-home)*(p.radius+coach*1.9+group*12)+(home*(width+1)))*Math.sqrt(portrait)*p.unit**.45;
 const lift=(p.up+coach*1.4+group*11)*(1-home)+(4.5+span*.59)*home;
 const cx=r.x-coach*.84+home*.20,cy=r.y-home*1.35;
 // Cut on a base touch. Leave the third-base greeting and the final run
 // unobstructed. The field camera still validates each pose against the roof.
 if((n<1||n<2&&!team)){
  const leg=n<1?0:1,u=n-leg;
  const angle=leg===0?Math.PI/4:-Math.PI/4;
  const presets={
   sky:[.22,7,1.35],charge:[1.48,8,2.35],salute:[-1.08,8.5,3.6],
   wings:[.54,12,11],pump:[-.37,6.7,1.95],hold:[2.65,8.5,4.8]
  };
  const [a,d,h]=presets[p.takeId]||presets.hold;
  const theta=angle+(leg===1?-a:a)+.38*(u-.5);
  const dist=d*Math.sqrt(portrait)*p.unit;
  return {x:cx,z:-cy,y:1.56*p.unit,dx:Math.sin(theta)*dist,dz:-Math.cos(theta)*dist,
   height:h*p.unit+(portrait-1)*.68,fov:aspect<.84?51:42,name:leg===1?'base':'side'};
 }
 return {x:cx,z:-cy,y:1.67*p.unit,dx:Math.sin(heading)*range,dz:Math.cos(heading)*range,
   height:lift*p.unit+(portrait-1)*1.05,fov:(aspect<.84?55:45)+home*(aspect<.84?12:5)+group*7,
   name:home>.75?'home':coach>.6?'base':group>.55?'wide':'side'};
}
const mascot=a=>!!(a.isMochi||a.isMie||a.isMomonga||a.isYosi||a.isStudioUG||a.simpleVariety||a.mascotRig);
function arm(r,a,k,x,y,z,t){
 if(!a?.hands?.[k]||a.simpleVariety||!(t>0))return;
 const v=a.hands[k].position;t=sat(t);
 if(mascot(a)){x*=.85;y=Math.min(y,.99);}
 v.x+=(x-v.x)*t;v.y+=(y-v.y)*t;v.z+=(z-v.z)*t;r.poseArm(a,k,[k?.245:-.245,.94,0],v.toArray());
}
function gesture(r,a,kind,w,clock){
 if(!a||w<=0)return;
 a._faceMood=Math.max(a._faceMood||0,w);
 switch(kind){
  case 'salute':arm(r,a,1,.30,1.27,.22,w);a.head.rotation.x+=.18*w;break;
  case 'sky':arm(r,a,1,.30,1.46,.12,w);a.head.rotation.x-=.43*w;break;
  case 'look': a.head.rotation.y-=.77*w;a.head.rotation.x-=.32*w;break;
  case 'nod': a.head.rotation.x+=.27*w;a.body.rotation.x+=.12*w;break;
  case 'point':arm(r,a,1,.49,1.23,.28,w);a.head.rotation.x-=.18*w;break;
  case 'wave':arm(r,a,1,.46+.12*Math.sin(clock*11),1.29,.22,w);break;
  case 'fist':case 'punch':arm(r,a,1,.41,1.13+.14*w,.20,w);a.body.rotation.y-=.25*w;break;
  case 'tap': for(let k=0;k<2;k++)arm(r,a,k,(k?1:-1)*(.095+Math.abs(Math.cos(clock*7))*.22),.96,.39,w);break;
  case 'lift':case 'spread': for(let k=0;k<2;k++)arm(r,a,k,(k?1:-1)*(kind==='lift'?.48:.68),kind==='lift'?1.24:.90,.17,w);break;
 }
}
// Apply the shot-specific finish after the player's personal swing track.
export function finishSwing(r,g,actor,t){
 const p=sequence(g);if(!p)return;
 const u=between(t,.38,.69),w=u*(1-between(t,.86,1));
 if(p.takeId==='hold'){actor.head.rotation.x-=.32*w;actor.body.rotation.y+=.46*w;}
 else if(p.takeId==='pump'){
  const drive=bell(t,.23,.48,.7)+bell(t,.7,.83,.98);
  arm(r,actor,1,.44,1.0+.5*drive,.36,w);
  arm(r,actor,0,-.28,.72,.29,w);
  actor.body.rotation.y-=.36*w;actor.body.rotation.x+=.17*(w-drive);
 }
 else if(p.takeId==='charge'){
  const stride=Math.sin(t*22);
  actor.body.rotation.x+=.22*w;
  for(let i=0;i<2;i++){
   const side=i?1:-1;
   arm(r,actor,i,side*.32,.86+.24*side*stride,.38*side*stride,w);
  }
 }
 else gesture(r,actor,p.one,w,t);
}
function pair(r,a,b,w){
 if(!a?.root.visible||!b?.root.visible||mascot(a)||mascot(b)||w<=0)return;
 // Keep two visible palms tangent, not two hand centres at the same point.
 const u=a.root.position,v=b.root.position,dx=v.x-u.x,dz=v.z-u.z,d=Math.hypot(dx,dz);
 if(d<1.6||d>2.84)return;
 const sign=(actor,x,z)=>x*Math.cos(actor.root.rotation.y)-z*Math.sin(actor.root.rotation.y)>0?1:0;
 const k=sign(a,dx,dz),j=sign(b,-dx,-dz),height=2.01+Math.min(.12,Math.max(u.y,v.y));
 function reach(actor,hand,side){
  r.alignHand(actor,hand,(u.x+v.x)/2+side*.16*dx/d,height,(u.z+v.z)/2+side*.16*dz/d,w,1);
 }
 reach(a,k,-1);reach(b,j,1);
}
function plant(r,a,q){
 const step=Math.round(q.progress),gap=Math.abs(q.progress-step);
 if(step<1||gap>.028||mascot(a))return;
 const w=1-between(gap,.005,.028),k=step%2,f=a.feet[k].position;
 f.y+=(.12-f.y)*w;f.x+=(.055*(k?1:-1)-f.x)*w;f.z*=1-w;
 a.feet[k].rotation.x*=1-w;a._footGrounded[k]=true;a._closeFootLock=k;
 r.poseLeg(a,k,[k?.15:-.15,.46,0],f.toArray());
}
export function companions(r,g,time,happy){
 const p=sequence(g);if(!p)return false;
 const f=g.field,batter=f.runners.find(q=>q.batter),n=batter.progress,runner=r.runners[f.runners.indexOf(batter)];
 const sec=g.phaseTime/1000,unit=p.unit,home=n>=3.999&&Number.isFinite(f.hrHomeAt)&&
   f.runners.every(q=>q.out||q.progress>=3.999)&&g.homeRunCelebrationPending;
 const age=home?(g.phaseTime-f.hrHomeAt)/(f.homerCelebration.director?.holdMs??950):0;
 const third=bell(n,2.60,2.96,3.33),plate=between(n,3.35,3.98);
 for(const [i,q] of f.runners.entries())if(!q.out&&r.runners[i]?.root.visible)plant(r,r.runners[i],q);
 if(!runner?.root.visible)return true;
 const second=bell(n,1.44,2.05,2.68),early=bell(n,.24,.94,1.5);
 gesture(r,runner,p.one,early,sec);gesture(r,runner,p.two,second,sec);
 if(n>2&&n<3.8){
  const look=bell(n,2.22,2.79,3.26),bench=bell(n,3.18,3.52,3.87);
  runner.head.rotation.y+=look*.50+bench*(g.side==='home'?-.64:.64);
  gesture(r,runner,p.take===1?'point':'wave',bench,sec);
 }
 const place=(actor,q,x,z,index,kind,w,run=false)=>{
  if(!actor||!q)return;
  r.styleGamePlayer(actor,g,g.side,q);actor.motionStyle=globalThis.NightGame.movementStyle(q);actor.liveGait=null;
  r.animatePlayer(actor,x,z,Math.atan2(batter.x-x,batter.y-z),time+67*index,run,0,.71);
  if(actor.glove?.visible){actor._reactionGlove=true;actor.glove.visible=false;}
  happy(r,actor,'happy');gesture(r,actor,kind,w,sec+index*.16);
  return actor;
 };
 // Third-base box: assigned to one *non-runner*. Outfield rigs are reused;
 // do not allocate new meshes, duplicate the athlete, or move an official player.
 if(third>0){
  const bag=(g.baseCoords||globalThis.NightGame.BASES)[3];
  const a=place(r.fielders[8],p.reserves[0],bag.x-2.02*unit,bag.y+.14,0,'wave',third);
  const w=1-between(Math.abs(n-3),.008,.049);pair(r,runner,a,w);
 }
 // Once crossed, the same runner rig returns in the greeting line.
 // Don't stage anyone at home until the camera is on the home stretch.
 if(!plate&&!home)return true;
 let greeter;
 for(const [i,q] of p.leads.entries()){
  if(q.progress<3.999)continue;
  const profile=g.lineups[g.side].find(v=>v.id===q.id);if(!profile)continue;
  const a=place(r.runners[f.runners.indexOf(q)],profile,(2.13+i*2.55)*unit,(-.65-i*.45)*unit,i,'tap',1);
  if(i===0)greeter=a;
 }
 // Walkoff substitutes leave the bench ONLY after the last crossing.
 const late=p.id==='walkoff';
 // A nominal 3.99 base finish may advance the game's phase before a full
 // hrHomeAt hold exists. Approaching reserves may step up after the actual
 // winning run has been awarded, not on the predicted flight of the ball.
 const awarded=late&&g.walkoffWin&&g.homeScore>g.awayScore&&p.leads.every(q=>q.progress>=3.999);
 if(!late||home||awarded){
  const count=Math.min(p.reserves.length-1,p.extras-(p.leads.length>0?1:0));
  for(let k=0;k<count;k++){
   const slot=k+(p.leads.length>0?1:0),sign=slot%2?-1:1,rank=Math.floor(slot/2);
   const approach=between(n,late?3.68+k*.043:3.47+k*.038,3.965);
   const advance=late?approach*.68+.32*between(age,k*.03,.4+k*.04):approach;
   const wait=1-advance,across=sign>0&&p.leads.length?rank+p.leads.length-1:rank;
   let x=sign*(2.13+across*2.58+wait*(late?3.5:.9))*unit;
   let z=-(sign>0?.65+across*.45:1.88+across*.86)*unit-wait*(late?1.98:.38);
   // The first hand stays at the plate. Leave the approach from third free.
   const lane=p.look.lane;
   if(!late&&slot>0){
    if(lane==='gate'){x=sign*(2.13+wait*.9)*unit;z=-(1.5+across*2.6)*unit;}
    if(lane==='arc'){x=sign*(2.13+across*1.4+wait)*unit;z=-(1.6+across*2.34)*unit;}
    if(lane==='line'){x=-(2.13+2.35*k+wait)*unit;z=-(1.7+.34*k)*unit;}
   }
   const kind=lane==='gate'?'lift':lane==='arc'?'wave':['tap','punch','spread'][(k+p.take)%3];
   const actor=place(r.fielders[8-k],p.reserves[1+k],x,z,k,kind,
     .56+.44*Math.cos(sec*7+k*1.3),late&&advance>.01&&advance<.98);
   if(!slot)greeter=actor;
  }
 }
 if(!home){
  const greeting=between(n,3.932,3.985);runner.head.rotation.y-=.43*greeting;
  pair(r,runner,greeter,greeting);
  return true;
 }
 runner.root.rotation.y=Math.PI-.95+.85*between(age,.58,.94);
 runner.head.rotation.y=-.42+.72*between(age,.45,.94);
 if(!mascot(runner))runner.root.position.y=0;
 const finish=between(age,.24,.59);
 if(p.look.lane==='gate'&&!mascot(runner)){
  const jump=bell(age,.28,.56,.87);
  runner.root.position.y+=.32*jump;runner.body.rotation.y+=.6*finish;
 }
 gesture(r,runner,p.plate,finish,sec);
 pair(r,runner,greeter,greeter&&p.leads.length||!late?1-between(age,.08,.37):bell(age,.13,.55,.79));
 return true;
}


// One cut to the field-facing lip of the actual dugout. Respect the existing
// standard vs full budget: the short cut remains entirely on the batter.
export function bench(r,g,cut,t,place,clear){
 if(cut.kind!=='homer'||cut.duration<1550||t<.70)return false;
 const p=sequence(g),entry=globalThis.NightStartingLineup?.entryRoute;
 if(!p||!entry||p.reserves.length<2)return false;
 if(p.look.end==='run')return false;
 if(p.look.end==='pitcher'&&g.pitcher){
  const side=g.side==='home'?'away':'home',u=sat((t-.70)/.30);
  const goal=r.fieldFocus.set(0,1.55,-18.4),eye=r.fieldPosition.set(-3.2+u,2.65,-12.5);
  if(!clear(eye,goal))return false;
  for(const a of r.players)a.root.visible=a.shadow.visible=false;
  const a=r.fielders[0];r.styleGamePlayer(a,g,side,g.pitcher);
  r.animatePlayer(a,0,18.4,Math.PI-.55,g.time,false);
  a.head.rotation.y+=.85*(1-between(u,.1,.8));a.head.rotation.x+=-.39+.91*between(u,.1,.95);
  a.body.rotation.x+=.19*between(u,.18,1);a._faceMood=-1;
  if(p.takeId==='pump')arm(r,a,1,.27,1.23,.32,between(u,.2,.68));
  r.camera.position.copy(eye);r.camera.lookAt(goal);r.camera.fov=r.camera.aspect<.85?49:38;
  r._cutFocus=goal;r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);return true;
 }
 const plan=entry(g.park,g.side,p.unit>1),[x,z]=plan.from,u=sat((t-.70)/.30);
 const count=Math.min(p.reserves.length,p.extras>2?3:2),a=r.camera.aspect;
 const goal=r.fieldFocus.set(x,1.74*p.unit,-z);
 const d=(a<.85?Math.max(12,4.6/a):8.8)*p.unit*(count>2?1.16:1);
 const eye=r.fieldPosition.set(x+plan.dx*d,3.4+p.take*.37,-z-plan.dz*d);
 if(!clear(eye,goal))return false;
 for(const actor of r.players)actor.root.visible=actor.shadow.visible=false;
 for(let j=0;j<count;j++){
  const v=(j-(count-1)*.5)*2.69*p.unit,actor=r.fielders[8-j],b=p.reserves[j+1]||p.reserves[0];
  const push=between(u,j*.15,.59+j*.15),step=.30+.96*push;
  place(actor,b,x+v*plan.dz+plan.dx*step,z-v*plan.dx+plan.dz*step,Math.atan2(plan.dx,plan.dz),push>0&&push<.94);
  if(actor.glove?.visible){actor._reactionGlove=true;actor.glove.visible=false;}
  gesture(r,actor,[p.plate,'punch','lift'][j],between(u,j*.08,.31+j*.08),u+.17*j);
 }
 r.camera.position.copy(eye);r.camera.lookAt(goal);r.camera.fov=a<.85?58:46;
 r._cutFocus=goal;r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);return true;
}
