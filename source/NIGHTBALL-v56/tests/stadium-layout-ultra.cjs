// Run from source/NIGHTBALL-v56:
// node tests/stadium-layout-ultra.cjs [directory containing 03_Template_Seeds.json]
// Deliberately loads the production clamp, wall functions, probe and sharing
// codec, not an independent implementation of their maths.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=globalThis;
for(const f of ['ratings-data','players','pro-parks','stadium-layout-ultra','stadium-data-ultra','stadium-branding-ultra','stadium-editor','game'])require('../dist/'+f+'.js');
const S=NightStadium,L=NightStadiumLayout,P=NightPlayers,Data=NightStadiumData;
const D=S.DISTANCES,H=S.HEIGHTS;
const fields=(s,keys)=>keys.map(k=>L.get(s,k));
const park=s=>S.makePark(s,'custom-layout-test');
const curve=s=>{
 const p=park(s);
 return Array.from({length:385},(_,i)=>{
  const a=-Math.PI/4+i*Math.PI/768;
  return [P.wallDistance(p,a),P.fenceHeight(p,a)];
 });
};
const snapshot=s=>JSON.parse(JSON.stringify(s));
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
const kit=process.argv[2]&&JSON.parse(fs.readFileSync(path.resolve(process.argv[2],'03_Template_Seeds.json'),'utf8'));
const report={status:'pass',templates:[],seedChecks:0,shotsCompared:0,shareRoundTrips:0,sampledGeometries:0};
const harbor=L.template('harbor'),deck=L.terrace(harbor),dome=L.template('dome');
const seeds=L.templates.map(t=>L.template(t.id));
assert.equal(seeds.length,6);
assert.equal(new Set(seeds.map(s=>JSON.stringify(fields(s,D)))).size,6);
for(const [i,{key,id}] of L.templates.entries()){
 const s=seeds[i],{ultra,...base}=s;
 assert.equal(ultra.template,id);
 assert.deepEqual(s,L.template(key));
 if(kit){assert.deepEqual(base,kit.templates.find(t=>t.key===key).baseSpec);report.seedChecks++;}
 assert.deepEqual(park(s).customSpec,s);
 assert(L.compare(s,L.suggest(s)).length>0,'visible feature for '+id);
 const contour=curve(s);
 assert(contour.every(([r,y])=>Number.isFinite(r)&&r>=55&&r<=200&&Number.isFinite(y)&&y>=.5&&y<=25));
 report.sampledGeometries++;
 report.templates.push({id,feature:L.templates[i].feature,area:L.profile(s).area});
}
// P02-02: real dimensions, other ground, personal palette. No borrowed ID or GLB.
const tokyo=P.parks.find(p=>p.id==='tokyo-dome'),koshien=P.parks.find(p=>p.id==='koshien');
const originals=JSON.stringify([tokyo,koshien,harbor]);
const chosen=L.copy({...harbor,id:'custom-my-park'},tokyo,'shape');
const ground=L.copy(chosen,koshien,'ground');
const colored=L.copy(ground,{...L.template('classic'),seatColor:'#123456'},'colors');
assert.equal(colored.id,'custom-my-park');
for(let i=0;i<=384;i++){
 const a=-Math.PI/4+i*Math.PI/768,p=park(colored);
 assert(Math.abs(P.wallDistance(p,a)-P.wallDistance(tokyo,a))<1e-8);
 assert(Math.abs(P.fenceHeight(p,a)-P.fenceHeight(tokyo,a))<1e-8);
}
assert.equal(ground.infield,'dirt');
assert.equal(colored.seatColor,'#123456');
assert.equal(colored.name,harbor.name);
assert.equal(JSON.stringify([tokyo,koshien,harbor]),originals);
assert.equal(L.get(L.copy(harbor,dome,'stands',{zone:'rf'}),'sections.rf.rows'),dome.standRows);
assert.equal(L.get(L.copy(harbor,dome,'stands',{zone:'rf'}),'sections.lf.rows'),11);
assert.equal(L.get(L.edit(harbor,{standLayout:'none'}),'sections.home.type'),'none');
assert.equal(L.get(L.edit(harbor,{standRows:22}),'sections.rf.rows'),22);
// P02-03/04/05/12: reproducibility, variation, independent locks and stable
// sharing. Independent random stream enforced even while making suggestions.
const team=L.template('team',null,{team:{name:'新潟',short:'新',primary:'#115086',accent:'#ff6600'}});
assert.equal(team.ultra.brand.team.primary,'#115086');
assert.equal(team.ultra.brand.initials,true);
assert.equal(team.ultra.ads.mode,'team');
assert.deepEqual(NightBrand.designs(Data.decode(Data.share(team)).spec),NightBrand.designs(team));
const initial=JSON.stringify(seeds),rng=Math.random;
try{
 Math.random=()=>{throw Error('layout consumed a game random draw');};
 for(const s of seeds){
  for(const mode of [{},{group:'colors'},{zone:'rf'},{zone:'home'},{group:'stands'},{group:'equipment'},{group:'environment'}]){
   const opts={generation:41,...mode},a=L.variants(s,opts);
   assert.equal(a.length,3,JSON.stringify([s.name,mode]));
   assert.deepEqual(a,L.variants(s,opts));
   assert.equal(new Set([s,...a].map(q=>JSON.stringify(fields(q,L.keys(s))))).size,4);
   const scope=L.keys(s,opts.group,opts.zone);
   for(const v of a){
    assert(Math.abs(L.get(v,'mowAngle'))<=180);
    assert(Math.abs(L.get(v,'landscape.angle'))<=180);
    const changes=L.compare(s,v);
    assert(changes.length>0);
    assert(changes.every(c=>scope.includes(c.key)),JSON.stringify([s.name,mode,changes.filter(c=>!scope.includes(c.key))]));
    if(mode.group==='colors'||mode.group==='environment')assert(changes.every(c=>!c.physics));
    assert.deepEqual(Data.decode(Data.share(v)).spec,v);
    report.shareRoundTrips++;
   }
  }
  assert.notDeepEqual(fields(L.variants(s,{generation:1})[0],L.keys(s)),fields(L.variants(s,{generation:2})[0],L.keys(s)));
 }
}finally{Math.random=rng;}
assert.equal(JSON.stringify(seeds),initial);
for(const v of L.variants(harbor,{keepColors:true,feature:'right'})){
 assert.deepEqual(fields(v,L.keys(v,'colors')),fields(harbor,L.keys(harbor,'colors')));
 assert.equal(v.ultra.terraces.right.depth,6);
}
for(const group of ['equipment','environment']){
 const one=L.variants(harbor,{group,generation:4}),two=L.variants(harbor,{group,generation:5});
 assert.notDeepEqual(one.map(v=>fields(v,L.keys(v,group))),two.map(v=>fields(v,L.keys(v,group))));
}
let locked=L.edit(harbor,{height0:11,'sections.lf.rows':17,'sections.lf.color':'#dabbcc'});
for(const s of [L.template('dome',locked),L.copy(locked,tokyo,'shape'),L.edit(locked,{wallHeight:8,seatColor:'#123456',standRows:44}),...L.variants(locked),...L.variants(locked,{zone:'rf'}),...L.variants(locked,{group:'colors'})]){
 assert.equal(s.height0,11);
 assert.equal(L.get(s,'sections.lf.rows'),17);
 assert.equal(L.get(s,'sections.lf.color'),'#dabbcc');
 assert(L.isLocked(s,'height0'));
}
assert.equal(L.edit(locked,{height0:13}).height0,13);
assert.equal(L.lock(locked,L.keys(locked,'shape','lf'),false).ultra.locks.height0,undefined);
assert(L.isLocked(L.lock(locked,L.keys(locked,'shape','lf'),false),'sections.lf.color'));
const inherited=L.edit(harbor,{seatColor:'#ab00dd',standRows:22,dugoutColor:'#abcd11'});
for(const item of [...L.variants(inherited),L.template('local',inherited),L.copy(inherited,L.variants(harbor)[0],'colors')]){
 for(const z of L.zones){
  assert.equal(L.get(item,'sections.'+z+'.color'),'#ab00dd');
  assert.equal(L.get(item,'sections.'+z+'.rows'),22);
 }
 assert.equal(L.get(item,'benches.first.color'),'#abcd11');
}
const all=L.lock(harbor,'all');
assert(L.isLocked(all,'all'));
assert.deepEqual(L.variants(all),[]);
assert.equal(L.variants(L.lock(all,L.keys(all,'colors','rf'),false)).length,3);
const ad={text:'特別枠',lock:true},ads=L.edit(harbor,{'ads.faces.lf:0':ad,'ads.faces.cf:1':{text:'自動'}},{lock:false});
assert.deepEqual(L.template('dome',ads).ultra.ads.faces,{'lf:0':ad});
assert.deepEqual(Data.decode(Data.share(ads)).spec,ads);
const withManual=L.edit(ads,{'vision.clock':true});
assert.deepEqual(L.lock(withManual,L.keys(withManual),false).ultra.locks,{});
assert.deepEqual(L.reset(withManual,'all','all',{unlock:true}),harbor);
// P02-06: standing apron vs full deck, measured before an explicit unlock.
const pinned=L.lock(harbor,'sections.rf.rows'),q=L.terraceInfo(pinned,'right',6);
assert.equal(q.canApply,false);assert(q.reason.length&&q.maxNoLocks>=6);assert.equal(q.maxDepth,2.9);
assert.deepEqual(L.terrace(pinned),pinned);
assert.equal(L.terrace(pinned,'right',q.maxDepth).right,97.1);
assert(L.isLocked(L.terrace(pinned,'right',q.maxDepth),'sections.rf.rows'));
const rebuilt=L.terrace(pinned,'right',6,{unlock:true});
assert.equal(rebuilt.right,94);assert(!L.isLocked(rebuilt,'sections.rf.rows'));
assert.equal(L.terrace(L.lock(harbor,'sections.rf.color')).right,94);
const tiny={...harbor,right:56};
assert.equal(L.terraceInfo(tiny).maxNoLocks,1);
assert.deepEqual(L.terrace(tiny,'right',6,{unlock:true}),tiny);
assert.deepEqual(L.terrace(L.lock(harbor,'right')),L.lock(harbor,'right'));
// P02-07/08: dimensions are the true game wall. Every anchor, not just RF.
const deckD=[99,105,112,119,122,118,108,100,94],deckH=[3,3,3,3,3,3,2.5,2,2];
assert.deepEqual(fields(deck,D),deckD);assert.deepEqual(fields(deck,H),deckH);
assert.deepEqual(deck.ultra.terraces.right,{depth:6,dist:[119,112,106,100],heights:[3,3,3,3],detailShape:true});
const points=curve(deck);
assert(points.every(([r,y])=>Number.isFinite(r)&&Number.isFinite(y)));
for(let i=0;i<9;i++){
 assert(Math.abs(points[i*48][0]-deckD[i])<1e-7);
 assert(Math.abs(points[i*48][1]-deckH[i])<1e-7);
}
assert(L.profile(deck).area<L.profile(harbor).area);
assert.equal(L.profile(deck).leftArea,L.profile(harbor).leftArea);
assert.match(L.summary(harbor,deck),/右翼 100→94 m.*右中間 112→108 m.*フェア面積/);
report.terrace={summary:L.summary(harbor,deck),distance:deckD,height:deckH,samples:points.length,maxWithSeatLocks:q.maxDepth};
assert.deepEqual(L.terrace(deck),deck);
assert.deepEqual(L.terrace(L.terrace(deck,'right',10),'right',6),deck);
assert.deepEqual(L.terrace(deck,'right',0),harbor);
assert.deepEqual(L.terrace(L.terrace(deck,'left',4),'left',0),deck);
assert.deepEqual(L.terrace(L.edit(deck,{left:91}),'right',0),L.edit(harbor,{left:91}));
assert.equal(L.terrace(L.edit(deck,{right:89}),'right',0).right,89);
for(const s of L.variants(deck)){
 assert.deepEqual(fields(s,D.slice(5)),deckD.slice(5));
 assert.deepEqual(fields(s,H.slice(5)),deckH.slice(5));
 assert.deepEqual(s.ultra.terraces,deck.ultra.terraces);
}
for(const hold of [L.lock(harbor,'right'),pinned]){
 const copied=L.copy(hold,deck,'shape');
 assert.deepEqual(fields(copied,D),fields(hold,D));
 assert.deepEqual(fields(copied,H),fields(hold,H));
 assert.deepEqual(copied.ultra.terraces,{});
}
const resetRF=L.reset(deck,'rf','shape',{unlock:true});
assert.equal(resetRF.right,100);
assert.equal(resetRF.rightCenter,108);
assert.deepEqual(L.terrace(resetRF,'right',0),harbor);
const legacy=S.clampSpec({name:'5点',left:95,leftCenter:106,center:118,rightCenter:110,right:98,wallHeight:4});
const oldLocked=L.lock(legacy,'shape');
assert.deepEqual(curve(L.template('classic',oldLocked)),curve(legacy));
assert.deepEqual(curve(L.copy(oldLocked,deck,'shape')),curve(legacy));
const special=S.clampSpec({...harbor,fieldArt:'momonga-face',fenceShape:'straight'});
for(const s of [legacy,special]){
 assert.deepEqual(curve(L.edit(s,{name:'新名称'},{simple:true})),curve(s));
 assert.deepEqual(curve(L.terrace(L.terrace(s),'right',0)),curve(s));
 for(const v of L.variants(s,{appearanceOnly:true}))assert.deepEqual(curve(v),curve(s));
}
// P02-09: history roundtrip via the actual draft store.
const hist=L.history(ads),change=L.terrace(ads),st=mem();
hist.commit(change);hist.commit(change);
assert.equal(hist.serialize().past.length,1);
assert.deepEqual(hist.undo(),ads);assert.equal(hist.canUndo,false);
Data.draft({spec:hist.current,history:hist.serialize()},st);
const recovered=Data.recover(st),restored=L.history(recovered.spec,recovered.history);
assert(restored.canRedo);assert.deepEqual(restored.redo(),change);
assert.deepEqual(curve(restored.current),points);
const old=restored.current;old.ultra.terraces.right.depth=2;
assert.equal(restored.current.ultra.terraces.right.depth,6);
restored.undo();restored.commit(L.edit(ads,{height0:11}));assert.equal(restored.canRedo,false);
assert.equal(restored.redo().height0,11);
for(let i=0;i<44;i++)restored.commit({...ads,name:'球場 '+i});
assert.equal(restored.serialize().past.length,32);
// Revision stamps must follow the saved target through undo/redo. An old ID
// in a duplicated draft must never cause a subsequent save to hit its source.
const snapshots=mem(),branched=L.history(harbor);
branched.commit(deck);
const v1=Data.save(branched.current,{asNew:true,storage:snapshots});
branched.markSaved(v1);
const v2=Data.save(branched.undo(),{storage:snapshots});
assert.equal(v2.id,v1.id);
branched.markSaved(v2);
const v3=Data.save(branched.redo(),{storage:snapshots});
assert.equal(v3.right,94);assert.equal(v3.id,v2.id);
assert.equal(Data.list(snapshots).length,1);
// P02-10: 3-point editing does not move an unedited half or a pinned point.
const pinnedShape=L.edit(harbor,{leftCenter:116});
const simple=L.edit(pinnedShape,{left:91},{simple:true});
assert.equal(simple.leftCenter,116);
assert.deepEqual(fields(simple,D.slice(4)),fields(harbor,D.slice(4)));
assert.notEqual(simple.leftGap,harbor.leftGap);
const both=L.edit(locked,{right:88,height8:5},{simple:true,mirror:true});
assert.equal(both.left,88);assert.equal(both.height0,11);assert.equal(both.height8,5);
const copied=L.mirror(L.edit(deck,{height0:11}),'right');
assert.deepEqual(fields(copied,D.slice(0,4)),deckD.slice(5).reverse());
assert.equal(copied.height0,11);
assert.equal(copied.ultra.terraces.left.depth,6);
assert.deepEqual(fields(L.reset(locked,'lf','shape',{unlock:true}),H),fields(harbor,H));
assert.equal(L.reset(locked,'lf','shape').height0,11);
// P02-11: compare every sampled coordinate/event, not just the final outcome.
// 6 templates x 3 alternatives x 5 directions x 4 shots. Include wind and rain.
for(const seed of seeds){
 const s={...seed,weather:'rain',windMode:'fixed',windSpeed:6,windDirection:135};
 const options=L.variants(s,{appearanceOnly:true});
 const p=park(s);
 for(const v of [...options,L.template('asymmetric',s,{appearanceOnly:true})]){
  assert.deepEqual(curve(v),curve(s));
  assert.deepEqual(park(v).roofProfile,p.roofProfile);
  assert(L.compare(s,v).every(c=>!c.physics));
  report.sampledGeometries++;
 }
 for(let direction=0;direction<5;direction++)for(const type of ['liner','fly','wall','ground']){
  const shot={direction,type},baseline=NightGame.stadiumTestHit(p,shot);
  assert(baseline.samples.length>0);
  for(const v of options){
   assert.deepEqual(NightGame.stadiumTestHit(park(v),shot),baseline);
   report.shotsCompared++;
  }
 }
}
assert.equal(report.shotsCompared,360);
console.log(JSON.stringify(report,null,2));
