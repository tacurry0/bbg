const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../dist'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
global.window=global;for(const p of ['broadcast-visuals.js','match-intro.js','starting-lineup.js'])vm.runInThisContext(read(p));
const V=NightBroadcastVisuals,S=NightStartingLineup,I=NightIntro;
const g={conditionSeed:'test',side:'away',inning:1,half:'top',batter:{id:'p'},homeScore:0,awayScore:1,teams:{away:{id:'a'},home:{id:'h'}},park:{id:'standard'}};
assert.equal(S.styles.length,10);assert.equal(S.styles.filter(x=>x.startsWith('3d-')).length,4);
const h={distance:120,runs:1,level:1,variant:'standard'};
const seen=new Set(),shots=new Set();for(let n=0;n<200;n++){const x={...g,awayScore:n,log:Array(n)},p=V.homerPlan(x,h);seen.add(p.style);p.shots.forEach(s=>shots.add(s));assert.deepEqual(p,V.homerPlan({...x,mirror:true,userSide:'home'},h));assert.equal(p.gestures.length,4);assert.equal(p.shots.length,4);}
assert.equal(seen.size,6);assert.equal(shots.size,6);assert.equal(V.homerPlan(g,{...h,walkoff:true}).style,'walkoff');assert.equal(V.homerPlan(g,{...h,runs:4}).style,'grand-slam');
assert(new Set(V.homerStyles.map(style=>JSON.stringify(V.homerCutPose({style},.5)))).size===V.homerStyles.length);
const p=V.homerPlan(g,h);assert.equal(V.trotPlan({...g,field:{homerCelebration:{...h,director:p}}},{progress:3.999}).home,true);
for(const asset of ['match-intro.js','starting-lineup.js','starting-lineup.css','broadcast-visuals.js']){
 const pin=read('index.html').match(new RegExp(asset.replace('.','\\.')+'\\?v=\\d+'))?.[0];assert(pin&&read('sw.js').includes(pin),asset);
}
assert(read('game.js').includes('initialBatterSelection(){return [];}'));assert(read('game.js').includes('if(this.homeRunCelebrationPending)return;'));assert(read('stadium3d.js').includes('renderHomerCompanions(g,time)'));assert(read('stadium3d.js').includes('frameLineupActors(g,shown,sel.style,sel.side,idx)'));
console.log('PASS v353: 10 lineup types, 4 real model styles, deterministic HR plan, six camera families, selection reset and home arrival hold');
// Actual game prototype: no premature next pitch during the home-plate hold; skip is immediate.
for(const p of ['ratings-data.js','players.js','pennant.js','game.js'])vm.runInThisContext(read(p),{filename:p});
const game=new NightGame('match','standard',()=>{},{userHome:true,manualRunning:true,weather:'clear'});
game.half='bottom';game.broadcastIntro=null;game.phase='aim';game.startField(28,0,0,false);
assert.deepEqual(game.selectedRunnerIds(),[]);assert(game.selectRunner(game.field.runners[0].id));
game.field.outcome='hr';game.field.resolved=true;game.phase='result';game.field.hrHomeAt=5000;game.phaseTime=5100;game.field.homerCelebration={director:{holdMs:950}};
for(const runner of game.field.runners){runner.progress=4;runner.target=4;runner.running=false;}
assert(game.homeRunCelebrationPending);assert(game.homeRunRunning);assert(game.skipHomeRunRun());assert(!game.homeRunCelebrationPending);assert(!game.homeRunRunning);
console.log('PASS actual runner selection and HR hold / skip');

const sample=Array.from({length:10},(_,i)=>({player:{id:'lineup'+i,no:i+1},pos:['CF','LF','RF','SS','2B','1B','3B','C','DH','P'][i]}));
for(const style of S.styles.filter(x=>x.startsWith('3d-')))for(const portrait of [true,false])for(const large of [true,false]){
 const seen=new Set();for(const elapsed of [.02,.36,.70,.98]){
  const items=S.formation(sample,{style,side:'away',elapsed},portrait,large);
  assert(items.length>0);assert(items.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.z)));
  assert.equal(new Set(items.map(x=>x.x+'/'+x.z)).size,items.length);
  if(style!=='3d-hero')assert.equal(items.length,10);items.forEach(x=>seen.add(x.i));
 }assert.equal(seen.size,10);
}
for(let n=6;n<10;n++){
 const f={seed:123,index:4,lineupStyle:n,progress:.1};
 assert.notEqual(S.presentationKey(f),S.presentationKey({...f,progress:.6}));
 if(n===7)assert.notEqual(S.presentationKey(f),S.presentationKey({...f,progress:.22}));
}
assert(read('starting-lineup.css').includes('#match-intro[data-kind=lineup][data-lineup-mode=live]{background:transparent}'));
assert(read('starting-lineup.css').includes('.nbsl-model-fallback{visibility:hidden}'));
assert(read('app.js').includes('syncModels($(\'match-intro\').querySelector(\'.mi-content\'),renderer.canvas?.dataset.lineupReadyKey)'));
assert(read('stadium3d.js').includes('subjects.some(p=>obstacles.blocked(pos,p))'));
console.log('PASS v358: all model formations, current-scene key, overlay transparency and guarded frame confirmation');
