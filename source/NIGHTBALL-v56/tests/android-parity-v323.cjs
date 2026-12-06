// Execute the real v323 rules engine, injecting only the adjudicated pitch outcome.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;
for(const name of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','game','match-presets']) vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../dist',name+'.js'),'utf8'),{filename:name+'.js'});
const old=Math.random;
Math.random=()=>0.5;
try {
 const g=new NightGame('match','standard',()=>{},{userHome:false,innings:3,weather:'clear'});
 g.half='top';g.inning=1;
 const pitcher=g.pitcher.id;
 function deliver(){
  g.createPitch(NightGame.TYPES[0],{x:0,y:0});
  // Use the normal windup transition to count the delivered pitch.
  g.setPhase('windup');g.phaseTime=10000;g.update(1);
  assert(g.pitch.delivered);
  g.pitch.loosePitch=null;
 }
 function nextPA(){g.prepare();}
 for(let i=0;i<4;i++){deliver();g.commitCalledPitch(false);}
 assert(g.bases[0]);nextPA();
 deliver();g.startField(40,35,0,false);g.finishBall('hr');
 assert.equal(g.awayScore,2);nextPA();
 for(let i=0;i<9;i++){deliver();g.strike(true);if(i%3===2&&i!==8)nextPA();}
 assert.equal(g.outs,3);assert.equal(g.next,'half');
 const count=g.pitchingStats[pitcher].pitches;
 g.changeHalf();
 const result={runs:g.awayScore,pitches:count,half:g.half==='bottom'?1:0,outs:g.outs};
 assert.deepEqual(result,{runs:2,pitches:14,half:1,outs:0});
 console.log('PARITY_RULES '+JSON.stringify({id:'walk_hr_k',...result}));
 function fixture(id,events,bottom=false){
  const g=new NightGame('match','standard',()=>{},{userHome:false,innings:3,weather:'clear'});
  g.half=bottom?'bottom':'top';g.inning=bottom?g.totalInnings:1;
  g.awayScore=0;g.homeScore=0;
  const side=bottom?'home':'away';
  const pitcher=g.pitcher.id;
  for(let i=0;i<events.length;i++){
   g.createPitch(NightGame.TYPES[0],{x:0,y:0});
   g.setPhase('windup');g.phaseTime=10000;g.update(1);
   assert(g.pitch.delivered);g.pitch.loosePitch=null;
   g.startField(40,35,0,false);
   g.finishBall(events[i]);
   if(i<events.length-1)g.prepare();
  }
  const value={id,runs:g[side+'Score'],pitches:g.pitchingStats[pitcher].pitches,outs:g.outs,bases:g.bases.map(Boolean),finished:g.next==='finish'};
  console.log('PARITY_RULES '+JSON.stringify(value));
 }
 fixture('grand_slam',['single','single','single','hr']);
 fixture('double_play',['single','doubleplay']);
 fixture('sacrifice',['single','sacrifice']);
 fixture('walkoff',['hr'],true);
 fixture('runner_advance',['single','single','double']);
}finally{Math.random=old;}


// M06: call the actual Web v323 plan with identical source fixtures and RNG
// draws; do not reimplement its choices in this comparison.
const cpuCases=JSON.parse(fs.readFileSync(path.join(__dirname,'../../../android-godot/tests/m06_cpu_pitch_cases.json'),'utf8'));
assert.equal(cpuCases.length,10);
for(const row of cpuCases)for(let seed=1;seed<=32;seed++){
 let rng=(seed*7919)>>>0;
 Math.random=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296;};
 try{
  const g={pitcher:{id:'fixture-p',control:row.control,pitches:row.kinds,pitchDetails:Object.fromEntries(Object.entries(row.usage).map(([id,usage])=>[id,{usage}]))},
   cpuSkill:()=>row.skill,cpuAdvanced:()=>row.advanced,cpuScouting:()=>row.scout,conditionFor:()=>row.condition,pitchFatigue:()=>row.fatigue,
   activeBatter:row.batter,battingHand:row.hand,side:'away',mode:'match',balls:row.balls,strikes:row.strikes,
   inning:row.inning,totalInnings:row.total,awayScore:row.lead,homeScore:0,bases:row.bases.map(x=>x>=0),
   pitchTrace:row.recent.map(x=>({...x,pitcherId:'fixture-p'})),atBatPitches:row.plate};
  const plan=NightGame.prototype.cpuPitchPlan.call(g);
  console.log('CPU_PITCH_PARITY '+JSON.stringify({id:row.id+':'+seed,kind:plan.type.id,x:plan.target.x,y:plan.target.y}));
 }finally{Math.random=old;}
}

// Continuous ordinary match, same adjudicated outcomes, through the final out.
Math.random=()=>.5;
try {
 const g=new NightGame('match','standard',()=>{},{userHome:false,innings:3,weather:'clear'});
 g.half='top';g.inning=1;g.liveCutsEnabled=false;
 let count=0;
 const halves=[["BALL","BALL","BALL","BALL","HR","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["HR","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"],["STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE","STRIKE"]];
 for(const events of halves)for(const event of events){
  g.createPitch(NightGame.TYPES[0],{x:0,y:0});g.setPhase('windup');g.phaseTime=10000;g.update(1);assert(g.pitch.delivered);g.pitch.loosePitch=null;
  if(event==='BALL')g.commitCalledPitch(false);else if(event==='STRIKE')g.strike(true);else{g.startField(40,35,0,false);g.finishBall('hr');}
  count++;
  let finished=false;
  if(g.outs>=3){if(g.half==='bottom'&&g.inning===3){finished=true;}else g.changeHalf();}
  if(!finished)g.prepare();
  console.log('MATCH_SEQUENCE '+JSON.stringify({id:String(count),scores:[g.awayScore,g.homeScore],inning:g.inning,half:g.half==='bottom'?1:0,outs:g.outs,balls:g.balls,strikes:g.strikes,bases:g.bases.map(Boolean),finished}));
 }
 assert.equal(g.awayScore,2);assert.equal(g.homeScore,1);
}finally{Math.random=old;}
