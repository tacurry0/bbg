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
assert(read('game.js').includes('initialBatterSelection(){return [];}'));assert(read('game.js').includes('if(this.homeRunCelebrationPending)return;'));assert(read('stadium3d.js').includes('renderHomerCompanions(g,time)'));assert(read('stadium3d.js').includes('frameLineupActors(g,shown,sel.style,sel.side,idx,boxes,'));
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
 const seen=new Set();const count=S.groupCount({style});for(const elapsed of Array.from({length:count},(_,i)=>(i+.5)/count)){
  const items=S.formation(sample,{style,side:'away',elapsed},portrait,large);
  assert(items.length>0);assert(items.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.z)));
  assert.equal(new Set(items.map(x=>x.x+'/'+x.z)).size,items.length);
  assert(items.length<=(['3d-hero','3d-defense'].includes(style)?1:2),'solo and pair-specific casts');assert(items.every(x=>Number.isFinite(x.angle)&&x.progress>=0&&x.progress<=1));items.forEach(x=>seen.add(x.i));
 }assert.equal(seen.size,10);
}
for(let n=6;n<10;n++){
 const f={seed:123,index:4,lineupStyle:n,progress:.1};
 assert.notEqual(S.presentationKey(f),S.presentationKey({...f,progress:.6}));
 assert.notEqual(S.presentationKey(f),S.presentationKey({...f,progress:.32}));
}
assert(read('starting-lineup.css').includes(':is(#match-intro,#lineup-preview-overlay)[data-kind=lineup][data-lineup-mode=live]{background:transparent}'));
assert(read('starting-lineup.css').includes('.nbsl-model-fallback{visibility:hidden}'));
assert(read('app.js').includes('syncModels($(\'match-intro\').querySelector(\'.mi-content\'),renderer.canvas?.dataset.lineupReadyKey)'));
assert(read('stadium3d.js').includes('subjects.some(p=>obstacles.blocked(pos,p))'));
console.log('PASS v358: all model formations, current-scene key, overlay transparency and guarded frame confirmation');

for(let i=0;i<10;i++){const seed=S.previewSeed(g,i),plan=I.plan({...g,conditionSeed:seed});assert.equal(plan.lineupStyle,i);assert.equal(plan.lineupStyle,I.plan({...g,conditionSeed:seed,userSide:'home',mirror:true}).lineupStyle);}
assert.throws(()=>S.previewSeed(g,10));
const app=read('app.js');assert(app.includes("['lineup-preview','home-target','スタメン演出プレビュー']"));assert(app.includes('p.anchor.replaceWith(renderer.canvas)'));assert(app.includes('if(lineupPreviewState){tickLineupPreview(now);return;}'));
assert(read('stadium3d.js').includes('candidates.sort((a,b)=>b.quality-a.quality)'));
console.log('PASS v359: all ten preview seeds, complete grouped roster, shared canvas restore and projected-size camera selection');

