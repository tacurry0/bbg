const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','variety-art','game','online-codec'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const V=NightVariety;
const make=(config={},opt={})=>{const g=new NightGame('match','standard',()=>{},{userHome:true,innings:3,weather:'clear',variety:config,...opt});g.onlineGame=true;g.beginHalf();return g;};
function close(g){const w=g.variety.window;if(w){for(const s of ['away','home'])g.varietyReady(s,w.id);g.update(Math.max(1,w.revealUntil-g.phaseTime+1));}}
function open(g,side){assert.equal(g.phase,'aim');assert(g.varietyInspect(side));}
function use(g,s,id,params={}){assert(g.varietyUse(s,id,params),id+': '+V.reasons(g,s,id));}
function next(g,kind='strikeout'){g.endAtBat(kind);g.resetCount();g.prepare();}
const c=V.config();assert.equal(c.mode,'full');assert.equal(c.hand,12);assert.equal(c.limit,99);assert.equal(c.combo,true);assert.equal(c.bowRule,'card');
for(const side of ['away','home'])assert.deepEqual(V.create(c).hands[side],V.ids);
for(const id of V.ids)assert.equal(c.rules[id].max,1);
assert.equal(V.config({mode:'random',hand:5}).hand,5);
assert.equal(V.config({mode:'free',rules:{all:{duration:'half'},straight:{duration:'half'}},betTerm:'half'}).rules.all.duration,'plate');
assert.equal(V.config({mode:'free',rules:{all:{duration:'half'},straight:{duration:'half'}},betTerm:'half'}).rules.straight.duration,'plate');
assert.equal(V.config({mode:'free',betTerm:'half'}).betTerm,'plate');
{
 // Mid-at-bat loaded: preserve the base runner, charged pitcher, count,
 // batter, existing score and outs. No duplicate runners or reset.
 const g=make();close(g);g.variety.halfStarted=true;
 g.outs=2;g.balls=2;g.strikes=1;g.awayScore=3;g.away[0]=3;
 const id=g.lineups.away[8].id;g.bases=[false,true,false];g.baseIds=[null,id,null];g.basePitcherIds=[null,'previous-pitcher',null];
 const bat=g.batter.id;open(g,'away');use(g,'away','loaded');
 assert.deepEqual(g.bases,[true,true,true]);assert.equal(g.baseIds[1],id);assert.equal(g.basePitcherIds[1],'previous-pitcher');assert.equal(new Set(g.baseIds).size,3);assert(!g.baseIds.includes(bat));
 assert.equal(g.outs,2);assert.equal(g.balls,2);assert.equal(g.strikes,1);assert.equal(g.awayScore,3);assert.deepEqual(g.variety.last.detail,[0,2]);
 use(g,'away','straight');use(g,'away','four');use(g,'away','bet',{bet:2});assert.equal(g.variety.used.away,4);assert.equal(g.variety.hands.away.length,8);
 assert.equal(g.variety.effects.bet.term,'plate');assert(g.variantRules.noBreaking);assert.equal(g.outsNeeded,4);
 assert.equal(V.reasons(g,'away','loaded'),'試合の使用上限');close(g);
 // All previous points aren't part of the bet. One new run is enough.
 g.run(g.baseIds[1]);next(g,'single');assert.equal(g.awayScore,6);assert(!g.variety.effects.straight);assert(!g.variantRules.noBreaking);assert(g.variety.effects.bet.settled);assert.equal(g.outsNeeded,4);
 g.changeHalf();assert(!g.variety.hands.away.includes('loaded'));assert(!g.variety.effects.four);
}
{
 // Test all fields and far while players already occupy bases; keep their identities.
 const g=make();close(g);g.variety.halfStarted=true;g.outs=0;g.balls=1;g.strikes=2;
 g.bases=[true,false,false];g.baseIds=[g.lineups.away[8].id,null,null];g.basePitcherIds=[g.pitcher.id,null,null];const runner=g.baseIds[0];
 open(g,'home');use(g,'home','all',{count:999,positions:Array.from({length:99},()=>[0,50])});
 assert.equal(g.varietyFieldPositions.length,25);assert.equal(g.variety.last.detail,25);assert.equal(new Set(g.varietyFieldPositions.map(x=>x[0])).size,25);
 use(g,'home','far');assert.equal(g.baseCoords[1].x,38.8);assert.equal(g.baseIds[0],runner);assert.equal(g.balls,1);assert.equal(g.outs,0);
 assert.equal(V.duration('all',g.variety.config),'1打席終了まで');assert.equal(V.duration('far',g.variety.config),'この半回終了まで');close(g);
 g.startField(23,8,.2,false);assert.equal(g.field.fielders.length,25);assert(g.field.runners.every(r=>r.legLengths[0]>54));
 for(let i=0;i<12000&&g.phase==='field';i++)g.updateField(1/120);assert.equal(g.phase,'result');
 // If the batted ball was a foul, the next passage is still the same PA.
 if(!g.batFinished){g.endAtBat('groundout');g.resetCount();}
 assert(!V.activeEffects(g).includes('all'));g.prepare();assert(!g.variety.effects.all);assert.equal(g.varietyFieldPositions.length,9);assert(g.variety.effects.far);
 if(g.phase==='aim')g.changeHalf();assert(!g.variety.effects.far);
}
{
 // Start-only cards stay available after closing the initial half offer,
 // until the first pitch (including a pitchless intentional walk).
 const g=make({enabled:['solo','reverse']});close(g);assert(!g.variety.halfStarted);open(g,'away');assert(V.available(g,'away','solo'));assert(V.available(g,'away','reverse'));use(g,'away','reverse');close(g);
 assert(g.throwPitch());assert(g.variety.halfStarted);g.setPhase('aim');assert(!V.available(g,'away','solo','pitch'));
 const h=make({enabled:['reverse']});close(h);assert(h.intentionalWalk());assert(h.variety.halfStarted);h.prepare();assert(!V.available(h,'home','reverse','pitch'));
 const k=make({enabled:['far','reverse']});use(k,'away','reverse');use(k,'home','far');assert.equal(k.baseCoords[1].x,-19.4);assert.equal(k.baseCoords[3].x,38.8);close(k);
}
{
 // A card selected after the previous PA has ended is for the NEXT PA.
 const g=make({enabled:['all','straight','bet']});close(g);g.awayScore=2;g.away[0]=2;
 g.addOut();g.endAtBat('strikeout');g.resetCount();g.setPhase('result');g.phaseTime=300;assert(g.varietyInspect('home'));
 use(g,'home','all');close(g);g.update(100);open(g,'away');use(g,'away','straight');use(g,'away','bet',{bet:1});close(g);
 assert(g.variety.effects.all&&g.variety.effects.straight&&!g.variety.effects.bet.settled);assert.equal(g.batFinished,false);
 next(g);assert(!g.variety.effects.all&&!g.variety.effects.straight);assert.equal(g.awayScore,1);
}
{
 // No automatic request OR decision even on the CPU side/auto defense.
 const g=make({}, {userHome:true});close(g);g.onlineGame=false;g.autoDefense=true;g.fastForward=true;g.awayScore=1;g.homeScore=3;g.finish();
 assert.equal(g.boardExtension.loser,'away');g.update(100000);assert.equal(g.boardExtension.stage,'offer');assert(g.variety.hands.away.includes('bow'));
 assert(g.boardRequest('away',true));assert(!g.variety.hands.away.includes('bow'));g.update(100000);assert.equal(g.boardExtension.stage,'request');assert(g.boardRespond('home',true));g.update(2000);assert.equal(g.phase,'change');assert.equal(g.variety.usedMatch.away.bow,1);
 const h=make();close(h);h.onlineGame=false;h.autoDefense=true;h.awayScore=3;h.homeScore=1;h.finish();h.update(100000);assert.equal(h.boardExtension.stage,'offer');assert(h.boardRequest('home',false));h.update(2000);assert.equal(h.phase,'ended');
}
{
 const g=make();close(g);g.variety.halfStarted=true;g.balls=1;g.saveVarietyPitch();g.createPitch(NightGame.TYPES[0],{x:0,y:0});g.balls=2;g.setPhase('result');g.phaseTime=300;assert(g.varietyInspect('away'));
 use(g,'away','rewind');assert.equal(g.balls,1);assert.equal(g.variety.hands.away.length,11);assert.equal(g.variety.usedMatch.away.rewind,1);
 const wire=V.wire(g.variety,'home');assert.equal(wire.hands.away.length,0);assert.equal(wire.otherCount,11);assert.equal(wire.halfStarted,true);assert.equal(wire.hands.home.length,12);
 const restored=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});assert.equal(restored.variety.hands.away.length,11);assert.equal(restored.variety.usedMatch.away.rewind,1);
}
{
 const g=make();close(g);g.bases=[true,false,false];g.baseIds=[g.lineups.away[8].id,null,null];g.basePitcherIds=[g.pitcher.id,null,null];open(g,'away');use(g,'away','super',{base:0});close(g);
 g.baseIds[0]=null;g.bases[0]=false;assert(!V.activeEffects(g).includes('super'));g.prepare();assert(!g.variety.effects.super);
}
console.log('PASS v290: full 12-card hands, once per team, unlimited combos, partial-base fill, 25 actual fielders, fixed plate effects, mid-PA far/BET, initial pitch deadlines, manual extension, rewind and saved/private state.');
