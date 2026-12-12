'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {loadEngine,mathRenderer}=require('./helpers/action-fixtures-v383.cjs');
const {recordVarietyReveal}=require('./helpers/variety-reveal-observer-v383.cjs');
loadEngine();vm.runInThisContext(fs.readFileSync('dist/variety.js','utf8'),{filename:'variety.js'});
(async()=>{
 const {r}=await mathRenderer(),{DerbyStadiumShow}=await import('../dist/stadium-fx.js');
 const g=new NightGame('match','standard',()=>{},{userHome:true,homeTeamId:'owls',awayTeamId:'foxes',innings:3,weather:'clear',park:'school-district-east',variety:{mode:'free',limit:99,bow:false,enabled:['all']}});
 g.onlineGame=true;g.beginHalf();assert.equal(g.phase,'variety-window');assert(g.varietyUse('home','all',{}));
 assert.equal(g.varietyFieldPositions.length,25);const w=g.variety.window,start=w.revealUntil-w.revealDuration;
 assert.equal(w.revealDuration,2400,'existing card duration remains unchanged');
 const fx=new DerbyStadiumShow(r),records=[];let observed,legacy;
 for(const age of [0,300,1200,2199,2200,2300,2400,2500]){
  g.phaseTime=start+age;const before=JSON.stringify(g.snapshot());fx.update(g);
  assert.equal(JSON.stringify(g.snapshot()),before,'the actual presentation update does not change official state');
  const sample={n:g.varietyFieldPositions.length,pyro:fx.kind,visible:fx.group.visible,phaseTime:g.phaseTime,age,duration:w.revealDuration,window:w.id,serial:g.variety.last.serial};
  records.push(sample);observed=recordVarietyReveal(observed,sample);
  // This is the old browser's real capture predicate: it also accepted the
  // legitimate hidden tail of the reveal and overwrote its previous evidence.
  if(g.phaseTime<w.revealUntil)legacy=sample;
  assert.equal(sample.visible,age<2200,'actual fireworks boundary at '+age+' ms');
 }
 assert.equal(legacy.age,2300);assert.equal(legacy.visible,false);
 assert.throws(()=>assert(legacy.visible),'the old assertion fails after a valid visible frame has already rendered');
 assert.equal(observed.visible.visible,true);assert.equal(observed.visible.age,0);
 assert.equal(observed.expired.visible,false);assert.equal(observed.expired.age,2400);
 assert.equal(observed.latest.age,2500);assert.equal(observed.frames.length,8);
 const first=observed.visible;
 for(let i=0;i<30;i++)observed=recordVarietyReveal(observed,{...records.at(-1),age:2501+i});
 assert.equal(observed.visible,first);assert.equal(observed.frames.length,24,'diagnostic recording stays bounded');
 // No success is inferred if a card never rendered visibly, nor borrowed
 // from an earlier use of the card in the same or a different window.
 for(const change of [{serial:g.variety.last.serial+1},{window:w.id+1}]){
  const next=recordVarietyReveal(observed,{...records.at(-1),...change});
  assert.equal(next.visible,null);assert.equal(next.frames.length,1);
 }
 for(const missing of [{visible:false},{n:24},{pyro:'variety-solo'},{age:2400},{age:-1},{age:NaN},{duration:Infinity}]){
  const next=recordVarietyReveal(null,{...records[1],...missing});assert.equal(next.visible,null);
 }
 global.nightSettings={reduceMotion:true};g.phaseTime=start+300;fx.update(g);assert.equal(fx.group.visible,false);delete global.nightSettings;
 console.log('PASS v383 Variety reveal: actual 25-player card + DerbyStadiumShow at 8 ages; 2199 ms visible / 2200 ms hidden / 2400 ms reveal end; old overwrite assertion reproduced; event-scoped first-visible evidence, expiration, missing-visibility failures, bounded diagnostics and official snapshot unchanged.');
 console.log(JSON.stringify({legacy,visible:observed.visible,expired:observed.expired,records}));
})().catch(error=>{console.error(error);process.exitCode=1;});
