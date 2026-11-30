// Real attempt() contact/carry calculations; the rendered cursor uses the
// same batSize getter, and remote CPU/host attempts use it as well.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
globalThis.window=globalThis;
for(const f of ['ratings-data','players','pennant','derby','game'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'),{filename:f+'.js'});
const make=(mode='match')=>{const g=new NightGame(mode,'standard',()=>{},{userHome:true,weather:'clear',wind:0,manualRunning:false});g.half='bottom';g.power=false;g.bases=[false,false,false];return g;};
const g=make();const scale=.62+g.matchup().contact/150,normal=g.batSize;
assert.equal(normal.rx,.44*scale);assert.equal(normal.ry,.31*scale);
g.power=true;assert.equal(g.batSize.rx,.19*scale);assert.equal(g.batSize.ry,.19*scale);
assert(Math.abs(g.batSize.rx/(.24*scale)-.19/.24)<1e-10);
function attempt(g,power,x,y=0,cpu=false,delta=0){
 g.power=power;g.pitch={targetX:0,targetY:0,id:'fast',swung:false};g.phase='pitch';
 let hit=null;g.startField=(speed,launch,spray,cpu,perfect,c)=>{hit={speed,launch,spray,perfect,quality:c.quality};};
 const original=Math.random;Math.random=()=>.5;
 try{g.attempt({x,y},power,delta,cpu);}finally{Math.random=original;}
 return hit;
}
const center=attempt(g,false,0),strong=attempt(g,true,0);
assert(center.perfect&&strong.perfect);
assert(Math.abs(strong.speed-center.speed-6)<1e-9,'center power bonus remains intact');
for(const power of [false,true]){
 g.power=power;const width=g.batSize.rx+.07,score=g.matchup().power;
 const oldSpeed=core=>22+(core*.82+.18)*19+(score-60)*.12+(power?6:0)-Math.max(0,.65-(core*.82+.18))*4;
 for(const core of [1,.95,.82,.6,.4,.15,0]){
  const hit=attempt(g,power,(1-core)*width);
  assert(hit, 'in-window contact remains possible');
  const prev=oldSpeed(core),loss=7*Math.max(0,(.82-core)/.82)**1.25;
  assert(Math.abs(hit.speed-(prev-loss))<1e-8,'mishit penalty is smooth and exact');
 }
 const off=attempt(g,power,.8*width);assert(off.speed<oldSpeed(.2)-4);
 assert.equal(attempt(g,power,1.10*width),null,'outside cursor misses');
}
const formerlyAllowed=1.01*(.24*scale+.07);
assert(!attempt(g,true,formerlyAllowed),'edge of the former power cursor now misses');
assert(attempt(g,false,formerlyAllowed),'same location remains reachable with contact swing');
assert(!attempt(g,true,formerlyAllowed,0,true),'CPU uses same smaller power window');
const derby=make('derby');derby.power=true;assert(Math.abs(derby.batSize.rx/derby.batSize.ry-1)<1e-10);
const d=attempt(derby,true,(derby.batSize.rx+.07)*.7),dq=.3*.82+.18,ds=22+dq*19+(derby.matchup().power-60)*.12+6+3;
assert(Math.abs(d.speed-ds)<1e-8,'derby retains its separate carry rule');
console.log('PASS v296: 20.8% smaller strong cursor, shared CPU/human hitbox, unchanged centered power, smooth extra mishit loss up to 7m/s, derby carry unchanged');
