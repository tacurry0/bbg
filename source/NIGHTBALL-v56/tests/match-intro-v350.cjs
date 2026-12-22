const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');const read=n=>fs.readFileSync(path.join(root,n),'utf8');
vm.runInThisContext(read('match-intro.js'));const I=NightIntro;
const game={conditionSeed:'intro350',park:{id:'night',theme:'outdoor'},teams:{home:{id:'a'},away:{id:'b'}},broadcastIntro:true,userSide:'home',phaseTime:0};
assert(I.enabled(game));assert(!I.enabled({...game,derby:{}}));assert(!I.enabled({...game,variety:{}}));assert.equal(I.programs.length,10);
assert.equal(new Set(Object.values(I.shotGroups).flat().map(s=>s[0])).size,30);
assert(I.motions.length>=25);
const original=Math.random;Math.random=()=>{throw Error('intro consumed simulation RNG');};
try{
 for(let i=0;i<10;i++){
  const preview=I.previewPlan(game,i);assert.equal(preview.duration,12000+I.lineupDuration(preview.lineupStyle));assert.equal(preview.scenes.length,6);
  const p=I.plan(game,i);const d=p.scenes[2].lineupStyle,a=p.scenes[3].lineupStyle,ms=d===2?7000:d===6?13500:20000;
  assert([2,6,7,8,9].includes(d)&&[0,1,3,4,5,10].includes(a));assert.equal(p.duration,14200+ms);assert.equal(p.scenes.length,5);
  assert(['venue','field','crowd'].includes(p.scenes[0].kind));assert.deepEqual(p.scenes.slice(1).map(s=>s.kind),['versus','lineup','lineup','playball']);
  assert.deepEqual(p.scenes.map(s=>s.end-s.start),[2600,2600,ms,7000,2000]);assert.equal(p.scenes[2].start,5200);
  assert(!p.scenes.some(s=>s.kind.endsWith('-pitcher')||s.kind==='detail'));assert.equal(p.scenes[0].start,0);assert.equal(p.scenes.at(-1).end,p.duration);assert.equal(p.scenes.at(-1).kind,'playball');assert.deepEqual(p.scenes.filter(s=>s.kind==='lineup').map(s=>[s.lineupSide,s.lineupStyle,s.lineupRole,s.end-s.start]),[['home',d,'defense',ms],['away',a,'attack',7000]]);
  assert.deepEqual(p,I.plan({...game,userSide:'away',mirror:true},i));
  for(const s of p.scenes){for(const t of [s.start,s.end-1]){
   const f=I.frame({...game,phaseTime:t},i);assert.equal(f.index,s.index);assert(f.progress>=0&&f.progress<=1);
   for(const aspect of [.5,1,1.8]){const c=I.camera(f,aspect);assert(c.position.every(Number.isFinite)&&c.target.every(Number.isFinite));assert(c.fov>=38&&c.fov<=67);}
   assert.deepEqual(I.motion(f,'p7',2),I.motion(f,'p7',2));
  }}
 }
 const chosen=new Set(Array.from({length:300},(_,i)=>I.plan({...game,conditionSeed:'seed'+i}).id));assert.equal(chosen.size,10);
 const total=I.plan(game).duration;const f=I.frame({...game,phaseTime:total-1});assert.equal(f.kind,'playball');assert.equal(I.frame({...game,phaseTime:total}).kind,'playball');
}finally{Math.random=original;}
const introPin=read('index.html').match(/match-intro\.js\?v=\d+/)?.[0];assert(introPin&&read('sw.js').includes(introPin));
const stadium=read('stadium3d.js');assert(stadium.includes('renderIntroActors(g,time)')&&stadium.includes('obstacles.clearCamera(pos,target)'));
assert(read('app.js').includes('NightIntro.frame(g)')&&read('app.js').includes("t:'intro-skip'"));
console.log('PASS v350: ten programs, thirty named shots, gesture library, deterministic host/guest plans, scene timing and cache wiring');
