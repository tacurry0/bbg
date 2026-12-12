import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const family=process.env.LINEUP_FAMILY||'human';
const ids={human:'owls',mochi:'custom-team-mochinyami',mie:'custom-team-miichan',momonga:'custom-team-momonga',yosi:'custom-team-yosistamp',studioUG:'custom-team-studio-ug'};
assert(ids[family],family);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{
 const n=decodeURIComponent(new URL(req.url,'http://localhost').pathname),f=resolve(root,'.'+(n==='/'?'/index.html':n));
 if(!f.startsWith(root+sep)){res.writeHead(403);res.end();return;}
 try{let body=await readFile(f);
  if(f===resolve(root,'app.js'))body=body.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;',`globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__lineupQA={renderer,preview:()=>lineupPreviewState,testSkip:(half)=>{const old=game;try{const g=new NightGame('match','standard',()=>{},{userHome:true,weather:'clear'});game=g;if(half==='bottom'){g.phase='aim';g.outs=3;g.changeHalf();g.acknowledgeHalf();}const scene=NightIntro.plan(g).scenes.find(s=>s.kind==='lineup');g.phaseTime=scene.start+100;renderMatchIntro(g);const root=document.getElementById('match-intro');root.querySelector('.mi-content').click();const contentIgnored=g.phase==='intro';root.click();const rootIgnored=g.phase==='intro';root.querySelector('.mi-top button').click();return {contentIgnored,rootIgnored,skipped:g.phase!=='intro'};}finally{game=old;renderMatchIntro(null);}}};`);
  res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const errors=[],metrics=[];
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('BROWSER',m.text());});
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:45000});
 await page.waitForFunction(()=>window.__lineupQA&&window.NightballAppVersion>=374,{}, {timeout:45000});
 const saveKeys=['nightball.settings','nightball.records','nightball.match'];
 const before=await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),saveKeys);
 await page.locator('#menu-team-edit').click();await page.locator('[data-editor="lineup-preview"]').click();
 assert.equal(await page.locator('#modal-content input[type=range],#modal-content .mi-progress,#match-intro .mi-progress,#live-cut .lc-progress').count(),0);
 await page.locator('#lp-home').selectOption(ids[family]);await page.locator('#lp-style').selectOption('6');await page.locator('#lp-side').selectOption('home');
 const park=await page.evaluate(id=>(globalThis.NightCustomTeams?.get(id)||NightTeams.get(id))?.park,ids[family]);
 if(park&&await page.locator('#lp-park option').evaluateAll((ns,id)=>ns.some(n=>n.value===id),park))await page.locator('#lp-park').selectOption(park);
 mkdirSync('tests/screenshots/lineup-quality',{recursive:true});
 for(const [layout,w,h] of [['portrait',390,844],['landscape',960,540]]){
  await page.setViewportSize({width:w,height:h});await page.locator('#lp-layout').selectOption(layout);
  for(let style=0;style<10;style++){
   await page.locator('#lp-style').selectOption(String(style));
   const duration=await page.evaluate(()=>__lineupQA.preview().duration);
   const groups=await page.evaluate(()=>{const p=__lineupQA.preview(),sel=NightStartingLineup.selection({lineupStyle:p.style,progress:.6});return NightStartingLineup.groupCount(sel,NightStartingLineup.roster(p.game,'home'));});
   const phases=style>=6?Array.from({length:groups},(_,i)=>(i+.48)/groups).concat(style===6||style===8?[.03,.17,.83,.97]:[]):[.37];
   let live=0,captured=false;const liveCuts=new Set(),entryScreens=new Set();
   for(const phase of phases){
    const time=Math.floor(duration*phase/20)*20;
    await page.evaluate(t=>{const p=__lineupQA.preview();p.elapsed=t;p.playing=false;p.last=0;p.dirty=true;},time);
    await page.waitForFunction(t=>{const p=__lineupQA.preview();return p&&p.elapsed===t&&!p.playing&&!p.dirty&&document.querySelector('#lineup-preview-overlay .nbsl');},time,{timeout:30000});
    const result=await page.evaluate(async()=>{
     const p=__lineupQA.preview(),r=__lineupQA.renderer,layer=p.layer,board=layer.querySelector('.nbsl'),slot=board.querySelector('.nbsl-model-window'),sr=slot?.getBoundingClientRect(),br=board.getBoundingClientRect();
     const visible=n=>{const b=n.getBoundingClientRect(),s=getComputedStyle(n);return b.width>0&&b.height>0&&s.display!=='none'&&s.visibility!=='hidden';};
     if(board.querySelector('.nbsl-entry-rail,.nbsl-entry-summary,.nbsl-footer,.nbsl-shot-progress'))throw Error('Unwanted presentation chrome');const cards=[...board.querySelectorAll('.nbsl-card,.nbsl-fallback-cell,.nbsl-3d-name')].filter(visible);
     const outside=cards.filter(n=>{const b=n.getBoundingClientRect();return b.left<br.left-2||b.right>br.right+2||b.top<br.top-2||b.bottom>br.bottom+2;}).map(n=>({name:n.textContent,rect:n.getBoundingClientRect().toJSON()}));const contained=outside.length===0;
     const tags=[...board.querySelectorAll('.nbsl-3d-name.nbsl-current')].map(n=>n.getBoundingClientRect());
     const lane=board.querySelector('.nbsl-3d-names')?.getBoundingClientRect();
     const wide=!!board.dataset.overview;
     const laneSeparate=wide?tags.length===0&&lane?.height===0:!sr||!!lane&&lane.top>=sr.bottom+1&&tags.every(b=>b.top>=sr.bottom+1&&b.bottom<=lane.bottom+1);
     const map=board.querySelector('.nbsl-position-map'),activePosition=map?.querySelector('.nbsl-map-active')?.dataset.pos;
     const disjoint=tags.every((a,i)=>tags.slice(0,i).every(b=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1));
     const header=board.querySelector('.nbsl-header'),team=header.querySelector('.nbsl-team'),sideBadge=header.querySelector('.nbsl-side'),hr=header.getBoundingClientRect(),tr=team.getBoundingClientRect(),srBadge=sideBadge.getBoundingClientRect();
     const teamFits=tr.width>0&&tr.height>0&&team.scrollHeight<=team.clientHeight+1&&team.scrollWidth<=team.clientWidth+1&&tr.right<=srBadge.left+1&&tr.top>=hr.top-1&&tr.bottom<=hr.bottom+1&&hr.left>=br.left-1&&hr.right<=br.right+1;
     if(!teamFits)throw Error('Team header clipped: '+JSON.stringify({name:team.textContent,header:hr.toJSON(),team:tr.toJSON(),badge:srBadge.toJSON(),scroll:[team.scrollWidth,team.scrollHeight],client:[team.clientWidth,team.clientHeight]}));
     const live=layer.dataset.lineupMode==='live',actors=r.players.filter(a=>a.root.visible);
     let min=Infinity,clipped=0;const projected=[];
     if(live&&sr){
      const T=await import('/vendor/three.module.min.js'),cv=r.canvas.getBoundingClientRect();
      for(const a of actors){
       a.root.updateWorldMatrix(true,true);const box=new T.Box3(),part=new T.Box3();
       a.root.traverseVisible(m=>{if(!m.isMesh||!m.geometry||m.material?.visible===false||m.material?.opacity===0)return;if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();if(m.geometry.boundingBox)box.union(part.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));});
       if(box.isEmpty())continue;const pts=[];
       for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const q=new T.Vector3(x,y,z).project(r.camera);pts.push({x:cv.left+(q.x*.5+.5)*r.width,y:cv.top+(-q.y*.5+.5)*r.height});}
       const l=Math.min(...pts.map(q=>q.x)),right=Math.max(...pts.map(q=>q.x)),t=Math.min(...pts.map(q=>q.y)),b=Math.max(...pts.map(q=>q.y));min=Math.min(min,b-t);projected.push({left:l,right,top:t,bottom:b});
       if(l<sr.left-2||right>sr.right+2||t<sr.top-2||b>sr.bottom+2)clipped++;
      }
     }
     const gap=NightStartingLineup.rectGap(projected),sel=NightStartingLineup.selection(NightIntro.frame(p.game)),rows=NightStartingLineup.roster(p.game,'home');
     const overview=NightStartingLineup.entryOverview(sel,rows);const members=NightStartingLineup.membersFor(rows,sel);const positionCorrect=p.style!==9||!!map&&map.querySelectorAll('[data-pos]').length===10&&activePosition===rows[members[0]]?.pos&&map.getAttribute('aria-label')?.includes(NightStartingLineup.fullPos(activePosition,'ja'));
     const modelTagOverlap=projected.some(a=>tags.some(b=>!(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top)));
     const entryDirection=actors.every(a=>!a._lineupEntry||Math.abs(Math.sin(a.root.rotation.y-a._lineupEntry.facing))<.001&&Math.cos(a.root.rotation.y-a._lineupEntry.facing)>.999);
     return {overview,expectedActors:members.length,entryDirection,readyKey:r.canvas.dataset.lineupReadyKey,rawTags:r.canvas.dataset.lineupTags,failedKey:r._lineupFailedKey,slot:sr?.toJSON(),lane:lane?.toJSON(),cameraKey:r._lineupCamera?.key,cameraFound:!!r._lineupCamera?.pos,cameraRejected:r._lineupCamera?.rejected,canvas:r.canvas.getBoundingClientRect().toJSON(),laneSeparate,positionCorrect,modelTagOverlap,style:p.style,cut:NightStartingLineup.groupFor(sel,rows),direction:board.dataset.direction,modelDirection:r.canvas.dataset.lineupDirection,modelGap:Number.isFinite(gap)?gap:null,side:board.querySelector('.nbsl-side').textContent,mode:layer.dataset.lineupMode,contained,outside,board:br.toJSON(),disjoint,cards:cards.length,tags:tags.length,actors:actors.length,clipped,min:Number.isFinite(min)?min:0,slotHeight:sr?.height||0,slotWidth:sr?.width||0,positioned:board.querySelector('.nbsl-3d-names')?.dataset.positioned,lighting:r.canvas.dataset.lineupLighting,portraitPixels:[...board.querySelectorAll('.nbsl-face')].filter(visible).map(n=>n.width),duration:p.duration};
    });
    metrics.push({family,layout,...result});if(style>=6&&result.mode!=='live')console.log('FALLBACK',JSON.stringify(result));
    assert(result.contained&&(result.cards>0||result.overview&&result.mode==='live'),JSON.stringify(result));
    if(style<6){assert.equal(result.mode,'cards');assert(result.portraitPixels.every(x=>x===512));}
    else if(result.mode==='live'){
     assert(result.laneSeparate&&result.positionCorrect&&!result.modelTagOverlap,JSON.stringify(result));
     assert(result.actors>0&&result.actors===result.expectedActors&&result.actors<=(result.overview?10:[7,8,9].includes(style)?1:2)&&result.tags===(result.overview?0:result.actors)&&result.positioned==='true'&&result.lighting==='portrait'&&result.disjoint&&result.direction===result.modelDirection,JSON.stringify(result));
     if(style===8)assert(result.entryDirection,JSON.stringify(result));
     if(result.actors>1)assert(result.modelGap>=(result.overview?-.01:4),JSON.stringify(result));
     assert(result.clipped===0&&result.min>=(result.overview?7:Math.max(16,Math.min(40,result.slotHeight*.16,result.slotWidth*.20/result.actors))),JSON.stringify(result));live++;liveCuts.add(result.cut);
    }else {assert.equal(result.mode,'fallback');assert(result.laneSeparate&&result.positionCorrect,JSON.stringify(result));}
    if(style===8){const name=result.overview||'individual';if(!entryScreens.has(name)&&(result.mode==='live'||result.overview)){await page.locator('#lineup-preview-stage').screenshot({path:'tests/screenshots/lineup-quality/'+family+'-'+layout+'-09-'+name+'.png',timeout:45000});entryScreens.add(name);}}
    if(!captured&&(style<6||result.mode==='live'||phase===phases.at(-1))){
     await page.locator('#lineup-preview-stage').screenshot({path:'tests/screenshots/lineup-quality/'+family+'-'+layout+'-'+String(style+1).padStart(2,'0')+'.png',timeout:45000});captured=true;
    }
   }
   if(style===8){for(let i=0;i<groups;i++)assert(liveCuts.has(i),'Missing live individual entry: '+family+'/'+layout+'/'+i);}
   else if(style>=6)assert(liveCuts.size===groups,'Missing live 3D cut: '+family+'/'+layout+'/'+style+' '+JSON.stringify([...liveCuts])+' / '+groups);
  }
  // Inspect the integrated first-inning sequence separately from the ten
  // individual style previews, with both sides using the tested model family.
  await page.locator('#lp-away').selectOption(ids[family]);
  await page.locator('#lp-style').selectOption('10');
  for(const half of ['top','bottom']){
   await page.locator('#lp-half').selectOption(half);
   // The integrated preview normally starts at the lineup. Explicitly
   // render its surrounding real-match scenes to catch leaked actors,
   // including the independent shadow meshes, before the first entrance.
   const opening=await page.evaluate(()=>{
    const p=__lineupQA.preview(),g=p.game,r=__lineupQA.renderer,plan=NightIntro.plan(g),oldTime=g.time,oldPhase=g.phaseTime,out=[];
    try{
     for(const scene of plan.scenes.filter(s=>s.kind!=='lineup'||s.lineupRole==='attack')){
      for(const u of [.01,.5,.99]){
       g.phaseTime=scene.start+Math.floor((scene.end-scene.start)*u);g.time=g.phaseTime;r.render(g,g.time);
       const actors=r.players.filter(a=>a.root.visible),shadows=r.players.filter(a=>a.shadow.visible);
       out.push({kind:scene.kind,role:scene.lineupRole||'',actors:actors.length,shadows:shadows.length,ball:r.ball.visible,halo:r.ballHalo.visible,field:actors.filter(a=>a.team===plan.field).length,batter:r.batter.root.visible&&r.batter.team===plan.bat});
      }
     }
    }finally{g.phaseTime=oldPhase;g.time=oldTime;p.dirty=true;}
    return out;
   });
   assert.equal(opening.length,half==='top'?12:6);
   for(const f of opening){
    if(f.kind==='playball'){assert.equal(f.actors,10,JSON.stringify(f));assert.equal(f.shadows,10);assert.equal(f.field,9);assert(f.batter);}
    else{assert.equal(f.actors,0,JSON.stringify(f));assert.equal(f.shadows,0);}
    assert(!f.ball&&!f.halo,JSON.stringify(f));
   }
   const steps=await page.evaluate(()=>{
    const p=__lineupQA.preview(),scenes=NightIntro.plan(p.game).scenes.filter(s=>s.kind==='lineup'),d=scenes[0],a=scenes[1],S=NightStartingLineup,sel=S.selection(NightIntro.frame({...p.game,phaseTime:d.start+1})),rows=S.roster(p.game,sel.side,sel.role),b=S.groupBounds(sel,rows);
    const at=(i,u)=>Math.floor((d.start-p.scene.start+(d.end-d.start)*(b[i][0]+(b[i][1]-b[i][0])*u))/20)*20;
    return [...Array.from({length:b.length},(_,i)=>{
     const stop=S.arrivalProfiles[S.arrivalMotion(sel,i,rows)].stop;
     return [{time:at(i,.10),role:'defense',shot:'approach',cut:i},{time:at(i,.50),role:'defense',shot:i===0?'first':i===b.length-1?'last':'single',cut:i},{time:at(i,stop-.012),role:'defense',shot:'pre-stop',cut:i},{time:at(i,stop+.012),role:'defense',shot:'post-stop',cut:i},{time:at(i,stop+(1-stop)*.50),role:'defense',shot:'pose',cut:i}];
    }).flat(),{time:d.end-p.scene.start-20,role:'defense',shot:'end',cut:b.length-1},{time:a.start-p.scene.start+100,role:'attack',shot:'reveal'},{time:a.end-p.scene.start-100,role:'attack',shot:'complete'}];
   });
   const motions=new Set(),cameraByCut=new Map(),stopByCut=new Map();
   for(const q of steps){
    await page.evaluate(t=>{const p=__lineupQA.preview();p.elapsed=t;p.playing=false;p.last=0;p.dirty=true;},q.time);
    await page.waitForFunction(t=>{const p=__lineupQA.preview();return p&&!p.playing&&!p.dirty&&p.elapsed===t;},q.time,{timeout:30000});
    const r=await page.evaluate(()=>{
     const p=__lineupQA.preview(),f=NightIntro.frame(p.game),sel=NightStartingLineup.selection(f),rows=NightStartingLineup.roster(p.game,sel.side,sel.role),b=p.content.querySelector('.nbsl');
     const liveActors=__lineupQA.renderer.players.filter(a=>a.root.visible),solo=liveActors[0],target=solo&&NightGame.positions(p.game.park).find(v=>v[0]===rows[solo._lineupIndex]?.pos);
     const entry=solo?._lineupEntry,routeCorrect=!!target&&entry?.segment==='arrival'&&entry.to.every((v,i)=>Math.abs(v-target[i+1])<.001)&&Math.hypot(solo.root.position.x-target[1],solo.root.position.z-target[2])<=4.001;
     const pose=entry?.motion,poseProgress=entry?.poseProgress,validPose=!!NightStartingLineup.arrivalProfiles[pose],gait=entry?.gait;
     const renderer=__lineupQA.renderer,c=renderer.camera,shot=renderer._lineupCamera;
     const camera=solo&&shot?.pos?{offset:[c.position.x-solo.root.position.x,c.position.y,c.position.z+solo.root.position.z],rotation:c.quaternion.toArray(),baseFov:shot.fov}:null;
     const ground=solo&&entry?{bottom:renderer.measureLineupActor(solo)?.min.y,floor:solo._lineupGroundFloor}:null;
     const joints=entry?[solo.root.position.y,...solo.body.position.toArray(),...solo.body.rotation.toArray().slice(0,3),...solo.head.rotation.toArray().slice(0,3),...solo.hands.flatMap(h=>h.position.toArray()),...solo.feet.flatMap(f=>f.position.toArray())]:null;
     return {role:b.dataset.lineupRole,side:sel.side,style:sel.style,rows:rows.length,dh:rows.some(r=>r.pos==='DH'),mode:p.layer.dataset.lineupMode,overview:b.dataset.overview||'',revealed:b.querySelectorAll('.nbsl-led-revealed').length,highlight:b.querySelector('.nbsl-led-highlight .nbsl-meta')?.textContent,actors:liveActors.length,routeCorrect,pose,poseProgress,validPose,gait,camera,joints,ground,gaitWeight:entry?.gaitWeight};
    });
    assert.equal(r.role,q.role);assert.equal(r.rows,9);assert.equal(r.side,q.role==='defense'?(half==='top'?'home':'away'):(half==='top'?'away':'home'));
    if(q.role==='defense'){assert.equal(r.style,'3d-entrance');assert(!r.dh);assert.equal(r.overview,'');assert.equal(r.mode,'live');assert.equal(r.actors,1);assert(r.routeCorrect,'continuous arrival must stay close to actual field position');
     assert(r.camera&&r.joints,'expected live 3D rig and shot');
     assert(r.ground&&r.ground.bottom>=r.ground.floor+.010,'visible model must remain above the ground: '+JSON.stringify(r.ground));
     const before=cameraByCut.get(q.cut);
     if(before){
      assert(Math.hypot(...r.camera.offset.map((v,i)=>v-before.offset[i]))<.02,'camera must track without a position jump');
      const dot=Math.abs(r.camera.rotation.reduce((sum,v,i)=>sum+v*before.rotation[i],0));assert(dot>.99998,'camera must not change angle within a cut');
      assert(r.camera.baseFov>=before.baseFov-.001&&r.camera.baseFov-before.baseFov<=2.001,'no abrupt zoom or zoom oscillation');
     }
     cameraByCut.set(q.cut,r.camera);
     if(q.shot==='pre-stop')stopByCut.set(q.cut,r);
     if(q.shot==='post-stop'){
      const pre=stopByCut.get(q.cut);assert(pre&&r.gaitWeight===0&&pre.gaitWeight<.08,'eased stance transition');
      assert(Math.max(...r.joints.map((v,i)=>Math.abs(v-pre.joints[i])))<.22,'no one-frame rig snap at arrival');
     }
     if(q.shot==='pose'){assert(r.poseProgress>.25);assert(r.validPose);motions.add(r.pose);}}
    else{assert.equal(r.style,'scoreboard');assert.equal(r.mode,'cards');if(q.shot==='complete'){assert.equal(r.revealed,9);assert.equal(r.highlight,undefined,'no highlighted batter after the full order is shown');}else assert(r.revealed>0&&r.revealed<9);}
    if(['first','last','complete'].includes(q.shot)||q.shot==='pose'&&q.cut<6)await page.locator('#lineup-preview-stage').screenshot({path:'tests/screenshots/lineup-quality/'+family+'-'+layout+'-integrated-'+half+'-'+q.shot+(q.shot==='pose'?'-'+q.cut:'')+'.png',timeout:45000});
   }
   assert(motions.size>=8,'distinct finishing motions rendered');for(const id of ['pitch-windup','catcher-set','fly-catch'])assert(motions.has(id));assert(['ground-ball','first-stretch','quick-throw'].some(id=>motions.has(id)));
  }
 }
 await page.locator('#lp-style').selectOption('8');
 await page.locator('#lp-side').selectOption('home');
 const patterns=await page.evaluate(()=>NightStartingLineup.arrivalMotions);
 for(const id of patterns){
  await page.locator('#lp-motion').selectOption(id);
  const time=await page.evaluate(()=>Math.floor(__lineupQA.preview().duration*.82));
  await page.evaluate(t=>{const p=__lineupQA.preview();p.elapsed=t;p.playing=false;p.last=0;p.dirty=true;},time);
  await page.waitForFunction(t=>{const p=__lineupQA.preview();return p&&!p.playing&&!p.dirty&&p.elapsed===t;},time,{timeout:30000});
  const r=await page.evaluate(()=>{const p=__lineupQA.preview(),r=__lineupQA.renderer,a=r.players.find(x=>x.root.visible);return {mode:p.layer.dataset.lineupMode,id:a?._lineupEntry?.motion,bottom:a?r.measureLineupActor(a)?.min.y:null,floor:a?._lineupGroundFloor};});
  assert.equal(r.mode,'live',JSON.stringify(r));assert.equal(r.id,id);assert(r.bottom>=r.floor+.010,JSON.stringify(r));
 }
 await page.locator('#modal-content .close-button').click();assert.equal(await page.locator('#stage > #game-canvas').count(),1);
 assert.deepEqual(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),saveKeys),before);
 if(family==='human')for(const half of ['top','bottom'])assert.deepEqual(await page.evaluate(h=>__lineupQA.testSkip(h),half),{contentIgnored:true,rootIgnored:true,skipped:true});
 assert.deepEqual(errors,[]);
 console.log('PASS lineup screenshot matrix',family,JSON.stringify(metrics));
}finally{await browser?.close();await new Promise(r=>server.close(r));}
