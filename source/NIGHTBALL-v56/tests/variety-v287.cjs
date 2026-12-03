const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','game','online-codec'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const V=NightVariety;
function game(enabled=V.ids,options={}){const g=new NightGame('match','standard',()=>{},{userHome:false,innings:1,weather:'clear',variety:{mode:'free',limit:99,enabled},...options});g.onlineGame=true;g.beginHalf();return g;}
function use(g,side,id,params={}){assert(g.varietyUse(side,id,params),'cannot use '+id+' in '+g.phase);return g;}
function cont(g){const w=g.variety.window;if(!w)return;for(const s of ['away','home'])g.varietyReady(s,w.id);g.update(Math.max(1100,w.revealUntil-g.phaseTime+1));assert.notEqual(g.phase,'variety-window');}
function result(g){g.setPhase('result');g._varietyResultSeen=true;assert(V.open(g,'result'));}
function tickField(g,n=8400){for(let i=0;i<n&&g.phase==='field';i++)g.updateField(1/120);assert.equal(g.phase,'result','field failed to resolve');}
assert.equal(V.cards.length,12);
{
 const g=game();assert.equal(g.totalInnings,1);assert.equal(g.phase,'variety-window');use(g,'away','loaded');assert.deepEqual(g.bases,[true,true,true]);assert.equal(g.outs,0);
 use(g,'away','four');assert.equal(g.outsNeeded,4);use(g,'away','straight');assert(g.variantRules.noBreaking);
 assert(!g.varietyUse('home','loaded'));assert(!g.varietyUse('away','four'));cont(g);
 assert.equal(g.pitch?.id||g.pitchType,'fast');g.outs=3;g.prepare();assert.equal(g.half,'top');g.outs=4;g.changeHalf();assert.equal(g.half,'bottom');assert.equal(g.outsNeeded,3);assert(!g.variantRules.noBreaking);
}
{
 const g=game();const extra=V.extraRoster(g);assert(extra.length>0);use(g,'home','all',{count:Math.min(3,extra.length),positions:[[10,58],[0,62],[-10,55]]});
 assert.equal(g.varietyFieldPositions.length,9+Math.min(3,extra.length));assert.equal(g.varietyFieldPositions[9][1],10);cont(g);
 g.startField(28,8,.2,false);assert.equal(g.field.fielders.length,g.varietyFieldPositions.length);assert.equal(g.field.fielders[9].player,extra[0].name);tickField(g);
}
for(const id of ['solo','far','reverse']){
 for(const [speed,angle,spray] of [[21,5,.1],[35,14,-.25],[42,30,.5],[18,25,-.2],[28,-3,.35]]){
  const g=game();use(g,id==='far'?'home':'away',id);if(id==='solo')assert.equal(g.varietyFieldPositions.length,1);
  if(id==='far'){assert.equal(g.baseCoords[1].x,38.8);assert(V.available(g,'away','reverse'));}
  if(id==='reverse'){assert.equal(g.baseCoords[1].x,-19.4);assert.equal(g.baseCoords[3].x,19.4);}
  cont(g);g.startField(speed,angle,spray,false);if(id==='solo')assert.equal(g.field.fielders.length,1);
  if(id==='far')assert(g.field.runners[0].legLengths[0]>54);tickField(g);
 }
}
{
 const g=game();use(g,'away','loaded');use(g,'away','super',{base:2});const runner=g.baseIds[2];assert.equal(g.variety.effects.super.id,runner);
 cont(g);g.run(runner);assert.equal(g.awayScore,3);g.run(runner);assert.equal(g.awayScore,4);
}
{
 const g=game();use(g,'away','loaded');g.awayScore=5;g.away[0]=5;use(g,'away','bet',{bet:2});cont(g);g.run();g.endAtBat('single',1);assert.equal(g.awayScore,8);assert.equal(g.away[0],8);g.settleVarietyBet();assert.equal(g.awayScore,8);
 const h=game();h.awayScore=5;h.away[0]=5;use(h,'away','bet',{bet:2});cont(h);h.endAtBat('strikeout');assert.equal(h.awayScore,3);assert.equal(h.away[0],3);
}
{
 const g=game();cont(g);const id=g.batter.id;g.addOut();g.endAtBat('strikeout');g.setPhase('result');result(g);use(g,'away','repeat');cont(g);g.update(1000);assert.equal(g.batter.id,id);assert.equal(g.outs,1);
}
{
 const g=game();cont(g);g.balls=2;g.strikes=2;g.saveVarietyPitch();const id=g.batter.id;g.addOut();g.endAtBat('strikeout');g.resetCount();g.setPhase('result');result(g);use(g,'away','rewind');assert.equal(g.outs,0);assert.equal(g.balls,2);assert.equal(g.strikes,2);assert.equal(g.batter.id,id);assert(!g.box[id]?.pa);assert.equal(g.variety.used.away,1);assert(!g._varietyUndo);cont(g);assert.equal(g.balls,2);
 const restored=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});assert(restored.variety);assert.equal(restored.balls,2);
}
{
 const g=game();cont(g);g.homeScore=g.awayScore=0;g.finish();assert.equal(g.inning,2);assert.equal(g.phase,'change');g.homeScore=1;g.finish();assert.equal(g.phase,'board-extension');assert(g.boardRequest('away',true));assert(g.boardRespond('home',true));g.update(1200);g.update(1900);assert.equal(g.inning,3);
 const h=game(V.ids,{variety:{mode:'free',bow:false}});cont(h);h.homeScore=1;h.finish();assert.equal(h.boardExtension.stage,'final');h.update(4500);assert.equal(h.phase,'ended');
}
{
 const h=game(V.ids,{variety:{mode:'select',deck:['four','loaded','solo'],hand:3,limit:2},remoteSide:'home',onlineMatch:true});
 const guest=new NightGame('match','standard',()=>{},{clubs:h.teams,userHome:true,variety:{mode:'select'},innings:1});guest.mirror=true;
 const app=read('app.js'),a=app.indexOf(' function onlineState(g,o){'),b=app.indexOf(' function onlineTick(g,force=false){',a),ctx=vm.createContext({NightOnlineCodec,NightVariety});vm.runInContext(app.slice(a,b),ctx);
 use(h,'away','four');const wire=structuredClone(ctx.onlineState(h,{pitchSeq:1,sync:{epoch:0}}));guest.applyMirror(wire);
 assert.equal(guest.outsNeeded,4);assert.equal(guest.variety.hands.away.length,0);assert.equal(guest.variety.hands.home.length,3);assert.deepEqual(guest.variety.config.deck,[]);assert(!guest.varietyUse('home','solo'));assert(!h.varietyReady('away',-1));
}
{
 const normal=new NightGame('match','standard',()=>{},{innings:3});normal.beginHalf();assert(!normal.variety);assert.equal(normal.outsNeeded,3);assert.equal(normal.baseCoords[1].x,19.4);assert.equal(normal.varietyFieldPositions.length,9);
}
console.log('PASS v287: all 12 cards, live single/all fielders, physical bases, reverse running, score bet, redo, snapshot, dogeza, tie, private online state and ordinary match isolation.');
