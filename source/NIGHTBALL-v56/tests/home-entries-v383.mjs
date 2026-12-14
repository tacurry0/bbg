// Every existing home destination uses its real handler. WebGL unavailable is
// deliberately exercised here; no user's browser storage is touched.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright'),root=resolve(fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve('work/home-entries-v383');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4','.woff':'font/woff'};
const server=createServer(async(req,res)=>{const name=new URL(req.url,'http://local').pathname,path=resolve(root,'.'+(name==='/'?'/index.html':name));if(!path.startsWith(root+sep))return res.writeHead(403).end();try{let b=await readFile(path);if(path.endsWith('/app.js'))b=Buffer.from(b.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__homeQA={home,get game(){return game},get screen(){return screen},get modalKind(){return modalKind},get renderer(){return renderer},get settings(){return settings}};'));res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']}),report={destinations:[],errors:[]};
try{
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,serviceWorkers:'block'});page.on('pageerror',e=>report.errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,reduceMotion:true,presentationMode:'fast',innings:1}));const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args);};});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'});await page.waitForFunction(()=>!!globalThis.__homeQA);
 const destinations=await page.locator('#home .menu-other-grid>button,#menu-team-edit').evaluateAll(es=>es.map(e=>({id:e.id,mode:e.dataset.mode,campaign:e.dataset.campaignOpen,label:e.innerText})));
 assert.equal(destinations.length,13);
 for(const d of destinations){
  await page.evaluate(()=>__homeQA.home());
  const selector=d.id?'#'+d.id:d.mode?'#home [data-mode="'+d.mode+'"]':'#home [data-campaign-open="'+d.campaign+'"]';
  const b=page.locator(selector);await b.tap();
  await page.waitForFunction(()=>__homeQA.screen!=='home'||!!__homeQA.modalKind);
  const result=await page.evaluate(()=>({screen:__homeQA.screen,modal:__homeQA.modalKind,mode:__homeQA.game?.mode,qualityMatch:__homeQA.game?.qualityMatch}));
  assert(result.screen!=='home'||result.modal,'destination handler reached '+d.label);report.destinations.push({...d,...result});
 }
 for(const selector of ['#clubhouse','#records','#menu-trophies','#menu-settings','[data-mode="practice"]','[data-mode="pitching"]','[data-mode="derby"]']){
  await page.evaluate(()=>__homeQA.home());await page.locator(selector).tap();await page.waitForFunction(()=>__homeQA.screen!=='home'||!!__homeQA.modalKind);
  report.destinations.push({selector,...await page.evaluate(()=>({screen:__homeQA.screen,modal:__homeQA.modalKind,mode:__homeQA.game?.mode,qualityMatch:__homeQA.game?.qualityMatch}))});
  const g=await page.evaluate(()=>__homeQA.game?{mode:__homeQA.game.mode,quality:__homeQA.game.qualityMatch}:null);if(g&&['practice','pitching','derby'].includes(g.mode))assert.equal(g.quality,false);
 }
 await page.evaluate(()=>{__homeQA.home();__homeQA.settings.matchUserHome=true;});await page.locator('[data-mode="match"]').tap();await page.locator('[data-action="spectate-start"]').tap();
 await page.waitForFunction(()=>__homeQA.game&&!__homeQA.game.startBlocked,null,{timeout:45000});
 assert(await page.evaluate(()=>__homeQA.game.spectate&&__homeQA.game.qualityMatch));
 await page.waitForFunction(()=>__homeQA.game.phase==='aim'||__homeQA.game.phase==='windup'||__homeQA.game.phase==='pitch',null,{timeout:30000});
 report.fallback=await page.evaluate(()=>({renderer:__homeQA.renderer.constructor.name,graphics:document.querySelector('#game-canvas').dataset.graphics,spectate:__homeQA.game.spectate,phase:__homeQA.game.phase}));
 assert.equal(report.fallback.graphics,'canvas-3d','unavailable WebGL uses the Canvas scene fallback');await page.screenshot({path:resolve(out,'fallback-spectator-320.png')});
 await page.locator('#pause').tap();await page.locator('[data-action="leave"]').tap();assert(await page.locator('#home').isVisible());
 assert.deepEqual(report.errors,[]);console.log('PASS all 13 home destinations, 7 utility/practice entries, scope gates and actual 2D spectator start/exit',report.fallback);
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
