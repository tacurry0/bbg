/* Presentation only: official physics, positions, clocks and results are inputs. */
(()=>{
'use strict';
if(globalThis.NightPlayFeel)return;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),n=(x,d=0)=>Number.isFinite(x)?x:d;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const TYPES=['sweet','solid','jammed','tip','weak','bunt','graze'];
function contactKind(h){
 if(h?.buntContact)return 'bunt';if(h?.brokenBat||h?.jammed>.32)return 'jammed';if(h?.perfect)return 'sweet';
 if(h?.contact3D&&Math.abs(h.contact3D.vertical)>.78&&n(h.contactCore,.5)<.55)return 'graze';
 if(TYPES.includes(h?.contact3D?.kind))return h.contact3D.kind;
 const q=n(h?.contactQuality,.58),core=n(h?.contactCore,q),offset=n(h?.contactOffset);
 if(core>.64&&q>.60)return 'solid';
 if(Math.abs(offset)>.36)return offset>0?'tip':'jammed';
 return core<.46?'weak':'solid';
}
function sanitize(d={}){
 const v=(x,max)=>clamp(n(x),0,max),e=(x,choices,def='')=>choices.includes(x)?x:def;
 return {umpireId:typeof d.umpireId==='string'?d.umpireId.slice(0,36):'',hand:d.hand==='L'?'L':'R',side:d.side==='away'?'away':'home',
  contactType:e(d.contactType,TYPES,'solid'),contactKind:e(d.contactKind,['ground','liner','fly','blooper']),contactKmh:v(d.contactKmh,220),
  power:!!d.power,pitchKmh:v(d.pitchKmh,190),throwKmh:v(d.throwKmh,190),catchKmh:v(d.catchKmh,220),
  contactPosition:clamp(n(d.contactPosition,.66),0,1),contactVertical:clamp(n(d.contactVertical),-1,1),contactTiming:clamp(n(d.contactTiming),-1,1),contactSpeed:v(d.contactSpeed,150),
  deepFlight:!!d.deepFlight,ballPan:clamp(n(d.ballPan),-.75,.75),pan:clamp(n(d.pan),-.75,.75),
  result:e(d.result,['single','double','triple','hr','error','flyout','groundout','forceout','doubleplay','foul','buntsingle','sacrifice']),
  action:e(d.action,['jump','dive','wall','robbery','stop','bobble','pickup','catch','wild']),great:!!d.great,
  pressure:v(d.pressure,1),wall:e(d.wall,['metal','concrete','padded'],'padded'),hardGround:!!d.hardGround,surface:e(d.surface,['dirt','natural','artificial'],d.hardGround?'dirt':'natural'),impactKmh:v(d.impactKmh,220)};
}
function detail(g,event){
 const f=g?.field,b=f?.ball,th=f?.throw,p=g?.pitch,h=g?.hit;
 const speed=b?Math.hypot(n(b.vx),n(b.vy),n(b.vz))*3.6:0;
 const action=(f?.fielders||[]).map(a=>a.action).filter(Boolean).reduce((best,a)=>!best||a.time>best.time?a:best,null);
 const throwSpeed=th?n(th.distance,Math.hypot(n(th.to?.x)-n(th.from?.x),n(th.to?.y)-n(th.from?.y)))/Math.max(.1,n(th.duration,1)-n(th.release))*3.6:0;
 const park=g?.park,side=g?.side==='away'?'away':'home';
 return sanitize({umpireId:g?.umpireMode?'player':g?.umpireId,hand:g?.batter?.hand,side,contactKind:f?.trajectory,contactType:contactKind(h),contactKmh:h?.exitKmh,
  power:event==='swing'?!!(p?.swingPower??g?.power):!!h?.powerContact,pitchKmh:p?.speed,throwKmh:throwSpeed,catchKmh:f?(th?throwSpeed:n(action?.speedKmh,speed)):p?.speed,
  contactPosition:h?.contact3D?.axisPosition,contactVertical:h?.contact3D?.vertical,contactTiming:h?.contact3D?.timing,contactSpeed:h?.contact3D?.relativeSpeed,
  deepFlight:!!f?.landing&&Math.hypot(f.landing.x,f.landing.y)>Math.min(90,(park?.center||122)*.78),ballPan:b?clamp(n(event==='hit'||event==='perfect'||event==='field-call'?f?.landing?.x??b.x:b.x)/75,-.75,.75):p?clamp(n(p.targetX)*.42,-.75,.75):0,pan:side==='home'?.36:-.36,
  result:f?.outcome||h?.kind,action:action?.type,great:!!f?.greatPlay?.confirmed,pressure:g?.crowdExcitement?.(),wall:park?.customSpec?.wallMaterial,hardGround:b?globalThis.NightGame?.fieldSurface?.(park,b.x,b.y)==='dirt':park?.customSpec?.surface==='dirt'||!!park?.school,surface:b?globalThis.NightGame?.fieldSurface?.(park,b.x,b.y):undefined,impactKmh:speed});
}
function contactSound(d){
 const f={graze:[.38,1.37,12800,.062],sweet:[1.08,1.11,13500,.15],solid:[.82,1,7900,.14],jammed:[.48,.79,1900,.14],tip:[.53,1.23,10500,.10],weak:[.37,.87,2700,.11],bunt:[.30,1.12,4700,.08]}[d.contactType]||[.78,1,7000,.13];
 return {gain:f[0]*(d.power?1.04:1),rate:f[1],lowpass:f[2],duration:f[3],cheer:d.contactType==='sweet'?.48:d.contactType==='solid'?.23:.075,vibration:d.contactType==='sweet'?44:d.contactType==='solid'?20:d.contactType==='bunt'?6:8};
}
function swingVisual(h,age){
 const kind=contactKind(h),u=clamp(n(age)/.34,0,1),finish=kind==='sweet'?1.08:kind==='jammed'?.57:kind==='bunt'?.12:kind==='weak'?.72:kind==='tip'?.90:1;
 const c=h?.contact3D,beat=Math.sin(Math.PI*u),impact=Math.max(0,1-n(age)/.085);
 return {turn:finish*(h?.powerContact?1.14:1),follow:finish*smooth(u),brace:kind==='jammed'?beat*.25:kind==='weak'?beat*.10:0,
  bend:kind==='jammed'?.22*beat:0,reach:kind==='tip'?.18*beat:Math.max(0,-n(c?.timing))*.10*beat,slice:n(c?.side)*.08*beat,lift:n(c?.vertical)*.10*beat,
  trail:(kind==='sweet'&&h?.powerContact?.85:kind==='bunt'?0:.30)*impact,batFlex:(kind==='sweet'?.018:kind==='jammed'?.026:.009)*impact,
  contactPoint:c?.worldSpace==='pitch-scene'?c.point:null,early:Math.max(0,-n(c?.timing)),late:Math.max(0,n(c?.timing))};
}
function movePose(speed,running,turn=0){
 const u=clamp(n(speed)/7.5,0,1.4);
 return {pace:running?clamp(.40+.67*u,.45,1.35):0,lean:running?.05+.15*smooth(u):0,bank:clamp(n(turn),-1,1)*.20*smooth(u)};
}
function reactionPose(kind,age,span=.76){
 const t=clamp(n(age)/span,0,1),beat=t>=1?0:Math.sin(Math.PI*t),happy=['hit','great','win','score','out'].includes(kind);
 return {weight:beat,happy,raise:(kind==='great'||kind==='win'?1:.66)*beat,slump:happy?0:.22*beat};
}
function crowdLevels(g,base){
 if(!g||base.reaction==='review'||g.derby||g.realBoard)return base;
 const f=g.field,b=f?.ball,side=g.side==='away'?'away':'home';
 let atk=side==='home'?base.homeExcite:base.awayExcite,def=side==='home'?base.awayExcite:base.homeExcite,reaction=base.reaction;
 const scoreGap=Math.abs(n(g.homeScore)-n(g.awayScore)),late=n(g.inning,1)>=Math.max(2,n(g.totalInnings,9)-2),risp=!!g.bases?.[1]||!!g.bases?.[2],leverage=late&&scoreGap<=2;
 if(['aim','windup','pitch'].includes(g.phase)&&risp){atk=Math.max(n(atk),leverage?.72:.48);def=Math.max(n(def),leverage?.48:.26);}
 if(g.phase==='field'&&f){
  const deep=!f.foul&&!f.wallHit&&!b?.bounces&&!f.manual?.secured&&!f.throw&&['fly','liner','blooper'].includes(f.trajectory)&&Math.hypot(f.landing?.x||0,f.landing?.y||0)>Math.min(88,(g.park?.center||122)*.76);
  if(f.foul){atk=.24;def=.18;reaction='foul';}
  else if(f.throw?.base&&f.runners?.some(r=>!r.out&&!r.scored&&Math.abs(r.progress-f.throw.base)<.14)){atk=leverage?.43:.30;def=leverage?.45:.32;reaction='close';}
  else if(f.greatPlay?.confirmed){atk=.08;def=.94;reaction='great';}
  else if(deep){const p=smooth(clamp(f.elapsed/Math.max(.2,n(f.landingTime,1)),0,1));atk=.48+.48*p;def=.22+.18*p;reaction='flight';}
  else if(f.manual?.fly&&f.manual?.secured){atk=.10;def=.73;reaction='out';}
  else if(f.misplay){atk=.68;def=.17;reaction='hit';}
 }
 if(g.phase==='result'&&(f?.greatPlay?.confirmed||f?.outcome==='doubleplay')){atk=.08;def=.98;reaction='great';}
 else if(g.phase==='result'&&g.walkoffWin){atk=1;def=.05;reaction='hit';}
 else if(g.phase==='result'&&leverage&&['single','double','triple','hr','buntsingle'].includes(f?.outcome)){atk=Math.max(n(atk),.86);def=Math.min(n(def),.30);reaction='hit';}
 return {...base,reaction,homeExcite:side==='home'?atk:def,awayExcite:side==='away'?atk:def};
}
globalThis.NightPlayFeel=Object.freeze({contactKind,detail,sanitize,contactSound,swingVisual,movePose,reactionPose,crowdLevels});
})();
