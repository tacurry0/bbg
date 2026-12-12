'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const name of ['ratings-data','players','pennant','game','match-polish','play-feel'])require('../dist/'+name+'.js');
const make=()=>new NightGame('match','standard',()=>{},{userHome:false,park:'school-district-east',innings:1,conditionSeed:'replay-audio-lifecycle'});

(async()=>{
 const {PlayReview}=await import('../dist/play-review.js');
 const {replayCameraPlan,applyReplayCamera}=await import('../dist/field-camera.js');
 const T=await import('../dist/vendor/three.module.min.js');
 const lighting={mode:'auto',dusk:.17},review=new PlayReview({lighting:()=>lighting}),game=make();
 game.outs=2;game.homeScore=1;game.awayScore=0;game.setPhase('windup');game.createPitch(NightGame.TYPES[0],{x:0,y:0});game.setPhase('windup');game.time=400;review.capturePitch(game);
 game.setPhase('pitch');game.time=1000;game.phaseTime=300;game.pitch.progress=.6;review.capturePitch(game);
 game.time=1200;game.phaseTime=500;game.pitch.progress=1;game.pitch.swung=true;game.startField(23,2,0,false);review.capture(game);
 game.field.elapsed=.3;game.finishBall('groundout');review.capture(game,true);
 assert.equal(review.lastOutcome.frames,review.record.frames,'pending last outcome shares the bounded recorded frame array');
 assert.equal(review.lastOutcome.context,review.record.context,'pending last outcome does not duplicate actor context');
 assert(!('game' in review.lastOutcome));assert(!('teams' in review.lastOutcome));
 const template={context:review.record.context,key:'older',frames:review.record.frames,hit:{kind:'hr'},inning:1,half:'top',outs:0,homeScore:0,awayScore:1,bases:[false,false,false],scoreBefore:{home:0,away:0}};
 for(let i=0;i<8;i++)review.archive(game,{...template,key:'earlier/'+i,frames:template.frames.map(frame=>({...frame,outcome:'hr'}))});
 assert.equal(review.highlights(game).length,6,'ordinary out does not prematurely displace earlier highlights');
 game._finalCeremonyDone=true;game.changeHalf();assert.equal(game.phase,'ended','the real engine confirms the ending');
 lighting.dusk=.91;
 const before=JSON.stringify(game.snapshot()),summary=review.highlights(game),last=summary.find(item=>item.deciding);
 assert(last,'the confirmed last out is protected even when earlier HR clips fill the archive');
 assert.equal(last.result,'ゴロアウト');assert.equal(summary.length,6);assert.equal(review.highlights(game).filter(item=>item.deciding).length,1);
 assert(review.openHighlight(game,last.id));
 const frame=review.frame(40);assert.equal(frame.game.replayLighting.dusk,.17,'recording owns an immutable lighting value');assert.equal(frame.game.time,440,'recorded simulation origin advances by recorded playback time');
 assert(review.views(last.id).includes('overhead'));assert(review.views(last.id).includes('pitcher'));assert(!review.views(last.id).includes('contact'),'contact closeup requires a recorded contact descriptor');
 assert(review.setView('pitcher'));assert.equal(review.playback.clock,0);assert.equal(review.playback.projected.replayView,'pitcher');assert(!review.setView('contact'),'unrecorded angle cannot be selected');
 review.close();assert.equal(JSON.stringify(game.snapshot()),before,'finalization and replay do not change official state');
 assert.equal(review.lastOutcome,null,'finalization releases its temporary reference');
 const keptBytes=review.bytes;review.reset();assert.equal(review.lastOutcome,null);assert.equal(review.bytes,0);assert.deepEqual(review.highlights(game),[],'home reset cannot rearchive the finished match');assert(keptBytes<=4500000);

 // A terminal strikeout is retained after the engine clears its pitch for the
 // final ceremony, even if it did not qualify as a special strikeout earlier.
 const kGame=make(),kReview=new PlayReview();kGame.outs=2;kGame.homeScore=0;kGame.awayScore=1;kGame.half='bottom';kGame.strikes=2;
 kGame.createPitch(NightGame.TYPES[0],{x:0,y:0});kGame.setPhase('pitch');kGame.time=0;kReview.capturePitch(kGame);kGame.time=500;kGame.pitch.progress=1;kReview.capturePitch(kGame);
 kGame.strike(true);kReview.captureOutcome(kGame);assert.equal(kGame.outs,3);kGame._finalCeremonyDone=true;kGame.changeHalf();
 const finalK=kReview.highlights(kGame).find(item=>item.deciding);assert(finalK);assert.equal(finalK.result,'三振');
 assert.deepEqual(kReview.views(finalK.id),['pitcher','catcher','batter'],'pitch-only recordings offer only applicable pitch cameras');
 assert(kReview.openHighlight(kGame,finalK.id));assert.equal(kReview.playback.view,'pitcher','pitch-only default matches its first available UI option');assert.equal(kReview.frame(0).game.replayView,'pitcher');kReview.close();
 const empty=new PlayReview(),restored=make();restored.setPhase('ended');assert.deepEqual(empty.highlights(restored),[],'old saves without recordings do not invent a final clip');
 for(const flag of ['competition','ctFixture','survival','draftBattle','conquest','campaign','worldFixture','apbcFixtureId']){
  const outside=make(),isolated=new PlayReview();outside[flag]={};isolated.own(outside);isolated.archive(outside,template);assert.equal(isolated.highlights(outside).length,0,flag+' keeps its existing result flow');
 }

 const wGame=make(),wReview=new PlayReview();wGame.half='bottom';wGame.seedRunners(3,2);wGame.balls=3;wGame.strikes=2;
 wGame.createPitch(NightGame.TYPES[0],{x:0,y:2});wGame.setPhase('pitch');wGame.time=0;wReview.capturePitch(wGame);wGame.time=500;wGame.pitch.progress=1;wReview.capturePitch(wGame);
 wGame.commitCalledPitch(false);assert.equal(wGame.next,'finish');assert.equal(wGame.homeScore,1);wReview.captureWalk(wGame);
 assert(wReview.clip.pitch&&!wReview.clip.leadIn,'legacy scoring-walk live/wire path remains separate');
 assert.equal(wReview.highlights(wGame).length,1,'a confirmed scoring walk has an independent gallery clip');
 wGame._finalCeremonyDone=true;wGame.finish();const finalWalk=wReview.highlights(wGame).find(item=>item.deciding);assert(finalWalk?.walkoff);assert.equal(finalWalk.result,'四球');assert.equal(finalWalk.runs,1);

 const cameraScene=()=>{const scene=new T.Scene(),parkDecor=new T.Group();scene.add(parkDecor);return {scene,parkDecor,camera:new T.PerspectiveCamera(49,390/844,.1,750),cameraFocus:new T.Vector3(),canvas:{dataset:{}},parkKey:'test'};};
 const recordedPitch={phase:'pitch',pitch:{progress:.91,duration:520,targetX:.1,targetY:0},pitchAt:()=>({x:.1,y:0}),battingHand:'R',park:{center:122}};
 for(const view of ['pitcher','catcher','batter','contact']){
  const scene=cameraScene(),g={...recordedPitch,replayView:view,replayContact3D:view==='contact'?{point:{x:.1,y:1.2,z:.6}}:null},unchanged=JSON.stringify(g),plan=replayCameraPlan(g);
  assert(plan);assert(applyReplayCamera(scene,g),'recorded '+view+' camera fits in an unobstructed ballpark');
  for(const point of plan.points){const p=new T.Vector3(...point).project(scene.camera);assert(Math.abs(p.x)<=.84&&Math.abs(p.y)<=.82&&p.z>=-1&&p.z<=1,view+' keeps all recorded subjects in frame');}
  assert.equal(JSON.stringify(g),unchanged);assert(!applyReplayCamera(cameraScene(),g,()=>.5),'invalid roof clearance safely falls back');
 }
 const occluded=cameraScene(),wall=new T.Mesh(new T.BoxGeometry(80,70,1),new T.MeshBasicMaterial());wall.position.set(0,25,-22);occluded.parkDecor.add(wall);
 assert(!applyReplayCamera(occluded,{...recordedPitch,replayView:'pitcher'}),'an opaque deck between camera and ball selects the existing safe fallback');
 const aerial={replayView:'overhead',phase:'field',park:{center:122},field:{ball:{x:7,y:55,z:12},fielders:[{x:8,y:53}],runners:[],trajectory:'fly'}};
 assert(applyReplayCamera(cameraScene(),aerial,()=>40));assert.equal(replayCameraPlan({...aerial,replayView:'contact'}),null,'no invented contact on an old field clip');assert.equal(replayCameraPlan({...recordedPitch,replayView:null}),null,'live gameplay never uses gallery cameras');
 const contactGame=make(),contactReview=new PlayReview(),random=Math.random;
 try{
  Math.random=()=>.5;contactGame.createPitch(NightGame.TYPES[0],{x:0,y:0});contactGame.setPhase('pitch');contactGame.time=0;contactGame.pitch.progress=0;contactReview.capturePitch(contactGame);
  contactGame.time=520;contactGame.pitch.progress=1;contactReview.capturePitch(contactGame);contactGame.attempt({x:contactGame.pitch.targetX,y:contactGame.pitch.targetY},true,0,false);
  assert(contactGame.field?.contact3D?.point,'actual engine contact supplies the optional angle');contactReview.capture(contactGame);contactGame.field.elapsed=.08;contactReview.capture(contactGame);contactGame.field.elapsed=.24;contactGame.finishBall('groundout');contactReview.capture(contactGame,true);
  contactGame.setPhase('ended');const captured=contactReview.highlights(contactGame)[0];assert(contactReview.views(captured.id).includes('contact'));assert(contactReview.openHighlight(contactGame,captured.id));assert(contactReview.setView('contact'));assert(replayCameraPlan(contactReview.frame(0).game));contactReview.close();
  const kept=contactReview.library[0],recordedFrames=kept.frames;kept.frames=recordedFrames.filter(f=>f.elapsed>.23);assert(!contactReview.views(captured.id).includes('contact'),'a late-start field recording does not advertise missing impact footage');kept.frames=recordedFrames;
 }finally{Math.random=random;}

 // Real support transitions exist before contact: the mound landing and the
 // batter's planted step must not be discarded by a field-only audio gate.
 const pitch={mode:'match',phase:'pitch',time:700,weather:'clear',park:{id:'night',theme:'night'},pitch:{},field:null};
 const planted={id:'pitcher',key:'pitcher/left/1',x:0,y:18.4,surface:'dirt'};
 const steps=NightMatchPolish.foley(pitch,[planted]);assert.equal(steps.length,1);assert.equal(steps[0].surface,'dirt');assert.equal(NightMatchPolish.foley(pitch,[planted]),null);
 assert.equal(NightMatchPolish.foley({...pitch,phase:'aim'},[{...planted,key:'idle'}]),null,'idle poses do not produce footsteps');
 assert.equal(NightMatchPolish.foley({...pitch,paused:true},[{...planted,key:'paused'}]),null);assert.equal(NightMatchPolish.foley({...pitch,replayView:'pitch'},[{...planted,key:'replay'}]),null);

 vm.runInThisContext(fs.readFileSync('dist/audio.js','utf8'));
 const audio=new NightAudio(),samePitch={pitch:{},side:'home',variantRules:{}},tap1=audio.spatialDetail('tap',{},samePitch),tap2=audio.spatialDetail('tap',{},samePitch);
 assert.notEqual(tap1.eventId,tap2.eventId,'each explicit UI action has its own sound identity');
 assert.equal(audio.spatialDetail('hit',{},samePitch).eventId,audio.spatialDetail('perfect',{},samePitch).eventId,'hit/perfect still deduplicates the same physical contact');
 const field={field:{ball:{bounces:1},throw:{bouncePlayed:true}},side:'home',variantRules:{}};
 const first=audio.spatialDetail('bounce',{},field).eventId;field.field.throw={bouncePlayed:true};
 assert.notEqual(audio.spatialDetail('bounce',{},field).eventId,first,'two independent bounced throws can both be heard');
 console.log('PASS v383: protected final out/strikeout/walk, immutable lighting/time, bounded final references, scoped gallery, all contextual angles with obstruction/roof fallback, support audio, tap identity and independent throw bounces.');
})().catch(error=>{console.error(error);process.exitCode=1;});
