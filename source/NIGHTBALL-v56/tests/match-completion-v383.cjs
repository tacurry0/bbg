'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const f of ['ratings-data','players','pennant','derby','game','match-intro','match-quality','play-feel','broadcast-visuals'])vm.runInThisContext(fs.readFileSync((process.env.BBG_ENGINE_DIST||'dist')+'/'+f+'.js','utf8'),{filename:f+'.js'});
const originalRandom=Math.random;
if(process.env.BBG_PHYSICS==='legacy'){
 const create=NightGame.prototype.createPitch;
 NightGame.prototype.createPitch=function(...args){create.apply(this,args);if(this.pitch)delete this.pitch.curve383;};
 NightGame.prototype.batContact383=()=>null;
}
const clubs=NightTeams.all.filter(t=>t.pitchers?.length&&t.batters?.length>=9);
function random(seed){let state=seed>>>0;return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
const report=[];
try{
 for(const innings of [1,3,5,9])for(let trial=0;trial<8;trial++){
  const seed=innings*100+trial+38300;Math.random=random(seed);let ends=0,pitches=0,contacts=0,resumed=false,steps=0,lastState='',lastChange=0;
  const events=(type,data)=>{if(type==='end')ends++;if(type==='sound'&&data==='pitch')pitches++;if(type==='field')contacts++;};
  const home=clubs[trial%clubs.length],away=clubs[(trial+3)%clubs.length],hz=[30,60,90,120][trial%4];
  let g=new NightGame('match',['casual','standard','pro'][trial%3],events,{qualityMatch:true,homeTeamId:home.id,awayTeamId:away.id,userHome:trial%2===0,innings,weather:trial%4===0?'rain':'clear',wind:trial%3-1,conditionSeed:'completion-'+seed,battingAssist:trial%2===0,manualRunning:false,tiebreak:trial===7});
  g.autoDefense=true;g.autoBatting=true;g.fastForward=false;g.presentationMode=['full','standard','fast'][trial%3];
  const resumedAt=['pitch','field','result','change'][trial%4];
  while(g.phase!=='ended'&&steps<1200000){
   if(g.phase==='change')g.acknowledgeHalf();
   g.update(1000/hz);steps++;
   const state=[g.inning,g.half,g.phase,g.phaseTime,g.outs,g.balls,g.strikes,g.homeScore,g.awayScore].join('/');
   if(state!==lastState){lastState=state;lastChange=steps;}
   assert(steps-lastChange<5000,'stalled state '+lastState);
   if(!resumed&&trial>=4&&g.phase===resumedAt){
    const snap=JSON.parse(JSON.stringify(g.snapshot())),before=[g.homeScore,g.awayScore,g.outs,g.balls,g.strikes,g.inning,g.half],players=g.lineups.home.map(p=>p.id).concat(g.lineups.away.map(p=>p.id));
    // Missing new flags emulate an old checkpoint without deleting game data.
    if(trial===7)delete snap.state.qualityMatchEnabled;
    const restored=NightGame.restore(snap,events);assert(restored);if(!process.env.BBG_ENGINE_DIST)assert(restored.qualityMatch);
    assert.deepEqual([restored.homeScore,restored.awayScore,restored.outs,restored.balls,restored.strikes,restored.inning,restored.half],before);
    assert.deepEqual(restored.lineups.home.map(p=>p.id).concat(restored.lineups.away.map(p=>p.id)),players);
    g=restored;g.autoDefense=true;g.autoBatting=true;g.fastForward=false;resumed=true;
   }
  }
  assert.equal(g.phase,'ended','match must complete '+JSON.stringify({innings,trial,lastState,steps}));assert.equal(ends,1,'one finish event');
  for(let i=0;i<5;i++)g.update(50);assert.equal(ends,1,'no duplicate finish after result');
  const box=Object.values(g.box),sum=k=>box.reduce((n,b)=>n+(b[k]||0),0),pa=sum('pa'),ab=sum('ab'),hits=sum('h'),hr=sum('hr');
  assert(pa>=ab&&ab>=hits&&hits>=hr);assert(pitches>0);assert(g.homeScore>=0&&g.awayScore>=0);assert(g.outs<=g.outsNeeded);
  report.push({innings,trial,seed,hz,home:home.id,away:away.id,presentation:g.presentationMode||'standard',steps,pitches,contacts,score:[g.awayScore,g.homeScore],pa,ab,hits,hr,battingAverage:ab?hits/ab:0,hrPerPa:pa?hr/pa:0,resumed,resumedAt:resumed?resumedAt:null,finalInning:g.inning,finalHalf:g.half,draw:g.homeScore===g.awayScore});
 }
 const groups=[1,3,5,9].map(innings=>{const r=report.filter(x=>x.innings===innings),sum=k=>r.reduce((n,x)=>n+x[k],0),ab=sum('ab'),pa=sum('pa'),hits=sum('hits'),hr=sum('hr');return {innings,matches:r.length,completed:r.length,pitches:sum('pitches'),pa,ab,hits,hr,battingAverage:hits/ab,hrPerPa:hr/pa,resumed:r.filter(x=>x.resumed).length,draws:r.filter(x=>x.draw).length};});
 console.log((process.env.BBG_ENGINE_DIST?'v382 baseline':process.env.BBG_PHYSICS==='legacy'?'v383 R1 only':'v383 integrated')+' real update match totals (fastForward=false)',JSON.stringify(groups));
 console.log('PASS v383: 32 ordinary matches at 30/60/90/120Hz, 1/3/5/9 innings, full/standard/fast presentation, 16 JSON checkpoint continuations, one finish each');
 if(process.env.BBG_MATCH_REPORT)fs.writeFileSync(process.env.BBG_MATCH_REPORT,JSON.stringify({groups,matches:report},null,2));
}finally{Math.random=originalRandom;}
