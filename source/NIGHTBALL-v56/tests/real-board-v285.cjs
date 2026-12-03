const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
const read=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
for(const f of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','match-ready','game','online-codec'])vm.runInThisContext(read(f+'.js'),{filename:f+'.js'});
const B=NightRealBoard,park=B.park(),machine=B.machineTarget;
assert.equal(B.contact({x:0,y:0,z:1.5},{x:0,y:40,z:1.5},park,false).id,machine.id);
assert.equal(B.contact({x:0,y:0,z:1.5},{x:0,y:40,z:1.5},park,false).kind,'groundout');
assert.equal(B.contact({x:0,y:0,z:4},{x:0,y:40,z:4},park,false),null);
assert.equal(B.contact({x:5,y:12,z:1},{x:5,y:22,z:1},park,false),null);
let ends=0;const game=(options={})=>new NightGame('match','standard',event=>{if(event==='end')ends++;},{realBoard:true,boardLocal:true,innings:3,userHome:false,...options});
function final(g,as,hs){g.inning=g.totalInnings;g.half='bottom';g.awayScore=as;g.homeScore=hs;g.outs=3;g.finish();}
function tick(g,n){for(let i=0;i<n/100;i++)g.update(100);}
function withRoll(value,fn){const random=Math.random;try{Math.random=()=>value;return fn();}finally{Math.random=random;}}
function acceptRequest(g){const e=g.boardExtension;assert(g.boardRequest(e.loser,true));assert(g.boardRespond(e.winner,true));tick(g,1200);tick(g,1800);}
function resume(g){return NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});}
{
 const g=game();g.startBlocked=true;g.update(12000);assert.equal(g.phase,'intro');assert.equal(g.phaseTime,0);assert(!g.swing());assert(!g.acknowledgeHalf());assert(!g.throwPitch());g.startBlocked=false;g.update(100);assert(g.phaseTime>0);
 const d=new NightGame('derby','standard',()=>{},{derby:{enhanced:true,mode:'online'}});d.setPhase('aim');const clock=d.derby.remaining;d.startBlocked=true;d.update(5000);assert.equal(d.derby.remaining,clock);assert.equal(d.phaseTime,0);
}
{
 const g=game();g.prepare();g.startField(36,10,0,false);Object.assign(g.field.ball,{x:0,y:16,z:1.5,vx:0,vy:38,vz:0});
 for(let i=0;i<60&&g.phase==='field';i++)g.updateField(1/120);
 assert.equal(g.field.boardResult.source,'machine');assert.equal(g.outs,1);assert.equal(g.hit.kind,'groundout');
}
{
 const g=game();g.battingIndex={home:5,away:6};g.bases=[true,true,true];g.batFinished=true;g.box={test:{h:2}};final(g,5,2);
 assert.equal(g.phase,'board-extension');assert.equal(g.boardExtension.stage,'offer');assert.equal(ends,0);
 assert(!g.boardRequest('away',true));assert(g.boardRequest('home',true));assert(!g.boardRequest('home',true));assert(!g.boardRespond('home',true));assert(g.boardRespond('away',true));assert(!g.boardRespond('away',false));assert.equal(g.boardExtension.stage,'request');
 tick(g,1200);assert.equal(g.boardExtension.stage,'accepted');assert.equal(ends,0);tick(g,1800);
 assert.equal(g.phase,'change');assert.equal(g.inning,4);assert.equal(g.totalInnings,4);assert.equal(g.half,'top');assert.equal(g.outs,0);
 assert.deepEqual(g.bases,[false,false,false]);assert.deepEqual(g.battingIndex,{home:6,away:6});assert.deepEqual(g.box,{test:{h:2}});assert.equal(g.homeScore,2);assert.equal(g.awayScore,5);assert(g.boardExtensionUsed);
 final(g,5,5);assert.equal(g.inning,5);assert.equal(g.phase,'change');assert.equal(ends,0);
 withRoll(.10,()=>final(g,6,5));assert.equal(g.boardExtension.stage,'final');tick(g,4500);assert.equal(g.phase,'ended');assert.equal(ends,1);
}
{
 const g=game();final(g,0,0);assert.equal(g.inning,4);assert.equal(g.phase,'change');assert(!g.boardExtensionUsed);
 final(g,1,1);assert.equal(g.inning,5);assert.equal(g.phase,'change');assert(!g.boardExtensionUsed);
 final(g,1,2);assert.equal(g.boardExtension.loser,'away');assert(g.boardRequest('away',true));tick(g,1200);assert(g.boardRespond('home',false));tick(g,1800);assert.equal(g.phase,'ended');
}
{
 const g=game();final(g,1,2);assert(g.boardRequest('away',true));tick(g,30000);assert.equal(g.boardExtension.reason,'timeout');tick(g,1800);assert.equal(g.phase,'ended');
 const h=game();final(h,3,1);assert(h.boardRequest('home',false));tick(h,1800);assert.equal(h.phase,'ended');
}
{
 const g=game();final(g,3,1);g.boardRequest('home',true);tick(g,1500);
 const r=NightGame.restore(JSON.parse(JSON.stringify(g.snapshot())),()=>{});assert.equal(r.boardExtension.stage,'request');assert(r.boardExtensionUsed);assert(r.boardRespond('away',true));tick(r,1800);assert.equal(r.inning,4);
 const guest=game({clubs:g.teams,onlineMatch:true,userHome:true});guest.mirror=true;
 const app=read('app.js'),a=app.indexOf(' function onlineState(g,o){'),b=app.indexOf(' function onlineTick(g,force=false){',a),ctx=vm.createContext({NightOnlineCodec});vm.runInContext(app.slice(a,b),ctx);
 const mirror=()=>guest.applyMirror(structuredClone(ctx.onlineState(g,{pitchSeq:0,sync:{epoch:0}})));
 mirror();assert.equal(guest.boardExtension.stage,'request');assert(!guest.boardRespond('away',true));
 g.boardRespond('away',true);mirror();assert.equal(guest.boardExtension.stage,'accepted');tick(g,1800);mirror();assert.equal(guest.phase,'change');assert.equal(guest.totalInnings,4);
}
// The encore is a single 10% roll at the next decisive result, not on ties.
{
 let g=game();final(g,3,1);assert.equal(g.boardExtension.round,1);acceptRequest(g);
 assert(g.boardEncorePending);g=resume(g);assert(g.boardEncorePending);
 final(g,3,3);assert.equal(g.inning,5);assert(g.boardEncorePending);
 final(g,4,4);assert.equal(g.inning,6);assert(g.boardEncorePending);
 withRoll(.0999,()=>final(g,4,5));
 assert.equal(g.boardExtension.round,2);assert.equal(g.boardExtension.loser,'away');assert(!g.boardEncorePending);
 const id=g.boardExtension.id;g=resume(g);assert.equal(g.boardExtension.id,id);assert.equal(g.boardExtension.round,2);
 acceptRequest(g);assert.equal(g.inning,7);assert(!g.boardEncorePending);
 g=resume(g);final(g,5,5);assert.equal(g.inning,8);
 withRoll(0,()=>final(g,6,5));assert.equal(g.boardExtension.stage,'final');tick(g,4500);assert.equal(g.phase,'ended');
}
for(const outcome of ['no-request','reject','timeout']){
 const g=game();final(g,3,1);acceptRequest(g);withRoll(0,()=>final(g,4,1));assert.equal(g.boardExtension.round,2);
 const e=g.boardExtension;assert(g.boardRequest(e.loser,outcome!=='no-request'));
 if(outcome==='reject'){assert(g.boardRespond(e.winner,false));tick(g,1200);}
 if(outcome==='timeout')tick(g,30000);
 withRoll(0,()=>tick(g,1800));assert.equal(g.phase,'ended');assert(!g.boardEncorePending);
}
{
 const g=game();final(g,3,1);acceptRequest(g);const guest=game({clubs:g.teams,onlineMatch:true,userHome:true});guest.mirror=true;
 const app=read('app.js'),a=app.indexOf(' function onlineState(g,o){'),b=app.indexOf(' function onlineTick(g,force=false){',a),ctx=vm.createContext({NightOnlineCodec});vm.runInContext(app.slice(a,b),ctx);
 const mirror=()=>guest.applyMirror(structuredClone(ctx.onlineState(g,{pitchSeq:0,sync:{epoch:0}})));
 mirror();assert(guest.boardEncorePending);
 // A guest must never run the draw, even if finish() is called on its mirror.
 withRoll(0,()=>guest.finish());assert(guest.boardEncorePending);assert.equal(guest.phase,'change');
 withRoll(.01,()=>final(g,1,5));mirror();assert.equal(guest.boardExtension.round,2);assert(!guest.boardEncorePending);
 assert.equal(guest.boardExtension.id,g.boardExtension.id);assert(!guest.boardRequest('away',true));
 acceptRequest(g);mirror();assert.equal(guest.inning,5);assert(!guest.boardEncorePending);
}
assert(!read('app.js').includes('同点なら自動延長。勝敗がついた場合は'));
const notes={NightballMessages:{}};vm.createContext(notes);vm.runInContext(read('release-notes.js'),notes);
assert(!JSON.stringify(notes.NightballReleases.filter(r=>r.version===285||r.version===286)).includes('土下座延長'));
console.log('PASS v286: 10% boundary, one-shot encore across ties, save/restore, refusal/timeout, no third request, and host-only draw.');
for(const first of ['host','guest']){
 const h=new NightMatchReady('match-1','host'),g=new NightMatchReady('match-1','guest'),firstPeer=first==='host'?h:g,second=first==='host'?g:h;
 firstPeer.ready();h.receive(g.packet());g.receive(h.packet());
 const wire=[];assert(!h.advance(m=>{wire.push(m);return true;}));assert(!g.advance(()=>true));assert(!h.started&&!g.started);
 h.receive({id:'previous',stage:'ready'});assert(!h.started);
 second.fail();assert(!h.advance(()=>true));second.ready();h.receive(g.packet());g.receive(h.packet());assert(h.advance(m=>{wire.push(m);return true;}));assert(g.receive(wire.pop()));assert(h.started&&g.started);
 const retry=new NightMatchReady('match-2','host');assert(!retry.receive(g.packet()));assert(!retry.advance(()=>true));
}
const off=new NightMatchReady();assert(!off.advance(()=>true));off.ready();assert(off.advance(()=>true));
console.log('PASS v285: machine swept collision, engine/derby loading, two-sided barrier, tie extensions, approved/refused/expired requests, preserved batting order/score, restore, and authoritative mirror.');
