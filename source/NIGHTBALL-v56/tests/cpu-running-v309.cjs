const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');global.window=global;
for(const file of ['ratings-data','players','pennant','apbc-data','matchup-data','game'])vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),{filename:file+'.js'});
function scenario(mask=0,manual=false){
 const g=new NightGame('match','standard',()=>{},{userHome:true,manualRunning:manual,weather:'clear'});
 g.half=manual?'bottom':'top';g.bases=[0,1,2].map(i=>!!(mask&(1<<i)));
 g.baseIds=g.bases.map((b,i)=>b?g.lineups[g.side][i+5].id:null);
 g.startField(38,20,.4,false);
 const f=g.field;f.foul=false;f.ball.bounces=1;f.maxTravel=85;f.elapsed=4;f.catchable=false;f.wallHit=false;
 return g;
}
function place(g,r,base,progress,command){
 Object.assign(r,{base,progress,command,target:command,furthest:base,waiting:base===command,running:Math.abs(progress-command)>.001,readingFly:false});
 g.projectRunner(r);return r;
}
function throwTo(g,base,remaining){
 const f=g.field;Object.assign(f.manual,{secured:true,holder:8,recovery:0});
 f.throw={base,receiver:base===2?3:base===3?5:2,to:{...g.baseCoords[base]},duration:remaining,t:0};
}
const oldRandom=Math.random;Math.random=()=>.5;
try{
 // On a genuine incoming throw, reverse instead of running into an easy tag.
 const g=scenario(),r=place(g,g.field.runners[0],1,1.21,2);throwTo(g,2,.35);
 g.updateAutoTargets();assert.equal(r.command,1);assert.equal(r.target,1);assert.equal(r.requestNext,undefined);
 for(let i=0;i<80;i++){g.field.elapsed+=.02;g.updateManualRunners(.02);}
 assert.equal(r.base,1);assert.equal(r.progress,1);assert.equal(r.command,1);
 // When close enough to win the race, keep advancing.
 const close=scenario(),cr=place(close,close.field.runners[0],1,1.91,2);throwTo(close,2,1.5);
 close.updateAutoTargets();assert.equal(cr.command,2);
 // A batter must not flee toward home, even when first is lost.
 const forced=scenario(),fr=place(forced,forced.field.runners[0],0,.2,1);throwTo(forced,1,.15);
 forced.updateAutoTargets();assert.equal(fr.command,1);
 // A forced runner and one blocked by a following runner must not reverse.
 const chain=scenario(1),lead=place(chain,chain.field.runners[1],1,1.20,2);throwTo(chain,2,.2);
 chain.updateAutoTargets();assert.equal(lead.command,2);
 const crowded=scenario(2),behind=place(crowded,crowded.field.runners[0],1,1.73,2),ahead=place(crowded,crowded.field.runners[1],2,2.2,3);throwTo(crowded,3,.2);
 crowded.updateAutoTargets();assert.equal(ahead.command,3);assert.equal(behind.command,2);
 // A misplay/long relay can unlock another base. Do not skip the intermediate touch.
 const gap=scenario(),br=place(gap,gap.field.runners[0],0,.99,1);gap.field.manual.secured=true;gap.field.manual.holder=8;
 Object.assign(gap.field.fielders[8],{x:50,y:85});gap.field.manual.recovery=8;gap.updateAutoTargets();
 assert.equal(br.command,1);assert.equal(br.requestNext,2);
 gap.updateManualRunners(.10);assert.equal(br.base,1);assert.equal(br.command,2);assert(br.touchedAt[1]!=null);
 // A caught fly requires a retouch; queued advances are cancelled.
 const tag=scenario(4),tr=place(tag,tag.field.runners[1],3,3.2,4);tr.needsTag=true;tr.requestNext=4;tag.field.manual.fly=true;throwTo(tag,4,3);
 tag.updateAutoTargets();assert.equal(tr.command,3);assert.equal(tr.requestNext,undefined);
 for(let i=0;i<300&&tr.needsTag;i++){tag.field.elapsed+=.02;tag.updateManualRunners(.02);}
 assert.equal(tr.base,3);assert(!tr.needsTag);
 // A deep catch and late return allows a legal tag-up, not an early start.
 tag.field.manual.holder=8;tag.field.throw=null;Object.assign(tag.field.fielders[8],{x:32,y:91});tag.field.manual.recovery=4;tag.field.elapsed+=.2;
 tag.updateAutoTargets();assert.equal(tr.command,4);assert(tr.didTag);
 // Explicitly commanded runners are untouched by the CPU coach.
 const manual=scenario(0,true),mr=place(manual,manual.field.runners[0],1,1.21,2);throwTo(manual,2,.35);
 assert(manual.field.manual.userControlled);manual.updateAutoTargets();assert.equal(mr.command,2);
 // Complete a deterministic set of live CPU plays (no stalled runner/force).
 let n=0;
 for(const mask of [0,1,2,4,7])for(const [speed,launch,spray] of [[23,0,.08],[32,12,.2],[37,20,.43],[43,16,-.3],[42,35,.33],[48,24,-.45]]){
  const game=scenario(mask);game.startField(speed,launch,spray,false);const f=game.field;
  for(let i=0;i<2500&&!f.resolved;i++)game.update(16);
  assert(f.resolved,'unresolved: '+[mask,speed,launch,spray]);
  const standing=f.runners.filter(r=>!r.out&&!r.scored&&r.base>0);
  assert.equal(new Set(standing.map(r=>r.base)).size,standing.length,'duplicate occupied base');n++;
 }
 console.log('PASS v309: real throw ETA, retreat completion, force/traffic, safe relay, adjacent touch, retouch/tag-up, manual controls and '+n+' CPU plays');
}finally{Math.random=oldRandom;}
