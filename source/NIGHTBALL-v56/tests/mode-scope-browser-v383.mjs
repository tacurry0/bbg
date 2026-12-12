// T37: open practice, pitching and derby through real UI start handlers.
// Canvas fallback avoids GPU contention; server-only read/cleanup hooks do not
// change production files, mode creation or official gameplay state.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve('work/mode-scope-browser-v383');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4','.woff':'font/woff'};
const marker='globalThis.NightballAppVersion=APP_BUILD_VERSION;';
const server=createServer(async(req,res)=>{
 const name=new URL(req.url,'http://local').pathname,path=resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!path.startsWith(root+sep))return res.writeHead(403).end();
 try{
  let body=await readFile(path);
  if(path.endsWith('/app.js')){
   const source=body.toString();if(!source.includes(marker))throw new Error('app QA hook marker missing');
   body=Buffer.from(source.replace(marker,marker+'globalThis.__modeQA={home,get game(){return game},get screen(){return screen},get modalKind(){return modalKind},get settings(){return settings},get review(){return review},get renderer(){return renderer}};'));
  }
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(body);
 }catch(error){res.writeHead(404).end(error.message);}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const report={renderer:'forced CanvasSceneRenderer (WebGL disabled)',limits:'Real home/setup/start UI and live game state are exercised. The archive positive/negative scope probe uses a separate recorder with a synthetic two-frame clip; it neither changes the live recorder nor claims a complete special-mode match.',modes:[],errors:[]};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']});
let page;
try{
 page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 page.on('pageerror',error=>report.errors.push(error.message));
 await page.addInitScript(()=>{
  localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,reduceMotion:true,presentationMode:'fast',innings:1,derbyMode:'record',runningModeChosen:true,manualRunning:false}));
  const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /webgl/i.test(kind)?null:get.call(this,kind,...args);};
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'});await page.waitForFunction(()=>!!globalThis.__modeQA);
 for(const mode of ['practice','pitching','derby','match']){
  await page.evaluate(()=>__modeQA.home());
  await page.locator('#home [data-mode="'+mode+'"]').tap();
  const start=mode==='derby'?'[data-action="start-derby"]':mode==='match'?'[data-action="ui-match-start"]':'[data-action="apply-practice"]';
  await page.locator(start).tap();
  console.log('START',mode,await page.evaluate(()=>({screen:__modeQA.screen,modal:__modeQA.modalKind,mode:__modeQA.game?.mode,phase:__modeQA.game?.phase,startBlocked:__modeQA.game?.startBlocked,paused:__modeQA.game?.paused})));
  if(mode==='derby'){
   await page.waitForFunction(()=>__modeQA.modalKind==='derby-bracket');
   await page.locator('#modal-content .primary-button[data-action="close"]').tap();
  }
  await page.waitForFunction(expected=>__modeQA.screen==='game'&&__modeQA.game?.mode===expected&&!__modeQA.game.startBlocked&&['aim','windup','pitch'].includes(__modeQA.game.phase),mode,{timeout:45000});
  const state=await page.evaluate(()=>{
   const q=__modeQA,g=q.game,before=JSON.stringify(g.snapshot()),probe=new q.review.constructor();probe.own(g);
   // A valid archive candidate must be accepted in the ordinary positive
   // control, so empty archives in the excluded modes cannot pass vacuously.
   probe.archive(g,{key:'scope-probe',frames:[{elapsed:0,outcome:'hr'},{elapsed:.2,outcome:'hr'}],hit:{kind:'hr'},context:{batter:{id:g.batter.id,name:g.batter.name}},scoreBefore:{home:0,away:0},homeScore:1,awayScore:0,inning:1,half:'bottom',outs:0});
   return {mode:g.mode,phase:g.phase,screen:q.screen,startBlocked:!!g.startBlocked,graphics:document.querySelector('#game-canvas').dataset.graphics,qualityMatch:g.qualityMatch,qualityMatchEnabled:g.qualityMatchEnabled,settingPresentation:q.settings.presentationMode,presentationMode:g.presentationMode,broadcastIntro:!!g.broadcastIntro,introEnabled:NightIntro.enabled(g),currentLibrary:q.review.library.length,probeLibrary:probe.library.length,probeHighlights:probe.highlights(g).length,officialUnchanged:before===JSON.stringify(g.snapshot()),pitchCurve383:!!g.pitch?.curve383};
  });
  assert.equal(state.screen,'game');assert.equal(state.mode,mode);assert.equal(state.startBlocked,false);assert.equal(state.graphics,'canvas-3d');assert.equal(state.settingPresentation,'fast');assert(state.officialUnchanged);
  const ordinary=mode==='match';assert.equal(state.qualityMatch,ordinary);assert.equal(state.qualityMatchEnabled,ordinary);assert.equal(state.presentationMode,ordinary?'fast':'full');assert.equal(state.probeLibrary,ordinary?1:0);assert.equal(state.probeHighlights,ordinary?1:0);assert.equal(state.currentLibrary,0);
  if(!ordinary){assert.equal(state.broadcastIntro,false);assert.equal(state.introEnabled,false);assert.equal(state.pitchCurve383,false);}
  report.modes.push(state);await page.screenshot({path:resolve(out,mode+'-started-390.png')});
  console.log('PASS real UI start + quality/presentation/archive scope',JSON.stringify(state));
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
 console.log('PASS T37: actual practice/pitching/derby starts exclude ordinary-match quality and timing; archive gate rejects all three, accepts ordinary match; official snapshots unchanged.');
}catch(error){
 report.passed=false;report.error=error.stack;
 try{report.failureState=await page.evaluate(()=>({screen:__modeQA.screen,modal:__modeQA.modalKind,modalHidden:document.querySelector('#modal').hidden,modalText:document.querySelector('#modal-content').innerText,game:__modeQA.game?{mode:__modeQA.game.mode,phase:__modeQA.game.phase,phaseTime:__modeQA.game.phaseTime,startBlocked:__modeQA.game.startBlocked,paused:__modeQA.game.paused,time:__modeQA.game.time,derby:{mode:__modeQA.game.derby?.mode,remaining:__modeQA.game.derby?.remaining},pitch:!!__modeQA.game.pitch}:null,graphics:document.querySelector('#game-canvas').dataset.graphics}));await page.screenshot({path:resolve(out,'failure.png')});console.error('FAILURE STATE',JSON.stringify(report.failureState));}catch{}
 throw error;
}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
