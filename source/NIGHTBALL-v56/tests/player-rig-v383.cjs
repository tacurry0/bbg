const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{surfaceGap}=require('./helpers/mesh-contact-v383.cjs');
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem(){}};
for(const f of ['ratings-data.js','players.js','pennant.js','game.js','uniform-editor.js'])vm.runInThisContext(fs.readFileSync('dist/'+f,'utf8'),{filename:f});
(async()=>{
 const T=await import('../dist/vendor/three.module.min.js'),{StadiumRenderer}=await import('../dist/stadium3d.js');
 const {polishPlayer,BallparkLife}=await import('../dist/ballpark-life.js'),{decorateChibiPlayer}=await import('../dist/stadium-premium.js');
 const gradient={addColorStop(){}};const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:()=>({width:100})},{get:(o,k)=>o[k]||(()=>{})});
 global.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
 const r=Object.create(StadiumRenderer.prototype);r.scene=new T.Scene();r.scene.scale.z=-1;r.materials=new Map();r.gl={isSoftwareRenderer:false,capabilities:{getMaxAnisotropy:()=>1}};r.geometries={sphere:new T.SphereGeometry(1,16,12),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};r.players=[];r.foleyContacts=[];
 const club=NightTeams.get('owls'),profile={...club.batters[0],id:'rig-v383'};
 let worstGrip=0;
 for(const handedness of ['R','L']){
  const actor=r.makePlayer('batter','home',7);r.stylePlayer(actor,'home',7,club,null,null,{...profile,hand:handedness});polishPlayer(r,actor,{...profile,hand:handedness});actor.batHand=handedness;actor.profileId=profile.id;actor.batForm='standard';
  for(const form of Object.keys(NightGame.BAT_FORMS))for(const bunt of [false,true])for(let n=0;n<=18;n++){
   actor.batForm=form;
   actor.swingActive=true;actor.bunting=bunt;actor.powerSwing=!bunt;r.animatePlayer(actor,0,0,Math.PI,n*16,false,n/50);
   const direction=new T.Vector3(0,1,0).applyQuaternion(actor.bat.quaternion),front=handedness==='L'?1:0;
   for(let i=0;i<2;i++){const grip=actor.bat.position.clone().addScaledVector(direction,i===front?(bunt?.185:.015):-.135);worstGrip=Math.max(worstGrip,grip.distanceTo(actor.hands[i].position));}
   for(const limb of [...actor.arms,...actor.forearms,...actor.legs,...actor.shins])assert([...limb.position.toArray(),...limb.quaternion.toArray(),...limb.scale.toArray()].every(Number.isFinite));
  }
 }
 const pitchSamples=[];
 for(const hand of ['R','L'])for(const form of Object.keys(NightGame.PITCH_FORMS))for(const fromSet of [false,true]){
  const a=r.makePlayer('pitcher','home',18);r.stylePlayer(a,'home',18,club,null,null,{...profile,hand});polishPlayer(r,a,{...profile,hand});a.throwHand=hand;a.pitchForm=form;a.fromSet=fromSet;a.deliveryLeg=fromSet?.42:1;
  const trace=[];for(let i=0;i<=24;i++){a.releaseProgress=i>20?(i-20)/20:null;r.animatePlayer(a,0,18.4,Math.PI,i*32,false,Math.min(1,i/20));trace.push(a.hands[hand==='L'?0:1].position.toArray());for(const limb of [...a.arms,...a.forearms,...a.legs,...a.shins])assert([...limb.position.toArray(),...limb.quaternion.toArray(),...limb.scale.toArray()].every(Number.isFinite),form+' '+hand);}
  pitchSamples.push({form,hand,fromSet,trace});
 }
 assert.equal(new Set(pitchSamples.filter(x=>x.hand==='R'&&!x.fromSet).map(x=>JSON.stringify(x.trace))).size,4,'four distinct delivery paths remain');
 assert(worstGrip<.035,'two handed grip must stay attached; local error '+worstGrip);
 // Real contact coordinates, both hands, and the actual late bat correction.
 // These cases failed before the chest-reach fix even though stance-only
 // grip tests passed: individual arm clamps moved hands off the handle.
 let contactGrip=0,contactCount=0,worstContact,batContactGap=0,worstBarrel;
 const random=Math.random;
 try{for(const hand of ['R','L'])for(const target of [-.8,0,.8])for(const delta of [-.1,0,.1])for(const kind of ['contact','power','weak','bunt']){
  Math.random=()=>.5;
  const game=new NightGame('match','standard',()=>{},{userHome:true,qualityMatch:true,conditionSeed:'rig-contact383',park:'night',weather:'clear',wind:0,manualRunning:false});
  game.half='bottom';game.battingAssist=false;game.batter.hand=hand;game.createPitch({id:'fast'},{x:target,y:0});game.phase='pitch';game.pitch.progress=1;
  const aim={x:game.pitch.targetX,y:game.pitch.targetY+(kind==='weak'?(game.batSize.ry+.07)*.75:0)};
  if(kind==='bunt'){game.bunt=true;game.buntBall(aim,delta);}else game.attempt(aim,kind==='power',delta,false);
  assert(game.field?.contact3D,'expected contact '+JSON.stringify({hand,target,delta,kind}));
  const a=r.makePlayer('batter','home',7);r.styleGamePlayer(a,game,'home',game.batter);a.batHand=hand;a.batForm=NightGame.battingForm(game.batter);a.swingActive=true;a.powerSwing=kind==='power';a.bunting=kind==='bunt';a.contactVisual=NightPlayFeel.swingVisual(game.hit,0);
  for(const form of Object.keys(NightGame.BAT_FORMS)){
   a.batForm=form;
   const draw=()=>{r.animatePlayer(a,hand==='L'?1.65:-1.65,-.25,hand==='L'?-.65:.65,0,false,.13);r.players=[a];r.foleyContacts=[];r.finishPlayerPresentation(game,0);r.alignBatContact(a,0,game.field.contact3D);};
   const before=JSON.stringify(game.snapshot());draw();const pose=JSON.stringify([a.body.position.toArray(),a.bat.position.toArray(),...a.hands.map(h=>h.position.toArray())]);
   for(let repeat=0;repeat<8;repeat++)draw();assert.equal(JSON.stringify([a.body.position.toArray(),a.bat.position.toArray(),...a.hands.map(h=>h.position.toArray())]),pose,'repeat drawing cannot accumulate torso reach');
   const axis=new T.Vector3(0,1,0).applyQuaternion(a.bat.quaternion),front=hand==='L'?1:0;
   for(let i=0;i<2;i++){const gap=a.hands[i].position.distanceTo(a.bat.position.clone().addScaledVector(axis,i===front?(kind==='bunt'?.185:.015):-.135));if(gap>contactGrip){contactGrip=gap;worstContact={hand,target,delta,kind,form,i,body:a.body.position.toArray()};}}
   r.scene.updateMatrixWorld(true);
   const from=r.scene.worldToLocal(a.bat.localToWorld(new T.Vector3(0,.42,0))),to=r.scene.worldToLocal(a.bat.localToWorld(new T.Vector3(0,1,0))),ball=new T.Vector3(...['x','y','z'].map(k=>game.field.contact3D.point[k])),segment=to.clone().sub(from),nearest=from.clone().addScaledVector(segment,Math.max(0,Math.min(1,ball.clone().sub(from).dot(segment)/segment.lengthSq())));
   const gap=Math.abs(surfaceGap(T,a.bat,r.scene.localToWorld(ball.clone()),.078*NightFieldVisuals.BALL_MESH_SCALE));if(gap>batContactGap){batContactGap=gap;worstBarrel={hand,target,delta,kind,form,ball:ball.toArray(),from:from.toArray(),to:to.toArray()};}
   const {presentationGround}=await import('../dist/visual-foundation.js');
   for(const foot of a.feet){const bounds=new T.Box3().setFromObject(foot),at=foot.getWorldPosition(new T.Vector3()),floor=presentationGround(at.x,-at.z,game.park);assert(bounds.min.y>=floor-.005,'contact reach cannot push sole below field');}
   assert.equal(JSON.stringify(game.snapshot()),before,'late contact presentation changes no official state');contactCount++;
  }
 }}finally{Math.random=random;}
 assert(contactGrip<.002,'actual contact must retain both grips; local error '+contactGrip+' '+JSON.stringify(worstContact));
 assert(batContactGap<.025,'actual ball and bat surfaces must touch after sole correction; '+batContactGap+' '+JSON.stringify(worstBarrel));
 console.log('PASS v383 actual contact grip: '+contactCount+' real R/L/inner/center/outer/contact/power/weak/bunt cases; grip '+contactGrip.toFixed(6)+' local units; barrel/ball '+batContactGap.toFixed(6)+' world units');
 const fielder=r.makePlayer('fielder','home',8);decorateChibiPlayer(r,fielder);r.stylePlayer(fielder,'home',8,club,null,null,profile);polishPlayer(r,fielder,profile);fielder.presentationIdentity='match/home/rig-v383/fielder';r.players=[fielder];
 const g={regularPlay:true,phase:'aim',park:NightPlayers.parks[0],time:0};r._renderGame=g;
 for(const [x,z] of [[5,7],[0,18.0],[30,60],[19.4,19.4]]){
  r.animatePlayer(fielder,x,z,0,0,false);r.finishPlayerPresentation(g,0);r.scene.updateMatrixWorld(true);
  for(const foot of fielder.feet){const bounds=new T.Box3().setFromObject(foot),at=foot.getWorldPosition(new T.Vector3()),{presentationGround}=await import('../dist/visual-foundation.js'),floor=presentationGround(at.x,-at.z,g.park);assert(bounds.min.y>=floor-.005,'sole below field '+JSON.stringify({x,z,bottom:bounds.min.y,floor}));assert(bounds.min.y-floor<.035,'sole floating '+JSON.stringify({x,z,bottom:bounds.min.y,floor}));}
 }
 const before=JSON.stringify(g);for(let i=0;i<20;i++){r.animatePlayer(fielder,5+i*.04,8,0,i*16,true);r.finishPlayerPresentation(g,i*16);}assert.equal(JSON.stringify(g),before,'presentation must not mutate official state');
 const life=new BallparkLife(r);g.inning=1;g.half='top';g.weather='clear';fielder.profileId=profile.id;fielder.team='home';life.reset(g);
 life.mark(fielder,'foot',0,18.4,'support-1',g);life.mark(fielder,'foot',0,18.4,'support-1',g);assert.equal(life.markCursor,1,'same support event must not stamp twice');
 for(let i=0;i<80;i++)life.mark(fielder,'foot',0,18.4,'support-'+(i+2),g);assert.equal(life.marks.length,32,'marks are a bounded ring');
 const {presentationGround}=await import('../dist/visual-foundation.js');assert(life.marks.every(m=>Math.abs(m.position.y-presentationGround(m.position.x,m.position.z,g.park)-.004)<1e-9),'marks follow mound instead of fixed y');
 life.mark(fielder,'slide',0,18.4,'slide-dirt',g);life.uniformWear(fielder);const dirty=fielder.pantsMat.color.getHex();assert(life.dirt.get('home/'+profile.id)>0);
 const grassIndex=life.markCursor%32;life.makeMark('foot',30,60,0,'grass',false,g.park);assert.equal(life.marks[grassIndex].userData.surface,'grass');assert.equal(life.marks[grassIndex].material.opacity,.16);
 const naturalIndex=life.markCursor%32;assert.equal(NightMatchPolish.visualSurface(g.park,30,60),'natural');life.mark(fielder,'foot',30,60,'natural-field-contact',g);assert.equal(life.marks[naturalIndex].userData.surface,'grass','actual natural surface maps to the grass mark material');
 const dryIndex=life.markCursor%32;life.makeMark('slide',0,18.4,0,'dirt',false,g.park);const dryLength=life.marks[dryIndex].scale.y;
 const wetIndex=life.markCursor%32;life.makeMark('slide',0,18.4,0,'dirt',true,g.park);assert(life.marks[wetIndex].scale.y<dryLength);
 fielder.profileId='replacement';fielder.styleKey+='replacement';life.uniformWear(fielder);assert.notEqual(fielder.pantsMat.color.getHex(),dirty,'substitution cannot inherit prior dirt');
 life.reset({...g,conditionSeed:'next'});assert.equal(life.dirt.size,0);assert(life.marks.every(m=>!m.visible));
 console.log('PASS v383 field wear:32 mark ring, support event dedup, mound height, grass/wet materials, substitution and match reset');
 console.log('PASS v383 player rig: R/L six batting forms/contact/power/bunt and four pitching forms/set/normal; grip '+worstGrip.toFixed(6)+' local units; finite articulated limbs; independent sole bounds on field/mound/base; no game mutation');
})().catch(e=>{console.error(e);process.exitCode=1;});
