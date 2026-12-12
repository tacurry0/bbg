// Real local UI, renderer and storage. The private fixture is injected only by
// this HTTP server; no game-control globals are shipped in dist/.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const out=resolve(process.env.QUALITY_OUT||'work/quality-integration');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.mp4':'video/mp4','.woff':'font/woff','.glb':'model/gltf-binary'};
const injection=`globalThis.__bbgQA={get game(){return game},get renderer(){return renderer},get review(){return review},get settings(){return settings},get screen(){return screen},get modalKind(){return modalKind},home,setupMatch,settingsModal,updateUI,save,checkpoint,finish};`;
const server=createServer(async(req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://local').pathname),path=resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!path.startsWith(resolve(root)+sep))return res.writeHead(403).end();
 try{let data=await readFile(path);if(path.endsWith('/app.js'))data=Buffer.from(data.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;'+injection));res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={status:'running',browser:await browser.version(),hardware:'headless software WebGL; not a physical device',checks:[],captures:[],memory:[]};
let activePage;
const check=(name,value)=>{assert(value,name);report.checks.push(name);console.log('PASS',name);};
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 const page=activePage=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,tts:false,matchUserHome:true,graphicsQuality:'unknown-old-setting',unrelatedUserFlag:'preserve',hudScale:100,controlsScale:100,matchWeather:'clear',park:'night'}));});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?nb-metrics=1',{waitUntil:'load'});
 await page.waitForFunction(()=>!!globalThis.__bbgQA&&!!NightballAppVersion);
 check('unknown quality migrates to standard; unrelated settings survive',await page.evaluate(()=>__bbgQA.settings.graphicsQuality==='standard'&&__bbgQA.settings.unrelatedUserFlag==='preserve'));
 const frame=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
 const snap=async name=>{await frame();await page.screenshot({path:resolve(out,name+'.png')});report.captures.push(name);};
 const tap=async selector=>{await page.locator(selector).first().tap();};
 await snap('home-ja-390x844');
 const destinations=await page.locator('#home .menu-other-grid>button').evaluateAll(es=>es.map(e=>e.dataset.mode||e.dataset.campaignOpen||e.id));
 check('all 13 additional destinations retained',destinations.length===13&&new Set(destinations).size===13);
 await tap('#menu-settings');await tap('[data-settings-section="display"]');
 for(const quality of ['low','standard','high','ultra']){
  await tap('[data-display-setting="graphicsQuality"][data-display-value="'+quality+'"]');
  check('quality '+quality+' persists and remains selected',await page.evaluate(q=>JSON.parse(localStorage.getItem('nightball.settings')).graphicsQuality===q&&document.querySelector('[data-display-setting="graphicsQuality"][data-display-value="'+q+'"]').getAttribute('aria-pressed')==='true',quality));
 }
 await tap('[data-display-setting="graphicsQuality"][data-display-value="standard"]');
 await tap('[data-display-setting="presentationMode"][data-display-value="fast"]');
 await tap('[data-toggle="reduceMotion"]');
 check('reduced motion applies immediately',await page.locator('#app').evaluate(e=>e.classList.contains('reduce-motion')));
 await snap('display-settings');
 await page.evaluate(()=>__bbgQA.home());
 await tap('[data-mode="match"]');
 await tap('[data-match-home="false"]');await tap('[data-match-home="true"]');
 await tap('[data-innings="9"]');await tap('[data-cpu-level="normal"]');
 await tap('[data-action="match-presentation"]');await tap('[data-display-value="standard"]');await tap('[data-action="ui-park-back"]');
 check('pregame presentation selection uses persisted setting',await page.evaluate(()=>__bbgQA.settings.presentationMode==='standard'));
 await page.locator('.pf-body').evaluate(e=>e.scrollTop=e.scrollHeight);
 const scroll=await page.locator('.pf-body').evaluate(e=>e.scrollTop);
 await tap('[data-action="ui-presets-open"]');await tap('.pf-header [data-action="ui-park-back"]');
 check('return from child restores setup scroll',Math.abs(await page.locator('.pf-body').evaluate(e=>e.scrollTop)-scroll)<2);
 for(const [width,height,lang] of [[320,568,'ja'],[390,844,'ja'],[390,844,'zh-TW'],[390,844,'ko'],[960,540,'ja'],[768,1024,'ko']]){
  await page.setViewportSize({width,height});await page.evaluate(l=>NightI18n.setLanguage(l),lang);await frame();
  const geometry=await page.evaluate(()=>{
   const body=document.querySelector('.pf-body'),footer=document.querySelector('.pf-footer'),f=footer.getBoundingClientRect();
   const choices=[...document.querySelectorAll('.pf-six-choices button')].filter(e=>e.getClientRects().length);
   return {fits:body.scrollWidth<=body.clientWidth+1,footer:f.bottom<=innerHeight+1&&f.top>=0,choices:choices.map(e=>({text:e.textContent,overflow:e.scrollWidth>e.clientWidth+1,lines:Math.round(e.getBoundingClientRect().height)}))};
  });
  check('setup geometry '+width+'x'+height+' '+lang,geometry.fits&&geometry.footer&&geometry.choices.every(c=>!c.overflow));
  if(width===390)await snap('setup-'+lang);
 }
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{NightI18n.setLanguage('ja');__bbgQA.settings.presentationMode='fast';__bbgQA.settings.innings=1;__bbgQA.settings.reduceMotion=false;__bbgQA.save();__bbgQA.setupMatch();});
 await tap('[data-action="ui-match-start"]');
 await page.waitForFunction(()=>__bbgQA.game&&!__bbgQA.game.startBlocked&&__bbgQA.game.phase==='aim',null,{timeout:90000});
 check('real start uses stored sides, inning and mode',await page.evaluate(()=>__bbgQA.game.userHome&&__bbgQA.game.totalInnings===1&&__bbgQA.game.presentationMode==='fast'&&__bbgQA.game.qualityMatch));
 const different=page.locator('#pitch-types .pitch-slot:not(.active)').first();
 if(await different.count()){const id=await different.getAttribute('data-pitch');await different.tap();check('real pitch selection reaches engine',await page.evaluate(id=>__bbgQA.game.pitchType===id,id));}
 for(const side of ['top','bottom']){
  await page.evaluate(half=>{const g=__bbgQA.game;g.half=half;g.field=null;g.pitch=null;g.setPhase('aim');g.paused=true;__bbgQA.updateUI();},side);
  for(const [width,height,lang,scale,controls] of [[390,844,'ja',100,100],[320,568,'ja',120,120],[390,844,'zh-TW',100,120],[390,844,'ko',100,75],[960,540,'ja',75,75]]){
   await page.setViewportSize({width,height});await page.evaluate(({lang,scale,controls})=>{NightI18n.setLanguage(lang);__bbgQA.settings.hudScale=scale;__bbgQA.settings.controlsScale=controls;document.getElementById('app').style.setProperty('--hud-scale',scale/100);document.getElementById('app').style.setProperty('--control-scale',controls/100);__bbgQA.updateUI();},{lang,scale,controls});await frame();
   const data=await page.evaluate(()=>{
    const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible';
    const errors=[];for(const e of document.querySelectorAll('.hud-rating-label,.pt-name')){
     if(!visible(e))continue;const r=e.getBoundingClientRect(),p=e.closest('.hud-player-ratings>span,.pt-pill').getBoundingClientRect();
     if(r.width<1||!e.innerText.trim()||r.right>p.right+1||r.left<p.left-1||e.scrollWidth>e.clientWidth+1)errors.push({text:e.innerText,width:r.width,available:p.width});
    }
    const pitch=document.querySelector('.hud-pitcher').getBoundingClientRect(),meta=document.querySelector('.pitch-meta-hud').getBoundingClientRect();
    const controls=[...document.querySelectorAll('#bat-options button,#pitch-types .pitch-slot')].filter(visible).map(e=>{
     const r=e.getBoundingClientRect(),inside=r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
     const hit=e.disabled||getComputedStyle(e).pointerEvents==='none'||[[.5,.5],[.15,.15],[.85,.15],[.15,.85],[.85,.85]].every(([x,y])=>e.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)));
     return {id:e.id,text:e.innerText,inside,hit};
    });
    return {errors,controls,metaClear:meta.top>=pitch.bottom-1,pitch:JSON.parse(JSON.stringify(pitch)),meta:JSON.parse(JSON.stringify(meta))};
   });
   (report.hudGeometry||=[]).push({side,width,height,lang,scale,...data});
   await snap(side+'-'+width+'-'+lang+'-'+scale);
   check('HUD labels '+side+' '+width+' '+lang+' scale'+scale,!data.errors.length);
   check('HUD metadata clears player card '+side+' '+width+' '+scale,data.metaClear);
   check('controls fit and receive taps '+side+' '+width+' '+lang+' scale'+controls+' '+JSON.stringify(data.controls),data.controls.every(x=>x.inside&&x.hit));
  }
 }
 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>{NightI18n.setLanguage('ja');__bbgQA.settings.hudScale=100;__bbgQA.settings.controlsScale=100;document.getElementById('app').style.setProperty('--hud-scale','1');document.getElementById('app').style.setProperty('--control-scale','1');const g=__bbgQA.game,original=g.swing;globalThis.__bbgInputProbe=[];globalThis.__bbgNativeEvents=[];
  const observe=e=>{if(__bbgNativeEvents.length<12)__bbgNativeEvents.push({type:e.type,trusted:e.isTrusted,pointerType:e.pointerType,timeStamp:e.timeStamp,receivedAt:performance.now(),normalized:NightInputTiming.normalizeEventTime(e),phase:g.phase,phaseTime:g.phaseTime,pitchProgress:g.pitch?.progress,generation:NightInputTiming.generation(g),timing:NightInputTiming.inspect(g)});};
  const canvas=document.getElementById('game-canvas');canvas.addEventListener('pointerdown',observe,true);canvas.addEventListener('pointerup',observe,true);
  globalThis.__bbgInputProbeCleanup=()=>{canvas.removeEventListener('pointerdown',observe,true);canvas.removeEventListener('pointerup',observe,true);globalThis.__bbgInputProbeCleanup=null;};
  g.swing=function(input){const pitch=this.pitch,before={at:performance.now(),phase:this.phase,phaseTime:this.phaseTime,progress:pitch?.progress,timing:NightInputTiming.inspect(this)},result=original.call(this,input);__bbgInputProbe.push({result,evaluation:pitch?.inputEvaluation,phase:this.phase,source:input?.source,rejected:input?.rejected,reason:input?.reason,before});return result;};g.paused=false;g.prepare();});
 // The full HUD matrix changes viewport/role immediately before this real
 // delivery. Software WebGL can take several wall-clock seconds per frame;
 // use the same bounded readiness budget as the real start, without advancing
 // game time or replacing the native touch being verified below.
 await page.waitForFunction(()=>__bbgQA.game.phase==='pitch'&&__bbgQA.game.pitch?.progress>.1,null,{timeout:90000});
 await page.locator('#game-canvas').tap({position:{x:160,y:400}});
 // A successful contact can clear game.pitch before Playwright reads it.
 // Observe the accepted production swing, retaining only its old pitch's
 // evaluation. This keeps contact and whiff equally valid for the UI test.
 const inputProbe=await page.evaluate(()=>globalThis.__bbgInputProbe),inputEvaluation=inputProbe.find(x=>x.result)?.evaluation;
 report.inputProbe=inputProbe;
 report.nativeEvents=await page.evaluate(()=>{const events=globalThis.__bbgNativeEvents;globalThis.__bbgInputProbeCleanup?.();return events;});
 console.log('NATIVE_INPUT_TRACE',JSON.stringify({events:report.nativeEvents,attempts:inputProbe}));
 check('real pointer release reaches event-time evaluation '+JSON.stringify(inputProbe),inputEvaluation&&Number.isFinite(inputEvaluation.time)&&['tail','segment'].includes(inputEvaluation.source));
 check('one native touch release produces exactly one swing',inputProbe.filter(x=>x.result).length===1);
 report.inputEvaluation=inputEvaluation;
 await page.evaluate(()=>__bbgQA.checkpoint());
 check('checkpoint retains valid old-compatible match',await page.evaluate(()=>!!JSON.parse(localStorage.getItem('nightball.match'))));
 await page.evaluate(()=>__bbgQA.home());
 await tap('#resume-game');await page.waitForFunction(()=>__bbgQA.game&&!__bbgQA.game.startBlocked,null,{timeout:90000});
 check('resume preserves clubs and innings',await page.evaluate(()=>__bbgQA.game.totalInnings===1&&__bbgQA.game.teams.home.id===__bbgQA.settings.matchTeam));
 for(let i=0;i<5;i++){
  await page.evaluate(()=>{__bbgQA.home();__bbgQA.settings.presentationMode='fast';__bbgQA.settings.matchWeather='clear';__bbgQA.settings.park='night';__bbgQA.setupMatch();});
  await tap('[data-action="ui-match-start"]');await page.waitForFunction(()=>__bbgQA.game&&!__bbgQA.game.startBlocked&&__bbgQA.game.phase==='aim',null,{timeout:90000});await frame();
  report.memory.push(await page.evaluate(()=>({render:__bbgQA.renderer.getRenderStats?.(),replays:__bbgQA.review.clips?.length||0,videoURLs:[...document.querySelectorAll('video[data-home-clip]')].filter(e=>e.getAttribute('src')?.startsWith('blob:')).length})));
 }
 check('home video blob URLs released during play',report.memory.every(x=>x.videoURLs===0));
 const stable=report.memory.slice(-3).map(x=>x.render).filter(Boolean);
 check('warmed renderer memory remains bounded',stable.every(x=>x.geometries<=stable[0].geometries+8&&x.textures<=stable[0].textures+4));
 report.performance=await page.evaluate(()=>NightPerformance.snapshot());
 check('no uncaught errors',errors.length===0);report.errors=errors;
 report.status='passed';
 console.log('PASS',report.checks.length,'real UI/settings/layout/storage/lifecycle checks');
 await context.close();
}catch(error){
 report.status='failed';report.failure=String(error?.stack||error);
 try{await activePage?.evaluate(()=>globalThis.__bbgInputProbeCleanup?.());}catch{}
 try{report.failureState=await activePage?.evaluate(()=>{const q=globalThis.__bbgQA,g=q?.game;return {screen:q?.screen,modal:q?.modalKind,phase:g?.phase,phaseTime:g?.phaseTime,paused:g?.paused,startBlocked:g?.startBlocked,half:g?.half,defending:g?.defending,broadcastIntro:g?.broadcastIntro,pitchProgress:g?.pitch?.progress,batStyleReady:g?._batStyleReady,render:q?.renderer?.getRenderStats?.(),metrics:globalThis.NightPerformance?.snapshot?.()};});}catch{}
 console.error('FAIL_STATE',JSON.stringify(report.failureState));throw error;
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
