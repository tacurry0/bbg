'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{loadEngine,seeded,fixtures,createGame,actionSubject,mathRenderer}=require('./helpers/action-fixtures-v383.cjs');
loadEngine();
(async()=>{
 const {r,T}=await mathRenderer(),{runnerRenderPose}=await import('../dist/stadium3d.js'),{BallparkLife}=await import('../dist/ballpark-life.js'),{presentationGround}=await import('../dist/visual-foundation.js');
 r.qualityBudget={level:0};const originalRandom=Math.random,dt=1000/60,report={limits:'Actual game-generated actions and actual THREE pose/grounding/wear methods, including cold mark allocation. This numeric stage does not replace the separate full-renderer WebGL sequence or prove every family/action/weather combination. RNG invariance is scoped to these actor-pose and BallparkLife mark paths, not all THREE allocations.',cases:[],failures:[]};
 try{for(const config of fixtures){
  Math.random=seeded(config.seed);let preview=createGame(config),subject;const firstField=preview.field;
  for(let i=0;i<1500&&preview.field===firstField&&!subject;i++){preview.update(dt);subject=actionSubject(preview,config.kind);}
  assert(subject,'natural action is required '+JSON.stringify(config));
  Math.random=originalRandom;
  const actor=r.makePlayer(subject.role,subject.role==='runner'?'home':'away',7);r.players=[actor];r.fielders=Array(9).fill(null);r.runners=Array(4).fill(null);(subject.role==='runner'?r.runners:r.fielders)[subject.index]=actor;
  const profileFor=g=>subject.role==='runner'?g.lineups[g.side].find(p=>p.id===g.field.runners[subject.index].id):g.fielder(g.field.fielders[subject.index].name,g.side==='home'?'away':'home');
  r.styleGamePlayer(actor,preview,subject.role==='runner'?preview.side:preview.side==='home'?'away':'home',profileFor(preview));actor.motionStyle=NightGame.movementStyle(profileFor(preview));
  const life=r.life=new BallparkLife(r);
  const random=seeded(config.seed);Math.random=random;const g=createGame(config),field=g.field,samples=[];let elapsed=0,started=false,lastCaptured=-Infinity,resultColdVerified=false;
  const draw=()=>{
   const before=JSON.stringify(g.snapshot()),rngBefore=random.calls();r._renderGame=g;r.foleyContacts=[];
   r.styleGamePlayer(actor,g,subject.role==='runner'?g.side:g.side==='home'?'away':'home',profileFor(g));
   elapsed=field.elapsed+(g.phase==='result'?g.phaseTime/1000:0);actor.liveGait=field;
   if(subject.role==='runner'){
    const model=field.runners[subject.index],drawn=runnerRenderPose(model,g.baseCoords,elapsed),dx=drawn.x-actor.lastX,dz=drawn.y-actor.lastZ,angle=Math.hypot(dx,dz)>.002?Math.atan2(dx,dz):actor.root.rotation.y,target=model.target??model.progress,distance=Math.abs(target-model.progress)*27.44,brake=target===1&&model.batter?1:Math.max(.42,Math.min(1,.42+distance/4)),age=elapsed-(model.runTurn?.time??-10),turn=age>=0&&age<.24?1-.35*Math.sin(Math.PI*age/.24):1,pace=brake*Math.max(.62,Math.min(1.18,model.speed/7.45))*turn*(1+(model.runBoost||0)*1.6);
    r.animatePlayer(actor,drawn.x,drawn.y,angle,g.time,drawn.running,0,pace);actor.liveGait=null;r.poseRunner(actor,model,elapsed,field.ball,false,null);actor.lastX=drawn.x;actor.lastZ=drawn.y;
   }else{
    const model=field.fielders[subject.index],dx=model.x-actor.lastX,dz=model.y-actor.lastZ,focus=field.throw?.fromIndex===subject.index?field.throw.to:field.ball,angle=model.running&&Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):Math.hypot(focus.x-model.x,focus.y-model.y)>.05?Math.atan2(focus.x-model.x,focus.y-model.y):actor.root.rotation.y,turn=Math.atan2(Math.sin(angle-actor.root.rotation.y),Math.cos(angle-actor.root.rotation.y)),motion=NightPlayFeel.movePose(model.moveSpeed??model.speed,model.running,turn),pace=Math.max(.35,Math.min(1.27,motion.pace||.55));
    r.animatePlayer(actor,model.x,model.y,angle,g.time,model.running,0,pace);actor.liveGait=null;if(model.running){actor.body.rotation.x+=motion.lean*.42;actor.body.rotation.z+=motion.bank;}r.poseFielder(actor,subject.index,field,elapsed);actor.lastX=model.x;actor.lastZ=model.y;
   }
   r.finishPlayerPresentation(g,g.time);life.update(g,g.time);r.scene.updateMatrixWorld(true);
   if(config.kind==='dive'&&g.phase==='result'&&!resultColdVerified&&elapsed-subject.at<.55){const resultLife=new BallparkLife(r);resultLife.update(g,g.time);const key=actor.team+'/'+actor.profileId+'/slide';assert.equal(resultLife.stepKeys.get(key),field.fielders[subject.index].action.time,'first render after a natural catch resolves still stamps the dive event');const count=resultLife.markCursor;for(let i=0;i<4;i++)resultLife.update(g,g.time);assert.equal(resultLife.markCursor,count);resultLife.hide();resultColdVerified=true;}
   assert.equal(JSON.stringify(g.snapshot()),before,'pose/wear cannot change official game');assert.equal(random.calls(),rngBefore,'pose/wear cannot consume gameplay RNG');
   const soles=actor.feet.map((foot,i)=>{const box=new T.Box3().setFromObject(foot),p=foot.getWorldPosition(new T.Vector3()),floor=presentationGround(p.x,-p.z,g.park);return {i,grounded:!!actor._footState?.[i],min:box.min.y,floor,gap:box.min.y-floor};});
   const body=new T.Box3(),parts=[];actor.body.traverseVisible(mesh=>{if(mesh.isMesh){mesh.geometry.computeBoundingBox();const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);body.union(bounds);parts.push({name:mesh.name,type:mesh.geometry.type,min:bounds.min.y,part:actor.arms.indexOf(mesh)>=0?'arm':actor.forearms.indexOf(mesh)>=0?'forearm':actor.legs.indexOf(mesh)>=0?'leg':actor.shins.indexOf(mesh)>=0?'shin':mesh===actor.bat?'bat':mesh===actor.jerseyPlaceholder?'jersey':'body'});}});
   let actualGap=Infinity;const vertex=new T.Vector3();actor.body.traverseVisible(mesh=>{if(!mesh.isMesh)return;const p=mesh.geometry.attributes.position;const matrix=new T.Matrix4();for(let instance=0;instance<(mesh.isInstancedMesh?mesh.count:1);instance++){if(mesh.isInstancedMesh){mesh.getMatrixAt(instance,matrix);matrix.premultiply(mesh.matrixWorld);}else matrix.copy(mesh.matrixWorld);for(let i=0;i<p.count;i++){vertex.fromBufferAttribute(p,i).applyMatrix4(matrix);actualGap=Math.min(actualGap,vertex.y-presentationGround(vertex.x,-vertex.z,g.park));}}});
   const rootFloor=presentationGround(actor.root.position.x,actor.root.position.z,g.park),finite=[...actor.root.position.toArray(),...actor.body.position.toArray(),...actor.body.quaternion.toArray(),...actor.hands.flatMap(h=>h.position.toArray()),...actor.arms.flatMap(a=>a.quaternion.toArray()),...actor.forearms.flatMap(a=>a.quaternion.toArray())].every(Number.isFinite);
   return {age:elapsed-subject.at,elapsed,phase:g.phase,root:actor.root.position.toArray(),bodyPosition:actor.body.position.toArray(),localHands:actor.hands.map(h=>h.position.toArray()),motion:actor.motionStyle,runner:subject.role==='runner'?field.runners[subject.index]:null,bodyRotation:actor.body.rotation.toArray().slice(0,3),bodyMin:body.min.y,bodyBoundsGap:body.min.y-rootFloor,bodyGroundGap:actualGap,lowest:parts.sort((a,b)=>a.min-b.min).slice(0,3),soles,airborne:!!actor._airborne,finite,hands:actor.hands.map(h=>h.getWorldPosition(new T.Vector3()).toArray()),marks:life.markCursor,dirt:life.dirt.get(actor.team+'/'+actor.profileId)||0,model:actor.styleModel||'human'};
  };
  for(let i=0;i<1500&&g.field===field;i++){
   g.update(dt);if(g.field!==field)break;const actual=actionSubject(g,config.kind);if(actual)started=true;
   const sample=draw();if(started&&sample.age>=-.001&&(sample.age-lastCaptured>=.06||samples.length===0)){samples.push(sample);lastCaptured=sample.age;}
   if(started&&(sample.age>=(config.kind==='tag'?.42:config.kind==='slide'||config.kind==='return'?.56:1.05)||g.phase==='result'&&g.phaseTime>=500))break;
  }
  assert(started&&samples.length>=5,'natural action sequence is sampled '+config.kind);
  const beforeRepeat={marks:life.markCursor,dirt:[...life.dirt]},last=draw();for(let i=0;i<8;i++)draw();assert.deepEqual({marks:life.markCursor,dirt:[...life.dirt]},beforeRepeat,'same frame cannot add marks/dirt');
  assert(life.marks.length<=32);if(!samples.every(s=>s.finite)){report.cases.push({...config,subject,samples});throw Error('nonfinite pose '+config.family+'/'+config.kind);}
  const penetration=samples.flatMap(s=>s.soles.filter(f=>f.gap<-.012).map(f=>({age:s.age,gap:f.gap,i:f.i}))),bodyBuried=samples.filter(s=>!s.airborne&&s.bodyGroundGap<-.008).map(s=>({age:s.age,gap:s.bodyGroundGap}));
  if(penetration.length)report.failures.push({family:config.family,kind:config.kind,type:'sole penetration',samples:penetration});
  if(bodyBuried.length)report.failures.push({family:config.family,kind:config.kind,type:'body/hand below ground',samples:bodyBuried});
  if(['slide','dive','return'].includes(config.kind)){assert(samples.some(s=>s.marks>0),'a natural action must stamp its actual surface');const at=subject.role==='runner'?field.runners[subject.index]:field.fielders[subject.index],surface=NightMatchPolish.visualSurface(g.park,at.x,at.y);if(surface==='dirt')assert(samples.some(s=>s.dirt>0),'dirt actions affect this player');else assert(samples.every(s=>s.dirt===0),'a grass action must not add soil dirt');}
  if(config.kind==='dive')assert(resultColdVerified,'actual result continuation is covered');
  if(config.kind==='jump')assert(samples.some(s=>s.airborne&&s.root[1]>.3),'jump remains airborne');
  assert(samples.some(s=>Math.abs(s.bodyRotation[0])>.15||s.airborne),'action actually changes its pose');
  const oldProfile=actor.profileId,side=subject.role==='runner'?g.side:g.side==='home'?'away':'home',replacement=g.lineups[side].find(p=>p.id!==oldProfile);r.styleGamePlayer(actor,g,side,replacement);life.uniformWear(actor);assert.equal(life.dirt.get(side+'/'+replacement.id)||0,0,'replacement does not inherit previous dirt');
  life.reset({...g,conditionSeed:g.conditionSeed+'/next'});assert.equal(life.dirt.size,0);assert(life.marks.every(m=>!m.visible));
  report.cases.push({...config,subject,samples,repeatDeduplicated:true,resultColdVerified,substitutionClean:true,newMatchReset:true,markPool:life.marks.length});actor.root.visible=false;actor.shadow.visible=false;
  console.log('ACTION',config.family,config.kind,'samples',samples.length,'min sole',Math.min(...samples.flatMap(s=>s.soles.map(f=>f.gap))).toFixed(4),'min body',Math.min(...samples.map(s=>s.bodyGroundGap)).toFixed(4));
 }
 assert.deepEqual(report.failures,[],'actual action ground discrepancies must be reviewed');report.passed=true;console.log('PASS 10 natural human/mochi action sequences: finite real poses, ground support, airborne jump, RNG/official invariance and bounded/deduplicated/reset wear.');
 }catch(error){report.passed=false;report.error=error.stack;throw error;}
 finally{Math.random=originalRandom;fs.mkdirSync('work/action-poses-v383',{recursive:true});fs.writeFileSync('work/action-poses-v383/report.json',JSON.stringify(report,null,2));}
})().catch(error=>{console.error(error);process.exitCode=1;});
