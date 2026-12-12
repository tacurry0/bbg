import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve('tests/screenshots/v383-broadcast');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const hook=`globalThis.__hudQA={get game(){return game;},hud(){updateCenterPitchHUD(game);updateRunningUI(game);updatePlayTools();syncAudio();},center(){updateCenterPitchHUD(game);},running(){updateRunningUI(game);}};`;
const server=createServer(async(req,res)=>{const name=decodeURIComponent(new URL(req.url,'http://local').pathname).replace(/^\/bbg\//,'/'),f=resolve(root,'.'+(name==='/'?'/index.html':name));if(!f.startsWith(root+sep)){res.writeHead(403).end();return;}try{let body=await readFile(f);if(f===resolve(root,'app.js'))body=body.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;'+hook);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await context.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({graphicsQuality:'low',presentationMode:'full',stadiumDJ:false,tts:false,sound:true,crowdVolume:0,reduceMotion:true})));
 const page=await context.newPage(),errors=[];page.setDefaultTimeout(45000);page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/bbg/',{waitUntil:'domcontentloaded'});await page.locator('[data-mode="match"]').click();await page.locator('[data-action="ui-match-start"]').click();await page.waitForFunction(()=>globalThis.__hudQA?.game&&!__hudQA.game.startBlocked);await page.locator('#match-intro button').click();
 const result=await page.evaluate(async()=>{
  const g=__hudQA.game,el=id=>document.getElementById(id),rows=[];
  g.paused=false;g.phase='aim';g.half='top';g.field=null;g.pitch=null;g.broadcastCut=null;g.batFinished=false;
  async function measure(name){
   __hudQA.hud();await Promise.resolve();
   const snapshot=JSON.stringify(g.snapshot()),observer=new MutationObserver(()=>{});observer.observe(el('game'),{subtree:true,childList:true,characterData:true,attributes:true});
   let layouts=0,audioSchedules=0;const bounds=Element.prototype.getBoundingClientRect,automation=AudioParam.prototype.setTargetAtTime;
   Element.prototype.getBoundingClientRect=function(...args){layouts++;return bounds.apply(this,args);};AudioParam.prototype.setTargetAtTime=function(...args){audioSchedules++;return automation.apply(this,args);};
   const start=performance.now();for(let i=0;i<100;i++)__hudQA.hud();const ms=performance.now()-start;
   Element.prototype.getBoundingClientRect=bounds;AudioParam.prototype.setTargetAtTime=automation;
   const mutations=observer.takeRecords();observer.disconnect();if(JSON.stringify(g.snapshot())!==snapshot)throw Error('HUD changed official state');
   rows.push({name,calls:100,mutations:mutations.length,layouts,audioSchedules,ms,byAttribute:mutations.reduce((a,m)=>{const key=m.attributeName||m.type;a[key]=(a[key]||0)+1;return a;},{})});
  }
  await measure('aim');g.phase='pitch';__hudQA.center();if(el('stage').dataset.centerPitchPhase!=='flight')throw Error('pitch phase did not update');
  g.phase='aim';g.half='bottom';g.controlDefenders=true;g.manualRunning=true;g.startField(27,12,0,false);await measure('field');
  if(el('stage').classList.contains('center-pitch-stage'))throw Error('field kept pitching projection');
  const marker=el('runner-map').querySelector('.runner-map-markers > g'),before=marker?.getAttribute('transform'),runner=g.field.runners.find(r=>!r.out&&!r.scored);
  if(!marker||!runner)throw Error('real runner missing');runner.progress=.5;runner.target=1;runner.running=true;g.field.ball.x+=4;__hudQA.running();const after=el('runner-map').querySelector('.runner-map-markers > g')?.getAttribute('transform');if(before===after)throw Error('moving runner transform did not update');
  g.paused=true;await measure('paused-field');if(!el('running-mode').disabled)throw Error('pause did not disable running mode');
  for(const language of ['zh-TW','ko']){NightI18n.setLanguage(language);await measure('paused-field-'+language);}
  g.manualRunning=false;__hudQA.running();if(el('running-mode').getAttribute('aria-pressed')!=='false')throw Error('mode change did not update aria');
  return {rows,updates:{pitchPhase:true,fieldPhase:true,movingRunner:true,pause:true,aria:true}};
 });
 assert.deepEqual(errors,[]);for(const row of result.rows){assert.equal(row.layouts,0);assert.equal(row.audioSchedules,0);if(!process.env.HUD_AUDIT_BASELINE)assert.equal(row.mutations,0,JSON.stringify(row));}
 await mkdir(out,{recursive:true});await writeFile(resolve(out,process.env.HUD_AUDIT_BASELINE?'hud-before.json':'hud-after.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await browser?.close();await new Promise(r=>server.close(r));}
