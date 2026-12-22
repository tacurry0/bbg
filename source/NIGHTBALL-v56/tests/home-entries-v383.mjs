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
const server=createServer(async(req,res)=>{const name=new URL(req.url,'http://local').pathname,path=resolve(root,'.'+(name==='/'?'/index.html':name));if(!path.startsWith(root+sep))return res.writeHead(403).end();try{let b=await readFile(path);if(path.endsWith('/app.js'))b=Buffer.from(b.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__homeQA={home,closeModal,updateUI,swing,get game(){return game},get screen(){return screen},get modalKind(){return modalKind},get renderer(){return renderer},get settings(){return settings},checkpoint};'));res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']}),report={destinations:[],errors:[]};
try{
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,serviceWorkers:'block'});page.on('pageerror',e=>report.errors.push(e.message));
 await page.addInitScript(()=>{localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,reduceMotion:true,presentationMode:'fast',innings:1}));const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args);};});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'});await page.waitForFunction(()=>!!globalThis.__homeQA);
 // Exercise both entry points with real touch, selection, history and return navigation.
 await page.locator('#clubhouse').tap();
 await page.locator('[data-directory-club="skills-2026"]').tap();
 await page.locator('#nb26-filter').selectOption('A02');
 await page.locator('#ui-directory-search').fill('曾子祐');
 await page.locator('[data-directory-player="comets-b2"]').tap();
 assert.match(await page.locator('.nb26-skills').innerText(),/バットコントロール/);
 assert(await page.locator('canvas.nb26-portrait').isVisible());
 await page.locator('.nb26-records summary').first().tap();
 const card=await page.locator('#modal-content').evaluate(root=>({
  width:root.clientWidth,scrollWidth:root.scrollWidth,rows:root.querySelectorAll('.nb26-records[open] tbody tr').length
 }));
 assert(card.rows>0&&card.scrollWidth<=card.width+2,JSON.stringify(card));
 await page.screenshot({path:resolve(out,'player-traits-320.png')});
 await page.locator('.directory-heading [data-action="directory-roster"]').tap();
 assert.equal(await page.locator('#nb26-filter').inputValue(),'A02');
 assert.equal(await page.locator('#ui-directory-search').inputValue(),'曾子祐');
 await page.locator('#clubhouse').tap();
 await page.locator('[data-directory-group="NPB"]').tap();
 await page.locator('[data-directory-club="npb-g"]').tap();
 await page.locator('#ui-directory-search').fill('Ohshiro Takumi');
 await page.locator('[data-directory-player="npb-g-b1"]').tap();
 assert.match(await page.locator('.nb26-bio').innerText(),/187 cm/);
 const detail=page.locator('.nb26-skills');
 assert.match(await detail.innerText(),/右腕に粘る/);
 assert.match(await detail.locator('.nb26-value').first().innerText(),/タイミング許容幅.*9ミリ秒/);
 await detail.locator('.nb26-effect details summary').first().tap();
 assert.match(await detail.locator('.nb26-source').first().innerText(),/右投 118\/556/);
 assert(await page.locator('#modal-content').evaluate(el=>el.scrollWidth<=el.clientWidth+2));
 await detail.scrollIntoViewIfNeeded();
 await page.screenshot({path:resolve(out,'player-bio-320.png')});
 await page.locator('#menu-home').tap();
 console.log('PASS 320px touch: ability filter, real player card, season table, back navigation and romanised name',card);
 const destinations=await page.locator('#home-mode-drawer [data-campaign-open],#home-mode-drawer [data-mode],#home-mode-drawer [data-mode-help],#menu-team-edit').evaluateAll(es=>es.map(e=>({id:e.id,mode:e.dataset.mode,campaign:e.dataset.campaignOpen,help:e.hasAttribute('data-mode-help'),label:e.textContent.trim()})));
 assert.equal(destinations.length,19);
 for(const d of destinations){
  await page.evaluate(()=>__homeQA.home());
  if(!d.id)await page.locator('#menu-mode-picker').tap();
  const selector=d.id?'#'+d.id:d.help?'[data-mode-help]':d.mode?'#home [data-mode="'+d.mode+'"]':'#home [data-campaign-open="'+d.campaign+'"]';
  const b=page.locator(selector);await b.tap();
  assert.equal(await page.locator('#home-mode-drawer').evaluate(x=>x.open),false);
  await page.waitForFunction(()=>__homeQA.screen!=='home'||!!__homeQA.modalKind);
  const result=await page.evaluate(()=>({screen:__homeQA.screen,modal:__homeQA.modalKind,mode:__homeQA.game?.mode,qualityMatch:__homeQA.game?.qualityMatch}));
  assert(result.screen!=='home'||result.modal,'destination handler reached '+d.label);report.destinations.push({...d,...result});
 }
 for(const selector of ['#clubhouse','#records','#menu-trophies','#menu-settings']){
  await page.evaluate(()=>__homeQA.home());await page.locator(selector).tap();await page.waitForFunction(()=>__homeQA.screen!=='home'||!!__homeQA.modalKind);
  report.destinations.push({selector,...await page.evaluate(()=>({screen:__homeQA.screen,modal:__homeQA.modalKind,mode:__homeQA.game?.mode,qualityMatch:__homeQA.game?.qualityMatch}))});
  const g=await page.evaluate(()=>__homeQA.game?{mode:__homeQA.game.mode,quality:__homeQA.game.qualityMatch}:null);if(g&&['practice','pitching','derby'].includes(g.mode))assert.equal(g.quality,false);
 }
 await page.evaluate(()=>__homeQA.home());
 await page.locator('#menu-mode-picker').tap();
 assert.equal(await page.locator('#menu-mode-picker').getAttribute('aria-expanded'),'true');
 await page.keyboard.press('Escape');
 await page.locator('#home-mode-drawer').waitFor({state:'hidden'});
 assert.equal(await page.locator('#menu-mode-picker').evaluate(e=>e===document.activeElement),true);
 const title=await page.locator('#notice-title').innerText();
 await page.locator('[data-notice-step="1"]').tap();
 assert.notEqual(await page.locator('#notice-title').innerText(),title);
 await page.locator('[data-notice-step="-1"]').tap();
 assert.equal(await page.locator('#notice-title').innerText(),title);
 await page.locator('#notice-card').tap();
 assert.equal(await page.locator('#modal-content').getAttribute('data-kind'),'release-detail');
 await page.evaluate(()=>{
  __homeQA.home();
  const g=new NightGame('match','standard',()=>{},{homeTeamId:'owls',awayTeamId:'foxes',userHome:true,innings:5,park:'night'});
  g.inning=4;g.half='bottom';g.awayScore=2;g.homeScore=1;localStorage.setItem('nightball.match',JSON.stringify(g.snapshot()));
  __homeQA.settings.matchUserHome=true;
 });
 const stored=await page.evaluate(()=>localStorage.getItem('nightball.match'));
 assert.equal(await page.locator('#home .resume-strip,#dugout-club').count(),0);
 await page.locator('[data-mode="match"]').tap();
 assert.equal(await page.evaluate(()=>localStorage.getItem('nightball.match')),stored);
 await page.locator('[data-action="ui-resume-match"]').tap();
 await page.waitForFunction(()=>__homeQA.screen==='game'&&__homeQA.game?.inning===4);
 assert.deepEqual(await page.evaluate(()=>[__homeQA.game.inning,__homeQA.game.half,__homeQA.game.awayScore,__homeQA.game.homeScore]),[4,'bottom',2,1]);
 // Exercise held skills without throwing a pitch. Freeze only the simulation.
 await page.evaluate(()=>{
  const g=__homeQA.game;
  g.update=()=>{};g.startBlocked=false;g.paused=false;g.broadcastIntro=null;g.phase='aim';g.pitch=null;
  g.lineups[g.side][g.battingIndex[g.side]%9]={...NightTeams.get('kbo-ht').batters.find(p=>p.id==='kbo-ht-b-52605')};
  window.originalPitcher={...g.pitcher};
  Object.assign(g.pitcher,NightTeams.get('kbo-lg').pitchers.find(p=>p.id==='kbo-lg-p-55130'));
  __homeQA.updateUI();
 });
 const reading=page.locator('#pitcher-card .hud-name-text');
 assert.equal(await reading.innerText(),'アンダース・トルハースト');
 assert(await reading.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.parentElement.clientHeight+1));
 assert.match(await page.locator('.hud-energy').innerText(),/^\d+球$/);
 assert(await page.locator('.hud-energy i').isVisible());
 const rotator=page.locator('#player-card .nb26-strip b'),firstName=await rotator.innerText();
 await page.screenshot({path:resolve(out,'player-ko-320.png')});
 await page.waitForFunction(name=>document.querySelector('#player-card .nb26-strip b')?.innerText!==name,firstName,{timeout:6000});
 assert.notEqual(await rotator.innerText(),firstName);
 await page.evaluate(()=>Object.assign(__homeQA.game.pitcher,window.originalPitcher));
 console.log('PASS 419: full Korean name, energy without percent and timed rotation');
 // Use a known two-strike matchup on the resumed game's normal HUD.
 await page.evaluate(()=>{
  const g=__homeQA.game;
  const batter=NightTeams.get('npb-g').batters.find(p=>p.id==='npb-g-b1');
  g.lineups[g.side][g.battingIndex[g.side]%9]={...batter};
  g.pitcher.hand='R';g.strikes=2;g.paused=false;g.startBlocked=false;g.broadcastIntro=null;
  g.phase='aim';g.autoDefense=g.autoBatting=false;g.pitch=null;
  __homeQA.updateUI();
 });
 await page.locator('#player-card .nb26-strip').waitFor({state:'visible',timeout:5000});
 assert.match(await page.locator('#player-card .nb26-strip').innerText(),/右腕に粘る/);
 await page.evaluate(()=>{
  const g=__homeQA.game;
  NightCard26.note(g,{id:g.batter.id,abilityId:'X02'});
  __homeQA.updateUI();
 });
 const strip=page.locator('#player-card .nb26-strip[data-active=yes]');
 assert.match(await strip.innerText(),/発動/);
 await page.screenshot({path:resolve(out,'skill-hud-320.png')});
 await page.locator('#player-card').tap();
 const fired=page.locator('.nb26-effect[data-fired=true]').first();
 await fired.waitFor({state:'visible',timeout:5000});
 assert.match(await fired.innerText(),/この打席で発動/);
 assert.match(await fired.innerText(),/9ミリ秒/);
 await fired.scrollIntoViewIfNeeded();
 await page.screenshot({path:resolve(out,'skill-detail-320.png')});
 console.log('PASS: in-match skill strip, highlight and player card');
 // Freeze a resumed fixture for deterministic mobile presentation checks.
 await page.evaluate(()=>{
  const g=__homeQA.game;
  __homeQA.closeModal(false);__homeQA.settings.reduceMotion=false;
  g.update=()=>{};g.startBlocked=g.paused=g.autoBatting=g.autoDefense=false;
  g.phase='intro';g.presentationMode='full';g._lineupPreviewPair=[9,10];
  const attack=NightIntro.plan(g).scenes.find(s=>s.lineupRole==='attack');
  g.phaseTime=(attack.start+attack.end)/2;
 });
 await page.locator('.nbsl-trio .nbsl-current').first().waitFor({state:'visible',timeout:7000});
 assert.equal(await page.locator('.nbsl-trio .nbsl-current').count(),3);
 await page.screenshot({path:resolve(out,'trio-420.png')});
 // Hold the score and batter constant. Only the take changes.
 const views=new Set();
 for(const takeId of ['sky','charge','salute','wings','pump','hold']){
  const view=await page.evaluate(async takeId=>{
   const g=__homeQA.game,r=__homeQA.renderer;
   g.phase='cinematic';g.phaseTime=1050;g.qualityMatchEnabled=true;g.touch=null;
   g.hit={kind:'hr',distance:115,launchAngle:30};
   const h={runs:1,level:1,distance:115,variant:'standard'};
   h.director={...NightBroadcastVisuals.homerPlan(g,h),takeId};
   g.field={resolved:true,outcome:'hr',homerCelebration:h,runners:[{id:g.batter.id,batter:true,progress:0,x:0,y:0}]};
   g.broadcastCut={kind:'homer',id:'test-'+takeId,side:g.side,name:g.batter.name,playerId:g.batter.id,duration:1650,...h};
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
   return r.camera.position.toArray().map(n=>n.toFixed(1)).join(',');
  },takeId);
  views.add(view);
  await page.screenshot({path:resolve(out,'homer-420-'+takeId+'.png')});
 }
 assert.equal(views.size,6,'Distinct live camera positions for the same home run');
 console.log('PASS 420: six home run cameras');
 await page.evaluate(()=>{
  const g=__homeQA.game;delete g._lineupPreviewPair;g.broadcastCut=null;
  g.phase='board-extension';g.phaseTime=790;g.field=g.hit=g.pitch=null;
  g.boardExtension={stage:'offer',winner:'away',loser:'home',id:'mobile',round:1,
   finale:{kind:'save',pitcher:g.introStarter('away').id,star:g.introStarter('away').id}};
  __homeQA.updateUI();
 });
 for(const [t,key] of [[790,'opening'],[2220,'team'],[3910,'salute']]){
  await page.evaluate(t=>__homeQA.game.phaseTime=t,t);
  await page.waitForFunction(k=>document.querySelector('#game-canvas').dataset.finalShot==='save-'+k,key,{timeout:8000});
  assert(await page.locator('#board-extension-overlay .nb-final-band').isVisible());
  for(const id of ['pitcher-card','player-card','scoreboard'])assert(await page.locator('#'+id).isHidden());
  await page.screenshot({path:resolve(out,'finish-420-'+key+'.png')});
 }
 await page.evaluate(()=>{
  const g=__homeQA.game;g.boardExtension=null;g.phase='aim';g.phaseTime=0;
  __homeQA.settings.reduceMotion=true;__homeQA.updateUI();
 });
 await page.locator('#pitcher-card').waitFor({state:'visible',timeout:5000});
 console.log('PASS 420: live trio batting order and three full-time camera shots');
 await page.evaluate(()=>{__homeQA.home();localStorage.removeItem('nightball.match');});await page.locator('[data-mode="match"]').tap();await page.locator('[data-action="spectate-start"]').tap();
 await page.waitForFunction(()=>__homeQA.game&&!__homeQA.game.startBlocked,null,{timeout:45000});
 assert(await page.evaluate(()=>__homeQA.game.spectate&&__homeQA.game.qualityMatch));
 await page.waitForFunction(()=>__homeQA.game.phase==='aim'||__homeQA.game.phase==='windup'||__homeQA.game.phase==='pitch',null,{timeout:30000});
 report.fallback=await page.evaluate(()=>({renderer:__homeQA.renderer.constructor.name,graphics:document.querySelector('#game-canvas').dataset.graphics,spectate:__homeQA.game.spectate,phase:__homeQA.game.phase}));
 assert.equal(report.fallback.graphics,'canvas-3d','unavailable WebGL uses the Canvas scene fallback');await page.screenshot({path:resolve(out,'fallback-spectator-320.png')});
 await page.locator('#pause').tap();await page.locator('[data-action="leave"]').tap();assert(await page.locator('#home').isVisible());
 assert.deepEqual(report.errors,[]);console.log('PASS all 18 drawer entries, Edit, utilities, release carousel, saved match resume and Canvas spectator',report.fallback);
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
