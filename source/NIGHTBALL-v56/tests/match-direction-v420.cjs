'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist');
const read=file=>fs.readFileSync(path.join(dist,file),'utf8');
const load=file=>vm.runInThisContext(read(file+'.js'),{filename:file+'.js'});
Object.assign(globalThis,{window:globalThis,localStorage:{getItem:()=>null,setItem(){},removeItem(){}},matchMedia:()=>({matches:false}),dispatchEvent(){},CustomEvent:class{}});
const files=['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','studio-ug-reference','custom-teams','apbc-candidates','apbc-tournament','matchup-data'];
files.forEach(load);
for(const name of ['values','bios','traits','records','splits','career','roster','effects','card'])load('player-'+name+'-2026');
for(const f of ['match-polish','derby','game','squad','match-intro','match-quality','play-feel','broadcast-visuals'])load(f);
load('starting-lineup');
(async()=>{
const HR=await import('../dist/7p-homer-sequence.js');
function game(){
 const g=new NightGame('match','standard',()=>{},{homeTeamId:'owls',awayTeamId:'foxes',qualityMatch:true,innings:9,userHome:true,conditionSeed:'x'});
 g.phase='result';g.startBlocked=g.paused=g.autoDefense=g.autoBatting=false;g.inning=9;g.half='bottom';g.homeScore=3;g.awayScore=1;g.next='finish';g.homeHits=8;g.awayHits=6;g.presentationMode='full';return g;
}
// The time budget includes the existing extension input window.
for(const outcome of ['perfect','nohit','walkoff','shutout','complete','save','rout','win','draw']){
 let g=game();if(['perfect','nohit','shutout'].includes(outcome))g.awayScore=0;
 if(['perfect','nohit'].includes(outcome))g.awayHits=0;
 if(['perfect','nohit','shutout','complete'].includes(outcome))g.pitchingStats[g.introStarter('home').id]={outs:27,batters:outcome==='nohit'?28:27,bb:outcome==='nohit'?1:0,hbp:0};
 if(outcome==='walkoff')g.walkoffWin=true;
 if(outcome==='save')g.awayScore=2;
 if(outcome==='rout')g.homeScore=8;
 if(outcome==='draw')g.awayScore=3;
 g.finish();assert.equal(g.boardExtension.finale.kind,outcome);g.updateBoardExtension(4499);assert.equal(g.phase,'board-extension');g.updateBoardExtension(1);assert.equal(g.phase,'ended');console.log(outcome,'PASS')
}
const g=game();g.inning=1;
for(const mode of ['standard','full']){
 g.presentationMode=mode;let pairs=new Set();
 for(let i=0;i<1000;i++){
  g.conditionSeed='test'+i;
  const [a,b]=['top','bottom'].map(half=>{g.half=half;const p=NightIntro.plan(g).scenes.filter(s=>s.kind==='lineup').map(s=>s.lineupStyle);pairs.add(p.join('-'));return p;});
  assert(a[0]!==b[0]&&a[1]!==b[1]);
 }
 assert.equal(pairs.size,mode==='full'?30:20);console.log(mode,pairs.size)
}
// Even consecutive identical solo homers must vary in both gesture and camera.
let history=[],views=new Set(),takes={};
for(let i=0;i<300;i++){
 g.homeScore++;g.hit={kind:'hr',launchAngle:32};let h={runs:1,level:1,distance:115,variant:'standard'};
 let r={batter:true,id:g.batter.id,progress:0,x:0,y:0};
 g.field={resolved:true,outcome:'hr',runners:[r],homerCelebration:h};
 h.director=NightBroadcastVisuals.homerPlan(g,h);
 let p=HR.sequence(g);assert(p);assert.equal(p.id,'solo');assert(!history.slice(-3).includes(p.takeId));history.push(p.takeId);
 views.add(HR.cutPose(g,.3).camera.join('/'));takes[p.takeId]=(takes[p.takeId]||0)+1;
 for(let n=0;n<=4;n+=.1)for(const aspect of [.56,1.78]){
 r.progress=n;let q=HR.tracking(g,r,aspect);for(let k of ['x','z','y','dx','dz','height','fov'])assert(Number.isFinite(q[k]));
 }
 g.log.push({en:'HOME RUN',celebration:h});
}
assert.equal(views.size,6); console.log(takes,'PASS');
})().catch(e=>{console.error(e);process.exit(1)})
