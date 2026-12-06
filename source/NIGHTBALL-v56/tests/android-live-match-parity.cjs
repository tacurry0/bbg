// Fixed-input full short match through actual Web v323 flight, swing and field update.
// No prescribed outcomes. This is a diagnostic; discrepancies must stay visible.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
global.window=global;
for(const name of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','game','match-presets'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../dist',name+'.js'),'utf8'),{filename:name+'.js'});
const old=Math.random;Math.random=()=>.5;
try{
 let activeGame=null;const soundEvents=[];
 const g=new NightGame('match','standard',(type,name)=>{if(type==='sound'&&activeGame?.phase==='field'&&['bounce','wall','pickup','throw','catch'].includes(name))soundEvents.push({kind:name,time:activeGame.field.elapsed});},{userHome:false,innings:1,weather:'clear',park:'tokyo-dome',wind:0,battingAssist:false});activeGame=g;
 // Same neutral base ratings as the native non-roster fixture. Retain the
 // actual source matchup, defense, running and scoring algorithms.
 for(const side of ['home','away']){
  for(const p of new Set([...g.teams[side].batters,...g.lineups[side]])){
   Object.assign(p,{contact:65,power:65,run:65,field:65,arm:65,catch:65,catching:65,hand:'R',trait:'',stats:{},matchupEvidence:null,gameCondition:0});delete p.careerForm;
  }
  for(const p of g.pitchingStaff[side])Object.assign(p,{control:65,stamina:65,movement:65,velocity:148,hand:'R',field:65,run:65,arm:65,pitches:['fast'],pitchDetails:{},velocityEvidence:{},gameCondition:0});
 }
 // Exclude presentation cuts and input-assist clocks from this diagnostic.
 Object.defineProperty(g,'liveCutsEnabled',{value:false});
 Object.defineProperty(g,'resultCutsEnabled',{value:false});
 g.conditionFor=()=>0;
 g.half='top';g.inning=1;g.battingAssist=false;g.batStylePause=true;
 assert.equal(g.park.theme,'dome');assert.equal(g.cpuLevel,null);console.log('LIVE_MATCH_PARK '+JSON.stringify({id:g.park.id,theme:g.park.theme,surface:'artificial',roll:1.13,bounce:1.10,field_skill:0,rating:65}));
 let sequence=0,halfIndex=0,previousHalf='',contacts=0,withRunners=0,finished=false;
 const dt=1000/120;
 function inputFor(i){
  if(i<4)return {kind:'take',target:{x:0,y:1.35},aim:{x:0,y:0},u:1,power:false};
  if(i===4)return {kind:'ground',target:{x:0,y:0},aim:{x:.09,y:-.18},u:1,power:false};
  if(i===5)return {kind:'fly',target:{x:0,y:0},aim:{x:-.08,y:.20},u:1,power:true};
  if(i===6)return {kind:'liner',target:{x:.25,y:0},aim:{x:.28,y:.02},u:1.065,power:false};
  return {kind:'miss',target:{x:0,y:0},aim:{x:1.45,y:0},u:1,power:false};
 }
 function counts(){return {scores:[g.awayScore,g.homeScore],inning:g.inning,half:g.half==='top'?0:1,outs:g.outs,balls:g.balls,strikes:g.strikes,bases:g.bases.map(Boolean),finished};}
 function fieldSample(){
  const f=g.field,b=f.ball,runners=[null,null,null,null];
  for(const r of f.runners)runners[r.start]=r.progress;
  return {t:f.elapsed,ball:[b.x,b.y,b.z],runners,fielders:f.fielders.map(p=>[p.x,p.y,p.moveSpeed||0]),chaser:f.chaser,holder:f.manual?.secured?f.manual.holder:-1,receiver:f.throw?.receiver??-1,secured:!!f.manual?.secured,throwing:!!f.throw,landed:b.bounces>0};
 }
 while(!finished&&sequence<80){
  if(g.half!==previousHalf){previousHalf=g.half;halfIndex=0;}
  g.userHome=g.half==='bottom';
  const command=inputFor(halfIndex),before=counts(),id=g.inning+':'+(g.half==='top'?0:1)+':'+halfIndex;
  g.createPitch(NightGame.TYPES.find(p=>p.id==='fast'),command.target);
  g.setPhase('windup');g.phaseTime=10000;g.update(1,true);
  assert(g.pitch.delivered,id+' delivery');
  const p=g.pitch,pitchMs=p.duration;
  let remaining=pitchMs*command.u,elapsed=remaining;
  while(remaining>1e-7&&g.phase==='pitch'){const step=Math.min(dt,remaining);g.update(step,true);remaining-=step;}
  soundEvents.length=0;const samples=[];let hit={},field={},nextSample=.25;
  if(command.kind!=='take'){
   g.setCursor(command.aim.x,command.aim.y);g.power=command.power;g.bunt=false;
   assert(g.swing(),id+' swing');
   if(g.field&&g.phase==='field'){
    contacts++;if(before.bases.some(Boolean))withRunners++;
    const ball=g.field.ball;
     assert(Math.abs(g.field.fielders[0].reaction-.20)<1e-9&&Math.abs(g.field.fielders[7].reaction-.625)<1e-9,id+' pitcher/outfielder reaction '+JSON.stringify(g.field.fielders.map(p=>p.reaction)));
     assert(Math.abs(g.field.fielders[0].speed-6.72816)<1e-9&&Math.abs(g.field.fielders[0].arm-31.96)<1e-9,id+' pitcher speed and arm');
    hit={kmh:g.hit.exitKmh,launch:g.hit.launchAngle,spray:g.hit.sprayAngle,back:g.hit.spinBack,side:g.hit.spinSide};
     const vz=ball.vz/(ball.flightLift??1);hit.raw={kmh:Math.hypot(ball.vx,ball.vy,vz)*3.6,launch:Math.atan2(vz,Math.hypot(ball.vx,ball.vy))*180/Math.PI,spray:Math.atan2(ball.vx,ball.vy)*180/Math.PI};
     hit.field_conditions=g.field.fielders.map(p=>[p.fieldRating,p.runRating,p.armRating,p.speed,p.arm,p.reach,p.catchReach,p.reaction]);
    samples.push(fieldSample());
   }
  }
  for(let frame=0;frame<3600&&(!p.logged||g.phase==='field');frame++){
   g.update(dt,true);elapsed+=dt;
   if(Object.keys(hit).length&&g.field&&g.field.elapsed+1e-6>=nextSample){samples.push(fieldSample());nextSample+=.25;}
  }
  assert(p.logged&&g.phase!=='field',id+' physical outcome timeout '+g.phase);
  const event=g.pitchTrace.at(-1).result;
  if(Object.keys(hit).length&&g.field){
   samples.push(fieldSample());
   const pickup=g.playEvents.find(e=>e.type==='pickup'||e.type==='catch');
   field={t:g.field.elapsed,catch:pickup?.type==='catch'?'catch':'',pickup_t:pickup?.time??0,throws:g.playEvents.filter(e=>e.type==='throw-arrival').map(e=>e.base),throw_arrivals:g.playEvents.filter(e=>e.type==='throw-arrival').map(e=>({base:e.base,time:e.time})),sound_events:soundEvents.slice(),outcome:g.field.outcome,runner:g.field.runners.find(r=>r.batter)?.progress??0,ball:[g.field.ball.x,g.field.ball.y,g.field.ball.z]};
  }
  if(g.next==='finish'||(g.outs>=3&&((g.half==='bottom'&&g.inning>=g.totalInnings)||(g.half==='top'&&g.inning>=g.totalInnings&&g.homeScore>g.awayScore))))finished=true;
  else if(g.outs>=3)g.changeHalf();
  else g.prepare();
  console.log('LIVE_MATCH '+JSON.stringify({id,input:command.kind,before,after:counts(),event,pitch_ms:pitchMs,elapsed:elapsed/1000,hit,field,samples}));
  sequence++;halfIndex++;
 }
 assert(finished&&previousHalf==='bottom'&&contacts>=2&&withRunners>=1,'source live match final with batted balls and runners');
 console.log('LIVE_MATCH_END '+JSON.stringify({finished,pitches:sequence,contacts,with_runners:withRunners,scores:[g.awayScore,g.homeScore]}));
}finally{Math.random=old;}
