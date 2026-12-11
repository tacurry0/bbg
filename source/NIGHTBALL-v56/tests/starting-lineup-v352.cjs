const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../dist'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
vm.runInThisContext(read('match-intro.js'));vm.runInThisContext(read('starting-lineup.js'));
const I=NightIntro,S=NightStartingLineup;
const g={broadcastIntro:true,conditionSeed:'lineup',park:{id:'night'},teams:{away:{id:'a',color:'#123456'},home:{id:'b',customModel:'mochi'}},lineups:{away:Array.from({length:9},(_,i)=>({id:'a'+i,no:i+1,name:'A'+i,fieldPos:['CF','2B','RF','1B','3B','LF','SS','C','DH'][i]})),home:[]},introStarter:s=>({id:s+'P',no:18,name:'Starter'})};
const kinds=new Set();
for(let n=0;n<200;n++){
 const seed={...g,conditionSeed:'match'+n},test={...seed,_lineupPreviewStyle:I.previewPlan(seed).lineupStyle},p=I.plan(test),s=p.scenes.find(x=>x.kind==='lineup');
 assert(s);assert.equal(s.end-s.start,I.lineupDuration(p.lineupStyle));
 const a=I.frame({...test,phaseTime:s.start}),h=I.frame({...test,phaseTime:(s.start+s.end)/2});
 assert.equal(S.selection(a).side,'away');assert.equal(S.selection(h).side,'home');
 assert.equal(S.selection(a).style,p.lineupStyle===8?'3d-defense':S.selection(h).style);kinds.add(S.selection(h).style);
 assert.equal(I.plan({...test,mirror:true,userSide:'home'}).lineupStyle,p.lineupStyle);
}
assert.deepEqual([...kinds].sort(),[...S.styles].sort());
const rows=S.roster(g,'away');assert.equal(rows.length,10);assert.equal(rows[8].pos,'DH');assert.equal(rows[9].pos,'P');assert.equal(rows[9].order,0);
assert.equal(S.roster({...g,lineups:{...g.lineups,away:rows.slice(0,9).map(r=>({...r.player,fieldPos:r.pos==='DH'?'P':r.pos}))}},'away').length,9);
for(const [w,h] of [[512,416],[640,640],[640,445],[180,512]]){const d=S.fitRect(w,h,7,7,242,242);assert(d.x>=7&&d.y>=7&&d.x+d.w<=249.00001&&d.y+d.h<=249.00001);assert(Math.abs(d.w/d.h-w/h)<1e-8);}
assert.equal(S.appearance(g,'home',{no:1}).model,'mochi');
for(const p of ['LF','CF','RF','SS','2B','3B','1B','P','C','DH'])assert(S.fieldPoints[p]);
for(const asset of ['starting-lineup.js','starting-lineup.css','match-intro.js']){const pin=read('index.html').match(new RegExp(asset.replace('.','\\.')+'\\?v=\\d+'))?.[0];assert(pin&&read('sw.js').includes(pin));}
assert(read('app.js').includes('NightStartingLineup.render(content,g,frame,lang)'));
assert(read('starting-lineup.js').includes('NightMomongaFace.drawBody')&&read('starting-lineup.js').includes('NightMochiFace.drawBody')&&read('starting-lineup.js').includes('NightYosiFace.drawBody')&&read('starting-lineup.js').includes('NightMieFace.drawBody'));
console.log('PASS v352: all ten programs, ten seeded lineup variants, both sides, actual DH/starter, mascot contain fit and cache wiring');
