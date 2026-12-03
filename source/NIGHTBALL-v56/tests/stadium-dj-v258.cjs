// Current PA spec: a versioned, multi-bank recording path plus graceful native fallback.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync(__dirname+'/../dist/app.js','utf8');
const code=app.slice(app.indexOf('const DJ_POS='),app.indexOf(' // v159 (result-banner-once)'));
(async()=>{
 const spoken=[],started=[],stopped=[],fetches=[];
 const mockSynth={getVoices:()=>[{name:'Samantha',lang:'en-US'},{name:'Daniel',lang:'en-GB'}],cancel(){},speak(u){spoken.push(u)}};
 const ctx={assert,console,now:0,screen:'game',settings:{stadiumDJ:true,tts:true,sound:true,soundVolume:80,stadiumDJVolume:90},document:{hidden:false},review:{playback:false},
  performance:{now:()=>ctx.now},$:()=>({hidden:!ctx.modal}),
  localize:x=>x,NightI18n:{language:'ja'},setTimeout,clearTimeout,Math,
  window:{speechSynthesis:mockSynth},SpeechSynthesisUtterance:class {constructor(text){this.text=text;}}};
 vm.createContext(ctx);
 vm.runInContext(code,ctx);
 const run=s=>vm.runInContext(s,ctx);
 run(`var game={isFixture:true,phase:'aim',inning:1,half:'top',side:'away',outs:0,outsNeeded:3,battingIndex:{away:0},batter:{id:'x',name:'張仁瑋',no:28,pos:'RF'},box:{},substitutions:[],teams:{away:{},home:{}}};`);
 run('djTick(game)');
 assert.equal(spoken.length,1);assert.match(spoken[0].text,/Number 28, 張仁瑋/);assert.equal(spoken[0].voice.name,'Daniel');
 run('djTick(game)');assert.equal(spoken.length,1,'no repeated batter intro');
 assert.equal(run("djPlayer({name:'源田壮亮',englishName:'Sosuke Genda',no:6})"),'Number 6, Sosuke Genda');
 run("game.phase='change'");spoken[0].onend();run('djTick(game)');assert.equal(spoken.length,1);
 run("game.phase='result';djResult(game,{en:'HOME RUN'})");assert.match(spoken.at(-1).text,/^Home run!/);
 run("settings.stadiumDJ=false;settings.tts=false;djTick(game)");assert.equal(run('djSpeaking()'),false);
 run("settings.stadiumDJ=true;game.phase='ended';djFinal(game)");assert.match(spoken.at(-1).text,/ballgame/);
 // Now test true asset path, with the same matrix schema as generated banks.
 const entry={pack:'owls',clip:'player-1',name:'張仁瑋',spoken:'Chang Jen-Wei',no:'28',provenance:'override'};
 const entry2={pack:'foxes',clip:'player-2',name:'李凱威',spoken:'Lee Kai-Wei',no:'5',provenance:'approximate'};
 const index={version:2,voice:'am_michael',byId:{x:entry,y:entry2},byName:{'張仁瑋':[entry],'李凱威':[entry2]}};
 const bank=(clips)=>({version:2,voice:'am_michael',clips:Object.fromEntries(clips.map((k,i)=>[k,[i*2,1]]))});
 const common=bank(['welcome','hr','hr-2','hr-3','final','order-1','order-2','pos-8','pos-5','pitching','pinch','abs-overturned','result-strikeout']);
 const files={'index.json':index,'common.json':common,'owls.json':bank(['player-1']),'foxes.json':bank(['player-2'])};
 const node=()=>({gain:{value:0},frequency:{value:0},connect(){},disconnect(){}});
 ctx.stadiumAudio={context:{state:'running',currentTime:1,destination:{},decodeAudioData:async()=>({duration:100}),createGain:node,createBiquadFilter:node,createBufferSource(){const s={connect(){},start(at,offset,len){started.push({at,offset,len,s});},stop(){stopped.push(s);}};return s;}},effects:{}};
 ctx.fetch=async url=>{const name=url.split('/').at(-1);fetches.push(name);return {ok:!!files[name]||name.endsWith('.mp3'),json:async()=>files[name],arrayBuffer:async()=>new ArrayBuffer(1)};};
 run("stopDJ();game={...game,phase:'aim',box:{},teams:{home:{batters:[{id:'x',name:'張仁瑋',no:28}]},away:{batters:[{id:'y',name:'李凱威',no:5}]}}};");
 await run('djPrepare(game)');
 assert(fetches.includes('owls.mp3')&&fetches.includes('foxes.mp3')&&fetches.includes('common.mp3'));
 assert.equal(run("djEntry(djIndex,{id:'x',name:'張仁瑋',no:'28'}).clip"),'player-1');
 assert.equal(run("djEntry(djIndex,{id:'x',name:'Edited',no:28})"),null,'do not announce renamed player');
 assert.equal(run("djEntry(djIndex,{id:'other',name:'張仁瑋',no:28}).clip"),'player-1','drafted/copied roster uses name and number');
 const settle=()=>new Promise(r=>setTimeout(r,0));
 run('djTick(game)');await settle();await settle();
 assert.equal(started.length,3,'order, position, and full number/name recorded clip');
 assert.equal(spoken.length,3,'asset path does not use device synthesis');
 const intro=started.at(-1).s;
 run("review.playback=true;game.paused=true;djTick(game)");
 assert(!stopped.includes(intro),'replay/overlay does not cut existing PA');
 run("review.playback=false;game.paused=false;game.phase='result';djResult(game,{en:'HOME RUN'})");await settle();await settle();
 assert(stopped.includes(intro),'urgent HR supersedes stale at-bat intro');
 const hr=started.at(-1).s,hrCount=started.length;
 run("game.phase='ended';djFinal(game);djTick(game)");assert.equal(started.length,hrCount,'final waits for HR');
 hr.onended();run('djTick(game)');await settle();await settle();assert(started.length>hrCount,'queued final plays');
 started.at(-1).s.onended();
 const beforeVerdicts=started.length,beforeNative=spoken.length;
 run("game={...game,phase:'result'};settings.stadiumDJ=false;settings.tts=true");
 for(const en of ['STRIKEOUT','STRIKE','BALL','OUT','SAFE','FLY OUT','GROUND OUT','DOUBLE PLAY','SINGLE','WALK','HIT BY PITCH','STEAL OUT']){
  run('speakPlay('+JSON.stringify({en,ja:'判定',kind:'out'})+')');
 }
 await settle();await settle();
 assert.equal(started.length,beforeVerdicts,'no PA sound for play verdicts, even with old TTS setting');
 assert.equal(spoken.length,beforeNative,'no native fallback for verdicts');
 run("speakPlay({en:'HOME RUN',ja:'ホームラン',kind:'homer'})");await settle();await settle();
 assert(['hr','hr-2','hr-3'].some(k=>started.at(-1).offset===common.clips[k][0]),'HR fallback still plays without PA');
 const resultVoice=started.at(-1).s, beforeReplay=started.length;
 run("review.playback=true;djTick(game);speakPlay({en:'HOME RUN',kind:'homer'})");await settle();
 assert(!stopped.includes(resultVoice),'existing HR audio continues during replay');assert.equal(started.length,beforeReplay,'do not announce replayed events');
 run("settings.stadiumDJVolume=0;djTick(game)");assert(!run('djSpeaking()'));
 assert(app.includes('stadiumDJ:true')&&app.includes('data-action=')&&app.includes('dj-volume-output'));
 console.log('PASS stadium PA v2: preloading, roster voice, fallback, priority, replay, final, volume & commentary');
})().catch(e=>{console.error(e);process.exitCode=1;});
