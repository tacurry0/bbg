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
 try{let data=await readFile(f);if(f===resolve(dir,'app.js'))data=data.toString().replace('globalThis.NightballAppVersion=ONLINE_SYNC_VERSION;', 'globalThis.NightballAppVersion=ONLINE_SYNC_VERSION;globalThis.__pickerLive={get game(){return game;},updateUI};');res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}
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
 // Use the shipped picker in the actual stage with every pitch type. The
 // test mounts only the UI controller, leaving gameplay and input unchanged.
 const pitcherCount=await page.evaluate(()=>{let count=0;const ids=new Set();const clubs=[...Object.values(NightPlayers.rosters||{}),...(NightTeams.matchTeams||[]).map(c=>NightTeams.get(c.id))];for(const club of clubs)for(const p of club?.pitchers||[]){if(ids.has(p.id))continue;ids.add(p.id);const groups=NightPitchPicker.groups(p,NightGame.pitchSpec);if(groups.length>6||groups.flatMap(g=>g.items).length!==new Set(p.pitches).size)throw Error('missing pitch '+p.id);count++;}return count;});assert(pitcherCount>=85);console.log('v332 registered pitchers checked: '+pitcherCount);
 const picker=await page.evaluate(()=>{
  const stage=document.querySelector('#stage'),deck=document.querySelector('#pitch-deck'),types=document.querySelector('#pitch-types'),gameScreen=document.querySelector('#game'),home=document.querySelector('#home');
  home.hidden=true;gameScreen.hidden=false;deck.hidden=false;
  const fake={pitcher:{id:'qa',hand:'R',movement:82,velocity:148,pitches:NightGame.TYPES.map(t=>t.id)},phase:'aim',pitchType:'fast',defending:true};
  const calls=[];const controller=NightPitchPicker.create({deck,types,stage,spec:NightGame.pitchSpec,isLive:()=>true,onSelect:(g,id)=>{g.pitchType=id;calls.push(id);controller.update(g,{show:true,readOnly:false,enabled:true});}});
  controller.update(fake,{show:true,readOnly:false,enabled:true});
  window.__pickerQA={controller,fake,calls,stage,deck,home,gameScreen};
  const count=NightPitchPicker.groups(fake.pitcher,NightGame.pitchSpec).length;
  return {count,buttons:types.querySelectorAll('.pitch-slot').length};
 });assert.equal(picker.count,6);assert.equal(picker.buttons,6);
 const verifySlots=async()=>page.evaluate(()=>{
  const stage=document.querySelector('#stage').getBoundingClientRect(),buttons=[...document.querySelectorAll('#pitch-types .pitch-slot')],rects=buttons.map(b=>b.getBoundingClientRect());
  const overlaps=rects.some((a,i)=>rects.some((b,j)=>i!==j&&a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5));
  return {overlaps,inside:rects.every(r=>r.left>=stage.left-1&&r.right<=stage.right+1&&r.top>=stage.top-1&&r.bottom<=stage.bottom+1),height:Math.min(...rects.map(r=>r.height))};
 });
 for(const [width,height] of [[320,568],[390,844],[412,800],[760,420],[844,390]]){
  await page.setViewportSize({width,height});const layout=await verifySlots();assert(!layout.overlaps&&layout.inside&&layout.height>=43,'pitch picker '+width+'x'+height+' '+JSON.stringify(layout));
 }
 await page.setViewportSize({width:412,height:800});
 mkdirSync('tests/screenshots',{recursive:true});await page.screenshot({path:'tests/screenshots/v329-picker-portrait.png',timeout:30000});
 const group=page.locator('#pitch-types [data-direction="down"]');const box=await group.boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForTimeout(420);
 await page.locator('.pitch-choice-menu').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>__pickerQA.calls.length),0,'long press must not select first pitch');
 const choice=page.locator('.pitch-choice-menu [data-pitch-choice]').nth(1),id=await choice.getAttribute('data-pitch-choice'),cb=await choice.boundingBox();
 await page.mouse.move(cb.x+cb.width/2,cb.y+cb.height/2,{steps:8});
 assert.equal(await choice.evaluate(el=>el.classList.contains('drag-target')),true);
 await page.mouse.up();assert.equal(await page.locator('.pitch-choice-menu').count(),0);
 assert.equal(await group.getAttribute('data-pitch'),id);assert.equal(await page.evaluate(()=>__pickerQA.fake.pitchType),id);
 await page.locator('#pitch-types [data-direction="up"]').click();assert.equal(await group.getAttribute('data-pitch'),id,'remember second pitch');
 await group.click({button:'right'});await page.locator('.pitch-choice-menu').waitFor({state:'visible'});await page.keyboard.press('Escape');assert.equal(await page.locator('.pitch-choice-menu').count(),0);
 // Real single-gesture touch, including a release without moving (cancel).
 const cdp=await context.newCDPSession(page),rect=await group.boundingBox(),touch={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
 const before=await page.evaluate(()=>__pickerQA.calls.length);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});await page.waitForTimeout(430);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal(await page.locator('.pitch-choice-menu').count(),0);
 assert.equal(await page.evaluate(()=>__pickerQA.calls.length),before);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});await page.waitForTimeout(430);
 const tc=await page.locator('.pitch-choice-menu [data-pitch-choice]').first().boundingBox();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tc.x+tc.width/2,y:tc.y+tc.height/2}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal(await page.evaluate(()=>__pickerQA.calls.length),before+1);
 await page.evaluate(()=>{const q=__pickerQA;q.controller.update(q.fake,{show:true,readOnly:true,enabled:false});});assert.equal(await page.locator('#pitch-types .active').count(),0,'opponent selected pitch stays hidden');
 await page.evaluate(()=>{const q=__pickerQA;q.controller.update(q.fake,{show:false,readOnly:false,enabled:false});q.deck.hidden=true;q.gameScreen.hidden=true;q.home.hidden=false;});
 console.log('PASS v334 browser: six slots, portrait/landscape, hold-and-drag mouse and touch, cancel, memory, right click');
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
 const parkQA=await page.evaluate(async()=>{
  const {r,g}=window.__polishHarness;
  const {guardFieldCamera,prepareFieldCamera}=await import('./field-camera.js?v=334'),{domeCameraLimit}=await import('./tokyo-nightball.js?v=321');
  const parks=[...NightPlayers.parks],failures=[],results=[];let count=0,checks=0,corrected=0;
  for(const park of parks){
   r.setPark(park);const ready=await r.parkReady;if(ready?.ok===false){failures.push({park:park.id,reason:'model failed'});continue;}
   count++;const load=performance.now();prepareFieldCamera(r);const indexMs=performance.now()-load;const wall=NightPlayers.wallDistance(park,0),side=NightPlayers.wallDistance(park,.68);
   const scenarios=[{kind:'ground',x:0,y:8,z:.1,cx:0,cy:13,cz:36},{kind:'fly',x:0,y:wall*.48,z:24,cx:-9,cy:24,cz:-wall*.48+43},{kind:'liner',x:Math.sin(.68)*side*.91,y:Math.cos(.68)*side*.91,z:3,cx:Math.sin(.68)*(side+18),cy:14,cz:-Math.cos(.68)*side*.91+14},{kind:'wall',x:0,y:wall-1.4,z:2,cx:6,cy:18,cz:-wall-13},{kind:'throw',x:-8,y:Math.min(25,wall*.4),z:2,cx:-50,cy:14,cz:7}];
   for(const aspect of [.55,1.85])for(const shot of scenarios){
    const f={ball:{x:shot.x,y:shot.y,z:shot.z},trajectory:shot.kind==='ground'?'ground':'fly',fielders:[],runners:[]},game={park,field:f,phase:'field'};
    r.camera.aspect=aspect;r.camera.fov=54;r.camera.position.set(shot.cx,shot.cy,shot.cz);r.cameraFocus.set(shot.x,Math.max(.5,shot.z*.46),-shot.y);r.camera.lookAt(r.cameraFocus);r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);
    const start=performance.now(),state=guardFieldCamera(r,game,p=>domeCameraLimit(r,p,NightPlayers.roofSurface(park,p.x,-p.z)-3.5)),ms=performance.now()-start;
    const q=r.fieldBallWorld.clone().set(shot.x,shot.z+.08,-shot.y).project(r.camera);
    checks++;if(state.corrected)corrected++;
    if(!state.clear||Math.abs(q.x)>1||Math.abs(q.y)>1||q.z>1||q.z<-1)failures.push({park:park.id,kind:shot.kind,aspect,clear:state.clear,ndc:[q.x,q.y,q.z]});
    results.push({park:park.id,kind:shot.kind,ms:Math.round(ms*10)/10,indexMs:Math.round(indexMs*10)/10});
   }
  }
  return {parks:count,checks,corrected,failures,slow:results.sort((a,b)=>b.ms-a.ms).slice(0,5)};
 });console.log('v333 stadium geometry '+JSON.stringify(parkQA));assert(parkQA.parks>=10);assert.deepEqual(parkQA.failures,[],'all sampled stadium ball sightlines and framing');

 // Independently exercise the actual app wiring and normal match rather than
 // attaching a second controller to the isolated layout test above.
 await page.close();const actual=await context.newPage();await actual.setViewportSize({width:390,height:844});const appErrors=[];actual.on('pageerror',e=>appErrors.push(e.message));
 await actual.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({matchUserHome:true,stadiumDJ:false,tts:false,sound:false,controlsScale:100,hudScale:100})));
 await actual.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await actual.waitForFunction(()=>!!globalThis.__pickerLive);
 await actual.locator('[data-mode="match"]').tap();await actual.locator('[data-match-home="true"]').tap();await actual.locator('[data-action="ui-match-start"]').tap();await actual.locator('#game').waitFor({state:'visible',timeout:30000});
 await actual.waitForFunction(()=>__pickerLive.game&&!__pickerLive.game.startBlocked,null,{timeout:60000});
 await actual.waitForFunction(()=>__pickerLive.game.phase!=='intro'||!document.querySelector('#match-intro').hidden,null,{timeout:60000});
 if(await actual.locator('#match-intro button').isVisible())await actual.locator('#match-intro button').tap();
 try{await actual.waitForFunction(()=>__pickerLive.game.defending&&__pickerLive.game.phase==='aim'&&!document.querySelector('#pitch-deck').hidden,null,{timeout:60000});}catch(e){console.log('Actual match state',await actual.evaluate(()=>{const g=__pickerLive.game;return {phase:g.phase,userHome:g.userHome,half:g.half,paused:g.paused,auto:g.autoDefense,blocked:g.startBlocked,deck:document.querySelector('#pitch-deck').hidden,modal:document.querySelector('#modal').hidden,body:document.querySelector('#modal-content')?.dataset.kind};}));console.log('App errors',appErrors);throw e;}
 const actualButtons=actual.locator('#pitch-types .pitch-slot:not(.active)');assert(await actualButtons.count()>0,'actual pitcher has another pitch');const actualPitch=await actualButtons.first().getAttribute('data-pitch');await actualButtons.first().tap();
 const actualState=await actual.evaluate(()=>({pitch:__pickerLive.game.pitchType,phase:__pickerLive.game.phase,selected:document.querySelector('#pitch-types .active')?.dataset.pitch}));assert.deepEqual(actualState,{pitch:actualPitch,phase:'aim',selected:actualPitch});
 assert.equal(await actual.locator('.score-cube [data-at-bat="away"]').getAttribute('fill'),'#ff343b');assert.equal(await actual.locator('.score-cube').getAttribute('data-attack'),'away');
 await actual.screenshot({path:'tests/screenshots/v329-picker-live.png',timeout:30000});assert.deepEqual(appErrors,[]);await actual.close();console.log('PASS v332 actual match selection updates engine without throwing');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
