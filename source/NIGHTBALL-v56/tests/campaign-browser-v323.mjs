import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=fileURLToPath(new URL('../dist',import.meta.url));
const version=Number(await readFile(new URL('../VERSION',import.meta.url),'utf8'));
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost'),path=resolve(dir,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!path.startsWith(dir+sep)){res.writeHead(403).end();return;}
  let bytes=await readFile(path);
  // Advance extra simulation ticks during fast-forward. Results,
  // pitches and batting outcomes all come from the shipping game.
  if(path===resolve(dir,'game.js'))bytes=bytes.toString()+'\nconst tick=NightGame.prototype.update; NightGame.prototype.update=function(dt){if(!this.fastForward)return tick.call(this,dt);for(let i=0;i<12&&!this.paused&&this.phase!=="ended";i++)tick.call(this,dt);};';
  // Test-server-only access to the real initialized renderer. A pose probe
  // needs its actual glove/feet/IK rig, not the old incomplete object stub.
  if(path===resolve(dir,'app.js'))bytes=bytes.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__campaignQA={renderer};');
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(bytes);
 }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300));});
 const tap=sel=>{console.log('Tap',sel);return page.locator(sel).tap({timeout:15000});};
 const open=m=>tap('[data-campaign-open="'+m+'"]');
 const act=cmd=>tap('[data-campaign="'+cmd+'"]:enabled');
 const state=m=>page.evaluate(m=>JSON.parse(localStorage.getItem('nightball.'+m+'.v1')),m);
 const close=()=>tap('#modal-content [data-action="close"]');
 console.log('Browser ready');await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(v=>globalThis.NightballAppVersion===v,version);
 const poses=await page.evaluate(async()=>{
  const renderer=__campaignQA.renderer,player=renderer.fielders[0],points=[];
  const club=NightTeams.get('owls');renderer.stylePlayer(player,'home',7,club,null,null,club.batters[0]);
  for(const type of ['jump','dive','wall','robbery','stop','bobble']){
   renderer.animatePlayer(player,0,0,0,200,false);
   renderer.poseFielder(player,0,{ball:{x:1,y:2,z:.4},fielders:[{action:{type,time:0,dx:1,dy:0}}]},.2);
   points.push(...player.hands.map(hand=>hand.position.toArray()));
  }
  return points;
 });
 assert(poses.length>=6&&poses.every(p=>p.length===3&&p.every(Number.isFinite)));
 await page.evaluate(()=>localStorage.setItem('nightball.match',JSON.stringify({sentinel:1})));
 await open('lab');await page.getByText('記録された投球はありません。').waitFor();await close();
 await open('franchise');await act('create');await act('upgrade');
 await page.locator('#nbx-sponsor').selectOption('national');
 await act('tab-roster');await act('extend');await act('farm');await act('farm');
 await act('import');assert.equal((await state('franchise')).imports.length,1);
 await act('tab-office');await act('sim');assert.equal((await state('franchise')).ledger.length,1);
 await act('play');await page.locator('#game').waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#loading-overlay')?.checkVisibility());
 if(await page.locator('#match-intro button').isVisible())await tap('#match-intro button');
 await tap('#pause');await tap('[data-action="leave"]');
 await page.getByRole('button',{name:'試合を再開',exact:true}).waitFor();
 await page.reload();await open('franchise');await act('play');
 await page.waitForFunction(()=>!document.querySelector('#loading-overlay')?.checkVisibility());
 if(await page.locator('#match-intro button').isVisible())await tap('#match-intro button');
 await tap('#pause');await tap('[data-action="fast-forward"]');
 const deadline=Date.now()+150000;
 while(Date.now()<deadline&&!(await page.locator('[data-action="campaign-return"]').isVisible())){
  if(await page.locator('#half-continue').isVisible())await tap('#half-continue');
  await page.waitForTimeout(200);
 }
 await tap('[data-action="campaign-return"]');assert.equal((await state('franchise')).ledger.length,2);
 while(!(await state('franchise')).league.offseason)await act('sim');
 while(await page.locator('[data-campaign="draft"]').isVisible())await act('draft');
 await act('fa');await act('year');const year=await state('franchise');assert.equal(year.league.season,2);assert.equal(year.years.length,1);
 await close();await open('lab');
 await page.getByRole('heading',{name:'コース分布'}).waitFor();
 await page.locator('#nbx-mode').selectOption('franchise');await page.locator('#nbx-role').selectOption('pitcher');
 await page.locator('#nbx-player').selectOption({index:1});await page.locator('#nbx-other').selectOption({index:2});
 await page.getByRole('heading',{name:'選手比較'}).waitFor();
 assert((await page.evaluate(()=>NightLab.read(7))).length>0);
 await close();await open('expedition');await act('create');await act('node-0');await act('recruit');
 const run=await state('expedition');assert.equal(run.stage,1);
 await page.reload();await open('expedition');assert.equal((await state('expedition')).id,run.id);
 assert.equal(await page.locator('[data-campaign="node-2"]:enabled').count(),0);
 const old=await page.evaluate(()=>JSON.parse(localStorage.getItem('nightball.match')));assert.equal(old.sentinel,1);
 await close();
 for(const [lang,name] of [['ko','구단 경영'],['zh-TW','球團經營']]){
  await page.evaluate(lang=>NightI18n.setLanguage(lang),lang);await open('franchise');await page.getByRole('heading',{name,exact:true}).waitFor();await close();
 }
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await ctx.setOffline(true);await page.reload();await open('expedition');assert.equal((await state('expedition')).id,run.id);
 assert.deepEqual(errors,[]);
 console.log('PASS portrait Chromium: live match, checkpoint/resume, second season, LAB, recruit, route locking, three languages, old save isolation, offline PWA.');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
