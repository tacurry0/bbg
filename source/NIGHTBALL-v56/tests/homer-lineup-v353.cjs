const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../dist'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
global.window=global;for(const p of ['broadcast-visuals.js','match-intro.js','starting-lineup.js'])vm.runInThisContext(read(p));
const V=NightBroadcastVisuals,S=NightStartingLineup,I=NightIntro;
const g={conditionSeed:'test',side:'away',inning:1,half:'top',batter:{id:'p'},homeScore:0,awayScore:1,teams:{away:{id:'a'},home:{id:'h'}},park:{id:'standard'}};
assert.equal(S.styles.length,10);assert.equal(S.styles.filter(x=>x.startsWith('3d-')).length,4);
const h={distance:120,runs:1,level:1,variant:'standard'};
const seen=new Set(),shots=new Set();for(let n=0;n<200;n++){const x={...g,awayScore:n,log:Array(n)},p=V.homerPlan(x,h);seen.add(p.style);p.shots.forEach(s=>shots.add(s));assert.deepEqual(p,V.homerPlan({...x,mirror:true,userSide:'home'},h));assert.equal(p.gestures.length,4);assert.equal(p.shots.length,4);}
assert(seen.size>=5);assert.equal(shots.size,6);assert.equal(V.homerPlan(g,{...h,walkoff:true}).style,'walkoff');assert.equal(V.homerPlan(g,{...h,runs:4}).style,'grand-slam');
const p=V.homerPlan(g,h);assert.equal(V.trotPlan({...g,field:{homerCelebration:{...h,director:p}}},{progress:3.999}).home,true);
for(const f of ['index.html','sw.js'])for(const asset of ['match-intro.js','starting-lineup.js','starting-lineup.css','broadcast-visuals.js'])assert(read(f).includes(asset+'?v=353'),asset);
assert(read('game.js').includes('initialBatterSelection(){return [];}'));assert(read('game.js').includes('if(this.homeRunCelebrationPending)return;'));assert(read('stadium3d.js').includes('renderHomerCompanions(g,time)'));assert(read('stadium3d.js').includes('frameLineupActors(g,shown,sel.style,sel.side,idx)'));
console.log('PASS v353: 10 lineup types, 4 real model styles, deterministic HR plan, six camera families, selection reset and home arrival hold');