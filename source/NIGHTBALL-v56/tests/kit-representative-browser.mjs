/* Usage: node tests/kit-representative-browser.mjs [before|after]. Only the isolated test response exposes UI objects. */
import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url), {chromium}=require('playwright');
const stage=process.argv[2]||'after', root=resolve('dist'),out=resolve(process.env.KIT_OUT||'work/uniforms');
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const server=createServer(async(req,res)=>{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/bbg\//,'/'),f=resolve(root,'.'+(path==='/'?'/index.html':path));if(!f.startsWith(root+sep))return res.writeHead(403).end();
 try{let b=await readFile(f);
 if(f.endsWith('/app.js'))b=Buffer.from(b.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;', 'globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.qaKit={renderer,UniformPreview,settings};'));
 res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const report={stage,condition:'owls home vs owls away / QA fixed seed 383831 / night / day / 390x844 / standard / DPR1 / direct canvas (no DOM HUD), actor inspection isolates existing player and scene lights / test HTTP mounts below bbg/',requests:[],errors:[],views:[]};
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browser=await browser.version();
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});page.setDefaultTimeout(240000);
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE|GL_INVALID/i.test(m.text()))report.errors.push(m.text())});
 page.on('request',r=>{let p=new URL(r.url()).pathname;if(p.includes('/match/uniforms/'))report.requests.push(p);});
 await page.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,tts:false,graphicsQuality:'standard',reduceMotion:false,gameLighting:'day'})));
 await page.goto('http://127.0.0.1:'+server.address().port+'/bbg/',{waitUntil:'load'});await page.waitForFunction(()=>globalThis.qaKit);
 report.homeRequests=report.requests.slice();assert.deepEqual(report.homeRequests,[]);
 await page.addStyleTag({content:'#home,#modal,#live-cut,body>header{display:none!important} #game{display:block!important} #stage{position:fixed!important;inset:0!important;width:390px!important;height:844px!important;max-height:none!important;margin:0!important;border:0!important} #stage>:not(#game-canvas,.stadium-hud){visibility:hidden!important} #game-canvas{width:390px!important;height:844px!important;display:block!important;position:absolute!important;inset:0!important}'});
 report.setup=await page.evaluate(async()=>{
  const q=qaKit,r=q.renderer,club=NightTeams.get('owls');q.T=await import('./vendor/three.module.min.js');
  document.querySelector('#game').hidden=false;await r.uniformReady;r.resize();
  const old=Math.random;let state=383831;
  Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  try{q.g=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'presentation383',manualRunning:false});}finally{Math.random=old}
  const g=q.g;g.phase='aim';g.time=0;g.phaseTime=0;g.broadcastIntro=false;g.swingAge=1000;await r.prepareMatch(g);r.render(g,0);
  return {software:!!r.gl.isSoftwareRenderer,clubs:[g.teams.home.id,g.teams.away.id],pitcher:r.pitcher.styleClub.id,batter:r.batter.styleClub.id};
 });console.log('setup',report.setup);assert.equal(report.setup.software,false);
 if(stage!=='before')await page.waitForFunction(()=>qaKit.renderer.pitcher.kitArtApplied&&qaKit.renderer.batter.kitArtApplied,null,{timeout:30000});
 for(const half of ['top','bottom']){
  const shot=await page.evaluate(half=>{const q=qaKit,g=q.g,r=q.renderer;g.half=half;let before=JSON.stringify(g.snapshot());r.render(g,0);return {frame:r.canvas.toDataURL(),half,gameUnchanged:before===JSON.stringify(g.snapshot()),pitcher:r.pitcher.kitArtApplied||null,batter:r.batter.kitArtApplied||null};},half);
  await writeFile(out+'/'+stage+'-match-'+half+'.png',Buffer.from(shot.frame.split(',')[1],'base64'));delete shot.frame;report.views.push(shot);assert(shot.gameUnchanged);

  for(const angle of [0,180]){
   const url=await page.evaluate(a=>{const q=qaKit,g=q.g,r=q.renderer,p=r.pitcher,T=q.T;
    const cam=new T.PerspectiveCamera(31,1,.1,40);r.scene.updateMatrixWorld(true);
    cam.position.copy(p.body.localToWorld(new T.Vector3(0,1.02,a===0?3.65:-3.65)));cam.lookAt(p.body.localToWorld(new T.Vector3(0,.89,0)));cam.aspect=390/844;cam.fov=38;cam.updateProjectionMatrix();const hidden=[];for(const o of r.scene.children)if(o.visible&&o!==p.root&&!o.isLight&&!o.isCamera){o.visible=false;hidden.push(o)}r.gl.render(r.scene,cam);for(const o of hidden)o.visible=true;return r.canvas.toDataURL();},angle);
   await writeFile(out+'/'+stage+'-pitcher-'+half+'-'+angle+'.png',Buffer.from(url.split(',')[1],'base64'));
  }
 }
 assert.deepEqual(report.errors,[]);if(stage!=='before')assert.deepEqual([...new Set(report.requests)].sort(),['/bbg/assets/match/uniforms/owls/away.webp','/bbg/assets/match/uniforms/owls/home.webp']);
}finally{
 await writeFile(out+'/'+stage+'-representative.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));await browser?.close();server.close();
}
