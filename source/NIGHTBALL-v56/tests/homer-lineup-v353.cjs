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
  const items=S.formation(sample,{style,side:'away',elapsed},portrait,large,false,NightGame.positions(game.park),game.park);
  assert(items.length>0);assert(items.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.z)));
  assert.equal(new Set(items.map(x=>x.x+'/'+x.z)).size,items.length);
  const overview=S.entryOverview({style,elapsed},sample);assert(items.length<=(overview?10:['3d-hero','3d-defense','3d-entrance'].includes(style)?1:2),'solo, team overview and pair-specific casts');assert(items.every(x=>Number.isFinite(x.angle)&&x.progress>=0&&x.progress<=1));items.forEach(x=>seen.add(x.i));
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

for(let i=0;i<10;i++){const seed=S.previewSeed(g,i),plan=I.previewPlan({...g,conditionSeed:seed});assert.equal(plan.lineupStyle,i);assert.equal(plan.lineupStyle,I.previewPlan({...g,conditionSeed:seed,userSide:'home',mirror:true}).lineupStyle);}
assert.throws(()=>S.previewSeed(g,10));
const app=read('app.js');assert(app.includes("['lineup-preview','home-target','スタメン演出プレビュー']"));assert(app.includes('p.anchor.replaceWith(renderer.canvas)'));assert(app.includes('if(lineupPreviewState){tickLineupPreview(now);return;}'));
assert(read('stadium3d.js').includes('candidates.sort((a,b)=>b.quality-a.quality)'));
console.log('PASS v359: all ten preview seeds, complete grouped roster, shared canvas restore and projected-size camera selection');

assert.deepEqual(Array.from({length:10},(_,i)=>I.lineupDuration(i)),[14000,44000,14000,14000,26000,44000,28000,44000,54000,44000]);
for(const style of ['catalog','slide','3d-team','3d-hero','3d-entrance','3d-defense'])for(const n of [9,10]){
 const rows=sample.slice(0,n),count=S.groupCount({style},rows),seen=[];
 for(let i=0;i<count;i++){const sel={style,elapsed:(i+.5)/count};if(!S.entryOverview(sel,rows))seen.push(...S.membersFor(rows,sel));}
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
  const overview=S.entryOverview(sel,rows);assert(entries.length<=(overview?10:['3d-hero','3d-defense','3d-entrance'].includes(style)?1:2));
  if(!overview)seen.push(...entries.map(x=>x.i));
 }
 assert.equal(seen.length,n);assert.equal(new Set(seen).size,n);
}
const pairWidths=[{left:1.75,right:2.2},{left:2.8,right:1.25}],centers=S.packWidths(pairWidths,.5);
assert(Math.abs(centers[1]-pairWidths[1].left-(centers[0]+pairWidths[0].right)-.5)<1e-9);
assert.equal(S.rectGap([{left:0,right:10,top:0,bottom:20},{left:16,right:26,top:0,bottom:20}]),6);
assert.equal(S.rectGap([{left:0,right:10,top:0,bottom:20},{left:8,right:18,top:0,bottom:20}]),-2);
assert.equal(new Set(Object.values(S.shotTypes)).size,4);
assert(stadium.includes('this.packLineupActors(shown,key,sel.style)')&&stadium.includes('!separated(rs,wide?0:gap-1)'));
assert(source.includes('nbsl-position-map')&&source.includes('nbsl-shot-jersey')&&!source.includes('nbsl-entry-rail'));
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

