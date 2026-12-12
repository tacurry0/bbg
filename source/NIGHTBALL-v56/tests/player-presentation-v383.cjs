'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {loadEngine,seeded,mathRenderer}=require('./helpers/action-fixtures-v383.cjs');
const {surfaceGap}=require('./helpers/mesh-contact-v383.cjs');
loadEngine();
(async()=>{
 const {r,T}=await mathRenderer(),{humanRig}=await import('../dist/visual-foundation.js'),{PlayReview}=await import('../dist/play-review.js'),originalRandom=Math.random;
 const report={limits:'Actual THREE rigs, real style/animate/finish methods and engine-generated contact records. This numeric test does not substitute for the separate raster inspection of hands, shirt folds, face and replay ground.',checks:[],families:[],deliveries:[],batting:[],replay:[]};
 const check=(name,condition,detail)=>{report.checks.push({name,pass:!!condition,...(detail===undefined?{}:{detail})});assert(condition,name+' '+(detail===undefined?'':JSON.stringify(detail)));};
 const finite=actor=>{let ok=true;actor.root.traverseVisible(part=>{if(![...part.position.toArray(),...part.quaternion.toArray(),...part.scale.toArray()].every(Number.isFinite))ok=false;});return ok;};
 const state=actor=>JSON.stringify({body:actor.body.position.toArray(),rotation:actor.body.rotation.toArray(),pelvis:actor.pelvis.rotation.toArray(),bat:[actor.bat.position.toArray(),actor.bat.quaternion.toArray()],hands:actor.hands.map(h=>h.position.toArray()),brows:actor.brows.map(b=>[b.rotation.z,b.position.y]),mouth:[actor.mouth.scale.y,actor.mouth.position.y],folds:actor.compressionFolds.map(f=>[f.visible,f.material.opacity,f.scale.y,f.rotation.z])});
 const resourceIds=actor=>{const out=[];actor.root.traverse(p=>{out.push(p.uuid);if(p.geometry)out.push(p.geometry.uuid);if(p.material)out.push(p.material.uuid);});return out.join('/');};
 const makeGame=club=>new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'presentation383',manualRunning:false});
 const prepare=(actor,g,profile,hand)=>{r.styleGamePlayer(actor,g,'home',{...profile,hand});actor.batHand=hand;actor.throwHand=hand;actor.batForm='standard';actor.pitchForm='overhand';actor.swingActive=false;actor.bunting=false;actor.contactVisual=null;actor.releaseProgress=null;actor.pitchProgress=0;actor.powerSwing=false;actor.missedSwing=false;actor.fromSet=false;r.players=[actor];r.batter=actor;r._renderGame=g;};
 try{
  // Exercise the actual factory's new allocations cold, warm and on an
  // exception. The original gameplay generator must never be called here.
  const coldBody=new T.Group(),warmBody=new T.Group(),failureBody=new T.Group(),random=seeded(383831),savedMesh=r.mesh;
  Math.random=random;const cold=r.makeHumanPresentationParts(coldBody),warm=r.makeHumanPresentationParts(warmBody);
  check('cold/warm pelvis and fold UUID creation consumes no gameplay RNG',random.calls()===0);
  check('fold geometry is shared and each actor owns exactly two opacity channels',cold.compressionFolds.length===2&&warm.compressionFolds.length===2&&cold.compressionFolds[0].geometry===warm.compressionFolds[1].geometry&&cold.compressionFolds[0].material!==warm.compressionFolds[0].material);
  r.mesh=()=>{throw Error('presentation allocation test');};assert.throws(()=>r.makeHumanPresentationParts(failureBody),/presentation allocation test/);r.mesh=savedMesh;
  check('allocation failure restores the exact gameplay RNG function',Math.random===random&&random.calls()===0);Math.random=originalRandom;
  const families={human:'owls',mochi:'custom-team-mochinyami',mie:'custom-team-miichan',momonga:'custom-team-momonga',yosi:'custom-team-yosistamp',studioUG:'custom-team-studio-ug'};
  // One cached actor crosses all real model families, then returns to human.
  const actor=r.makePlayer('batter','home',7);
  for(const [family,id] of Object.entries(families))for(const hand of ['R','L']){
   const club=NightTeams.get(id),g=makeGame(club),profile={...club.batters[0],id:club.batters[0].id,hand};g.phase='aim';prepare(actor,g,profile,hand);const official=JSON.stringify(g.snapshot()),resources=resourceIds(actor),samples=[];
   for(const bunt of [false,true,false]){
    actor.bunting=bunt;actor.swingActive=true;actor.powerSwing=!bunt;
    Math.random=random;const calls=random.calls();r.animatePlayer(actor,hand==='L'?1.65:-1.65,-.25,hand==='L'?-.65:.65,0,false,.13);r.finishPlayerPresentation(g,0);
    const axis=new T.Vector3(0,1,0).applyQuaternion(actor.bat.quaternion),front=hand==='L'?1:0,offsets=actor.hands.map(h=>h.position.clone().sub(actor.bat.position).dot(axis));
    const expectedTop=bunt?(family==='momonga'?.115:family==='human'?.185:.15):.015,expectedBottom=family==='momonga'?-.095:-.135;
    const gap=Math.max(...actor.hands.map((h,i)=>h.position.distanceTo(actor.bat.position.clone().addScaledVector(axis,i===front?expectedTop:expectedBottom))));
    check(family+'/'+hand+'/'+bunt+' finite attached grip',finite(actor)&&gap<.002,{offsets,gap});
    check(family+'/'+hand+'/'+bunt+' real pose does not consume RNG or mutate game',random.calls()===calls&&JSON.stringify(g.snapshot())===official);
    if(!humanRig(actor))check(family+'/'+hand+'/'+bunt+' excludes human face/waist/folds',!actor.pelvis.visible&&actor.pelvis.rotation.y===0&&actor.compressionFolds.every(f=>!f.visible)&&actor.brows.every(b=>!b.visible));
    const once=state(actor);for(let i=0;i<4;i++){r.animatePlayer(actor,hand==='L'?1.65:-1.65,-.25,hand==='L'?-.65:.65,0,false,.13);r.finishPlayerPresentation(g,0);}check(family+'/'+hand+'/'+bunt+' repeat is stateless',state(actor)===once);samples.push({bunt,front,offsets,gap});Math.random=originalRandom;
   }
   check(family+'/'+hand+' separate bunt grip and restored normal grip',samples[1].offsets[samples[1].front]-samples[0].offsets[samples[0].front]>.09&&Math.abs(samples[2].offsets[samples[2].front]-samples[0].offsets[samples[0].front])<1e-9);
   check(family+'/'+hand+' no per-frame parts/materials added',resources===resourceIds(actor));report.families.push({family,hand,samples});
  }
  const club=NightTeams.get('owls'),g=makeGame(club),profile=club.batters[0];g.phase='windup';prepare(actor,g,profile,'R');
  check('return from mascot restores human waist and face',humanRig(actor)&&actor.pelvis.visible&&actor.brows.every(b=>b.visible));
  const pitcher=r.makePlayer('pitcher','home',18);
  for(const hand of ['R','L'])for(const form of Object.keys(NightGame.PITCH_FORMS))for(const fromSet of [false,true]){
   prepare(pitcher,g,g.pitcher,hand);pitcher.pitchForm=form;pitcher.fromSet=fromSet;pitcher.deliveryLeg=fromSet?.42:1;const trace=[];const official=JSON.stringify(g.snapshot());
   Math.random=random;const calls=random.calls();
   for(const wind of [0,.35,.60,.75,.85,1]){pitcher.releaseProgress=null;r.animatePlayer(pitcher,0,18.4,Math.PI,wind*600,false,wind);r.finishPlayerPresentation(g,wind*600);trace.push({wind,chest:pitcher.body.rotation.y,hip:pitcher.body.rotation.y+pitcher.pelvis.rotation.y,relative:pitcher.pelvis.rotation.y});check('pitch '+hand+'/'+form+'/'+fromSet+'/'+wind+' finite and bounded',finite(pitcher)&&Math.abs(pitcher.pelvis.rotation.y)<=.30);}
   for(const progress of [0,.08,.26]){pitcher.releaseProgress=progress;r.animatePlayer(pitcher,0,18.4,Math.PI,800+progress*1000,false,1);r.finishPlayerPresentation(g,800+progress*1000);check('release '+hand+'/'+form+'/'+fromSet+'/'+progress+' finite',finite(pitcher));}
   check('pitch '+hand+'/'+form+'/'+fromSet+' hips lead chest during windup',trace.some(x=>Math.abs(x.relative)>.02)&&Math.abs(trace[0].relative)<1e-9&&Math.abs(trace.at(-1).relative)<1e-9,trace);
   check('pitch '+hand+'/'+form+'/'+fromSet+' official/RNG unchanged',JSON.stringify(g.snapshot())===official&&random.calls()===calls);Math.random=originalRandom;report.deliveries.push({hand,form,fromSet,trace});
  }
  for(const hand of ['R','L'])for(const form of Object.keys(NightGame.BAT_FORMS)){
   prepare(actor,g,profile,hand);actor.batForm=form;actor.swingActive=true;actor.powerSwing=true;const official=JSON.stringify(g.snapshot()),resources=resourceIds(actor);Math.random=random;const calls=random.calls();r.animatePlayer(actor,0,0,0,140,false,.23);r.finishPlayerPresentation(g,140);
   const folds=actor.compressionFolds.map(f=>({side:f.userData.side,visible:f.visible,opacity:f.material.opacity})),compressionSide=actor.body.rotation.z<0?1:-1;
   check('bat '+hand+'/'+form+' separate hips and chest with finite bounded pose',finite(actor)&&Math.abs(actor.pelvis.rotation.y)>.02&&Math.abs(actor.pelvis.rotation.y)<=.30);
   check('bat '+hand+'/'+form+' stronger short folds on compression side',folds.find(f=>f.side===compressionSide).opacity>folds.find(f=>f.side!==compressionSide).opacity,{bend:actor.body.rotation.z,folds});
   const record={hand,form,chest:actor.body.rotation.y,hip:actor.body.rotation.y+actor.pelvis.rotation.y,bend:actor.body.rotation.z,folds};
   for(let i=0;i<30;i++){r.animatePlayer(actor,0,0,0,140,false,.23);r.finishPlayerPresentation(g,140);r.resetActorPresentation(actor);}
   check('bat '+hand+'/'+form+' reset reuses resources and neutralizes transient waist/folds/face',resourceIds(actor)===resources&&actor.pelvis.rotation.y===0&&actor.compressionFolds.every(f=>!f.visible&&f.material.opacity===0)&&actor.mouth.scale.y===1&&actor.mouth.position.y===0);
   check('bat '+hand+'/'+form+' official/RNG unchanged',JSON.stringify(g.snapshot())===official&&random.calls()===calls);Math.random=originalRandom;report.batting.push(record);
  }
  prepare(actor,g,profile,'R');actor.bunting=true;r.animatePlayer(actor,0,0,0,0,false,0);r.finishPlayerPresentation(g,0);const focus=actor.brows.map(b=>b.rotation.z),focusedMouth=actor.mouth.scale.y;
  check('actual bunt focus drives both brows and mouth',focus[0]<0&&focus[1]>0&&focusedMouth<1);
  r.posePlayReaction(actor,'hit',.18,.76);r.finishPlayerPresentation(g,180);const happy=actor.brows.map(b=>b.rotation.z),happyMouth=actor.mouth.scale.y;check('confirmed reaction changes facial state',JSON.stringify(happy)!==JSON.stringify(focus)&&happyMouth>focusedMouth);
  Math.random=seeded(6);g.half='bottom';g.batter.hand='R';g.createPitch({id:'fast'},{x:-.8,y:0});g.phase='pitch';g.pitch.progress=1;g.battingAssist=false;g.attempt({x:g.pitch.targetX-.6,y:g.pitch.targetY},false,-.1,false);Math.random=originalRandom;
  check('mouth fixture uses an actual jammed contact',!!g.field?.contact3D&&NightPlayFeel.contactKind(g.hit)==='jammed'&&Number.isFinite(g.hit.contactQuality));
  actor.contactVisual=NightPlayFeel.swingVisual(g.hit,0);actor.swingActive=true;r.animatePlayer(actor,0,0,0,220,false,.13);r.finishPlayerPresentation(g,220);const worried=actor.mouth.scale.y;check('actual jammed contact has a distinct mouth expression',worried<.75);
  g.phase='intro';r.finishPlayerPresentation(g,230);check('intro/skip boundary clears old jammed expression',actor.mouth.scale.y===1&&actor.mouth.position.y===0&&actor.brows.every((b,i)=>Math.abs(b.rotation.z-(i?-.08:.08))<1e-9));
  const replacement={...profile,id:profile.id+'/replacement'};r.styleGamePlayer(actor,g,'home',replacement);check('substitution clears face and hip state',actor.contactVisual===null&&actor.mouth.scale.y===1&&actor.pelvis.rotation.y===0&&actor.compressionFolds.every(f=>!f.visible));
  for(const hand of ['R','L']){
   Math.random=seeded(6);const game=makeGame(club),review=new PlayReview();game.half='bottom';game.batter.hand=hand;game.bunt=true;game.battingAssist=false;game.createPitch({id:'fast'},{x:0,y:0});game.phase='pitch';game.pitch.progress=0;review.capturePitch(game);game.pitch.progress=1;game.time+=500;review.capturePitch(game);game.buntBall({x:game.pitch.targetX,y:game.pitch.targetY},0);
   check('recorded '+hand+' uses actual finite bunt contact',!!game.field?.contact3D&&game.hit.buntContact&&Number.isFinite(game.hit.contactQuality));review.capture(game);for(let i=0;i<6;i++){game.update(16);review.capture(game);}assert(review.saveCurrentPlay(game));assert(review.open(game,'contact',{leadIn:false}));Math.random=originalRandom;
   const a=r.makePlayer('batter','home',game.batter.no),official=JSON.stringify(game.snapshot()),recorded=JSON.stringify(review.playback.clip),samples=[];r.players=[a];r.batter=a;
   for(const elapsed of [0,.04,0]){
    const playback=review.playback;playback.clock=elapsed;playback.index=0;const view=review.frame(0),p=view.game;r._renderGame=p;r.styleGamePlayer(a,p,p.side,p.batter);a.batHand=p.battingHand;a.batForm=NightGame.battingForm(p.batter);a.swingActive=true;a.bunting=!!p.hit.buntContact;a.powerSwing=false;a.contactVisual=NightPlayFeel.swingVisual(p.hit,p.field.elapsed);a.pitchProgress=0;r.foleyContacts=[];
    const beforeHistory=JSON.stringify({anchors:a.footAnchors,contacts:a._footState,lastTime:a._lastPlantTime,serial:a._footSerial});Math.random=random;const calls=random.calls();
    const draw=()=>{r.animatePlayer(a,hand==='L'?1.65:-1.65,-.25,hand==='L'?-.65:.65,view.time,false,.13+p.field.elapsed*1.5);r.finishPlayerPresentation(p,view.time);r.alignBatContact(a,p.field.elapsed,p.field.contact3D);};draw();const once=state(a);for(let i=0;i<5;i++)draw();
    const axis=new T.Vector3(0,1,0).applyQuaternion(a.bat.quaternion),front=hand==='L'?1:0,gap=Math.max(...a.hands.map((h,i)=>h.position.distanceTo(a.bat.position.clone().addScaledVector(axis,i===front?.185:-.135))));
    r.scene.updateMatrixWorld(true);const point=p.field.contact3D.point,surface=surfaceGap(T,a.bat,r.scene.localToWorld(new T.Vector3(point.x,point.y,point.z)),.078*NightFieldVisuals.BALL_MESH_SCALE);
    check('recorded bunt '+hand+'/'+elapsed+' grip/finite/repeat/official/RNG',gap<.002&&finite(a)&&state(a)===once&&JSON.stringify(game.snapshot())===official&&JSON.stringify(playback.clip)===recorded&&random.calls()===calls,{gap,surface});
    check('recorded bunt '+hand+'/'+elapsed+' does not write live foot history or foley',r.foleyContacts.length===0&&beforeHistory===JSON.stringify({anchors:a.footAnchors,contacts:a._footState,lastTime:a._lastPlantTime,serial:a._footSerial}));if(elapsed===0)check('recorded bunt '+hand+' real surface contact',Math.abs(surface)<.025,{surface});
    samples.push({elapsed,gap,surface,pose:once});Math.random=originalRandom;
   }
   check('recorded bunt '+hand+' seek returns the same pose',samples[0].pose===samples[2].pose);review.close();report.replay.push({hand,samples:samples.map(({pose,...sample})=>sample)});a.root.visible=false;
  }
  const {decodeMatchModel}=await import('../dist/match-models.js'),file=fs.readFileSync('dist/assets/3d/jersey.glb'),jersey=decodeMatchModel(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));
  r.attachUniformModel(actor,jersey);prepare(actor,g,profile,'R');actor.swingActive=true;actor.powerSwing=true;actor.bunting=false;g.phase='windup';r.animatePlayer(actor,0,0,0,140,false,.23);r.finishPlayerPresentation(g,140);r.scene.updateMatrixWorld(true);
  const foldGaps=[];for(const fold of actor.compressionFolds){const p=fold.geometry.attributes.position;for(let i=0;i<p.count;i++){const point=fold.localToWorld(new T.Vector3().fromBufferAttribute(p,i));foldGaps.push(surfaceGap(T,actor.normalJersey,point,0));}}
  check('dynamic folds follow actual loaded shirt triangles',Math.min(...foldGaps)>-.003&&Math.max(...foldGaps)<.04,{min:Math.min(...foldGaps),max:Math.max(...foldGaps)});
  const second=r.makePlayer('batter','home',8);r.attachUniformModel(second,jersey);check('loaded shirt fold geometries are reused across actors',actor.compressionFolds.every((f,i)=>f.geometry===second.compressionFolds[i].geometry));
  report.passed=true;console.log('PASS player presentation: '+report.checks.length+' checks; 6 real families × R/L bunt grip/reset, 4 pitching forms × set/normal × R/L, 6 batting forms × R/L, separate hips/chest, compressed folds, facial states/reset, bounded resources and private allocation RNG.');
 }catch(error){report.passed=false;report.error=error.stack;throw error;}
 finally{Math.random=originalRandom;fs.mkdirSync('work/player-presentation-v383',{recursive:true});fs.writeFileSync('work/player-presentation-v383/report.json',JSON.stringify(report,null,2));}
})().catch(error=>{console.error(error);process.exitCode=1;});
