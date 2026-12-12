'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const repo=path.resolve(__dirname,'..'),roots={baseline:path.resolve(repo,'../bbg-baseline/source/NIGHTBALL-v56'),current:path.resolve(repo,'source/NIGHTBALL-v56')};
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const methods=['boardTap','boardRequest','boardRespond','updateBoardExtension','beginBoardExtraInning','finish'];
const loaded={};
for(const [label,root] of Object.entries(roots)){
 const context=vm.createContext({console,Math:Object.create(Math),Date,structuredClone,setTimeout,clearTimeout});context.window=context;
 for(const file of ['ratings-data','players','pennant','apbc-data','apbc-candidates','apbc-tournament','derby','real-board','match-ready','game','online-codec'])vm.runInContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),context,{filename:label+'/'+file+'.js'});
 loaded[label]={root,context,Game:context.NightGame,app:fs.readFileSync(path.join(root,'dist/app.js'),'utf8')};
}
const cuts={
 offerUI:[' function updateBoardExtension(g){'," $('board-extension-overlay').addEventListener('pointerup'"],
 pointerInput:[" $('board-extension-overlay').addEventListener('pointerup'"," $('board-extension-overlay').addEventListener('click'"],
 responseInput:[" $('board-extension-overlay').addEventListener('click'",' function updateUI(){'],
 sendInput:[' function onlineSendGameInput(msg){',' function onlineRequestSub(msg){'],
 receiveExtra:["    if(m.t==='board-extra'){","    if(m.t==='cut-skip')"],
 receiveEnd:["   else if(m.t==='end'){"," // The guest's innings"]
};
const report={limits:'Source equality and real-engine timing counterexamples. These do not prove a particular browser timer/RAF schedule or exclude a renderer-performance regression; identical browser runs are separately required.',methods:{},app:{},cases:{}};
for(const name of methods){const sources=Object.values(loaded).map(x=>x.Game.prototype[name].toString());report.methods[name]={equal:sources[0]===sources[1],hashes:sources.map(hash)};}
for(const [name,[start,end]] of Object.entries(cuts)){
 const sources=Object.values(loaded).map(x=>{const a=x.app.indexOf(start),b=x.app.indexOf(end,a+start.length);assert(a>=0&&b>a,name);return x.app.slice(a,b);});report.app[name]={equal:sources[0]===sources[1],hashes:sources.map(hash)};
}
const sequences={steadyEight:[0,100,200,300,400,500,600,700],threeFrameGroups:[0,0,0,1400,1400,2233,2233,2233],slowBeyondWindow:[0,700,1400,2100,2800,3500,4200,4900]};
for(const [name,times] of Object.entries(sequences)){
 report.cases[name]={};
 for(const [label,{Game}] of Object.entries(loaded)){
  const g=new Game('match','standard',()=>{},{realBoard:true,boardLocal:true,innings:3,userHome:false});g.onlineGame=true;g.inning=g.totalInnings;g.half='bottom';g.awayScore=0;g.homeScore=3;g.finish();
  const taps=[];let previous=0;
  for(const at of times){g.update(at-previous);previous=at;const before={phase:g.phase,phaseTime:g.phaseTime,stage:g.boardExtension?.stage,taps:g.boardExtension?.taps||0,tapAt:g.boardExtension?.tapAt};const accepted=g.boardTap('away');taps.push({at,before,accepted,after:{phase:g.phase,phaseTime:g.phaseTime,stage:g.boardExtension?.stage,taps:g.boardExtension?.taps||0,tapAt:g.boardExtension?.tapAt}});}
  const beforeDeadline=structuredClone(g.boardExtension);g.update(Math.max(0,5000-previous));report.cases[name][label]={accepted:taps.filter(t=>t.accepted).length,beforeDeadline,final:{phase:g.phase,extension:g.boardExtension},taps};
 }
 assert.equal(JSON.stringify(report.cases[name].current),JSON.stringify(report.cases[name].baseline),name+' is unchanged across versions');
}
assert.equal(report.cases.steadyEight.current.accepted,8);assert.equal(report.cases.steadyEight.current.final.extension.stage,'request');
assert.equal(report.cases.threeFrameGroups.current.accepted,3);assert.equal(report.cases.threeFrameGroups.current.beforeDeadline.tapAt,2233);assert.equal(report.cases.threeFrameGroups.current.final.phase,'ended');assert.equal(report.cases.threeFrameGroups.current.final.extension,null);
assert(Object.values(report.methods).every(x=>x.equal));assert(Object.values(report.app).every(x=>x.equal));
fs.writeFileSync(path.join(__dirname,'board-timing-v382-v383.json'),JSON.stringify(report,null,2));
console.log('PASS 6 engine methods + 6 UI/online blocks are byte-identical; real engines agree on 8 accepted steady taps, 3 accepted grouped-frame taps at 2233 ms followed by expiry, and 2.5 s reset/4.5 s expiry. Browser causality remains to be measured.');
