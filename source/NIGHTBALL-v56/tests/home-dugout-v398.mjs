// Exercise the real restore code, not fabricated labels or fake timestamps on read.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readSaves} from '../dist/home-dugout.js';
const require=createRequire(import.meta.url),bytes=new Map();
globalThis.window=globalThis;
globalThis.localStorage={
 getItem:key=>bytes.get(key)??null,
 setItem:(key,value)=>bytes.set(key,String(value)),
 removeItem:key=>bytes.delete(key)
};
globalThis.NightI18n={language:'ja',text:s=>s};
for(const mod of ['ratings-data','players','pro-parks','pennant','npb-postseason','npb-data','npb-rosters','kbo-data','kbo-rosters','league-editor',
 'career-leagues','career-development','career-life','career-extras','career','game','career-world-data',
 'career-world-identities','career-world-leagues','career-world-international','career-world-school','career-world-match',
 'career-world-save','career-world-success','career-world','career-world-slots'])require('../dist/'+mod+'.js');
const sl=NightPennantSlots,ws=NightCareerWorldSlots,leagues={cpbl:'CPBL'};
function summaries(){
 const initial=[...bytes],rows=readSaves(localStorage,leagues);
 assert.deepEqual([...bytes],initial,'painting the menu never changes a save');
 return rows;
}
assert.deepEqual(summaries(),[]);
const g=new NightGame('match','standard',()=>{},{homeTeamId:'owls',awayTeamId:'foxes',userHome:true,innings:5,park:'night'});
g.inning=4;g.half='bottom';g.awayScore=2;g.homeScore=1;
const save=g.snapshot(),storeMatch=data=>localStorage.setItem('nightball.match',JSON.stringify(data));
storeMatch(save);
assert.equal(summaries()[0].at,0);
assert.match(summaries()[0].detail,/4回裏 +2–1/);
localStorage.setItem(sl.key('cpbl',3),'{bad json');
const season=new NightPennant('owls',2);
season.updatedAt='2026-01-01T00:00:00.000Z';
localStorage.setItem(sl.key('cpbl',2),JSON.stringify(season));
assert.deepEqual(summaries().map(r=>r.key),['pennant:cpbl:2','match']);
assert.match(summaries()[0].detail,/位/);
save.updatedAt='2026-02-20T00:00:00.000Z';storeMatch(save);
assert.equal(summaries()[0].kind,'match');
for(const bad of [{...save,schema:-1},...['onlineGame','worldFixture','career'].map(field=>({...save,state:{...save.state,[field]:true}})),{...save,state:{...save.state,phase:'ended'}}]){
 storeMatch(bad);assert.deepEqual(summaries().map(r=>r.kind),['pennant']);
}
storeMatch(save);
for(const [slot,name]of ['美園 光','小平 司'].entries()){
 const w=new NightCareerWorld({country:'jp',name,region:NightCareerWorldData.countries.jp.region[0],style:'contact',schoolIndex:0,schoolTier:2,difficulty:'normal',short:true,seed:'demo-'+slot});
 assert(ws.create(w,slot));
}
assert.deepEqual(summaries().filter(r=>r.kind==='career').map(r=>r.detail).sort(),['美園 光','小平 司'].sort());
assert.equal(ws.list().active,1);
const def=NightLeague.upsert({name:'過去大会',clubIds:['owls','foxes','falcons','mariners'],gamesPerOpponent:2,dh:true,playoffs:true},localStorage);
leagues[def.id]=def.name;
const custom=new NightPennant('falcons',2,{customLeague:def});
localStorage.setItem(sl.key(def.id,1),JSON.stringify(custom));
NightPennant.registerCustomLeague({...def,name:'新大会'});
assert(summaries().some(r=>r.id===def.id));
assert.equal(NightPennant.customLeague(def.id).name,'新大会','reading a previous season must not replace its league configuration');
console.log('PASS: actual saved match / pennant / two career slots; ordering; legacy, corrupt, finished and foreign saves; custom league isolation; no storage writes.');

// Exercise the actual document listener in isolation. Escape must close only the
// topmost dialog and let its existing 'close' listener restore focus to the card.
{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
 const start=app.indexOf(" document.addEventListener('keydown',e=>{\n");
 const end=app.indexOf('\n });',start);
 assert(start>=0&&end>start);
 const document=new EventTarget(),calls=[],modal={hidden:false};
 const ability={open:true,close(){calls.push('ability');this.open=false}};
 const ctx={document,$:id=>({'lineup-ability':ability,modal})[id],utilityTab:null,
  screen:'home',modalKind:'lineup',closeModal:()=>calls.push('modal'),utilityBack:()=>calls.push('utility')};
 runInNewContext(app.slice(start,end+5),ctx);
 const key=k=>{const ev=Object.assign(new Event('keydown',{cancelable:true}),{key:k});document.dispatchEvent(ev);return ev.defaultPrevented};
 assert.equal(key('Tab'),false,'Tab remains within the native modal');
 assert.equal(key('Escape'),true);
 assert.equal(ability.open,false);
 assert.deepEqual(calls,['ability']);
 assert.equal(key('Escape'),true);
 assert.deepEqual(calls,['ability','modal']);
 ctx.modalKind='result';assert.equal(key('Escape'),false);
 ctx.utilityTab='settings';assert.equal(key('Escape'),true);
 assert.deepEqual(calls,['ability','modal','utility']);
 console.log('PASS: document keydown routes Escape to nested ability only; Tab and parent/result/utility paths preserved (isolated DOM listener).');
}
