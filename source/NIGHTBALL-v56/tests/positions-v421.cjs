const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=name=>fs.readFileSync(__dirname+'/../dist/'+name,'utf8');
const ctx={window:{}};
for(const file of ['position-ratings-2026.js','game.js','release-notes.js'])vm.runInNewContext(src(file),ctx);
const map=ctx.NightPositions26;
function check(p,pos,field,arm){
 const g={lineups:{home:[{...p,fieldPos:pos,field:100,arm:100}]}};
 const actual=ctx.window.NightGame.prototype.fielder.call(g,pos,'home');
 assert.deepEqual([actual.field,actual.arm],[field,arm],p.id+' '+pos);
}
const p={id:'npb-g-b8',pos:'RF',positions:['CF','OF']};
map.apply(p);map.apply(p);
assert.deepEqual([...p.positions],['RF','CF','OF','LF']);
check(p,'LF',100,100);
const q={id:'apbc-australia-b-379b0a5115',pos:'RF'};
check(q,'LF',77,87);
check(q,'CF',74,85);
check(q,'RF',100,100);
check(q,'C',61,87);
check({id:'unknown',pos:'LF'},'C',55,85);
const html=src('index.html'),sw=src('sw.js');
assert(html.indexOf('position-ratings-2026.js')<html.indexOf('player-roster-2026.js'));
for(const file of ['position-ratings-2026','player-roster-2026']){
 for(const s of [html,sw])assert(s.includes(file+'.js?v=421'));
}
const current=Number(src('app.js').match(/\bAPP_BUILD_VERSION\s*=\s*(\d+)/)?.[1]);
assert(current>=421);
for(const file of ['app','game','release-notes'])for(const s of [html,sw])assert(s.includes(file+'.js?v='+current));
if(process.argv[2]){
 const slots=JSON.parse(fs.readFileSync(process.argv[2]));
 const team={pitchers:[],batters:slots};
 Object.assign(ctx,{NightTeams:{all:[team],npb:[],kbo:[],international:[]},NightBios26:{},NightRecords26:{},NightValues26:{}});
 const before=structuredClone(slots);
 vm.runInNewContext(src('player-roster-2026.js'),ctx);
 let rated=0,values=0,added=0,partial=0;
 for(const [i,row] of slots.entries()){
  const original=before[i],d=map.get(row);
  if(d)rated++;
  for(const pos of original.positions)assert(row.positions.includes(pos));
  added+=row.positions.filter(pos=>pos!==row.pos&&!original.positions.includes(pos)).length;
  for(const [pos,n] of Object.entries(d||{})){
   assert(Number.isInteger(n)&&n>=0&&n<=100);
   values++;
   if(pos==='P'||row.pos==='P')continue;
   const f=map.full(row,pos)?1:n/100;
   if(f<1)partial++;
   const floor=pos==='C'?.55:.74;
   check(row,pos,Math.round(100*(floor+(1-floor)*f)),Math.round(100*(.85+.15*f)));
  }
 }
 console.log({rated,values,added,partial});
 assert.deepEqual([slots.length,rated,values,added],[1741,1701,3636,22]);
}
