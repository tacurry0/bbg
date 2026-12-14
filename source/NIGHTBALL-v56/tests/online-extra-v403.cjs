const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const src=name=>fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8');
global.window=global;
for(const file of ['ratings-data','players','pennant','game'])vm.runInThisContext(src(file));
const app=src('app');
assert.match(app,/onlineTiebreak:true/);
assert.match(app,/data-toggle="onlineTiebreak"/);
assert.equal(app.match(/tiebreak:onlineTiebreak\(o\)/g).length,3);
assert.match(app,/onlineMatch:true,tiebreak:!!m.tiebreak/);
const settings={tiebreak:false,onlineTiebreak:true};
const enabled=vm.runInNewContext('('+app.match(/function onlineTiebreak\(o\)\{[^}]+\}/)[0]+')',{settings});
for(const room of [{realBoard:true},{variety:{}},{mode:'derby'}])assert.equal(enabled(room),false);
function pair(innings){
 const wire={innings,tiebreak:enabled({mode:'match',draftEnabled:true}),onlineMatch:true,conditionSeed:403};
 return [true,false].map(userHome=>new NightGame('match','standard',()=>{},{...wire,userHome,remoteSide:userHome?'away':'home'}));
}
for(const innings of [1,3,5,9]){
 const games=pair(innings);
 for(const g of games){g.inning=innings;g.half='bottom';}
 for(let half=0;half<6;half++){
  for(const g of games){
   g.changeHalf();
   assert.equal(g.phase,'change');
   assert.equal(g.inning,innings+1+Math.floor(half/2));
   assert.equal(g.half,half%2?'bottom':'top');
   assert.equal(g.outs,0);
   assert.deepEqual(g.bases,[false,true,false]);
  }
  assert.deepEqual(games[0].baseIds,games[1].baseIds);
 }
 for(const g of games){g.changeHalf();assert.equal(g.boardExtension.stage,'final');g.updateBoardExtension(4500);assert.equal(g.phase,'ended');}
}
for(const g of pair(3)){g.inning=3;g.half='bottom';g.awayScore=1;g.changeHalf();assert.equal(g.boardExtension.stage,'offer');g.updateBoardExtension(4500);assert.equal(g.phase,'ended');}
settings.onlineTiebreak=false;
settings.tiebreak=true;
for(const g of pair(3)){g.inning=3;g.half='bottom';g.changeHalf();assert.equal(g.boardExtension.stage,'final');g.updateBoardExtension(4500);assert.equal(g.phase,'ended');}
settings.onlineTiebreak=true;
const onlineState=vm.runInThisContext('('+app.slice(app.indexOf('function onlineState(g,o)'),app.indexOf('function onlineTick(g,force'))+')');
const [host,guest]=pair(3);
guest.mirror=true;
host.inning=3;host.half='bottom';
for(let i=0;i<6;i++){
 host.changeHalf();
 guest.applyMirror(JSON.parse(JSON.stringify(onlineState(host,{pitchSeq:i}))));
 for(const key of ['inning','half','phase','outs','baseIds','bases'])assert.deepEqual(guest[key],host[key]);
}
console.log('PASS online extra innings, mirror, cap, decisive score and opt-out');
