'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const f of ['ratings-data','players','pennant','derby','game','play-feel'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'),{filename:f+'.js'});
const random=Math.random;
function rng(seed){let v=seed>>>0;return()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};}
function make({quality=true,hand='R',throwHand='R',difficulty='standard',power=false,type='fast',x=0,y=0,fatigue=0}={}){
 const g=new NightGame('match',difficulty,()=>{},{userHome:true,weather:'clear',wind:0,conditionSeed:'bbg-v383',qualityMatch:quality,manualRunning:false});
 g.half='bottom';g.battingAssist=false;g.power=power;g.bases=[false,false,false];g.batter.hand=hand;g.batter.battingForm='standard';
 g.pitchingStaff={home:g.pitchingStaff.home.map(p=>({...p})),away:g.pitchingStaff.away.map(p=>({...p}))};g.pitcher.hand=throwHand;
 g.pitcherRecord().workload=fatigue*190;g.createPitch({id:type},{x,y});g.setPhase('pitch');g.cursor={x:g.pitch.targetX,y:g.pitch.targetY};return g;
}
function result(config,seed,full=false){
 let count=0;const next=seed===null?()=>.5:rng(seed);Math.random=()=>{count++;return next();};
 const g=make(config),{rx,ry}=g.batSize;
 const aim={x:g.pitch.targetX+(config.dx||0)*(rx+.07),y:g.pitch.targetY+(config.dy||0)*(ry+.07)};
 let output=null;const start=g.startField;
 g.startField=function(speed,launch,spray,cpu,perfect,contact,presentation){output={speed,launch,spray,perfect,contact,spin:null};if(full){start.call(this,speed,launch,spray,cpu,perfect,contact,presentation);output.spin={back:this.hit.spinBack,side:this.hit.spinSide};output.landing={...this.field.landing};}};
 g.attempt(aim,!!config.power,config.delta||0,!!config.cpu);
 return {g,output,count};
}
try{
 Math.random=()=>.5;
 const samples=[0,.1,.25,.4,.55,.7,.85,.95,1,1.12,1.24];
 const curves=[];
 for(const type of NightGame.TYPES){
  const r=make({type:type.id}),l=make({type:type.id,throwHand:'L'}),p=r.pitch;
  assert.equal(p.curve383.v,383);
  assert(Math.abs(r.pitchAt(0).x-p.releaseX)<1e-10);assert(Math.abs(r.pitchAt(0).y-p.releaseY)<1e-10);
  assert(Math.abs(r.pitchAt(1).x-p.targetX)<1e-10);assert(Math.abs(r.pitchAt(1).y-p.targetY)<1e-10);
  const row={id:type.id,duration:p.duration,speed:p.speed,spin:p.spinRpm,points:[],sameTime:[]};
  for(const ms of [0,100,250,400,550,700,850]){const u=ms/p.duration;if(u>1.24){row.sameTime.push({ms,u,complete:true});continue;}const q=r.pitchAt(u),v=r.pitchAt(u+.0001);row.sameTime.push({ms,u,world:{x:.68*q.x,y:r.pitchVisualHeight(u),z:17.2*(1-u)+.6},velocityPerSecond:{x:.68*(v.x-q.x)*1e7/p.duration,z:-17200/p.duration}});}
  for(const u of samples){const a=r.pitchAt(u),b=l.pitchAt(u);assert(Number.isFinite(a.x+a.y));assert(Math.abs(a.x+b.x)<1e-9,'right/left mirror '+type.id);if(type.id!=='knuckle')assert(Math.abs(a.y-b.y)<1e-9,'vertical '+type.id);assert(r.pitchVisualHeight(u)>=.037);row.points.push([u,a.x,a.y]);}
  const e=1e-5,a=r.pitchAt(1-e),b=r.pitchAt(1),c=r.pitchAt(1+e);
  assert(Math.abs((b.x-a.x)/e-(c.x-b.x)/e)<.002,'plate tangent x '+type.id);
  assert(Math.abs((b.y-a.y)/e-(c.y-b.y)/e)<.002,'plate tangent y '+type.id);
  curves.push(row);
 }
 // Paired tunnels retain the same release/plate location, separate smoothly
 // after the first part of flight, and preserve their real-time depth gap.
 const fastCurve=curves.find(c=>c.id==='fast'),tunnelPairs=[];
 for(const id of ['fork','split','cutter','slider','change','curve']){
  const other=curves.find(c=>c.id===id),distances=other.points.map((p,i)=>({u:p[0],distance:Math.hypot(p[1]-fastCurve.points[i][1],p[2]-fastCurve.points[i][2])}));
  assert(distances[1].distance<Math.max(...distances.filter(p=>p.u>=.55&&p.u<=.95).map(p=>p.distance))*.25,id+' shares an early tunnel');
  assert(distances[0].distance<1e-10&&distances.find(p=>p.u===1).distance<1e-10,id+' retains common endpoints');
  const sameTime=other.sameTime.filter(p=>!p.complete).map(p=>({ms:p.ms,depth:p.world.z,fastDepth:fastCurve.sameTime.find(q=>q.ms===p.ms)?.world?.z}));
  assert(sameTime.some(p=>p.ms>0&&Number.isFinite(p.fastDepth)&&Math.abs(p.depth-p.fastDepth)>.01),id+' retains different arrival time');
  tunnelPairs.push({id,duration:other.duration,fastDuration:fastCurve.duration,distances,sameTime});
 }
 // UI intent and wrapper flags must keep mode-specific engines unchanged.
 const boundary=make();assert(boundary.qualityMatch);boundary.qualityMatchEnabled=false;assert(!boundary.qualityMatch);boundary.qualityMatchEnabled=undefined;
 for(const flag of ['variety','realBoard','derby','challenge','career','umpireMode','timeAttack','competition','apbcFixtureId','worldFixture','ctFixture','survival','draftBattle','conquest','scrimmageGame','allstarEvent','farmGame','campaign']){boundary[flag]={};assert(!boundary.qualityMatch,flag+' excludes changes');boundary[flag]=null;}
 for(const mode of ['pennant','practice','bullpen','pitching','derby']){boundary.mode=mode;assert(!boundary.qualityMatch,mode+' excludes changes');}boundary.mode='match';assert(boundary.qualityMatch);
 const q=make(),old={...q.pitch};delete old.curve383;q.pitch=old;const legacy=q.pitchAt(.7);q.pitch={...old,curve383:NightGame.pitchCurve383(old,{movement:99})};const fresh=q.pitchAt(.7);assert.notDeepEqual(fresh,legacy);
 const specific=NightGame.pitchCurve383(old,{movement:48});assert.notDeepEqual(specific,q.pitch.curve383,'pitcher-dependent shape without random rolls');
 assert.deepEqual(NightGame.closestBatPoint({x:0,y:0,z:0},{x:0,y:0,z:0},{x:0,y:1,z:0}),{s:0,point:{x:0,y:0,z:0},normal:{x:0,y:1,z:0},distance:1});
 const center=result({dx:0,dy:0,delta:0,power:true},37,true),centerRef=result({quality:false,dx:0,dy:0,delta:0,power:true},37,true);
 assert(center.output?.contact?.contact3D);assert(Math.abs(center.output.speed-centerRef.output.speed)*3.6<.05,'centered reference velocity');
 const desc=center.output.contact.contact3D;assert(desc.sampleCount<=33);assert(desc.closestGap<.001);assert.equal(NightPlayFeel.contactKind(center.g.hit),'sweet');
 for(const hand of ['R','L'])for(const delta of [-.1,0,.1])for(const dy of [-.6,0,.6]){
  const a=result({hand,delta,dy,dx:.25,power:true},null,true),b=result({hand:hand==='R'?'L':'R',throwHand:'L',delta,dy,dx:-.25,power:true},null,true);
  if(a.output&&b.output){assert(Math.abs(a.output.speed-b.output.speed)<.00001);assert(Math.abs(a.output.spray+b.output.spray)<.00001,'signed physical direction');}
 }
 const tip=result({dx:-.85},71),root=result({dx:.85},71);
 assert.equal(tip.output.contact.contact3D.kind,'tip');assert.equal(root.output.contact.contact3D.kind,'jammed');
 const upper=result({dy:.65},11),lower=result({dy:-.65},11);assert(upper.output.launch>lower.output.launch);assert(upper.output.contact.contact3D.vertical>0);assert(lower.output.contact.contact3D.vertical<0);
 // Existing hit envelope is the only rejection gate. The 3D response changes
 // velocity/face/spin continuously without adding a second hidden miss test.
 const source=rng(383),N=10000,totals={trials:N,oldContacts:0,newContacts:0,oldPerfect:0,newPerfect:0,oldFouls:0,newFouls:0,meanSpeedDeltaKmh:0,maxPerfectDeltaKmh:0,meanAngleDelta:0,changedResponses:0,trajectoryPairs:0,meanCarryDelta:0};
 let absSpeed=0,angle=0,carry=0,spray=0,spinBack=0,spinSide=0;const groups={};
 for(let i=0;i<N;i++){
  const c={type:NightGame.TYPES[i%NightGame.TYPES.length].id,hand:i%2?'L':'R',throwHand:i%4<2?'R':'L',power:i%2===0,difficulty:['casual','standard','pro'][i%3],x:(source()-.5)*2.3,y:(source()-.5)*2.3,dx:(source()-.5)*2.4,dy:(source()-.5)*2.0,delta:(source()-.5)*.44,fatigue:i%5===0?.7:0,cpu:i%7===0};
  const full=i%25===0,a=result({...c,quality:false},i+3300,full),b=result(c,i+3300,full);
  const buckets=['type:'+c.type,'difficulty:'+c.difficulty,'hand:'+c.hand,'power:'+c.power,'fatigue:'+c.fatigue,'cpu:'+c.cpu].map(key=>groups[key]??=( {trials:0,oldContacts:0,newContacts:0,oldPerfect:0,newPerfect:0,oldFouls:0,newFouls:0,speedDeltaKmh:0,absSprayDeltaDeg:0} ));
  for(const k of buckets){k.trials++;k.oldContacts+=Number(!!a.output);k.newContacts+=Number(!!b.output);}
  assert.equal(!!b.output,!!a.output,'unchanged contact gate '+i);
  if(!full)assert.equal(a.count,b.count,'no new RNG consumption '+i);
  if(a.output)totals.oldContacts++;if(b.output)totals.newContacts++;
  if(!a.output)continue;
  const x=a.output,y=b.output,d=y.contact.contact3D;assert(d&&d.sampleCount<=33&&Number.isFinite(d.relativeSpeed));assert(d.point.y>=.037);
  if(x.perfect)totals.oldPerfect++;if(y.perfect)totals.newPerfect++;
  if(Math.abs(x.spray)>Math.PI/4)totals.oldFouls++;if(Math.abs(y.spray)>Math.PI/4)totals.newFouls++;
  const speedDelta=(y.speed-x.speed)*3.6;totals.meanSpeedDeltaKmh+=speedDelta;absSpeed+=Math.abs(speedDelta);angle+=Math.abs(y.launch-x.launch);
  spray+=Math.abs(y.spray-x.spray)*180/Math.PI;
  for(const k of buckets){k.oldPerfect+=Number(!!x.perfect);k.newPerfect+=Number(!!y.perfect);k.oldFouls+=Number(Math.abs(x.spray)>Math.PI/4);k.newFouls+=Number(Math.abs(y.spray)>Math.PI/4);k.speedDeltaKmh+=speedDelta;k.absSprayDeltaDeg+=Math.abs(y.spray-x.spray)*180/Math.PI;}
  if(x.perfect)totals.maxPerfectDeltaKmh=Math.max(totals.maxPerfectDeltaKmh,Math.abs(speedDelta));
  if(Math.abs(speedDelta)>.01||Math.abs(x.launch-y.launch)>.01||Math.abs(x.spray-y.spray)>.0001)totals.changedResponses++;
  if(full){totals.trajectoryPairs++;spinBack+=y.spin.back-x.spin.back;spinSide+=y.spin.side-x.spin.side;carry+=Math.hypot(y.landing.x,y.landing.y)-Math.hypot(x.landing.x,x.landing.y);}
 }
 assert(totals.newContacts>1000);assert.equal(totals.newContacts,totals.oldContacts);assert.equal(totals.newPerfect,totals.oldPerfect);
 assert(totals.changedResponses>totals.newContacts*.7,'response must be real, not unused metadata');
 assert(totals.maxPerfectDeltaKmh<2,'center/core velocity stays calibrated '+totals.maxPerfectDeltaKmh);
 totals.meanSpeedDeltaKmh/=totals.newContacts;totals.meanAbsSpeedDeltaKmh=absSpeed/totals.newContacts;totals.meanAngleDelta=angle/totals.newContacts;totals.meanCarryDelta=carry/Math.max(1,totals.trajectoryPairs);
 totals.meanAbsSprayDeltaDeg=spray/totals.newContacts;totals.meanBackspinDeltaRpm=spinBack/totals.trajectoryPairs;totals.meanSidespinDeltaRpm=spinSide/totals.trajectoryPairs;
 for(const k of Object.values(groups)){k.meanSpeedDeltaKmh=k.speedDeltaKmh/Math.max(1,k.newContacts);k.meanAbsSprayDeltaDeg=k.absSprayDeltaDeg/Math.max(1,k.newContacts);delete k.speedDeltaKmh;delete k.absSprayDeltaDeg;assert.equal(k.oldContacts,k.newContacts);assert.equal(k.oldPerfect,k.newPerfect);}
 // Complete actual field play for representative ground/liner/fly/foul balls.
 let completed=0;
 for(let i=0;i<48;i++){
  const a=result({dx:(i%5-2)*.2,dy:(i%7-3)*.2,delta:(i%3-1)*.07,power:i%2===0},600+i,true);if(!a.output)continue;
  const g=a.g;g.startField=NightGame.prototype.startField;g.autoDefense=true;g.autoBatting=true;g.fastForward=false;
  for(let n=0;n<3600&&g.phase==='field';n++)g.update(1000/60);
  assert.notEqual(g.phase,'field','representative play must resolve '+i);assert(Number.isFinite(g.homeScore+g.awayScore+g.outs));completed++;
 }
 console.log('v383 paired logical-input balance (hit rate denominator = attempts)',JSON.stringify(totals));
 console.log('PASS v383: 21 pitch families, mirrored tangents/endpoints, deterministic 33-sample contact, 10000 paired swings, '+totals.trajectoryPairs+' paired full trajectories, '+completed+' resolved field plays');
 if(process.env.BBG_BALLPLAY_REPORT)fs.writeFileSync(process.env.BBG_BALLPLAY_REPORT,JSON.stringify({totals,groups,curves,tunnelPairs,completed},null,2));
}finally{Math.random=random;}
