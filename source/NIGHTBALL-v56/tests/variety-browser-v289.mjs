import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=fileURLToPath(new URL('../dist/',import.meta.url)),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'),f=resolve(dir,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname).slice(1));
 if(!f.startsWith(resolve(dir)+sep)){res.writeHead(403);res.end();return;}
 try{const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,page;
const shots=fileURLToPath(new URL('./screenshots/',import.meta.url));await mkdir(shots,{recursive:true});
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 await ctx.addInitScript(()=>localStorage.setItem('nightball.varietyPrefs',JSON.stringify({own:'owls',opp:'foxes',park:'school-district-east',home:true,innings:1,local:false,preset:'custom',config:{mode:'free',enabled:['rewind'],bow:false}})));
 page=await ctx.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR:',e.message);});page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Match preparation'))console.error(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!document.querySelector('#game-canvas')?.dataset.graphics,null,{timeout:30000});
 await page.evaluate(async()=>{
  const original=NightGame.prototype.setPhase;NightGame.prototype.setPhase=function(phase){if(this.variety)window.__varietyGame=this;return original.call(this,phase);};
  const {StadiumRenderer}=await import('./stadium3d.js?v=289'),prepare=StadiumRenderer.prototype.prepareMatch,render=StadiumRenderer.prototype.render;
  StadiumRenderer.prototype.prepareMatch=async function(g,retry){if(g.variety)window.__varietyGame=g;return prepare.call(this,g,retry);};
  // Software WebGL on CI can take seconds per frame. Once the real load
  // barrier finishes, preserve one actual stadium frame per phase/resize
  // and let DOM/input testing run without a continuous GPU workload.
  StadiumRenderer.prototype.render=function(g,time){
   if(g?.variety&&!g.startBlocked){const key=[g.phase,g.variety.serial,innerWidth,innerHeight].join('/');if(this.__qaKey===key&&performance.now()-(this.__qaAt||0)<800)return;this.__qaKey=key;this.__qaAt=performance.now();}
   return render.call(this,g,time);
  };
 });
 await page.locator('[data-mode="variety"]').tap();
 await page.locator('[data-action="variety-cpu"]').tap();
 await page.locator('[data-action="variety-start"]').tap();
 await page.locator('#match-intro:not([hidden]) button').waitFor({timeout:90000});
 if(await page.locator('#match-intro:not([hidden]) button').isVisible())await page.locator('#match-intro button').tap();
 await page.waitForFunction(()=>window.__varietyGame&&!__varietyGame.startBlocked&&__varietyGame.phase==='aim',null,{timeout:30000});
 const card=page.locator('#variety-bar [data-var-open]'),ibb=page.locator('#ibb');
 for(const [width,height] of [[320,568],[360,640],[390,844],[430,932]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(350);
  await card.waitFor({state:'visible'});await ibb.waitFor({state:'visible'});
  const a=await card.boundingBox(),b=await ibb.boundingBox(),stage=await page.locator('#stage').boundingBox();
  assert(a&&b&&stage);assert(a.y+a.height<=stage.y,'card strip intrudes on field '+width);
  assert(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'card and IBB overlap '+width);
  assert(await ibb.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}), 'IBB hit target covered '+width);
  assert(await card.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}), 'card hit target covered '+width);
  await page.screenshot({path:resolve(shots,'variety-v289-'+width+'.png')});
 }
 await card.tap();await page.locator('#variety-window:not([hidden])').waitFor();assert(await ibb.isHidden());
 await page.locator('[data-var-play="rewind"]').tap();
 await page.locator('[data-var-arm="rewind"]').tap();
 assert.equal(await page.evaluate(()=>__varietyGame.variety.armed.home),'rewind');
 await page.locator('[data-var-play="rewind"]').tap();
 await page.locator('[data-var-arm="rewind"]').tap();assert.equal(await page.evaluate(()=>__varietyGame.variety.armed.home),null);
 await page.locator('[data-var-ready="home"]').tap();
 await ibb.waitFor({state:'visible'});await ibb.tap();
 await page.waitForFunction(()=>__varietyGame.baseIds[0]&&__varietyGame.box[__varietyGame.baseIds[0]]?.bb===1,null,{timeout:15000});
 assert.deepEqual(errors,[]);
 console.log('PASS mobile 320/360/390/430: separate touch targets, card reserve/cancel and actual intentional walk.');
 await ctx.close();
}catch(e){if(page){try{console.error('VARIETY DIAGNOSTICS',await page.evaluate(()=>({phase:window.__varietyGame?.phase,blocked:window.__varietyGame?.startBlocked,time:window.__varietyGame?.phaseTime,modal:document.querySelector('#modal')?.hidden,loading:document.querySelector('#loading-label')?.textContent,screen:document.querySelector('#game')?.hidden,graphics:document.querySelector('#game-canvas')?.dataset.graphics,bar:document.querySelector('#variety-bar')?.innerText,ibb:document.querySelector('#ibb')?.hidden})));await page.screenshot({path:resolve(shots,'variety-v289-error.png')});}catch{}}throw e;}finally{await browser?.close();await new Promise(r=>server.close(r));}
