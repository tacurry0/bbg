const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');global.window=global;
for(const file of ['ratings-data','players','pennant','game','online-codec'])vm.runInThisContext(fs.readFileSync(path.join(root,'dist',file+'.js'),'utf8'),{filename:file+'.js'});
function game(opts={}){
 const g=new NightGame('match','standard',()=>{},{userHome:true,controlDefenders:true,weather:'clear',conditionSeed:'defense-control-v304',...opts});
 g.half='top';g.phase='aim';g.broadcastIntro=null;g.weather='clear';g.wind=0;return g;
}
function contact(g,first=false){
 g.bases=[first,false,false];g.baseIds=[first?g.lineups[g.side][5].id:null,null,null];
 g.startField(28,0,0,true);g.field.ball.bounces=1;g.field.foul=false;g.field.fairStatus='fair';
}
function secure(g,i,x,y){
 const p=g.field.fielders[i];p.x=x;p.y=y;g.field.ball.x=x;g.field.ball.y=y;g.secureManualBall(i,false);g.field.manual.recovery=0;
 return p;
}
function tick(g,n=1){for(let i=0;i<n&&g.phase==='field'&&!g.field.resolved;i++)g.updateField(.01);}
const random=Math.random;Math.random=()=>.5;
try{
 // Alignment is applied to the same initial positions that the 3D renderer uses.
 const g=game(),normal=g.defensiveFieldPositions;
 assert(g.setDefenseAlignment('in'));assert.equal(g.defensiveFieldPositions[2][2],normal[2][2]-5);
 g.bases[0]=true;assert(g.setDefenseAlignment('double'));const dp=g.defensiveFieldPositions;assert(Math.abs(dp[3][1])<Math.abs(normal[3][1]));assert(Math.abs(dp[4][1])<Math.abs(normal[4][1]));
 contact(g,true);assert.equal(g.field.fielders[3].startX,dp[3][1]);assert(!g.setDefenseAlignment('normal'));assert(!g.commandDefenseBase(0));assert(!g.commandDefenseBase(5));
 assert(g.commandDefenseBase(2));assert.equal(g.field.manual.defenseTarget,2);assert(g.commandDefenseBase(1));assert.equal(g.field.manual.defenseTarget,1);
 // A First-baseman next to the bag takes the ball there, not a needless throw.
 const run=game();contact(run);const base=run.baseCoords[1];
 secure(run,2,base.x+1,base.y+1);assert(run.commandDefenseBase(1));
 assert(run.directedThrowPlan(1).run);tick(run,100);assert.equal(run.outs,1);assert(!run.field.throw);assert.equal(run.field.manual.outs[0].type,'batter');
 // A shortstop takes the requested first-base throw, not the auto-selected pivot.
 const direct=game();contact(direct,true);secure(direct,4,-13,36);assert(direct.commandDefenseBase(1));
 const plan=direct.directedThrowPlan(1);assert(!plan.run);assert.equal(plan.plan.receiver,2);
 tick(direct);assert.equal(direct.field.throw.base,1);
 // Queued second throw remains pending until the current ball reaches its receiver.
 // Isolate the queued command from the roster's close first-base race: the
 // default batter now arrives 14 ms before the second throw in both v382/v383.
 const rel=game();contact(rel,true);rel.field.runners.find(r=>r.batter).speed=7.5;secure(rel,5,-22,24);assert(rel.commandDefenseBase(2));tick(rel);
 assert.equal(rel.field.throw.base,2);for(let i=0;i<300&&rel.field.throw?.pendingPrepare;i++)tick(rel);assert(rel.field.throw&&!rel.field.throw.pendingPrepare);assert(rel.commandDefenseBase(1));assert.equal(rel.field.manual.defenseTarget,1);
 tick(rel,500);assert(rel.field.resolved);const arrivals=rel.playEvents.filter(e=>e.type==='throw-arrival'&&e.caught).map(e=>e.base);assert.deepEqual(arrivals.slice(0,2),[2,1]);assert.equal(rel.outs,2);
 // A faster runner must remain safe even though the same two commands arrive.
 const race=game();contact(race,true);race.field.runners.find(r=>r.batter).speed=8.4;secure(race,5,-22,24);assert(race.commandDefenseBase(2));tick(race);
 for(let i=0;i<300&&race.field.throw?.pendingPrepare;i++)tick(race);assert(race.commandDefenseBase(1));tick(race,500);assert(race.field.resolved);assert.equal(race.outs,1);assert(!race.field.runners.find(r=>r.batter).out);
 assert.deepEqual(race.playEvents.filter(e=>e.type==='throw-arrival'&&e.caught).map(e=>e.base).slice(0,2),[2,1]);
 // Do not invent a force out at an empty base, or allow a command after the play.
 const safe=game();contact(safe);secure(safe,4,-13,36);assert(safe.commandDefenseBase(3));tick(safe,240);assert(!safe.field.manual.outs.some(o=>o.type==='force'));
 const auto=game();contact(auto);assert(auto.setAutoDefense(true));assert(!auto.canDirectDefense);assert(!auto.commandDefenseBase(1));tick(auto,3000);assert(auto.field.resolved);
 const fallback=game();contact(fallback);tick(fallback,3000);assert(fallback.field.resolved);
 const attack=game();attack.half='bottom';contact(attack);assert(!attack.canDirectDefense);assert(!attack.commandDefenseBase(1));
 // Host uses the remote defender's own alignment, not its local selection.
 const host=game({remoteSide:'away'});host.half='bottom';host.remotePitching=true;host.bases[0]=true;assert(host.setDefenseAlignment('double',true));assert.equal(host.activeDefenseAlignment,'double');
 contact(host,true);assert(!host.commandDefenseBase(2));assert(host.commandDefenseBase(2,true));assert.equal(host.field.manual.defenseTarget,2);
 const mirror=game();mirror.mirror=true;const packets=[];mirror.mirrorSend=m=>{packets.push(m);return true;};
 assert(mirror.setDefenseAlignment('in'));assert.equal(packets.at(-1).t,'defense-alignment');contact(mirror);assert(mirror.commandDefenseBase(2));assert.equal(packets.at(-1).t,'defense-base');assert.equal(packets.at(-1).base,2);assert.equal(mirror.field.manual.defenseTarget,undefined,'only host mutates physics');
 mirror.paused=true;assert(!mirror.commandDefenseBase(3));
 // The field codec carries the pending and active base across pose deltas.
 const wire=NightOnlineCodec.fieldWire(host.field);assert.equal(wire.manual.defenseTarget,2);
 const source=fs.readFileSync(path.join(root,'dist/app.js'),'utf8');assert(source.includes("m.t==='defense-base'")&&source.includes('g.commandDefenseBase(m.base,true,m.power===true)'));
 console.log('PASS v304: alignment preview, base selection, self-run vs throw, queued relay, legality, auto fallback and online authority');
}finally{Math.random=random;}
// Browser-independent DOM input check: all four base buttons route the correct
// base; an input lock prevents the click, and attack mode keeps runner gestures.
(async()=>{
 const {renderRunnerMap,bindRunnerMap}=await import('../dist/runner-map.js');
 const g=game();contact(g);const controls={buttons:[],hidden:false,classList:{},querySelectorAll(){return this.buttons;},set innerHTML(v){this.buttons=[...v.matchAll(/data-defense-base="(\d|relay)"/g)].map(m=>({dataset:{defenseBase:m[1]},attrs:{},classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k]??null;}}));}};
 global.document={createElement:()=>controls};let exists=false;
 const markers={innerHTML:''},guide={innerHTML:''},handlers={},el={dataset:{},hidden:false,classList:{toggle(){}},setAttribute(){},addEventListener(k,fn){handlers[k]=fn;},append(){exists=true;},querySelector(q){return q==='svg'?{}:q==='.runner-map-markers'?markers:q==='.runner-map-guide'?guide:q==='.defense-bases'&&exists?controls:null;}};
 let allowed=true,sounds=0;bindRunnerMap(el,()=>g,()=>sounds++,()=>allowed);
 renderRunnerMap(el,g);assert.equal(controls.buttons.length,5);
 for(const button of controls.buttons){
  handlers.click({target:{closest:()=>button},preventDefault(){},stopPropagation(){}});renderRunnerMap(el,g);
  assert.equal(g.field.manual.defenseTarget,button.dataset.defenseBase==='relay'?'relay':Number(button.dataset.defenseBase));assert.equal(button.attrs['aria-pressed'],'true');
 }
 allowed=false;handlers.click({target:{closest:()=>controls.buttons[0]},preventDefault(){},stopPropagation(){}});assert.equal(g.field.manual.defenseTarget,'relay');
 assert.equal(sounds,5);g.phase='result';renderRunnerMap(el,g);assert(controls.hidden);
 delete global.document;console.log('PASS v304: diamond touch targets, active selection, replay/network lock and phase cleanup');
})().catch(e=>{console.error(e);process.exitCode=1;});