for(const side of ['home','away'])for(const park of [{id:'standard'},{id:'toyama'},{id:'other',pro:true},{customSpec:{dugoutOffset:16,foulWidth:23}}])for(const large of [false,true]){
 const route=S.entryRoute(park,side,large),n=sample.length,count=S.groupCount({style:'3d-entrance'},sample);
 assert.equal(count,n);assert.equal(Math.sign(route.from[0]),side==='home'?1:-1);
 assert(Math.abs(route.to[0])<Math.abs(route.from[0]));assert(route.to[1]>route.from[1]);
 for(let i=0;i<n;i++){
  const cut=u=>({style:'3d-entrance',side,elapsed:(i+u)/count});
  const start=S.formation(sample,cut(.05),false,large,false,[],park),mid=S.formation(sample,cut(.5),false,large,false,[],park),end=S.formation(sample,cut(.97),false,large,false,[],park);
  assert.equal(mid.length,1);assert.equal(mid[0].i,i);assert(start[0].run&&!end[0].run);assert(Math.abs(mid[0].x)<Math.abs(start[0].x));assert(mid[0].z>start[0].z);
  assert.equal(start[0].entry.segment,'arrival');assert.deepEqual(start[0].entry.from,end[0].entry.from);assert.deepEqual(start[0].entry.to,end[0].entry.to);assert.equal(start[0].entry.motion,end[0].entry.motion);
  const e=mid[0].entry;assert(e.dx*(end[0].x-start[0].x)+e.dz*(end[0].z-start[0].z)>0);assert.equal(mid[0].angle,e.facing);
 }
 assert.equal(S.entryOverview({style:'3d-entrance',side,elapsed:.01},sample),'');
 assert.equal(S.entryOverview({style:'3d-entrance',side,elapsed:.99},sample),'');assert.deepEqual(S.membersFor(sample,{style:'3d-entrance',side,elapsed:.99}),[n-1]);
}
assert.equal(S.arrivalMotions.length,20);
assert.equal(new Set(Object.values(S.arrivalProfiles).map(p=>p.gait)).size,9);
assert.equal(new Set(Object.values(S.arrivalProfiles).map(p=>p.yaw+'/'+p.tilt+'/'+p.fov)).size,20);
for(const side of ['home','away'])for(const large of [false,true]){
 const actual=NightGame.positions(game.park),rows=sample.filter(r=>r.pos!=='DH'),sel={style:'3d-entrance',side,role:'defense',seed:42},bounds=S.groupBounds(sel,rows);
 const poses=new Set();for(let i=0;i<rows.length;i++){
  const [a,b]=bounds[i],at=u=>S.formation(rows,{...sel,elapsed:a+(b-a)*u},false,large,false,actual,game.park)[0];
  const first=at(.001),mid=at(.50),end=at(.99),target=actual.find(p=>p[0]===rows[i].pos).slice(1);
  assert.deepEqual(first.entry.to,target);assert.deepEqual(first.entry.from,mid.entry.from);assert.deepEqual(first.entry.from,end.entry.from);assert.equal(first.entry.segment,'arrival');
  assert(Math.hypot(first.x-target[0],first.z-target[1])<=4.000001);assert.deepEqual([end.x,end.z],target);assert(!end.run);assert(first.run);assert(end.entry.poseProgress>.9);poses.add(end.entry.motion);
 }
 assert(poses.size>=8);
 for(const id of ['pitch-windup','catcher-set','fly-catch'])assert(poses.has(id));assert(['ground-ball','first-stretch','quick-throw'].some(id=>poses.has(id)));
}
{
 const rows=sample.filter(r=>r.pos!=='DH'),actual=NightGame.positions(game.park),seen=new Set(),sequences=new Set();
 for(const side of ['home','away'])for(let seed=0;seed<32;seed++){
  const sel={style:'3d-entrance',side,role:'defense',seed},bounds=S.groupBounds(sel,rows),ids=[];
  for(let i=0;i<rows.length;i++){
   const [a,b]=bounds[i],at=u=>S.formation(rows,{...sel,elapsed:a+(b-a)*u},false,true,false,actual,game.park)[0],first=at(.0001),target=actual.find(v=>v[0]===rows[i].pos).slice(1);
   ids.push(first.entry.motion);seen.add(first.entry.motion);let previous=Infinity;
   for(let n=1;n<=50;n++){
    const x=at(n===50?.99999:n/50),d=Math.hypot(x.x-target[0],x.z-target[1]);
    assert(d<=previous+1e-8);assert(d<=4.000001);assert.deepEqual(x.entry.from,first.entry.from);assert.equal(x.entry.motion,first.entry.motion);assert.equal(x.entry.segment,'arrival');previous=d;
   }
   assert(previous<1e-8);
  }
  assert(ids.every((v,i)=>i===0||v!==ids[i-1]));sequences.add(ids.join('/'));
 }
 assert.equal(seen.size,18);assert(sequences.size>8);
}
console.log('PASS v371: 12 approach, camera and position-specific motion profiles, continuous arrivals, equal durations and no overview');

{
 const rows=sample.filter(r=>r.pos!=='DH'),positions=NightGame.positions(game.park),variants=new Set();
 for(const side of ['home','away'])for(let seed=0;seed<32;seed++){
  const sel={style:'3d-entrance',side,role:'defense',seed},bounds=S.groupBounds(sel,rows);
  for(let i=0;i<rows.length;i++){
   const [a,b]=bounds[i],at=u=>S.formation(rows,{...sel,elapsed:a+(b-a)*u},false,true,false,positions,game.park)[0],first=at(.000001);
   variants.add(first.entry.motion);let prev=first;
   for(let n=1;n<=100;n++){
    const v=at(n===100?.999999:n/100),e=v.entry,q=prev.entry;
    assert(Number.isFinite(e.gaitPhase+e.gaitWeight));assert(e.gaitPhase>=q.gaitPhase-1e-8,'stride phase must not rewind');
    assert(e.gaitWeight<=q.gaitWeight+1e-8&&e.gaitWeight>=-1e-8);assert.equal(e.pace,first.entry.pace);
    if(!v.run)assert(Math.abs(e.gaitWeight)<1e-8,'no gait after arrival');
    prev=v;
   }
   const stop=first.entry.camera.stop,pre=at(stop-.0001).entry,post=at(stop+.0001).entry;
   assert(pre.gaitWeight<1e-5&&post.gaitWeight===0);assert(Math.abs(pre.gaitPhase-post.gaitPhase)<1e-5,'no phase jump when stopping');
  }
 }
 assert.equal(variants.size,18);
}
console.log('PASS v372: continuous distance-driven gait, eased landing at all twelve arrival styles and no stride phase reversals');

{
 const rows=sample.filter(r=>r.pos!=='DH'),positions=NightGame.positions(game.park),bounds=S.groupBounds({style:'3d-entrance'},rows);
 for(const id of S.arrivalMotions){
  const sel={style:'3d-entrance',side:'home',motionOverride:id},at=u=>S.formation(rows,{...sel,elapsed:bounds[0][0]+(bounds[0][1]-bounds[0][0])*u},false,true,false,positions,game.park)[0];
  let prev=at(.000001);assert.equal(prev.entry.motion,id);
  for(let n=1;n<=200;n++){
   const v=at(n===200?.999999:n/200);
   assert(Math.abs(v.angle-prev.angle)<.15,'continuous facing: '+id);assert.equal(v.entry.motion,id);prev=v;
  }
 }
 assert(S.arrivalGround(0,18.4)>=.202);assert(S.arrivalGround(19.4,19.4)>=.15);assert(S.arrivalGround(0,85)<.04);
 for(let x=-50;x<=50;x+=.5)for(let z=-5;z<=110;z+=.5){const floor=S.arrivalGround(x,z),low=.3*Math.sin(x+z)-.12;assert(low+S.groundCorrection(low,floor)>=floor+.012-1e-8);}
}
console.log('PASS v373: eighteen arrival profiles, continuous full-body facing and raised mound/base ground correction');
