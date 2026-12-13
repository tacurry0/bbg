// Actual game update and broadcast-cut dispatch; no direct call to the motion module.
'use strict';
const {loadEngine,seeded,mathRenderer}=require(require('node:path').resolve('tests/helpers/action-fixtures-v383.cjs')),assert=require('node:assert/strict');
loadEngine();
const reference=!!process.env.MOTION_BASELINE;
(async()=>{
 const {r,T}=await mathRenderer(),{clips}=await import('../dist/motion-library.js?v=391'),club=NightTeams.get('owls');
 for(const k of ['ball','ballHalo','ballShadow','trail','landing','landingInner'])r[k]={visible:true};
 const player=role=>r.makePlayer(role,'home',role==='pitcher'?18:8);
 r.runners=[player('runner')];r.fielders=[player('fielder'),player('fielder')];r.pitcher=player('pitcher');r.batter=player('batter');
 const runner=r.runners[0];r.players=[r.pitcher,r.batter,...r.runners,...r.fielders];
 const original=Math.random,seed=704;
 const make=()=>{Math.random=seeded(seed);const g=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:3,park:'night',weather:'clear',wind:0,conditionSeed:'motion391',manualRunning:false});r._renderGame=g;return g;};
 const report={seed,frames:0,forced:[],automatic:{},rngCalls:0,cold:[],steadyCalls:0,mutations:0,negative:[]};
 function draw(g,f,t,id){
  const a=f==='homer'?runner:f==='strikeout'?r.batter:r.pitcher;
  g.phaseTime=g.broadcastCut.duration*t;a.motionPreviewId=id||null;a.motionSample=null;
  const snap=JSON.stringify([g.snapshot(),g.phase,g.phaseTime,g.broadcastCut,g.homeScore,g.awayScore]),at=Math.random.calls();
  r.renderLiveCut(g,1234);a.root.updateMatrixWorld(true);
  const calls=Math.random.calls()-at;
  report.rngCalls+=calls;if(!id)report.cold.push([f,calls]);else report.steadyCalls+=calls;
  if(snap!==JSON.stringify([g.snapshot(),g.phase,g.phaseTime,g.broadcastCut,g.homeScore,g.awayScore]))report.mutations++;
  assert(a.root.visible);assert(a.bat.matrixWorld.elements.every(Number.isFinite));
  report.frames++;return a.motionSample;
 }
 function bank(g,f,from,to){
  const auto=draw(g,f,(from+to)/2);assert(reference?!auto:auto?.startsWith(f+'-'),f+' auto: '+auto);report.automatic[f]=auto;
  for(const c of clips.filter(c=>c.family===f)){
   for(const step of [.06,.35,.51,.82,.97,.06]){const id=draw(g,f,from+step*(to-from),c.id);if(!reference)assert.equal(id,c.id);}
   report.forced.push(c.id);
  }
 }
 const hr=make();hr.startField(60,30,0,false,true,{quality:1,side:0,timing:0});
 for(let n=0;n<700&&!hr.field.resolved;n++)hr.update(20);
 assert.equal(hr.field.outcome,'hr');assert(hr.field.resolved);
 assert(hr.maybeBroadcastCut());assert.equal(hr.broadcastCut.kind,'homer');
 report.homer={outcome:hr.field.outcome,side:hr.side,cutMs:hr.broadcastCut.duration,score:[hr.homeScore,hr.awayScore]};
 bank(hr,'homer',0,1);
 if(!reference)assert(runner.bat.visible);
 for(const [test,prop,key,value] of [['unresolved',hr.field,'resolved',false],['single',hr.field,'outcome','single'],['preview',hr.broadcastCut,'preview',true]]){
  const old=prop[key];prop[key]=value;
  assert.equal(draw(hr,'homer',.2,'homer-07'),null);
  assert(!runner.bat.visible,'bat visibility leaked outside cut');prop[key]=old;report.negative.push(test);
 }
 assert(hr.endBroadcastCut());assert.equal(hr.phase,'result');assert.equal(hr.phaseTime,0);
 const k=make();k.setPhase('pitch');k.pitch={speed:126};k.strikes=2;k.seedRunners(3,0);k.strike(true);
 assert(k.maybeBroadcastCut());assert.equal(k.broadcastCut.kind,'strikeout');
 report.strikeout={outs:k.outs,level:k.broadcastCut.level,cutMs:k.broadcastCut.duration};
 bank(k,'cheer',0,.68);bank(k,'strikeout',.68,1);assert(k.endBroadcastCut());assert.equal(k.phase,'result');assert.equal(k.phaseTime,0);
 Math.random=original;if(process.argv[2]){const baseline=JSON.parse(require('node:fs').readFileSync(process.argv[2]));assert.deepEqual(report.cold,baseline.cold);assert.equal(report.rngCalls,baseline.rngCalls);report.extraRng=report.rngCalls-baseline.rngCalls;}assert.equal(report.steadyCalls,0);assert.equal(report.mutations,0);assert.equal(report.forced.length,50);
 console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
