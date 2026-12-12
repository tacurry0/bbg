// Paired local diagnostics, never a physical-device FPS benchmark.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const current=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const baseline=resolve(process.env.BASELINE_DIST||fileURLToPath(new URL('../../../../bbg-baseline/source/NIGHTBALL-v56/dist/',import.meta.url)));
const out=resolve(process.env.PERFORMANCE_OUT||'work/performance-v383');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.mp4':'video/mp4','.woff':'font/woff','.glb':'model/gltf-binary'};
const hook=`performance.mark('qa-app-ready');globalThis.__perfQA={get game(){return game},get renderer(){return renderer},get settings(){return settings},get review(){return review},updateUI,home};`;
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://local').pathname,old=path.startsWith('/before/'),root=old?baseline:current;
 const local=path.replace(/^\/(before|after)\/bbg\//,'/'),file=resolve(root,'.'+(local==='/'?'/index.html':decodeURIComponent(local)));
 if(!file.startsWith(root+sep))return res.writeHead(403).end();
 try{let data=await readFile(file);if(file.endsWith('/app.js'))data=Buffer.from(data.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;'+hook));res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404).end();}
});
await readFile(resolve(baseline,'index.html'));
await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={browser:await browser.version(),environment:'390x844 DPR1, Chromium software WebGL; 24 warmed frames per scene; not real-device FPS; SW blocked for matched page resources',runs:{}};
try{
 for(const revision of ['before','after']){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(90000);
  await page.addInitScript(()=>{let state=238349;Math.random=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296;};performance.setResourceTimingBufferSize(4000);localStorage.setItem('nightball.settings',JSON.stringify({matchTeam:'owls',matchOpponent:'foxes',matchUserHome:true,park:'night',matchWeather:'clear',crowdAttendance:'full',gameLighting:'day',innings:5,graphicsQuality:'standard',presentationMode:'full',reduceMotion:false,sound:false,stadiumDJ:false,tts:false,hudScale:100,controlsScale:100}));});
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+revision+'/bbg/',{waitUntil:'load'});await page.waitForFunction(()=>!!globalThis.__perfQA);await page.waitForTimeout(800);
  const data=report.runs[revision]=await page.evaluate(()=>{const resources=performance.getEntriesByType('resource');return {version:NightballAppVersion,appReadyMs:performance.getEntriesByName('qa-app-ready')[0].startTime,resources:{count:resources.length,decoded:resources.reduce((n,r)=>n+r.decodedBodySize,0),transfer:resources.reduce((n,r)=>n+r.transferSize,0)},scenes:[]};});
  await page.locator('[data-mode="match"]').tap();
  const started=Date.now();await page.locator('[data-action="ui-match-start"]').tap();await page.waitForFunction(()=>__perfQA.game&&!__perfQA.game.startBlocked);data.matchAssetsReadyMs=Date.now()-started;
  await page.locator('#match-intro button').tap();await page.waitForFunction(()=>__perfQA.game.phase==='aim'&&!__perfQA.game.broadcastIntro);data.firstPitchAvailableWithSkipMs=Date.now()-started;
  await page.evaluate(()=>{
   const r=__perfQA.renderer,original=r.render;globalThis.__perfFrames=[];
   r.render=function(g,time){const info=this.gl.info,auto=info.autoReset;info.autoReset=false;info.reset();const started=performance.now();try{return original.call(this,g,time);}finally{__perfFrames.push({at:performance.now(),cpuMs:performance.now()-started,...info.render,geometries:info.memory.geometries,textures:info.memory.textures});if(__perfFrames.length>120)__perfFrames.shift();info.autoReset=auto;}};
  });
  for(const phase of ['pitching-aim','batting-aim','outfield-flight']){
   await page.evaluate(phase=>{const g=__perfQA.game;g.paused=true;g.broadcastIntro=null;g.broadcastCut=null;g.field=null;g.pitch=null;g.half=phase==='pitching-aim'?'top':'bottom';g.setPhase('aim');if(phase==='outfield-flight'){g.startField(38,30,.1,false);for(let n=0;n<80;n++)g.updateField(1/60);}__perfQA.updateUI();globalThis.__perfFrames.length=0;},phase);
   await page.waitForFunction(()=>__perfFrames.length>=30);
   const sample=await page.evaluate(()=>{
    const frames=__perfFrames.slice(-24),dt=frames.slice(1).map((f,i)=>f.at-frames[i].at),cpu=frames.map(f=>f.cpuMs);
    const sum=a=>{const sorted=a.slice().sort((x,y)=>x-y),p=n=>sorted[Math.floor((sorted.length-1)*n)];return {count:a.length,median:p(.5),p95:p(.95),p99:p(.99),over33:a.filter(x=>x>33).length/a.length,over50:a.filter(x=>x>50).length/a.length};};
    return {cadenceMs:sum(dt),cpuRenderMs:sum(cpu),render:frames.at(-1),renderer:document.querySelector('#game-canvas').dataset.graphics};
   });
   assert.equal(sample.renderer,'webgl-3d');data.scenes.push({phase,...sample});console.log('MEASURE',revision,phase,JSON.stringify(sample));
  }
  data.errors=errors;assert.deepEqual(errors,[]);await context.close();
 }
 report.homeDecodedReduction=1-report.runs.after.resources.decoded/report.runs.before.resources.decoded;
 console.log('PASS matched initial load, readiness and full-pass scene measurements',JSON.stringify({before:report.runs.before.resources,after:report.runs.after.resources,reduction:report.homeDecodedReduction}));
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
