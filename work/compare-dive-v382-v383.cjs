'use strict';
// Diagnostic comparison, not a CI gate: run from the repository root.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),assert=require('node:assert/strict');
const project=path.resolve('source/NIGHTBALL-v56'),baseline=path.resolve(process.argv[2]||'../bbg-baseline/source/NIGHTBALL-v56'),helper=require(path.join(project,'tests/helpers/action-fixtures-v383.cjs'));
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
process.chdir(project);helper.loadEngine();
(async()=>{
 const {r:current,T}=await helper.mathRenderer(),{StadiumRenderer:Baseline}=await import(path.join(baseline,'dist/stadium3d.js')),{r:old}=await helper.mathRenderer();Object.setPrototypeOf(old,Baseline.prototype);
 // The active dive block was byte-equivalent before the current action-pivot
 // repair. Reuse that block with each rig's own poseArm/animate methods to
 // recover the pre-repair comparison while the shared renderer is edited.
 current.poseFielder=Baseline.prototype.poseFielder;
 // The two renderer prototypes see precisely the same current engine state
 // and global helper versions. This isolates presentation, not rule changes.
 helper.loadEngine();
 const {presentationGround}=await import(path.join(project,'dist/visual-foundation.js'));
 const hash=digest(path.join(project,'dist/stadium3d.js')),originalRandom=Math.random,dt=1000/60,records=[];
 try{for(const family of ['human','mochi']){
  const config=helper.fixtures.find(f=>f.family===family&&f.kind==='dive');Math.random=helper.seeded(config.seed);const preview=helper.createGame(config),previewField=preview.field;let subject;
  for(let i=0;i<1500&&preview.field===previewField&&!subject;i++){preview.update(dt);subject=helper.actionSubject(preview,'dive');}assert(subject);
  const side=preview.side==='home'?'away':'home',profile=preview.fielder(preview.field.fielders[subject.index].name,side),actors=[];
  Math.random=originalRandom;
  for(const renderer of [old,current]){const actor=renderer.makePlayer('fielder',side,7);renderer.players=[actor];renderer.fielders=Array(9).fill(null);renderer.fielders[subject.index]=actor;renderer.runners=[];renderer.foleyContacts=[];renderer.qualityBudget={level:0};renderer.styleGamePlayer(actor,preview,side,profile);actor.motionStyle=NightGame.movementStyle(profile);actors.push(actor);}
  Math.random=helper.seeded(config.seed);const g=helper.createGame(config),field=g.field,samples=[];let last=-Infinity;
  const minimum=(r,a)=>{r.scene.updateMatrixWorld(true);let min=Infinity;const parts=[];a.body.traverseVisible(m=>{if(!m.isMesh)return;m.geometry.computeBoundingBox();const box=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);if(box.min.y<min)min=box.min.y;parts.push({type:m.geometry.type,min:box.min.y});});return {min,floor:presentationGround(a.root.position.x,a.root.position.z,g.park),root:a.root.position.toArray(),body:a.body.position.toArray(),rotation:a.body.rotation.toArray().slice(0,3),lowest:parts.sort((a,b)=>a.min-b.min).slice(0,3)};};
  for(let i=0;i<1500&&g.field===field;i++){
   g.update(dt);if(g.field!==field)break;const model=field.fielders[subject.index],elapsed=field.elapsed+(g.phase==='result'?g.phaseTime/1000:0),age=elapsed-subject.at,before=JSON.stringify(g.snapshot());
   if(age>1.05)break;if(age<0||model.action?.type!=='dive'||age>=.92)continue;
   // Supply exactly the same direction, pace and movement values to both rigs.
   const lastActor=actors[1],dx=model.x-lastActor.lastX,dz=model.y-lastActor.lastZ,focus=field.throw?.fromIndex===subject.index?field.throw.to:field.ball,angle=model.running&&Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):Math.hypot(focus.x-model.x,focus.y-model.y)>.05?Math.atan2(focus.x-model.x,focus.y-model.y):lastActor.root.rotation.y,turn=Math.atan2(Math.sin(angle-lastActor.root.rotation.y),Math.cos(angle-lastActor.root.rotation.y)),motion=NightPlayFeel.movePose(model.moveSpeed??model.speed,model.running,turn),pace=Math.max(.35,Math.min(1.27,motion.pace||.55)),poses=[];
   for(const [j,r] of [old,current].entries()){
    const a=actors[j];r._renderGame=g;r.styleGamePlayer(a,g,side,profile);a.liveGait=field;r.animatePlayer(a,model.x,model.y,angle,g.time,model.running,0,pace);a.liveGait=null;if(model.running){a.body.rotation.x+=motion.lean*.42;a.body.rotation.z+=motion.bank;}r.poseFielder(a,subject.index,field,elapsed);a.lastX=model.x;a.lastZ=model.y;
    const raw=minimum(r,a);if(r.finishPlayerPresentation)r.finishPlayerPresentation(g,g.time);poses.push({raw,finished:minimum(r,a)});
   }
   assert.equal(JSON.stringify(g.snapshot()),before);
   if(age>=-.001&&age-last>=.06){samples.push({age,elapsed,phase:g.phase,action:model.action,arguments:{x:model.x,z:model.y,angle,time:g.time,running:model.running,pace},baseline:poses[0],current:poses[1]});last=age;}
   if(age>=1.05)break;
  }
  assert(samples.length>=5);records.push({config,subject,samples,summary:{baselineRaw:Math.min(...samples.map(x=>x.baseline.raw.min-x.baseline.raw.floor)),currentRaw:Math.min(...samples.map(x=>x.current.raw.min-x.current.raw.floor)),currentFinished:Math.min(...samples.map(x=>x.current.finished.min-x.current.finished.floor))}});for(const a of actors)a.root.visible=false;
 }}finally{Math.random=originalRandom;}
 const report={createdAt:new Date().toISOString(),scope:'Numeric comparison of baseline/current real rigs and animatePlayer, fed identical naturally occurring current-engine dive states and arguments. The pre-repair dive block was identical in both revisions, so baseline poseFielder is called with each rig\'s own poseArm while the current action-pivot repair proceeds separately. Current finishPlayerPresentation is recorded below. Globals deliberately restored to the current engine after importing baseline. No WebGL raster, no full baseline gameplay comparison.',limitations:['The initial continuous baseline probe hit its existing poseFielder h.toArray error on a separate receiving branch. This requested comparison samples only active natural dive frames; no claim that the baseline completed a full action/game sequence.'],baselineRenderer:digest(path.join(baseline,'dist/stadium3d.js')),currentRenderer:hash,currentRendererUnchanged:hash===digest(path.join(project,'dist/stadium3d.js')),currentFinish:current.finishPlayerPresentation.toString(),records};
 fs.writeFileSync(path.resolve('../../work/dive-baseline-v383.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({currentRendererUnchanged:report.currentRendererUnchanged,records:records.map(r=>({family:r.config.family,...r.summary}))},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
