'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8');
for(const f of ['ratings-data','players','pennant','game','online-codec','match-quality'])vm.runInThisContext(read(f),{filename:f+'.js'});
const G=NightGame;
function start(innings=3,userHome=true,opts={}){
 const g=new G('match','standard',()=>{},{userHome,innings,qualityMatch:true,weather:'clear',wind:0,conditionSeed:'v406',...opts});
 g.phase='aim';g.startBlocked=false;g.bases=[false,false,false];g.gameDraw=()=>.5;
 return g;
}
assert.deepEqual([1,3,5,7,9].map(G.lateStart),[1,3,4,5,7]);
assert.deepEqual(Array.from({length:9},(_,i)=>G.workloadScale(i+1)),[5,3.5,2.7,2.1,1.8,1.5,1.3,1.15,1]);
const totals=[];
for(let innings=1;innings<=9;innings++){
 const g=start(innings);g.pitch={cost:1.6};
 for(let i=0;i<10;i++)g.recordDelivery();
 const work=g.pitcherRecord().workload;
 g.recordDelivery();assert(g.pitcherRecord().workload-work>1.6);
 totals.push(g.pitchFatigue());
 g.inning=innings;assert(g.lateGame);
 g.inning++;assert.equal(g.pitchFatigue(),totals.at(-1));
}
assert(totals.every((v,i)=>!i||v<totals[i-1]));
const fresh=start(),hard=start();
assert(hard.toggleEffort());assert(hard.toggleEffort());assert(!hard.maxEffort);assert(hard.toggleEffort());
for(const g of [fresh,hard]){
 assert(g.throwPitch());assert(!g.maxEffort);assert.equal(g.pitcherRecord().pitches,0);
 for(let i=0;i<100&&g.phase==='windup';i++)g.update(16);assert.equal(g.pitcherRecord().pitches,1);
 g.update(10);assert.equal(g.pitcherRecord().pitches,1);
}
assert(hard.pitch.speed>fresh.pitch.speed);assert(hard.pitch.spinRpm>fresh.pitch.spinRpm);
assert(Math.abs(hard.pitcherRecord().workload/fresh.pitcherRecord().workload-1.75)<1e-8);
hard.phase='aim';hard.pitcherRecord().workload=200;assert.equal(hard.pitchFatigue(),1);
assert(!hard.toggleEffort());assert(hard.throwPitch());assert(!hard.pitch.maxEffort);
hard.phase='aim';const old=hard.pitcher;assert(!hard.changePitcher(1));assert(hard.changePitcher(hard.pitchingStaff.home.findIndex(p=>p.role==='RP')));assert.equal(hard.remainingFor(old),0);assert.equal(hard.remainingFor(hard.pitcher),100);
const cpu=start(3,false);cpu.inning=3;cpu.homeScore=1;cpu.pitcherRecord().workload=20;cpu.pitcherRecord().pitches=14;
cpu.cpuRelief();assert.equal(cpu.usedCpuPitchers.length,2);assert.equal(cpu.pitcher.role,'CP');
const efficient=start(3,false);efficient.inning=3;efficient.pitcherRecord().workload=7;efficient.pitcherRecord().pitches=6;efficient.cpuRelief();assert.equal(efficient.usedCpuPitchers.length,1);
assert.equal(G.commandOutcome({x:.66,y:.65},'fast',70,.92,.055).kind,'groove');
assert.equal(G.commandOutcome({x:.66,y:.65},'fast',70,0,.055).kind,null);
assert.equal(G.commandOutcome({x:0,y:1.3},'fork',70,.9,.07).kind,'hang');
function attempt(strikes,power){
 const g=start(3,false);g.phase='pitch';g.strikes=strikes;g.power=power;g.gameDraw=()=>.1;
 g.pitch={targetX:0,targetY:0,speed:145,id:'fast',name:'ストレート',progress:1,swung:false};
 g.attempt({x:(g.batSize.rx+.07)*1.09,y:0},power,0,false);return g;
}
const cut=attempt(2,false);assert.equal(cut.hit.swingStyle,'cut');assert(cut.field.foul);
cut.finishBall('foul');assert.equal(cut.strikes,2);assert(!cut.batFinished);
assert.equal(attempt(1,false).phase,'miss');assert.equal(attempt(2,true).phase,'miss');
const contact={speed:27,launch:14,spray:0,jam:0,timing:0,core:.1,offset:0,vertical:.5,handed:1};
assert(G.contactFlight(contact).launch>30);
assert(G.contactFlight({...contact,vertical:-.5}).launch<0);
assert.equal(G.contactFlight({...contact,timing:-.6}).style,'reach');
assert.equal(G.contactFlight({...contact,timing:.6}).style,'late');
assert.equal(G.contactFlight({...contact,jam:.6}).style,'jam');
const same=start(3,true,{homeTeamId:"owls",awayTeamId:"owls"});same.pitch={cost:1.6};same.recordDelivery();
const left=same.remainingFor(same.pitcher);same.half="bottom";assert.equal(same.remainingFor(same.pitcher),100);
same.pitch={cost:2};same.recordDelivery();assert.equal(same.pitchingLine(same.pitcher).pitches,1);same.half="top";assert.equal(same.remainingFor(same.pitcher),left);
const app=read('app'),state=vm.runInThisContext('('+app.slice(app.indexOf('function onlineState(g,o)'),app.indexOf('function onlineTick(g,force'))+')');
for(const home of [true,false]){
 const host=start(3,home,{onlineMatch:true,remoteSide:home?'away':'home'}),guest=start(3,!home,{onlineMatch:true,remoteSide:home?'home':'away'});
 guest.mirror=true;
 if(home){host.toggleEffort();host.throwPitch();}
 else{
  host.remotePitching=true;let packet;
  guest.mirrorSend=m=>{packet=m;return true;};assert(guest.toggleEffort());assert(guest.throwPitch());assert(packet.maxEffort);
  host.pitchType=packet.pitchType;assert(host.remoteThrowPitch(packet.maxEffort));
 }
 assert(host.pitch.maxEffort);for(let i=0;i<100&&host.phase==='windup';i++)host.update(16);
 host.endAtBat('strikeout');const wire=JSON.parse(JSON.stringify(state(host,{pitchSeq:1})));guest.applyMirror(wire);
 assert.equal(guest.pitcher.id,host.pitcher.id);assert.equal(guest.remainingFor(guest.pitcher),host.remainingFor(host.pitcher));
 assert(guest.remainingFor(guest.pitcher)<100);assert.equal(guest.batterStats().recent.at(-1).kind,'strikeout');
}
console.log('PASS v406: fatigue, late game, effort, relief, command, two-strike cuts, weak contact and both online sides');
