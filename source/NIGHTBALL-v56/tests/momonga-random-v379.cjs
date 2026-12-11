const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=new Map(),ctx=vm.createContext({console,TextEncoder,TextDecoder,btoa,atob,structuredClone,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))}});
ctx.window=ctx;
for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','stadium-editor','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','league-editor','share-codes','festival','derby','variety','game','squad','online-derby'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/'+f+'.js','utf8'),ctx,{filename:f+'.js'});
const {NightCustomTeams:T,NightStadium:S,NightTeams:teams,NightGame:G,NightPlayers:P,NightUniforms:U,NightShare:share}=ctx;

const T=ctx.NightCustomTeams,M=T.get(T.MOMONGA_ID);
const players=[...M.batters,...M.pitchers],forms=['normal','mushroom','crab','broccoli','doctor'];
assert(players.every(p=>p.momongaForm==='random'));
assert.equal(Object.keys(M.customDefinition.edits).length,0);
for(const seed of ['match-a','match-b','match-c']){
 const chosen=players.map(p=>T.momongaFormFor(M,p,seed));
 assert(chosen.every(v=>forms.includes(v)));
 assert(new Set(chosen).size===5);
 assert.deepEqual(players.map(p=>T.momongaFormFor(M,p,seed)),chosen);
}
const p=players[0],q=players[1],def=T.wire(M);
assert(new Set(Array.from({length:40},(_,i)=>T.momongaFormFor(M,p,'game-'+i))).size===5);
def.edits[p.sourcePlayerId]={momongaForm:'normal'};
def.edits[q.sourcePlayerId]={momongaForm:'doctor'};
const fixed=T.make(def),fp=fixed.batters.find(x=>x.id===p.id),fq=fixed.batters.find(x=>x.id===q.id);
assert.equal(fixed.customDefinition.edits[p.sourcePlayerId].momongaForm,'normal');
assert.equal(T.momongaFormFor(fixed,fp,'different-match'),'normal');
assert.equal(T.momongaFormFor(fixed,fq,'different-match'),'doctor');
const remote=T.receive(M.id,T.wire(fixed));
assert.equal(T.momongaFormFor(remote,remote.batters.find(x=>x.id===p.id),'remote'),'normal');
const saved=T.upsert(def);assert(saved);
T.refresh();assert.equal(T.get(M.id).batters.find(x=>x.id===p.id).momongaForm,'normal');
const reset=T.wire(T.get(M.id));reset.edits[p.sourcePlayerId].momongaForm='random';
const again=T.make(reset);assert.equal(again.batters.find(x=>x.id===p.id).momongaForm,'random');
assert.equal(again.customDefinition.edits[p.sourcePlayerId],undefined);
assert.equal(T.momongaFormFor(T.get(T.MIE_ID),T.get(T.MIE_ID).batters[0],'match-a'),'normal');
console.log('PASS v379: default random, five forms, deterministic per match/player, explicit normal and doctor, wire and storage');
