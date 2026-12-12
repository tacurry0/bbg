'use strict';
// Run with cwd at either baseline or current source/NIGHTBALL-v56.
const fs=require('node:fs'),vm=require('node:vm');global.window=global;
for(const name of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','game','career-leagues','career-development','career-life','career-extras','squad','career'])vm.runInThisContext(fs.readFileSync('dist/'+name+'.js','utf8'),{filename:name+'.js'});
const originalRandom=Math.random,originalNow=Date.now;Date.now=()=>1700000000000;
const cases=[];
function run(seed,consistent){
 let state=seed>>>0;Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const pupil=Object.assign(new NightCareer('走塁テスト','青波高校','contact','L','LF'),{seed:'runner-v50'}),E=NightCareerExtras;
 const event=E.followingEvent(pupil);E.resolveEpisode(pupil,'live');E.resolveEpisode(pupil,'1');const g=new NightGame('career-bat','standard',()=>{},pupil.gameOptions());g.beginHalf();
 g.pitch.id='slider';g.pitch.isStrike=false;if(consistent){g.pitch.targetX=0;g.pitch.targetY=2;}
 const before={seed,goal:pupil.eventGoal.id,initialEvent:event.id,trainingGoal:g.career.trainingGoal,umpire:g.umpireId,bias:g.umpireBias,x:g.pitch.targetX,y:g.pitch.targetY,gap:NightGame.absLocation(g.pitch.targetX,g.pitch.targetY).gap,isStrike:g.pitch.isStrike};g.take();return {...before,result:g.pitch?.resultKind,metrics:g.career.metrics.training};
}
try{for(let seed=1;seed<=512;seed++){const old=run(seed,false);if(old.metrics?.success!==1){cases.push({old,fixed:run(seed,true)});if(cases.length>=3)break;}}
 console.log(JSON.stringify({cwd:process.cwd(),cases},null,2));
}finally{Math.random=originalRandom;Date.now=originalNow;}
