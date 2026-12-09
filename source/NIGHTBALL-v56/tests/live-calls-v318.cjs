const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
for(const name of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','game','match-polish','play-feel'])vm.runInThisContext(read(name+'.js'),{filename:name+'.js'});
const make=(opts={})=>{const events=[],g=new NightGame('match','standard',(type,data)=>events.push({type,data}),{userHome:true,innings:3,manualRunning:false,conditionSeed:'v318',...opts});g.half='bottom';return {g,events};};
const voice=events=>events.filter(e=>e.type==='sound'&&e.data==='strike').length;
const calls=events=>events.filter(e=>e.type==='play-call'&&e.data.catchLabel);
const results=events=>events.filter(e=>e.type==='message');
const original=Math.random;
Math.random=()=>.5;
function pitch({strikes=0,x=0,roll=.5,defending=false,opts={},abs=2,cpuAbs=0}={}){
 const {g,events}=make(opts);g.half=defending?'top':'bottom';g.strikes=strikes;g.absRemaining=abs;g.absCpuRemaining=cpuAbs;
 g.createPitch(NightGame.TYPES[0],{x,y:0});g.pitch.delivered=true;g.setPhase('pitch');
 Math.random=()=>roll;g.take();Math.random=()=>.5;
 return {g,events};
}
try{
 for(const opts of [{},{realBoard:true},{variety:{}},{onlineMatch:true,remoteSide:'away'}]){
  const {g,events}=pitch({opts,strikes:1});
  assert.equal(g.phase,'abs-call');assert.equal(g.strikes,1,'initial call does not commit the count');
  assert.equal(voice(events),1,'voice at ABS opening');assert.equal(events.filter(e=>e.type==='sound'&&e.data==='catch').length,1);
  g.resolveAbsCall(false);
  assert.equal(g.strikes,2);assert.equal(voice(events),1,'no replay at timeout');
 }
 {
  const {g,events}=pitch({strikes:2});
  assert.equal(g.phase,'abs-call');assert.equal(voice(events),0);
  g.resolveAbsCall(false);assert.equal(g.outs,1);assert.equal(voice(events),0);assert(events.some(e=>e.type==='sound'&&e.data==='strikeout'));
 }
 {
  const {g,events}=pitch({x:1.08,roll:0});
  assert(g.absCall.umpireStrike&&!g.absCall.strike);assert.equal(voice(events),1);
  assert(g.requestAbsChallenge());g.resolveAbsCall(true);assert.equal(g.balls,1);assert.equal(g.strikes,0);assert.equal(voice(events),1);
 }
 for(const strikes of [0,2]){
  const {g,events}=pitch({strikes,x:1.04,roll:.99,defending:true});
  assert(!g.absCall.umpireStrike&&g.absCall.strike);assert.equal(voice(events),0);
  assert(g.requestAbsChallenge());g.phaseTime=NightGame.ABS_TIMING.reviewReveal-50;g.update(50);
  assert.equal(voice(events),strikes===2?0:1,'changed call at reveal');
  g.update(50);g.resolveAbsCall(true);assert.equal(voice(events),strikes===2?0:1);
 }
 {
  const {g,events}=pitch({abs:0});assert.equal(g.phase,'result');assert.equal(g.strikes,1);assert.equal(voice(events),1);
  g.createPitch(NightGame.TYPES[0],{x:0,y:0});g.strike(true);assert.equal(voice(events),2,'each new non-K pitch voices once');
 }
 {
  const {g,events}=pitch({strikes:1});const saved=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),(type,data)=>events.push({type,data}));
  saved.resolveAbsCall(false);assert.equal(voice(events),1,'the flag survives saving the pending ABS call');
 }
 function caught({opts={},outs=0,mask=1,angle=49,late=false}={}){
  const {g,events}=make(opts);g.outs=outs;
  g.bases=[0,1,2].map(i=>!!(mask&(1<<i)));g.baseIds=g.bases.map((b,i)=>b?g.lineups.home[5+i].id:null);
  g.basePitcherIds=g.bases.map(b=>b?g.pitcher.id:null);
  if(late){g.inning=g.totalInnings;g.awayScore=4;}
  g.startField(40,angle,0,false);const f=g.field,cf=f.fielders[7];cf.x=0;cf.y=115;cf.arm=18;
  g.secureManualBall(7,true);
  assert.equal(g.phase,'field');assert(!f.resolved);assert.equal(g.outs,outs+1);assert.equal(calls(events).length,1);
  assert(!results(events).some(e=>e.data.en==='FLY OUT'||e.data.en==='LINE OUT'),'no premature final log');
  return {g,events,f};
 }
 for(const opts of [{},{variety:{}},{onlineMatch:true,remoteSide:'away'}]){
  const {g,events,f}=caught({opts});
  assert.equal(calls(events)[0].data.catchLabel,'FLY OUT');
  let relayed=false;
  for(let i=0;i<2500&&!f.resolved;i++){g.updateField(.01);relayed||=!!f.throw;}
  assert(relayed,'live return throw still proceeds');assert(f.resolved,'play eventually ends');
  const final=results(events).at(-1).data;
  assert.equal(final.en,'FLY OUT');assert.equal(final.catchPresented,true);assert.equal(g.outs,1);assert.equal(g.batterStats().pa,1);
  assert.equal(calls(events).length,1);assert.equal(events.filter(e=>e.type==='sound'&&e.data==='out').length,1);
 }
 {
  const {g,events}=caught({angle:17,mask:0});assert.equal(calls(events)[0].data.catchLabel,'LINE OUT');
  g.finishManualPlay();assert.equal(results(events).at(-1).data.en,'LINE OUT');
 }
 for(const outs of [0,1,2]){
  const {g,events}=caught({late:true,outs,mask:1});
  const notice=calls(events)[0].data;
  assert.equal(notice.lastCount?.remaining,outs===2?undefined:2-outs);
  g.finishManualPlay();assert.equal(g.outs,outs+1);assert.equal(results(events).at(-1).data.catchPresented,true);
 }
 {
  const {g,events,f}=caught({outs:1,mask:4,late:true});
  for(let i=0;i<2500&&!f.resolved;i++)g.updateField(.01);
  assert(f.resolved);assert.equal(g.homeScore,1);assert.equal(g.hit.kind,'sacrificefly');
  assert.equal(g.batterStats().sf,1);assert.equal(g.batterStats().rbi,1);
  assert.equal(results(events).at(-1).data.en,'SACRIFICE FLY');assert(!results(events).at(-1).data.catchPresented);
 }
 {
  const {g,events,f}=caught({mask:1,late:true});
  g.manualOut(f.runners.find(r=>!r.batter),'appeal',1);g.finishManualPlay();
  assert.equal(g.outs,2);const final=results(events).at(-1).data;
  assert.equal(final.en,'DOUBLE PLAY');assert(!final.catchPresented);assert.equal(final.lastCount.remaining,1);
 }
 {
  const {g,events}=make();g.startField(40,49,0,false);Math.random=()=>0;
  assert(g.dropFly(7));Math.random=()=>.5;assert.equal(g.outs,0);assert.equal(calls(events).length,0);
 }
 {
  const {g,events}=make();g.startField(40,49,1,true);g.field.foul=true;g.finishBall('flyout');
  assert.equal(g.outs,1);assert.equal(results(events).at(-1).data.en,'FLY OUT');assert.equal(calls(events).length,0);
 }
}finally{Math.random=original;}

