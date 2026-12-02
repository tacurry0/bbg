const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const f of ['ratings-data','players','pennant','real-board','game'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'));
(async()=>{
 const {StadiumRenderer,runnerRenderPose}=await import('../dist/stadium3d.js');
 const {runnerMapState}=await import('../dist/runner-map.js');
 const {PlayReview}=await import('../dist/play-review.js');
 const make=(angle,speed=32)=>{const g=new NightGame('match','standard',()=>{},{userHome:true});g.half='bottom';g.startField(speed,angle,0,false);return g;};
 const fly=make(40),f=fly.field,start=fly.landingIndicator();
 assert.equal(start.kind,'fly');
 f.elapsed=f.landingTime*.65;
 const late=fly.landingIndicator();assert.equal(start.x,late.x);assert.equal(start.y,late.y);assert(late.scale<start.scale);
 for(const [key,value] of [['wallHit',true],['overFence',true],['resolved',true],['throw',{}]]){
  const orig=f[key];f[key]=value;assert.equal(fly.landingIndicator(),null,key);f[key]=orig;
 }
 f.ball.bounces=1;assert.equal(fly.landingIndicator(),null);f.ball.bounces=0;
 f.manual.secured=true;assert.equal(fly.landingIndicator(),null);f.manual.secured=false;
 const calls=[],ctx=new Proxy({}, {get(o,k){if(k in o)return o[k];return (...a)=>calls.push({op:k,a,stroke:o.strokeStyle});},set(o,k,v){o[k]=v;return true;}});
 const renderer={ctx,hud:{width:400},width:400,height:650,fieldMode:true,fieldBallRadius:()=>4,project:(x,z,y)=>({x:200+x*1.1,y:520-y*2.3-z*3})};
 f.ball.z=9;f.ball.y=25;f.trail=[{x:0,y:22,z:8},{x:0,y:25,z:9}];
 StadiumRenderer.prototype.drawHUD.call(renderer,fly);
 assert(calls.some(c=>c.op==='setLineDash'&&c.a[0].length===2),'fixed dashed ring / altitude guide');
 assert(calls.some(c=>c.op==='stroke'&&c.stroke==='#ffe28a'),'fly shrinking ring');
 assert(calls.some(c=>c.op==='stroke'&&c.stroke==='#b4f4ff'),'aerial trail');
 const ground=make(0);ground.field.ball.y=15;ground.field.trail=[{x:0,y:12,z:.3},{x:0,y:15,z:.1}];calls.length=0;
 StadiumRenderer.prototype.drawHUD.call(renderer,ground);
 assert(!calls.some(c=>c.op==='stroke'&&c.stroke==='#ffe28a'),'no aerial ring on a grounder');
 assert(!calls.some(c=>c.op==='stroke'&&c.stroke==='#ffbc69'),'no ground direction chevron');
 // When a fly actually lands, all ground-direction arrows remain absent.
 f.ball.bounces=1;calls.length=0;StadiumRenderer.prototype.drawHUD.call(renderer,fly);
 assert(!calls.some(c=>c.op==='stroke'&&['#ffe28a','#ffbc69'].includes(c.stroke)),'no ring or arrow after landing');
 f.ball.bounces=0;
 const board=new NightGame('match','standard',()=>{},{realBoard:true});
 board.startField(32,40,0,false);board.field.ball.z=9;board.field.ball.y=25;board.field.trail=[{x:0,y:22,z:8},{x:0,y:25,z:9}];
 calls.length=0;StadiumRenderer.prototype.drawHUD.call(renderer,board);
 assert(calls.some(c=>c.op==='stroke'&&c.stroke==='#ffe28a'),'real board shares landing ring');
 assert(calls.some(c=>c.op==='stroke'&&c.stroke==='#b4f4ff'),'real board shares aerial trail');
 board.field.ball.bounces=1;calls.length=0;StadiumRenderer.prototype.drawHUD.call(renderer,board);
 assert(!calls.some(c=>c.op==='stroke'&&['#ffe28a','#ffbc69'].includes(c.stroke)),'board has no ground arrow');
 f.wallHit=true;calls.length=0;StadiumRenderer.prototype.drawHUD.call(renderer,fly);
 assert(!calls.some(c=>c.op==='stroke'&&c.stroke==='#ffe28a'),'no stale ring after collision');
 const bases=NightGame.BASES,runner={batter:true,progress:1,command:1,x:bases[1].x,y:bases[1].y,touchedAt:{1:2},running:false};
 const overrun=runnerRenderPose(runner,bases,2.25);assert(overrun.running);assert(overrun.x>runner.x&&overrun.y>runner.y);assert.equal(runner.progress,1,'visual only');
 assert.deepEqual(runnerRenderPose(runner,bases,3),{x:runner.x,y:runner.y,running:false});
 const r={id:'test',progress:1.75,command:1,running:true,needsTag:true,readingFly:false};
 const map=runnerMapState({phase:'field',side:'home',field:{runners:[r]},lineups:{home:[]}});
 assert(map[0].tag&&map[0].returning);
 // Confirm a newly supported catch highlight is replayable without a run.
 const g=make(32),review=new PlayReview();g.resultCutsEnabled=true;g.field.elapsed=.1;review.capture(g);g.field.elapsed=1;g.field.greatPlay={type:'dive',fielder:6,time:.8,confirmed:true};g.field.resolved=true;
 assert(review.capture(g,true)?.highlight?.type==='dive');
 const app=fs.readFileSync('dist/app.js','utf8');assert(app.includes("function updatePlayTools(){")&&app.includes("$('play-tools').hidden=true;"),'do not add hit statistics overlay');
 console.log('PASS v315: fixed fly marker and shrinking timer, no ground arrow, shadow/trail, state cleanup, render-only overrun, tag status, confirmed dive replay, no new hit readout.');
})().catch(e=>{console.error(e);process.exitCode=1;});
