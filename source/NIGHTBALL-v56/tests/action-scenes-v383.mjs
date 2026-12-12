// T14/T17: full renderer on naturally generated game actions. An inspection
// camera may move after posing; no actor, foot, hand or ball is repositioned.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),{fixtures}=require('./helpers/action-fixtures-v383.cjs');
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve(process.env.ACTION_OUT||'work/action-scenes-v383'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const server=createServer(async(req,res)=>{const f=resolve(root,'.'+(new URL(req.url,'http://local').pathname==='/'?'/index.html':new URL(req.url,'http://local').pathname));if(!f.startsWith(root+sep))return res.writeHead(403).end();try{let b=await readFile(f);if(f.endsWith('/app.js'))b=Buffer.from(b.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__actionsQA={renderer,settings};'));res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const report={environment:'Chromium software WebGL, 960×540 DPR 1',limits:'Two representative families, five naturally generated actions each, clear outdoor conditions. Continuous full-renderer pose samples and three actual raster captures per action use an inspection camera; this is not an all-family/action/weather/speed matrix. Seeded simulation updates are scoped separately from initial renderer resource preparation.',cases:[],errors:[],failures:[]};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'});page.on('pageerror',e=>report.errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,graphicsQuality:'standard',reduceMotion:false,gameLighting:'day'})));
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'});await page.waitForFunction(()=>!!globalThis.__actionsQA);
 await page.addStyleTag({content:'#home,#modal,.stadium-hud,#live-cut,body>header{display:none!important} #game{display:block!important} #stage{position:fixed!important;inset:0!important;width:960px!important;height:540px!important;max-height:none!important;margin:0!important;border:0!important} #stage>:not(#game-canvas){visibility:hidden!important} #game-canvas{width:960px!important;height:540px!important;display:block!important;position:absolute!important;inset:0!important}'});
 await page.evaluate(async()=>{__actionsQA.T=await import('/vendor/three.module.min.js');__actionsQA.foundation=await import('/visual-foundation.js?v=383');document.querySelector('#game').hidden=false;await __actionsQA.renderer.uniformReady;__actionsQA.renderer.resize();});
 for(const config of fixtures.filter(c=>(!process.env.ACTION_FAMILY||c.family===process.env.ACTION_FAMILY)&&(!process.env.ACTION_KIND||process.env.ACTION_KIND.split(',').includes(c.kind)))){
  const setup=await page.evaluate(async config=>{
   const q=__actionsQA,r=q.renderer,original=Math.random;let state=config.seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
   const simulate=fn=>{const old=Math.random;Math.random=random;try{return fn();}finally{Math.random=old;}};
   const club=NightTeams.get(config.clubId),g=simulate(()=>new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:3,park:'night',weather:'clear',wind:0,conditionSeed:'action383/'+config.seed,manualRunning:false}));g.half='bottom';g.seedRunners(3,0);simulate(()=>g.startField(config.speed,config.launch,config.spray,false));
   await r.prepareMatch(g);q.game=g;q.config=config;q.simulate=simulate;q.subject=null;q.samples=[];q.before=JSON.stringify(g.snapshot());q.originalField=g.field;
   const find=()=>{const f=g.field;if(config.kind==='slide'||config.kind==='return'){const i=f.runners.findIndex(p=>p.slide&&!!p.slide.returning===(config.kind==='return'));return i<0?null:{role:'runner',index:i,at:f.runners[i].slide.time};}const i=f.fielders.findIndex(p=>config.kind==='tag'?!!p.tagPose:p.action?.type===config.kind);return i<0?null:{role:'fielder',index:i,at:config.kind==='tag'?f.fielders[i].tagPose.time:f.fielders[i].action.time};};
   for(let i=0;i<1500&&g.field===q.originalField&&!q.subject;i++){simulate(()=>g.update(1000/60));if(g.field===q.originalField)q.subject=find();}
   if(!q.subject)throw Error('natural action missing '+config.family+'/'+config.kind);Math.random=original;
   return {subject:q.subject,phase:g.phase,time:g.time,fieldTime:g.field.elapsed,graphics:r.canvas.dataset.graphics};
  },config);
  const record={...config,...setup,samples:[],captures:[]};
  for(const targetAge of [0,.10,.20,.30,.42,.52]){
   const sample=await page.evaluate(targetAge=>{
    const q=__actionsQA,{renderer:r,game:g,subject:s,T}=q,f=q.originalField;
    let elapsed=()=>f.elapsed+(g.phase==='result'?g.phaseTime/1000:0);
    while(g.field===f&&elapsed()-s.at+1e-6<targetAge&&!(g.phase==='result'&&g.phaseTime>=500))q.simulate(()=>g.update(1000/60));
    if(g.field!==f)return {ended:true,targetAge};
    const before=JSON.stringify(g.snapshot());r.render(g,g.time);const a=(s.role==='runner'?r.runners:r.fielders)[s.index];r.scene.updateMatrixWorld(true);
    const soles=a.feet.map((foot,i)=>{const box=new T.Box3().setFromObject(foot),p=foot.getWorldPosition(new T.Vector3()),floor=q.foundation.presentationGround(p.x,-p.z,g.park);return {i,gap:box.min.y-floor,grounded:!!a._footState?.[i]};});
    const bounds=new T.Box3(),parts=[];a.body.traverseVisible(mesh=>{if(mesh.isMesh){mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);bounds.union(b);parts.push({name:mesh.name,type:mesh.geometry.type,y:b.min.y});}});
    let actualGap=Infinity;const vertex=new T.Vector3();a.body.traverseVisible(mesh=>{if(!mesh.isMesh)return;const p=mesh.geometry.attributes.position;const matrix=new T.Matrix4();for(let instance=0;instance<(mesh.isInstancedMesh?mesh.count:1);instance++){if(mesh.isInstancedMesh){mesh.getMatrixAt(instance,matrix);matrix.premultiply(mesh.matrixWorld);}else matrix.copy(mesh.matrixWorld);for(let i=0;i<p.count;i++){vertex.fromBufferAttribute(p,i).applyMatrix4(matrix);actualGap=Math.min(actualGap,vertex.y-q.foundation.presentationGround(vertex.x,-vertex.z,g.park));}}});
    const floor=q.foundation.presentationGround(a.root.position.x,a.root.position.z,g.park),held=f.manual?.secured&&!f.throw?f.manual.holder:f.throw&&f.throw.t<(f.throw.release||0)?f.throw.fromIndex:null,holder=held==null?null:r.fielders[held],hand=holder?.hands[f.throw?1:0],handPoint=hand?r.scene.worldToLocal(hand.getWorldPosition(new T.Vector3())):null;
    const pose={targetAge,age:elapsed()-s.at,phase:g.phase,visible:a.root.visible,model:a.styleModel||'human',root:a.root.position.toArray(),body:a.body.position.toArray(),rotation:a.body.rotation.toArray().slice(0,3),airborne:!!a._airborne,soles,bodyBoundsGap:bounds.min.y-floor,bodyGroundGap:actualGap,lowest:parts.sort((a,b)=>a.y-b.y).slice(0,3),hands:a.hands.map(h=>h.getWorldPosition(new T.Vector3()).toArray()),heldBallGap:r.ball.visible&&holder&&!holder.isMochi&&handPoint?r.ball.position.distanceTo(handPoint):null,finite:[...a.root.position.toArray(),...a.body.position.toArray(),...a.hands.flatMap(h=>h.position.toArray())].every(Number.isFinite),marks:r.life.markCursor,dirt:r.life.dirt.get(a.team+'/'+a.profileId)||0,officialUnchanged:before===JSON.stringify(g.snapshot())};
    const markEvent=r.life.slideMarks?.get(a.team+'/'+a.profileId+'/slide'),mark=markEvent?.mesh;
    pose.slideMark=mark?{uuid:mark.uuid,age:markEvent.age,length:mark.scale.y,opacity:mark.material.opacity,angle:markEvent.angle,surface:mark.userData.surface,position:mark.position.toArray(),visible:mark.visible,groundGap:mark.position.y-q.foundation.presentationGround(mark.position.x,mark.position.z,g.park)}:null;
    // Inspect the actual posed scene from its side. This only moves the camera.
    const center=a.root.getWorldPosition(new T.Vector3());r.camera.clearViewOffset();r.camera.position.set(center.x+6,3.5,center.z+6);r.camera.lookAt(center.x,.95,center.z);r.camera.fov=42;r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);r.renderScene(g);
    return pose;
   },targetAge);
   record.samples.push(sample);if(sample.ended)break;
   assert(sample.finite&&sample.officialUnchanged,'actual render remains finite and official-state-free');if(sample.heldBallGap!=null)assert(sample.heldBallGap<1e-6,'held ball follows the final grounded hand');
   if([0,.20,.52].includes(targetAge)){const name=config.family+'-'+config.kind+'-'+String(Math.round(targetAge*1000)).padStart(3,'0')+'.png';await page.locator('#game-canvas').screenshot({path:resolve(out,name),timeout:90000});record.captures.push(name);}
  }
  const cleanup=await page.evaluate(()=>{const q=__actionsQA,r=q.renderer,g=q.game,state=()=>({marks:r.life.markCursor,dirt:[...r.life.dirt],slots:r.life.marks.map(m=>({position:m.position.toArray(),scale:m.scale.toArray(),opacity:m.material.opacity}))}),before=state();for(let i=0;i<3;i++)r.render(g,g.time);const repeat=JSON.stringify(before)===JSON.stringify(state());const count=r.life.marks.length;r.life.reset({...g,conditionSeed:g.conditionSeed+'/next'});return {repeatDeduplicated:repeat,markPool:count,slideMaterials:r.life.marks.filter(m=>m._slideMaterial).length,newMatchReset:r.life.dirt.size===0&&r.life.marks.every(m=>!m.visible)&&r.life.slideMarks.size===0};});
  Object.assign(record,cleanup);assert(cleanup.repeatDeduplicated&&cleanup.newMatchReset&&cleanup.markPool<=32);report.cases.push(record);
  const body=record.samples.filter(s=>!s.ended&&!s.airborne&&s.bodyGroundGap<-.008),soles=record.samples.filter(s=>!s.ended&&s.visible&&s.soles.some(f=>f.gap<-.012));
  if(['slide','return','dive'].includes(config.kind)){
   const marks=record.samples.map(s=>s.slideMark).filter(Boolean);assert(marks.length>=2,'natural contact must update a real visible mark');assert(marks.at(-1).length>marks[0].length&&marks.at(-1).opacity>marks[0].opacity,'actual action time grows and darkens its trail');assert.equal(new Set(marks.map(m=>m.uuid)).size,1,'one contact updates one slot');assert(marks.every(m=>m.visible&&Math.abs(m.groundGap-.004)<1e-8));assert(cleanup.slideMaterials<=32);
  }
  if(body.length||soles.length)report.failures.push({family:config.family,kind:config.kind,body:body.map(s=>({age:s.age,gap:s.bodyGroundGap})),soles:soles.map(s=>({age:s.age,soles:s.soles}))});
  console.log('ACTION SCENE',config.family,config.kind,'samples',record.samples.length,'groundIssues',body.length+soles.length);
 }
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.failures,[],'actual full-renderer action penetration requires repair');report.passed=true;console.log('PASS T14/T17 representative full-renderer natural action sequences.');
}catch(error){report.passed=false;report.error=error.stack;throw error;}
finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
