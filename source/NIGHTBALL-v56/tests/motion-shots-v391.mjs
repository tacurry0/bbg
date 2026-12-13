// Real shipped renderer/materials. Only this test HTTP response exposes the
// fixture; actor geometry and official contact descriptors are never replaced.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),{fixtures}=require('./helpers/action-fixtures-v383.cjs');
const root=resolve(process.env.MOTION_DIST||fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve(process.env.PLAYER_PRESENTATION_OUT||'work/motion-391');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const server=createServer(async(req,res)=>{const f=resolve(root,'.'+(new URL(req.url,'http://local').pathname==='/'?'/index.html':new URL(req.url,'http://local').pathname));if(!f.startsWith(root+sep))return res.writeHead(403).end();try{let b=await readFile(f);if(f.endsWith('/app.js'))b=Buffer.from(b.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__playerPresentationQA={renderer,settings};'));res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const report={environment:"Chromium software WebGL portrait 390x844, DPR 1. Actual app and rig; QA viewport, virtual clock and comparison camera only.",cases:[],captures:[],errors:[]};let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browser=await browser.version();
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});page.setDefaultTimeout(300000);page.on('pageerror',e=>{console.log(e.message);report.errors.push(e.message);});page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE|GL_INVALID/i.test(m.text()))report.errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,tts:false,graphicsQuality:'standard',reduceMotion:false,gameLighting:'day'})));
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load',timeout:300000});await page.waitForFunction(()=>globalThis.__playerPresentationQA);
 await page.addStyleTag({content:'#home,#modal,.stadium-hud,#live-cut,body>header{display:none!important} #game{display:block!important} #stage{position:fixed!important;inset:0!important;width:390px!important;height:844px!important;max-height:none!important;margin:0!important;border:0!important} #stage>:not(#game-canvas){visibility:hidden!important} #game-canvas{width:390px!important;height:844px!important;display:block!important;position:absolute!important;inset:0!important}'});
 await page.evaluate(async()=>{
  const q=__playerPresentationQA;q.T=await import('/vendor/three.module.min.js');q.foundation=await import('/visual-foundation.js?v=383');q.PlayReview=(await import('/play-review.js?v=383')).PlayReview;
  document.querySelector('#game').hidden=false;await q.renderer.uniformReady;q.renderer.resize();
  q.seeded=seed=>{let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};};
  q.simulate=(seed,fn)=>{const old=Math.random;Math.random=q.seeded(seed);try{return fn();}finally{Math.random=old;}};
  q.make=()=>q.simulate(383831,()=>new NightGame('match','standard',()=>{},{qualityMatch:true,userHome:true,homeTeamId:'owls',awayTeamId:'foxes',innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'presentation383',manualRunning:false}));
  q.game=q.make();q.game.phase='aim';q.game.phaseTime=0;q.game.time=0;q.game.swingAge=1000;await q.renderer.prepareMatch(q.game);
 });
 for(const hand of ['R','L'])for(const role of ['pitcher','batter']){
  const sample=await page.evaluate(({hand,role})=>{
   const q=__playerPresentationQA,r=q.renderer,T=q.T,g=q.make();g.half=role==='pitcher'?'bottom':'top';g.pitcher.hand=g.batter.hand=hand;g.pitcher.pitchingForm='overhand';g.batter.battingForm='standard';q.simulate(6,()=>g.createPitch({id:'fast'},{x:0,y:0}));g.phase='windup';g.phaseTime=g.pitch.windupMs*.395;g.time=g.phaseTime;g.swingAge=1000;q.game=g;
   const a=r[role];a.motionPreviewId=role==='pitcher'?'pitch-01':'bat-01';const before=JSON.stringify(g.snapshot());r.render(g,g.time);r.scene.updateMatrixWorld(true);
   return {png:hand==='R'?r.canvas.toDataURL():null,role,hand,form:role==='pitcher'?a.pitchForm:a.batForm,selected:a.motionSample||null,officialUnchanged:JSON.stringify(g.snapshot())===before,hands:a.hands.map(h=>h.position.toArray()),feet:a.feet.map(h=>h.position.toArray()),bat:a.bat.quaternion.toArray(),body:a.body.rotation.toArray(),view:r.camera.position.toArray()};
  },{role,hand});assert(sample.officialUnchanged);report.cases.push(sample);
  const snap=async (tag,png)=>{const n=role+'-'+hand+'-'+tag+'.png';await writeFile(resolve(out,n),Buffer.from(png.split(',')[1],'base64'));report.captures.push(n);console.log(n);};
  if(sample.png)await snap('game',sample.png);delete sample.png;
  const frontImage=await page.evaluate(({role,hand})=>{
    const q=__playerPresentationQA,r=q.renderer,a=r[role],T=q.T,center=a.root.getWorldPosition(new T.Vector3());
    r.camera.clearViewOffset();r.camera.position.copy(a.root.localToWorld(new T.Vector3((hand==='L'?1:-1)*1.4,1.18,4.25)));r.camera.lookAt(center.x,center.y+1.55,center.z);r.camera.fov=48;r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);r.renderScene(q.game);return r.canvas.toDataURL();
  },{role,hand});await snap('front',frontImage);
 }
 assert.equal(report.errors.length,0);console.log('portrait scenes OK',out);
}finally{await writeFile(resolve(out,'checks.json'),JSON.stringify(report,null,2));await browser?.close();server.close();}