// v306: exercise the actual HUD handler (including switching and deselection)
// against game state, plus the guest's absolute alignment messages.
{
 const source=fs.readFileSync(path.join(root,'dist/app.js'),'utf8'),html=fs.readFileSync(path.join(root,'dist/index.html'),'utf8');
 const markup=html.match(/<div id="defense-shifts".*?<\/div>/s)[0];
 const buttons=[...markup.matchAll(/data-alignment="([^"]+)"(?: data-situational-alignment data-label="[^"]+")? aria-pressed="([^"]+)">([^<]+)<\/button>/g)].map(([,alignment,pressed,label])=>({dataset:{alignment},pressed,label,setAttribute(k,v){if(k==='aria-pressed')this.pressed=v;}}));
 assert.deepEqual(buttons.map(b=>b.dataset.alignment),['deep','in','speed']);assert.equal(buttons[0].label,'長打警戒');assert(buttons.every(b=>b.pressed==='false'));
 let handler,blocked=false,taps=0,ticks=0,modalHtml='';
 const el={hidden:true,querySelector:()=>buttons[2],querySelectorAll:()=>buttons,addEventListener:(type,fn)=>{assert.equal(type,'click');handler=fn;}};
 const ctx=vm.createContext({window:{},game:game(),$:id=>{assert.equal(id,'defense-shifts');return el;},review:{playback:false},onlineInputBlocked:()=>blocked,sound:()=>taps++,onlineMatchActive:()=>true,online:{role:'host'},onlineTick:()=>ticks++,onlineOwnsMenu:()=>true,modalTitle:()=>'',modal:s=>{modalHtml=s;}});
 vm.runInContext(source.slice(source.indexOf(' function defenseSituation('),source.indexOf(' function updateRunningUI(')),ctx);
 vm.runInContext(source.slice(source.indexOf(' function tacticsModal('),source.indexOf('\n',source.indexOf(' function tacticsModal('))),ctx);
 const update=()=>ctx.updateDefenseShifts(ctx.game),click=i=>handler({target:{closest:()=>buttons[i]}}),pressed=()=>buttons.map(b=>b.pressed==='true'),normal=ctx.game.defensiveFieldPositions;
 update();assert(!el.hidden);assert.deepEqual(pressed(),[false,false,false]);
 click(0);assert.equal(ctx.game.defense,'deep');assert.deepEqual(pressed(),[true,false,false]);
 for(let i=6;i<9;i++)assert.equal(ctx.game.defensiveFieldPositions[i][2],normal[i][2]+10);
 assert.deepEqual(ctx.game.defensiveFieldPositions.slice(0,6),normal.slice(0,6));
 click(0);assert.equal(ctx.game.defense,'normal');assert.deepEqual(pressed(),[false,false,false]);assert.deepEqual(ctx.game.defensiveFieldPositions,normal);
 click(1);assert.deepEqual(pressed(),[false,true,false]);click(2);assert.deepEqual(pressed(),[false,false,true]);click(2);assert.deepEqual(pressed(),[false,false,false]);
 assert.equal(taps,5);assert.equal(ticks,5);
 blocked=true;update();assert(el.hidden);click(0);assert.equal(ctx.game.defense,'normal');blocked=false;
 ctx.tacticsModal();assert(!modalHtml.includes('data-defense="normal"'));assert.equal((modalHtml.match(/data-defense="[^"]+" aria-pressed="false"/g)||[]).length,3);
 ctx.game.defense=ctx.nextDefenseAlignment(ctx.game,'deep');ctx.tacticsModal();assert(modalHtml.includes('data-defense="deep" aria-pressed="true"'));
 ctx.game.defense=ctx.nextDefenseAlignment(ctx.game,'deep');ctx.tacticsModal();assert.equal((modalHtml.match(/data-defense="[^"]+" aria-pressed="false"/g)||[]).length,3);
 // Guest clicks send explicit values, which can safely be applied repeatedly
 // by the host without toggling the host state a second time.
 ctx.game=game();ctx.game.mirror=true;ctx.online.role='guest';const packets=[];ctx.game.mirrorSend=m=>{packets.push(m);return true;};
 update();click(0);click(0);click(1);click(2);click(2);
 assert.deepEqual(packets.map(p=>p.alignment),['deep','normal','in','speed','normal']);
 const host=game({remoteSide:'away'});host.half='bottom';host.remotePitching=true;
 for(const p of packets){assert(host.setDefenseAlignment(p.alignment,true));assert(host.setDefenseAlignment(p.alignment,true));assert.equal(host.activeDefenseAlignment,p.alignment);}
 assert.equal(host.activeDefenseAlignment,'normal');
 ctx.game.mirrorSend=()=>false;click(0);assert.equal(ctx.game.defense,'normal');assert.deepEqual(pressed(),[false,false,false]);
 // All three base-occupancy cases, including all combinations with first occupied.
 ctx.game=game();ctx.online.role='host';const n=ctx.game.defensiveFieldPositions;
 for(let mask=0;mask<8;mask++){
  ctx.game.bases=[!!(mask&1),!!(mask&2),!!(mask&4)];ctx.game.normalizeDefenseAlignments();update();
  const expected=mask&1?'double':mask?'outfield-in':'speed';
  assert.equal(buttons[2].dataset.alignment,expected);assert.equal(buttons[2].textContent,mask&1?'ゲッツー':mask?'外野前進':'俊足警戒');
  assert(!ctx.game.validDefenseAlignment(expected==='double'?'speed':'double'));
  click(2);assert.equal(ctx.game.activeDefenseAlignment,expected);
  const field=ctx.game.defensiveFieldPositions;
  if(expected==='speed'){assert.equal(field[2][2],n[2][2]-7);assert.equal(field[5][2],n[5][2]-7);}
  if(expected==='outfield-in')for(let i=6;i<9;i++)assert.equal(field[i][2],n[i][2]-10);
  click(2);assert.equal(ctx.game.defense,'normal');
 }
 ctx.game.bases=[true,false,false];update();click(2);ctx.game.bases=[false,true,false];ctx.game.normalizeDefenseAlignments();update();assert.deepEqual(pressed(),[false,false,false]);assert.equal(ctx.game.defense,'normal');
 console.log('PASS v307: all eight base states, actual defensive positioning and invalid shift reset');
 console.log('PASS v306: initial unselected, deep placement, toggle/switch, tactics menu, input lock and idempotent guest-to-host alignment');
}
