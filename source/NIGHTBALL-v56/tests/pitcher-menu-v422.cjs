const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');global.window=global;
const dir=process.env.BBG_DIST||__dirname+'/../dist';
for(const f of ['ratings-data','players','pennant','squad','game'])vm.runInThisContext(fs.readFileSync(dir+'/'+f+'.js','utf8'));
const app=fs.readFileSync(process.env.BBG_APP||dir+'/app.js','utf8');
const a=app.indexOf(' let reliefSelection='),b=app.indexOf(' function refreshReliefPregame(',a);
const ctx={NightGame,NightPlayers,NightSquad,settings:{innings:9},online:{role:'guest',config:{innings:3}},uiEscape:s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),lineupConditionFace:(seed,p)=>'<i class="condition">'+NightGame.conditionInfo(NightGame.conditionForSeed(seed,p)).label+'</i>',pitchRole:p=>p.role,fittedName:p=>'<span class="squad-name">'+p+'</span>'};
vm.createContext(ctx);vm.runInContext(app.slice(a,b),ctx);const club=NightTeams.get('owls'),config={pitcher:0};
const guest=ctx.reliefPregame('online',club,config,'seed');
assert(guest.includes('2/2人'));assert(!guest.includes('<select'));assert.equal((guest.split('data-relief-column="in">')[1].split('</div></section>')[0].match(/data-relief-id=/g)||[]).length,2);
const normal=ctx.reliefPregame('match',club,config,'seed');assert(normal.includes('6/6人'));
const bench=normal.split('data-relief-column="in">')[1].split('</div></section>')[0],outside=normal.split('data-relief-column="out">')[1].split('</div></section>')[0];
const ids=NightGame.reliefSelections(club,0,9);
assert.equal((bench.match(/data-relief-id=/g)||[]).length,6);
for(const id of ids){assert(bench.includes('data-relief-id="'+id+'"'));assert(!outside.includes('data-relief-id="'+id+'"'));}
assert(normal.includes('relief-starter'));assert.equal((normal.match(/data-relief-id=/g)||[]).length,club.pitchers.length);assert.equal((normal.match(/data-relief-handle=/g)||[]).length,club.pitchers.length);assert(normal.includes('pitch-role-sp'));assert(normal.includes('pitch-role-rp'));assert(normal.includes('relief-metrics'));assert(!normal.includes('<select'));assert.equal((normal.match(/class="condition"/g)||[]).length,(normal.match(/data-relief-id=/g)||[]).length);for(const p of club.pitchers.filter(p=>p.role==='SP'))assert(normal.includes('data-relief-id="'+p.id+'"'));
assert.equal(ctx.reliefPregame('league',club,config,'seed'),'');
const state=ctx.reliefPregameState('match',club,config),sp=club.pitchers.find(p=>p.role==='SP'&&p.id!==state.starter.id),rel=club.pitchers.find(p=>p.role!=='SP'&&!state.ids.includes(p.id)&&p.id!==state.starter.id);
assert(ctx.pitcherExchangeAllowed(state,state.starter.id,sp.id));assert(!ctx.pitcherExchangeAllowed(state,state.ids[0],sp.id));assert(ctx.pitcherExchangeAllowed(state,state.ids[0],rel.id));
console.log('PASS pregame card UI generator: correct host innings, reserve identities and no dropdown, starter shown exactly once, all pitchers included, drag grips.');
