import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const {recordVarietyReveal}=createRequire(import.meta.url)('./helpers/variety-reveal-observer-v383.cjs');
const dir=fileURLToPath(new URL('../dist/',import.meta.url)),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'),f=resolve(dir,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname).slice(1));
 if(!f.startsWith(resolve(dir)+sep)){res.writeHead(403);res.end();return;}
 try{const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,page,passed=false;
const shots=fileURLToPath(new URL('./screenshots/',import.meta.url));await mkdir(shots,{recursive:true});
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 await ctx.addInitScript({content:'globalThis.__qaRecordVarietyReveal='+recordVarietyReveal.toString()+';'});
 await ctx.addInitScript(()=>localStorage.setItem('nightball.varietyPrefs',JSON.stringify({own:'owls',opp:'foxes',park:'school-district-east',home:true,innings:1,local:false,preset:'custom',config:{mode:'free',enabled:['rewind'],bow:false}})));
 page=await ctx.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR:',e.message);});page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Match preparation'))console.error(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!document.querySelector('#game-canvas')?.dataset.graphics,null,{timeout:30000});
 await page.evaluate(async()=>{
  const original=NightGame.prototype.setPhase;NightGame.prototype.setPhase=function(phase){if(this.variety)window.__varietyGame=this;return original.call(this,phase);};
  const app=document.querySelector('script[type=module][src*=app]').src,source=await (await fetch(app)).text(),rendererPath=source.match(/from ['"](\.\/stadium3d\.js(?:\?v=\d+)?)['"]/)[1];
  const {StadiumRenderer}=await import(new URL(rendererPath,app).href),prepare=StadiumRenderer.prototype.prepareMatch,render=StadiumRenderer.prototype.render;
  StadiumRenderer.prototype.prepareMatch=async function(g,retry){if(g.variety)window.__varietyGame=g;return prepare.call(this,g,retry);};
  // Software WebGL on CI can take seconds per frame. Once the real load
  // barrier finishes, preserve one actual stadium frame per phase/resize
  // and let DOM/input testing run without a continuous GPU workload.
  StadiumRenderer.prototype.render=function(g,time){
   if(g?.variety&&!g.startBlocked){const key=[g.phase,g.variety.serial,innerWidth,innerHeight].join('/');if(this.__qaKey===key&&performance.now()-(this.__qaAt||0)<800)return;this.__qaKey=key;this.__qaAt=performance.now();}
   const result=render.call(this,g,time);
   if(g?.variety&&g.variety.last?.id==='all'&&g.phase==='variety-window'&&g.variety.last.window===g.variety.window?.id){
    const w=g.variety.window,n=g.varietyFieldPositions.length,sample={n,ordinary:this.fielders[2].root.scale.x,extra:this.fielders[9]?.root.scale.x,normal:!!this.fielders[9]?.jerseyPlaceholder,pyro:this.vfx?.derbyShow?.kind,visible:this.vfx?.derbyShow?.group?.visible,phaseTime:g.phaseTime,age:g.phaseTime-(w.revealUntil-w.revealDuration),duration:w.revealDuration,window:w.id,serial:g.variety.last.serial,reduced:!!(window.nightSettings?.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches)};
    // all's reveal lasts 2400 ms; its existing fireworks finish at 2200 ms.
    // Keep the first observed real visible frame, not the last reveal frame.
    window.__qaReveal=window.__qaRecordVarietyReveal(window.__qaReveal,sample);
    window.__qaAll=window.__qaReveal.visible;
   }
   return result;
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
 // Continue using the actual app/renderer, with a deterministic mid-inning fixture
 // so all 12 cards, 25 fielders and their actual 3D actors can be tested.
 await page.evaluate(()=>{const g=__varietyGame;g.variety=NightVariety.create({});NightVariety.begin(g);g.variety.halfStarted=true;g.field=g.pitch=g.hit=null;g.batFinished=false;g.next='pitch';g.outs=1;g.balls=1;g.strikes=1;g.setPhase('aim');g.notify();});
 await card.tap();await page.locator('#variety-window:not([hidden])').waitFor();
 assert.match(await page.locator('#variety-window .var-panel').innerText(),/手札 12枚/);
 assert.equal(await page.locator('[data-var-play]').count(),12);
 assert.match(await page.locator('[data-var-play="all"]').innerText(),/1打席終了まで/);
 assert.match(await page.locator('[data-var-play="loaded"]').innerText(),/自分の攻撃中/);
 assert(await page.locator('#variety-window [data-var-ready]').evaluate(el=>{const r=el.getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
 await page.screenshot({path:resolve(shots,'variety-v290-hand.png')});
 await page.locator('[data-var-play="all"]').tap();
 assert.match(await page.locator('#variety-window .var-detail-spec').innerText(),/1打席終了まで/);
 assert.equal(await page.locator('#var-def-count option').last().innerText(),'25人（追加16）');
 await page.screenshot({path:resolve(shots,'variety-v290-all-confirm.png')});
 await page.locator('[data-var-confirm="all"]').tap();
 await page.waitForFunction(()=>window.__qaAll?.n===25,null,{timeout:60000});
 const model=await page.evaluate(()=>window.__qaAll);assert.equal(model.n,25);assert.equal(model.extra,model.ordinary);assert(model.normal);assert.equal(model.pyro,'variety-all');assert(model.visible);
 assert.equal(await page.evaluate(()=>__varietyGame.variety.hands.home.length),11);
 await page.screenshot({path:resolve(shots,'variety-v290-all-reveal.png')});
 await page.waitForFunction(()=>!!window.__qaReveal?.expired,null,{timeout:60000});
 const reveal=await page.evaluate(()=>window.__qaReveal);
 assert.deepEqual(reveal.visible,model,'later expiration must retain the actual visible observation');
 assert.equal(reveal.expired.visible,false);assert(reveal.expired.age>=reveal.expired.duration);
 console.log('VARIETY REVEAL OBSERVATIONS',JSON.stringify(reveal));
 assert.deepEqual(errors,[]);
 passed=true;
 console.log('PASS mobile 320/360/390/430: separate touch targets, reserve/cancel, intentional walk, 12-card hand, sticky exit, 25 full-size 3D players and card pyrotechnics.');
}catch(e){if(page){try{console.error('VARIETY DIAGNOSTICS',await page.evaluate(()=>({phase:window.__varietyGame?.phase,blocked:window.__varietyGame?.startBlocked,time:window.__varietyGame?.phaseTime,modal:document.querySelector('#modal')?.hidden,loading:document.querySelector('#loading-label')?.textContent,screen:document.querySelector('#game')?.hidden,graphics:document.querySelector('#game-canvas')?.dataset.graphics,bar:document.querySelector('#variety-bar')?.innerText,ibb:document.querySelector('#ibb')?.hidden,panelText:document.querySelector('#variety-window .var-panel')?.textContent?.slice(0,180),reveal:window.__qaReveal})));await page.screenshot({path:resolve(shots,'variety-v289-error.png')});}catch{}}throw e;}finally{if(page&&!page.isClosed())try{await writeFile(resolve(shots,'variety-v383-report.json'),JSON.stringify({passed,...await page.evaluate(()=>window.__qaReveal||{})},null,2));}catch{}await browser?.close();await new Promise(r=>server.close(r));}
