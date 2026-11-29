const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','variety-art','game','online-codec'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const V=NightVariety;
function game(config={},options={}){const g=new NightGame('match','standard',()=>{},{userHome:true,innings:3,weather:'clear',variety:{mode:'free',limit:99,bow:false,...config},...options});g.onlineGame=true;g.beginHalf();return g;}
function close(g){const w=g.variety.window;if(!w)return;for(const s of ['away','home'])g.varietyReady(s,w.id);g.update(Math.max(1,w.revealUntil-g.phaseTime+1));}
function inspect(g,s){assert(g.varietyInspect(s));assert.equal(g.phase,'variety-window');assert(g.variety.window.holding[s]);}
{
 // The rail and the pitcher action physically belong to different layout regions.
 const html=read('index.html'),start=html.indexOf('<main id="game"'),bar=html.indexOf('<div id="variety-bar"',start),stage=html.indexOf('<div class="game-stage" id="stage">',start),ibb=html.indexOf('id="ibb"',stage);
 assert(start<bar&&bar<stage&&stage<ibb);assert.match(read('variety.css'),/#game>#variety-bar\{position:relative;inset:auto;[^}]*flex:0 0 49px/);
 const g=game({enabled:['rewind']});assert.equal(g.phase,'aim');assert(g.canIntentionalWalk);
 inspect(g,'home');assert(!g.canIntentionalWalk);assert(!g.intentionalWalk());assert(g.varietyArm('home','rewind'));assert.equal(g.variety.armed.home,'rewind');assert.equal(g.variety.used.home,0);close(g);
 assert.equal(g.phase,'aim');assert(g.canIntentionalWalk);assert(g.throwPitch());assert(!g.varietyInspect('home'));assert(!g.canIntentionalWalk);
}
{
 const g=game({enabled:['rewind']});g.saveVarietyPitch();g.setPhase('result');g.phaseTime=400;
 assert(!V.open(g,'result'),'ordinary result cannot force a rewind-only wait');
 inspect(g,'home');assert(g.varietyArm('home','rewind'));assert(g.varietyArm('home','rewind'));assert.equal(g.variety.armed.home,null);close(g);
}
{
 for(const first of ['all','solo']){
  const g=game({enabled:['all','solo']});const s=first==='all'?'home':'away',other=V.other(s),second=first==='all'?'solo':'all';
  assert(g.varietyUse(s,first,{}));assert(g.varietyUse(other,second,{}));assert.equal(g.varietyFieldPositions.length,9);assert.equal(g.variety.used.home,1);assert.equal(g.variety.used.away,1);assert(g.variety.last.clash);assert(!V.available(g,s,first));assert(!V.available(g,other,second));close(g);
 }
 const g=game({enabled:['all','solo'],combo:false});assert(g.varietyUse('away','solo'));assert(g.varietyUse('home','all'));assert(g.variety.last.clash);
}
{
 const g=game({mode:'select',hand:3,enabled:['super','loaded','bet'],deck:['super','loaded','bet']});assert(g.varietyHold('away',g.variety.window.id));assert(g.varietyArm('away','super'));assert.equal(g.variety.hands.away.length,3);
 const peer=V.wire(g.variety,'home');assert.equal(peer.armed.away,null);assert(!peer.hands.away.length);
 // Arm first, load bases, then the reservation activates at the next safe pitch.
 assert(g.varietyUse('away','loaded'));close(g);assert.equal(g.variety.last.id,'super');assert.equal(g.variety.armed.away,null);assert.equal(g.variety.hands.away.length,1);assert.equal(g.variety.effects.super.id,g.baseIds[2]);assert(g.variety.last.combo);close(g);
}
{
 const g=game({enabled:['bet'],betTerm:'half'});assert.equal(g.phase,'aim');g.awayScore=3;g.away[0]=3;inspect(g,'away');assert(g.varietyUse('away','bet',{bet:2}));close(g);
 g.endAtBat('strikeout');assert.equal(g.awayScore,3);assert(!g.variety.effects.bet.settled);g.run();g.endAtBat('single');assert.equal(g.awayScore,4);g.settleVarietyBet(true);assert.equal(g.awayScore,6);assert.equal(g.variety.tally.away.bet,2);g.settleVarietyBet(true);assert.equal(g.awayScore,6);
 const h=game({enabled:['bet'],betTerm:'half'});h.awayScore=2;h.away[0]=2;inspect(h,'away');assert(h.varietyUse('away','bet',{bet:2}));close(h);h.changeHalf();assert.equal(h.awayScore,0);assert.equal(h.variety.tally.away.bet,-2);
}
{
 const g=game({enabled:['rewind']});g.balls=1;g.strikes=2;g.saveVarietyPitch();g.createPitch(NightGame.TYPES[0],{x:0,y:0});
 g.setPhase('pitch');for(let i=0;i<9;i++){g.time+=100;g.pitch.progress=i*.12;V.capture(g);}
 assert(g._varietyReplay.frames.length>=8);
 g.addOut();g.endAtBat('strikeout');g.resetCount();g.setPhase('result');g.phaseTime=250;inspect(g,'away');assert(g.varietyUse('away','rewind'));assert.equal(g.balls,1);assert.equal(g.strikes,2);assert.equal(g.outs,0);assert(g.variety.last.detail.length>=8);assert(g.variety.last.detail.every(f=>f[0].length===3));assert.equal(g.variety.tally.away.rewind,1);assert.equal(V.wire(g.variety,'home').last.detail.length,g.variety.last.detail.length);close(g);assert.equal(V.wire(g.variety,'home').last.detail,null);
}
{
 const g=game({mode:'roulette',enabled:['loaded'],chance:100});assert.equal(g.variety.last.id,'loaded');assert(g.variety.window.roulette);assert.deepEqual(g.bases,[true,true,true]);assert(!g.varietyInspect('away'));close(g);g.setPhase('result');assert(!V.open(g,'result'));
 const h=game({mode:'roulette',enabled:['loaded'],chance:0});assert.equal(h.phase,'aim');assert.equal(h.variety.log.length,0);
}
{
 const g=game({mode:'chaos',enabled:['super'],chance:100,trigger:'all'});g.bases[2]=true;g.baseIds[2]=g.lineups.away[7].id;g.setPhase('result');assert(V.open(g,'result'));assert.equal(g.variety.last.id,'super');close(g);
}
{
 const g=game({enabled:['four']});close(g);g.outs=3;g.next='half';g.setPhase('result');assert(V.open(g,'result'));assert(g.varietyUse('away','four'));close(g);assert.equal(g.outsNeeded,4);assert.equal(g.next,'pitch');
}
{
 // Additional pitch-ready path for CPU batting and local 2P cannot hang.
 for(const mode of ['draw','roulette','chaos','free']){
  const g=new NightGame('match','standard',()=>{},{userHome:false,innings:1,weather:'clear',variety:{mode,bow:false,limit:2,chance:60},boardLocal:false});
  g.fastForward=true;g.autoBatting=true;g.autoDefense=true;g.beginHalf();
  let loops=0;while(g.phase!=='ended'&&loops++<70000){
   if(g.phase==='change'){g.beginHalf();continue;}
   if(g.phase==='variety-window'){const w=g.variety.window;for(const side of ['away','home'])g.varietyReady(side,w.id);g.update(Math.max(1,w.revealUntil-g.phaseTime+1));continue;}
   g.update(100);
  }
  assert.equal(g.phase,'ended',mode+' did not complete after '+loops+' steps');assert(g.homeScore>=0&&g.awayScore>=0);
  console.log(mode,loops,'steps, score',g.awayScore,g.homeScore,'cards',g.variety.log.length);
 }
}
console.log('PASS v289 rail layout, pitch safety, private reserve/cancel/auto, clash, BET term, recorded rewind, roulette, fourth out, four full simulations.');
