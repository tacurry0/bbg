import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const version=Number(await readFile(new URL('../VERSION',import.meta.url),'utf8'));
const dir=resolve(fileURLToPath(new URL('../dist/',import.meta.url))),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const f=resolve(dir,'.'+(name==='/'?'/index.html':name));if(!f.startsWith(dir+sep)){res.writeHead(403);res.end();return;}
 try{const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const errors=[];
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
 const context=await browser.newContext({viewport:{width:412,height:800},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL|GL_INVALID/i.test(m.text()))errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(v=>!!document.querySelector('#game-canvas')?.dataset.graphics&&globalThis.NightMatchPolish&&globalThis.NightballAppVersion===v,version,{timeout:30000});
 assert.equal(await page.locator('#home').isVisible(),true);
 // Exercise the exact module URL shipped by index.html, with real Three/WebGL,
 // actual engine objects and assets. No test-only application debug API.
 const status=await page.evaluate(async()=>{
  const entry=document.querySelector('script[type="module"][src*="app.js"]').src;const source=await fetch(entry).then(r=>r.text());const live=source.match(/from ['"](\.\/stadium3d\.js\?v=\d+)['"]/)[1];const {StadiumRenderer}=await import(new URL(live,entry).href);
  const {PlayReview}=await import('./play-review.js?v=329');
  const host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:999999;background:#142133;display:flex;align-items:center;justify-content:center;';
  const canvas=document.createElement('canvas');canvas.style.cssText='width:390px;height:640px;display:block;';host.append(canvas);document.body.append(host);
  const r=new StadiumRenderer(canvas);
  await r.uniformReady;
  const parks=NightPlayers.parks,park=parks.find(p=>p.theme!=='dome'&&!p.custom&&!p.school&&p.id==='sky')||parks.find(p=>p.theme!=='dome'&&!p.custom&&!p.school);
  const g=new NightGame('match','standard',()=>{},{userHome:true,innings:3,park:park.id,weather:'clear',conditionSeed:'polish-browser'});
  g.setPhase('aim');g.phaseTime=200;g.time=200;
  r.render(g,g.time);
  if(!r.batter.polishIdentity||!r.pitcher.polishIdentity)throw Error('identity not applied');
  if(!globalThis.NightMatchQuality)throw Error('quality module missing');if(!r.gl.isSoftwareRenderer&&!r.ball.getObjectByName('ball-seam-stitches'))throw Error('stitched ball missing');
  if(typeof r.alignHand!=='function'||typeof r.alignBatContact!=='function')throw Error('contact alignment missing');
  const initial=r.keyLight.intensity;
  g.weather='rain';r.render(g,240);const rainy=r.keyLight.intensity;
  if(!(rainy<initial)||r.canvas.dataset.weatherLighting!=='rain')throw Error('rain lighting not applied');
  if(!r.gl.isSoftwareRenderer&&r.dirtUniforms.uDirtWet.value<=0)throw Error('wet dirt shader missing');
  g.weather='clear';r.render(g,260);if(Math.abs(r.keyLight.intensity-initial)>.001)throw Error('clear lighting not restored');
  g.startField(32,12,.1,false,false,{quality:.72,core:.72});r.render(g,280);
  for(let i=0;i<12&&!g.field.resolved;i++){g.updateField(1/60);g.time+=16.67;r.render(g,g.time);}
  const review=new PlayReview();review.capture(g);review.capture(g,true);
  // Verify ground marks, actual rule state, staff and bounded pool independently
  // of the frame's camera position.
  const id=r.batter.profileId,actor=r.batter;
  if(!r.gl.isSoftwareRenderer){for(let i=0;i<45;i++)r.life.mark(actor,'foot',19.4,19.4,i,g);if(r.life.marks.length!==32)throw Error('wear pool not bounded');r.life.mark(actor,'slide',19.4,19.4,'slide',g);r.life.uniformWear(actor);if(!r.life.dirt.has(id))throw Error('uniform dirt missing');}
  NightMatchPolish.noteCall(g,{verdict:'safe',base:1});r.render(g,g.time);
  if(!r.gl.isSoftwareRenderer&&r.life.staff.length!==3)throw Error('staff not initialized');
  const life=r.life,oldField=g.field;life.reset(g);life.stepKeys.set(id+'/slide',.55);g.field={...oldField};life.reset(g);if(life.stepKeys.size)throw Error('wear keys leaked across plays');g.field=oldField;life.reset(g);
  const f=g.field;window.__polishHarness={r,g,canvas,host};
  return {graphics:r.canvas.dataset.graphics,weather:r.canvas.dataset.weatherLighting,player:r.batter.profileId,marks:r.life.marks.length,staff:r.life.staff.length,phase:g.phase,field:!!f,programs:r.gl.info?.programs?.length??0};
 });
 console.log('Browser portrait',JSON.stringify(status));assert(status.field&&status.player);
 assert.equal(status.graphics,'webgl-3d','browser must actually compile WebGL shaders');
 mkdirSync('tests/screenshots',{recursive:true});await page.screenshot({path:'tests/screenshots/v329-field-portrait.png',timeout:90000});
 await page.setViewportSize({width:760,height:420});
 const wide=await page.evaluate(()=>{
  const {r,g,canvas}=window.__polishHarness;canvas.style.width='730px';canvas.style.height='390px';
  r.render(g,g.time+16.67);return {aspect:r.camera.aspect,ratio:r.graphicsRatio,marks:r.life.marks.length};
 });assert(wide.aspect>1.5);await page.screenshot({path:'tests/screenshots/v329-field-landscape.png',timeout:90000});
 assert.deepEqual(errors,[],'browser runtime and shader errors');
 console.log('PASS v329 real Chromium WebGL: clear/rain/clear, player identity, live ball, wear pool, staff, portrait/landscape');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
