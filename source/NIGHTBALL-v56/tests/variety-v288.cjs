const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','variety','variety-art','game','online-codec'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const V=NightVariety;
function game(config={},options={}){const g=new NightGame('match','standard',()=>{},{userHome:false,innings:3,weather:'clear',variety:{mode:'free',limit:99,...config},...options});g.onlineGame=true;g.beginHalf();return g;}
const pass=g=>{const w=g.variety.window;if(w){for(const side of ['home','away'])g.varietyReady(side,w.id);g.update(Math.max(1100,w.revealUntil-g.phaseTime+1));}};
assert.equal(Object.keys(V.presets).length,6);
for(const id of V.ids){assert(NightVarietyArt.art(id).includes('<svg'));assert(V.meta[id].timing);}
assert.equal(new Set(V.ids.map(NightVarietyArt.art)).size,12);
{
 const v=V.create({mode:'random',hand:7,duplicate:true,rules:Object.fromEntries(V.ids.map(id=>[id,{weight:id==='loaded'?10:0}]))});
 assert.deepEqual(v.hands.home,Array(7).fill('loaded'));assert.equal(V.preset('chaos').chance,55);
 const c=V.config({rules:{four:{weight:100,max:0,duration:'plate',side:'defense'},rewind:{side:'attack'}},chance:-1,deck:['four','four','bogus']});
 assert.equal(c.rules.four.weight,10);assert.equal(c.rules.four.max,1);assert.equal(c.rules.four.duration,'half');assert.equal(c.rules.four.side,'any');assert.equal(c.rules.rewind.side,'attack');assert.equal(c.chance,0);assert.deepEqual(c.deck,['four']);
}
{
 const g=game(),w=g.variety.window;assert.equal(V.timeout(w,'away'),2700);assert(g.varietyHold('away',w.id));assert.equal(V.timeout(w,'away'),25000);assert(!g.varietyHold('away',w.id));
 g.update(2800);assert(w.ready.home);assert(!w.ready.away);assert.equal(g.phase,'variety-window');g.varietyReady('away',w.id);g.update(1);assert.notEqual(g.phase,'variety-window');
 const h=game();h.update(2701);assert.notEqual(h.phase,'variety-window');
}
{
 const g=game({rules:{straight:{duration:'plate',max:1},all:{combo:false}}});assert(g.varietyUse('away','straight'));assert(!g.varietyUse('home','all'));pass(g);g.endAtBat('strikeout');g.prepare();assert(!g.variantRules.noBreaking);assert(!g.variety.effects.straight);
 g._varietyResultSeen=true;g.setPhase('result');V.open(g,'result');assert(!V.available(g,'away','straight'));assert.equal(V.reasons(g,'away','straight'),'試合の使用上限');
}
{
 const g=game();const w=g.variety.window;assert(g.varietyUse('home','all',{count:2,regular:[null,null,[18,40]],positions:[[0,80],[20,60]]}));assert.equal(g.varietyFieldPositions[2][1],18);assert.equal(g.varietyFieldPositions.length,11);pass(g);
 const h=game();pass(h);let first=h.batter.id;h.addOut();h.endAtBat('strikeout');h.prepare();let second=h.batter.id;assert.notEqual(first,second);h.addOut();h.endAtBat('strikeout');h.setPhase('result');V.open(h,'result');assert(V.repeatCandidates(h).includes(first));assert(h.varietyUse('away','repeat',{player:first}));pass(h);h.update(700);assert.equal(h.batter.id,first);const normalNext=h.lineups.away[2].id;h.endAtBat('single');h.prepare();assert.equal(h.batter.id,normalNext);
}
{
 const g=game({mode:'free',bowRule:'unlimited'});pass(g);g.homeScore=3;g.awayScore=1;g.finish();assert(g.boardRequest('away',false));g.update(2000);assert.equal(g.phase,'ended');
 const h=game({mode:'chaos',chance:0});assert.notEqual(h.phase,'variety-window');assert.equal(h.variety.log.length,0);
 const t=game({mode:'chaos',chance:100,rules:Object.fromEntries(V.ids.map(id=>[id,{auto:id==='loaded'}]))});assert.equal(t.variety.log[0].id,'loaded');
}
{
 const g=game();g.awayScore=0;g.homeScore=8;g.inning=3;g.outs=2;assert.equal(V.chooseCPU(g,'away',['four','straight','reverse'],'half',()=>0),'four');
 g.outs=0;g.bases=[true,true,true];assert.equal(V.chooseCPU(g,'away',['super','bet'],'result',()=>0),'super');
 g._varietyUndo={state:{homeScore:8,awayScore:0,outs:0}};g.awayScore=3;assert.equal(V.chooseCPU(g,'home',['rewind'],'result',()=>0),'rewind');
}
{
 const g=game({mode:'select',deck:['four','loaded','solo']});const w=g.variety.window;g.varietyHold('away',w.id);w.remoteCommands=[10];
 const wire=V.wire(g.variety,'home');assert.equal(wire.hands.away.length,0);assert(!wire.window.remoteCommands);assert.equal(wire.window.holding.away,true);
 const snapshot=JSON.parse(JSON.stringify(g.snapshot()));delete snapshot.state.variety.config.rules;delete snapshot.state.variety.usedMatch;delete snapshot.state.variety.expire;delete snapshot.state.variety.outed;
 const restored=NightGame.restore(snapshot,()=>{});assert(restored.variety.config.rules.four);assert.deepEqual(restored.variety.outed,[]);
}
// Drive the actual app's variety view/controller with a minimal DOM harness.
{
 const app=read('app.js'),a=app.indexOf(" const varietySaveKey="),b=app.indexOf("const boardSaveKey=",a);
 const listeners={},els={};for(const id of ['variety-bar','variety-window','variety-fx','variety-deal','var-countdown'])els[id]={dataset:{},hidden:true,innerHTML:'',classList:{add(){},remove(){}},addEventListener(t,f){listeners[id+':'+t]=f;}};
 let rendered,title;const clubs=NightTeams.matchTeams||NightTeams.all;
 const ctx=vm.createContext({NightVariety:V,NightVarietyArt,NightTeams,NightPlayers,NightGame,settings:{matchTeam:'owls',matchOpponent:'foxes',park:'night'},localStorage:{getItem(){return null},setItem(){}},document:{querySelector(){return null},querySelectorAll(){return []},addEventListener(){}},$:id=>els[id],uiEscape:x=>String(x),pfScreen:(t,html)=>{title=t;rendered=html},clubBadge:()=>'<b>logo</b>',pfIcon:()=>'',onlineClubs:()=>clubs,online:null,onlineInputBlocked:()=>false,onlineMatchActive:()=>false,sound(){},setTimeout(){},toast(){},console});
 vm.runInContext(app.slice(a,b)+'\n globalThis.uiTest={varietySetup,varietyDetail,varietyRender,varietyPrefs};',ctx);
 ctx.uiTest.varietySetup();assert(rendered.includes('デッキ編成')&&rendered.includes('カード図鑑'));ctx.uiTest.varietySetup('rules');assert(rendered.includes('カード別設定'));ctx.uiTest.varietySetup('deck');assert(rendered.includes('PLAYER 2'));ctx.uiTest.varietySetup('catalog');assert.equal((rendered.match(/data-var-info=/g)||[]).length,12);ctx.uiTest.varietyDetail('rewind');assert(rendered.includes('カウント'));
 const g=game();ctx.game=g;ctx.uiTest.varietyRender(g);assert(els['variety-window'].hidden);assert(els['variety-bar'].innerHTML.includes('data-var-open="away"'));
 listeners['variety-bar:click']({target:{closest:()=>({dataset:{varOpen:'away'},disabled:false})}});assert(!els['variety-window'].hidden);assert(g.variety.window.holding.away);
 listeners['variety-window:click']({target:{closest:()=>({dataset:{varPlay:'loaded'}})}});assert(els['variety-window'].innerHTML.includes('data-var-confirm="loaded"'));
 listeners['variety-window:click']({target:{closest:()=>({dataset:{varConfirm:'loaded'}})}});assert.deepEqual(g.bases,[true,true,true]);assert(els['variety-fx'].innerHTML.includes('満塁'));
}
console.log('PASS v288: artwork, presets/weight/individual limits, optional private hold, card durations, edited regular fielders, nominated batter/resume, CPU strategy, chaos, bow decline, saved state migration, online privacy and app UI controller.');
