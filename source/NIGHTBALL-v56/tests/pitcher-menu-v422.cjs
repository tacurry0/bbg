const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');global.window=global;
const dir=process.env.BBG_DIST||__dirname+'/../dist';
for(const f of ['ratings-data','players','pennant','squad','game'])vm.runInThisContext(fs.readFileSync(dir+'/'+f+'.js','utf8'));
const app=fs.readFileSync(process.env.BBG_APP||dir+'/app.js','utf8');
const a=app.indexOf(' let reliefSelection='),b=app.indexOf(' function refreshReliefPregame(',a);
const ctx={NightGame,NightPlayers,NightSquad,settings:{innings:9},online:{role:'guest',config:{innings:3}},uiEscape:s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),lineupConditionFace:(seed,p)=>'<i class="condition">'+NightGame.conditionInfo(NightGame.conditionForSeed(seed,p)).label+'</i>',pitchRole:p=>p.role,fittedName:p=>'<span class="squad-name">'+p+'</span>'};
vm.createContext(ctx);vm.runInContext(app.slice(a,b),ctx);const club=NightTeams.get('owls'),config={pitcher:0};
const guest=ctx.reliefPregame('online',club,config,'seed');
assert(guest.includes('控え投手　2/2人'));assert(guest.includes('3回制'));assert(!guest.includes('<select'));assert.equal((guest.split('data-relief-column="in">')[1].split('</div></section>')[0].match(/data-relief-id=/g)||[]).length,2);
const normal=ctx.reliefPregame('match',club,config,'seed');assert(normal.includes('控え投手　6/6人'));assert(normal.includes('9回制'));
const bench=normal.split('data-relief-column="in">')[1].split('</div></section>')[0],outside=normal.split('data-relief-column="out">')[1].split('</div></section>')[0];
const ids=NightGame.reliefSelections(club,0,9);
assert.equal((bench.match(/data-relief-id=/g)||[]).length,6);
for(const id of ids){assert(bench.includes('data-relief-id="'+id+'"'));assert(!outside.includes('data-relief-id="'+id+'"'));}
assert(!normal.includes('data-relief-id="'+club.pitchers[0].id+'"'));assert(!normal.includes('<select'));assert.equal((normal.match(/class="condition"/g)||[]).length,(normal.match(/data-relief-id=/g)||[]).length);for(const p of club.pitchers.filter(p=>p.role==='SP'))assert(!normal.includes('data-relief-id="'+p.id+'"'));
assert.equal(ctx.reliefPregame('league',club,config,'seed'),'');
console.log('PASS pregame card UI generator: correct host innings, reserve identities and no dropdown, starter excluded.');
