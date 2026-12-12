// Real shipped renderer/materials. Only this test HTTP response exposes the
// fixture; actor geometry and official contact descriptors are never replaced.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),{fixtures}=require('./helpers/action-fixtures-v383.cjs');
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve(process.env.PLAYER_PRESENTATION_OUT||'work/player-presentation-browser-v383');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const server=createServer(async(req,res)=>{const f=resolve(root,'.'+(new URL(req.url,'http://local').pathname==='/'?'/index.html':new URL(req.url,'http://local').pathname));if(!f.startsWith(root+sep))return res.writeHead(403).end();try{let b=await readFile(f);if(f.endsWith('/app.js'))b=Buffer.from(b.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__playerPresentationQA={renderer,settings};'));res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const report={environment:'Chromium software WebGL, 960×540 DPR 1',limits:'Representative R/L human batting and pitching poses, actual jammed contact and recorded human dive/slide; six-family and all-form coverage is numeric in player-presentation-v383.cjs. Close inspection moves only the camera after the full renderer has posed the actors. No physical-device claim.',cases:[],replay:[],captures:[],errors:[]};let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browser=await browser.version();
 const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'});page.setDefaultTimeout(90000);page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|THREE|GL_INVALID/i.test(m.text()))report.errors.push(m.text());});
 await page.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,tts:false,graphicsQuality:'standard',reduceMotion:false,gameLighting:'day'})));
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load',timeout:90000});await page.waitForFunction(()=>globalThis.__playerPresentationQA);
 await page.addStyleTag({content:'#home,#modal,.stadium-hud,#live-cut,body>header{display:none!important} #game{display:block!important} #stage{position:fixed!important;inset:0!important;width:960px!important;height:540px!important;max-height:none!important;margin:0!important;border:0!important} #stage>:not(#game-canvas){visibility:hidden!important} #game-canvas{width:960px!important;height:540px!important;display:block!important;position:absolute!important;inset:0!important}'});
 await page.evaluate(async()=>{
  const q=__playerPresentationQA;q.T=await import('/vendor/three.module.min.js');q.foundation=await import('/visual-foundation.js?v=383');q.PlayReview=(await import('/play-review.js?v=383')).PlayReview;
  document.querySelector('#game').hidden=false;await q.renderer.uniformReady;q.renderer.resize();
  q.seeded=seed=>{let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};};
  q.simulate=(seed,fn)=>{const old=Math.random;Math.random=q.seeded(seed);try{return fn();}finally{Math.random=old;}};
  q.make=()=>q.simulate(383831,()=>new NightGame('match','standard',()=>{},{qualityMatch:true,userHome:true,homeTeamId:'owls',awayTeamId:'foxes',innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'presentation383',manualRunning:false}));
  q.inspect=(g,actor,close=false)=>{
   const r=q.renderer,T=q.T;r.scene.updateMatrixWorld(true);const center=actor.root.getWorldPosition(new T.Vector3());
   const side=actor.role==='pitcher'?(actor.body.rotation.z>0?-1:1):1;
   r.camera.clearViewOffset();if(close==='waist'){r.camera.position.copy(actor.body.localToWorld(new T.Vector3(side*.85,.72,1.65)));r.camera.lookAt(actor.body.localToWorld(new T.Vector3(0,.63,0)));r.camera.fov=37;}
   else if(close){r.camera.position.copy(actor.head.localToWorld(new T.Vector3(.10,.01,2.35)));r.camera.lookAt(actor.head.getWorldPosition(new T.Vector3()));r.camera.fov=28;}
   else{r.camera.position.copy(actor.root.localToWorld(new T.Vector3(side*1.25,1.18,3.25)));r.camera.lookAt(center.x,center.y+1.38,center.z);r.camera.fov=40;}
   r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);r.renderScene(g);
   const axis=new T.Vector3(0,1,0).applyQuaternion(actor.bat.quaternion),front=actor.batHand==='L'?1:0,grips=actor.hands.map(h=>h.position.clone().sub(actor.bat.position).dot(axis));
   let finite=true;actor.root.traverseVisible(p=>{if(![...p.position.toArray(),...p.quaternion.toArray(),...p.scale.toArray()].every(Number.isFinite))finite=false;});
   const visible=[];actor.root.traverseVisible(m=>{if(m.isMesh)visible.push(m);});const seen=(part,local=new T.Vector3())=>{const point=part.localToWorld(local),direction=point.sub(r.camera.position).normalize(),ray=new T.Raycaster(r.camera.position,direction);return ray.intersectObjects(visible,false)[0]?.object===part;};
   const opaqueFold=actor.compressionFolds.reduce((a,b)=>a.material.opacity>b.material.opacity?a:b),positions=opaqueFold.geometry.attributes.position,foldCenter=new T.Vector3().fromBufferAttribute(positions,10).add(new T.Vector3().fromBufferAttribute(positions,11)).multiplyScalar(.5);
   return {role:actor.role,visible:actor.root.visible,finite,hand:actor.batHand,front,bunt:actor.bunting,grips,hip:actor.body.rotation.y+actor.pelvis.rotation.y,chest:actor.body.rotation.y,relativeHip:actor.pelvis.rotation.y,bend:actor.body.rotation.z,folds:actor.compressionFolds.map(f=>({side:f.userData.side,visible:f.visible,opacity:f.material.opacity})),compressedFoldUnoccluded:opaqueFold.visible&&seen(opaqueFold,foldCenter),brows:actor.brows.map(b=>({rotation:b.rotation.z,y:b.position.y,unoccluded:seen(b)})),mouth:{scale:actor.mouth.scale.y,y:actor.mouth.position.y},graphics:r.canvas.dataset.graphics};
  };
  q.game=q.make();q.game.phase='aim';q.game.broadcastIntro=false;q.game.phaseTime=0;q.game.time=0;q.game.swingAge=1000;await q.renderer.prepareMatch(q.game);
 });
 const snap=async name=>{await page.locator('#game-canvas').screenshot({path:resolve(out,name+'.png'),timeout:90000});report.captures.push(name+'.png');};
 for(const hand of ['R','L'])for(const bunt of [false,true]){
  const sample=await page.evaluate(({hand,bunt})=>{const q=__playerPresentationQA,g=q.game,r=q.renderer;g.half='bottom';g.batter.hand=hand;g.bunt=bunt;const before=JSON.stringify(g.snapshot());r.render(g,0);return {...q.inspect(g,r.batter),officialUnchanged:JSON.stringify(g.snapshot())===before};},{hand,bunt});
  assert(sample.visible&&sample.finite&&sample.officialUnchanged);assert(Math.abs(sample.grips[sample.front]-(bunt?.185:.015))<.002);assert(Math.abs(sample.grips[1-sample.front]+.135)<.002);report.cases.push({name:(bunt?'bunt':'normal')+'-'+hand,...sample});await snap((bunt?'bunt':'normal')+'-'+hand);
  if(bunt&&hand==='R'){const focused=await page.evaluate(()=>{const q=__playerPresentationQA;return q.inspect(q.game,q.renderer.batter,true);});assert(focused.brows.every(b=>b.unoccluded),'both focused brows must be visible below the human helmet');report.cases.push({name:'face-bunt-focus',...focused});await snap('face-bunt-focus');}
 }
 for(const hand of ['R','L']){
  const sample=await page.evaluate(hand=>{const q=__playerPresentationQA,r=q.renderer,g=q.make();g.half='bottom';g.pitcher.hand=hand;g.pitcher.pitchingForm='sidearm';q.simulate(6,()=>g.createPitch({id:'fast'},{x:0,y:0}));g.phase='windup';g.phaseTime=g.pitch.windupMs*.75;g.time=g.phaseTime;g.broadcastIntro=false;q.game=g;const before=JSON.stringify(g.snapshot());r.render(g,g.time);return {...q.inspect(g,r.pitcher),throwHand:r.pitcher.throwHand,form:r.pitcher.pitchForm,officialUnchanged:before===JSON.stringify(g.snapshot())};},hand);
  assert(sample.visible&&sample.finite&&sample.officialUnchanged);assert.equal(sample.throwHand,hand);assert.equal(sample.form,'sidearm');assert(Math.abs(sample.relativeHip)>.02);assert(sample.folds.some(f=>f.visible&&f.opacity>0));report.cases.push({name:'windup-'+hand,...sample});await snap('windup-hips-folds-'+hand);
  const waist=await page.evaluate(()=>{const q=__playerPresentationQA;return q.inspect(q.game,q.renderer.pitcher,'waist');});assert(waist.compressedFoldUnoccluded,'compressed waist folds must be visible on the actual loaded jersey');report.cases.push({name:'waist-'+hand,...waist});await snap('waist-compression-'+hand);
 }
 const momonga=await page.evaluate(async()=>{const q=__playerPresentationQA,r=q.renderer,club=NightTeams.get('custom-team-momonga'),g=q.simulate(383831,()=>new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'presentation383/momonga'}));g.phase='aim';g.half='bottom';g.batter.hand='R';g.bunt=true;g.swingAge=1000;g.phaseTime=0;g.time=0;g.broadcastIntro=false;q.game=g;await r.prepareMatch(g);const before=JSON.stringify(g.snapshot());r.render(g,0);return {...q.inspect(g,r.batter),momonga:r.batter.isMomonga,officialUnchanged:before===JSON.stringify(g.snapshot())};});
 assert(momonga.visible&&momonga.momonga&&momonga.finite&&momonga.officialUnchanged);assert(Math.abs(momonga.grips[momonga.front]-.115)<.002&&Math.abs(momonga.grips[1-momonga.front]+.095)<.002);report.cases.push({name:'momonga-bunt-R',...momonga});await snap('momonga-bunt-R');
 // Create the facial impact through the actual contact classifier. The visual
 // swing descriptor intentionally does not expose a `kind` property.
 const jammed=await page.evaluate(()=>{const q=__playerPresentationQA,r=q.renderer,g=q.make();g.half='bottom';g.batter.hand='R';q.simulate(6,()=>{g.createPitch({id:'fast'},{x:-.8,y:0});g.phase='pitch';g.pitch.progress=1;g.battingAssist=false;g.attempt({x:g.pitch.targetX-.6,y:g.pitch.targetY},false,-.1,false);});if(!g.field?.contact3D)throw Error('real contact missing');q.game=g;const before=JSON.stringify(g.snapshot());r.render(g,g.time);return {...q.inspect(g,r.batter,true),contactKind:NightPlayFeel.contactKind(g.hit),quality:g.hit.contactQuality,officialUnchanged:before===JSON.stringify(g.snapshot())};});
 report.cases.push({name:'actual-jammed-face',...jammed});await snap('face-actual-jammed');assert.equal(jammed.contactKind,'jammed');assert(jammed.mouth.scale<.75&&Number.isFinite(jammed.quality)&&jammed.officialUnchanged);assert(jammed.brows.every(b=>b.unoccluded));
 const reset=await page.evaluate(()=>{const q=__playerPresentationQA,r=q.renderer,g=q.make();g.phase='aim';g.phaseTime=0;g.time=0;g.broadcastIntro=false;g.swingAge=1000;g.bunt=false;q.game=g;const before=JSON.stringify(g.snapshot());r.render(g,0);return {...q.inspect(g,r.batter,true),officialUnchanged:before===JSON.stringify(g.snapshot())};});
 assert(reset.officialUnchanged&&reset.mouth.scale===1&&reset.mouth.y===0);assert(reset.brows.every((b,i)=>Math.abs(b.rotation-(i?-.08:.08))<1e-9&&b.unoccluded));report.cases.push({name:'face-reset',...reset});await snap('face-reset');
 // Reuse recorded natural actions, including a seek back to the same frame.
 for(const config of fixtures.filter(f=>f.family==='human'&&['slide','dive'].includes(f.kind))){
  const setup=await page.evaluate(async config=>{
   const q=__playerPresentationQA,r=q.renderer,random=q.seeded(config.seed),simulate=fn=>{const old=Math.random;Math.random=random;try{return fn();}finally{Math.random=old;}};
   const club=NightTeams.get(config.clubId),g=simulate(()=>new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:3,park:'night',weather:'clear',wind:0,conditionSeed:'action383/'+config.seed,manualRunning:false}));g.half='bottom';g.seedRunners(3,0);simulate(()=>g.startField(config.speed,config.launch,config.spray,false));const field=g.field,review=new q.PlayReview();review.capture(g);let subject;
   for(let i=0;i<1500&&g.field===field;i++){
    simulate(()=>g.update(1000/60));if(g.field!==field)break;review.capture(g);
    if(!subject){const i=config.kind==='slide'?field.runners.findIndex(a=>a.slide&&!a.slide.returning):field.fielders.findIndex(a=>a.action?.type==='dive');if(i>=0)subject={role:config.kind==='slide'?'runner':'fielder',index:i,at:config.kind==='slide'?field.runners[i].slide.time:field.fielders[i].action.time};}
    if(subject&&field.elapsed-subject.at>=.35)break;
    if(subject&&g.phase==='result')break;
   }
   if(!subject)throw Error('natural recorded action missing');review.capture(g,true);if(!review.saveCurrentPlay(g)||!review.open(g,'infield',{leadIn:false}))throw Error('recorded action cannot open');
   q.action={g,review,subject};await r.prepareMatch(g);return subject;
  },config);
  const samples=[];
  for(const age of [.10,.20,.10]){
   const sample=await page.evaluate(age=>{
    const q=__playerPresentationQA,{g,review,subject:s}=q.action,r=q.renderer,T=q.T,playback=review.playback;
    playback.clock=Math.max(0,s.at+age-playback.clip.frames[0].elapsed);playback.index=0;const state=review.frame(0);if(!state)throw Error('missing recorded frame');const before=JSON.stringify(g.snapshot());r.render(state.game,state.time);const actor=(s.role==='runner'?r.runners:r.fielders)[s.index];r.scene.updateMatrixWorld(true);
    let floorGap=Infinity;const vertex=new T.Vector3(),matrix=new T.Matrix4();actor.body.traverseVisible(mesh=>{if(!mesh.isMesh)return;const positions=mesh.geometry.attributes.position;for(let n=0;n<(mesh.isInstancedMesh?mesh.count:1);n++){if(mesh.isInstancedMesh){mesh.getMatrixAt(n,matrix);matrix.premultiply(mesh.matrixWorld);}else matrix.copy(mesh.matrixWorld);for(let i=0;i<positions.count;i++){vertex.fromBufferAttribute(positions,i).applyMatrix4(matrix);floorGap=Math.min(floorGap,vertex.y-q.foundation.presentationGround(vertex.x,-vertex.z,state.game.park));}}});
    const plants=JSON.stringify({anchors:actor.footAnchors,contacts:actor._footState,lastTime:actor._lastPlantTime,serial:actor._footSerial}),foley=r.foleyContacts.length,once=JSON.stringify([actor.root.position.toArray(),actor.body.position.toArray(),actor.body.quaternion.toArray()]);r.render(state.game,state.time);const repeat=once===JSON.stringify([actor.root.position.toArray(),actor.body.position.toArray(),actor.body.quaternion.toArray()]);
    const center=actor.root.getWorldPosition(new T.Vector3());r.camera.clearViewOffset();r.camera.position.set(center.x+5,2.3,center.z+5);r.camera.lookAt(center.x,.75,center.z);r.camera.fov=36;r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);r.renderScene(state.game);
    return {age,recordedElapsed:state.game.field.elapsed,floorGap,foley,repeat,footHistoryUnchanged:plants===JSON.stringify({anchors:actor.footAnchors,contacts:actor._footState,lastTime:actor._lastPlantTime,serial:actor._footSerial}),officialUnchanged:before===JSON.stringify(g.snapshot()),root:actor.root.position.toArray(),body:actor.body.position.toArray(),visible:actor.root.visible};
   },age);
   assert(sample.visible&&sample.officialUnchanged&&sample.footHistoryUnchanged&&sample.repeat&&sample.foley===0);assert(sample.floorGap>=-.008,'recorded action cannot sink below ground');samples.push(sample);if(samples.length<3)await snap('recorded-'+config.kind+'-'+Math.round(age*1000));
  }
  assert.deepEqual(samples[0].root,samples[2].root,'seek restores same recorded root');assert.deepEqual(samples[0].body,samples[2].body,'seek restores same recorded body');report.replay.push({...config,subject:setup,samples});await page.evaluate(()=>__playerPresentationQA.action.review.close());
 }
 assert.deepEqual(report.errors,[]);report.passed=true;console.log('PASS player presentation browser: '+report.cases.length+' real pose/face cases, '+report.replay.length+' natural recorded actions and '+report.captures.length+' original-size captures.');
}catch(error){report.passed=false;report.error=error.stack;throw error;}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();await new Promise(r=>server.close(r));}
