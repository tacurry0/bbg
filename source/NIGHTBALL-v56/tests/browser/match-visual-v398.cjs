// Local only. Drive the production app's match preparation, HUD, renderer,
// replay and physics from deterministic saves. Hook is served in memory, not shipped.
// BBG_DIST=/path/to/dist OUT_DIR=/tmp/report CHROMIUM_PATH=... node tests/browser/match-visual-v398.cjs [gallery|parks|bench|recovery]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{resolve,extname,sep}=require('node:path');
const {createServer}=require('node:http'),{chromium}=require('playwright'),{createHash}=require('node:crypto');
const root=resolve(process.env.BBG_DIST||__dirname+'/../../dist'),out=resolve(process.env.OUT_DIR||'work/visual398'),suite=process.argv[2]||'gallery';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4','.glb':'model/gltf-binary'};
const ids=fs.readdirSync(resolve(root,'assets/3d')).filter(f=>f.endsWith('-real.glb')).map(f=>f.slice(0,-9)).sort();
const hook=`globalThis.__v398={r:renderer,settings,review,onEvent,home,closeModal,open(g){game=g;activateGame();updateStyle();updateUI();},draw(g,t){updateUI();updateCenterPitchHUD(g);rainFrame(g,t);renderer.render(g,t);updateRunningUI(g);},get started(){if(matchReady?.error)throw Error('prepare failed');return game&&!game.startBlocked}};`;
let requests=[];
const server=createServer(async(req,res)=>{
 const path=decodeURIComponent(new URL(req.url,'http://local').pathname),file=resolve(root,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(root+sep))return res.writeHead(403).end();
 try{
  let data=await fs.promises.readFile(file);
  if(file===resolve(root,'app.js'))data=Buffer.from(data.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','$&'+hook).replace('function frame(now){','function frame(now){if(globalThis.__v398?.hold){requestAnimationFrame(frame);return;}'));
  requests.push({path,bytes:data.length});res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'public, max-age=600'}).end(data);
 }catch{res.writeHead(404).end();}
});
fs.mkdirSync(out,{recursive:true});
const report={suite,environment:'Chromium; ANGLE SwiftShader; DPR 1. Scripted match states, actual app UI and renderer. Not hardware FPS or touch-to-glass.',rows:[],errors:[]};
const save=()=>fs.writeFileSync(resolve(out,suite+'.json'),JSON.stringify(report,null,2));
const sha=s=>createHash('sha256').update(s).digest('hex');
async function enter(page,quality='standard'){
 requests=[];
 await page.addInitScript(q=>{
  localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,tts:false,graphicsQuality:q,gameLighting:'auto',matchWeather:'clear',reduceMotion:false}));
  let rand=712937;Math.random=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
  addEventListener('pointerdown',()=>{globalThis.tapTime=performance.now();},{capture:true,once:true});
 },quality);
 await page.goto('http://127.0.0.1:'+server.address().port+'/?nb-metrics=1',{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>!!globalThis.__v398,undefined,{timeout:120000});
 const ready=await page.evaluate(()=>{
  const q=__v398;q.hold=true;
  q.seed=1064;
  q.sim=f=>{const old=Math.random;try{Math.random=()=>((q.seed=(Math.imul(q.seed,1664525)+1013904223)>>>0)/4294967296);return f();}finally{Math.random=old;}};
  return {app:NightballAppVersion,ms:performance.now(),graphics:q.r.canvas.dataset.graphics};
 });
 assert(!requests.some(e=>e.path.endsWith('-real.glb')));assert.equal(ready.graphics,'webgl-3d');
 return ready;
}
async function start(page,{id='tokyo-dome',light='night',weather='clear',bat=false,club='owls',kit='',mode='match',crowd='full',left=bat,runner=false,metal=false,inning=1}={}){
 await page.evaluate(({id,light,weather,bat,club,kit,mode,crowd,left,runner,metal,inning})=>{
  const q=__v398;q.settings.gameLighting=light;q.seed=1064;
  const clubs={home:NightTeams.get('npb-t')||NightTeams.get('foxes'),away:NightCustomTeams.get(club)||NightTeams.get(club)};
  const g=q.g=q.sim(()=>new NightGame(mode,'standard',()=>{},{qualityMatch:true,clubs,userHome:!bat,innings:9,park:id,parkDefinition:id==='custom-398'?q.custom:undefined,weather,wind:0,conditionSeed:'v398',manualRunning:runner,crowdAttendance:crowd,variantRules:{metalBat:metal}}));
  g.inning=inning;g.lineups.away[0]={...g.batter,hand:left?'L':'R'};g.pitchingStaff.home[0]={...g.pitcher,hand:'R'};
  if(kit)g.uniformKits={away:{...NightUniforms.kit(clubs.away,'away'),shirt:kit==='dark'?'#131a30':'#f9f9ef',stripe:'#0d2f57',pattern:kit==='dark'?'plain':'pinstripe',number:'#D85C19',letters:'#0d2f57',outline:'#e4a945',wordmark:'South Bay',capMark:'S'}};
  q.sim(()=>g.skipIntro());if(runner){g.bases[1]=true;g.baseIds[1]=g.lineups.away[5].id;g.outs=2;}
  q.sim(()=>g.createPitch(NightGame.TYPES.find(p=>p.id==='fast'),{x:.03,y:.04}));g.phase=bat?'windup':'aim';g.phaseTime=0;g.time=400;
  q.t0=performance.now();q.open(g);
 },{id,light,weather,bat,club,kit,mode,crowd,left,runner,metal,inning});
 await page.waitForFunction(()=>__v398.started,undefined,{timeout:100000});
 const row=await page.evaluate(async()=>{
  const {r,g,t0}=__v398,startMs=performance.now()-t0,source=BbgRealAds.state(r);
  if(source)await source.ready;
  const ads=source?{id:source.parkId,status:source.status,count:source.signs.length}:null;
  return {startMs,ads,id:g.park.id,mode:g.mode,light:r.lightingMode,weather:g.weather,rain:NightGame.rainLevel(g),batter:g.battingHand,pitcher:g.pitcher.hand,phase:g.phase,quality:r.qualityBudget.name,model:r.canvas.dataset.parkModel,art:r.canvas.dataset.atmosphere,warm:r.materialWarmStats,gears:r.matchGear?.models.size,seed:__v398.seed,snapshot:JSON.stringify(g.snapshot()),frames:[]};
 });
 row.saveHash=sha(row.snapshot);delete row.snapshot;
 report.rows.push(row);save();if(row.ads){assert.equal(row.ads.id,row.id);assert.equal(row.ads.status,'ready');}console.log(row.id,row.quality,row.mode,row.light,row.weather,row.model,row.art,row.batter,Math.round(row.startMs));if(!id.startsWith('custom-'))assert.equal(row.model,id+'-real');return row;
}
async function shot(page,row,name,phase,t=0,snap=true){
 const frame=await page.evaluate(({phase,t})=>{
  const q=__v398,{r,g,review}=q,p=g.pitch;
  let target=g,when;
  const w=p.windupMs;
  if(phase==='aim'||phase==='windup'||phase==='pitch'){
   g.phase=phase;g.phaseTime=phase==='pitch'?p.duration*t:w*t;g.time=400+g.phaseTime+(phase==='pitch'?w:0);p.progress=phase==='pitch'?t:0;
   if(phase==='pitch'&&!g.defending&&t>.85){p.swung=true;g.swingAge=(t-.85)*p.duration;}
   review.capturePitch(g);
  }else if(phase==='field'){
   if(!g.field){const flight=g.bases[1]?[36,15,.53]:[35,11,.46];q.sim(()=>g.startField(...flight,false,false,{quality:.82,side:0,timing:0,core:.8,power:false}));review.capture(g);}
   for(let i=0;i<750&&g.phase==='field'&&g.field.elapsed<t;i++){
    const lead=g.field.runners.find(r=>r.start===2);
    if(lead&&g.field.manual&&(lead.progress===2||lead.progress===3))g.commandRunner(lead.id,lead.progress+1);
    q.sim(()=>g.update(1000/60));review.capture(g);
   }
  }else if(phase==='replay'){
   if(!review.playback){
    const rec=review.record;review.save(g,{frames:rec.frames,hit:g.hit,context:rec.context,scoreBefore:rec.scoreBefore,key:rec.key});
    if(!review.open(g,'broadcast',{leadIn:false}))throw Error('No replay');
   }
   review.playback.clock=t;const st=review.frame(0);if(!st)throw Error('End of replay');target=st.game;when=st.time;
  }
  when??=target.time;
  const pre=JSON.stringify(g.snapshot()),begin=performance.now();
  if(target===g)q.draw(g,g.time);else r.render(target,when);
  const ms=performance.now()-begin;
  const gl=r.gl.getContext();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  const complete=performance.now()-begin;
  const {ball,field:f}=target,c=r.camera;
  return {phase:target.phase,view:target.replayView,when,simSeed:q.seed,mutated:pre!==JSON.stringify(g.snapshot()),commandMs:ms,readbackMs:complete,stats:r.getRenderStats(),
   floor:[r.matchFloor?.(0,18.4),r.matchFloor?.(0,0),r.matchFloor?.(19.4,19.4)],light:[...r.keyLight.position.toArray(),r.keyLight.intensity,r.rimLight.intensity,r.spectatorShade],
   camera:[...c.position.toArray(),...c.quaternion.toArray(),c.fov],exposure:r.gl.toneMappingExposure,
   pitch:p.progress,ball:f?[f.ball.x,f.ball.y,f.ball.z]:target.pitchAt(p.progress),field:f?.elapsed,throwTo:f?.throw?.base,throwFrom:f?.throw?.fromIndex,outcome:f?.outcome,outs:target.outs,score:[target.homeScore,target.awayScore],lod:[r.pitcher,r.batter,r.catcher].map(a=>a._gear?.far),
   appearance:[r.pitcher,r.batter].map(a=>a.styleModel),ground:[r.pitcher,r.batter].map(a=>[a.root.position.y,a.shadow.position.y]),overlay:!document.querySelector('#game').hidden};
 },{phase,t});
 row.frames.push({name,...frame});save();assert(frame.overlay);assert(!frame.mutated,'Render changed snapshot '+name);
 if(snap)await page.screenshot({path:resolve(out,name+'.png'),timeout:90000});
 return frame;
}
async function gallery(page){
 const selected=process.env.CAPTURES?.split(',');const want=n=>!selected||selected.includes(n);
 if(want('07')||want('08')){
  for(const bat of [false,true]){
   if(!want(bat?'08':'07'))continue;
   const row=await start(page,bat?{bat,id:'koshien',light:'day'}:{});
   const list=[...['set','coil','stride','arm','plant'].map((s,i)=>[s,i||bat?'windup':'aim',i*.245]),...['release','quarter','half','window','step','plate','catch'].map((s,i)=>[s,'pitch',[0,.2,.41,.61,.8,.95,1.06][i]])];
   let i=0;for(const [n,p,t] of list)await shot(page,row,(bat?'08':'07')+'-'+String(i++).padStart(2,'0')+'-'+n,p,t);
   if(bat)await shot(page,row,'08-12-contact','field',.018);
  }
 }
 if(want('09'))for(const kit of ['stripe','dark']){
  const row=await start(page,{kit,bat:true,metal:kit==='dark'});await shot(page,row,'09-'+kit+'-live','windup',.24);
  for(const v of ['front','rear','side']){
   await page.evaluate(v=>{const r=__v398.r,p=r.batter.root.position,c=r.camera;c.clearViewOffset();c.position.set(p.x+(v==='side'?2.88:.8),1.53,-p.z+(v==='rear'?2.7:v==='side'?.5:-2.7));c.lookAt(p.x,1.1,-p.z);c.fov=54;c.updateProjectionMatrix();c.updateMatrixWorld(true);r.renderScene(__v398.g);},v);
   await page.screenshot({path:resolve(out,'09-'+kit+'-'+v+'.png')});
  }
 }
 if(want('10'))for(const light of ['day','auto','night']){const row=await start(page,{id:'night',light,inning:5,bat:true});await shot(page,row,'10-'+light,'windup',.46);}
 if(want('11'))for(const id of ['koshien','paypay-dome','es-con'])for(const weather of ['cloudy','rain']){
  const row=await start(page,{id,weather,light:'day',bat:true});for(let i=0;i<(id==='koshien'&&weather==='rain'?6:1);i++)await shot(page,row,'11-'+id+'-'+weather+'-'+i,'pitch',i*.18);
 }
 if(want('12'))for(const bat of [false,true]){
  const row=await start(page,{id:'taipei-dome',bat});await shot(page,row,'12-'+(bat?'outfield':'home'),'pitch',.5);
  if(bat)for(const side of [-1,1]){
   await page.evaluate(s=>{const r=__v398.r,c=r.camera;c.clearViewOffset();c.position.set(0,7,4);c.lookAt(s*65,8,-67);c.fov=44;c.updateProjectionMatrix();c.updateMatrixWorld(true);r.renderScene(__v398.g);},side);
   await page.screenshot({path:resolve(out,'12-wing-'+side+'.png')});
  }
 }
 if(want('13')){
  for(const variant of ['harbor','roof','legacy']){
   const info=await page.evaluate(variant=>{
    const L=NightStadiumLayout;
    const values=variant==='roof'?L.template('dome'):L.terrace(L.template('harbor'));
    if(variant==='legacy')delete values.ultra;
    const p=__v398.custom=NightStadium.makePark(values,'custom-398');
    return {spec:p.customSpec,wall:Array.from({length:97},(_,i)=>{const a=-Math.PI/4+i*Math.PI/192;return [NightPlayers.wallDistance(p,a),NightPlayers.fenceHeight(p,a)]})};
   },variant);
   for(const mode of ['match','pennant']){
    const row=await start(page,{id:'custom-398',bat:true,mode,light:'auto'});row.layout=info;
    for(const [phase,t] of [['pitch',.37],['field',1.2]])await shot(page,row,['13',variant,mode,phase].join('-'),phase,t);
   }
  }
 }
 if(want('14')){
  const row=await start(page,{id:'taipei-dome',bat:true,runner:true});await shot(page,row,'14-lead','pitch',.95);
  let frame;for(let i=0;i<115;i++){frame=await shot(page,row,'14-f'+String(i).padStart(3,'0'),'field',i*.10);if(frame.phase!=='field'||frame.outcome)break;}
  assert(row.frames.some(f=>f.throwFrom===8)&&row.frames.some(f=>f.throwTo===4),'RF relay to plate was not reproduced');
  assert.equal(frame.outcome,'single');
  if(frame.field>1)for(let i=0;i<36;i++)await shot(page,row,'14-r'+String(i).padStart(2,'0'),'replay',frame.field*i/36);
 }
}
async function recovery(page){
 const row=await start(page);
 await shot(page,row,'loss-ready','aim');
 const result=await page.evaluate(async()=>{
  const {r,g}=__v398,gl=r.gl.getContext(),ext=__v398.ext=gl.getExtension('WEBGL_lose_context');
  if(!ext)throw Error('No emulated context loss');
  const wait=event=>new Promise((ok,fail)=>{
   const timer=setTimeout(()=>fail(Error('no '+event)),45000);
   r.canvas.addEventListener(event,()=>{clearTimeout(timer);ok();},{once:true});
  });
  const ready=wait('webglcontextlost');ext.loseContext();await ready;
  const before=JSON.stringify(g.snapshot());
  r.render(g,g.time);const aim=r.screenToAim(110,420,g),layout=r.pitchLayoutBounds(g);
  return {active:!!r._lossView,view:r.canvas.dataset.cameraView,aim,layout,mutated:before!==JSON.stringify(g.snapshot())};
 });
 row.fallback=result;assert(result.active&&!result.mutated&&Number.isFinite(result.aim.x));
 await page.screenshot({path:resolve(out,'loss-2d.png')});
 await page.evaluate(()=>new Promise((ok,fail)=>{
  const {r}=__v398;
  const timer=setTimeout(()=>fail(Error('restore timeout')),45000);
  r.canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(timer);ok();},{once:true});
  __v398.ext.restoreContext();
 }));
 await shot(page,row,'loss-returned','aim');assert(await page.evaluate(()=>!__v398.r._lossView));
}
async function parks(page){
 const selected=process.env.PARKS?.split(',')||ids;
 for(const id of selected)for(const bat of [false,true]){
  const row=await start(page,{id,bat,light:'auto',mode:bat?'pennant':'match'});
  for(const [phase,t] of [['pitch',.31],['field',1]])await shot(page,row,[id,row.mode,phase].join('-'),phase,t,!!process.env.PARKS_SHOTS);
 }
}
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  report.browser=browser.version();report.ids=ids;
  const newPage=async()=>{
   const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,serviceWorkers:'block',isMobile:true,hasTouch:true,locale:'ja-JP'});
   page.on('pageerror',e=>{report.errors.push(e.message);console.error(e.message);});
   page.on('console',m=>{if(m.type()==='error'&&/shader|webgl|typeerror|referenceerror|rangeerror|invalid_operation/i.test(m.text())){report.errors.push(m.text());console.error(m.text().slice(0,500));}});
   return page;
  };
  if(suite==='bench')await bench(newPage);
  else{const page=await newPage();report.ready=await enter(page);if(suite==='parks')await parks(page);else if(suite==='recovery')await recovery(page);else await gallery(page);}
  assert.deepEqual(report.errors,[]);
 }finally{save();await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
async function bench(newPage){
 report.protocol='Three independent browser contexts; first visit then same HTTP cache reload; one home→match tap per visit; low, standard, high, ultra in rotating order; 4 pitch + 4 follow frames per quality. Canvas readPixels fence is synchronous, includes GPU completion overhead not RAF FPS.';
 const levels=(process.env.LEVELS||'standard,low,high,ultra').split(',');
 for(let trial=0;trial<Number(process.env.RUNS||3);trial++){
  const page=await newPage();page.setDefaultTimeout(100000);
  for(const cache of ['cold','revisit']){
   const title=await enter(page);
   await page.locator('[data-mode="match"]:visible').first().tap();
   const tap=await page.evaluate(async()=>{
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const a=performance.now()-tapTime;__v398.closeModal(false);return {at:tapTime,twoRaf:a};
   });
   for(let j=0;j<levels.length;j++){
    const level=levels[(trial+j)%levels.length];await page.evaluate(level=>{__v398.settings.graphicsQuality=level;__v398.r.setGraphicsQuality(level);},level);
    const begin=j?requests.length:0;
    const row=await start(page);
    const prefix=[trial,cache,level].join('-');Object.assign(row,{trial,cache,title,tap,j,bytes:requests.slice(begin).reduce((n,r)=>n+r.bytes,0)});
    const snap=trial===0&&cache==='cold';
    await shot(page,row,prefix+'-set','aim',0,snap);
    for(let i=0;i<4;i++)await shot(page,row,prefix+'-p'+i,'pitch',.1+.25*i,false);
    await shot(page,row,prefix+'-transition','field',.15,false);
    for(let i=0;i<4;i++)await shot(page,row,prefix+'-f'+i,'field',.34+i*.25,snap&&i===2);
    row.memory=await page.evaluate(()=>({jsHeap:performance.memory?.usedJSHeapSize,stats:__v398.r.getRenderStats(),resources:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0),metrics:globalThis.NightPerformance?.snapshot?.()}));
    save();
   }
  }
  await page.close();
 }
}