const app=read('app.js'),get=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
new Function(`
 const els={},speech=[],sent=[],digits=Array.from({length:4},()=>({textContent:''}));
 const make=()=>({hidden:true,dataset:{},style:{setProperty(k,v){this[k]=v}},className:'',get classList(){return {contains:c=>this.className.split(' ').includes(c),remove:c=>{this.className=this.className.split(' ').filter(x=>x!==c).join(' ')},add:c=>{this.className+=' '+c}}},querySelector(k){return this[k]??=make()},querySelectorAll(){return digits},replaceChildren(){},append(){},setAttribute(k,v){this[k]=v},offsetWidth:100});
 const $=id=>els[id]??=make(),document={createElement:make},review={playback:false};
 let game={phase:'field',inning:3,half:'bottom',batter:{name:'B'},outs:1,homeScore:0,awayScore:4};
 const online={role:'host',session:{open:true,send:d=>sent.push(d)}};
 const playFeedback={resultTime:0,callTime:0,scoreTime:0,baseVerdicts:[],catchLabel:null};
 const matchMedia=()=>({matches:true}),reduceAbsMotion={matches:true},djAllowed=()=>false,speakPlay=d=>speech.push(d);
 const assert=(condition,message)=>{if(!condition)throw Error(message)};
 `+get('const RESULT_NON_RESULTS=',' function updateHalfBreak(')+get('function tickPlayFeedback(dt){',' const ABS_LANG=')+`
 const event={verdict:'out',base:null,catchLabel:'FLY OUT'};
 onEvent('play-call',event);
 assert($('umpire-call').innerHTML.includes('FLY OUT')&&$('umpire-call').hidden===false&&playFeedback.callTime===1500,'live fly-out panel immediately');
 assert(sent.at(-1).t==='play-call'&&sent.at(-1).d===event,'existing online event relays catch');
 onEvent('play-call',event);assert(speech.length===1,'catch duplicate suppressed');
 assert(playFeedback.baseVerdicts.length===0,'catch not a base verdict');
 tickPlayFeedback(1500);assert($('umpire-call').hidden,'live panel times out during play');
 onEvent('message',{en:'FLY OUT',kind:'out',catchPresented:true});
 assert(speech.length===1&&!$('stage-message').classList.contains('show'),'same final out is not displayed or spoken twice');
 onEvent('clear');assert(playFeedback.catchLabel===null,'reset on next play');
 const lastCount={remaining:2,key:'3/bottom/3/1',side:'home'};
 onEvent('play-call',{...event,lastCount});
 assert(!$('last-count-fx').hidden&&$('umpire-call').hidden,'LAST immediately replaces FLY OUT');
 game.phase='result';game.homeScore=1;
 onEvent('message',{en:'SACRIFICE FLY',ja:'タッチアップで生還',kind:'out',lastCount});
 assert($('message-en').textContent==='SACRIFICE FLY','new sacrifice result not suppressed by prior LAST');
 assert(playFeedback.resultTime>=1500,'sacrifice remains readable after LAST');
 onEvent('clear');game.outs=2;
 onEvent('message',{en:'LINE OUT',kind:'out',catchPresented:true});
 assert($('message-en').textContent==='LINE OUT'&&$('stage-message').classList.contains('show'),'restored play gets final notice if early event was missed');
 `)();
console.log('PASS v318: ABS first call, overturn, K exclusion, save dedup, live relay catches, liner/foul/drop/tag-up/double play, LAST and host relay/UI dedup.');
