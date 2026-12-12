'use strict';
// T20: extend the real-update completion driver with paired, seeded matches.
// Only the presentation mode changes. Drive actions by game phase, never by
// wall-clock time; leave automatic-play flags off so ordinary TV cuts run.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;
for(const file of ['ratings-data','players','pennant','derby','game','match-intro','match-quality','play-feel','broadcast-visuals'])vm.runInThisContext(fs.readFileSync('dist/'+file+'.js','utf8'),{filename:file+'.js'});
const originalRandom=Math.random,copy=value=>JSON.parse(JSON.stringify(value));
function seeded(seed){let state=seed>>>0,calls=0;const random=()=>{calls++;state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};random.calls=()=>calls;return random;}
const cases=[
 {seed:383101,innings:1,userHome:true,weather:'clear'},
 {seed:383303,innings:3,userHome:false,weather:'cloudy'},
 {seed:383505,innings:5,userHome:true,weather:'rain'}
];
const dt=1000/60,report={policy:'60 Hz real updates; acknowledge each half immediately; same four target/pitch-type cycle at aim > 480 ms; swing at progress >= 0.98 with deterministic aim offset on strikes or two-strike protection; fastForward/autoDefense/autoBatting/spectate all false',limits:'Simulated engine time includes opening presentations and actual broadcast cuts. Browser UI feedback holds, replay playback, audio duration and device loading time are outside this paired test.',matches:[],comparisons:[]};
function run(config,mode){
 const random=seeded(config.seed);Math.random=random;
 let g,ends=0,pitches=0,steps=0,firstPitchMs=null,totalMs=0;
 const plates=[],outs=[],pitchOrder=[],cuts=[],actions=[],phaseMs={};
 g=new NightGame('match','standard',(type,data)=>{if(type==='end')ends++;if(type==='sound'&&data==='pitch'){pitches++;firstPitchMs??=totalMs;}},{qualityMatch:true,homeTeamId:'owls',awayTeamId:'foxes',userHome:config.userHome,innings:config.innings,weather:config.weather,wind:0,conditionSeed:'presentation-equivalence-'+config.seed,battingAssist:true,manualRunning:false,cpuLevel:'strong'});
 g.presentationMode=mode;g.autoDefense=false;g.autoBatting=false;g.fastForward=false;g.spectate=false;
 const complete=g.completePitch,endAtBat=g.endAtBat,addOut=g.addOut,startCut=g.startBroadcastCut;
 // Test-only observers preserve each original method, argument and return.
 g.completePitch=function(kind){const p=this.pitch,b=this.batter,pit=this.pitcher;const result=complete.apply(this,arguments);pitchOrder.push({kind,inning:this.inning,half:this.half,batter:b?.id,pitcher:pit?.id,type:p?.id,speed:p?.speed,target:[p?.targetX,p?.targetY]});return result;};
 g.endAtBat=function(kind,runs=0){const batter=this.batter.id,pitcher=this.pitcher.id,result=endAtBat.apply(this,arguments);plates.push({kind,runs,batter,pitcher,inning:this.inning,half:this.half,outs:this.outs,score:[this.awayScore,this.homeScore],battingIndex:copy(this.battingIndex)});return result;};
 g.addOut=function(method,pitcher){const result=addOut.apply(this,arguments);outs.push({method:method||null,pitcher:pitcher||null,inning:this.inning,half:this.half,outs:this.outs,score:[this.awayScore,this.homeScore],batter:this.batter.id});return result;};
 g.startBroadcastCut=function(kind,data,duration){const result=startCut.apply(this,arguments);if(result)cuts.push({kind,duration:this.broadcastCut.duration,inning:this.inning,half:this.half});return result;};
 while(g.phase!=='ended'&&steps<1200000){
  if(g.phase==='change')assert(g.acknowledgeHalf());
  g.maybeBroadcastCut();
  if(g.phase==='aim'&&g.defending&&g.phaseTime>480){
   const targets=[[-.6,-.55],[.52,.3],[.15,-.3],[-.2,.7]],target=targets[pitches%targets.length];
   g.pitchType=g.pitcher.pitches[pitches%g.pitcher.pitches.length];g.cursor={x:target[0],y:target[1]};
   actions.push({kind:'pitch',inning:g.inning,half:g.half,batter:g.batter.id,count:[g.balls,g.strikes],type:g.pitchType,aim:copy(g.cursor)});assert(g.throwPitch());
  }
  const phase=g.phase;phaseMs[phase]=(phaseMs[phase]||0)+dt;totalMs+=dt;
  g.update(dt);steps++;
  if(g.phase==='pitch'&&!g.defending&&!g.pitch.swung&&g.pitch.progress>=.98&&(g.pitch.isStrike||g.strikes===2)){
   const offset=[-.18,.04,.2,-.06][pitches%4];g.cursor={x:g.pitch.targetX+offset,y:g.pitch.targetY-offset*.45};g.power=pitches%4===0;
   actions.push({kind:'bat',inning:g.inning,half:g.half,batter:g.batter.id,count:[g.balls,g.strikes],power:g.power,aim:copy(g.cursor),progress:g.pitch.progress});g.swing();
  }
 }
 assert.equal(g.phase,'ended',JSON.stringify({config,mode,phase:g.phase,inning:g.inning,half:g.half,outs:g.outs,steps}));
 assert.equal(ends,1);for(let i=0;i<5;i++)g.update(dt);assert.equal(ends,1);
 assert(pitches>0&&plates.length>0&&outs.length>0);
 const official={score:[g.awayScore,g.homeScore],lines:{away:g.away,home:g.home},hits:[g.awayHits,g.homeHits],errors:[g.awayErrors,g.homeErrors],final:{inning:g.inning,half:g.half,outs:g.outs,balls:g.balls,strikes:g.strikes,battingIndex:g.battingIndex,bases:g.bases,baseIds:g.baseIds},box:g.box,pitchingStats:g.pitchingStats,plates,outs,pitchOrder,actions};
 const result={...config,mode,hz:60,steps,pitches,ends,rngCalls:random.calls(),totalMs,firstPitchMs,openingWaitMs:phaseMs.intro||0,cutWaitMs:phaseMs.cinematic||0,resultWaitMs:phaseMs.result||0,phaseMs,cuts,official:copy(official)};
 report.matches.push(result);return result;
}
try{
 for(const config of cases){
  const rows=['full','standard','fast'].map(mode=>run(config,mode)),[full,standard,fast]=rows;
  for(const row of rows.slice(1)){
   assert.deepEqual(row.official,full.official,'official score/RBI/out/order and same input decisions: '+config.seed+'/'+row.mode);
   assert.equal(row.rngCalls,full.rngCalls,'presentation must not consume gameplay RNG');
  }
  assert(full.openingWaitMs>standard.openingWaitMs&&standard.openingWaitMs>fast.openingWaitMs,'opening waits decrease');
  assert(full.cutWaitMs>standard.cutWaitMs&&standard.cutWaitMs>fast.cutWaitMs,'actual optional cut waits decrease');
  assert.equal(fast.cuts.length,0,'fast has no optional TV cuts');
  assert(full.totalMs>standard.totalMs&&standard.totalMs>fast.totalMs,'total controlled match time decreases');
  report.comparisons.push({seed:config.seed,innings:config.innings,score:full.official.score,plateAppearances:full.official.plates.length,recordedOuts:full.official.outs.length,rbi:Object.values(full.official.box).reduce((sum,b)=>sum+(b.rbi||0),0),sameOfficialRecords:true,sameInputDecisions:true,sameRngCalls:true,waits:rows.map(row=>({mode:row.mode,totalMs:row.totalMs,firstPitchMs:row.firstPitchMs,openingMs:row.openingWaitMs,cutsMs:row.cutWaitMs,cutCount:row.cuts.length}))});
 }
 report.passed=true;
 console.log('PASS T20: 3 paired fixtures × full/standard/fast; score, RBI, every out, batter/pitch order, input decisions and RNG consumption identical; actual opening/cut waits shorten.');
 console.log(JSON.stringify(report.comparisons,null,2));
}catch(error){report.passed=false;report.error=error.stack;throw error;}
finally{Math.random=originalRandom;const out=process.env.BBG_PRESENTATION_REPORT||'work/presentation-equivalence-v383/report.json';fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2));}