assert.deepEqual(Array.from({length:10},(_,i)=>I.lineupDuration(i)),[8000,16000,8000,8000,12000,16000,12000,16000,14000,16000]);
for(const style of ['catalog','slide','3d-team','3d-hero','3d-entrance','3d-defense'])for(const n of [9,10]){
 const rows=sample.slice(0,n),count=S.groupCount({style},rows),seen=[];
 for(let i=0;i<count;i++)seen.push(...S.membersFor(rows,{style,elapsed:(i+.5)/count}));
 assert.equal(seen.length,n);assert.equal(new Set(seen).size,n);
}
for(const w of [240,320,600,900])for(const n of [1,2,3]){
 const layout=S.labelLayout(Array.from({length:n},(_,i)=>({i,x:.47+i*.015,y:.95})),w,240,36);
 assert.equal(layout.length,n);
 for(let i=0;i<n;i++){const q=layout[i];assert(q.x-q.width/2>=-1e-6&&q.x+q.width/2<=100+1e-6&&q.y<=85);if(i)assert(layout[i-1].x+layout[i-1].width/2<=q.x-q.width/2+1e-6);}
}
const source=read('starting-lineup.js'),stadium=read('stadium3d.js'),cine=read('cinematic-render.js');
assert(source.includes('PORTRAIT_SIZE=512')&&source.includes('alphaBounds(tmp)'));
for(const c of ['nbsl-led-grid','nbsl-feature-deck','nbsl-feature-stats','nbsl-field-art'])assert(source.includes(c),c);
assert(stadium.includes('this.canvas.dataset.lineupTags=JSON.stringify(tags)')&&stadium.includes('renderLineupPresentation(g)')&&stadium.includes('finally{key.visible=rim.visible=false'));
assert(cine.includes('lineup?r._lineupFocusDepth'));
assert(app.includes('const total=scene.end-scene.start;'));
console.log('PASS v360: complete paged rosters, adaptive timing, projected labels, high-resolution silhouettes and scoped presentation lighting');

for(const n of [9,10])for(const style of Object.keys(S.shotTypes)){
 const rows=sample.slice(0,n),count=S.groupCount({style},rows),seen=[];
 for(let i=0;i<count;i++){
  const sel={style,elapsed:(i+.5)/count};assert.equal(S.groupFor(sel,rows),i);
  const entries=S.formation(rows,sel,true,true,false,[['P',0,18.4],['C',0,-2],['LF',-40,60]]);
  assert(entries.length<=(style==='3d-hero'||style==='3d-defense'?1:2));
  seen.push(...entries.map(x=>x.i));
 }
 assert.equal(seen.length,n);assert.equal(new Set(seen).size,n);
}
const pairWidths=[{left:1.75,right:2.2},{left:2.8,right:1.25}],centers=S.packWidths(pairWidths,.5);
assert(Math.abs(centers[1]-pairWidths[1].left-(centers[0]+pairWidths[0].right)-.5)<1e-9);
assert.equal(S.rectGap([{left:0,right:10,top:0,bottom:20},{left:16,right:26,top:0,bottom:20}]),6);
assert.equal(S.rectGap([{left:0,right:10,top:0,bottom:20},{left:8,right:18,top:0,bottom:20}]),-2);
assert.equal(new Set(Object.values(S.shotTypes)).size,4);
assert(stadium.includes('this.packLineupActors(shown,key,sel.style)')&&stadium.includes('!separated(rs,gap-1)'));
assert(source.includes('nbsl-position-map')&&source.includes('nbsl-shot-jersey')&&source.includes('nbsl-entry-rail'));
console.log('PASS v361: all solo and pair rosters, asymmetric measured width packing, hard screen gap and distinct direction metadata');

for(const [pos,x,z] of [['P',0,18.4],['C',0,-2],['LF',-45,74],['RF',45,74]]){
 const r=[{player:{id:pos},pos}],f=S.formation(r,{style:'3d-defense',elapsed:.5},false,false,true,[[pos,x,z]])[0];
 assert.equal(f.x,x);assert.equal(f.z,z);assert(Math.abs(f.angle-Math.PI)<Math.PI/2);assert(S.mapPoints[pos]);assert(S.fullPos(pos,'ja').length>=2);
}
assert(Object.keys(S.mapPoints).length===10);
for(const w of [140,240,360,720])for(const count of [1,2]){
 const lane=S.labelLayout(Array.from({length:count},(_,i)=>({i,x:.35+i*.30,y:.9})),w,36,36);
 assert.equal(lane.length,count);assert(lane.every(q=>q.y===0));
}
assert(source.includes('append(stack,window,names)'));
assert(stadium.includes('root.getWorldPosition(new T.Vector3())')&&stadium.includes('Math.abs(box.min.z-p.z)'));
console.log('PASS v362: accurate field positions, front-facing models, fixed separated name lane and signed mesh extents');
