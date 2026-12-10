const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');global.window=global;
for(const n of ['ratings-data','players','pennant','game','online-codec'])vm.runInThisContext(fs.readFileSync(path.join(root,'dist',n+'.js'),'utf8'),{filename:n+'.js'});
const weak=NightGame.fieldReadProfile(40,40,0,true),strong=NightGame.fieldReadProfile(90,90,0,true);
assert(weak.reaction>strong.reaction&&weak.speed<strong.speed&&weak.readError>strong.readError&&weak.recovery>strong.recovery);
assert(NightGame.fieldReadProfile(70,70,2,true).reaction<NightGame.fieldReadProfile(70,70,-2,true).reaction);
assert(NightGame.runnerReadProfile(80,0,'fly',true).delay<NightGame.runnerReadProfile(80,0,'fly',false).delay);
assert(NightGame.runnerReadProfile(90).lead>NightGame.runnerReadProfile(40).lead);
assert(NightGame.stealReadProfile(80,0,2,.6).chance<NightGame.stealReadProfile(80,0,0,0).chance);
assert(NightGame.stealReadProfile(80,0,0,0,90).chance<NightGame.stealReadProfile(80,0,0,0,40).chance);
assert(NightGame.battingReadProfile({trait:'長距離砲',power:90}).loft>NightGame.battingReadProfile({trait:'巧打',run:85}).loft);
assert(NightGame.battingReadProfile({trait:'巧打',contact:90}).spraySkill>NightGame.battingReadProfile({trait:'強打',contact:40}).spraySkill);
assert(NightGame.fatigueProfile(1).breakScale<.85&&NightGame.fatigueProfile(1).velocityLoss===9);
assert(NightGame.pitchReadWeight([{id:'fork',result:'miss'},{id:'fork',result:'foul'}],'fork')>NightGame.pitchReadWeight([{id:'fast',result:'hr'}],'fast'));
const random=Math.random;Math.random=()=>.5;
function match(def=true,opts={}){const g=new NightGame('match','standard',()=>{},{userHome:true,manualRunning:true,controlDefenders:true,weather:'clear',conditionSeed:'v340-test',...opts});g.half=def?'top':'bottom';g.phase='aim';g.outs=0;g.bases=[true,false,false];g.baseIds=[g.lineups[g.side][5].id,null,null];return g;}
try{
 const g=match(),lead=g.runnerLeadMeters(1);assert(g.canPickoff);assert(g.requestPickoff());assert.equal(g.pickoffCount,1);assert(g.runnerLeadMeters(1)<lead&&g.bases[0]&&g.outs===0);assert(g.requestPickoff()&&!g.requestPickoff());
 const out=match();Math.random=()=>0;assert(out.requestPickoff()&&!out.bases[0]&&out.outs===1&&out.phase==='result');assert.equal(out.pitchingStats[out.pitcher.id].pitches,0);
 const remote=match(false);remote.remotePitching=true;Math.random=()=>.5;assert(!remote.requestPickoff(1)&&remote.requestPickoff(1,true));assert.equal(remote.pickoffCount,1);
 const guest=match();guest.mirror=true;let wire;guest.mirrorSend=x=>{wire=x;return true;};assert(guest.requestPickoff());assert.equal(wire.t,'pickoff');assert.equal(wire.base,1);assert.equal(guest.pickoffCount,0);
 const hit=match(false);hit.startField(28,0,0,false);const batter=hit.field.runners[0];assert(batter.startDelay>0&&hit.selectedRunnerIds().includes(batter.id));
 hit.field.elapsed=.01;hit.updateManualRunners(.01);assert.equal(batter.progress,0);hit.field.elapsed=.5;hit.updateManualRunners(.1);assert(batter.progress>0);
 const pitcher=match(),id=pitcher.pitcher.pitches.find(id=>id!=='fast')||'slider';pitcher.createPitch({id},{x:0,y:0});const fresh={speed:pitcher.pitch.speed,break:Math.hypot(pitcher.pitch.bx,pitcher.pitch.by)};
 pitcher.pitchingStats[pitcher.pitcher.id]={workload:100,pitches:70,outs:0,batters:0};pitcher.createPitch({id},{x:0,y:0});assert(pitcher.pitchFatigue()>.4&&pitcher.pitch.speed<fresh.speed&&Math.hypot(pitcher.pitch.bx,pitcher.pitch.by)<fresh.break);
 const a=fs.readFileSync(path.join(root,'dist/app.js'),'utf8'),html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8'),fx=fs.readFileSync(path.join(root,'dist/stadium-fx.js'),'utf8');assert(a.includes("m.t==='pickoff'")&&a.includes('pickoffState:g.pickoffState')&&html.includes('id="pickoff"')&&fx.includes('turnAge'));
 console.log('PASS v340: defense range and read, condition, contact start, steal timing, limited pickoffs and online authority, batting archetypes, scouting, actual fatigue and surface FX wiring.');
}finally{Math.random=random;}
