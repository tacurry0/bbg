// Extract both hand versions from the real IK rig for the offline developer preview.
// No mocked transforms. Canvas proxies stand in for raster only (see action-fixtures).
'use strict';
const {loadEngine,seeded,mathRenderer}=require('./helpers/action-fixtures-v383.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
loadEngine();
(async()=>{
 const {r,T}=await mathRenderer(),{clips,schemas}=await import('../dist/motion-library.js?v=391'),M=await import('../dist/match-motion.js?v=391');
 const club=NightTeams.get('owls'),g=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'motion391',manualRunning:false});
 r._renderGame=g;
 for(const role of ['pitcher','batter','fielder','runner','catcher']){
  r[role]=r.makePlayer(role,'home',role==='pitcher'?18:8);
  r.styleGamePlayer(r[role],g,'home',role==='pitcher'?g.pitcher:g.batter);
 }
 const random=seeded(73019),save=Math.random,base=new T.Vector3(),scratch=new T.Vector3(),basis=new T.Matrix4();
 function sample(a){
  a.root.updateMatrixWorld(true);basis.copy(a.root.matrixWorld).invert();
  function pt(m,y=0,z=0){scratch.set(0,y,z).applyMatrix4(m.matrixWorld).applyMatrix4(basis);return scratch.toArray().map(n=>Math.round(n*1000))}
  const points=[...pt(a.body,.48),...pt(a.body,.91),...pt(a.head)];
  for(let i=0;i<2;i++)points.push(...pt(a.arms[i],-.5),...pt(a.arms[i],.5),...pt(a.hands[i]),...pt(a.legs[i],-.5),...pt(a.legs[i],.5),...pt(a.feet[i]));
  points.push(...pt(a.head,0,.47),...pt(a.bat,-.23),...pt(a.bat,1),+a.bat.visible,a.glove.visible?(a.glove.parent===a.hands[0]?3:9):-1);
  assert(points.length===56&&points.every(Number.isFinite));return points;
 }
 const results=[],poses=[],hashes=new Set(),calls={},byGroup={};let frames=0;
 for(const c of clips){
  const f=c.family,s=schemas[f],role=['pitch','ritual'].includes(f)?'pitcher':['bat','entry','strikeout'].includes(f)?'batter':f==='ready'?'fielder':'runner';
  const a=r[role];a.motionPreviewId=c.id;const result={id:c.id,group:s.title,label:c.label,intent:s.context,base:c.base};
  const metrics={id:c.id,family:f,base:c.base,grip:0,anchor:0,calls:0,repeat:true};
  for(const hand of ['R','L']){
   r.styleGamePlayer(a,g,'home',{...(role==='pitcher'?g.pitcher:g.batter),hand});
   a.batHand=a.throwHand=hand;a.batForm=f==='bat'?c.base:'standard';a.pitchForm=f==='pitch'?c.base:'overhand';
   r.players=[a];a.swingActive=a.powerSwing=a.bunting=a.missedSwing=false;a.pitchProgress=0;a.releaseProgress=null;a.fromSet=false;a.deliveryLeg=1;
   const sign=hand==='L'?-1:1,arm=sign>0?1:0,front=1-arm;
   let selected=false;
   function draw(t){
    let pose=0,time=t*1000;g.phase='aim';g.phaseTime=time;g.field=null;g.pitch=null;g.broadcastCut=null;g.replayView=null;a.motionSample=null;
    if(f==='pitch'){
     if(t<.75){pose=t/.75;g.phase='windup';a.releaseProgress=null;}
     else {pose=1;g.phase='pitch';a.releaseProgress=(t-.75)*1.36;}
    }
    if(f==='bat'){
     g.phase='pitch';a.pitchProgress=Math.min(1,t/.55);a.swingActive=t>=.55;pose=a.swingActive?(t-.55)/.9:0;
    }
    if(f==='run'){g.phase='field';time=t*2*Math.PI/(.012*(a.motionStyle?.cadence||NightGame.movementStyle({no:a.no}).cadence));}
    if(f==='ready'){g.phase='windup';g.pitch={windupMs:1000};}
    if(f==='cheer')g.phase='result';
    if(f==='homer'||f==='strikeout'){g.phase='cinematic';g.broadcastCut={kind:f};if(f==='homer')g.field={resolved:true,outcome:'hr'};else g.pitch={strikeCelebration:{}};}
    Math.random=random;const before=random.calls();
    r.animatePlayer(a,0,role==='pitcher'?18.4:0,0,time,f==='run',pose);
    if(f==='entry'||f==='ritual')r.poseIdleMatch(g,time);
    if(f==='run')r.poseRunner(a,{progress:.3+.6*t,running:true,batter:true,speed:7},t,{x:0,y:60});
    if(f==='cheer')r.posePlayReaction(a,'hit',t,1);
    if(f==='homer'||f==='strikeout')M.eventMotion(r,a,f,t);
    r.finishHumanTorso(a);const coords=sample(a);
    metrics.calls+=random.calls()-before;Math.random=save;
    if(a.motionSample===c.id)selected=true;
    if(['bat','entry','strikeout'].includes(f)&&a.bat.visible){
     const grip=base.set(0,1,0).applyQuaternion(a.bat.quaternion);
     for(let i=0;i<2;i++)metrics.grip=Math.max(metrics.grip,a.hands[i].position.distanceTo(scratch.copy(a.bat.position).addScaledVector(grip,i===front?.015:-.135)));
    }
    if(f==='pitch'&&t<=.75){const v=a.feet[arm].position;metrics.anchor=Math.max(metrics.anchor,Math.abs(v.x-sign*.17),Math.abs(v.y-.12),Math.abs(v.z-.10));}
    frames++;return coords;
   }
   const samples=Array.from({length:25},(_,j)=>draw(j/24));result[hand]=samples;
   // Nonlinear seek, no replay history from our module. Show any changes rather than hiding them.
   draw(.87);const repeat=draw(.375);assert(selected,c.id+' was not applied');
   const drift=Math.max(...repeat.map((n,i)=>Math.abs(n-samples[9][i])));
   metrics.seekMm=Math.max(metrics.seekMm||0,drift);metrics.repeat&&=drift<=1;
   assert(metrics.grip<.0021,c.id+' grip '+metrics.grip);assert(metrics.anchor<1e-8,c.id+' anchor '+metrics.anchor);
   assert(!metrics.calls,c.id+' consumed RNG');
  }
  const h=crypto.createHash('sha256').update(JSON.stringify(result.R)).digest('hex');assert(!hashes.has(h),'duplicate '+c.id);hashes.add(h);metrics.trajectory=h;
  byGroup[f]=(byGroup[f]||0)+1;results.push(metrics);poses.push(result);
 }
 // Hash choice coverage over synthetic player identities (not a roster count).
 for(const c of clips){
  const f=c.family,k=f+'/'+c.base;if(calls[k])continue;const counts={};
  for(let n=0;n<4096;n++){const choice=M.chooseMotion({profileId:'probe-'+n},f,c.base);if(choice)counts[choice.id]=(counts[choice.id]||0)+1;}
  calls[k]=counts;
 }
 for(const c of clips)assert(calls[c.family+'/'+c.base][c.id]>0,'unreachable '+c.id);
 if(process.argv[2])fs.writeFileSync(process.argv[2],'window.MOTION_POSES='+JSON.stringify(poses)+';\n');
 const summary={frames,uniqueR:hashes.size,byGroup,maxGrip:Math.max(...results.map(e=>e.grip)),maxPivot:Math.max(...results.map(e=>e.anchor)),maxSeekMm:Math.max(...results.map(e=>e.seekMm)),rngCalls:results.reduce((n,e)=>n+e.calls,0)};
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({summary,assignment:calls,results},null,2));
 console.log(summary);assert(!summary.rngCalls);assert(summary.maxSeekMm<=1,'seek not reproducible');
})().catch(e=>{console.error(e);process.exitCode=1});
