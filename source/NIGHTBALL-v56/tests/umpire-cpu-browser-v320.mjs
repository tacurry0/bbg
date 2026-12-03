import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff':'font/woff'};
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost'),file=resolve(dir,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
  if(!file.startsWith(dir+sep)){res.writeHead(403).end();return;}
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
  const bytes=await readFile(file);
  if(file===resolve(dir,'app.js'))res.end(bytes.toString()+'\nwindow.__v320={get game(){return game},get audio(){return stadiumAudio},updateUI,sound,settings};');
  else res.end(bytes);
 }catch{res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({stadiumDJ:false,tts:false,sound:true,soundVolume:80,crowdVolume:0})));
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__v320);
 await page.locator('[data-mode="match"]').tap();
 await page.locator('[data-cpu-level="ultimate"]').tap();
 assert.equal(await page.locator('[data-cpu-level="ultimate"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('nightball.settings')).cpuLevel),'ultimate');
 await page.locator('[data-action="ui-match-start"]').tap();
 await page.locator('#game').waitFor({state:'visible',timeout:30000});
 await page.waitForFunction(()=>__v320.audio.buffers['strikeout-music']&&__v320.game&&!__v320.game.startBlocked,{timeout:30000});
 const meta=await page.evaluate(()=>{
  const g=__v320.game,a=__v320.audio;g.setUmpire('shirai');__v320.updateUI();
  // Route the actual decoded clip to an analyser to verify real waveform data.
  const analyser=a.context.createAnalyser();a.effects.connect(analyser);window.__kAnalyser=analyser;
  return {level:g.cpuLevel,label:document.querySelector('#batter-label').textContent,duration:a.buffers['strikeout-music'].duration};
 });
 assert.equal(meta.level,'ultimate');assert.match(meta.label,/白井/);assert(!/精度|%|accuracy/i.test(meta.label));assert(meta.duration>4.5&&meta.duration<4.9);
 const k=await page.evaluate(()=>{
  const g=__v320.game,a=__v320.audio;
  g.half='bottom';g.strikes=2;g.absRemaining=2;g.absCpuRemaining=0;g.createPitch(NightGame.TYPES[0],{x:0,y:0});
  g.pitch.delivered=true;g.setPhase('pitch');g.take();g.paused=true;
  const voice=a.kMusic;
  return {preview:g.phase,playing:!!voice,visual:!document.querySelector('#impact-fx').hidden};
 });
 assert.equal(k.preview,'abs-call');assert(k.playing&&k.visual,'K preview and supplied MP3 start in the same update');
 await page.waitForFunction(()=>{const a=__kAnalyser,b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);return b.some(x=>Math.abs(x)>.008);},null,{timeout:5000});
 const dedup=await page.evaluate(()=>{const g=__v320.game,a=__v320.audio,v=a.kMusic;g.resolveAbsCall(false);return {same:a.kMusic===v,outs:g.outs};});
 assert(dedup.same&&dedup.outs===1,'K not replayed on confirmation');
 assert.deepEqual(errors,[]);
 console.log('PASS real mobile Chromium: ultimate selection/persistence, umpire name without precision, supplied MP3 decoding/waveform, K preview and deduplication');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
