// Decode actual shipped MP3 voice banks in a mobile-sized Chromium page.
// Unlike the unit test, this checks the real Web Audio decoder/graph and asset bytes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const code=source.slice(source.indexOf('const DJ_POS='),source.indexOf(' // v159 (result-banner-once)'));
const index=JSON.parse(fs.readFileSync(path.join(root,'assets/audio/dj-pa-v2/index.json')));
const player=index.byName['源田壮亮']?.find(p=>p.no==='6');
assert(player&&player.spoken==='Sosuke Genda','Real Genda name clip is mandatory');
const playerId=Object.keys(index.byId).find(id=>index.byId[id].clip===player.clip);
const rosterPlayer={id:playerId,name:player.name,no:6,pos:'SS'};
const html='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><button id="start">Start</button><div id="modal" hidden></div><script>'+
"let settings={stadiumDJ:true,tts:true,sound:true,soundVolume:80,stadiumDJVolume:90},screen='game',review={playback:false},stadiumAudio,game,analyser;const $=id=>document.getElementById(id);const localize=x=>x,NightI18n={language:'ja'};window.__native=[];Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],speak:u=>__native.push(u.text),cancel(){}}});"+
code+
"document.getElementById('start').onclick=async()=>{const context=new AudioContext();await context.resume();analyser=context.createAnalyser();analyser.connect(context.destination);stadiumAudio={context,effects:analyser};const player="+JSON.stringify(rosterPlayer)+";game={isFixture:true,phase:'aim',inning:1,half:'top',side:'away',outs:0,outsNeeded:3,battingIndex:{away:0},batter:player,box:{},substitutions:[],teams:{home:{batters:[]},away:{batters:[player]}}};await djPrepare(game);djTick(game);window.__ready=true;};window.__stats=()=>({running:stadiumAudio?.context.state,sources:djState?.current?.sources.length,active:djSpeaking(),native:__native.length});window.__wave=()=>{const a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);return a.reduce((max,n)=>Math.max(max,Math.abs(n)),0);};window.__replay=()=>{review.playback=true;game.paused=true;djTick(game);return djSpeaking();};</script>";
const srv=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname.startsWith('/assets/audio/dj-pa-v2/')){
  const f=path.resolve(root,'.'+pathname);
  if(!f.startsWith(path.join(root,'assets/audio/dj-pa-v2')+path.sep)||!fs.existsSync(f)){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',f.endsWith('.mp3')?'audio/mpeg':'application/json');res.end(fs.readFileSync(f));
 }else{res.setHeader('Content-Type','text/html');res.end(html);}
});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+srv.address().port);await page.locator('#start').tap();
 await page.waitForFunction(()=>window.__ready&&window.__stats().sources===3,null,{timeout:12000});
 const stats=await page.evaluate(()=>window.__stats());
 assert.equal(stats.running,'running');assert.equal(stats.native,0);assert(stats.active);
 assert(await page.evaluate(()=>window.__replay()),'PA should continue during a replay');
 // Prove that audio reaches the real output graph, not just a mocked scheduler.
 await page.waitForFunction(()=>window.__wave()>.015,null,{timeout:6000});
 assert.equal(errors.length,0,errors.join('\n'));
 console.log('PASS: shipped Kokoro MP3 decoded in Chromium, name+number clips queued, actual waveform, no device synthesis, continuing during replay');
}finally{await browser?.close();srv.close();}
