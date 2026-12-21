import {closeFrame,closeFrameKey,closeReception,closePlayEnabled,closePlayMode,interpolateCloseThrow} from './close-play-state.js?v=393';
// Recorded values only: playback never runs the game simulation or emits events.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const copy=value=>value==null?value:JSON.parse(JSON.stringify(value));
const FRAME_LIMIT=385,HIGHLIGHT_FRAMES=1152,HIGHLIGHT_BYTES=4500000;
const bytes=value=>new TextEncoder().encode(JSON.stringify(value)).byteLength;
const contextKeys=['mode','difficulty','userHome','homePitcherIndex','awayPitcherIndex','battingIndex','pitchingStaff','teams','lineups','uniformKits','park','weather','wind','conditionSeed','inning','half','outs','outsNeeded','balls','strikes','totalInnings','home','away','homeScore','awayScore','homeHits','awayHits','homeErrors','awayErrors','bases','baseIds','basePitcherIds','power','bunt','cursor','stamina','pitchingStats','box','pitchHistory','lastPitch','pitchType','defense','shift','remoteDefense','remoteShift','handicap','variantRules','presentationMode','reduceMotion','crowdAttendance','timeOfDay','time','graphicsQuality','batFinished','next','manualRunning'];
const fixedContextKeys=['batter','pitcher','battingHand','defending','userSide','side','inMatch','isFixture','regularPlay','baseCoords','varietyFieldPositions','defensiveFieldPositions','crowdExcitement','pitchFatigue','batSize'];
function context(game,lighting){
 const out={};
 for(const key of contextKeys)if(game[key]!==undefined)out[key]=copy(game[key]);
 for(const key of fixedContextKeys)try{if(game[key]!==undefined)out[key]=copy(game[key]);}catch{}
 // The renderer contributes values only. Records never own scene/light objects,
 // and an optional presentation failure cannot block official gameplay.
 try{const value=lighting?.(game);if(value)out.replayLighting=copy(value);}catch{}
 return out;
}
function project(game,clip){
 // Inherit only stateless methods/getters, never the current live game's fields.
 const out=Object.create(Object.getPrototypeOf(game));
 for(const [key,value] of Object.entries(clip.context||context(game)))Object.defineProperty(out,key,{value:copy(value),writable:true,configurable:true,enumerable:true});
 for(const [key,value] of Object.entries({emit:()=>{},touch:null,paused:true,mirror:false,onlineGame:false,fastForward:false,spectate:false,autoDefense:false,autoBatting:false,resultCutsEnabled:false,liveCutsEnabled:false,centerFieldView:false,broadcastIntro:false,homeRunRunning:false}))Object.defineProperty(out,key,{value,writable:true,configurable:true,enumerable:true});
 return out;
}
const copyField=(f,details=false)=>({
 ball:copy(f.ball),fielders:(f.fielders||[]).map(copy),runners:(f.runners||[]).map(copy),throw:copy(f.throw)||null,
 manual:f.manual?{secured:f.manual.secured,holder:f.manual.holder,bag:f.manual.bag,fly:f.manual.fly,selection:[],userControlled:false,
  ...(details?{pickupAt:f.manual.pickupAt,bagAt:f.manual.bagAt,defenseTarget:f.manual.defenseTarget,initialBases:copy(f.manual.initialBases),lastThrow:copy(f.manual.lastThrow),lastOut:copy(f.manual.lastOut)}:{})}:null,
 ...(details&&closeFrame(f)?{closeVisual:copy(closeFrame(f))}:{}),
 trail:copy((f.trail||[]).slice(-14)),foul:f.foul,resolved:f.resolved,wallHit:f.wallHit,trajectory:f.trajectory,chaser:f.chaser,
 brokenBat:!!f.brokenBat,batFragmentSide:f.batFragmentSide,pitchLoose:f.pitchLoose,looseBall:copy(f.looseBall),maxTravel:f.maxTravel,landing:copy(f.landing),landingTime:f.landingTime,elapsed:f.elapsed,impact:copy(f.impact),outcome:f.outcome,overFence:!!f.overFence,greatPlay:copy(f.greatPlay)||null,reviewMoment:copy(f.reviewMoment)||null,contact3D:copy(f.contact3D),batterName:f.batterName
});
const mix=(a,b,u)=>a+(b-a)*u;
// Identical recorded-time mapping on both peers, independent of render FPS.
export function replayClock(seconds,rate,slowFrom,slowTo){
 let left=Math.max(0,seconds),clock=0;
 const slow=Math.min(.52,rate);
 if(!Number.isFinite(slowFrom)||!Number.isFinite(slowTo))return left*rate;
 const before=Math.max(0,slowFrom),end=Math.max(before,slowTo),first=before/rate;
 if(left<=first)return left*rate;
 left-=first;clock=before;
 const duration=(end-before)/slow;
 if(left<=duration)return clock+left*slow;
 return end+(left-duration)*rate;
}
const position=(a,b,u,ball=false)=>a?{...a,x:mix(a.x,b?.x??a.x,u),y:mix(a.y,b?.y??a.y,u),...(ball?{z:mix(a.z,b?.z??a.z,u)}:{})}:a;
const momentKey=f=>[f.resolved,f.wallHit,f.ball?.bounces,f.manual?.holder,f.throw?.from,f.throw?.base,f.throw?.duration,f.throw?f.throw.t>=Math.max(0,f.throw.release||0):'',(f.fielders||[]).map(p=>p.action?[p.action.type,p.action.time,p.action.success].join(':'):'').join('/'),(f.runners||[]).map(r=>[r.id,r.base,r.out,r.scored,r.slide?.time,Object.entries(r.touchedAt||{}).map(([base,time])=>base+'@'+time).join(',')].join(':')).join('/'),f.greatPlay?.time,f.reviewMoment?.time].join('|');
function thin(frames,limit){
 while(frames.length>limit){
  let removed=false;
  for(let i=1;i<frames.length-1&&frames.length>limit;i+=2)if(!frames[i]._moment){frames.splice(i,1);removed=true;}
  if(!removed){frames.splice(1,1);} // bounded even on malformed/event-spam recordings
 }
 return frames;
}
const ordinary=g=>!!g&&(typeof g.qualityMatch==='boolean'?g.qualityMatch:g.mode==='match'&&!g.variety&&!g.realBoard&&!g.derby&&!g.career&&!g.challenge&&!g.umpireMode&&!g.timeAttack&&!g.campaign&&!g.worldFixture&&!g.apbcFixtureId&&!g.ctFixture&&!g.competition&&!g.survival&&!g.draftBattle&&!g.conquest&&!g.scrimmageGame&&!g.farmGame&&!g.allstarEvent);
const outcomeLabels={hr:'本塁打',single:'安打',buntsingle:'バント安打',double:'二塁打',triple:'三塁打',doubleplay:'併殺',flyout:'フライアウト',groundout:'ゴロアウト',forceout:'フォースアウト',buntout:'バントアウト',strikeout:'三振',walk:'四球',sacfly:'犠牲フライ',sacrificefly:'犠牲フライ',sacrifice:'犠打',error:'失策'};
export class PlayReview {
 reset(){this.record=null;this.clip=null;this.playback=null;this.pitchRecord=null;this.lastOutcome=null;this.finalized=false;this.library=[];this.owner=null;this.generation=(this.generation||0)+1;this.serial=0;this.bytes=0;}
 constructor({lighting}={}){this.lighting=typeof lighting==='function'?lighting:null;this.reset();}
 own(game){if(this.owner&&this.owner!==game)this.reset();this.owner=game;}
 capturePitch(game){
  if(!game||game.replayView||this.playback||!game.pitch||!['windup','pitch','miss'].includes(game.phase))return;
  this.own(game);
  const pitch=game.pitch;
  if(this.pitchRecord?.pitchRef!==pitch){
   this.lastOutcome=null;
   this.pitchRecord={pitchRef:pitch,key:this.generation+'/'+(++this.serial),start:Number(game.time)||0,context:context(game,this.lighting),samples:[],pitch:copy(pitch),score:{home:game.homeScore||0,away:game.awayScore||0}};
  }
  const rec=this.pitchRecord,elapsed=Math.max(0,((Number(game.time)||0)-rec.start)/1000),last=rec.samples.at(-1);
  const sample={elapsed,phase:game.phase,phaseTime:game.phaseTime||0,progress:Math.max(0,pitch.progress||0),swingAge:game.swingAge||0,swung:!!pitch.swung};
  const boundary=!last||last.phase!==sample.phase||last.swung!==sample.swung||Math.floor(last.progress*10)!==Math.floor(sample.progress*10);
  if(boundary)sample._moment=true;
  if(!last||elapsed-last.elapsed>=1/24||boundary){
   if(last&&elapsed===last.elapsed)rec.samples[rec.samples.length-1]=sample;else rec.samples.push(sample);
   thin(rec.samples,100);
  }
  rec.pitch=copy(pitch);
 }
 leadIn(game){
  const p=this.pitchRecord;
  if(!p||p.pitchRef!==game.pitch||p.context.inning!==game.inning||p.context.half!==game.half)return null;
  const lead={pitch:copy(game.pitch||p.pitch),samples:copy(p.samples),duration:Math.max(0,((Number(game.time)||0)-p.start)/1000)};
  if(!lead.samples.length)return null;
  if(game.phase==='field'){
   const sample={elapsed:lead.duration,phase:'pitch',phaseTime:(game.pitch.progress||0)*(game.pitch.duration||1),progress:game.pitch.progress||0,swingAge:game.swingAge||0,swung:!!game.pitch.swung,_moment:true};
   if(lead.samples.at(-1).elapsed===sample.elapsed)lead.samples[lead.samples.length-1]=sample;else lead.samples.push(sample);
  }
  lead.duration=Math.max(lead.duration,lead.samples.at(-1).elapsed);
  return lead;
 }
 capture(game,final=false){
  const f=game?.field;
  if(!f||f.foul||!['field','result'].includes(game.phase))return null;
  this.own(game);
  if(this.record?.field!==f){
   this.lastOutcome=null;
   const p=this.pitchRecord;
   this.record={field:f,key:p?.pitchRef===game.pitch?p.key:this.generation+'/'+(++this.serial),frames:[],score:game.homeScore+game.awayScore,scoreBefore:{home:game.homeScore,away:game.awayScore},context:p?.pitchRef===game.pitch?copy(p.context):context(game,this.lighting),leadIn:this.leadIn(game)};
   this.clip=null;
  }
  const rec=this.record,frames=rec.frames,last=frames.at(-1),details=closePlayEnabled(game),stamp=momentKey(f)+(details?'|'+closeFrameKey(f):''),moment=stamp!==rec.lastMoment;rec.lastMoment=stamp;
  if(last&&f.elapsed-last.elapsed<1/24&&!final&&!moment)return this.clip;
  const frame=copyField(f,details);if(moment||final)frame._moment=true;
  if(final&&last&&frame.elapsed-last.elapsed<.001)frames[frames.length-1]=frame;else if(!last||frame.elapsed>=last.elapsed)frames.push(frame);
  thin(frames,FRAME_LIMIT);
  if(final&&game.baseCall?.pending)return null;
  if(final&&ordinary(game)&&frames.length>1){
   // Keep the most recent completed record (sharing our already copied frames),
   // even when an ordinary out does not qualify for a live replay. Only the
   // engine's actual ended state promotes it to the protected final highlight.
   this.lastOutcome=this.makeClip(game,{frames,hit:copy(game.hit),leadIn:rec.leadIn,context:rec.context,key:rec.key,scoreBefore:rec.scoreBefore});
   delete this.lastOutcome.teams;delete this.lastOutcome.lineups;
  }
  const highlight=final&&game.resultCutsEnabled&&f.greatPlay?.confirmed&&['robbery','laser','jump','dive','wall','stop'].includes(f.greatPlay.type)?f.greatPlay:null;
  const close=final&&game.resultCutsEnabled&&!game.variety&&!game.umpireMode&&f.reviewMoment&&!f.manual?.closeCall?.reviewed&&Math.abs(f.reviewMoment.gap??1)<.12;
  if(final&&frames.length>1&&(game.homeScore+game.awayScore>rec.score||highlight||close||game.resultCutsEnabled&&f.outcome==='hr')){
   this.save(game,{frames,hit:copy(game.hit),leadIn:rec.leadIn,context:rec.context,key:rec.key,scoreBefore:rec.scoreBefore,highlight:highlight?{fielder:highlight.fielder,time:highlight.time,type:highlight.type}:null});
   this.archive(game,this.clip);
  }else if(final&&ordinary(game)&&frames.length>1&&(f.outcome==='hr'||f.greatPlay?.confirmed||f.outcome==='doubleplay'||game.walkoffWin)){
   // Fast/automatic matches retain reviewable records without pausing gameplay.
   const clip=this.makeClip(game,{frames,hit:copy(game.hit),leadIn:rec.leadIn,context:rec.context,key:rec.key,scoreBefore:rec.scoreBefore,highlight:f.greatPlay?.confirmed?copy(f.greatPlay):null});this.archive(game,clip);
  }else if(final){
   // A reviewed play can lose its score/HR/highlight status. Remove its former
   // title as well as the one-shot clip; never leave an overturned winning hit.
   this.library=this.library.filter(item=>item.key!==rec.key);this.bytes=this.library.reduce((n,item)=>n+item.bytes,0);
   if(this.clip?.key===rec.key)this.clip=null;
  }
  if(final)rec.finalStamp=[f.outcome,game.homeScore,game.awayScore,game.outs].join('/');
  if(!game.onlineGame&&game.presentationMode==='fast')return null;
  if(!game.onlineGame&&game.presentationMode==='standard'&&this.clip&&!this.clip.highlight&&this.clip.hit?.kind!=='hr'&&this.clip.summary?.importance<60)return null;
  return this.clip;
 }
 makeClip(game,recording){
  return {schemaVersion:2,context:recording.context||context(game,this.lighting),closeMoment:copy(game.field?.reviewMoment)||null,...recording,teams:copy(game.teams),lineups:copy(game.lineups),bases:game.bases.slice(),half:game.half,inning:game.inning,outs:game.outs,homeScore:game.homeScore,awayScore:game.awayScore};
 }
 save(game,recording){this.clip={game,...this.makeClip(game,recording)};}
 saveCurrentPlay(game){
  const rec=this.record;if(!rec||rec.field!==game.field||!rec.frames.length)return false;
  const pose=copyField(game.field,closePlayEnabled(game)),frames=rec.frames.slice(),last=frames.at(-1);
  if(last&&pose.elapsed-last.elapsed<.001)frames[frames.length-1]=pose;else frames.push(pose);
  const call=game.baseCall,closeMoment=call?.pending?{base:call.base,time:call.time,runnerId:call.runnerId}:game.field.reviewMoment;
  const near=closeMoment?frames.filter(f=>f.elapsed>=closeMoment.time-1.35&&f.elapsed<=closeMoment.time+.35):frames,clipFrames=near.length>=2?near:frames;
  if(clipFrames.length<2)return false;
  this.save(game,{frames:clipFrames,closeMoment,challenge:true,hit:copy(game.hit),context:rec.context});return true;
 }
 captureWalk(game){
  this.own(game);this.save(game,{pitch:copy(game.pitch)});
  const p=this.pitchRecord;if(!ordinary(game)||!p||p.pitchRef!==game.pitch)return;
  // Preserve the legacy four-ball live clip/wire shape; only the independent
  // result archive gains its recorded introduction and scoring context.
  this.lastOutcome=this.makeClip(game,{key:p.key,pitch:copy(game.pitch),pitchOutcome:'walk',context:p.context,leadIn:this.leadIn(game),scoreBefore:p.score});
  delete this.lastOutcome.teams;delete this.lastOutcome.lineups;this.archive(game,this.lastOutcome);
 }
 captureOutcome(game){
  if(!game||this.playback||game.replayView||!['result','ended'].includes(game.phase)||game.baseCall?.pending)return;
  if(game.phase==='ended'){this.finalize(game);return;}
  if(game.field){
   const rec=this.record,f=game.field,stamp=[f.outcome,game.homeScore,game.awayScore,game.outs].join('/');
   if(f.resolved&&rec?.field===f&&rec.finalStamp!==stamp&&game.phase==='result')this.capture(game,true);
   return;
  }
  const p=this.pitchRecord;if(!ordinary(game)||!p||p.pitchRef!==game.pitch||p.outcomeCaptured)return;
  const k=game.pitch?.strikeCelebration;if(!k)return;
  p.outcomeCaptured=true;
  const lead=this.leadIn(game);if(!lead)return;
  const clip=this.makeClip(game,{key:p.key,pitch:copy(game.pitch),leadIn:lead,context:p.context,scoreBefore:p.score,pitchOutcome:'strikeout',strikeout:copy(k)});
  this.lastOutcome=clip;delete this.lastOutcome.teams;delete this.lastOutcome.lineups;
  if(k.level>=2||game.outs>=game.outsNeeded&&game.inning>=game.totalInnings)this.archive(game,clip);
 }
 finalize(game){
  if(this.owner!==game||game?.phase!=='ended'||this.finalized||game.baseCall?.pending)return;
  this.finalized=true;
  if(this.lastOutcome)this.archive(game,{...this.lastOutcome,deciding:true});
  this.lastOutcome=null;
 }
 archive(game,clip){
  if(!ordinary(game)||!clip||clip.challenge||game.baseCall?.pending)return;
  const rec=this.record,first=clip.scoreBefore||rec?.scoreBefore||{home:clip.homeScore,away:clip.awayScore},before=first.home-first.away,after=clip.homeScore-clip.awayScore;
  const runs=clip.homeScore+clip.awayScore-first.home-first.away,kind=clip.pitchOutcome||clip.frames?.at(-1)?.outcome||clip.hit?.kind||'';
  const tie=runs>0&&after===0,lead=runs>0&&before!==0&&Math.sign(before)!==Math.sign(after)&&after!==0,walkoff=!!game.walkoffWin;
  const deciding=!!clip.deciding,importance=(deciding?125:walkoff?110:lead?85:tie?70:kind==='hr'?60:clip.highlight?55:clip.closeMoment?.base===4?50:kind==='strikeout'?45:kind==='doubleplay'?40:20)+Math.min(12,runs*3);
  const summary={id:clip.key||this.generation+'/'+(++this.serial),inning:clip.inning,half:clip.half,batter:clip.context?.batter?.name||'',result:outcomeLabels[kind]||kind||'好プレー',runs,home:clip.homeScore,away:clip.awayScore,importance,walkoff,tie,lead,deciding};
  if(clip.hit?.kind==='live'&&!kind)return;
  const safe={...clip,summary};delete safe.game;safe.frames=copy(clip.frames);safe.context=copy(clip.context);safe.leadIn=copy(clip.leadIn);safe.teams=undefined;safe.lineups=undefined;
  const item=copy(safe);item.bytes=bytes(item);
  const old=this.library.findIndex(x=>x.summary.id===summary.id);if(old>=0)this.library.splice(old,1);
  this.library.push(item);
  const max=game.graphicsQuality==='low'?3:6;
  const total=()=>this.library.reduce((r,x)=>({bytes:r.bytes+x.bytes,frames:r.frames+(x.frames?.length||0)+(x.leadIn?.samples?.length||0)}),{bytes:0,frames:0});
  let budget=total();
  while(this.library.length>max||budget.bytes>HIGHLIGHT_BYTES||budget.frames>HIGHLIGHT_FRAMES){
   if(this.library.length===1){const only=this.library[0];if((only.frames?.length||0)>24){thin(only.frames,Math.floor(only.frames.length*.75));only.bytes=bytes({...only,bytes:undefined});}else{this.library=[];break;}}
   else{let drop=0;for(let i=1;i<this.library.length;i++)if(this.library[i].summary.importance<this.library[drop].summary.importance)drop=i;this.library.splice(drop,1);}
   budget=total();
  }
  this.bytes=total().bytes;
  if(this.clip?.key===clip.key)this.clip.summary=summary;
 }
 highlights(game){this.finalize(game);return this.owner===game?this.library.map(x=>({...x.summary})):[];}
 openHighlight(game,id,view){
  if(this.owner!==game||this.playback||game.phase!=='ended')return false;
  const item=this.library.find(x=>x.summary.id===id);if(!item)return false;
  const views=this.views(id),preferred=view||item.view||globalThis.NightMatchPolish?.replayView(item),angle=views.includes(preferred)?preferred:views[0];
  this.clip={game,...copy(item),archived:true};return this.open(game,angle,{leadIn:true});
 }
 views(id){
  const clip=this.library.find(x=>x.summary.id===id);if(!clip)return [];
  const views=clip.frames?.length?['flight','infield','outfield','overhead']:[];
  if(clip.pitch||clip.leadIn?.samples?.length)views.push('pitcher','catcher','batter');
  if(clip.leadIn?.samples?.length&&clip.frames?.some(f=>f.contact3D?.point&&f.elapsed<=.23))views.push('contact');
  return views.length?views:['pitch'];
 }
 setView(view){
  const replay=this.playback;if(!replay?.clip.archived||!this.views(replay.clip.summary?.id).includes(view))return false;
  // Selecting an angle restarts this recorded clip so short contact/pitch
  // segments can actually be viewed. No live inputs, clock or score is touched.
  replay.view=view;replay.clock=0;replay.index=0;replay.pitchIndex=0;this.frame(0);return true;
 }
 open(game,view=null,{leadIn=!game?.onlineGame}={}){
  const clip=this.clip;if(!clip||clip.game!==game)return false;
  const {pitch,frames}=clip;if(!pitch&&!frames?.length)return false;
  view=view||clip.view||globalThis.NightMatchPolish?.replayView(clip)||'outfield';
  const useLead=!!(leadIn&&!clip.challenge&&clip.leadIn?.samples?.length),projected=project(game,clip);
  const details=closePlayMode(game);
  projected.closePlayPresentationEnabled=details;
  // The exhibition is eligible for player art, not for close-play rules.
  // Carry this only on the view: no new context, save or protocol fields.
  if(game.regularPlay&&game.competition==='apbc2026'&&!game.apbcFixtureId&&!game.worldFixture&&!game.onlineGame&&!game.mirror)projected.playerExhibition04=true;
  // Derive the arc once from the recorded world positions, including online clips.
  if((clip.hit?.kind==='hr'||frames?.at(-1)?.outcome==='hr')&&frames?.length>1){
   const arc=[{x:0,y:0,z:1}];
   for(const frame of frames){
    const b=frame.ball;if(!b||!Number.isFinite(b.x+b.y+b.z))continue;
    if(Math.hypot(b.x,b.y)<Math.hypot(arc.at(-1).x,arc.at(-1).y)-.3)break;
    arc.push({x:b.x,y:b.y,z:Math.max(0,b.z)});
    if(b.bounces||b.z<=0)break;
   }
   if(arc.length>2){
    const apex=arc.reduce((a,b)=>a.z>b.z?a:b);
    projected.homerPath={arc,apex,end:arc.at(-1)};
   }
  }
  Object.assign(projected,{phase:pitch?'pitch':'field',replayView:view,replayContact3D:copy(frames?.find(f=>f.contact3D?.point)?.contact3D)||null,replayCloseMoment:copy(clip.closeMoment)||null,replayChallenge:!!clip.challenge,replayHighlight:copy(clip.highlight)||null,hit:copy(clip.hit),field:pitch?null:copyField(frames[0],details),pitch:pitch?copy(pitch):copy(clip.leadIn?.pitch)||null,phaseTime:0,inning:clip.inning,half:clip.half,outs:clip.outs,homeScore:clip.homeScore,awayScore:clip.awayScore,bases:clip.bases.slice()});
  const span=pitch?0:frames.at(-1).elapsed-frames[0].elapsed;
  this.playback={clip,projected,details,clock:0,index:0,pitchIndex:0,wasPaused:game.paused,view,useLead,leadDuration:useLead?clip.leadIn.duration:0,rate:clip.challenge?.52:Math.max(.82,span/3.4)};
  this.clip=null;game.paused=true;return true;
 }
 close(){if(this.playback)this.playback.clip.game.paused=this.playback.wasPaused;this.playback=null;}
 frame(dt,now=performance.now()){
  const replay=this.playback;if(!replay)return null;
  const {clip,projected,details}=replay,moment=clip.closeMoment||clip.highlight,leadDuration=replay.leadDuration||0;
  const near=moment&&clip.frames&&Math.abs(clip.frames[0].elapsed+replay.clock-leadDuration-moment.time)<1.1;
  if(Number.isFinite(replay.syncStart)){
   const relative=moment&&clip.frames?moment.time-clip.frames[0].elapsed:NaN;
   replay.clock=replayClock((now-replay.syncStart)/1000,replay.rate,relative-1.1,relative+1.1);
  }else replay.clock+=Math.max(0,Math.min(200,dt))*.001*(replay.clock<leadDuration?1:near?Math.min(.52,replay.rate):replay.rate);
  projected.time=(Number(clip.context?.time)||0)+replay.clock*1000;
  if(replay.useLead&&replay.clock<leadDuration){
   const samples=clip.leadIn.samples;while(details&&replay.pitchIndex>0&&samples[replay.pitchIndex].elapsed>replay.clock)replay.pitchIndex--;while(replay.pitchIndex<samples.length-1&&samples[replay.pitchIndex+1].elapsed<=replay.clock)replay.pitchIndex++;
   const a=samples[replay.pitchIndex],b=samples[replay.pitchIndex+1]||a,u=a===b||a.phase!==b.phase?0:clamp((replay.clock-a.elapsed)/Math.max(.000001,b.elapsed-a.elapsed),0,1);
   projected.phase=a.phase;projected.replayView=['pitcher','catcher','batter','contact'].includes(replay.view)?replay.view:'pitch';projected.field=null;projected.hit=null;projected.phaseTime=mix(a.phaseTime,b.phaseTime,u);projected.swingAge=mix(a.swingAge,b.swingAge,u);
   projected.pitch={...copy(clip.leadIn.pitch),progress:mix(a.progress,b.progress,u),swung:a.swung};return {game:projected,time:replay.clock*1000};
  }
  if(clip.pitch){
   if(replay.useLead){if(replay.clock>leadDuration+.55)return null;projected.phase='result';projected.pitch=copy(clip.pitch);projected.phaseTime=(replay.clock-leadDuration)*1000;projected.swingAge=(clip.leadIn.samples.at(-1).swingAge||0)+projected.phaseTime;return {game:projected,time:replay.clock*1000};}
   const duration=clip.pitch.duration/1000,progress=replay.clock/duration;
   if(progress>1.24+.4/duration)return null;projected.pitch.progress=Math.min(1.24,progress);return {game:projected,time:replay.clock*1000};
  }
  const frames=clip.frames,last=frames.at(-1),time=frames[0].elapsed+Math.max(0,replay.clock-leadDuration);
  projected.phase='field';projected.replayView=replay.view;projected.hit=copy(clip.hit);projected.field||=(copyField(frames[0],details));projected.pitch=copy(clip.leadIn?.pitch)||null;
  projected.phaseTime=time*1000;projected.swingAge=(clip.leadIn?.samples?.at(-1)?.swingAge||0)+Math.max(0,replay.clock-leadDuration)*1000;
  projected.replayAngle=clip.challenge||details&&clip.closeMoment&&[1,2,4].includes(clip.closeMoment.base)?0:moment?time>=moment.time+.58&&last.elapsed>=moment.time+.63?2:time>=moment.time+.08?1:0:clip.hit?.kind==='hr'&&time>frames[0].elapsed+(last.elapsed-frames[0].elapsed)*.48?1:0;
  if(time>last.elapsed+.45*replay.rate)return null;
  while(details&&replay.index>0&&frames[replay.index].elapsed>time)replay.index--;
  while(replay.index<frames.length-1&&frames[replay.index+1].elapsed<=time)replay.index++;
  const a=frames[replay.index],b=frames[replay.index+1]||a,u=a===b?0:clamp((time-a.elapsed)/(b.elapsed-a.elapsed),0,1);
  if(details)delete projected.field.closeVisual; // seeking before an event must remove the later observation
  Object.assign(projected.field,copyField(a,details),{elapsed:Math.min(time,last.elapsed),ball:position(a.ball,b.ball,u,true),runners:a.runners.map(p=>position(copy(p),b.runners.find(q=>q.id===p.id),u)),fielders:a.fielders.map((p,i)=>position(copy(p),b.fielders[i],u)),resolved:a===last});
  if(details){
   let th=interpolateCloseThrow(a.throw,b.throw,u);
   const arrival=closeReception(b);
   if(a.throw&&arrival&&arrival.fromIndex===a.throw.fromIndex&&arrival.receiver===a.throw.receiver&&
      arrival.arrival>=a.elapsed-1e-6&&arrival.arrival<=b.elapsed+1e-6){
    if(time>=arrival.arrival&&Number.isFinite(arrival.to?.x+arrival.to?.y+arrival.to?.z)){
     th={...a.throw,t:a.throw.duration};
     projected.field.closeVisual={...projected.field.closeVisual,reception:copy(arrival)};
     // At sparse recorded boundaries, put the visible ball at the arrival
     // point on the exact recorded clock. Do not pull a verdict forward.
     Object.assign(projected.field.ball,arrival.to);
    }else if(th===a.throw)th={...a.throw,t:Math.min(a.throw.duration,a.throw.t+(time-a.elapsed))};
   }
   projected.field.throw=th||null;
   projected.closePlayClock=time; // can advance a catch/slide tail without changing clip duration
   // Requested before any pose math, and independent of prior render traversal.
   // All values are reconstructed from this clip, never from the live game.
   for(let i=0;i<projected.field.runners.length;i++){
    const r=projected.field.runners[i],next=b.runners.find(q=>q.id===r.id);
    if(next&&r.running&&Number.isFinite(r.progress+next.progress))r.progress=mix(r.progress,next.progress,u);
   }
  }
  return {game:projected,time:replay.clock*1000};
 }
}

