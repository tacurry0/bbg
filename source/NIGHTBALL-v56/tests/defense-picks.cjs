const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=n=>fs.readFileSync(__dirname+'/../dist/'+n,'utf8');
global.window=global;
for(const n of ['game.js','position-ratings-2026.js'])vm.runInThisContext(read(n));
const app=read('app.js');
vm.runInThisContext(app.slice(app.indexOf(' function defensiveFit('),app.indexOf(' function playerTile(')));
  const active=['LF','CF','RF','C','DH'].map(pos=>({pos:'RF',fieldPos:pos,id:pos,name:pos}));
  const bench=[{id:'b',name:'複数適性',pos:'LF',positions:['LF','CF']},{id:'apbc-australia-b-379b0a5115',pos:'RF',name:'経験あり'}];
  Object.assign(window,{positionOptions:['LF','CF','RF','C','DH'],uiEscape:String,NightSquad:{label:String},positionOption:(_,p)=>p,batSkills:()=> 'A B C',$:id=>document.getElementById(id)});
  window.game=Object.assign(Object.create(NightGame.prototype),{mode:'match',phase:'aim',outs:0,outsNeeded:3,userHome:true,half:'top',lineups:{home:active},teams:{home:{batters:[...active,...bench]}},participants:{home:[]},removedPlayers:{home:[]},substitutions:[],notify(){}});

const html=defensePicks(game,'home',true);
const buttons=Array.from(html.matchAll(/data-def-pick="([^"]+)" data-out="([^"]+)" aria-pressed="false"([^>]*)>/g),([,defPick,out,attrs])=>{
 const classes=new Set();
 return {dataset:{defPick,out},disabled:attrs.includes('disabled'),classes,
 classList:{add:c=>classes.add(c),remove:(...a)=>a.forEach(c=>classes.delete(c))},
 querySelector:()=>({dataset:{}}),setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]}};
});
const confirm={dataset:{}};
global.$=()=>({querySelectorAll:()=>buttons,querySelector:()=>confirm});
const tap=id=>defensePick(buttons.find(b=>b.dataset.defPick===id));
const ids=type=>buttons.filter(b=>b.classes.has('fit-'+type)).map(b=>b.dataset.defPick);
tap('LF');assert.deepEqual(ids('full'),['b']);assert.deepEqual(ids('partial'),['apbc-australia-b-379b0a5115']);
tap('LF');assert.deepEqual(ids('full'),[]);
tap('b');assert.deepEqual(ids('full'),['LF','CF']);
tap('C');assert(confirm.disabled);
tap('CF');assert(!confirm.disabled);
assert(!game.changeFielder('DH','b')&&!game.changeFielder('C','b'));
assert(game.changeFielder(confirm.dataset.outId,confirm.dataset.inId));
assert.equal(game.lineups.home[1].fieldPos,'CF');
assert(!game.bench().some(p=>p.id==='CF'));
console.log('PASS defense picks');
