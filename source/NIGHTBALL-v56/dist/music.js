const level=(n,fallback)=>Number.isFinite(Number(n))?Math.max(0,Math.min(100,Number(n))):fallback;
export const MUSIC_SLOTS={cheer:'打席の応援歌',chance:'チャンステーマ（二・三塁）',hit:'ヒットの曲',out:'アウトの曲',strikeout:'三振の曲',thirdOut:'3アウトの曲'};
const brass=[
 {id:'stadium',name:'スタンドマーチ',bpm:128,notes:[60,60,64,67,69,67,64,62,65,65,69,72,74,72,69,67]},
 {id:'rally',name:'チャンスコール',bpm:145,notes:[65,68,72,68,65,68,75,72,63,67,70,67,63,67,72,70]},
 {id:'clap',name:'クラップ応援',bpm:112,notes:[62,0,62,65,67,0,69,67,65,0,65,67,69,72,69,62]},
 {id:'out',name:'アウトファンファーレ',bpm:112,notes:[67,64,60,0,55,60,64,60]},
 {id:'strike',name:'三振コール',bpm:122,notes:[72,0,72,70,67,0,65,60]},
 {id:'taiwan-rally',name:'台湾風チャンス',bpm:152,notes:[67,67,0,72,74,72,69,0,67,69,72,76,74,72,69,0]},
 {id:'korea-rally',name:'韓国風チャンス',bpm:142,notes:[60,0,65,65,67,0,72,67,65,67,0,72,74,72,67,0]},
 {id:'japan-rally',name:'日本風チャンス',bpm:136,notes:[60,64,67,67,0,67,69,67,65,64,62,65,67,0,67,0]}
];
const NPB_TAIKO='preset:npb-taiko';
const BROTHERS_HIT='preset:ctbc-brothers-hit';
// Keep the tail of a hit cheer audible but well below the next plate appearance.
const HIT_DUCK_GAIN=.10,HIT_DUCK_TIME=.25;
const MOMONGA_ID='custom-team-momonga',MOMONGA_CHEER='preset:momonga-cheer',MOMONGA_CHANCE='preset:momonga-chance';
const MIE_ID='custom-team-miichan';
const MIE_RECORDINGS=Object.freeze(Object.fromEntries(
 ['pinch','pinch-alt','inning-fire','hit-allowed','retired-batter','inning-clean','hit'].map(key=>['miichan-'+key,'preset:miichan-'+key])
));
const MIE_LONG_VOICES=new Set([MIE_RECORDINGS['miichan-pinch-alt'],MIE_RECORDINGS['miichan-hit']]);
const momongaSong=id=>id===MOMONGA_CHEER||id===MOMONGA_CHANCE;
export const CHARACTER_RUN_DELAY=.45; // Web Audio seconds, independent of game/replay speed.
export const CHARACTER_SOUNDS=Object.freeze({[MOMONGA_ID]:Object.freeze({run:'preset:momonga-run',success:'preset:momonga-success',out:'preset:momonga-out',chanceOut:'preset:momonga-chance-out',ground:'preset:momonga-ground',fly:'preset:momonga-fly',praise:'preset:momonga-praise',score:'preset:momonga-score',oi1:'preset:momonga-oi1',oi2:'preset:momonga-oi2',hitallowed:'preset:momonga-gee',gue:'preset:momonga-gue',pinch:'preset:momonga-pinch',enboo:'preset:momonga-enboo',conceded:'preset:momonga-conceded',inningEnd:'preset:momonga-inning-end',sparkle1:'preset:momonga-sparkle1',sparkle2:'preset:momonga-sparkle2'}),[MIE_ID]:MIE_RECORDINGS});
// The quieter Momonga clips have ample peak headroom; boost only their
// character-voice playback, without changing the volume slider or other tracks.
const CHARACTER_GAIN=Object.freeze({"preset:momonga-run":1.6,"preset:momonga-success":1.6,"preset:momonga-praise":1.6});
const CHARACTER_TRACKS=new Set([MOMONGA_CHEER,MOMONGA_CHANCE,...Object.values(CHARACTER_SOUNDS).flatMap(Object.values)]);
const recordings={ ...Object.fromEntries(Object.entries(MIE_RECORDINGS).map(([name,id])=>[id,name+'.mp3'])),[NPB_TAIKO]:'npb-taiko.mp3',[BROTHERS_HIT]:'ctbc-brothers-hit.mp3',[MOMONGA_CHEER]:'momonga-cheer.mp3',[MOMONGA_CHANCE]:'momonga-chance.mp3','preset:momonga-chance-out':'momonga-chance-out.mp3','preset:momonga-run':'momonga-run.mp3','preset:momonga-success':'momonga-success.mp3','preset:momonga-out':'momonga-out.mp3','preset:momonga-ground':'momonga-ground.mp3','preset:momonga-fly':'momonga-fly.mp3','preset:momonga-praise':'momonga-praise.mp3','preset:momonga-score':'momonga-score.mp3','preset:momonga-oi1':'momonga-oi1.mp3','preset:momonga-oi2':'momonga-oi2.mp3','preset:momonga-gee':'momonga-gee.mp3','preset:momonga-gue':'momonga-gue.mp3','preset:momonga-pinch':'momonga-pinch.mp3','preset:momonga-enboo':'momonga-enboo.mp3','preset:momonga-conceded':'momonga-conceded.mp3','preset:momonga-inning-end':'momonga-inning-end.mp3','preset:momonga-sparkle1':'momonga-sparkle1.mp3','preset:momonga-sparkle2':'momonga-sparkle2.mp3' };
export const PRESETS=[{id:NPB_TAIKO,name:'NPB 太鼓応援'},{id:BROTHERS_HIT,name:'我們兄弟（安打）'},{id:MOMONGA_CHEER,name:'モモンガ応援歌'},{id:MOMONGA_CHANCE,name:'飴モモンガ（チャンステーマ）'},...brass.map(({id,name})=>({id:'preset:'+id,name}))];
// No ordinary league or career batting song is assigned automatically. Imported and
// explicitly assigned songs still work; the ambient crowd and result cues
// remain separate from music.
export const DEFAULT_CAREER_CHEER=null;
export function defaultTeamCheer(id,chance=false){return id===MOMONGA_ID?(chance?MOMONGA_CHANCE:MOMONGA_CHEER):null;}
export function defaultTeamResult(id,kind){
 return kind==='hit'&&['owls','brothers'].includes(id)?BROTHERS_HIT:null;
}
export function musicSettings(saved){
 const s=saved&&typeof saved==='object'?saved:{};
 return {cheer:level(s.cheer,64),results:level(s.results,62),overlap:level(s.overlap,30),
  assignments:s.assignments&&typeof s.assignments==='object'&&!Array.isArray(s.assignments)?s.assignments:{}};
}
export const teamMusicKey=id=>'team:'+id;
export const playerMusicKey=(team,id)=>'player:'+team+':'+id;
export const careerMusicKey=(seed,team=false)=>(team?'career-team:':'career:')+seed;
export function trackForEvent(music,slots,keys,fallback=null){
 for(const slot of slots)for(const key of keys){
  const track=music.assignments[key]?.[slot];
  if(track)return track==='off'?null:track;
 }
 return fallback;
}
export function trackFor(music,slot,keys){return trackForEvent(music,[slot],keys);}
const battingMusic=slot=>slot==='cheer'||slot==='chance';
const eventClub=(game,side,player)=>{
 const club=game.teams[side];
 if(club?.onlineDraft)return globalThis.NightOnlineDraft?.source(game,side,player)||club;
 if(club?.id==='dream-custom'){
  if(game.characterClub)return game.characterClub(side,player);
  const id=typeof player==='object'?player?.id:player;
  const actor=[...(club.batters||[]),...(club.pitchers||[])].find(p=>p.id===id)||(!id?(side===game.side?game.batter:game.pitcher):null);
  return globalThis.NightDream?.appearance(club,actor)||club;
 }
 return club;
};
export function gameMusicKeys(game,side,player){
 const team=eventClub(game,side,player),keys=[];
 const career=game.worldMusic||game.career;
 if(career&&side===game.userSide){
  if(player===career.playerId)keys.push(careerMusicKey(career.teamSeed));
  if(player)keys.push(playerMusicKey(team.id,player));
  keys.push(careerMusicKey(career.teamSeed,true));
 }else if(player)keys.push(playerMusicKey(team.id,player));
 if(!game.career||game.worldMusic||!team.scoreMark)keys.push(teamMusicKey(team.id));
 return keys;
}

