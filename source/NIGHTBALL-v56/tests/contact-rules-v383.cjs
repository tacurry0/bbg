'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');global.window=global;
for(const f of ['ratings-data','players','pennant','derby','game'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'),{filename:f+'.js'});
const random=Math.random;Math.random=()=>.5;
const make=quality=>{const g=new NightGame('match','standard',()=>{},{qualityMatch:quality,userHome:true,weather:'clear',wind:0,manualRunning:false,conditionSeed:'contact-rules383'});g.half='bottom';g.setPhase('aim');g.bases=[false,false,false];g.startField(30,20,0,false,false,{quality:.6,side:0,timing:0});return g;};
try{
 for(const quality of [false,true]){
  // A ball touching either pole above the fence remains fair, including
  // a line that was marginally outside immediately before contact.
  for(const sign of [-1,1]){
   const g=make(quality),f=g.field,a=sign*Math.PI/4,w=NightPlayers.wallDistance(g.park,a),z=NightPlayers.fenceHeight(g.park,a)+5;
   Object.assign(f.ball,{x:Math.sin(a)*(w-.2),y:Math.cos(a)*(w-.2),z,vx:Math.sin(a)*20,vy:Math.cos(a)*20,vz:0,spinBack:0,spinSide:0,bounces:0,flightRate:1});
   f.fairStatus='pending';g.updateField(.02);assert.equal(f.fairStatus,'fair');assert(f.overFence,'foul-pole contact clears wall');
   for(let n=0;n<3600&&g.phase==='field';n++)g.update(1000/120);assert.equal(f.outcome,'hr');assert.equal(g.homeScore,1);
  }
  // A bounced ball is decided at first/third base, rather than its
  // launch direction. Both verdicts resolve from the same real flight path.
  for(const fair of [false,true]){
   const g=make(quality),f=g.field;Object.assign(f.ball,{x:fair?18.8:20.4,y:19.3,z:.05,vx:0,vy:18,vz:0,bounces:1,spinSide:0,spinBack:0});f.fairStatus='pending';g.updateField(.02);assert.equal(f.fairStatus,fair?'fair':'foul');if(!fair)assert.equal(f.outcome,'foul');
  }
  // The same above-fence ball after one bounce is an awarded double.
  const award=make(quality),f=award.field,w=NightPlayers.wallDistance(award.park,0);Object.assign(f.ball,{x:0,y:w-.1,z:NightPlayers.fenceHeight(award.park,0)+1,vx:0,vy:20,vz:0,bounces:1,spinSide:0,spinBack:0});f.fairStatus='pending';award.updateField(.02);assert(f.groundRule);assert.equal(f.outcome,'double');assert.equal(award.session.hr,0);
  // Custom dome roof collision: upward velocity reverses and the ball
  // stays below the same roofSurface used by prediction/render geometry.
  const roof=make(quality);roof.park={...roof.park,customSpec:{roll:1,bounce:1},roofHeight:20,roofProfile:{style:'barrel',radiusX:100,radiusZ:100,edge:20,height:20}};
  Object.assign(roof.field.ball,{x:0,y:48,z:19.95,vx:0,vy:0,vz:10,bounces:0,flightRate:1});roof.updateField(.02);assert(roof.field.ball.vz<0);assert(roof.field.ball.z<20);
 }
 // Foul tips keep their strikeout/two-strike distinction and cannot become
 // fair balls just because geometry metadata is present.
 const tip=new NightGame('match','standard',()=>{},{conditionSeed:'tip383',userHome:true});tip.half='bottom';tip.setPhase('aim');tip.createPitch({id:'fast'},{x:0,y:0});tip.setPhase('pitch');tip.strikes=2;
 const extras=NightGame.contactExtras;try{NightGame.contactExtras=()=>({foulTip:true,jam:0,brokenBat:false});tip.pitch.progress=1.04;tip.attempt({x:tip.pitch.targetX,y:tip.pitch.targetY},false,.04,false);assert(tip.pitch.foulTip);assert.equal(tip.pitch.swingContact3D.kind,'tip');for(let n=0;n<100&&tip.phase==='miss';n++)tip.update(20);assert.equal(tip.outs,1);assert(!tip.field);}finally{NightGame.contactExtras=extras;}
 console.log('PASS v383: both poles, bounced fair/foul, ground-rule double, roof rebound and two-strike foul tip preserve official outcomes with old/new contact gates');
}finally{Math.random=random;}
