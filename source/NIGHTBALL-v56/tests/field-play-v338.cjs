const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');global.window=global;
for(const file of ['ratings-data','players','pennant','game','play-feel','online-codec'])vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),{filename:file+'.js'});
function game(){const g=new NightGame('match','standard',()=>{},{userHome:true,controlDefenders:true,manualRunning:true,weather:'clear'});g.half='top';g.broadcastIntro=null;g.bases=[false,true,false];g.baseIds=[null,g.lineups[g.side][5].id,null];g.startField(28,0,0,true);g.field.foul=false;g.field.fairStatus='fair';g.field.ball.bounces=1;return g;}
function secure(g,index,x,y){const p=g.field.fielders[index];Object.assign(p,{x,y});Object.assign(g.field.ball,{x,y});g.secureManualBall(index,false);g.field.manual.recovery=0;return p;}
const random=Math.random;Math.random=()=>.5;
(async()=>{
 const g=game(),f=g.field,m=f.manual;secure(g,8,43,77);
 const info=g.directedThrowPlan(2);assert(!info.run&&info.plan);g.stageDirectedThrow(info.plan,2);const fast=f.throw;g.stageDirectedThrow(info.plan,2,true);const hard=f.throw;
 assert(hard.power&&hard.release>fast.release);assert(hard.duration-hard.release<fast.duration-fast.release);
 assert(g.commandDefenseBase(2));assert.equal(f.throw,null);assert.equal(m.defensePower,false);g.updateField(.01);assert(!f.throw.power);
 assert(g.commandDefenseRelay(false,true));g.updateField(.01);assert(f.throw.power&&f.throw.manualRelay);
 assert(NightOnlineCodec.fieldWire(f).throw.power);
 const mirror=game();mirror.mirror=true;const sent=[];mirror.mirrorSend=x=>{sent.push(x);return true;};assert(mirror.commandDefenseBase(2,false,true));assert.equal(sent[0].power,true);
 const trapGame=game(),runner=trapGame.field.runners.find(r=>r.start===2);Object.assign(runner,{progress:2.40,base:2,command:2,target:2,furthest:2,runTurn:{time:0}});trapGame.projectRunner(runner);
 const holder=secure(trapGame,4,runner.x+2,runner.y+2);assert.equal(trapGame.rundownRunner(holder),runner);assert(!trapGame.manualForceBase(runner));
 const {fieldMapPoint,bindRunnerMap}=await import('../dist/runner-map.js');const center=fieldMapPoint({x:0,y:38.8},NightGame.BASES);assert(Math.abs(center.x-100)<.1&&Math.abs(center.y-20)<.2);assert(fieldMapPoint({x:45,y:105},NightGame.BASES).edge);
 const handlers={},button={dataset:{defenseBase:'relay'},classList:{add(){},remove(){}}},el={addEventListener(k,fn){handlers[k]=fn;}};
 let charged=false,count=0;const input={field:{},canDirectDefense:true,commandDefenseRelay(remote,power){charged=power;count++;return true;}};
 bindRunnerMap(el,()=>input);const event={target:{closest:()=>button},pointerId:1,button:0,clientX:10,clientY:10,preventDefault(){},stopPropagation(){}};
 handlers.pointerdown(event);await new Promise(resolve=>setTimeout(resolve,350));handlers.pointerup(event);assert(charged);handlers.click(event);assert.equal(count,1);
 const F=NightPlayFeel,base={reaction:'normal',homeExcite:.12,awayExcite:.12};
 const situation={side:'home',inning:9,totalInnings:9,homeScore:2,awayScore:3,bases:[false,true,false],phase:'aim'};
 assert(F.crowdLevels(situation,base).homeExcite>.6);
 assert(F.contactSound({contactType:'sweet'}).gain>2*F.contactSound({contactType:'jammed'}).gain);
 const {PlayReview}=await import('../dist/play-review.js');const review=new PlayReview(),match=game();match.resultCutsEnabled=true;match.field.elapsed=0;review.capture(match);match.field.elapsed=.8;match.field.reviewMoment={time:.7,base:2,runnerId:match.field.runners[0].id,gap:.07};review.capture(match);match.field.elapsed=1.1;match.field.resolved=true;match.phase='result';assert(review.capture(match,true));assert(review.open(match));assert(review.frame(100).game.replayAngle===0);review.playback.clock=.85;assert.equal(review.frame(10).game.replayAngle,1);review.close();
 console.log('PASS v338: charged throw timing and retargeting, online power, rundown eligibility, map projection, hold gesture, contact and crowd, close-play multi-angle replay.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{Math.random=random;});
