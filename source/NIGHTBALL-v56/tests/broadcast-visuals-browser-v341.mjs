import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),f=resolve(root,'.'+(name==='/'?'/index.html':name));if(!f.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 try{let body=await readFile(f);if(f===resolve(root,'app.js'))body=body.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__v341QA={renderer};');
 res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const errors=[];
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:412,height:800},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL|GL_INVALID/i.test(m.text()))errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:30000});await page.waitForFunction(()=>globalThis.NightballAppVersion===341&&globalThis.__v341QA,{timeout:30000});
 const setup=await page.evaluate(async()=>{
  const {renderer:r}=__v341QA;document.querySelector('#home').hidden=true;document.querySelector('#game').hidden=false;
  const g=new NightGame('match','standard',()=>{},{userHome:true,controlDefenders:true,weather:'clear',conditionSeed:'v341-browser',parkId:'night'});
  g.phase='aim';g.half='bottom';g.phaseTime=300;g.pitch=null;g.field=null;g.inning=1;g.log=[];
  window.__v341QA.game=g;await r.uniformReady?.catch(()=>{});r.resize();r.render(g,1000);
  return {graphics:r.canvas.dataset.graphics,size:[r.width,r.height],dof:r.canvas.dataset.cinematicDof};
 });assert(['webgl-3d','canvas-3d'].includes(setup.graphics),JSON.stringify(setup));assert(setup.size.every(x=>x>0));assert.equal(setup.dof,'off');
 mkdirSync('tests/screenshots',{recursive:true});
 for(const [kind,side,base] of [['batter-intro','home',null],['doubleplay','away',null],['steal','home',2],['steal-out','home',3],['big-hit','home',3],['inning-end','away',null],['walkoff-party','home',null],['homer','home',null]]){
  const state=await page.evaluate(({kind,side,base})=>{
   const {renderer:r,game:g}=__v341QA;g.phase='cinematic';g.phaseTime=600;g.broadcastCut={kind,side,base,playerId:g.batter.id,name:g.batter.name,duration:1500,id:kind,level:2,resume:'result'};
   r.frameAvg=16;r.render(g,1600);return {visible:r.players.filter(a=>a.root.visible).length,camera:r.camera.position.toArray(),dof:r.canvas.dataset.cinematicDof,view:r.canvas.dataset.cameraView};
  },{kind,side,base});
  assert(state.visible>0&&state.camera.every(Number.isFinite),kind+': '+JSON.stringify(state));assert(['on','off','fallback'].includes(state.dof));console.log(kind,JSON.stringify(state));
  if(['batter-intro','doubleplay','steal','walkoff-party','homer'].includes(kind))await page.screenshot({path:'tests/screenshots/v341-'+kind+'.png',timeout:45000});
 }
 const hero=await page.evaluate(()=>{const {renderer:r,game:g}=__v341QA;g.phase='board-extension';g.phaseTime=3400;g.homeScore=3;g.awayScore=1;g.box[g.batter.id]={h:3,rbi:2};g.boardExtension={stage:'final',winner:'home',loser:'away',draw:false};r.render(g,4400);return {view:r.canvas.dataset.cameraView,visible:r.players.filter(a=>a.root.visible).length};});assert.equal(hero.view,'hero-interview');assert(hero.visible>0);
 await page.screenshot({path:'tests/screenshots/v341-hero-interview.png',timeout:45000});
 await page.evaluate(()=>{const {renderer:r,game:g}=__v341QA;g.phase='aim';g.broadcastCut=null;g.boardExtension=null;r.render(g,4800);});assert.equal(await page.locator('#game-canvas').getAttribute('data-cinematic-dof'),'off');
 assert.deepEqual(errors,[]);console.log('PASS v341 real renderer: normal play, eight cuts, hero interview, no shader/runtime errors');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
