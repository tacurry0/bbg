const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
global.window=global;
const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8');
for(const name of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','game','match-presets'])vm.runInThisContext(read(name+'.js'),{filename:name+'.js'});
const options={userHome:true,innings:3,weather:'clear',conditionSeed:'v317'};
const make=(opts={})=>{const events=[],game=new NightGame('match','standard',(type,data)=>events.push({type,data}),{...options,...opts});return {game,events};};
for(const special of [{},{realBoard:true},{variety:{}}])for(const half of ['top','bottom']){
 const {game:g,events}=make(special);g.inning=3;g.half=half;g.homeScore=half==='top'?4:0;g.awayScore=half==='top'?0:4;
 g.setPhase('aim');assert.equal(g.lastOutState().remaining,3);
 assert(g.maybeBroadcastCut());assert.equal(g.broadcastCut.kind,'last');assert.equal(g.broadcastCut.remaining,3);assert.equal(g.phase,'cinematic');
 g.endBroadcastCut();assert(!g.maybeBroadcastCut(),'start once');
 g.addOut();g.message('OUT','アウト','','out');assert.equal(events.at(-1).data.lastCount.remaining,2);
 g.strikes=2;g.strike(true);let msg=events.filter(e=>e.type==='message').at(-1).data;assert.equal(msg.en,'STRIKEOUT');assert.equal(msg.lastCount.remaining,1);
 assert(!g.maybeBroadcastCut(),'LAST K does not trigger a second full K cut');
 g.addOut();g.message('OUT','アウト','','out');assert.equal(events.at(-1).data.lastCount,undefined,'no LAST 0');
 g.outs=0;g.outsNeeded=4;assert.equal(g.lastOutState().remaining,4);g.outs=2;assert.equal(g.lastOutState().remaining,2);
 g.homeScore=g.awayScore;assert.equal(g.lastOutState(),null);
 g.inning=2;g.homeScore=0;g.awayScore=5;assert.equal(g.lastOutState(),null);
}
{
 const {game:g,events}=make();g.half='bottom';g.inning=3;g.homeScore=0;g.awayScore=2;g.outs=0;g.strikes=0;g.strike(false);
 assert(events.some(e=>e.type==='sound'&&e.data==='strike'));events.length=0;g.strike(true);
 assert(events.some(e=>e.type==='sound'&&e.data==='strike'));events.length=0;g.strike(true);
 assert(events.some(e=>e.type==='sound'&&e.data==='strikeout'));assert(!events.some(e=>e.type==='sound'&&e.data==='strike'));
}
{
 const {game:g}=make();g.half='bottom';g.batStylePause=true;g.prepare();assert.equal(g.phase,'aim');assert(g._batStyleReady);g.power=true;
 for(let k=0;k<17;k++)g.update(50);assert.equal(g.phase,'aim');g.update(50);assert.equal(g.phase,'windup');assert(g.power);
}
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const original=Math.random;
function probe(level,opts={}){
 let aimError=0,timingError=0,swings=0,contacts=0,strikeSwing=0,chases=0;
 for(let n=0;n<250;n++){
  Math.random=rng(n+1);const {game:g}=make({cpuLevel:level,...opts});
  g.half='top';g.strikes=n%3;const isStrike=n%4!==0,target={x:isStrike?.48:1.28,y:.4};
  g.createPitch(NightGame.TYPES[0],target);const p=g.pitch;
  aimError+=Math.hypot(p.cpuAim.x-target.x,p.cpuAim.y-target.y);timingError+=Math.abs(p.cpuTime-1);
  if(p.cpuSwing){swings++;if(isStrike)strikeSwing++;else chases++;g.cpuBat();if(g.phase==='field')contacts++;}
 }
 return {aimError:aimError/250,timingError:timingError/250,swings,contacts,strikeSwing,chases};
}
try{
 const results=['easy','normal','strong','expert','elite'].map(level=>[level,probe(level)]);
 console.log('CPU samples:',results);
 for(let n=1;n<results.length;n++){
  const a=results[n-1][1],b=results[n][1];assert(b.aimError<a.aimError&&b.timingError<a.timingError,'strictly improving control');
  assert(b.contacts>=a.contacts&&b.chases<=a.chases,'better contact and selection');
 }
 assert(results[2][1].contacts>results[0][1].contacts+15);
 const {game:g}=make({cpuLevel:'elite',customDifficulty:{bat:-10,field:10}});
 assert.equal(g.cpuSkill('bat','away'),.6);assert.equal(g.cpuSkill('field','away'),1.25);assert.equal(g.cpuSkill('pitch','home'),null);
 const save=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});assert.equal(save.cpuLevel,'elite');assert.equal(save.cpuSkill('bat','away'),.6);
 for(const opts of [{onlineMatch:true,remoteSide:'away'},{realBoard:true,boardLocal:true}])assert.equal(make({cpuLevel:'elite',...opts}).game.cpuLevel,null);
 const legacy=make().game;assert.equal(legacy.cpuLevel,null);
}finally{Math.random=original;}
assert.equal(NightMatchPresets.cleanValues({cpuLevel:'elite'}).cpuLevel,'elite');
assert(!Object.hasOwn(NightMatchPresets.cleanValues({}),'cpuLevel'),'old presets do not reset current CPU strength');
const app=read('app.js'),style=read('match-ui.css'),html=read('index.html');
assert(app.includes("kDelay=k?Math.round(1370/2):0")&&app.includes("queueLastCount(data.lastCount,kDelay)"));
assert(app.includes("styleLocked=def||g.phase!=='aim'")&&app.includes("game.batStylePause=true"));
assert(style.includes('tbody th:first-child{color:#164d79'));
assert(html.includes('id="last-count-fx"')&&html.includes('data-last-number'));
assert(read('sw.js').includes('./assets/audio/strike-call.mp3'));
console.log('PASS v317: LAST 3/2/1, trailing side/variants, no LAST 0, strike-only voice, pre-pitch style pause, five distinct CPU levels, isolation and save/preset compatibility.');
// Exercise the actual app animation scheduler with a minimal DOM.
// This also checks event order independent of the frame rate.
const get=(from,to)=>app.slice(app.indexOf(from),app.indexOf(to,app.indexOf(from)));
new Function(`
 const els={},digits=Array.from({length:4},()=>({textContent:''}));
 const make=()=>({hidden:true,dataset:{},style:{setProperty(k,v){this[k]=v}},classList:{remove(){}},querySelector(k){return this[k]??=make()},querySelectorAll(){return digits},replaceChildren(){},append(){},setAttribute(k,v){this[k]=v},offsetWidth:100});
 const $=id=>els[id]??=make(),document={createElement:make},review={playback:false},game={};
 const playFeedback={resultTime:0,callTime:0,scoreTime:0};
 `+get('var impactRemaining=0;','function hideStaleResultBanner()')+get('function tickPlayFeedback(dt){','// Remember calls')+`
 showImpact({en:'STRIKEOUT',celebration:{ks:1}},{duration:685});
 queueLastCount({remaining:2,key:'3/bottom/3/1',side:'home'},685);
 if($('impact-fx').hidden||!$('last-count-fx').hidden||playFeedback.resultTime!==1935)throw Error('K first');
 tickPlayFeedback(684);if(!$('last-count-fx').hidden)throw Error('LAST shown early');
 tickPlayFeedback(1);if(!$('impact-fx').hidden||$('last-count-fx').hidden||$('last-count-fx')['aria-label']!=='LAST 2'||digits.some(n=>n.textContent!=='2'))throw Error('K→LAST transition');
 tickPlayFeedback(1250);if(!$('last-count-fx').hidden)throw Error('LAST timed cleanup');
 queueLastCount({remaining:2,key:'3/bottom/3/1',side:'home'},0);if(!$('last-count-fx').hidden)throw Error('duplicate countdown');
 queueLastCount({remaining:1,key:'3/bottom/3/2',side:'home'},0);if($('last-count-fx').hidden||$('last-count-fx')['aria-label']!=='LAST 1')throw Error('next count');
 hideLastCount();if(!$('last-count-fx').hidden)throw Error('reset');
`)();
console.log('PASS v317: actual K→LAST scheduler, labels, timing, deduplication and cleanup.');