function presetBuffer(context,id){
 const song=brass.find(s=>'preset:'+s.id===id);if(!song)return null;
 const rate=24000,step=30/song.bpm;
 const n=Math.round((song.notes.length+1)*step*rate),buffer=context.createBuffer(1,n,rate),data=buffer.getChannelData(0);
 let random=78231;
 song.notes.forEach((note,index)=>{
  const start=Math.floor(index*step*rate),hz=440*2**((note-69)/12),root=440*2**((song.notes[Math.floor(index/4)*4]-81)/12);
  const length=Math.round(step*rate);
  for(let i=0;i<length;i++){
   const t=i/rate,phase=2*Math.PI*hz*t;
   const envelope=Math.min(1,t/.018)*Math.min(1,(step-t)/.045)*Math.exp(-t*1.8);
   random=(Math.imul(random,1664525)+1013904223)>>>0;
   const noise=random/2147483648-1;
   const horn=note?(Math.sin(phase)+.30*Math.sin(2*phase)+.14*Math.sin(3*phase))*.24*envelope:0;
   const bass=(index%2===0?.14:.065)*Math.sin(2*Math.PI*root*t)*envelope;
   const drum=(index%2===0?.23*Math.sin(2*Math.PI*(81-90*t)*t):.14*noise)*Math.min(1,t/.003)*Math.exp(-t*32);
   data[start+i]+=horn+bass+drum;
  }
 });
 return buffer;
}
function balance(buffer){
 let sum=0,count=0,peak=0;
 for(let i=0;i<buffer.numberOfChannels;i++){
  const data=buffer.getChannelData(i),step=Math.max(1,Math.floor(data.length/24000));
  for(let j=0;j<data.length;j+=step){const x=Math.abs(data[j]);sum+=x*x;peak=Math.max(peak,x);count++;}
 }
 return Math.min(1.35,.20/Math.max(.03,Math.sqrt(sum/Math.max(1,count))),.88/Math.max(.10,peak));
}
export class SongVault{
 open(){
  if(!this.db)this.db=new Promise((resolve,reject)=>{
   if(!globalThis.indexedDB){reject(new Error('Storage unavailable'));return;}
   const request=indexedDB.open('nightball-music',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('tracks',{keyPath:'id'});
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  }).catch(error=>{this.db=null;throw error;});
  return this.db;
 }
 async access(mode,operation){
  const db=await this.open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('tracks',mode),request=operation(tx.objectStore('tracks'));
   tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error||new Error('Storage unavailable'));
  });
 }
 get(id){return this.access('readonly',store=>store.get(id));}
 put(track){return this.access('readwrite',store=>store.put(track));}
 remove(id){return this.access('readwrite',store=>store.delete(id));}
 async list(){
  return (await this.access('readonly',store=>store.getAll())).map(({id,name})=>({id,name})).sort((a,b)=>a.name.localeCompare(b.name));
 }
}

