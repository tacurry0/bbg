'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{loadEngine,seeded,fixtures,createGame,actionSubject,mathRenderer}=require('./helpers/action-fixtures-v383.cjs');
loadEngine();
(async()=>{
 const {r,T}=await mathRenderer(),{BallparkLife}=await import('../dist/ballpark-life.js'),originalRandom=Math.random,report={surfaces:[],natural:[],bench:[],limits:'Actual mark geometry/materials and natural engine-generated slide/dive/return events. Bench calls use the actual rig and reaction function without a GPU; separate browser captures verify rendering.'};
 const game=(weather='clear',park='night')=>new NightGame('match','standard',()=>{},{qualityMatch:true,homeTeamId:'owls',awayTeamId:'foxes',conditionSeed:'contact-marks383',park,weather,wind:0});
 const g=game(),actor={profileId:'mark-contact',team:'home',root:new T.Group()},other={profileId:'mark-other',team:'home',root:new T.Group()};r.qualityBudget={level:0};
 try{
  // Every surface has a short, light initial contact and a longer, darker
  // final trail. Updating one slot must not recolor any other slot or base.
  for(const surface of ['dirt','grass','artificial'])for(const wet of [false,true]){
   const life=new BallparkLife(r);life.reset(g);const before=JSON.stringify(g.snapshot()),rng=seeded(383331);Math.random=rng;
   const mesh=life.makeMark('slide',0,18.4,Math.PI/4,surface,wet,g.park,{age:0,span:.48}),material=mesh.material,early={length:mesh.scale.y,opacity:material.opacity},baseOpacity=life.markMats['slide/'+surface].opacity;
   const second=life.makeMark('slide',4,18.4,0,surface,wet,g.park,{age:.05,span:.48}),secondBefore={length:second.scale.y,opacity:second.material.opacity};
   assert.notEqual(material,second.material);life.slideShape(mesh,0,18.4,Math.PI/4,surface,wet,g.park,.24,.48);const middle={length:mesh.scale.y,opacity:mesh.material.opacity};
   life.slideShape(mesh,0,18.4,Math.PI/4,surface,wet,g.park,.48,.48);const late={length:mesh.scale.y,opacity:mesh.material.opacity};
   assert(early.length<middle.length&&middle.length<late.length);assert(early.opacity<middle.opacity&&middle.opacity<late.opacity);assert.equal(late.length,wet?1.72:2.35);assert.equal(mesh.material,material);assert.equal(life.markMats['slide/'+surface].opacity,baseOpacity);assert.deepEqual({length:second.scale.y,opacity:second.material.opacity},secondBefore);
   assert.equal(rng.calls(),0);assert.equal(Math.random,rng);assert.equal(JSON.stringify(g.snapshot()),before);report.surfaces.push({surface,wet,early,middle,late,isolatedMaterial:true});Math.random=originalRandom;
  }
  const rainGame=game('rain'),wetLife=new BallparkLife(r);wetLife.reset(rainGame);wetLife.mark(actor,'slide',0,18.4,0,rainGame,{age:.48,span:.48,angle:0});assert.equal(wetLife.slideMarks.get('home/mark-contact/slide').wet,true);assert.equal(wetLife.marks[0].scale.y,1.72);const life=new BallparkLife(r);life.reset(g);life.mark(actor,'slide',0,18.4,1,g,{age:.04,span:.48,angle:1});const event=life.slideMarks.get('home/mark-contact/slide'),mesh=event.mesh,initial={length:mesh.scale.y,opacity:mesh.material.opacity};
  life.mark(actor,'slide',0,18.4,1,g,{age:.35,span:.48,angle:1});assert.equal(life.markCursor,1);assert.equal(life.dirt.get('home/mark-contact'),.19);assert(mesh.scale.y>initial.length&&mesh.material.opacity>initial.opacity);
  const settled={length:mesh.scale.y,opacity:mesh.material.opacity,position:mesh.position.toArray()};
  for(const age of [.35,.35,.1])life.mark(actor,'slide',0,18.4,1,g,{age,span:.48,angle:1});assert.deepEqual({length:mesh.scale.y,opacity:mesh.material.opacity,position:mesh.position.toArray()},settled,'same or older action clock does not accumulate or rewind');
  life.mark(other,'slide',30,60,2,g,{age:.1,span:.48,angle:0});assert.equal(life.slideMarks.get('home/mark-other/slide').surface,'grass');assert.equal(life.dirt.get('home/mark-other')||0,0);
  life.mark(other,'slide',0,18.4,2,g,{age:.3,span:.48,angle:0});life.mark(other,'slide',0,18.4,2,g,{age:.4,span:.48,angle:0});assert.equal(life.markCursor,2);assert.equal(life.dirt.get('home/mark-other'),.19,'grass-to-soil contact stains once while the same trail grows');assert.equal(life.slideMarks.get('home/mark-other/slide').surface,'dirt');
  const replayBefore={cursor:life.markCursor,age:event.age,dirt:[...life.dirt],position:mesh.position.toArray(),opacity:mesh.material.opacity};life.update({...g,replayView:true,phase:'result',phaseTime:9000},9000);assert.deepEqual({cursor:life.markCursor,age:event.age,dirt:[...life.dirt],position:mesh.position.toArray(),opacity:mesh.material.opacity},replayBefore,'replay does not advance live trail time');
  for(let i=0;i<70;i++)life.mark(actor,'slide',0,18.4,'pool-'+i,g,{age:.1,span:.48,angle:0});assert.equal(life.marks.length,32);assert.equal(new Set(life.marks.map(m=>m._slideMaterial)).size,32);assert(life.slideMarks.size<=2);
  const reused={position:mesh.position.toArray(),length:mesh.scale.y,opacity:mesh.material.opacity};life.updateSlideMark(event,200,200,.48,g.park);assert.deepEqual({position:mesh.position.toArray(),length:mesh.scale.y,opacity:mesh.material.opacity},reused,'an old event cannot rewrite its reused pool slot');
  life.reset({...g,field:{},conditionSeed:'next-match'});assert.equal(life.slideMarks.size,0);assert.equal(life.dirt.size,0);assert(life.marks.every(m=>!m.visible&&m._slideEvent==null));
  // A play reset preserves visible marks and half-inning dirt but removes
  // the old event->slot association; a half reset hides and reuses the pool.
  const played=game();played.field={};life.reset(played);life.mark(actor,'slide',0,18.4,2,played,{age:.2,span:.48,angle:0});const beforePlay=life.marks.filter(m=>m.visible).length;played.field={};life.reset(played);assert.equal(life.slideMarks.size,0);assert.equal(life.marks.filter(m=>m.visible).length,beforePlay);assert.equal(life.dirt.get('home/mark-contact'),.19);played.inning++;life.reset(played);assert.equal(life.markCursor,0);assert(life.marks.every(m=>!m.visible));
  // Dense and sparse render schedules use the same absolute action age.
  // All action descriptors originate in the real game update, not this test.
  for(const config of fixtures.filter(c=>['slide','return','dive'].includes(c.kind))){
   Math.random=seeded(config.seed);const actual=createGame(config),field=actual.field;let subject;
   for(let i=0;i<1500&&actual.field===field&&!subject;i++){actual.update(1000/60);subject=actionSubject(actual,config.kind);}assert(subject);Math.random=originalRandom;
   const id=subject.role==='runner'?field.runners[subject.index].id:actual.fielder(field.fielders[subject.index].name).id,side=subject.role==='runner'?actual.side:actual.side==='home'?'away':'home',a={profileId:String(id),team:side,root:new T.Group()};r.players=[a];r.runners=Array(4).fill(null);r.fielders=Array(9).fill(null);(subject.role==='runner'?r.runners:r.fielders)[subject.index]=a;r.foleyContacts=[];
   const dense=new BallparkLife(r),sparse=new BallparkLife(r),snapshots=[];let sparseRendered=false,coldPhase=null;
   for(let i=0;i<90&&actual.field===field;i++){
    const age=field.elapsed+(actual.phase==='result'?actual.phaseTime/1000:0)-subject.at,before=JSON.stringify(actual.snapshot()),rng=seeded(383332);Math.random=rng;
    dense.update(actual,actual.time);if(age>=.30&&!sparseRendered){sparse.update(actual,actual.time);sparseRendered=true;coldPhase=actual.phase;}
    const e=dense.slideMarks.get(side+'/'+id+'/slide');if(e)snapshots.push({age,phase:actual.phase,length:e.mesh.scale.y,opacity:e.mesh.material.opacity,angle:e.angle,contactAge:e.age});
    if(sparseRendered){sparse.update(actual,actual.time);const s=sparse.slideMarks.get(side+'/'+id+'/slide');if(e&&s){assert.equal(e.mesh.scale.y,s.mesh.scale.y);assert.equal(e.mesh.material.opacity,s.mesh.material.opacity);}}
    assert.equal(rng.calls(),0);assert.equal(JSON.stringify(actual.snapshot()),before);Math.random=originalRandom;
    if(age>=.65)break;actual.update(1000/60);
   }
   assert(snapshots.length>=5&&sparseRendered);assert(snapshots.at(-1).length>snapshots[0].length&&snapshots.at(-1).opacity>snapshots[0].opacity);assert.equal(dense.markCursor,1);assert.equal(sparse.markCursor,1);assert.equal(snapshots.at(-1).length,2.35);
   const model=subject.role==='runner'?field.runners[subject.index]:field.fielders[subject.index];if(subject.role==='fielder'&&Math.hypot(model.action.dx,model.action.dy)>.001)assert.equal(snapshots[0].angle,Math.atan2(model.action.dx,model.action.dy));
   if(config.kind==='dive')assert.equal(coldPhase,'result','cold result render still uses the real contact clock');report.natural.push({...config,subject,coldPhase,samples:snapshots.length,early:snapshots[0],late:snapshots.at(-1),denseSparseEqual:true});dense.hide();sparse.hide();
  }
  // Reuse the actual renderer's rig/reaction path for the bench. Only the
  // call log wraps posePlayReaction; its original implementation still runs.
  Math.random=originalRandom;r.players=[];r.runners=[];r.fielders=[];r.qualityBudget={level:3,extras:6};r.camera.position.set(0,8,18);r.camera.lookAt(0,1,0);r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);
  const benchLife=new BallparkLife(r),benchGame=game(),profile=benchGame.teams.home.batters.find(p=>!benchGame.lineups.home.some(q=>q.id===p.id))||benchGame.lineups.home[0],originalPose=r.posePlayReaction,calls=[];r._renderGame=benchGame;r.posePlayReaction=function(...args){calls.push({kind:args[1],age:args[2],span:args[3]});return originalPose.apply(this,args);};
  const react=(homeScore,awayScore,phase,outcome,side='home',resolved=true)=>{benchGame.half='bottom';benchGame.homeScore=homeScore;benchGame.awayScore=awayScore;benchGame.phase=phase;benchGame.phaseTime=240;benchGame.field={outcome,resolved};const before=JSON.stringify(benchGame.snapshot());calls.length=0;benchLife.allocated=false;for(const a of benchLife.extra)if(a)a.root.visible=false;benchLife.supportActor(0,benchGame,side,profile,0,0,0,240,'bench');assert.equal(JSON.stringify(benchGame.snapshot()),before);return calls.map(c=>({...c}));};
  const close=react(1,1,'result','single'),wide=react(8,1,'result','single'),behind=react(0,1,'result','single');assert.equal(close[0].kind,'hit');assert(close[0].span>wide[0].span);assert(behind[0].span>wide[0].span);assert.deepEqual(react(1,1,'play-review','hr'),[]);assert.deepEqual(react(1,1,'result','hr','home',false),[]);assert.deepEqual(react(1,1,'result','single','away'),[]);assert.equal(react(1,1,'result','doubleplay','away')[0].kind,'hit');assert.equal(react(1,1,'result','groundout','home')[0].kind,'error');
  const settings=global.nightSettings;global.nightSettings={...settings,reduceMotion:true};assert.deepEqual(react(1,1,'result','single'),[]);global.nightSettings=settings;report.bench.push({close,wide,behind,pendingSilent:true,correctSide:true,reducedMotionSilent:true});
  benchLife.extra[0].root.visible=false;const primary=r.makePlayer('fielder','home',profile.no);r.styleGamePlayer(primary,benchGame,'home',profile);primary.root.visible=true;r.players.push(primary);benchLife.allocated=false;benchLife.supportActor(0,benchGame,'home',profile,0,0,0,240,'warmup-catcher');assert(!benchLife.extra[0].root.visible,'visible primary player cannot be duplicated in warm-up');primary.root.visible=false;
  benchLife.allocated=false;benchLife.supportActor(0,benchGame,'home',profile,0,0,0,240,'bench');assert(benchLife.extra[0].root.visible);benchLife.allocated=false;benchLife.supportActor(1,benchGame,'home',profile,0,0,0,240,'warmup-catcher');assert(!benchLife.extra[1]?.root.visible,'one reserve cannot appear in two support roles');r.posePlayReaction=originalPose;
  // Observe the real update's warm-up selection independently of camera
  // visibility: the chosen catcher must be a qualified non-lineup reserve.
  const selection=new BallparkLife(r),selected=[],selectionGame=game();selectionGame.phase='change';selectionGame.phaseTime=100;selection.readyStaff=()=>{selection.staff=Array.from({length:4},()=>({group:new T.Group(),shirt:{color:new T.Color()},arms:[{rotation:{}},{rotation:{}}]}));};selection.supportActor=(index,game,side,p,x,z,angle,time,kind)=>selected.push({side,p,kind});r.foleyContacts=[];r.players=[];r.frameAvg=16;r.graphicsRatio=1;selection.update(selectionGame,selectionGame.time);
  const defender=selectionGame.side==='home'?'away':'home',active=new Set(selectionGame.lineups[defender].map(p=>p.id));active.add(selectionGame.pitcher.id);const chosen=selected.find(s=>s.kind==='warmup-catcher');assert(chosen,'warm-up selection path is exercised');if(chosen.p){assert(!active.has(chosen.p.id));assert(chosen.p.pos==='C'||chosen.p.positions?.includes('C'));}report.bench.push({noPrimaryDuplicate:true,noSupportDuplicate:true,warmupCatcher:chosen.p?.id||null,activeCatcherExcluded:true});
  report.passed=true;console.log('PASS v383 contact-time trails: 6 surface/weather profiles, dense/sparse natural slide/dive/return, isolated materials, bounded slots, replay/reset/RNG/official invariance; score-aware bench and no duplicated active catcher.');
 }finally{Math.random=originalRandom;fs.mkdirSync('work/ballpark-contact-v383',{recursive:true});fs.writeFileSync('work/ballpark-contact-v383/report.json',JSON.stringify(report,null,2));}
})().catch(error=>{console.error(error);process.exitCode=1;});
