/* Match polish v330: presentation helpers. No ball, runner or official clock
   is mutated; IDs, committed events and render-time state drive the detail. */
(()=>{
'use strict';
if(globalThis.NightMatchPolish)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const number=(v,f=0)=>Number.isFinite(v)?v:f;
function hash(value){
 let h=2166136261;for(const c of String(value??''))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;
}
function personality(profile){
 const h=hash(profile?.id??profile?.name??profile?.no);
 const power=clamp(number(profile?.power,65),0,100),run=clamp(number(profile?.run,65),0,100);
 return {id:String(profile?.id??profile?.no??''),headWidth:.96+(h%9)*.01,headHeight:.97+((h>>>5)%7)*.01,
  build:clamp(1+(power-run)*.0015,.93,1.08),hair:[0x231c18,0x493326,0x342b27,0x1c2025,0x655044][(h>>>9)%5],
  hairStyle:(h>>>14)%3,glove:[0x925a32,0x332b26,0x71442d,0xb18350,0x502d2b][(h>>>17)%5],
  bat:[0xe7c793,0xb57f48,0x372820,0xeedab3][(h>>>20)%4],stancePhase:(h%1000)/1000*Math.PI*2};
}
function surfaceAt(park,x,y){
 if(globalThis.NightGame?.fieldSurface)return NightGame.fieldSurface(park,x,y);
 const s=park?.customSpec?.surface;
 return s|| (park?.theme==='dome'?'artificial':park?.theme==='school-yard'?'dirt':Math.hypot(x,y)<42&&Math.abs(Math.abs(x)+y-38.8)<5?'dirt':'natural');
}
function visualSurface(park,x,y){
 if(park?.theme==='school-yard'||park?.customSpec?.surface==='dirt')return 'dirt';
 const baseDistance=Math.min(Math.hypot(x,y),Math.hypot(x-19.4,y-19.4),Math.hypot(x,y-38.8),Math.hypot(x+19.4,y-19.4));
 if(baseDistance<2.3||Math.hypot(x,y-18.4)<2.2)return 'dirt';
 return surfaceAt(park,x,y);
}
function weatherProfile(weather,indoor=false){
 const key=indoor?'clear':String(weather||'clear').toLowerCase();
 const rain=key==='rain'||key==='storm',cloud=rain||key==='cloudy'||key==='cloud'||key==='overcast';
 return {key:rain?'rain':cloud?'cloud':'clear',overcast:rain?.86:cloud?.65:0,keyLight:rain?.74:cloud?.83:1,
  skyLight:rain?.91:cloud?.98:1,exposure:rain?.94:cloud?.98:1,fog:rain?1.60:cloud?1.12:1};
}
function idlePose(profile,role,time,phaseTime,pressure,fatigue){
 const p=personality(profile),t=Math.max(0,number(time)),age=Math.max(0,number(phaseTime));
 const breath=Math.sin(t*.0028+p.stancePhase),f=clamp(number(fatigue),0,1);
 const inWindow=age<650?Math.sin(Math.PI*age/650):0;
 return {breath,lean:role==='pitcher'?f*.085:0,bob:breath*(.007+f*.006),look:Math.sin(t*.0019+p.stancePhase)*(.07+clamp(number(pressure),0,1)*.07),
  gesture:inWindow,batTap:role==='batter'&&age<450?Math.sin(Math.PI*age/450):0,signal:role==='catcher'&&age<520?Math.sin(Math.PI*age/520):0};
}
function replayView(clip){
 if(clip?.pitch)return 'pitch';
 if(clip?.challenge||clip?.closeMoment)return 'infield';
 if(clip?.highlight)return ['laser','robbery','wall'].includes(clip.highlight.type)?'outfield':'infield';
 const first=clip?.frames?.[0],hit=clip?.hit;
 if(hit?.kind==='hr'||first?.trajectory==='fly'||first?.trajectory==='blooper'||first?.trajectory==='liner')return 'flight';
 return 'infield';
}
function resultHold(data,g){
 if(g?.fastForward)return 0;
 const mode=!g?.onlineGame&&['standard','fast'].includes(g?.presentationMode)?g.presentationMode:'full';
 // Decision clocks (ABS/base challenges) are owned by the engine and untouched.
 if(mode==='fast')return data?.en==='HOME RUN'?350:data?.lastCount?500:0;
 if(mode==='standard')return data?.en==='HOME RUN'?850:data?.lastCount?900:['STRIKEOUT','DOUBLE PLAY','ROBBERY','LASER BEAM'].includes(data?.en)?650:/OUT/.test(data?.en||'')||data?.kind==='out'?350:0;
 if(data?.en==='HOME RUN')return g?.derby?0:1500;
 if(data?.lastCount)return 1250;
 if(['JUMPING CATCH','DIVING CATCH'].includes(data?.en))return 0;
 if(['STRIKEOUT','DOUBLE PLAY','ROBBERY','LASER BEAM'].includes(data?.en))return 1050;
 return /OUT/.test(data?.en||'')||data?.kind==='out'?650:0;
}
function qualityStep(state,ms,maxRatio){
 if(!Number.isFinite(ms)||ms<=0||ms>240)return state;
 const cap=Math.max(.1,number(maxRatio,1)),floor=Math.min(.85,cap);
 const q={avg:number(state?.avg,ms)*.94+ms*.06,slow:number(state?.slow),good:number(state?.good),ratio:clamp(number(state?.ratio,cap),floor,cap)};
 if(q.avg>25){q.slow+=ms;q.good=0;}else if(q.avg<18.3){q.good+=ms;q.slow=0;}else{q.slow=Math.max(0,q.slow-ms*.5);q.good=0;}
 if(q.slow>=1400&&q.ratio>floor+.01){q.ratio=Math.max(floor,q.ratio-.15);q.slow=0;}
 else if(q.good>=10000&&q.ratio<cap-.01){q.ratio=Math.min(cap,q.ratio+.10);q.good=0;}
 return q;
}
const calls=new WeakMap();
function noteCall(game,data){
 if(!game?.field||!['safe','out'].includes(data?.verdict)||!Number.isInteger(data.base)||data.base<1||data.base>4)return;
 calls.set(game,{field:game.field,base:data.base,verdict:data.verdict,at:number(game.time),fieldAt:number(game.field?.elapsed)});
}
function currentCall(game){
 const c=calls.get(game);
 if(!c||game.replayView||!game.field||c.field!==game.field||!['field','result','play-call'].includes(game.phase))return null;
 const age=number(game.time)-c.at;if(age<0)return null;
 return age<1050?{...c,age:age/1000}:null;
}
// Bounded local foley, sampled from real running/slide state. No sound
// decision is fed back into the host's simulation or network inputs.
function foleySpace(point,camera){
 const m=camera?.matrixWorld?.elements,p=camera?.position;if(!m||!p)return {pan:clamp(point.x/75,-.65,.65),attenuation:1};
 const dx=point.x-p.x,dz=-point.y-p.z,distance=Math.hypot(dx,p.y,dz),side=(dx*m[0]-p.y*m[1]+dz*m[2])/Math.max(6,distance);
 return {pan:clamp(side,-.72,.72),attenuation:clamp(1/(1+Math.max(0,distance-9)/28),.08,1)};
}
const footStates=new WeakMap();
function foley(game,contacts,camera){
 if(!game||!['field','windup','pitch','miss'].includes(game.phase)||game.fastForward||game.spectate||game.replayView||game.paused||game.derby||game.realBoard)return null;
 const f=game.phase==='field'?game.field:null,source=f||game.pitch;if(!source)return null;
 const elapsed=f?number(f.elapsed):number(game.time)/1000;
 let s=footStates.get(game);if(!s||s.source!==source||elapsed<s.elapsed-.15){s={source,elapsed,last:-1,slides:new Set(),contacts:new Set(),serial:hash([game.conditionSeed,game.inning,game.half,game.time].join('/'))};footStates.set(game,s);}
 s.elapsed=elapsed;
 for(const r of f?.runners||[]){
  const slide=r.slide;
  if(!slide||elapsed-slide.time<0||elapsed-slide.time>.30)continue;
  const id=r.id+'/'+slide.time;if(s.slides.has(id))continue;s.slides.add(id);s.last=elapsed;
  const v=foleySpace(r,camera);return {id:'slide/'+s.serial+'/'+id,kind:'slide',surface:visualSurface(game.park,r.x,r.y),wet:game.weather==='rain'&&game.park?.theme!=='dome',...v,gain:.20*v.attenuation};
 }
 // Renderer contacts come from support-foot transitions, after the pose is
 // applied. An empty contact list is a planted frame, not a timer fallback.
 if(Array.isArray(contacts)){
  const ready=contacts.filter(e=>e&&e.key&&!s.contacts.has(e.key)).map(e=>({...e,space:foleySpace(e,camera)})).sort((a,b)=>b.space.attenuation-a.space.attenuation);
  const events=[];
  for(const e of ready){s.contacts.add(e.key);if(s.contacts.size>128)s.contacts.delete(s.contacts.values().next().value);if(events.length<2&&e.space.attenuation>.16)events.push({id:'step/'+s.serial+'/'+e.key,kind:'step',surface:e.surface||visualSurface(game.park,e.x,e.y),wet:game.weather==='rain'&&game.park?.theme!=='dome',pan:e.space.pan,gain:.16*e.space.attenuation});}
  return events.length?events:null;
 }
 // Pitching and batting steps require an actual rendered support transition;
 // they never receive an elapsed-time fallback from an idle or missing pose.
 if(!f)return null;
 const runner=(f.runners||[]).find(r=>r.running&&!r.out&&!r.scored);
 const player=f.fielders?.[f.chaser],actor=game.defending?(player?.running?player:runner):(runner|| (player?.running?player:null));
 if(!actor)return null;
 // Vary cadence and volume with the actual visible athlete's speed.
 const speed=clamp(number(actor===player?actor.moveSpeed:actor.speed,6),0,10);
 if(elapsed-s.last<clamp(.42-.023*speed,.19,.42))return null;
 s.last=elapsed;
 const gain=(game.defending?.075:.095)*clamp(.65+speed*.055,.65,1.15);
 const v=foleySpace(actor,camera);return {kind:'step',surface:visualSurface(game.park,actor.x,actor.y),wet:game.weather==='rain'&&game.park?.theme!=='dome',pan:v.pan,gain:gain*v.attenuation};
}
globalThis.NightMatchPolish=Object.freeze({hash,personality,surfaceAt,visualSurface,weatherProfile,idlePose,replayView,resultHold,qualityStep,noteCall,currentCall,foley});
})();
