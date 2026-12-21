const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8');
for(const name of ['ratings-data','players','pennant','game','online-codec','match-quality'])vm.runInThisContext(read(name),{filename:name+'.js'});
function game(userHome=true,opts={}){
 const g=new NightGame('match','standard',()=>{},{userHome,qualityMatch:true,innings:3,weather:'clear',conditionSeed:'v410',...opts});
 g.phase='aim';g.startBlocked=false;g.gameDraw=()=>.8;
 return g;
}
// Same pitcher, same crossing, different break. Keep the post-plate tangent.
const curve=game(),fast=game();
for(const [g,id] of [[curve,'curve'],[fast,'fast']])g.createPitch({id},{x:.25,y:.6});
const gap=u=>{const a=curve.pitchAt(u),b=fast.pitchAt(u);return Math.hypot(a.x-b.x,a.y-b.y)};
const early=gap(.38),late=gap(.91);
curve.pitch.tunnel=fast.pitch.tunnel=false;
assert(early<gap(.38)*.2);assert.equal(late,gap(.91));
assert.deepEqual(curve.pitchAt(1),{x:.25,y:.6});
const throws=[.54,.5,.20,1.5].map(ms=>{const g=game();assert(g.throwPitch(null,ms*g.releaseTiming(0).travel));return g.pitch;});
assert.deepEqual(throws.map(p=>p.releaseGrade),['normal','nice','miss','nice']);
assert(throws[1].targetX<throws[0].targetX&&throws[0].targetX<throws[2].targetX);
assert.equal(NightGame.releaseTiming(NaN).grade,'normal');
const g=game(),fresh=g.reliefRatings(g.pitcher,g.fieldSide);
for(const kind of ['single','double','walk','walk','error'])g.endAtBat(kind);
assert.equal(g.commandPenalty(),20);
assert(g.reliefRatings(g.pitcher,g.fieldSide).control<fresh.control);
g.endAtBat('strikeout');assert.equal(g.commandPenalty(),10);
g.endAtBat('doubleplay');assert.equal(g.commandPenalty(),0);
g.away[0]=2;g.changeHalf();assert.equal(g.phase,'change');
assert.deepEqual([g.halfBreak.runs,g.halfBreak.hits,g.halfBreak.walks,g.halfBreak.k],[2,2,2,1]);
const same=game(true,{homeTeamId:'owls',awayTeamId:'owls'});
same.endAtBat('error');same.half='bottom';assert.equal(same.commandPenalty(),0);
same.half='top';assert.equal(same.commandPenalty(),6);same.inning++;assert.equal(same.commandPenalty(),0);
const app=read('app'),extract=(from,to)=>vm.runInThisContext('('+app.slice(app.indexOf('function '+from),app.indexOf('function '+to))+')');
const order=extract('orderedPitchers(','benchGrade(');
const staff=['SP','SP','CP','RP','RP','RP'].map((role,id)=>({role,id}));
const pen=game();pen.pitchingStaff.home=staff;pen.usedPitchers=[0,3];pen.pennantUnavailable={home:[4]};
const rows=order(pen,'home',staff);
assert.deepEqual(rows.map(r=>r.i),[5,2,0,3,4]);
const state=extract('onlineState(g,o)','onlineTick(g,force');
const host=game(false,{onlineMatch:true,remoteSide:'home'}),guest=game(true,{onlineMatch:true,remoteSide:'away'});
guest.mirror=true;host.remotePitching=true;let packet;
guest.mirrorSend=m=>{packet=m;return true;};guest.toggleEffort();guest.throwPitch(null,guest.releaseTiming(0).travel/2);
assert(host.remoteThrowPitch(packet.maxEffort,packet.heldMs));host.endAtBat('error');
guest.applyMirror(JSON.parse(JSON.stringify(state(host,{pitchSeq:1}))));
assert(guest.pitch.maxEffort);assert.equal(guest.pitch.releaseGrade,'nice');assert.equal(guest.commandPenalty(),6);
for(const outcome of ['hr','single']){
 const w=game(false);w.half='bottom';w.phase='result';w.walkoffWin=true;
 w.field={outcome,resolved:true,broadcastCutSeen:true};assert(w.maybeBroadcastCut());
 assert.equal(w.broadcastCut.kind,'walkoff-party');w.endBroadcastCut();assert(!w.maybeBroadcastCut());
}
(async()=>{
 const {stadiumFeed,paintFeed}=await import('../dist/live-vision.js');
 // A home-run celebration must not consume gameplay RNG or leave a fan
 // displaced when the next at-bat starts. Use real Three geometry without GL.
 const {StadiumRenderer}=await import('../dist/stadium3d.js');
 const T=await import('../dist/vendor/three.module.min.js');
 const matrix=new Float32Array(16);
 matrix[5]=1;matrix[12]=8;matrix[13]=5;matrix[14]=123;
 const seated=matrix.slice(),renderer=Object.assign(Object.create(StadiumRenderer.prototype),{
  scene:new T.Scene(),gl:{},overviewMode:true,supporterMeshes:[{mesh:{count:1,instanceMatrix:{array:matrix}}}]
 });
 const hr=game();hr.phase='result';hr.phaseTime=420;
 hr.field={resolved:true,outcome:'hr',elapsed:5,landing:{x:8.3,y:123.3,time:5}};
 const random=Math.random;
 try{
  Math.random=()=>{throw Error('presentation consumed gameplay RNG')};
  renderer.reactToStandBall(hr);
 }finally{Math.random=random;}
 assert(renderer._catchProps.ball.visible&&renderer._catchProps.group.visible);
 assert(matrix[13]>seated[13]);hr.field=null;renderer.reactToStandBall(hr);
 assert.deepEqual(matrix,seated);assert(!renderer._catchProps.group.visible);
 const r={},gameView=game();gameView.throwPitch();const meta=stadiumFeed(r,gameView,false);
 assert.equal(meta.speed,0);assert.equal(meta.batter,gameView.batter.name);
 gameView.startField(41,30,.3,false);gameView.phase='field';
 for(let i=0;i<12;i++){gameView.field.elapsed=i*.1;gameView.field.ball.y=i*9;stadiumFeed(r,gameView,false);}
 gameView.phase='result';gameView.field.outcome='double';gameView.phaseTime=1300;
 const replay=stadiumFeed(r,gameView,false);
 assert.equal(replay.index,11);assert.equal(replay.frames[11].y,99);assert.equal(replay.result,'二塁打');
 const labels=[],ctx=new Proxy({fillText:v=>labels.push(v)},{get:(obj,key)=>obj[key]||(()=>{})});
 paintFeed({getContext:()=>ctx,width:1024,height:448},replay);
 assert(labels.includes('REPLAY')&&labels.includes('二塁打'));
 assert.equal(stadiumFeed(r,gameView,true).index,-1);
 console.log('PASS v410 pitch tunnel, release, composure, bullpen, inning, mirrored pitch, walk-off and board playback');
})().catch(e=>{console.error(e);process.exitCode=1});