export const CHALLENGES={
 gap:{title:'一塁から三塁へ',goal:'一塁走者を外野への打球で三塁まで進める',base:1,outs:0,park:'school-district-east'},
 tag:{title:'外野フライでタッチアップ',goal:'三塁走者を、フライ捕球後に本塁へ生還させる',base:3,outs:1,park:'tokyo-dome'},
 walkoff:{title:'前進守備を破る',goal:'同点の最終回。三塁走者を返してサヨナラ',base:3,outs:1,park:'school-district-west',defense:'in'}
};
export function challengeWon(id,field){
 const lead=(field?.runners||[]).find(r=>!r.batter);
 if(!lead||lead.out)return false;
 if(id==='gap')return !field.foul&&(lead.furthest??lead.base)>=3;
 if(id==='tag')return field.outcome==='flyout'&&lead.scored;
 return id==='walkoff'&&(!field.foul&&lead.scored||field.outcome==='hr');
}
export function hitReadout(hit){
 if(!Number.isFinite(hit?.exitKmh))return '';
 const {exitKmh,launchAngle,sprayAngle}=hit;
 const direction=Math.abs(sprayAngle)>45?(sprayAngle<0?'左ファウル':'右ファウル'):
  sprayAngle<=-32?'左翼':sprayAngle<=-13?'左中間':sprayAngle>=32?'右翼':sprayAngle>=13?'右中間':'中堅';
 return exitKmh+' km/h · '+launchAngle+'° · '+direction+(Number.isFinite(hit.spinBack)&&hit.spinBack>0?' · '+Math.round(hit.spinBack).toLocaleString('ja-JP')+'rpm':'');
}
