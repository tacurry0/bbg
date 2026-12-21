/* Recorded baseball foley, a quiet ballpark bed, and bounded Web Audio mixing.
   Recording credits and CC0 source links: assets/audio/credits.json. */
(()=>{
 'use strict';
 const ESSENTIAL=['bat-1','bat-2','mitt-1','mitt-2','swish','foul-ball-warning'];
 const FILES=['bat-1','bat-2','mitt-1','mitt-2','crowd-bed','crowd-cheer','swish','strike-call','strikeout-music','foul-ball-warning'];
 class NightAudio{
  constructor(){
   this.context=null;this.buffers={};this.voices=new Set();this.lastVariant={};this.scene={enabled:true,active:false,volume:78,crowd:50,park:'night',cues:false};this.sceneKey='';this.bed=null;this.lastCheer=-100;this.disposed=false;this.excitement=0;this.bedGain=.26;this.atmosphere={attendance:1,pan:0,tempo:1};this.fxSeed=0x7ad392a1;this.foleyBuffers={};this.loads=new Map();this.retryAt=new Map();this.eventSeen=new Set();this.eventOwners=new WeakMap();this.eventSerial=0;this.noiseBuffers={};
   // No audio transfer on initial home. A gesture warms short frequent sounds;
   // venue ambience and announcements follow the selected match, independently.
   this.files=Promise.resolve([]);
  }
  unlock(){
   if(this.disposed)return;
   if(!this.context){
    try{
     const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
     const c=this.context=new Context({latencyHint:'interactive'});
     this.master=c.createGain();this.effects=c.createGain();this.crowd=c.createGain();this.compressor=c.createDynamicsCompressor();
     this.compressor.threshold.value=-15;this.compressor.knee.value=12;this.compressor.ratio.value=4;this.compressor.attack.value=.003;this.compressor.release.value=.16;
     this.effects.connect(this.master);this.crowd.connect(this.master);this.master.connect(this.compressor);this.compressor.connect(c.destination);
     this.reverb=c.createConvolver();this.wet=c.createGain();this.effects.connect(this.reverb);this.crowd.connect(this.reverb);this.reverb.connect(this.wet);this.wet.connect(this.master);
     this.setPark(this.scene.park,this.scene.parkId);this.sceneKey='';this.update(this.scene);
     this.ready=this.preload(ESSENTIAL);
     if(this.scene.active)this.preloadScene();
    }catch{this.context=null;return;}
   }
   if(this.context.state==='suspended')this.context.resume().catch(()=>{});
  }
  load(id){
   if(this.buffers[id])return Promise.resolve(this.buffers[id]);
   if(!this.context||this.disposed||!FILES.includes(id))return Promise.resolve(null);
   if(this.loads.has(id))return this.loads.get(id);
   const now=this.context.currentTime;
   if((this.retryAt.get(id)||0)>now)return Promise.resolve(null);
   const c=this.context,task=(async()=>{
    try{const response=await fetch(`./assets/audio/${id}.mp3`);if(!response.ok)throw Error(response.status);const b=await c.decodeAudioData(await response.arrayBuffer());if(this.disposed||this.context!==c)return null;this.buffers[id]=b;this.retryAt.delete(id);if(id==='crowd-bed')this.updateBed();return b;}
    catch{this.retryAt.set(id,(this.context?.currentTime||now)+2);return null;}
    finally{this.loads.delete(id);}
   })();this.loads.set(id,task);return task;
  }
  preload(ids=ESSENTIAL){return Promise.all(ids.map(id=>this.load(id)));}
  preloadScene(){
   if(!this.scene.enabled||!this.scene.active)return;
   globalThis.NightMatchSound?.prepare(this);
   const ids=[...ESSENTIAL,'strikeout-music'];if(this.scene.crowd>0&&this.atmosphere.attendance>0)ids.push('crowd-bed','crowd-cheer');if(this.scene.umpireId==='shirai')ids.push('strike-call');void this.preload(ids);
  }
  setListener(camera){
   const m=camera?.matrixWorld?.elements,p=camera?.position;if(!m||!p)return;
   const now=this.context?.currentTime||0,old=this.listener,k=old?1-Math.exp(-Math.max(0,now-old.time)/.11):1;
   const right=old?old.right.map((x,i)=>x+(m[i]-x)*k):[m[0],m[1],m[2]];
   this.listener={right,position:{x:p.x,y:p.y,z:p.z},time:now};
  }
  panAt(point,fallback=0){
   const l=this.listener;if(!l||!point)return Math.max(-.78,Math.min(.78,fallback||0));
   const dx=point.x-l.position.x,dy=(point.z||0)-l.position.y,dz=-point.y-l.position.z,span=Math.max(6,Math.hypot(dx,dy,dz));
   return Math.max(-.78,Math.min(.78,(dx*l.right[0]+dy*l.right[1]+dz*l.right[2])/span));
  }
  spatialDetail(name,detail,game,camera){
   this.setListener(camera);if(!game)return detail;
   const f=game.field,p=game.pitch,object=f||p||game;
   const identity=value=>{let serial=this.eventOwners.get(value);if(!serial){serial=++this.eventSerial;this.eventOwners.set(value,serial);}return serial;};
   // A physical contact has one identity; separate UI actions and separate
   // thrown balls within the same play must remain audible independently.
   const id=name==='tap'?++this.eventSerial:identity(object);
   const family=name==='hit'||name==='perfect'?'contact':name;
   const extra=name==='bounce'?f?.throw?'throw:'+identity(f.throw):[f?.ball?.bounces,(game.playEvents||[]).length].join(':'):name==='catch'||name==='pickup'||name==='throw'?f?[f.manual?.holder,(game.playEvents||[]).length].join(':'):'pitch':name==='run-score'?[game.homeScore,game.awayScore].join(':'):'';
   const point=f?.ball||{x:(p?.targetX||0)*.68,y:0,z:1+(p?.targetY||0)*.5};
   const listener=this.listener?.position,wallDelay=name==='wall'&&listener?Math.min(.22,Math.hypot(point.x-listener.x,(point.z||0)-listener.y,-point.y-listener.z)/343):0;
   const standPan=this.panAt({x:(detail.side||game.side)==='home'?35:-35,y:20,z:4},detail.pan);
   let crowdPan=standPan;
   if(name==='flight'&&f?.ball&&Number.isFinite(point.x)&&Number.isFinite(point.y)){
    const landing=Number.isFinite(f.landing?.x)&&Number.isFinite(f.landing?.y)?f.landing:point;
    // Locate the nearby seating sector from the actual flight and the engine's
    // existing landing forecast. This is an anticipating crowd, not an HR call.
    const angle=Math.atan2(point.x*.35+landing.x*.65,point.y*.35+landing.y*.65);
    const boundary=game.park&&globalThis.NightPlayers?.wallDistance?.(game.park,angle);
    const fence=Number.isFinite(boundary)&&boundary>0?boundary:game.park?.center||122,radius=fence+8;
    const sectorPan=this.panAt({x:Math.sin(angle)*radius,y:Math.cos(angle)*radius,z:6},this.panAt(point,detail.ballPan));
    const depth=Math.max(0,Math.min(1,(Math.hypot(landing.x,landing.y)-48)/Math.max(25,fence-48)));
    const localShare=.55+.30*depth;
    crowdPan=standPan*(1-localShare)+sectorPan*localShare;
   }
   const flightSuppressed=name==='flight'&&!!(game.replayView||game.baseCall?.pending||['play-call','play-review','abs-call','abs-review'].includes(game.phase));
   return {...detail,fieldCatch:!!f,homeBat:game.side==='home',metalBat:!!game.variantRules?.metalBat,eventId:detail.eventId||id+'/'+family+'/'+extra,ballPan:this.panAt(point,detail.ballPan),pan:crowdPan,flightSuppressed,wallDelay,wet:game.weather==='rain'&&game.park?.theme!=='dome'};
  }
  setPark(park,parkId){
   const c=this.context;if(!c)return;this.park=park;this.parkId=parkId;
   const room=this.scene.fullMatch?globalThis.NightMatchSound?.rooms[parkId]:null;
   this.room=room;this.inMatchRoom=this.scene.fullMatch;
   const dome=room?room[6]==='indoor':park==='dome'||parkId?.includes('dome'),school=parkId?.startsWith('school-');
   // Stylized acoustic profiles, not measured architectural impulse responses.
   const profile=room|| (parkId==='taipei-dome'?[1.50,.29,.16]:dome?[1.35,.26,.14]:school?[.36,.075,.04]:park==='pro-outdoor'?[.76,.15,.09]:[.52,.11,.065]);
   const [seconds,decay,mix]=profile,n=Math.ceil(c.sampleRate*seconds),ir=c.createBuffer(2,n,c.sampleRate);let seed=7319;
   for(let ch=0;ch<2;ch++){const a=ir.getChannelData(ch);let smooth=0;for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;smooth=smooth*.58+((seed>>>0)/2147483648-1)*.42;a[i]=smooth*Math.exp(-i/(c.sampleRate*decay))*.30;if(i<c.sampleRate*.018)a[i]=0;}}
   // Early wall/roof reflections differ between covered and open parks.
   for(let ch=0;ch<2;ch++){const a=ir.getChannelData(ch);for(const [i,delay] of (dome?[.033,.064,.102]:[.023,.046]).entries()){const at=Math.floor((delay+ch*.003)*c.sampleRate);if(at<a.length)a[at]+=(i%2?-.024:.037)*(dome?1:.55);}}
   this.reverb.buffer=ir;this.acousticWet=mix;this.wet.gain.setTargetAtTime(mix*(1-.30*(this.atmosphere.attendance||0)),c.currentTime,.08);
  }
  setCharacterDuck(active){
   if(this.characterDuck===active)return;
   this.characterDuck=active;
   const c=this.context;if(c&&this.crowd)this.crowd.gain.setTargetAtTime(Math.max(0,Math.min(100,Number(this.scene.crowd)||0))/100*(active?.28:1),c.currentTime,.06);
  }
  update(scene){
   this.scene={...this.scene,...scene};const s=this.scene,key=[s.enabled,s.active,s.volume,s.crowd,s.park,s.parkId,s.cues,s.umpireId,s.fullMatch,s.rain].join('/');if(key===this.sceneKey)return;this.sceneKey=key;
   const c=this.context;if(!c)return;
   if(!s.fullMatch||!s.active||!s.enabled||!s.volume){
    for(const v of this.voices)if(v.clip){if(v===this.cheerVoice){this.cheerVoice=null;this.lastCheer=-100;}this.stopVoice(v);}
   }
   if(this.park!==s.park||this.parkId!==s.parkId||s.fullMatch!==this.inMatchRoom){this.setPark(s.park,s.parkId);this.stopBed();}
   if(this.rainBed!==s.rain){this.rainBed=s.rain;this.stopBed();}
   const volume=Math.max(0,Math.min(100,Number(s.volume)||0))/100,crowd=Math.max(0,Math.min(100,Number(s.crowd)||0))/100;
   this.master.gain.cancelScheduledValues(c.currentTime);this.master.gain.setTargetAtTime(s.enabled?volume*.82:0,c.currentTime,.012);
   this.crowd.gain.setTargetAtTime(crowd*(this.characterDuck?.28:1),c.currentTime,.06);
   if(!s.enabled||!s.active){this.stopBed();if(!s.enabled)this.stopEffects();}else this.updateBed();
   this.wasActive=s.active&&s.enabled;if(this.wasActive)this.preloadScene();
  }
  rand(){this.fxSeed=(Math.imul(this.fxSeed,1664525)+1013904223)|0;return (this.fxSeed>>>0)/4294967296;}
  variant(group){const n=this.lastVariant[group]===1?2:1;this.lastVariant[group]=n;return `${group}-${n}`;}
  sample(id,{gain=1,rate=1,pan=0,delay=0,crowd=false,duration,fade=.04,offset=0,loop=false,lowpass=0}={}){
   const c=this.context,buffer=this.buffers[id];if(!c||!this.scene.enabled||this.disposed)return null;if(!buffer){void this.load(id);return null;}
   if(this.voices.size>=12){const oldest=[...this.voices].find(v=>v!==this.bed&&v!==this.foulWarningVoice);this.stopVoice(oldest);}
   const source=c.createBufferSource(),amp=c.createGain(),nodes=[source,amp];source.buffer=buffer;source.playbackRate.value=rate;source.loop=loop;
   if(lowpass&&typeof c.createBiquadFilter==='function'){const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=Math.max(400,Math.min(15000,lowpass));filter.Q.value=.52;source.connect(filter);filter.connect(amp);nodes.push(filter);}else source.connect(amp);let end=amp;
   if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));amp.connect(p);end=p;nodes.push(p);}
   end.connect(crowd?this.crowd:this.effects);
   const start=c.currentTime+delay,available=(buffer.duration-offset)/rate,length=duration?Math.min(duration,available):available;
   amp.gain.setValueAtTime(loop?0:gain,start);
   if(loop)amp.gain.linearRampToValueAtTime(gain,start+.7);
   else if(crowd){const attack=Math.min(.16,length*.22);amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(gain,start+attack);amp.gain.setValueAtTime(gain,start+Math.max(attack,length-fade));amp.gain.linearRampToValueAtTime(0,start+length);}
   else if(duration&&length>.02){amp.gain.setValueAtTime(gain,start+Math.max(.005,length-Math.min(.02,length*.3)));amp.gain.linearRampToValueAtTime(0,start+length);}
   const voice={source,amp,nodes,loop};this.voices.add(voice);source.onended=()=>{this.voices.delete(voice);nodes.forEach(n=>{try{n.disconnect();}catch{}});};
   source.start(start,offset);if(!loop)source.stop(start+length+.01);return voice;
  }
  stopVoice(v){if(!v)return;try{v.source.stop();}catch{}this.voices.delete(v);v.nodes.forEach(n=>{try{n.disconnect();}catch{}});}
  stopEffects(){for(const v of [...this.voices])if(v!==this.bed)this.stopVoice(v);this.kMusic=null;}
  stopStrikeoutMusic(){if(this.kMusic){this.stopVoice(this.kMusic);this.kMusic=null;}}
  setAtmosphere(a){if(!a)return;const oldAttendance=this.atmosphere.attendance;if(oldAttendance!==a.attendance&&this.context&&this.wet)this.wet.gain.setTargetAtTime((this.acousticWet||0)*(1-.30*(a.attendance||0)),this.context.currentTime,.18);const changed=a.attendance!==this.atmosphere.attendance||a.reaction!==this.atmosphere.reaction||Math.abs((a.homeExcite||0)-(this.atmosphere.homeExcite||0))>.10||Math.abs((a.awayExcite||0)-(this.atmosphere.awayExcite||0))>.10;this.atmosphere=a;if(a.reaction==='review'&&this.cheerVoice){this.stopVoice(this.cheerVoice);this.cheerVoice=null;this.lastCheer=-100;}if(changed&&this.bed&&this.context)this.bed.amp.gain.setTargetAtTime(this.crowdBedLevel(),this.context.currentTime,.32);}
  crowdBedLevel(){const a=this.atmosphere;return this.bedGain*(.62+this.excitement*.64+.48*Math.max(a.homeExcite||0,a.awayExcite||0))*a.attendance*(a.reaction==='review'?.30:a.reaction==='close'?.52:a.reaction==='foul'?.76:1);}
  updateBed(){if(this.scene.active&&this.scene.enabled&&this.scene.crowd>0&&!this.bed){const room=this.room,rain=this.scene.rain&&room&&room[6]!=='indoor';
    this.bedGain=(this.park?.startsWith('school-')?.13:.26)*(room?.[3]||1)*(rain?.91:1);
    this.bed=this.sample('crowd-bed',{gain:this.crowdBedLevel(),crowd:true,loop:true,lowpass:rain?6500:room?.[5]||0});}if(this.scene.crowd===0)this.stopBed();}
  // Game-situation excitement (0..1) from NightGame.crowdExcitement: the
  // bed swells and every cheer gets louder as the game tightens.
  setExcitement(v){
   const x=Math.max(0,Math.min(1,Number(v)||0));
   if(Math.abs(x-this.excitement)<.04)return;
   this.excitement=x;
   if(this.bed&&this.context)this.bed.amp.gain.setTargetAtTime(this.crowdBedLevel(),this.context.currentTime,.4);
  }
  stopBed(){if(!this.bed)return;const v=this.bed;this.bed=null;this.stopVoice(v);}
  cheer(level=1,seconds=3,pan=this.atmosphere.pan,rate=1,kind='cheer'){
   const c=this.context;if(!c||!this.scene.enabled||!this.scene.crowd||!this.atmosphere.attendance)return;
   const scaled=Math.min(1.3,level*(0.72+this.excitement*.55)*this.atmosphere.attendance);
   // Replace a small reaction with a big one; never stack several crowd recordings.
   if(c.currentTime-this.lastCheer<.45&&scaled<=this.cheerLevel)return;
   if(this.cheerVoice)this.stopVoice(this.cheerVoice);
   this.lastCheer=c.currentTime;this.cheerLevel=scaled;
   const pool=kind==='sigh'?(level<.26?[0,4]:[4,8]):level<.41?[0,5]:level<.83?[5,10]:[10,15];
   this.cheerVoice=globalThis.NightMatchSound?.play(this,kind,{gain:scaled*.44,crowd:true,pan:(pan||0)*(this.room?.[4]||1),rate:(.96+(this.atmosphere.tempo||1)*.04)*rate,duration:seconds,fade:Math.min(.49,seconds*.35)},pool)||this.sample('crowd-cheer',{gain:scaled*.54,crowd:true,pan,rate:(.96+this.atmosphere.tempo*.04)*rate,duration:seconds,offset:this.rand()*.5,fade:Math.min(1.4,seconds*.55)});
  }
  noise(kind,gain=.2,pan=0,delay=0){
   const c=this.context;if(!c||!this.scene.enabled)return;
   const cached=this.noiseBuffers[kind];if(cached){this.buffers.transient=cached;this.sample('transient',{gain,rate:kind==='timing'?1.7:kind==='bounce'?1.20:1,pan,delay,lowpass:kind==='dirt'?2700:kind==='metal'?6800:kind==='concrete'?4300:kind==='wall'?1850:4800});return;}
   const length=['wall','metal','concrete'].includes(kind)?.21:['bounce','dirt'].includes(kind)?.115:.035,n=Math.ceil(c.sampleRate*length),buffer=c.createBuffer(1,n,c.sampleRate),a=buffer.getChannelData(0);
   let smooth=0;for(let i=0;i<n;i++){smooth=.68*smooth+.32*(this.rand()*2-1);a[i]=(smooth+(['wall','metal','concrete'].includes(kind)?Math.sin(i/c.sampleRate*2*Math.PI*(kind==='metal'?480:kind==='concrete'?205:105))*.47:0))*Math.exp(-i/(c.sampleRate*(['wall','metal','concrete'].includes(kind)?(kind==='metal'?.061:.043):['bounce','dirt'].includes(kind)?.018:.005)))*Math.min(1,i/20);}
   // Same bounded voice lifecycle as recordings, without caching throwaway buffers.
   this.noiseBuffers[kind]=buffer;this.buffers['transient']=buffer;this.sample('transient',{gain,rate:kind==='timing'?1.7:kind==='bounce'?1.20:1,pan,delay,lowpass:kind==='dirt'?2700:kind==='metal'?6800:kind==='concrete'?4300:kind==='wall'?1850:4800});
  }
  footstep(event){
   if(Array.isArray(event)){for(const item of event.slice(0,2))this.footstep(item);return;}
   if(event?.id){if(this.eventSeen.has(event.id))return;this.eventSeen.add(event.id);if(this.eventSeen.size>256)this.eventSeen.delete(this.eventSeen.values().next().value);}
   const c=this.context;if(!event||!c||!this.scene.active||!this.scene.enabled||this.scene.volume<=0)return;
   const surface=['dirt','artificial','natural'].includes(event.surface)?event.surface:'natural',kind=event.kind==='slide'?'slide':'step',wet=event.wet===true&&surface==='dirt',key='foley-'+kind+'-'+surface+(wet?'-wet':'');
   if(kind==='slide'&&globalThis.NightMatchSound?.play(this,'slide',{gain:Math.min(.25,Math.max(0,event.gain||0)),rate:wet?.93:1,pan:event.pan||0,lowpass:wet?2700:7900},surface==='dirt'?[0,2]:surface==='artificial'?[2,4]:[4,6]))return;
   // Cache at most eight small mono foley buffers (including wet dirt). Noise is local and
   // never consumes the engine's Math.random stream.
   if(!this.foleyBuffers[key]){
    const duration=kind==='slide'?(wet?.34:.28):surface==='dirt'?(wet?.11:.085):.06;
    const buffer=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),data=buffer.getChannelData(0);
    let low=0;for(let i=0;i<data.length;i++){const t=i/c.sampleRate,noise=this.rand()*2-1;low=low*.72+noise*.28;const grit=surface==='dirt'?(wet?.42:.88):surface==='artificial'?.52:.30;const env=kind==='slide'?Math.sin(Math.PI*Math.min(1,t/duration))*.72:Math.exp(-t/(surface==='dirt'?(wet?.032:.019):.012));data[i]=(low*.75+(noise-low)*grit+Math.sin(t*Math.PI*2*95)*.14)*env*Math.min(1,i/18);}
    this.foleyBuffers[key]=buffer;
   }
   this.buffers[key]=this.foleyBuffers[key];this.sample(key,{gain:Math.min(.25,Math.max(0,event.gain||0)),rate:.91+this.rand()*.18,pan:Math.max(-.75,Math.min(.75,event.pan||0)),lowpass:surface==='dirt'?(wet?2800:5500):surface==='artificial'?3200:2100});
  }
  benchClap(pan=0){
   if(!this.scene.active||!this.scene.enabled)return;
   this.sample(this.variant('mitt'),{gain:.10,rate:1.43,pan,delay:.08,duration:.095,lowpass:5400});
  }
  // Accessibility audio cues (v131): short, quiet synthesized tones routed
  // through the effects bus, so the existing SE (sound) volume governs them.
  // Patterns are deliberately distinct in pitch and rhythm; they only sound
  // when the player turned the guide on (scene.cues, default off).
  cue(kind){
   const c=this.context;if(!c||!this.scene.enabled||!this.scene.cues||this.disposed||typeof c.createOscillator!=='function')return false;
   const patterns=NightAudio.CUES[kind];if(!patterns)return false;
   const now=c.currentTime;
   if(this.lastCueKind===kind&&now-this.lastCueAt<.12)return true; // collapse duplicate emissions of the same event
   this.lastCueKind=kind;this.lastCueAt=now;
   for(const [freq,delay,dur] of patterns){
    try{
     const osc=c.createOscillator(),amp=c.createGain();osc.type='sine';osc.frequency.value=freq;
     const start=now+delay;amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(.14,start+.012);amp.gain.setValueAtTime(.14,start+Math.max(.013,dur-.03));amp.gain.linearRampToValueAtTime(0,start+dur);
     osc.connect(amp);amp.connect(this.effects);osc.start(start);osc.stop(start+dur+.02);
    }catch{return false;}
   }
   return true;
  }
  stopIntro(){if(this.introVoice)this.stopVoice(this.introVoice);this.introVoice=null;}
  introBeat(kind,variant=0){
   const c=this.context;if(!c||!this.scene.enabled||this.scene.volume<=0)return;
   this.stopIntro();
   if(kind==='battery'||kind==='practice'){this.introVoice=this.sample(this.variant('mitt'),{gain:.17,duration:.12,rate:1.04});return;}
   if(kind==='batter'){this.introVoice=this.sample('swish',{gain:.10,duration:.12,rate:1.2});return;}
   if(kind==='entrance'){this.footstep({surface:'dirt',gain:.14});return;}
   if(!['versus','faceoff','playball'].includes(kind))return;
   const key='intro-sting-'+kind+'-'+variant;
   if(!this.buffers[key]){
    const d=kind==='playball'?.52:.32,buf=c.createBuffer(1,Math.ceil(c.sampleRate*d),c.sampleRate),a=buf.getChannelData(0),root=[196,220,247,262,294][variant%5]||220;
    for(let i=0;i<a.length;i++){const t=i/c.sampleRate,step=Math.min(2,Math.floor(t/(d/3))),local=t-step*d/3,f=root*[1,1.25,1.5][step],env=Math.min(1,local/.012)*Math.exp(-local*13)*Math.min(1,(d-t)/.05);a[i]=(Math.sin(2*Math.PI*f*t)+.25*Math.sin(2*Math.PI*f*2*t))*env*.20;}
    this.buffers[key]=buf;
   }
   this.introVoice=this.sample(key,{gain:.38,duration:kind==='playball'?.52:.32,lowpass:3300});
  }
  play(name,detail={}){
   if(!this.context||!this.scene.enabled)return;
   if(detail.eventId){if(this.eventSeen.has(detail.eventId))return;this.eventSeen.add(detail.eventId);if(this.eventSeen.size>256)this.eventSeen.delete(this.eventSeen.values().next().value);}
   const jitter=()=>.975+this.rand()*.05,pan=Number.isFinite(detail.ballPan)?detail.ballPan:detail.hand==='L'?.16:-.16;
   switch(name){
    case'hit':case'perfect':{
     const f=globalThis.NightPlayFeel?.contactSound(detail)||{gain:name==='perfect'?.96:.76,rate:1,lowpass:7500,duration:.12,cheer:.15};
     const kind=detail.contactType==='jammed'||detail.contactType==='bunt'?'jam':['tip','graze','weak'].includes(detail.contactType)?'cut':'sweet';
     // Each contact has a different attack and decay even when it shares a sample.
     const shape={sweet:[1.06,.17],solid:[.96,.115],tip:[1.17,.089],graze:[1.36,.053],jammed:[.81,.14],weak:[.9,.099],bunt:[1.04,.08]}[detail.contactType]||[1,.12];
     if(!globalThis.NightMatchSound?.play(this,kind,{gain:f.gain,rate:shape[0]*(.94+.09*Math.min(1,(detail.contactKmh||110)/155)),lowpass:f.lowpass,pan,duration:shape[1]}))this.sample(this.variant('bat'),{gain:f.gain,rate:f.rate*jitter(),lowpass:f.lowpass,duration:f.duration,pan});
     if(detail.metalBat&&detail.contactType!=='bunt')this.noise('metal',Math.min(.075,f.gain*.065),pan);
     this.cheer(f.cheer*(detail.deepFlight?1.20:1),detail.deepFlight?2:1.1,detail.pan??this.atmosphere.pan,1.04);break;
    }
    case'flight':if(!detail.flightSuppressed)this.cheer(detail.deepFlight?.75:.30,detail.deepFlight?3.4:1.8,detail.pan??this.atmosphere.pan,1.04);break;
    case'catch':{
     const edge=Math.min(1,Math.abs(detail.ballPan||0)*1.4),hard=Math.min(1,(detail.catchKmh||95)/155),special=['dive','jump','wall','robbery'].includes(detail.action);
     if(!globalThis.NightMatchSound?.play(this,detail.fieldCatch?'grab':'mitt',{gain:(.50+.35*hard)*(1-.20*edge),rate:.94+hard*.08,lowpass:4100+4000*hard-950*edge,pan:detail.ballPan||0},detail.fieldCatch?hard<.55?[0,4]:[4,8]:hard<.8?[0,5]:[5,10]))this.sample(this.variant('mitt'),{gain:(.50+.35*hard)*(1-.20*edge),rate:(.90+.16*hard-.08*edge)*jitter(),lowpass:3600+4000*hard-950*edge,pan:detail.ballPan||0,duration:.12});
     if(special)this.noise('dirt',.13);break;
    }
    case'pickup':if(!globalThis.NightMatchSound?.play(this,'grab',{gain:.31+.16*Math.min(1,(detail.catchKmh||60)/125),rate:.96,lowpass:3900,pan:detail.ballPan||0},[0,4]))this.sample(this.variant('mitt'),{gain:.31+.16*Math.min(1,(detail.catchKmh||60)/125),rate:.89*jitter(),lowpass:3500,pan:detail.ballPan||0,duration:.10});if(detail.hardGround)this.noise('dirt',.09);break;
    case'swing':this.sample('swish',{gain:detail.power?.24:.13,rate:(detail.power?1.48:1.87)*jitter(),lowpass:detail.power?6800:10500,pan});break;
    case'pitch':this.sample('swish',{gain:.035+.065*Math.min(1,(detail.pitchKmh||120)/160),rate:(1.5+(detail.pitchKmh||120)/200)*jitter(),pan:.08});break;
    case'throw':{const force=Math.min(1,(detail.throwKmh||75)/130);this.sample('swish',{gain:.055+.13*force,rate:(1.50+force*.7)*jitter(),lowpass:4400+force*6500,pan:detail.ballPan||0});break;}
    case'bounce':{const speed=Math.min(1,(detail.impactKmh||detail.contactKmh||45)/135),dirt=detail.surface==='dirt'||detail.hardGround;this.noise(dirt?'dirt':'bounce',(dirt?.13:detail.surface==='artificial'?.17:.12)+.13*speed,detail.ballPan||0);break;}
    case'wall':if(!globalThis.NightMatchSound?.play(this,'wall',{gain:.32+.20*Math.min(1,(detail.impactKmh||90)/150),pan:detail.ballPan||0},detail.wall==='metal'?[6,8]:detail.wall==='concrete'?[4,6]:[0,4]))this.noise(detail.wall==='metal'?'metal':detail.wall==='concrete'?'concrete':'wall',.32+.20*Math.min(1,(detail.impactKmh||90)/150),detail.ballPan||0,detail.wallDelay||0);this.cheer(.40,1.5,detail.pan);break;
    case'great':this.cheer(.92,3.1,-(detail.pan??this.atmosphere.pan),1.05);this.benchClap(-(detail.pan||0));break;
    case'run-score':this.cheer(.85,3.0,detail.pan??this.atmosphere.pan,1.04);this.benchClap(detail.pan||0);break;
    case'safe':this.cheer(detail.result==='triple'?.79:detail.result==='double'?.65:.42,2.2,detail.pan??this.atmosphere.pan);break;
    case'foul-ball-warning':if(!this.foulWarningVoice||!this.voices.has(this.foulWarningVoice))this.foulWarningVoice=this.sample('foul-ball-warning',{gain:.88});break;
    case'foul':this.cheer(Math.abs(detail.ballPan||0)>.35?.25:.12,1.0,detail.ballPan||this.atmosphere.pan,1.12,'sigh');break;
    case'out':if(this.cheerLevel<.6&&this.cheerVoice){this.stopVoice(this.cheerVoice);this.lastCheer=-100;}this.cheer(detail.result==='doubleplay'||detail.great?.86:.34,detail.great?2.7:1.5,-(detail.pan??this.atmosphere.pan),1.04,detail.homeBat&&!detail.great&&detail.result!=='doubleplay'?'sigh':'cheer');break;
    case'strike':if(detail.umpireId==='shirai')this.sample('strike-call',{gain:.90,fade:.035});this.cheer(.12,1,-this.atmosphere.pan);break;
     case'strikeout-music':this.stopStrikeoutMusic();this.kMusic=this.sample('strikeout-music',{gain:.55,rate:1});break;
    case'strikeout-cancel':this.stopStrikeoutMusic();break;
    case'strikeout':if(this.cheerVoice){this.stopVoice(this.cheerVoice);this.lastCheer=-100;}this.cheer(.70,2.1,-this.atmosphere.pan,1.06);break;
    case'foul-tip':if(!globalThis.NightMatchSound?.play(this,'cut',{gain:.33,rate:1.12,lowpass:10500,duration:.075,pan}))this.sample(this.variant('bat'),{gain:.33,rate:1.27*jitter(),lowpass:10500,duration:.075,pan});break;
    case'bat-break':if(detail.metalBat)return;this.sample(this.variant('bat'),{gain:.51,rate:.72*jitter(),lowpass:2300,duration:.13,pan});this.noise('wall',.12,pan);break;
    case'field-call':this.cheer(.17,.65,detail.ballPan||0,1.12);break;
    case'pitch-bounce':this.noise('dirt',.22+.11*Math.min(1,(detail.pitchKmh||100)/150),detail.ballPan||0);break;
    case'hbp':this.noise('wall',.28,detail.ballPan||0);this.cheer(.18,1.1,detail.ballPan||0,1,'sigh');break;
    case'ball':break;
    case'homer':this.cheer(1.15,6.5,this.atmosphere.pan,.98);break;
    case'win':this.cheer(1.15,8);break;
    case'timing':this.noise('timing',.12);break;
    case'tap':this.noise('tap',.08);break;
   }
  }
 }
 NightAudio.CUES=Object.freeze({strike:[[880,0,.08]],ball:[[392,0,.09]],foul:[[587,0,.055],[587,.085,.055]],hit:[[659,0,.06],[988,.075,.09]],homer:[[659,0,.06],[880,.075,.06],[1319,.15,.11]],out:[[523,0,.06],[330,.075,.1]],safe:[[784,0,.06],[1047,.075,.09]]});
 NightAudio.FILES=FILES;NightAudio.ESSENTIAL=ESSENTIAL;window.NightAudio=NightAudio;
})();
