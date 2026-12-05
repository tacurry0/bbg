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
 console.log('PARITY_RULES '+JSON.stringify(result));
}finally{Math.random=old;}
