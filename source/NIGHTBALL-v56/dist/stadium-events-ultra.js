/* Home-park cues. No match RNG, no engine writes, no new AudioContext. */
(() => {
'use strict';
const W=globalThis;
const kinds=['start','score','hr'], labels={start:'試合開始',score:'得点',hr:'ホームラン'};
const presets=['off','subtle','festive'];
const standard=['preset:stadium','preset:clap','preset:rally','preset:out','preset:strike','preset:taiwan-rally','preset:korea-rally','preset:japan-rally','preset:npb-taiko','preset:ctbc-brothers-hit','preset:momonga-cheer','preset:momonga-chance'];
const local=id=>typeof id==='string'&&/^su-[\da-f]{64}$/.test(id);
const valid=id=>local(id)||standard.includes(id);
const ticks=()=>W.performance?.now?.()??Date.now();
const fixed=(n,min,max,d)=>Number.isFinite(+n)?Math.max(min,Math.min(+n,max)):d;
const indoor=s=>s?.venue==='dome'||(s?.venue==='retractable'&&s.roofOpen==='closed');
let api={},live=null,owner=null,serial=0,channel=null,cache=null;
const memory=new WeakMap();
function normalize(raw={}){
 const src=raw||{},preset=presets.includes(src.preset)?src.preset:'subtle',rich=preset==='festive';
 const set={preset,volume:Math.round(fixed(src.volume,0,100,58)),homeOnly:src.homeOnly===true};
 for(const k of kinds){
  const r=src[k]||{};
  set[k]={board:r.board!==false,ribbon:r.ribbon!==false,lights:r.lights??(rich||k==='hr')?true:false,
   fireworks:k==='hr'&&(r.fireworks??rich)===true,track:r.track==='off'||valid(r.track)?r.track:rich?({start:'preset:stadium',score:'preset:clap',hr:'preset:rally'})[k]:'off'};
 }
 return set;
}
function configure(options){
 stop();api=options||{};live=null;cache=null;
}
function level(o,k){
 const s=api.getSettings?.()||{};
 return s.sound===false||W.document?.hidden||s.soundVolume===0?0:
   .48*fixed(s.music?.[k==='start'?'cheer':'results'],0,100,62)/100*o.volume/100;
}
function stop(who){
 if(who&&owner!==who)return;
 ++serial;
 const old=channel;channel=null;owner=null;
 if(old){
  const now=old.ctx.currentTime;
  try{old.gain.gain.cancelScheduledValues(now);old.gain.gain.setTargetAtTime(0,now,.015);old.src.stop(now+.07);}catch{}
 }
}
async function localAudio(id,ctx){
 if(cache?.id===id&&cache?.ctx===ctx)return cache.buffer;
 const blob=await W.NightStadiumData?.asset?.(id);
 if(!blob||!/^audio\//.test(blob.type)||blob.size>20*1024*1024)return null;
 const buffer=await ctx.decodeAudioData(await blob.arrayBuffer());
 if(buffer?.duration>0&&buffer.duration<=120)cache={id,ctx,buffer};
 return buffer;
}
// Route a finite independent cue through NightAudio's existing master and limiter.
// Do not take over BallparkMusic's preview, voice, player, or supporter channels.
async function cue(options,k,who){
 const track=options[k].track;
 stop();
 if(options.preset==='off'||track==='off'||!level(options,k))return 'silent';
 if(who==='preview')api.unlock?.();
 const m=api.music,ctx=m?.audio?.context;
 if(!ctx||!m.audio.master)return 'unavailable';
 owner=who;const id=++serial,requested=ticks();
 try{
  let b=null;
  try{b=local(track)?await localAudio(track,ctx):await m.buffer(track);}catch{}
  if(id!==serial)return 'cancelled';
  const fallback=!b;
  if(fallback)b=await m.buffer('preset:stadium');
  if(!b||id!==serial||!level(options,k)||who!=='preview'&&ticks()-requested>900)return 'cancelled';
  const src=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;
  const duration=Math.min(b.duration,who==='preview'?12:k==='start'?9:5.5);
  src.buffer=b;src.connect(gain);gain.connect(m.audio.master);
  const amount=level(options,k)*(fallback?1:m.taiwanGain?.(track)??1);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(amount,t+Math.min(.05,duration/3));
  gain.gain.setValueAtTime(amount,t+Math.max(duration/2,duration-.5));gain.gain.linearRampToValueAtTime(0,t+duration);
  src.onended=()=>{if(channel?.src===src){channel=null;owner=null;}src.disconnect();gain.disconnect();};
  channel={ctx,src,gain};src.start(t,0,duration);
  return fallback?'fallback':'playing';
 }catch{if(id===serial)stop();return 'unavailable';}
}
function effect(spec,k,now=ticks()){
 const options=normalize(spec.ultra?.events),q=options[k];
 if(!q||options.preset==='off')return null;
 const config=api.getSettings?.()||{},reduced=!!(config.reduceMotion||W.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
 const low=['low','light','economy','battery'].includes(config.graphicsQuality);
 const closed=indoor(spec);
 return {kind:k,start:now,duration:reduced?1450:options.preset==='festive'?3300:2100,
  board:q.board||closed&&q.fireworks,ribbon:q.ribbon,lights:q.lights||closed&&q.fireworks,fireworks:!closed&&!reduced&&q.fireworks,
  reduced,low,closed,rich:options.preset==='festive'};
}
function eligible(g){return !!(g?.park?.custom&&g.park.customSpec?.ultra?.events&&!g.derby&&!g.realBoard&&!g.replayView&&!g.fastForward);}
function points(g){return (+g.homeScore||0)+(+g.awayScore||0);}
function fire(g,k){
 if(!eligible(g)||live!==g)return;
 const mem=memory.get(g);if(!mem?.active)return;
 const spec=g.park.customSpec,opt=normalize(spec.ultra.events);
 if(opt.homeOnly&&k!=='start'&&g.side!=='home')return;
 mem.effect=effect(spec,k);if(mem.enabled)void cue(opt,k,g);
}
function sync(g,{active,enabled,replay}={}){
 if(!eligible(g))g=null;
 if(live!==g){if(live){stop(live);const old=memory.get(live);if(old){old.effect=null;old.active=false;}}live=g;}
 if(!enabled&&owner==='preview')stop('preview');
 if(!g)return;
 let mem=memory.get(g);
 if(!mem){mem={score:points(g),started:false,seen:null,effect:null};memory.set(g,mem);}
 mem.enabled=!!enabled;mem.active=!!(active&&!replay&&!g.paused&&!g.startBlocked);
 if(!mem.active||!mem.enabled)stop(g);
 if(!mem.active){mem.effect=null;return;}
 if(!mem.started){
  mem.started=true;
  if(g.phase==='intro'||(g.phase==='aim'&&g.inning===1&&g.half==='top'&&!points(g)&&!g.outs&&!g.strikes&&!g.balls&&!g.session?.pitches))fire(g,'start');
 }
}
function onEvent(g,type,data){
 if(g!==live||!eligible(g))return;
 const mem=memory.get(g);if(!mem||!['hit','scoring-walk'].includes(type))return;
 const score=points(g),delta=score-mem.score;
 mem.score=score;
 const hr=type==='hit'&&data?.kind==='hr'&&g.field?.resolved&&g.field.outcome==='hr'&&!g.field.foul;
 if(!mem.active||(!hr&&delta<=0)||type==='hit'&&data?.kind==='foul')return;
 const key=[g.inning,g.half,g.homeScore,g.awayScore,g.session?.pitches,g.battingIndex?.[g.side]].join(':');
 if(mem.seen===key)return;
 mem.seen=key;fire(g,hr?'hr':'score');
}
function state(g){
 if(g!==live||!eligible(g))return null;
 const mem=memory.get(g);
 if(!mem?.active)return null;
 // A steal, passed ball, or mirror snapshot need not emit "hit".
 if(points(g)!==mem.score&&['result','change','ended'].includes(g.phase)){
  onEvent(g,'hit',{kind:g.field?.outcome});
 }
 if(mem.effect&&ticks()>=mem.effect.start+mem.effect.duration)mem.effect=null;
 return mem.effect;
}
function preview(spec,k){
 stop('preview');
 if(k==='stop'||!kinds.includes(k))return Promise.resolve('silent');
 return cue(normalize(spec.ultra?.events),k,'preview');
}
async function imported(){
 try{return (await api.vault?.list?.()||[]).filter(item=>/^user:[a-f0-9-]+$/i.test(item.id));}catch{return [];}
}
async function importSong(input){
 const file=typeof input==='string'?(await api.vault?.get?.(input))?.file:input;
 if(!file||!/^audio\//.test(file.type)||file.size>20*1024*1024)throw Error('音源の種類とサイズを確認してください。');
 return W.NightStadiumData.putAsset(file);
}
W.addEventListener?.('pagehide',()=>{stop();cache=null;});
W.document?.addEventListener?.('visibilitychange',()=>{if(document.hidden)stop();});
W.NightParkEvents=Object.freeze({kinds,labels,normalize,configure,sync,state,effect,onEvent,preview,indoor,stopPreview:()=>stop('preview'),
 tracks:()=>api.presets?.filter(p=>standard.includes(p.id))||[],imported,importSong});
})();
