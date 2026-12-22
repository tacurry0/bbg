import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));const version=Number(await readFile(resolve(root,'../VERSION'),'utf8'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),f=resolve(root,'.'+(name==='/'?'/index.html':name));if(!f.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 try{let body=await readFile(f);if(f===resolve(root,'app.js'))body=body.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__v341QA={renderer,qaIntro(g){renderMatchIntro(g);},qaLineup(g){renderMatchIntro(g);renderer.render(g,g.time);return NightStartingLineup.syncModels($("match-intro").querySelector(".mi-content"),renderer.canvas.dataset.lineupReadyKey);},qaHUD(g){updateCenterPitchHUD(g);updateScoreCube($("scoreboard"),g);updatePlayerHUD($("player-card"),$("pitcher-card"),g);$("game").classList.toggle("pitching-touch",g.defending);$("game").classList.toggle("batting-touch",!g.defending);$("defense-shifts").hidden=!g.defending;$("auto-defense").hidden=!g.defending;$("atbat-chart").hidden=false;$("ibb").hidden=true;}};');
 res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const errors=[];
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:412,height:800},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE|shader|WebGL|GL_INVALID/i.test(m.text()))errors.push(m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:30000});await page.waitForFunction(v=>globalThis.NightballAppVersion===v&&globalThis.__v341QA,version,{timeout:30000});
 const setup=await page.evaluate(async()=>{
  const {renderer:r}=__v341QA;document.querySelector('#home').hidden=true;document.querySelector('#game').hidden=false;
  const g=new NightGame('match','standard',()=>{},{userHome:true,controlDefenders:true,weather:'clear',conditionSeed:'v341-browser',parkId:'night'});
  g.phase='aim';g.half='bottom';g.phaseTime=300;g.pitch=null;g.field=null;g.inning=1;g.log=[];
  window.__v341QA.game=g;await r.uniformReady?.catch(()=>{});r.resize();r.render(g,1000);
  return {graphics:r.canvas.dataset.graphics,size:[r.width,r.height],dof:r.canvas.dataset.cinematicDof};
 });assert(['webgl-3d','canvas-3d'].includes(setup.graphics),JSON.stringify(setup));assert(setup.size.every(x=>x>0));assert.equal(setup.dof,'off');
 mkdirSync('tests/screenshots',{recursive:true});
 for(const [w,h] of [[320,568],[375,519],[375,667],[412,800],[800,412],[1280,720]]) {
  await page.setViewportSize({width:w,height:h});
  const checks=await page.evaluate(()=>{
   const {renderer:r,game:g}=__v341QA;g.phase='aim';g.broadcastIntro=false;g.field=null;g.pitch=null;g.half='top';g.userHome=true;g.mirror=false;
   __v341QA.qaHUD(g);r.render(g,1010);const p=r.camera.position.toArray(),view=r.canvas.dataset.cameraView,catcher=r.catcher.root.visible,clear=r.canvas.dataset.cameraClear,fov=r.camera.fov;
   const zone=r.pitchLayoutBounds(g),pc=r.project(0,3,18.4),zoneBottom=r.aimPoint(0,1).y,plate=r.aimPoint(0,0),mound=r.project(0,1.4,18.4),zoneWidth=Math.abs(r.aimPoint(1,0).x-r.aimPoint(-1,0).x);
   const stage=document.querySelector('#stage'),deck=document.querySelector('#pitch-deck'),types=document.querySelector('#pitch-types');deck.hidden=false;
   const picker=__v341QA.picker??=NightPitchPicker.create({deck,types,stage,spec:NightGame.pitchSpec,isLive:()=>true,onSelect:()=>{},getAimBounds:g=>r.pitchLayoutBounds(g)});
   picker.update(g,{show:true,readOnly:false,enabled:true});const d=deck.getBoundingClientRect(),cv=r.canvas.getBoundingClientRect();
   const sr=stage.getBoundingClientRect(),rect=()=>{const b=deck.getBoundingClientRect();return [b.left,b.top,b.width,b.height];},initial=rect();
   const all=Object.create(g);Object.defineProperty(all,'pitcher',{value:{...g.pitcher,pitches:NightGame.TYPES.map(p=>p.id)}});
   let textFailures=[],stableDeck=true;
   for(const id of all.pitcher.pitches){
    all.pitchType=id;picker.update(all,{show:true,readOnly:false,enabled:true});
    if(rect().some((v,i)=>Math.abs(v-initial[i])>.5))stableDeck=false;
    for(const button of types.querySelectorAll('.pitch-slot')){
     const pill=button.querySelector('.pt-pill'),name=button.querySelector('.pt-name'),a=pill.getBoundingClientRect(),b=name.getBoundingClientRect();
     if(a.width<60||a.height<28||b.top<a.top-1||b.bottom>a.bottom+1||name.scrollHeight>name.clientHeight+1||name.scrollWidth>name.clientWidth+1)textFailures.push({id:button.dataset.pitch,text:name.textContent,pill:[a.width,a.height],textBox:[name.clientWidth,name.clientHeight,name.scrollWidth,name.scrollHeight]});
    }
   }
   stage.querySelector('.atbat-chart').hidden=true;picker.update(g,{show:true,readOnly:false,enabled:true});
   if(rect().some((v,i)=>Math.abs(v-initial[i])>.5))stableDeck=false;
   stage.querySelector('.atbat-chart').hidden=false;picker.update(g,{show:true,readOnly:false,enabled:true});
   const deckCentered=Math.abs(d.left+d.width/2-sr.left-sr.width*(sr.width<sr.height?.5:.45))<=1;
   const scoreRect=()=>stage.querySelector('.scoreboard').getBoundingClientRect().toJSON();const scoreAim=scoreRect();const chartAim=stage.querySelector('.atbat-chart').getBoundingClientRect().toJSON();g.phase='result';__v341QA.qaHUD(g);r.render(g,1015);const scoreResult=scoreRect();const chartResult=stage.querySelector('.atbat-chart').getBoundingClientRect().toJSON();const resultStable=stage.classList.contains('center-pitch-stage')&&stage.dataset.centerPitchPhase==='result'&&['x','y','width','height'].every(k=>Math.abs(chartAim[k]-chartResult[k])<.6);g.phase='aim';__v341QA.qaHUD(g);
   const chart=stage.querySelector('.atbat-chart').getBoundingClientRect(),chartOverlap=Math.max(0,Math.min(d.right,chart.right)-Math.max(d.left,chart.left))*Math.max(0,Math.min(d.bottom,chart.bottom)-Math.max(d.top,chart.top));const overlap=Math.max(0,Math.min(d.right,cv.left+zone.right)-Math.max(d.left,cv.left+zone.left))*Math.max(0,Math.min(d.bottom,cv.top+zone.bottom)-Math.max(d.top,cv.top+zone.top));const deckClear=deck.dataset.zoneClear,pitcherBox=zone.subjects[0],moundOverlap=Math.max(0,Math.min(d.right,cv.left+pitcherBox.right)-Math.max(d.left,cv.left+pitcherBox.left))*Math.max(0,Math.min(d.bottom,cv.top+pitcherBox.bottom)-Math.max(d.top,cv.top+pitcherBox.top));picker.update(g,{show:false,readOnly:false,enabled:false});deck.hidden=true;
   const a=r.aimPoint(-.7,.45),b=r.aimPoint(.7,.45),back=r.screenToAim(a.x,a.y,g),back2=r.screenToAim(b.x,b.y,g);
   g.phase='windup';__v341QA.qaHUD(g);r.render(g,1020);const stable=r.camera.position.toArray(),flightPhase=stage.dataset.centerPitchPhase;
   g.phase='aim';g.userHome=false;g.mirror=true;__v341QA.qaHUD(g);r.render(g,1030);const attack={view:r.canvas.dataset.cameraView,p:r.camera.position.toArray(),catcher:r.catcher.root.visible,offset:!!r.camera.view?.enabled,hud:stage.classList.contains('center-pitch-stage')};const scoreAttack=scoreRect();const sameCube=['x','y','width','height'].every(k=>Math.abs(scoreAim[k]-scoreAttack[k])<.6&&Math.abs(scoreAim[k]-scoreResult[k])<.6);
   g.half='bottom';r.render(g,1040);const guest={view:r.canvas.dataset.cameraView,p:r.camera.position.toArray(),catcher:r.catcher.root.visible};
   g.mirror=false;g.userHome=true;g.half='bottom';r.render(g,1050);
   return {p,view,catcher,clear,fov,a,b,back,back2,stable,attack,guest,width:r.width,height:r.height,overlap,deckClear,zoneBottom,pitcherTop:pc.y,plate,mound,zoneWidth,moundOverlap,pitcherBox,flightPhase,chartOverlap,textFailures,stableDeck,deckCentered,resultStable,sameCube,scoreAim,scoreResult,scoreAttack};
  });
  assert.equal(checks.view,'center-field');assert(checks.stableDeck&&checks.deckCentered&&checks.resultStable,JSON.stringify(checks));assert(checks.sameCube,'Score cube must retain the same bounds in aim, result and batting: '+JSON.stringify([checks.scoreAim,checks.scoreResult,checks.scoreAttack]));assert.deepEqual(checks.textFailures,[],JSON.stringify(checks.textFailures.slice(0,4)));assert(checks.p[2]<=-52&&checks.p[1]>=8&&checks.p[0]<0&&checks.catcher);assert.equal(checks.clear,'true');assert(checks.pitcherTop>checks.zoneBottom,JSON.stringify(checks));assert.equal(checks.overlap,0,JSON.stringify(checks));assert.equal(checks.deckClear,'true');assert.equal(checks.chartOverlap,0,JSON.stringify(checks));assert(checks.fov<24&&checks.zoneWidth>=Math.min(40,checks.width*.10,checks.height*.09),JSON.stringify(checks));assert(checks.plate.x>checks.width*.55&&checks.mound.x<checks.plate.x-checks.width*.07,JSON.stringify(checks));assert(checks.mound.y>checks.plate.y&&checks.pitcherBox.bottom<=checks.height,JSON.stringify(checks));assert.equal(checks.moundOverlap,0,JSON.stringify(checks));assert.equal(checks.flightPhase,'flight');console.log('PASS telephoto center-field + live HUD',w,h,JSON.stringify({camera:checks.p,fov:checks.fov,zoneWidth:checks.zoneWidth,overlap:checks.overlap,moundOverlap:checks.moundOverlap,pitcherTop:checks.pitcherTop,zoneBottom:checks.zoneBottom,plate:checks.plate,mound:checks.mound}));
  assert(checks.a.x>checks.b.x);assert(Math.abs(checks.back.x+.7)<1e-6&&Math.abs(checks.back.y-.45)<1e-6);assert(Math.abs(checks.back2.x-.7)<1e-6);
  assert.deepEqual(checks.p,checks.stable);assert.equal(checks.attack.view,'play');assert(checks.attack.p[2]>0&&!checks.attack.catcher&&!checks.attack.offset&&!checks.attack.hud);assert.equal(checks.guest.view,'center-field');assert(checks.guest.p[2]<-18.4&&checks.guest.catcher);
  await page.evaluate(()=>{const {renderer:r,game:g,picker}=__v341QA;g.half='top';__v341QA.qaHUD(g);r.render(g,1060);document.querySelector('#pitch-deck').hidden=false;picker.update(g,{show:true,readOnly:false,enabled:true});});
  await page.screenshot({path:'tests/screenshots/v341-center-field-'+w+'.png',timeout:45000});
  await page.evaluate(()=>{const {renderer:r,game:g,picker}=__v341QA;picker.update(g,{show:false,readOnly:false,enabled:false});document.querySelector('#pitch-deck').hidden=true;g.half='bottom';__v341QA.qaHUD(g);r.render(g,1070);});
 }

 // Test every lineup style, both clubs and portrait/landscape.
 const modelCoverage=new Set();
 for(const [w,h] of [[375,667],[800,412]]){
  await page.setViewportSize({width:w,height:h});
  for(let style=0;style<10;style++){
   const q=await page.evaluate(style=>{
    const {renderer:r,game:g,qaLineup}=__v341QA;g.phase='intro';g.field=null;g.pitch=null;g.broadcastCut=null;
    // Use the editor preview for all ten legacy styles, including attack-only layouts.
    g._lineupPreviewStyle=style;
    const plan=NightIntro.plan(g),scene=plan.scenes.find(s=>s.kind==='lineup'),results=[];
    for(const progress of [.06,.18,.31,.44,.56,.68,.81,.94]){
     g.phaseTime=scene.start+progress*(scene.end-scene.start);const ready=qaLineup(g);
     const layer=document.querySelector('#match-intro'),board=layer.querySelector('.nbsl'),names=layer.querySelector('.nbsl-3d-names'),slot=layer.querySelector('.nbsl-model-window'),br=board?.getBoundingClientRect(),mr=layer.querySelector('.mi-content').getBoundingClientRect();
     const cards=board?.querySelectorAll('.nbsl-card,.nbsl-3d-name,.nbsl-fallback-cell')||[],visible=Array.from(cards).filter(n=>getComputedStyle(n).visibility!=='hidden'&&getComputedStyle(n).display!=='none'&&n.getBoundingClientRect().width>0);
     results.push({style:plan.lineupStyle,mode:layer.dataset.lineupMode,ready,contained:!!br&&br.width>0&&br.height>0&&br.top>=mr.top-1&&br.bottom<=mr.bottom+1,rows:visible.length,slot:slot?.getBoundingClientRect().height||0,names:names?.children.length||0,paint:getComputedStyle(layer).backgroundImage,actors:r.players.filter(a=>a.root.visible).length,modelHeight:Number(r.canvas.dataset.lineupModelHeight||0),labelCount:names?.querySelectorAll('.nbsl-current').length||0,tagCount:JSON.parse(r.canvas.dataset.lineupTags||'[]').length,positioned:names?.dataset.positioned,lighting:r.canvas.dataset.lineupLighting,gap:r.canvas.dataset.lineupModelGap,direction:r.canvas.dataset.lineupDirection});
    }
    const layer=document.querySelector('#match-intro');NightStartingLineup.syncModels(layer.querySelector('.mi-content'),'old-frame');
    delete g._lineupPreviewStyle;return {results,stale:layer.dataset.lineupMode};
   },style);
   for(const s of q.results){
    assert.equal(s.style,style);assert(s.contained&&s.rows>0,JSON.stringify({w,h,...s}));
    if(style>=6){assert(s.names>=9&&s.slot>0,JSON.stringify(s));assert(['live','fallback'].includes(s.mode));if(s.ready){assert.equal(s.paint,'none');assert(s.actors>0&&s.actors<=(style===7||style===9?1:2)&&s.mode==='live'&&s.modelHeight>=16&&s.tagCount===s.actors&&s.labelCount===s.actors&&s.positioned==='true'&&s.lighting==='portrait'&&(s.actors===1||Number(s.gap)>=4)&&!!s.direction,JSON.stringify(s));modelCoverage.add(style);}}
    else assert.equal(s.mode,'cards');
   }
   if(style>=6)assert.equal(q.stale,'fallback');
  }
 }
 assert.equal(modelCoverage.size,4,'Real models in every 3D style: '+JSON.stringify([...modelCoverage]));
 console.log('PASS v358 lineup: ten styles, both clubs, portrait/landscape, four model styles and stale-frame fallback');


 // Exercise the actual EDIT menu and preview controls without starting a match.
 await page.evaluate(()=>{__v341QA.qaIntro(null);document.querySelector('#game').hidden=true;document.querySelector('#home').hidden=false;});
 await page.locator('#menu-team-edit').click();
 await page.locator('[data-editor="lineup-preview"]').click();
 await page.waitForFunction(()=>document.querySelector('#lineup-preview-stage > #game-canvas')&&document.querySelector('#lineup-preview-overlay .nbsl'));
 const savedBefore=await page.evaluate(()=>localStorage.getItem('nightball.match'));
 for(const [layout,style] of [['portrait','0'],['portrait','7'],['landscape','6'],['landscape','8'],['portrait','9']]){
  await page.locator('#lp-layout').selectOption(layout);await page.locator('#lp-style').selectOption(style);await page.locator('#lp-side').selectOption('home');
  await page.locator('#lp-seek').evaluate(n=>{n.value='1400';n.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(({layout,style})=>{const stage=document.querySelector('#lineup-preview-stage'),layer=document.querySelector('#lineup-preview-overlay');return stage?.dataset.layout===layout&&document.querySelector('#lp-style').value===style&&layer.querySelector('.nbsl-side')?.textContent==='後攻'&&document.querySelector('#lp-time').textContent.startsWith('1.4');},{layout,style});
  const q=await page.evaluate(()=>({mode:document.querySelector('#lineup-preview-overlay').dataset.lineupMode,height:document.querySelector('#game-canvas').dataset.lineupModelHeight,canvasCount:document.querySelectorAll('#game-canvas').length}));
  assert.equal(q.canvasCount,1);assert(Number(style)<6?q.mode==='cards':['live','fallback'].includes(q.mode),JSON.stringify(q));
  if(style==='7'||style==='6')await page.screenshot({path:'tests/screenshots/v341-v359-preview-'+layout+'.png',timeout:45000});
 }
 await page.locator('[data-preview-action=restart]').click();await page.locator('[data-preview-action=next]').click();assert.equal(await page.locator('#lp-style').inputValue(),'0');
 await page.locator('#modal-content .close-button').click();assert.equal(await page.locator('#stage > #game-canvas').count(),1);assert.equal(await page.locator('[data-editor="lineup-preview"]').count(),1);
 assert.equal(await page.evaluate(()=>localStorage.getItem('nightball.match')),savedBefore);
 await page.locator('#modal-content .close-button').click();await page.evaluate(()=>{document.querySelector('#home').hidden=true;document.querySelector('#game').hidden=false;});
 console.log('PASS v359 edit preview: menu, selection, layout, seek, replay, next, restored canvas, no match save');

 // One actual key shot per opening, across portrait/short/landscape stages.
 for(let program=0;program<10;program++){
  const dims=[[320,568],[375,519],[375,667],[412,800],[800,412]][program%5];
  await page.setViewportSize({width:dims[0],height:dims[1]});
  const result=await page.evaluate(program=>{
   const {renderer:r,game:g}=__v341QA;g.phase='intro';g.field=null;g.pitch=null;g.broadcastCut=null;g.apbcFinal=false;g.npbPostseason=false;
   let i=0;do{g.conditionSeed='intro350-'+program+'-'+i++;}while(NightIntro.plan(g).index!==program&&i<500);
   const plan=NightIntro.plan(g),scene=plan.scenes.find(s=>['entrance','batter','battery','detail','faceoff','huddle','practice','home-pitcher','away-pitcher'].includes(s.kind))||plan.scenes[1];g.phaseTime=(scene.start+scene.end)/2;
   __v341QA.qaIntro(g);r.render(g,6000+program*20);
   const layer=document.querySelector('#match-intro'),content=layer.querySelector('.mi-content'),rect=layer.getBoundingClientRect(),caption=content.firstElementChild?.getBoundingClientRect(),a=r.players.filter(p=>p.root.visible);
   return {program:plan.index,kind:scene.kind,shot:r.canvas.dataset.introShot,ui:layer.dataset.program,expected:plan.id,visible:a.length,finite:r.camera.position.toArray().every(Number.isFinite)&&a.every(p=>p.root.position.toArray().every(Number.isFinite)),contained:!!caption&&caption.left>=rect.left-24&&caption.right<=rect.right+24,button:!layer.querySelector('button').disabled};
  },program);
  assert.equal(result.program,program);assert(result.ui===result.expected&&result.visible>0&&result.finite&&result.contained&&result.button,JSON.stringify(result));
  console.log('PASS v350 opening',JSON.stringify(result));
  if([0,1,3,5,6,7,9].includes(program)){await page.waitForFunction(()=>[...document.querySelector('#match-intro .mi-content').getAnimations({subtree:true})].every(a=>a.playState==='finished'||a.playState==='idle'),{},{timeout:5000});await page.screenshot({path:'tests/screenshots/v341-v350-opening-'+program+'.png',timeout:45000});}
 }
 await page.setViewportSize({width:412,height:800});
 await page.evaluate(()=>{const {renderer:r,game:g}=__v341QA;g.phase='aim';g.half='top';g.userHome=true;__v341QA.qaIntro(null);__v341QA.qaHUD(g);r.render(g,6300);});
 assert.equal(await page.locator('#match-intro').getAttribute('hidden'),'');assert.equal(await page.locator('#game-canvas').getAttribute('data-intro-program'),null);
 for(const [kind,side,base] of [['batter-intro','home',null],['doubleplay','away',null],['steal','home',2],['steal-out','home',3],['big-hit','home',3],['inning-end','away',null],['walkoff-party','home',null],['homer','home',null]]){
  const state=await page.evaluate(({kind,side,base})=>{
   const {renderer:r,game:g}=__v341QA;g.phase='cinematic';g.phaseTime=600;g.broadcastCut={kind,side,base,playerId:g.batter.id,name:g.batter.name,duration:1500,id:kind,level:2,resume:'result'};
   r.frameAvg=16;r.render(g,1600);return {visible:r.players.filter(a=>a.root.visible).length,camera:r.camera.position.toArray(),dof:r.canvas.dataset.cinematicDof,view:r.canvas.dataset.cameraView};
  },{kind,side,base});
  assert(state.visible>0&&state.camera.every(Number.isFinite),kind+': '+JSON.stringify(state));assert(['on','off','fallback'].includes(state.dof));console.log(kind,JSON.stringify(state));
  if(['batter-intro','doubleplay','steal','walkoff-party','homer'].includes(kind))await page.screenshot({path:'tests/screenshots/v341-'+kind+'.png',timeout:45000});
 }
 const hero=await page.evaluate(()=>{const {renderer:r,game:g}=__v341QA;g.phase='board-extension';g.half='bottom';g.phaseTime=3400;g.homeScore=3;g.awayScore=1;g.box[g.lineups.home[0].id]={h:3,rbi:2};g.boardExtension={stage:'final',winner:'home',loser:'away',draw:false};r.render(g,4400);return {view:r.canvas.dataset.cameraView,visible:r.players.filter(a=>a.root.visible).length};});assert.equal(hero.view,'hero-interview');assert(hero.visible>0);
 await page.screenshot({path:'tests/screenshots/v341-hero-interview.png',timeout:45000});
 await page.evaluate(()=>{const {renderer:r,game:g}=__v341QA;g.phase='aim';g.broadcastCut=null;g.boardExtension=null;r.render(g,4800);});assert.equal(await page.locator('#game-canvas').getAttribute('data-cinematic-dof'),'off');
 const restored=await page.evaluate(()=>{const {renderer:r,game:g}=__v341QA;g.broadcastIntro=false;g.half='top';g.userHome=true;g.phase='aim';g.field=null;g.pitch=null;__v341QA.qaHUD(g);r.render(g,4900);const a=r.batter,mesh=a.bat.children[0];mesh.visible=false;a._batPresentation=[mesh];a.bat.visible=false;a.body.scale.set(1,0.3,1);r.render(g,4920);return {bat:a.bat.visible,fragment:mesh.visible,body:a.body.scale.toArray(),view:r.canvas.dataset.cameraView};});assert(restored.bat&&restored.fragment&&restored.body[1]===1&&restored.view==='center-field',JSON.stringify(restored));
 await page.screenshot({path:'tests/screenshots/v341-v349-reset.png',timeout:45000});
 assert.deepEqual(errors,[]);console.log('PASS v349 real renderer: six viewports, stable result HUD, eight cuts, actor reset, no shader/runtime errors');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
