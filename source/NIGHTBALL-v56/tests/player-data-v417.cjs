'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../dist');
const read=file=>fs.readFileSync(path.join(dist,file),'utf8');
const load=file=>vm.runInThisContext(read(file+'.js'),{filename:file+'.js'});
const html=read('index.html'),sw=read('sw.js'),app=read('app.js');
Object.assign(globalThis,{window:globalThis,localStorage:{getItem:()=>null,setItem(){},removeItem(){}},matchMedia:()=>({matches:false}),dispatchEvent(){},CustomEvent:class{}});
const files=['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','studio-ug-reference','custom-teams','apbc-candidates','apbc-tournament','matchup-data'];
files.forEach(load);
const teams=[...NightTeams.all,...NightTeams.npb,...NightTeams.kbo,...NightTeams.international];
const players=teams.flatMap(t=>[...t.batters,...t.pitchers,...(t.reserveBatters||[]),...(t.reservePitchers||[]),...(NightAPBCCandidates[t.id]||[])]);
const byId=Object.fromEntries(players.map(p=>[p.id,p])),old=structuredClone(byId);
let last=html.indexOf('matchup-data.js?');
for(const name of ['values','bios','traits','records','roster','effects','card']){
 const file='player-'+name+'-2026',pin=html.match(new RegExp(file+'[.]js[?]v=[0-9]+'))?.[0];
 assert(pin&&sw.includes(pin)&&html.indexOf(pin)>last,file+' load order or offline build');last=html.indexOf(pin);load(file);
}
assert(last<html.indexOf('./game.js?'));
for(const f of ['match-polish','derby','game','squad','match-intro','match-quality','play-feel','broadcast-visuals'])load(f);
const bio=NightBios26,values=NightValues26,fx=NightEffects26,traits=NightTraits26,roster=NightRoster26,card=NightCard26;
assert.equal(players.length,1741);
assert.deepEqual(Object.keys(byId).sort(),Object.keys(bio).sort());
const allTags=Object.values(bio).flatMap(b=>b.tags||[]);
assert.equal(allTags.length,719);
assert.equal(Object.values(bio).filter(b=>b.back==='').length,64);
assert.equal(Object.values(bio).filter(b=>b.back).length,86);
assert.equal(Object.values(values).filter(b=>b.no!=null).length,357);
assert.equal(Object.values(values).filter(b=>b.portrait?.skin!=null).length,16);
assert.equal(Object.values(values).filter(b=>b.battingForm).length,22);
assert.equal(Object.values(values).filter(b=>b.pitchingForm).length,43);
assert.equal(Object.keys(traits.models).length,281);
assert.equal(Object.values(traits.models).flatMap(m=>Object.keys(m)).length,1459);
let points=0;
for(const p of players){
 const id=p.id,v=values[id]||{},b=bio[id],prev=old[id];
 assert.equal(p.no==null?null:p.no,String(v.no??prev.no??'')||null,id);
 if(b.throws)assert.equal(p.throwHand,b.throws,id);
 if(p.pos==='P'?b.throws:b.bats)assert.equal(p.hand,p.pos==='P'?b.throws:b.bats,id);
 for(const [k,val] of Object.entries(v)){
  if(typeof val!=='object')assert.equal(p[k],val,id+'/'+k);
  else if(k!=='pitchDetails')for(const key of Object.keys(val))assert.deepEqual(p[k][key],val[key],id+'/'+key);
 }
 if(p.pos==='P'){
  assert.deepEqual(p.pitches,prev.pitches);
  for(const [key,d] of Object.entries(v.pitchDetails||{})){
   points++;assert(p.pitches.includes(key));
   for(const [k,val] of Object.entries(d))assert.deepEqual(p.pitchDetails[key][k],val,id+'/'+key+'/'+k);
   assert(Number.isFinite(NightGame.pitchSpec(p,key).speed));
  }
  if(v.pitchingForm)for(const hand of ['L','R'])for(const set of [true,false]){
   const delivery=NightGame.delivery({...p,hand},set);
   assert.equal(delivery.form,v.pitchingForm);
   const end=NightGame.prototype.pitchAt.call({pitcher:p,pitch:{...delivery,id:'slider',targetX:.21,targetY:-.17,bx:.4,by:.5}},1);
   assert(Math.abs(end.x-.21)<1e-8&&Math.abs(end.y+.17)<1e-8);
  }
 }else if(v.battingForm)assert.equal(NightGame.battingForm(p),v.battingForm);
}
assert.equal(points,1197);
const corrected=players.find(p=>p.name==='江坤宇'&&!p.competition);
assert.deepEqual([corrected.stats.h,corrected.stats.ab],[97,343]);
const o=byId['npb-g-b1'];
assert.equal(roster.history(o,'batting').filter(row=>row[0]==='NPB'&&row[1]===2026).length,1);
assert(card.search(o,'オオシロ')&&card.search(o,'ohshiro takumi'));
assert(card.bioHTML(o).includes('187 cm')&&card.recordsHTML(o).includes('通算'));
for(const no of ['0','00']){
 const p=players.find(x=>x.no===no);assert(p&&card.search(p,no));assert(!card.search(p,no==='0'?'00':'0'));
}
const slice=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
const uiHarness=new Function('document',`
 let html='',modalKind='',content={scrollTop:0},game=null;
 const $=()=>content,modal=(h,k)=>{html=h;modalKind=k},modalTitle=(_,t)=>t,clubBadge=id=>id;
 ${slice(' const uiEscape=', '\n')}
 ${slice(' const pitchRole=', '\n')}
 ${slice(' const descriptions=',' function seasonGraphHTML')}
 ${slice(' const directoryGroups=',' function rosterModal')}
 return {list(t,q=''){directoryQuery=q;directoryRoster(t.id);return directoryPlayers(t)},detail(id){directoryPlayer(id);return html},query(){return html},
  scout(filter,q=''){scoutFilter=filter;directoryQuery=q;directoryRoster(scoutBook.id);return filteredDirectory(scoutBook)}}
`);
globalThis.document={querySelector(){return null}};
const dir=uiHarness(document);
let count=0;
for(const t of teams){
 const rows=dir.list(t);
 assert(dir.query().includes('data-directory-player='));
 for(const {p} of rows){
  const rendered=dir.detail(p.id);count++;
  assert(rendered.includes('ability-hero')&&!/NaN|undefined|\[object Object\]/.test(rendered),'card '+p.id);
  if(p.pos==='P')assert(rendered.includes('repertoire-card'));
  for(const e of traits.effects[p.id]||[])assert(rendered.includes(traits.rules[e.abilityId][0]));
 }
}
assert.equal(count,1741);
dir.list(NightTeams.get('npb-g'),'おおしろ');assert(dir.query().includes('npb-g-b1'));
assert.equal(dir.scout('PLAY').length,69);
assert.equal(dir.scout('CPU').length,196);
assert.equal(dir.scout('TAG').length,471);
for(const key of Object.keys(traits.rules)){
 const results=dir.scout(key);
 assert(results.length&&results.every(r=>r.entries.some(e=>e[0]===key)));
 assert(dir.query().includes(traits.rules[key][0]));
 assert(dir.detail(results[0].p.id).includes(results[0].source.name));
}
assert(dir.scout('A02','曾子祐').some(r=>r.p.id==='comets-b2'));
console.log('PASS: 1,741 player detail pages, 1,197 pitch changes, 172 release/plate checks and offline data order');
function witnessSuite(folder){
 const rows=file=>fs.readFileSync(path.join(folder,file+'.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
 function one(id,c){
  const g={regularPlay:true,qualityMatch:true,batter:{id},pitcher:{id,control:74},battingHand:c.batterSide,
   pitch:{id:c.pitchId,speed:c.pitchSpeedKmh,duration:1000,targetX:c.zoneBoundary?.99:0,targetY:(c.height==='high'?-1:1)*(c.outside?1.15:.65),isStrike:!c.outside},
   balls:c.balls||0,strikes:c.strikes||0,bases:[!!c.runnerOnFirst,!!c.runnerOnSecond,false],atBatPitches:[]};
  if(c.previousSamePA)g.atBatPitches=[{pitcherId:id,batterId:id,speed:c.previousSpeedKmh,id:c.previousPitchId}];
  return g;
 }
 const close=(v,ref,id)=>assert(Math.abs(v-ref)<1e-8,id+' got '+v+' expected '+ref);
 function checkWeights(g,before,after,id){
  const w=Object.entries(before.pitchWeights).map(([id,weight])=>({type:{id},weight}));
  for(const row of fx.weights(g,w,[]))close(row.weight,after.pitchWeights[row.type.id],id);
 }
 let count=0;
 for(const {gameId:id,abilityId:key,before,after,trigger:c} of rows('effect-test-witnesses')){
  const original=traits.effects[id],e=original.find(x=>x.abilityId===key);
  traits.effects[id]=[e,e]; // a duplicate of the same trait must count only once
  const g=one(id,{...c,previousSamePA:['I11','I12','G16','B02'].includes(key)});
  const b=before[e.stat],t=fx.contact(g,false,key==='B08'?-.1:.1),plan=fx.cpuBat(g,b,Math.max(Math.abs(g.pitch.targetX),Math.abs(g.pitch.targetY)));
  if(e.stat==='pitchWeight')checkWeights(g,before,after,id+' '+key);
  else{
   const observed=({
    control:fx.control(g),swingProbability:plan.swing,pullIntentProbability:b+plan.pull,groundIntentProbability:b+plan.ground,
    lateAllowanceMs:b+t?.window*1000,timingWindowMs:b+t?.window*1000,earlyAllowanceMs:b+t?.window*1000,
    timingErrorWidth:b*plan.spread,stealAttemptProbability:fx.steal(g,g.batter,1,b),
    verticalContactWidth:b*t?.y,horizontalContactWidth:b*t?.x,sweetSpotWidth:b*t?.x,foulConversionProbability:b+t?.cut,
    strikeAimProbability:fx.pitchAim(g,b,false),outsideAimProbability:fx.pitchAim(g,b,true)
   })[e.stat];
   close(observed,after[e.stat],id+' '+key);
  }
  traits.effects[id]=original;count++;
 }
 assert.equal(count,335);
 let states=0;
 for(const {gameId:id,state,before,after} of rows('cpu-state-tests')){
  const original=traits.effects[id],all=traits.models[id];
  delete traits.effects[id];traits.models[id]={[state]:all[state]};
  const g=one(id,{outside:state.endsWith('outZone'),balls:state.startsWith('threeBalls')||state.includes('fullCount')?3:0,
   strikes:state.startsWith('twoStrikes')?2:state.includes('afterFirst')?1:0,batterSide:state.slice(-1),runnerOnFirst:state==='runnerAtPAStart'});
  if(before.pitchWeights)checkWeights(g,before,after,id+' '+state);
  else close(fx.cpuBat(g,before.swingProbability,1).swing,after.swingProbability,id+' '+state);
  if(original)traits.effects[id]=original;traits.models[id]=all;states++;
 }
 assert.equal(states,1459);console.log('PASS: '+count+' individual effect witnesses and '+states+' independent CPU state witnesses');
}
if(process.env.BBG_ROUND2_DATA)witnessSuite(process.env.BBG_ROUND2_DATA);
// These regressions run without the source archive, including in public CI.
const {effects}=traits;
assert.equal(Object.values(effects).flat().filter(e=>e.mode==='PLAY').length,79);
assert.equal(Object.values(effects).flat().filter(e=>e.mode==='CPU').length,256);
const total=w=>w.reduce((n,row)=>n+row.weight,0);
const scenario=(batter='comets-b4',pitcher='comets-p1')=>({
 regularPlay:true,qualityMatch:true,batter:byId[batter],pitcher:byId[pitcher],battingHand:'R',bases:[false,false,false],
 balls:0,strikes:0,atBatPitches:[],pitch:{id:'fast',speed:151,isStrike:true,targetX:0,targetY:0,duration:850}
});
const g=scenario();
const unchanged=JSON.stringify(g);
assert(fx.cpuBat(g,.4,0).swing>.4);
assert.equal(fx.cpuBat(g,.4,1.05).swing,.4);
for(const key of ['paused','mirror','onlineGame','remoteSide','remotePitching','remoteBatter','replayView','substitution','bunt','steal']){
 assert.equal(fx.cpuBat({...g,[key]:true},.4,0).swing,.4,key);
}
assert.equal(fx.cpuBat({...g,pitchBodyRisk:()=>.3},.4,0).swing,.4);
assert.equal(fx.cpuBat({...g,qualityMatch:false},.4,0).swing,.4);
assert.equal(fx.cpuBat({...g,balls:1},.4,0).swing,.4);
assert.equal(fx.cpuBat({...g,pitch:{...g.pitch,isStrike:false,targetY:1.2}},.4,1.2).swing,.4);
assert.equal(fx.cpuBat(g,.4,1.7).swing,.4);
assert.equal(JSON.stringify(g),unchanged);
assert.equal(fx.control(g),g.pitcher.control);
assert(fx.control({...g,balls:3})>g.pitcher.control);
const risp=scenario('comets-b4','npb-m-p7');
risp.bases[1]=true;assert(fx.control(risp)>risp.pitcher.control);
const contact=scenario('comets-b2');
assert(fx.contact(contact,false,0).x>1);
assert(!fx.contact(contact,true,0));
contact.pitch.targetX=1.02;
assert.equal(fx.contact(contact,false,0).x,1+effects[contact.batter.id].find(e=>e.abilityId==='A05').amount/100);
assert(!fx.contact({...contact,onlineGame:true},false,0));
const change=scenario('kbo-lg-b-68106','mariners-p3');
change.atBatPitches=[{speed:136,id:'change',pitcherId:change.pitcher.id,batterId:change.batter.id}];
assert(fx.contact(change,false,-.12).window>0);assert(fx.cpuBat(change,.3,.5).spread>1);
for(const item of [{speed:137},{pitcherId:'reliever'},{batterId:'pinch'}]){
 const wrong={...change,atBatPitches:[{...change.atBatPitches[0],...item}]};
 assert(!fx.contact(wrong,false,-.12)?.window);assert.equal(fx.cpuBat(wrong,.3,.5).spread,1);
}
const runner=byId.f1,run={...g,bases:[true,false,false]};
assert(fx.steal(run,runner,1,.1)>.1);
assert.equal(fx.steal(run,runner,2,.1),.1);assert.equal(fx.steal(run,runner,1,0),0);
assert.equal(fx.steal({...run,bases:[true,true,false]},runner,1,.1),.1);
for(const [id,entries] of Object.entries(effects)){
 for(const e of entries.filter(x=>x.stat==='pitchWeight')){
  const plan=scenario('comets-b4',id),rows=plan.pitcher.pitches.map(id=>({type:{id},weight:1}));
  if(e.abilityId==='I10')plan.strikes=2;
  if(['I11','I12'].includes(e.abilityId))plan.atBatPitches.push({pitcherId:id,batterId:plan.batter.id,id:rows[0].type.id});
  const after=fx.weights(plan,rows,plan.atBatPitches);
  assert(Math.abs(total(rows)-total(after))<1e-8&&rows.every(row=>row.weight===1));
  assert(after.every((r,i)=>r.type===rows[i].type&&r.weight>=0&&Math.abs(r.weight-1)/total(rows)<=.0800001));
  assert.deepEqual(fx.weights({...plan,onlineGame:true},rows,[]),rows);
 }
}
const relief=Object.entries(bio).find(([,b])=>b.tags?.some(([id])=>id==='K18'))[0];
assert(fx.preference(g,byId[relief],'CP')>0);
assert.equal(fx.preference({...g,onlineGame:true},byId[relief],'CP'),0);
assert.equal(byId[relief].control,values[relief]?.control??old[relief].control);
function game(){
 const instance=new NightGame('match','standard',()=>{},{qualityMatch:true,homeTeamId:'npb-g',awayTeamId:'comets',userHome:true,innings:3,conditionSeed:'v417'});
 instance.startBlocked=false;instance.phase='aim';instance.gameDraw=()=>.5;
 return instance;
}
// Use the engine's real swing draw, with the same RNG stream at either side of an ability threshold.
function offer(active){
 const match=game();
 match.battingIndex.away=match.lineups.away.findIndex(p=>p.id==='comets-b4');
 assert.equal(match.batter.id,'comets-b4');
 match.qualityMatchEnabled=active;
 let draws=0;
 match.gameDraw=()=>{draws++;return .31;};
 const initial=NightGame.cpuSwingOdds;
 try{
  NightGame.cpuSwingOdds=()=>.3;
  match.createPitch(NightGame.TYPES[0],{x:0,y:0});
 }finally{NightGame.cpuSwingOdds=initial;}
 return {swing:match.pitch.cpuSwing,draws};
}
const on=offer(true),off=offer(false);
assert(on.swing&&!off.swing&&on.draws===off.draws);
const manual=game();manual.half='bottom';
manual.createPitch(NightGame.TYPES[0],{x:0,y:0});
assert.equal(manual.pitch.cpuSwing,undefined);
console.log('PASS: offline triggers, CPU swing threshold, protected states, timing, pitch weights, role-only selection and unchanged draws');

(async()=>{
 const styles=await import('../dist/pack-player-styles.js');
 const motion=await import('../dist/match-motion.js');
 const {selectPortrait}=await import('../dist/human-portraits.js');
 for(const p of players){
  const view=styles.playerView({regularPlay:true,qualityMatch:true},null,p);
  assert(view.style04,p.id);
  const portrait=selectPortrait(view);
  for(const [k,v] of Object.entries(values[p.id]?.portrait||{}))assert.equal(portrait[k],v,p.id+'/'+k);
  for(const [k,v] of Object.entries(values[p.id]?.equipment||{}))assert.equal(view.equipment[k],v,p.id+'/'+k);
  if(values[p.id]?.motionIds?.bat){
   const actor={profileId:p.id};motion.bindMotion(actor,view);
   assert.equal(motion.chooseMotion(actor,'bat',NightGame.battingForm(p)).id,values[p.id].motionIds.bat);
  }
 }
 console.log('PASS: portraits, equipment and assigned swing tracks for all player slots');
})().catch(error=>{console.error(error);process.exitCode=1});
