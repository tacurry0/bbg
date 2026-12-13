// NIGHTBALL / JP booth. Read-only observers: never a timing gate or a source of gameplay RNG.
// Counts only: not a single MP3 (or speech model) is requested before explicit use.
export const groups = Object.freeze({"opening":[5,2],"leadoff":[5,2],"two":[5,2],"full":[5,2],"called":[5,2],"swing":[5,2],"tip":[3,1],"walk":[5,2],"iw":[3,1],"hbp":[4,1],"forced":[4,2],"steal":[5,2],"caught":[5,2],"bunt":[4,1],"sac":[4,2],"buntHit":[4,2],"buntOut":[4,1],"ground":[5,0],"liner":[4,0],"fly":[5,0],"wall":[4,0],"single":[5,2],"outfield":[4,2],"double":[5,2],"groundRule":[3,1],"triple":[5,2],"dp":[5,2],"great":[5,2],"flyOut":[4,2],"lineOut":[4,1],"sacFly":[4,2],"groundOut":[4,2],"force":[4,1],"wild":[4,1],"bobble":[4,0],"error":[4,2],"throwHome":[5,0],"relay":[5,2],"homeClose":[4,0],"homeOut":[5,2],"homeSafe":[4,2],"review":[5,0],"changed":[5,2],"stands":[4,1],"pitcher":[5,2],"escape":[5,2],"first":[5,2],"tie":[5,2],"turn":[5,2],"ahead":[4,2],"score":[4,1],"hr":[6,2],"hrFirst":[5,2],"hrTie":[5,2],"hrTurn":[6,2],"hrAhead":[4,2],"slam":[6,2],"walkoff":[5,2],"walkoffHr":[5,2],"final":[5,1],"draw":[4,1],"foul":[4,0],"wildPitch":[3,1],"passed":[3,1]});
const asset = './assets/pack-commentary-ja/';
const safeLevel = s => Number.isFinite(s.commentaryVolume) ? Math.min(100,Math.max(0,Math.round(s.commentaryVolume))) : 80;
const mode = s => ['calls','both'].includes(s.commentaryJA) ? s.commentaryJA : 'off';
const valid = g => !!g?.qualityMatch && !!g.regularPlay && !g.onlineGame && !g.mirror && !g.remoteSide && !g.runningDemo && !g.umpireMode;
const barred = g => g.startBlocked || g.fastForward || g.spectate || g.replayView || g.paused && g.phase!=='ended' || g.field?.hrSkipped && g.phase==='result';
const seed = s => {let v=2166136261;for(let i=0;i<s.length;i++) v=Math.imul(v^s.charCodeAt(i),16777619);return v>>>0;};
const uid = (k,role,n) => k+'-'+role+String(n+1).padStart(2,'0');
const fromLog = {STEAL:'steal','STEAL OUT':'caught',WALK:'walk','INTENTIONAL WALK':'iw','HIT BY PITCH':'hbp','SACRIFICE BUNT':'sac','BUNT HIT':'buntHit','BUNT OUT':'buntOut',DOUBLE:'double','GROUND-RULE DOUBLE':'groundRule',TRIPLE:'triple','DOUBLE PLAY':'dp','LINE OUT':'lineOut','FLY OUT':'flyOut','SACRIFICE FLY':'sacFly','FORCE OUT':'force',ERROR:'error'};
const fieldLabels = new Set(['SINGLE','DOUBLE','TRIPLE','GROUND-RULE DOUBLE','SACRIFICE BUNT','BUNT HIT','BUNT OUT','DOUBLE PLAY','LINE OUT','FLY OUT','SACRIFICE FLY','OUT','OUT AT FIRST','FORCE OUT','ERROR','HOME RUN','FOUL']);
const pitchLabels = new Set(['STRIKE','BALL','SWING & MISS','FOUL TIP','STRIKEOUT','WALK']);
const headline = new Set(['hr','hrTurn','hrTie','hrFirst','hrAhead','slam','walkoffHr','walkoff','turn','tie','first','ahead']);
const observed = (g,id) => (g.playEvents||[]).some(e=>e.type===id);
const finalCall = g => !g.baseCall && (!g.field?.manual?.closeCall || g.field.manual.closeCall.done);
function before(g) {
 return {plate:g.plateAppearanceKey,home:g.homeScore,away:g.awayScore,strikes:g.strikes,balls:g.balls,
  bases:(g.bases||[]).slice(), outs:g.outs, field:g.field, pitch:g.pitch, relay:false, review:null};
}
// The scoreboard has already been committed. Do not read landing forecasts, ABS truth,
// a pending tag, player name guesses or past score differences from a previous half.
export function resultGroup(g,d,p) {
 const en=d?.en, f=g.field, hr=en==='HOME RUN';
 if (!en || g.baseCall || g.absCall || !p) return null;
 if (en==='CHALLENGE SUCCESS'||en==='CHALLENGE') return en==='CHALLENGE'?'stands':'changed';
 if (en==='WILD THROW') return f && observed(g,'wild') ? 'wild' : null;
 if (en==='MISPLAY') return f && observed(g,'bobble') ? 'bobble' : null;
 if (en==='WILD PITCH' && f?.pitchLoose==='wild-pitch') return 'wildPitch';
 if (en==='PASSED BALL' && f?.pitchLoose==='passed-ball') return 'passed';
 if (fieldLabels.has(en) && (!f?.resolved || !finalCall(g))) return null;
 if (pitchLabels.has(en) && !g.pitch?.callResult) return null;
 if (en==='FOUL') {
  if (p.strikes===2) return 'foul';
  if (g.strikes!==2) return null;
  return g.balls===3?'full':'two';
 }
 if (['BALL','STRIKE','SWING & MISS','FOUL TIP'].includes(en)) {
  if (g.balls===3 && g.strikes===2 && (p.strikes<2 || p.balls<3)) return 'full';
  return g.strikes===2 && p.strikes<2?'two':null;
 }
 if (en==='STRIKEOUT' && g.batFinished) {
  if (g.pitch?.foulTip) return 'tip';
  return d.celebration?.swung===true?'swing':d.celebration?.swung===false?'called':null;
 }
 if (!fieldLabels.has(en) && !Object.hasOwn(fromLog,en)) return null;
 const home=g.half==='bottom', diff=home ? g.homeScore-g.awayScore : g.awayScore-g.homeScore;
 let runs=home ? g.homeScore-p.home : g.awayScore-p.away;
 if (hr) {
  if (f?.outcome!=='hr' || !g.batFinished || !Number.isInteger(d.homeRunRuns) || d.homeRunRuns<1 || d.homeRunRuns>4) return null;
  runs=d.homeRunRuns;
 }
 if (runs>0 && g.batFinished) {
  const prior=diff-runs, shutout=prior===0 && (home?g.awayScore:g.homeScore)===0;
  if (g.walkoffWin && home && diff>0 && g.inning>=g.totalInnings) return hr?'walkoffHr':'walkoff';
  if (hr) {
   if (runs===4 && (p.bases.filter(Boolean).length===3 || f.runners?.filter(r=>r.start>0).length===3)) return 'slam';
   return shutout?'hrFirst':prior<0 && diff>0?'hrTurn':prior<0 && diff===0?'hrTie':prior===0?'hrAhead':'hr';
  }
  if ((en==='WALK'||en==='HIT BY PITCH') && p.bases.filter(Boolean).length===3) return 'forced';
  if (shutout) return 'first';
  if (prior<0 && diff===0) return 'tie';
  if (prior<0 && diff>0) return 'turn';
  if (prior===0) return 'ahead';
  if (en!=='SACRIFICE FLY' && en!=='SACRIFICE BUNT') return 'score';
 }
 if (en==='DOUBLE PLAY') return g.outs-(f.outsAtContact??p.outs)>=2?'dp':null;
 if (g.outs>=g.outsNeeded && g.outs>p.outs && (p.bases[1]||p.bases[2]) && runs===0) return 'escape';
 if (en==='SINGLE') return Number(f?.maxTravel)>=60?'outfield':'single';
 if (en==='OUT'||en==='OUT AT FIRST') return f?.outcome==='forceout'?'force':f?.outcome==='groundout' && f.trajectory==='ground'?'groundOut':null;
 if ((en==='FLY OUT'||en==='LINE OUT') && f?.greatPlay?.confirmed && f.outcome==='flyout') return 'great';
 return fromLog[en]||null;
}
const labels={
 ja:['日本語の実況','実況なし','実況のみ','実況＋解説','実況・解説音量','二人の声を試聴','試聴を停止','音声の出典','試聴にはサウンドと音量が必要です','音声を読み込めませんでした'],
 'zh-TW':['日語實況','關閉','僅實況','實況＋球評','實況音量','試聽兩位主播','停止試聽','聲音來源','請開啟音效並提高音量','無法載入音訊'],
 ko:['일본어 중계','사용 안 함','캐스터','캐스터＋해설','중계 음량','두 목소리 듣기','듣기 중지','음성 출처','소리를 켜고 음량을 올리세요','오디오를 불러오지 못했습니다']
};
export class JapaneseDesk {
 constructor(audio,settings) {
  this.audio=audio; this.s=settings; this.cache=new Map(); this.loads=new Map(); this.seq=0;
  this.reset(null);
 }
 reset(g) {
  this.stop(); this.g=g; this.active=false; this.lastPhase=''; this.previousPitch=null; this.play=null; this.playSeq=0;
  this.subs=g?.substitutions?.length||0; this.variants=new Map(); this.seen=new Set();
  this.first=g?.phase==='intro'||g?.phase==='change'; this.gameSeed=seed(String(g?.conditionSeed??'')+'ja-booth');
  this.lastAt=-100; this.asideAt=-100; this.halfKey=''; this.opened=false; this.final=false;
 }
 get speaking(){return !!this.source && !this.previewing;}
 controls(scope,g) {
  if (scope!=='home' && (scope!=='match'||!valid(g))) return '';
  const t=labels[this.s.language]||labels.ja,level=safeLevel(this.s);
  return '<div class="audio-settings" data-no-localize><label for="commentary-ja" class="setting-label">'+t[0]+'</label>'+
   '<select class="field-select" id="commentary-ja">'+['off','calls','both'].map((value,n)=>'<option value="'+value+'"'+(value===mode(this.s)?' selected':'')+'>'+t[n+1]+'</option>').join('')+'</select>'+
   '<div class="setting-slider"><label for="commentary-volume">'+t[4]+' <output id="commentary-level">'+level+'%</output></label><input type="range" min="0" max="100" step="1" value="'+level+'" id="commentary-volume"></div>'+
   '<div class="audio-preview-buttons"><button type="button" id="commentary-hear">'+t[5]+'</button></div>'+
   '<details class="audio-credits"><summary>'+t[7]+'</summary><p>NIT ATR503 M001 / Mei · CC BY 3.0</p><a href="'+asset+'credits.txt" target="_blank" rel="noopener">HTS Working Group · MMDAgent ↗</a></details></div>';
 }
 bind(root,save,toast) {
  const select=root.querySelector('#commentary-ja'); if(!select)return;
  const range=root.querySelector('#commentary-volume'),btn=root.querySelector('#commentary-hear'),t=labels[this.s.language]||labels.ja;
  select.onchange=()=>{this.stop();this.s.commentaryJA=select.value;save();};
  range.oninput=()=>{this.s.commentaryVolume=Number(range.value);root.querySelector('#commentary-level').textContent=range.value+'%';save();};
  btn.onclick=()=>{
   if(this.previewing){this.stop();return;}
   if(!this.audible()){toast(t[8]);return;}
   this.audio.unlock();this.stop();this.previewing=true;btn.textContent=t[6];this.previewEnd=()=>{btn.textContent=t[5];};
   const fail=()=>{if(this.previewing){this.stop();toast(t[9]);}};
   const second=()=>this.queue('hrTurn-a02',10,true,()=>this.stop(),fail);
   this.queue('hrTurn-j01',10,true,second,fail);
  };
 }
 audible(){return !!this.s.sound && Number(this.s.soundVolume)>0 && safeLevel(this.s)>0 && !globalThis.document?.hidden;}
 stop() {
  ++this.seq; this.pending=false;this.after=null;this.priority=0;this.currentGroup='';
  if(this.source){
   const v=this.source;this.source=null;
   try{const t=this.audio.context.currentTime;v.gain.gain.cancelScheduledValues(t);v.gain.gain.setTargetAtTime(0,t,.003);v.node.stop(t+.014);}catch{try{v.node.disconnect();v.gain.disconnect();}catch{}}
  }
  this.previewEnd?.(); this.previewEnd=null; this.previewing=false;
 }
 async buffer(id) {
  const ctx=this.audio.context;
  if(this.cache.has(id))return this.cache.get(id);
  if(this.loads.has(id))return this.loads.get(id);
  if(!ctx||this.loads.size>=4)return null;
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),3200);
  const task=(async()=>{
   try{
    const res=await fetch(asset+id+'.mp3?v=1',{signal:controller.signal}); if(!res.ok)return null;
    const data=await ctx.decodeAudioData(await res.arrayBuffer());
    if(this.audio.context!==ctx||this.audio.disposed)return null;
    this.cache.set(id,data);
    if(this.cache.size>16)this.cache.delete(this.cache.keys().next().value);
    return data;
   }catch{return null;}
   finally{clearTimeout(timeout);}
  })();
  this.loads.set(id,task);
  try{return await task;}finally{this.loads.delete(id);}
 }
 async queue(id,priority,preview=false,after=null,fail=()=>{}) {
  const token=++this.seq,t0=performance.now(),ctx=this.audio.context;
  this.pending=true;this.priority=priority;
  try{
   const decoded=this.cache.get(id) || await this.buffer(id);
   if(token!==this.seq)return;
   this.pending=false;
   if(!decoded || !this.audible() || this.audio.context!==ctx || ctx?.state!=='running' || !preview &&
      (performance.now()-t0>(priority>=7?600:340)||!this.active||!this.g||barred(this.g)||mode(this.s)==='off')) {
    this.priority=0;fail();return;
   }
   const node=ctx.createBufferSource(),gain=ctx.createGain(),v={node,gain,id};
   node.buffer=decoded;node.connect(gain);gain.connect(this.audio.master);
   gain.gain.value=this.volume();this.source=v;this.pending=false;
   node.onended=()=>{
    node.disconnect();gain.disconnect();
    if(token!==this.seq||this.source!==v)return;
    this.source=null;this.priority=0;if(after)after();
   };
   node.start();this.lastAt=ctx.currentTime;
  }catch{if(token===this.seq){this.pending=false;this.source=null;this.priority=0;fail();}}
 }
 volume(){return safeLevel(this.s)/100*(this.dj&&!this.previewing ? .85 : 1.15);}
 nextId(k,role='j') {
  const key=k+role,n=groups[k][role==='j'?0:1];
  return uid(k,role,this.variants.get(key)??(seed(key+this.gameSeed)%n));
 }
 pick(k,role) {
  const n=groups[k][role==='j'?0:1],key=k+role;
  const next=this.variants.get(key)??(seed(key+this.gameSeed)%n);
  this.variants.set(key,(next+1)%n);
  return uid(k,role,next);
 }
 offer(k,priority=4,identity=k) {
  if(!groups[k]||!this.active||!this.g||barred(this.g)||this.previewing||!this.audible())return;
  const key=(this.play?.plate||this.g.plateAppearanceKey)+'/'+this.playSeq+'/'+identity;
  if(this.seen.has(key))return;
  this.seen.add(key);
  if(this.seen.size>128)this.seen.delete(this.seen.values().next().value);
  const fast=this.g.presentationMode==='fast',lite=fast||this.s.reduceMotion;
  const t=this.audio.context.currentTime;
  if(fast && priority<5 || lite && priority<4 || this.dj && priority<=3 || priority<=4 && t-this.lastAt<(lite?5:2.6))return;
  if(this.pending||this.source) {
   if(priority<=this.priority && priority<9 || priority<5)return;
   if(priority===this.priority && k===this.currentGroup)return;
  }
  const both=mode(this.s)==='both' && !lite && groups[k][1]>0 && t-this.asideAt>=11;
  const headlineEvent=headline.has(k)||k==='final'||k==='draw';
  const aside=both&&!headlineEvent&&priority<=6&&seed(key+this.gameSeed)%5===0;
  this.stop();this.currentGroup=k;
  if(aside)this.asideAt=t;
  const after=both&&headlineEvent ? ()=>{
   if(this.g && ['result','cinematic','ended'].includes(this.g.phase) && !this.g.field?.hrSkipped)
    this.after={k,from:this.audio.context.currentTime,play:this.play};
  }:null;
  void this.queue(this.pick(k,aside?'a':'j'),aside?2:priority,false,after);
 }
 start(g) {
  this.play=before(g);this.playSeq++;this.previousPitch=g.pitch;
 }
 // One bounded observation per UI tick. No playback is started in recorded/highlight views.
 sync(game,replaying,active,results,inSettings,dj) {
  try{
   const g=valid(game)?game:null;
   this.dj=dj;
   if(this.previewing){
    if(!inSettings||!this.audible())this.stop();
    else {if(this.source)this.source.gain.gain.value=this.volume();return;}
   }
   if(this.g!==g)this.reset(g);
   const allowed=!!g&&mode(this.s)!=='off'&&this.audible()&&!!this.audio.context&&!replaying&&!barred(g)&&(active||results);
   if(!allowed){
    if(this.active||this.source||this.pending||this.after)this.stop();this.active=false;
    if(g&&!g.startBlocked){this.subs=g.substitutions?.length||0;if(g.phase==='ended' && (replaying||g.fastForward||g.spectate||!this.audible()||mode(this.s)==='off'))this.final=true;}
    return;
   }
   this.active=true;
   if(this.source)this.source.gain.gain.value=this.volume();
   const phase=g.phase,changed=phase!==this.lastPhase;
   if(changed){
    const old=this.lastPhase;this.lastPhase=phase;
    if(phase==='change'){this.stop();this.first=true;this.play=null;}
    if(phase==='intro' && !this.opened && g.inning===1 && g.half==='top' && g.phaseTime<600 && this.first){
     this.opened=true;this.offer('opening',4);
    }
    if(phase==='aim' && g.strikes===2){void this.buffer(this.nextId('called'));void this.buffer(this.nextId('swing'));}
    if(phase==='aim'||phase==='windup'){
     if(old!=='aim'||this.currentGroup!=='leadoff')this.stop();
     if(this.first&&!g.balls&&!g.strikes){
      this.first=false;
      const key=g.inning+'/'+g.half;
      if(key!==this.halfKey && phase==='aim'){this.halfKey=key;this.offer('leadoff',3,key);}
     }
    }
    if(phase==='pitch' || phase==='abs-call')this.stop();
    if(phase==='play-review'||phase==='abs-review'){
     this.stop();if(!this.play)this.start(g);
     if(phase==='abs-review')this.play.review=g.absCall?.umpireStrike;
     this.offer('review',6);void this.buffer(this.nextId('stands'));void this.buffer(this.nextId('changed'));
    }
    if(phase==='ended'&&!this.final){this.final=true;this.offer(g.homeScore===g.awayScore?'draw':'final',10);}
   }
   if(g.pitch && this.previousPitch!==g.pitch && ['aim','windup','pitch'].includes(phase))this.start(g);
   if(phase==='field' && this.play){
    const m=g.field?.manual,c=m?.closeCall;
    if(c?.done&&c.base===4&&!g.baseCall&&!c.reviewed && this.play.close!==c){
     this.play.close=c;
     const r=g.field.runners?.find(r=>r.id===c.runnerId);
     if(r?.out||r?.scored)this.offer(r.out?'homeOut':'homeSafe',8,'home/'+c.runnerId);
    }
   }
   const n=g.substitutions?.length||0;
   if(n>this.subs){
    const last=g.substitutions.slice(this.subs).find(r=>r.type==='pitch');this.subs=n;
    if(last)this.offer('pitcher',5,'sub/'+n);
   }
   if(this.after){
    const a=this.after,wait=this.audio.context.currentTime-a.from;
    if(mode(this.s)!=='both'||this.g.field?.hrSkipped||a.play!==this.play||wait>.75||!['result','cinematic','ended'].includes(phase)){this.after=null;}
    else if(wait>=.22&&!this.dj){
     this.after=null;this.asideAt=this.audio.context.currentTime;
     void this.queue(this.pick(a.k,'a'),2);
    }
   }
  }catch{this.stop();this.active=false;}
 }
 event(g,type,d,replaying=false) {
  if(g!==this.g||!g||!this.active||this.previewing||replaying||barred(g)||!valid(g))return;
  try{
   if(type==='clear'){
    if(!g.field){this.stop();this.play=null;this.previousPitch=null;}
    return;
   }
   if(type==='sound'&&d==='pitch'){if(g.pitch&&this.play?.released===g.pitch)return;this.stop();this.start(g);this.play.released=g.pitch;return;}
   if(!['message','field','sound','play-call','challenge-result'].includes(type))return;
   if(!this.play||g.pitch&&this.play.pitch!==g.pitch||g.field&&this.play.field&&this.play.field!==g.field)this.start(g);
   const p=this.play,f=g.field;
   if(type==='field'){
    p.field=f;
    if(!f||f.foul||f.pitchLoose||f.resolved)return;
    const key=g.hit?.buntContact?'bunt':f.trajectory==='ground'?'ground':f.trajectory==='liner'?'liner':f.trajectory==='fly'||f.trajectory==='blooper'?'fly':null;
    if(key)this.offer(key,3,'contact');
    // Warm a single possible large call only from already visible live facts.
    // A fly ball may still fall foul, be caught or hit the wall: no prediction is consulted.
    if(key==='fly' || key==='liner'){
     const home=g.half==='bottom',lead=home?p.home-p.away:p.away-p.home;
     const runners=p.bases.filter(Boolean).length;
     const kind=home&&g.inning>=g.totalInnings&&lead<=0&&lead+runners+1>0?'walkoffHr':
      runners===3?'slam':!p.home&&!p.away?'hrFirst':lead<0&&lead+runners+1>0?'hrTurn':
      lead<0&&lead+runners+1===0?'hrTie':lead===0?'hrAhead':'hr';
     void this.buffer(this.nextId(kind));
    }
   }else if(type==='sound'&&f&&!f.resolved){
    if(d==='wall' && f.wallHit)this.offer('wall',5);
    if(d==='throw'&&f.throw?.base===4&&f.throw.t>=(f.throw.release||0))this.offer('throwHome',6);
    if(d==='catch'){
     const arrival=g.playEvents?.at(-1);
     if(arrival?.type==='throw-arrival'&&arrival.caught===true&&arrival.base==null&&f.manual?.lastThrow&&f.manual.lastThrow.base==null){
      p.relay=true;this.offer('relay',5);
     }
    }
   }else if(type==='play-call' && d?.base===4){
    if(!finalCall(g)||g.phase==='play-call'||g.phase==='play-review'){this.offer('homeClose',6);return;}
    if(d.verdict==='out'||d.verdict==='safe')this.offer(d.verdict==='out'?'homeOut':'homeSafe',8,'home/'+(f?.manual?.closeCall?.runnerId||d.verdict));
   }else if(type==='challenge-result' && !g.baseCall && typeof d?.overturn==='boolean'){
    this.offer(d.overturn?'changed':'stands',9,'review-result');
   }else if(type==='message'){
    if(p.review!=null && !g.absCall && pitchLabels.has(d?.en) && g.pitch?.callResult){
     this.offer(p.review!==!['BALL','WALK'].includes(d.en)?'changed':'stands',9,'review-result');p.review=null;return;
    }
    const k=resultGroup(g,d,p); if(!k)return;
    const priority=headline.has(k)?9:['stands','changed'].includes(k)?9:['two','full','foul'].includes(k)?3:['great','dp','triple','escape'].includes(k)?7:5;
    this.offer(k,priority,k==='stands'||k==='changed'?'review-result':k);
   }
  }catch{this.stop();}
 }
}
