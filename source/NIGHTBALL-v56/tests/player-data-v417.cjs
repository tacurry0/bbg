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
for(const name of ['values','bios','traits','records','splits','career','roster','effects','card']){
 const file='player-'+name+'-2026',pin=html.match(new RegExp(file+'[.]js[?]v=[0-9]+'))?.[0];
 assert(pin&&sw.includes(pin)&&html.indexOf(pin)>last,file+' load order or offline build');last=html.indexOf(pin);load(file);
}
assert(last<html.indexOf('./game.js?'));
for(const f of ['match-polish','derby','game','squad','match-intro','match-quality','play-feel','broadcast-visuals'])load(f);
const bio=NightBios26,values=NightValues26,fx=NightEffects26,traits=NightTraits26,roster=NightRoster26,card=NightCard26;
assert.equal(players.length,1741);
assert.deepEqual(Object.keys(byId).sort(),Object.keys(bio).sort());
const korean=players.filter(roster.korean),japanese=players.filter(roster.japanese);
assert.equal(korean.length,446);assert.equal(japanese.length,844);
for(const p of korean){
 assert.match(p.name,/^[ァ-ヿー]+・[ァ-ヿー]+$/u);
 assert.match(roster.lettering(p),/^[가-힣]+$/u);
 assert(card.search(p,roster.lettering(p)));
}
for(const p of japanese)assert.match(roster.lettering(p),/^[A-Z ]+$/);
assert.equal(roster.lettering(byId['npb-g-b1']),'OHSHIRO');
assert.equal(roster.lettering(byId['npb-a-b1']),'NAKAZAWA');
assert.equal(roster.lettering(byId['kbo-ht-b-52605']),'김도영');
assert.equal(byId['apbc-korea-reserve-bae-chanseung'].name,'ペ・チャンスン');
for(const p of players){
 if(!roster.korean(p)&&!roster.japanese(p)){
  assert.equal(p.name,old[p.id].name);
  assert.equal(roster.lettering(p),bio[p.id].back??old[p.id].name);
 }
 const names=card.rotation(p).map(t=>t.name);
 assert.equal(new Set(names).size,names.length);
 for(const [key] of bio[p.id].tags||[])assert(names.includes(traits.rules[key][0]));
 for(const e of [...NightHistorySkills.get(p),...traits.effects[p.id]||[]])assert(names.includes(traits.rules[e.abilityId][0]));
}
console.log('PASS: 446 Korean and 844 Japanese registrations, unchanged Taiwan and complete skill rotation lists');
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
assert.deepEqual(new Set(dir.scout('PLAY').map(r=>r.p.id)),new Set(players.filter(p=>NightHistorySkills.get(p).length||traits.effects[p.id]?.some(e=>e.mode==='PLAY')).map(p=>p.id)));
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
// Presentation must reflect actual decisions, with CPU information withheld until resolution.
{
 const trial=scenario('comets-b2','comets-p1');
 trial.plateAppearanceKey='first';
 trial.emit=(kind,data)=>{if(kind==='career-skill')card.note(trial,data);};
 fx.contact(trial,false,0);
 assert.match(card.skillHTML(trial.batter,trial),/この打席で発動/);
 assert(!card.skillHTML(trial.batter).includes('この打席で発動'));
 trial.plateAppearanceKey='second';
 assert(!card.skillHTML(trial.batter,trial).includes('この打席で発動'));
 trial.batter=byId['comets-b4'];
 fx.cpuBat(trial,.4,0);
 assert(!card.skillHTML(trial.batter,trial).includes('この打席で発動'));
 card.reveal(trial);
 assert(card.skillHTML(trial.batter,trial).includes('この打席で発動'));
 trial.plateAppearanceKey='third';trial.onlineGame=true;
 fx.cpuBat(trial,.4,0);card.reveal(trial);
 assert(!card.skillHTML(trial.batter,trial).includes('この打席で発動'));
}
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
// Re-run each observed assignment in isolation to catch dead or inverted effects.
{
 const history=NightHistorySkills, awards=history.entries, all=Object.values(awards).flat();
 const inPlay=players.filter(p=>history.get(p).length||effects[p.id]?.some(e=>e.mode==='PLAY'));
 assert.equal(inPlay.length,1003);
 assert.equal(inPlay.filter(p=>p.id.startsWith('npb-')).length,499);
 assert.equal(all.length,1887);
 assert.equal(all.filter(e=>e.years>=2).length,1666);
 assert.equal(all.filter(e=>e.abilityId.startsWith('X')).length,57);
 assert.equal(new Set(all.map(e=>e.abilityId)).size,23);
 for(const [id,list] of Object.entries(awards)){
  const player=byId[id],pitching=player.pos==='P',text=card.recordsHTML(player);
  assert.equal(new Set(list.map(e=>e.abilityId)).size,list.length);
  for(const e of list){
   const key=e.abilityId;
   assert(text.includes(e.evidence)&&card.search(player,traits.rules[key][0]));
   assert(e.level>=1&&e.level<=5&&e.amount!==0&&Number.isFinite(e.amount));
   if(e.years===1||e.evidence.includes('二軍'))assert.equal(e.level,1);
   const events=[];
   const trial={...scenario(),inning:key==='P06'?9:6,totalInnings:9,homeScore:2,awayScore:1,side:'away',
    batter:pitching?{id:'test-bat',hand:key==='X04'?'L':'R'}:player,
    pitcher:pitching?{...player,control:60}:{id:'test-arm',hand:key==='X01'?'L':'R'},
    strikes:2,balls:2,bases:[false,true,false],pitchFatigue:()=>.65,emit:(type,data)=>events.push([type,data])};
   trial.pitch.targetX=.82;
   const power=['T08','T03','P03','P05'].includes(key);
   const measure=g=>{
    if(e.stat==='control')return history.control(g,60,true)-60;
    if(e.stat==='exit')return history.impact(g,power,.9,20,false);
    if(['stealSuccess','running','sacrifice'].includes(e.stat))return history.bonus(g,player,key)*100;
    const s=history.swing(g,power);
    return e.unit==='ms'?(s?.window||0)*g.pitch.duration:((s?.x??1)-1)*100;
   };
   awards[id]=[e];
   try{
    assert(Math.abs(measure(trial)-e.amount)<1e-8,key+' '+id);
    for(const mode of ['onlineGame','mirror','replayView','startBlocked','paused','substitution','variety','derby'])
     assert.equal(measure({...trial,[mode]:true}),0,key+' '+mode);
    assert.equal(events.length,1);
    assert.equal(events[0][1].name,traits.rules[key][0]);
   }finally{awards[id]=list;}
  }
 }
 const split=scenario('npb-g-b1');split.pitcher={id:'test',hand:'R'};split.strikes=2;
 assert.equal(history.swing(split,false).window,9/850);
 split.pitcher.hand='L';assert(!history.swing(split,false));
 const clash=scenario('npb-h-b6','npb-g-p1');clash.balls=clash.strikes=2;clash.pitch.targetX=.88;
 const combined=history.swing(clash,false);
 assert.equal(combined.x,1.06); // T05 replaces T01
 assert.equal(combined.window,0); // T02 +2ms, P01 -2ms
 assert.equal(history.control(clash,clash.pitcher.control),clash.pitcher.control+3);
 const match=game();
 match.lineups.away[match.battingIndex.away]=byId['npb-t-b4'];
 match.pitchingStaff.home[match.homePitcherIndex]={...match.pitcher,id:'no-skill'};
 match.pitch={targetX:0,targetY:0,isStrike:true,speed:145,duration:850,id:'fast'};
 match.pitchBodyRisk=()=>0;match.batContact383=()=>null;
 const exit=()=>{
  let speed;match.startField=v=>{speed=v;};match.attempt({x:0,y:0},true,0,false);return speed;
 };
 const active=exit(), saved=awards[match.batter.id];
 delete awards[match.batter.id];
 try{assert(Math.abs(active-exit()-.9)<1e-7);}finally{awards[match.batter.id]=saved;}
 console.log('PASS: 1,887 evidence-linked career skill assignments, real power swing, non-stacking and mode guards');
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
