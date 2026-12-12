'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{loadEngine,seeded,mathRenderer}=require('./helpers/action-fixtures-v383.cjs'),{surfaceGap}=require('./helpers/mesh-contact-v383.cjs');
loadEngine();
(async()=>{
 const {r,T}=await mathRenderer(),{PlayReview}=await import('../dist/play-review.js'),{applyReplayCamera}=await import('../dist/field-camera.js'),{contactHandoff}=await import('../dist/visual-foundation.js');
 // Reconstruct the old axis-centre alignment in a local diagnostic function.
 // No runtime method/file or recorded ball/contact descriptor is replaced.
 const oldSource=r.alignBatContact.toString().replace(/  \/\/ The recorded point is the official ball centre[\s\S]*?  const grip=/,'  const grip=').replace('clampLength(0,.24)','clampLength(0,.16)');
 const beforeAlign=new Function('T','Y','clamp','batGripOffset','return function '+oldSource)(T,new T.Vector3(0,1,0),(n,a,b)=>Math.max(a,Math.min(b,n)),(actor,index)=>index===(actor.batHand==='L'?1:0)?.015:-.135);
 const originalRandom=Math.random,report={limits:'Actual recorder interpolation and actual THREE batter pose methods. Contact data is created by real attempts at normalized timing delta 0 and -0.055. No WebGL raster, scene obstruction or screenshot readability assertion.',cases:[]};
 try{for(const source of ['actual-attempt-on-time','actual-attempt-055']){
  Math.random=seeded(383654);const g=new NightGame('match','standard',()=>{},{qualityMatch:true,userHome:true,homeTeamId:'owls',awayTeamId:'foxes',innings:1,park:'school-district-east',weather:'clear',wind:0,conditionSeed:'replay-contact383'}),review=new PlayReview();
  Math.random=seeded(6);g.createPitch(NightGame.TYPES[0],{x:0,y:0});g.setPhase('windup');g.phaseTime=0;review.capturePitch(g);g.time+=300;g.phaseTime=300;review.capturePitch(g);g.setPhase('pitch');g.pitch.progress=0;review.capturePitch(g);g.time+=350;g.phaseTime=350;g.pitch.progress=.65;review.capturePitch(g);g.time+=190;g.phaseTime=540;g.pitch.progress=1;g.pitch.swung=true;g.swingAge=0;review.capturePitch(g);
  g.attempt({x:g.pitch.targetX,y:g.pitch.targetY},true,source.endsWith('055')?-.055:0,false);
  assert(g.field?.contact3D,'actual field contact is required');
  const contactInput={qualityFinite:Number.isFinite(g.hit.contactQuality),coreFinite:Number.isFinite(g.hit.contactCore),power:g.hit.powerContact,contact3D:!!g.field.contact3D};
  assert(contactInput.qualityFinite&&contactInput.coreFinite&&contactInput.power);
  review.capture(g);for(let n=0;n<1800&&!g.field.resolved;n++){g.update(16);review.capture(g);}assert(g.field.resolved);review.capture(g,true);review.captureOutcome(g);g.phase='ended';review.finalize(g);const clip=review.highlights(g)[0];assert(clip);assert(review.openHighlight(g,clip.id,'contact'));
  const actor=r.makePlayer('batter',g.side,g.batter.no);r.batter=actor;r.players=[actor];const samples=[];
  for(const ms of [0,40]){
   const playback=review.playback;playback.clock=playback.leadDuration+ms/1000;playback.index=0;playback.pitchIndex=0;const state=review.frame(0),p=state.game,f=p.field;assert.equal(p.phase,'field');assert(f.contact3D);const official=JSON.stringify(g.snapshot());
   r._renderGame=p;r.styleGamePlayer(actor,p,p.side,p.batter);const left=p.battingHand==='L';
   actor.batHand=p.battingHand;actor.pitchProgress=0;actor.batForm=NightGame.battingForm(p.batter);actor.swingActive=!f.pitchLoose;actor.bunting=!f.pitchLoose&&(!!p.hit?.buntContact||!!p.bunt);actor.powerSwing=!!p.hit?.powerContact;actor.contactVisual=NightPlayFeel.swingVisual(p.hit,f.elapsed);actor.missedSwing=false;actor.swingTiming=0;
   const pose=()=>{r.animatePlayer(actor,left?1.65:-1.65,-.25,left?-.65:.65,state.time,false,.13+f.elapsed*1.5);r.finishPlayerPresentation(p,state.time);};
   let beforeFixGap=null;if(ms===0){pose();beforeAlign.call(r,actor,f.elapsed,f.contact3D);r.scene.updateMatrixWorld(true);beforeFixGap=surfaceGap(T,actor.bat,r.scene.localToWorld(new T.Vector3(f.contact3D.point.x,f.contact3D.point.y,f.contact3D.point.z)),.078*NightFieldVisuals.BALL_MESH_SCALE);assert(beforeFixGap<-.05,'old axis-centre rule must fail the real surface criterion');}
   pose();r.alignBatContact(actor,f.elapsed,f.contact3D);r.scene.updateMatrixWorld(true);
   const world=point=>r.scene.worldToLocal(actor.bat.localToWorld(new T.Vector3(...point))),grip=world([0,0,0]),barrel=world([0,.42,0]),tip=world([0,1,0]),ball=new T.Vector3(f.contact3D.point.x,f.contact3D.point.y,f.contact3D.point.z),segment=tip.clone().sub(barrel),nearest=barrel.clone().addScaledVector(segment,Math.max(0,Math.min(1,ball.clone().sub(barrel).dot(segment)/segment.lengthSq())));
   const axis=new T.Vector3(0,1,0).applyQuaternion(actor.bat.quaternion),front=left?1:0,handGap=Math.max(...actor.hands.map((hand,i)=>hand.position.distanceTo(actor.bat.position.clone().addScaledVector(axis,i===front?.015:-.135))));
   const visibleMeshes=[];actor.bat.traverseVisible(mesh=>{if(mesh.isMesh)visibleMeshes.push(mesh.uuid);});const finite=[...actor.root.position.toArray(),...actor.body.position.toArray(),...actor.body.quaternion.toArray(),...actor.bat.position.toArray(),...actor.bat.quaternion.toArray(),...actor.hands.flatMap(hand=>hand.position.toArray())].every(Number.isFinite);
   const cameraApplied=applyReplayCamera(r,p),pixel=point=>{const q=new T.Vector3(point.x,point.y,-point.z).project(r.camera);return [(q.x+1)*195,(1-q.y)*422];},a=pixel(grip),b=pixel(tip),batPixels=Math.hypot(a[0]-b[0],a[1]-b[1]);
   const sample={ms,elapsed:f.elapsed,swingAge:p.swingAge,role:actor.role,rootVisible:actor.root.visible,batVisible:actor.bat.visible,batMeshes:visibleMeshes.length,powerSwing:actor.powerSwing,finite,handGap,barrelToRecordedContact:ball.distanceTo(nearest),grip:grip.toArray(),tip:tip.toArray(),contactPoint:ball.toArray(),cameraApplied,cameraFov:r.camera.fov,projectedBatPixels:batPixels,worldBatLength:grip.distanceTo(tip)};samples.push(sample);
   assert(finite);assert(actor.root.visible&&actor.bat.visible&&visibleMeshes.length>0);assert(handGap<.002);assert(grip.distanceTo(tip)>.5);assert(cameraApplied&&batPixels>40,'contact camera preserves a readable projected bat');assert.equal(JSON.stringify(g.snapshot()),official);
   const rendered=contactHandoff({x:f.ball.x,y:f.ball.z+.08,z:f.ball.y},f.contact3D.point,f.elapsed,{x:f.ball.vx,y:f.ball.vz,z:f.ball.vy});sample.renderedBall=rendered;sample.beforeFixGap=beforeFixGap;sample.surfaceGap=surfaceGap(T,actor.bat,r.scene.localToWorld(new T.Vector3(rendered.x,rendered.y,rendered.z)),.078*NightFieldVisuals.BALL_MESH_SCALE);if(ms===0){assert(Math.abs(sample.surfaceGap)<.025,'real mesh surfaces must touch, not bury the ball centre in the bat');assert(new T.Vector3(rendered.x,rendered.y,rendered.z).distanceTo(ball)<1e-8,'contact keeps the official ball centre fixed');}else assert(sample.surfaceGap>=-.025,'the outgoing ball is separated from the visible bat');
  }
  report.cases.push({source,contactInput,samples});
  console.log('CONTACT POSE',JSON.stringify(report.cases.at(-1)));review.close();actor.root.visible=false;
 }
 report.passed=true;console.log('PASS recorded contact 0/40 ms: live recorder, field-role branch, visible bat mesh, finite pose, attached hands and no official state changes.');
 }catch(error){report.passed=false;report.error=error.stack;throw error;}
 finally{Math.random=originalRandom;fs.mkdirSync('work/replay-contact-pose-v383',{recursive:true});fs.writeFileSync('work/replay-contact-pose-v383/report.json',JSON.stringify(report,null,2));}
})().catch(error=>{console.error(error);process.exitCode=1;});