export class BallparkMusic{
 constructor(audio,vault){this.audio=audio;this.vault=vault;this.buffers=new Map();this.slots={};this.voiceEpoch=0;this.voiceQueue=[];this.characterEnabled=true;this.characterVolume=80;this.preloadedCharacter=new Set();}
 async buffer(id){
  const c=this.audio.context;if(!c)return null;
  if(!this.buffers.has(id)){
   const task=(async()=>{
    if(Object.hasOwn(recordings,id)){
     const response=await fetch(new URL('./assets/audio/'+recordings[id],import.meta.url));
     if(!response.ok)throw new Error('Team cheer audio unavailable');
     return c.decodeAudioData(await response.arrayBuffer());
    }
    if(id.startsWith('preset:'))return presetBuffer(c,id);
    const track=await this.vault.get(id);
    return track?await c.decodeAudioData(await track.file.arrayBuffer()):null;
   })();
   this.buffers.set(id,task.catch(()=>{this.buffers.delete(id);return null;}));
   if(this.buffers.size>16){const oldest=[...this.buffers.keys()].find(key=>!CHARACTER_TRACKS.has(key)&&key!==id);if(oldest)this.buffers.delete(oldest);}
  }
  return this.buffers.get(id);
 }
 stop(slot){
  const old=this.slots[slot];delete this.slots[slot];
  if(!old?.source)return;
  const now=this.audio.context.currentTime;
  old.gain.gain.setTargetAtTime(0,now,.028);
  try{old.source.stop(now+.12);}catch{}
 }
 reset(){
  this.game=null;this.atBat=null;this.atBatSide=null;this.pageActive=false;this.menuActive=false;this.cheerTrack=null;
  this.stop('home');this.stop('away');this.clearCharacterVoice();
 }
 async start(slot,id,loop=false,atBat=null,resultKind=null,onEnd=null,notBefore=0){
  this.stop(slot);
  if(!id||!this.audio.context)return false;
  const request={id,loop,atBat,resultKind};this.slots[slot]=request;
  let buffer=await this.buffer(id);
  // A missing optional recording must not silence the existing Momonga sounds.
  if(!buffer&&id===MOMONGA_CHANCE)buffer=await this.buffer(MOMONGA_CHEER);
  if(!buffer&&id===CHARACTER_SOUNDS[MOMONGA_ID].chanceOut)buffer=await this.buffer(CHARACTER_SOUNDS[MOMONGA_ID].out);
  if(this.slots[slot]!==request)return false;
  if(!buffer){request.missing=true;return false;}
  const c=this.audio.context,source=c.createBufferSource(),gain=c.createGain();
  Object.assign(request,{source,gain,factor:balance(buffer)});
  source.buffer=buffer;source.loop=loop;source.connect(gain);gain.connect(this.audio.master);
  gain.gain.setValueAtTime(0,c.currentTime);
  source.onended=()=>{
   const current=this.slots[slot]===request;if(current)delete this.slots[slot];
   source.disconnect();gain.disconnect();if(current){onEnd?.();this.mix();}
  };
  request.startAt=Math.max(c.currentTime,notBefore);
  this.mix();
  source.start(request.startAt);
  return true;
 }
 mix(){
  const s=this.settings;if(!s)return;
  const audible=this.enabled&&this.pageActive,now=this.audio.context?.currentTime;
  const characterAudible=this.enabled&&(this.pageActive||this.replayActive||this.menuActive);
  const voice=this.slots.character,duck=!!(characterAudible&&this.characterEnabled&&this.characterVolume>0&&voice?.source&&now>=voice.startAt);
  this.audio.setCharacterDuck?.(duck);
  for(const [side,request] of Object.entries(this.slots)){
   const overlap=this.atBat&&side!==this.atBatSide&&request.atBat!==this.atBat?s.overlap/100:1;
   const ducked=side!=='preview'&&request.resultKind==='hit'&&request.ducked;
   const momonga=side==='character'||momongaSong(request.id);
   const level=side==='character'?(characterAudible&&this.characterEnabled?this.characterVolume/100:0):side==='preview'?
    (this.enabled?s[battingMusic(this.previewKind)?'cheer':'results']/100*(this.previewQuiet?s.overlap/100:1):0):
    (momonga?characterAudible:audible)?s[request.loop?'cheer':'results']/100*(momonga?1:ducked?Math.min(overlap,HIT_DUCK_GAIN):overlap):0;
   // Preserve Momonga's configured gain throughout PA announcements,
   // character calls and replay. Ordinary music still ducks as before.
   const paDuck=!momonga&&this.announcing?(request.loop||side==='preview'&&battingMusic(this.previewKind)?.35:.5):1;
   const voiceBoost=side==='character'?(CHARACTER_GAIN[request.id]??1):1;
   const gain=level*request.factor*voiceBoost*paDuck*(duck&&!momonga&&side!=='preview'?.24:1);
   if(!request.gain||request.volume===gain)continue;
   request.volume=gain;request.gain.gain.setTargetAtTime(gain,now,ducked&&audible?HIT_DUCK_TIME:.055);
  }
 }
 clearCharacterVoice(){
  this.voiceEpoch++;this.voiceQueue=[];this.stop('character');this.audio.setCharacterDuck?.(false);this.mix();
 }
 preloadCharacter(game){
  if(!this.audio.context||!game)return;
  const ids=Object.values(game.teams||{}).flatMap(t=>t?.onlineDraft?Object.values(t.draftSources||{}).map(c=>c.id):t?.id==='dream-custom'?[...(t.batters||[]),...(t.pitchers||[])].map(p=>p.teamId):[t?.id]);
  for(const id of ids)if(CHARACTER_SOUNDS[id]&&!this.preloadedCharacter.has(id)){
   this.preloadedCharacter.add(id);for(const track of [defaultTeamCheer(id),defaultTeamCheer(id,true),...Object.values(CHARACTER_SOUNDS[id])])if(track&&!this.buffers.has(track))void this.buffer(track);
  }
 }
 trimLongMiichanVoices(moment=null){
  const stale=voice=>voice&&MIE_LONG_VOICES.has(voice.id)&&(moment===null||voice.moment!==moment);
  this.voiceQueue=this.voiceQueue.filter(voice=>!stale(voice));
  if(!stale(this.slots.character))return false;
  this.voiceEpoch++;
  this.stop('character');
  return true;
 }
 characterVoice(game,{side,clubId,playerId,kinds,variants,moment=null}={}){
  const profile=CHARACTER_SOUNDS[clubId];
  if(!profile||game!==this.game||eventClub(game,side,playerId)?.id!==clubId||!this.enabled||!this.pageActive||!this.characterEnabled||!this.characterVolume||!Array.isArray(kinds)||!this.audio.context)return;
  const valid=[...new Set(kinds)].filter(k=>Object.hasOwn(profile,k)&&!(k==='pinch'&&kinds.includes('conceded')));
  if(!valid.length)return;
  const fading=this.trimLongMiichanVoices(moment);
  // A run takes priority over the earlier scoring-position warning.
  // Other reactions keep the existing sequential playback.
  // Delaying the running call by one beat also leaves the bat crack clear.
  const now=this.audio.context.currentTime;
  const conceded=valid.includes('conceded'),pinchPlaying=conceded&&this.slots.character?.id===profile.pinch;
  if(conceded)this.voiceQueue=this.voiceQueue.filter(q=>q.id!==profile.pinch);
  if(pinchPlaying){this.voiceEpoch++;this.stop('character');}
  const entries=valid.map(k=>{
   const variant=variants?.[k];
   const allowed=((k==='ground'||k==='fly')&&(variant==='oi1'||variant==='oi2'))||(k==='out'&&variant==='gue')||(['success','praise'].includes(k)&&['sparkle1','sparkle2'].includes(variant))||(k==='conceded'&&variant==='enboo');
   const miePinch=clubId===MIE_ID&&k==='miichan-pinch'&&variant==='miichan-pinch-alt';
   return {id:profile[allowed||miePinch?variant:k],moment,notBefore:now+(k==='run'?CHARACTER_RUN_DELAY:fading?.13:0)};
  });
  if(pinchPlaying)this.voiceQueue.unshift(...entries);else this.voiceQueue.push(...entries);
  if(!this.slots.character)this.nextCharacterVoice(this.voiceEpoch);
 }
 menuCharacterVoice(kind){
  const profile=CHARACTER_SOUNDS[MOMONGA_ID];
  if(!this.menuActive||!this.enabled||!this.characterEnabled||!this.characterVolume||!this.audio.context||!['sparkle1','sparkle2','success','praise','conceded','enboo','inningEnd'].includes(kind))return;
  const fading=!!this.slots.character?.source;
  this.clearCharacterVoice();
  this.voiceQueue.push({id:profile[kind],notBefore:this.audio.context.currentTime+(fading?.13:0)});
  this.nextCharacterVoice(this.voiceEpoch);
 }
 async nextCharacterVoice(epoch){
  if(epoch!==this.voiceEpoch)return;
  const next=this.voiceQueue.shift();
  if(!next){this.mix();return;}
  const waiting=this.start('character',next.id,false,null,'character',()=>this.nextCharacterVoice(epoch),next.notBefore);
  if(this.slots.character)this.slots.character.moment=next.moment;
  const started=await waiting;
  if(!started&&epoch===this.voiceEpoch){this.stop('character');this.nextCharacterVoice(epoch);}
 }
 update(game,settings,enabled,active,characterEnabled=true,characterVolume=80,{replay=false,announcing=false,menu=false}={}){
  if(this.game!==game){this.reset();this.game=game;}
  this.settings=settings;this.enabled=enabled;this.pageActive=active;this.replayActive=!!game&&replay;this.menuActive=!!menu&&!game;this.announcing=announcing;
  this.characterEnabled=characterEnabled!==false;this.characterVolume=level(characterVolume,80);
  if(!enabled||(!active&&!this.replayActive&&!this.menuActive)||!this.characterEnabled||!this.characterVolume){if(this.slots.character||this.voiceQueue.length)this.clearCharacterVoice();}
  if(enabled&&active)this.preloadCharacter(game);
  if(game&&['change','board-extension','ended'].includes(game.phase)&&this.trimLongMiichanVoices())this.nextCharacterVoice(this.voiceEpoch);
  // The replay renders a snapshot while the live match is paused (including
  // an online replay lock). Keep existing audio nodes, never re-trigger them.
  if(this.replayActive){this.mix();return;}
  const newPlate=game&&!game.batFinished&&['aim','windup','pitch','miss','field'].includes(game.phase)&&game.outs<(game.outsNeeded??3);
  if(newPlate){
   const side=game.side;for(const other of ['home','away'])if(other!==side&&this.slots[other]?.loop&&momongaSong(this.slots[other].id))this.stop(other);const key=[game.inning,game.half,game.battingIndex[side],game.batter.id,game.box?.[game.batter.id]?.pa,game.derby?.turn].join('/');
   // Once the next batter is up, latch the quieter volume even if no
   // batting song is assigned. Do not bring the old hit cue back up later.
   for(const slot of ['home','away']){
    const previous=this.slots[slot];
    if(previous?.resultKind==='hit'&&previous.atBat!==key)previous.ducked=true;
   }
   const chance=game.phase==='field'&&game.field?.characterChanceBefore!==undefined?game.field.characterChanceBefore:!!(game.bases?.[1]||game.bases?.[2]);
   const clubId=eventClub(game,side,game.batter.id)?.id;
   const fallback=defaultTeamCheer(clubId,chance)||(game.worldMusic&&side===game.userSide?DEFAULT_CAREER_CHEER:null);
   const track=trackForEvent(settings,chance?(clubId===MOMONGA_ID?['chance']:['chance','cheer']):['cheer'],gameMusicKeys(game,side,game.batter.id),fallback);
   if(this.atBat!==key||this.cheerTrack!==track){
    this.atBat=key;this.atBatSide=side;this.cheerTrack=track;
    if(this.slots[side]?.loop&&!(momongaSong(track)&&this.slots[side].id===track))this.stop(side);
   }
   const current=this.slots[side];
   if(track&&enabled&&active&&(!current||current.loop&&current.id!==track||!current.loop&&current.atBat!==key)){
    this.start(side,track,true,key);
   }
  }else if(!game||game.batFinished||game.outs>=(game.outsNeeded??3)||['change','career-ready','ended','derby-break'].includes(game.phase)){
   for(const side of ['home','away'])if(this.slots[side]?.loop){
    // Keep the dedicated song across plate appearances, not a side change.
    const keep=game&&game.side===side&&!['change','career-ready','ended','derby-break'].includes(game.phase)&&momongaSong(this.slots[side].id);
    if(!keep)this.stop(side);
   }
   this.atBat=null;this.atBatSide=null;this.cheerTrack=null;
  }
  this.mix();
 }
 result(game,kind,player,side=kind==='hit'?game.side:game.side==='home'?'away':'home',thirdOut=false){
  if(!this.enabled||!this.pageActive||game!==this.game||!this.audio.context)return;
  const id=trackForEvent(this.settings,thirdOut?['thirdOut',kind]:[kind],gameMusicKeys(game,side,player),defaultTeamResult(eventClub(game,side,player)?.id,kind));
  if(!id)return;
  // A later cue replaces the previous sound only for the team that owns it.
  this.start(side,id,false,this.atBat,kind);
 }
 preview(id,slot,quiet=false){
  this.previewKind=slot;this.previewQuiet=quiet;
  return this.start('preview',id);
 }
}
