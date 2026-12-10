const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');global.window=global;
for(const f of ['ratings-data','players','pennant','game','online-codec'])vm.runInThisContext(fs.readFileSync(path.join(root,'dist',f+'.js'),'utf8'),{filename:f+'.js'});
function game(defense=false,opts={}){const g=new NightGame('match','standard',()=>{},{userHome:true,manualRunning:true,controlDefenders:true,weather:'clear',...opts});g.half=defense?'top':'bottom';g.broadcastIntro=null;g.bases=[false,false,false];g.baseIds=[null,null,null];g.startField(28,0,0,defense);g.field.foul=false;g.field.fairStatus='fair';g.field.ball.bounces=1;return g;}
function run(g,action,seconds=6){const r=g.field.runners[0];let i=0;for(;i<seconds*100&&Math.abs(r.command-r.progress)>.00001;i++){if(action&&i%10===0)g.tapRunningButton(action);g.field.elapsed+=.01;g.updateManualRunners(.01);}return i*.01;}
const a=game(),b=game();assert.deepEqual(a.selectedRunnerIds(),[]);assert.deepEqual(b.selectedRunnerIds(),[]);assert(b.selectRunner(b.field.runners[0].id));assert.deepEqual(game(false,{manualRunning:false}).selectedRunnerIds(),[]);
const plain=run(a,null),boosted=run(b,'advance');assert(boosted<plain&&boosted>=plain*.93,[plain,boosted]);assert.equal(b.field.runners[0].progress,1);
b.field.elapsed+=.01;assert(b.tapRunningButton('advance'));assert.equal(b.field.runners[0].command,2,'rapid tap after touching first immediately sends runner to second');
assert.equal(b.field.runners[0].progress,1);assert.equal(b.field.runners[0].runBoost,.02);
const c=game(),d=game();for(const g of [c,d]){const r=g.field.runners[0];assert(g.selectRunner(r.id));Object.assign(r,{base:1,progress:1.8,command:1,target:1,waiting:false,running:true,furthest:1});g.projectRunner(r);}
assert(run(d,'return')<run(c,null),'return boost reduces travel time');assert.equal(d.field.runners[0].progress,1);
const e=game(),r=e.field.runners[0];assert(e.selectRunner(r.id));for(let i=0;i<100;i++)e.tapRunningButton('advance');assert(r.runBoost<=.02+1e-9,'same instant input is rate limited');for(let i=0;i<20;i++){e.field.elapsed+=.1;e.tapRunningButton('advance');}assert(r.runBoost<=.06);e.field.elapsed+=1;for(let i=0;i<25;i++)e.updateManualRunners(.02);assert.equal(r.runBoost,0);
const guest=game();assert(guest.selectRunner(guest.field.runners[0].id));guest.mirror=true;const packets=[];guest.mirrorSend=m=>{packets.push(m);return true;};assert(guest.tapRunningButton('advance'));assert.equal(packets[0].t,'runner-button');assert(!guest.field.runners[0].runBoost);
const remote=game(true,{remoteSide:'away'});remote.remoteBatter=true;remote.remoteRunning=true;remote.field.manual.userControlled=true;const id=remote.field.runners[0].id;assert(remote.remoteRunningButton('advance',[id]));assert(remote.field.runners[0].runBoost>0);assert(!remote.remoteRunningButton('return',['invalid']));
const random=Math.random;Math.random=()=>.5;
try{
 const g=game(true),f=g.field,m=f.manual,p=f.fielders[8];Object.assign(p,{x:43,y:77});Object.assign(f.ball,{x:43,y:77});g.secureManualBall(8,false);m.recovery=0;
 assert(g.commandDefenseBase(2));g.updateField(.01);assert(f.throw?.pendingPrepare);assert(g.commandDefenseRelay());assert.equal(f.throw,null);assert.equal(m.defenseTarget,'relay');g.updateField(.01);assert(f.throw?.manualRelay);assert.equal(f.throw.base,null);
 assert(g.commandDefenseBase(4));assert.equal(f.throw,null);g.updateField(.01);assert.equal(f.throw.directedChoice,4);
 assert(g.commandDefenseRelay());g.updateField(.01);assert(f.throw.manualRelay);
 for(let i=0;i<300&&f.throw?.pendingPrepare;i++)g.updateField(.01);
 assert(f.throw&&!f.throw.pendingPrepare);const airborne=f.throw;assert(g.commandDefenseBase(1));assert.equal(f.throw,airborne);assert.equal(m.defenseTarget,1);
 for(let i=0;i<700&&f.throw===airborne;i++)g.updateField(.01);
 assert(g.playEvents.some(x=>x.type==='throw-arrival'&&x.base===null&&x.caught),'relay is a real received throw, not a force out');
 assert.equal(m.defenseTarget,1);assert.equal(g.outs,0);
 const wire=NightOnlineCodec.fieldWire(f);assert.equal(wire.manual.defenseTarget,1);
 const h=game(true);h.mirror=true;h.mirrorSend=m=>{packets.push(m);return true;};assert(h.commandDefenseRelay());assert.equal(packets.at(-1).t,'defense-relay');assert.equal(h.field.manual.defenseTarget,undefined);
 h.paused=true;assert(!h.commandDefenseRelay());
}finally{Math.random=random;}
const css=fs.readFileSync(path.join(root,'dist/game-hud.css'),'utf8'),map=fs.readFileSync(path.join(root,'dist/runner-map.js'),'utf8');
assert(css.includes('.defense-bases .relay-button'));assert(map.includes('data-defense-base="relay"'));assert(map.includes('184'));
console.log('PASS v337: unselected batter, bounded bidirectional boost, continuous advancement, authoritative guest input, explicit relay, pre-release replacement and airborne queue.');
