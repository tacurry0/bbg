import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const contactOnly=process.env.BROADCAST_CONTACT_ONLY==='1',root=resolve(fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve(contactOnly?'tests/screenshots/v383-broadcast-contact':'tests/screenshots/v383-broadcast');
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4'};
// This test-only hook is injected by the HTTP fixture and never committed into
// app.js. Home/start/skip/replay/result interactions below use the shipped UI.
const hook=`globalThis.__broadcastQA={get game(){return game;},get review(){return review;},get renderer(){return renderer;},get audio(){return stadiumAudio;},get music(){return ballparkMusic;},get finalState(){return finalResultState;},get gallery(){return resultReplaySession;},toast,showFinalResult,guestResultActions,setLanguage(value){settings.language=value;NightI18n.setLanguage(value);},setQuality(value){settings.graphicsQuality=value;renderer.setGraphicsQuality(value,true);},snapshot(){return JSON.stringify({state:game.snapshot(),records:localStorage.getItem('nightball.records'),save:localStorage.getItem('nightball.match')});},build(){
 const g=game;g.paused=true;review.reset();resetPlayFeedback();g.autoDefense=false;g.autoBatting=false;g.fastForward=false;g.presentationMode='full';g.half='top';g.inning=1;g.totalInnings=1;g.outs=0;g.balls=0;g.strikes=0;g.wind=0;g.weather='clear';g.conditionSeed='replay-contact383';g.park=NightPlayers.parks.find(p=>p.id==='school-district-east');
 const originalRandom=Math.random;__broadcastQA.contactInputs=[];
 try{for(let play=0;play<2;play++){
  let seed=6;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  g.paused=false;g.field=null;g.hit=null;g.pitch=null;g.setPhase('windup');g.createPitch(NightGame.TYPES[0],{x:0,y:0});g.setPhase('windup');g.phaseTime=0;review.capturePitch(g);
  g.time+=300;g.phaseTime=300;review.capturePitch(g);g.setPhase('pitch');g.pitch.progress=0;review.capturePitch(g);g.time+=350;g.phaseTime=350;g.pitch.progress=.65;review.capturePitch(g);g.time+=190;g.phaseTime=540;g.pitch.progress=1;review.capturePitch(g);
  g.attempt({x:g.pitch.targetX,y:g.pitch.targetY},true,-.055,false);
  if(!g.field?.contact3D||!Number.isFinite(g.hit.contactQuality)||!Number.isFinite(g.hit.contactCore)||!g.hit.powerContact)throw Error('actual attempt must produce finite power contact');
  const contact={batter:g.batter.name,quality:g.hit.contactQuality,core:g.hit.contactCore,power:g.hit.powerContact,exitKmh:g.hit.exitKmh,launchAngle:g.hit.launchAngle};review.capture(g);
  for(let n=0;n<1800&&!g.field.resolved;n++){g.update(16);review.capture(g);}
  if(!g.field.resolved||g.field.outcome!=='hr')throw Error('seeded actual attempt did not complete a home run');contact.outcome=g.field.outcome;__broadcastQA.contactInputs.push(contact);review.capture(g,true);review.captureOutcome(g);g.prepare();
 }}finally{Math.random=originalRandom;}
 g.paused=false;g.setPhase('ended');resetPlayFeedback();finish(g);return review.highlights(g);
}};
__broadcastQA.audioEvents=[];__broadcastQA.watchAudio=false;
__broadcastQA.freezeReplay=false;{const recordedFrame=review.frame.bind(review);review.frame=(dt,now)=>recordedFrame(__broadcastQA.freezeReplay?0:dt,now);}
{const play=stadiumAudio.play.bind(stadiumAudio);stadiumAudio.play=(name,detail)=>{if(__broadcastQA.watchAudio&&name!=='tap')__broadcastQA.audioEvents.push('effect:'+name);return play(name,detail);};const startMusic=ballparkMusic.start.bind(ballparkMusic);ballparkMusic.start=(...args)=>{if(__broadcastQA.watchAudio)__broadcastQA.audioEvents.push('music:'+args[0]);return startMusic(...args);};}`;
const server=createServer(async(req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://local').pathname).replace(/^\/bbg\//,'/'),f=resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!f.startsWith(root+sep)){res.writeHead(403).end();return;}
 try{let body=await readFile(f);if(f===resolve(root,'app.js'))body=body.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;'+hook);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const errors=[],metrics={};
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await context.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({matchTeam:'owls',matchOpponent:'foxes',matchUserHome:true,park:'school-district-east',innings:1,presentationMode:'full',graphicsQuality:'low',stadiumDJ:false,tts:false,sound:true,crowdVolume:20,reduceMotion:true})));
 const page=await context.newPage();page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.stack||e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/bbg/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__broadcastQA);
 metrics.homeAudioRequests=await page.evaluate(()=>performance.getEntriesByType('resource').filter(x=>/\/audio\//.test(x.name)).length);assert.equal(metrics.homeAudioRequests,0);
 await page.locator('[data-mode="match"]').click();await page.locator('[data-action="ui-match-start"]').click();
 await page.waitForFunction(()=>__broadcastQA.game&&!__broadcastQA.game.startBlocked&&__broadcastQA.game.phase==='intro');
 await page.touchscreen.tap(150,250);assert.equal(await page.evaluate(()=>__broadcastQA.game.phase),'intro','background tap does not skip lineup');
 await page.locator('#match-intro button').click();await page.waitForFunction(()=>__broadcastQA.game.phase!=='intro');
 metrics.audioUnlocked=await page.evaluate(()=>__broadcastQA.audio.context?.state);assert.equal(metrics.audioUnlocked,'running');
 await page.locator('#pause').click();assert(await page.evaluate(()=>__broadcastQA.game.paused));await page.locator('.primary-button[data-action="close"]').click();await page.waitForFunction(()=>!__broadcastQA.game.paused);
 await page.locator('#settings').click();await page.locator('[data-settings-section="sound"]').click();await page.locator('[data-toggle="sound"]').click();await page.waitForFunction(()=>!__broadcastQA.audio.scene.enabled);await page.locator('[data-toggle="sound"]').click();await page.waitForFunction(()=>__broadcastQA.audio.scene.enabled);await page.locator('.primary-button[data-action="close"]').click();await page.waitForFunction(()=>!__broadcastQA.game.paused);
 const clips=await page.evaluate(()=>__broadcastQA.build());assert.equal(clips.length,2);metrics.clips=clips;metrics.contactInputs=await page.evaluate(()=>__broadcastQA.contactInputs);
 metrics.archive=await page.evaluate(()=>({bytes:__broadcastQA.review.bytes,frames:__broadcastQA.review.library.reduce((n,c)=>n+(c.frames?.length||0)+(c.leadIn?.samples.length||0),0)}));
 await page.locator('.replay-gallery').waitFor();await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:resolve(out,'result-highlights-ja-390.png')});
 await page.locator('[data-final-tab="away"]').click();await page.evaluate(()=>document.querySelector('#modal-content').scrollTop=100);
 const before=await page.evaluate(()=>__broadcastQA.snapshot());
 await page.evaluate(()=>{__broadcastQA.watchAudio=true;__broadcastQA.audioEvents=[];});
 await page.locator('[data-highlight="all"]').click();await page.locator('#result-replay-controls').waitFor();
 assert(await page.locator('#ibb').isHidden());assert(await page.locator('#pause').isHidden());
 const saved=await page.evaluate(()=>({tab:__broadcastQA.gallery.tab,scroll:__broadcastQA.gallery.scroll}));
 await page.waitForFunction(()=>__broadcastQA.review.playback?.projected.phase==='pitch');await page.screenshot({path:resolve(out,'highlight-pitch-ja-390.png')});
 await page.waitForFunction(()=>__broadcastQA.review.playback?.projected.phase==='field');await page.screenshot({path:resolve(out,'highlight-field-ja-390.png')});
 await page.locator('[data-highlight-view]').selectOption('outfield');await page.waitForFunction(()=>__broadcastQA.review.playback?.view==='outfield');
 await page.evaluate(()=>{__broadcastQA.freezeReplay=true;});metrics.cameraAngles=[];
 for(const angle of contactOnly?['contact']:['pitcher','catcher','batter','contact','overhead']){
  await page.locator('[data-highlight-view]').selectOption(angle);
  const value=await page.evaluate(angle=>{
   const {review,renderer}=__broadcastQA,p=review.playback;
   p.clock=angle==='overhead'?p.leadDuration+.32:angle==='contact'?p.leadDuration+.04:Math.min(p.leadDuration-.05,.64);p.index=0;p.pitchIndex=0;
   const state=review.frame(0);renderer.render(state.game,state.time);
   return {angle,applied:renderer.canvas.dataset.replayAngle,phase:state.game.phase,position:renderer.camera.position.toArray(),fov:renderer.camera.fov,lighting:state.game.replayLighting};
  },angle);
  assert.equal(value.applied,angle,angle+' is actually selected by the renderer');assert(value.position.every(Number.isFinite));assert(Number.isFinite(value.fov));metrics.cameraAngles.push(value);
  await page.screenshot({path:resolve(out,`highlight-angle-${angle}-ja-390.png`)});
  if(angle==='contact'){
   metrics.contactFrames=[];
   const variants=contactOnly?[1,2].flatMap(dpr=>['low','standard','high','ultra'].map(quality=>({dpr,quality}))):[{dpr:1,quality:'low'}],cdp=contactOnly?await context.newCDPSession(page):null;
   for(const {dpr,quality} of variants){
    if(contactOnly){await cdp.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:dpr,mobile:true});await page.evaluate(quality=>__broadcastQA.setQuality(quality),quality);}
   for(const ms of [0,40]){
    const frame=await page.evaluate(async ms=>{
     const T=await import('./vendor/three.module.min.js'),{review,renderer}=__broadcastQA,p=review.playback;p.clock=p.leadDuration+ms/1000;p.index=0;p.pitchIndex=0;
     const state=review.frame(0);renderer.render(state.game,state.time);renderer.scene.updateMatrixWorld(true);
     const actor=renderer.batter,point=state.game.field.contact3D.point,camera=renderer.camera,rect=renderer.canvas.getBoundingClientRect();
     const pixel=world=>{const q=world.clone().project(camera);return [rect.left+(q.x+1)*rect.width/2,rect.top+(1-q.y)*rect.height/2];},world=point=>actor.bat.localToWorld(new T.Vector3(...point));
     const grip=world([0,0,0]),barrel=world([0,.42,0]),tip=world([0,1,0]),ball=renderer.ball.getWorldPosition(new T.Vector3()),contact=renderer.scene.localToWorld(new T.Vector3(point.x,point.y,point.z));
     const a=pixel(grip),b=pixel(tip),ys=[],vertex=new T.Vector3();
     actor.root.traverseVisible(mesh=>{const positions=mesh.isMesh&&mesh.geometry?.attributes.position;if(!positions)return;for(let i=0;i<positions.count;i++)ys.push(pixel(vertex.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld))[1]);});
     const segment=tip.clone().sub(barrel),nearest=barrel.clone().addScaledVector(segment,Math.max(0,Math.min(1,contact.clone().sub(barrel).dot(segment)/segment.lengthSq()))),meshes=[];actor.bat.traverseVisible(m=>{if(m.isMesh)meshes.push(m);});
     const leather=renderer.ball.children.find(mesh=>mesh.geometry?.type==='SphereGeometry'),radius=leather.geometry.parameters.radius*leather.getWorldScale(new T.Vector3()).toArray().reduce((max,n)=>Math.max(max,Math.abs(n)),0),tri=new T.Triangle(),closest=new T.Vector3(),normal=new T.Vector3();let surfaceDistance=Infinity,signedDistance=Infinity;
     for(const mesh of meshes){const geometry=mesh.geometry,positions=geometry.attributes.position,indices=geometry.index,count=indices?.count||positions.count;for(let i=0;i<count;i+=3){for(const [target,j] of [[tri.a,0],[tri.b,1],[tri.c,2]])target.fromBufferAttribute(positions,indices?indices.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld);tri.closestPointToPoint(ball,closest);const distance=ball.distanceTo(closest);if(distance<surfaceDistance){surfaceDistance=distance;tri.getNormal(normal);if(mesh.matrixWorld.determinant()<0)normal.negate();signedDistance=distance*Math.sign(ball.clone().sub(closest).dot(normal));}}}
     return {ms,phase:state.game.phase,elapsed:state.game.field.elapsed,applied:renderer.canvas.dataset.replayAngle,rootVisible:actor.root.visible,batVisible:actor.bat.visible,batMeshes:meshes.length,ballVisible:renderer.ball.visible,power:state.game.hit.powerContact,quality:state.game.hit.contactQuality,core:state.game.hit.contactCore,devicePixelRatio,graphics:renderer.canvas.dataset.graphicsQuality,ratio:renderer.graphicsRatio,projectedBatPixels:Math.hypot(a[0]-b[0],a[1]-b[1]),projectedBatterHeight:Math.max(...ys)-Math.min(...ys),contactAxisGap:contact.distanceTo(nearest),ballRadius:radius,ballBatSurfaceGap:signedDistance-radius,officialBallContactGap:ball.distanceTo(contact),gripPixel:a,tipPixel:b,ballPixel:pixel(ball),fov:camera.fov};
    },ms);
    assert.equal(frame.phase,'field');assert.equal(frame.applied,'contact');assert.equal(frame.devicePixelRatio,dpr);assert.equal(frame.graphics,quality);assert(frame.rootVisible&&frame.batVisible&&frame.batMeshes>0&&frame.ballVisible);assert(frame.power&&Number.isFinite(frame.quality)&&Number.isFinite(frame.core));assert(frame.projectedBatPixels>65,'bat has a readable projected length');assert(frame.projectedBatterHeight>160,'contact camera frames the actual batter at a readable scale');if(ms===0){assert(Math.abs(frame.ballBatSurfaceGap)<.025,'official ball meets the actual bat surface');assert(frame.officialBallContactGap<.002);}else assert(frame.ballBatSurfaceGap>0,'the actual ball has left the bat surface at 40 ms');
    metrics.contactFrames.push(frame);const shot=resolve(out,`highlight-contact-${ms}ms-${quality}-dpr${dpr}-ja-390.png`);
    // Playwright's screenshot restores its context DPR. Capture directly
    // while this diagnostic deliberately exercises a live DPR change.
    if(cdp){const capture=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(shot,Buffer.from(capture.data,'base64'));}else await page.screenshot({path:shot});
   }
   }
   if(contactOnly){await cdp.send('Emulation.clearDeviceMetricsOverride');await cdp.detach();await page.setViewportSize({width:390,height:844});await page.evaluate(()=>__broadcastQA.setQuality('low'));}
  }
 }
 if(contactOnly){
  await page.locator('[data-highlight-end]').click();assert.equal(await page.evaluate(()=>__broadcastQA.snapshot()),before,'contact playback preserves scores, records and saves');assert.deepEqual(errors,[]);
  metrics.mochiFinish=await page.evaluate(async()=>{
   const {renderer}=__broadcastQA,club=structuredClone(NightTeams.get('custom-team-mochinyami'));club.batters[0].no='—';
   const g=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:1,park:'school-district-east',weather:'clear',wind:0,presentationMode:'fast',conditionSeed:'mochi-number-finish383'});g.half='bottom';g.homeScore=1;g.awayScore=0;g.finish();for(let i=0;i<60&&g.phase!=='ended';i++)g.update(100);
   await renderer.prepareMatch(g);const snapshot=JSON.stringify(g.snapshot()),reduced=nightSettings.reduceMotion;let actors;
   try{nightSettings.reduceMotion=false;renderer.render(g,g.time+230);renderer.scene.updateMatrixWorld(true);actors=renderer.players.filter(a=>a.root.visible).map(a=>{const values=[];a.root.traverseVisible(node=>{values.push(...node.position.toArray(),...node.quaternion.toArray(),...node.scale.toArray(),...node.matrixWorld.elements);});return {role:a.role,team:a.team,no:a.no,mochi:!!a.isMochi,root:a.root.position.toArray(),finite:values.every(Number.isFinite)};});}finally{nightSettings.reduceMotion=reduced;}
   return {phase:g.phase,score:[g.homeScore,g.awayScore],number:g.lineups.home[0].no,unchanged:JSON.stringify(g.snapshot())===snapshot,actors};
  });
  assert.equal(metrics.mochiFinish.phase,'ended');assert.equal(metrics.mochiFinish.number,'—');assert(metrics.mochiFinish.unchanged);assert(metrics.mochiFinish.actors.length&&metrics.mochiFinish.actors.every(a=>a.finite));assert(metrics.mochiFinish.actors.some(a=>a.team==='home'&&a.mochi&&a.no==='—'),'the winning nonnumeric-number Mochi is actually rendered');assert.equal(await page.evaluate(()=>__broadcastQA.snapshot()),before);assert.deepEqual(errors,[]);
  metrics.browser=await browser.version();metrics.scope='Focused actual-attempt contact geometry and image rerun plus one actual Mochi ended-match render with a nonnumeric jersey number; other full-browser evidence remains in v383-broadcast.';await writeFile(resolve(out,'metrics.json'),JSON.stringify(metrics,null,2));console.log('PASS v383 focused contact: actual attempt and recorder, 0/40 ms official sphere and bat surface, four qualities and two DPRs, visible full bat and batter, immutable official result, finite Mochi victory with legal nonnumeric jersey number. '+JSON.stringify(metrics.contactFrames));
 }else{
 assert.equal(new Set(metrics.cameraAngles.map(value=>value.position.map(n=>n.toFixed(1)).join('/'))).size,5,'selected angles are visibly different camera positions');
 await page.evaluate(()=>{__broadcastQA.freezeReplay=false;});
 await page.locator('[data-highlight-next]').click();assert.equal(await page.evaluate(()=>__broadcastQA.gallery.index),1);
 await page.locator('[data-highlight-end]').click();await page.locator('[data-final-tab="away"].active').waitFor();
 assert.equal(await page.evaluate(()=>__broadcastQA.snapshot()),before,'scores, records and saves unchanged after playlist');assert.equal(await page.evaluate(()=>document.querySelector('#modal-content').scrollTop),saved.scroll);
 await page.locator('.replay-gallery-row').first().click();await page.locator('[data-highlight-end]').click();assert.equal(await page.evaluate(()=>__broadcastQA.snapshot()),before,'same clip can be replayed again');
 assert.deepEqual(await page.evaluate(()=>{__broadcastQA.watchAudio=false;return __broadcastQA.audioEvents;}),[],'replays never emit effects or new music/voice requests');
 const footer=()=>page.evaluate(()=>{
  const toast=document.querySelector('#toast'),t=toast.getBoundingClientRect();
  return [...document.querySelectorAll('.ui-action-dock button')].map(button=>{
   const r=button.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(button);const text=range.getBoundingClientRect(),style=getComputedStyle(button),points=[[r.left+r.width/2,r.top+r.height/2],[r.left+12,r.top+12],[r.right-12,r.top+12],[r.left+12,r.bottom-12],[r.right-12,r.bottom-12]];
   return {action:button.dataset.action,label:button.textContent.trim(),height:r.height,width:r.width,top:r.top,bottom:r.bottom,inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,textFits:text.width>0&&text.height>0&&text.left>=r.left&&text.right<=r.right&&text.top>=r.top&&text.bottom<=r.bottom,fontSize:parseFloat(style.fontSize),visible:style.visibility==='visible'&&style.display!=='none'&&Number(style.opacity)>0,hits:points.map(([x,y])=>button.contains(document.elementFromPoint(x,y))),toastOverlap:toast.classList.contains('show')?Math.max(0,Math.min(r.right,t.right)-Math.max(r.left,t.left))*Math.max(0,Math.min(r.bottom,t.bottom)-Math.max(r.top,t.top)):0};
  });
 });
 const assertFooter=rows=>{assert(rows.length);for(const row of rows){assert(row.label);assert(row.height>=44&&row.width>=44);assert(row.inside&&row.textFits&&row.visible&&row.fontSize>=11);assert(row.hits.every(Boolean),row.action+' remains a real hit target');}};
 metrics.resultLocales=[];
 for(const [language,width,height] of [['ja',390,844],['ja',960,540],['zh-TW',320,568],['ko',800,412]]){
  await page.setViewportSize({width,height});await page.evaluate(language=>{__broadcastQA.setLanguage(language);document.querySelector('[data-final-tab="summary"]').click();document.querySelector('.replay-gallery').scrollIntoView({block:'start'});},language);await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#toast')).opacity)<.01);
  const copy=await page.evaluate(()=>({heading:document.querySelector('.match-turning-point small').textContent,story:document.querySelector('.match-turning-point strong').textContent,hits:document.querySelector('.scoreline-table thead th:last-child').textContent,gallery:document.querySelector('.replay-gallery-heading h3').textContent,all:document.querySelector('[data-highlight="all"]').textContent}));
  const expected=language==='zh-TW'?['比賽走勢','1局上 味全龍攻下2分','安打','精彩回放','連續播放']:language==='ko'?['경기 흐름','1회 초 웨이취안 드래곤스 2득점','안타','하이라이트','연속 재생']:['試合の流れ','1回表 味全ドラゴンズが2得点','安打','ハイライト','続けて再生'];
  assert.deepEqual(Object.values(copy),expected,'report copy has complete '+language+' sentences and contextual hit label');
  const buttons=await footer();assertFooter(buttons);metrics.resultLocales.push({language,width,height,...copy,buttons});
  await page.screenshot({path:resolve(out,`result-highlights-${language}-${width}.png`)});
  const boxes=await page.locator('.replay-gallery-row').evaluateAll(rows=>rows.map(row=>{const b=row.getBoundingClientRect();return {left:b.left,right:b.right,width:innerWidth,h:b.height};}));assert(boxes.every(b=>b.left>=-1&&b.right<=b.width+1&&b.h>=44));
  await page.locator('.match-turning-point').evaluate(el=>el.scrollIntoView({block:'center'}));await page.screenshot({path:resolve(out,`result-story-${language}-${width}.png`)});
  if(language==='ja'&&width===960){
   await page.evaluate(()=>{const g=__broadcastQA.game;document.querySelector('.ui-action-dock').outerHTML=__broadcastQA.guestResultActions({mySide:'home',homeClub:g.teams.home.id,awayClub:g.teams.away.id});__broadcastQA.toast('実績解除: オンライン初勝利');});
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('#toast')).opacity>.9);metrics.guestFooterDuringToast=await footer();assertFooter(metrics.guestFooterDuringToast);
   await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#toast')).opacity)<.01);metrics.guestFooterAfterToast=await footer();assertFooter(metrics.guestFooterAfterToast);assert.equal(metrics.guestFooterAfterToast[0].label,'ホームへ戻る');assert.equal(metrics.guestFooterAfterToast[0].toastOverlap,0);assert.equal(metrics.guestFooterAfterToast[0].height,metrics.guestFooterDuringToast[0].height);
   await page.screenshot({path:resolve(out,'result-guest-footer-ja-960.png')});await page.evaluate(()=>__broadcastQA.showFinalResult());
  }
  await page.locator('.replay-gallery-row').first().click();await page.locator('#result-replay-controls').waitFor();
  const replayCopy=await page.evaluate(()=>({view:document.querySelector('.result-replay-actions label span').textContent,next:document.querySelector('[data-highlight-next]').textContent,end:document.querySelector('[data-highlight-end]').textContent,contact:document.querySelector('[data-highlight-view] option[value="contact"]').textContent}));
  assert.deepEqual(Object.values(replayCopy),language==='zh-TW'?['視角','下一段','結束','球棒觸球']:language==='ko'?['시점','다음','종료','배트 접촉']:['視点','次へ','終了','バット接触']);
  await page.locator('[data-highlight-end]').click();
 }
 // Offline rendering uses the shipped recording files and real Web Audio
 // nodes. It verifies numerical headroom; it is not a device listening test.
 metrics.offlineMix=await page.evaluate(async()=>{
  const source=await fetch(document.querySelector('script[type="module"][src*="app.js"]').src).then(r=>r.text()),url=source.match(/from ['"](\.\/music\.js\?v=\d+)['"]/)[1],{BallparkMusic,musicSettings}=await import(url);
  async function render(muted){
   const c=new OfflineAudioContext(2,44100*3,44100),a=new NightAudio();a.context=c;a.master=c.createGain();a.effects=c.createGain();a.crowd=c.createGain();a.compressor=c.createDynamicsCompressor();a.compressor.threshold.value=-15;a.compressor.knee.value=12;a.compressor.ratio.value=4;a.compressor.attack.value=.003;a.compressor.release.value=.16;a.effects.connect(a.master);a.crowd.connect(a.master);a.master.connect(a.compressor);a.compressor.connect(c.destination);a.master.gain.value=muted?0:.82*.78;a.scene={enabled:true,active:true,volume:78,crowd:0};await a.preload(['bat-1','bat-2','mitt-1','mitt-2']);a.play('perfect',{contactType:'sweet',ballPan:.45});a.play('catch',{catchKmh:150,ballPan:-.35});
   const m=new BallparkMusic(a,{});m.settings=musicSettings({cheer:35,results:40,overlap:25});m.enabled=true;m.pageActive=true;m.characterVolume=80;m.characterEnabled=true;
   await Promise.all([m.start('voice:1','preset:miichan-hit'),m.start('voice:2','preset:momonga-run'),m.start('home','preset:clap',true),m.start('result:home:hit','preset:stadium',false,null,'hit')]);
   if(Object.keys(m.slots).length!==4)throw Error('all four simultaneous music/voice sources must be present');
   const buffer=await c.startRendering(),channels=[];let peak=0;
   for(let n=0;n<2;n++){const data=buffer.getChannelData(n);let energy=0,clipped=0;for(const x of data){peak=Math.max(peak,Math.abs(x));energy+=x*x;if(Math.abs(x)>=.999)clipped++;}channels.push({rms:Math.sqrt(energy/data.length),clipped});}return {peak,channels};
  }
  return {audible:await render(false),muted:await render(true)};
 });
 assert(metrics.offlineMix.audible.peak>.01);assert(metrics.offlineMix.audible.peak<1);assert(metrics.offlineMix.audible.channels.every(x=>x.rms>0&&x.clipped===0));assert.equal(metrics.offlineMix.muted.peak,0);
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>globalThis.__previousGame=__broadcastQA.game);await page.locator('[data-action="restart"]').click();await page.waitForFunction(()=>__broadcastQA.game!==__previousGame&&!__broadcastQA.game.startBlocked);assert.equal(await page.evaluate(()=>__broadcastQA.review.library.length),0,'rematch discards previous players and clips');
 await page.locator('#match-intro button').click();await page.waitForFunction(()=>__broadcastQA.game.phase!=='intro');await page.locator('#pause').click();await page.locator('[data-action="leave"]').click();await page.waitForFunction(()=>__broadcastQA.game===null&&__broadcastQA.music.game===null);assert.equal(await page.evaluate(()=>__broadcastQA.review.library.length),0,'home discards clips');
 assert.deepEqual(errors,[]);metrics.browser=await browser.version();metrics.renderer=await page.evaluate(()=>document.querySelector('#game-canvas').dataset.graphics);await writeFile(resolve(out,'metrics.json'),JSON.stringify(metrics,null,2));
 console.log('PASS v383 browser: normal UI start/skip/pause/mute, activated audio, recorded pitch/field playlist, return tab/scroll, repeat replay without new audio, rematch/home cleanup, 3 languages, /bbg/ path, real offline mix and master mute. '+JSON.stringify(metrics.offlineMix));
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
