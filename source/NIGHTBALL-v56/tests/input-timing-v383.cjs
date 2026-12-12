'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
for(const f of ['ratings-data','players','pennant','derby','game','input-timing'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'),{filename:f+'.js'});
const app=fs.readFileSync('dist/app.js','utf8');
const readFunction=(name,next)=>app.slice(app.indexOf(' function '+name),app.indexOf(next,app.indexOf(' function '+name)));
let wallNow=10000;
Object.defineProperty(global,'performance',{configurable:true,value:{now:()=>wallNow,timeOrigin:1700000000000}});
global.game=null;global.online=null;global.screen='game';
const nodes={modal:{hidden:true},swing:{disabled:false}},windowEvents={},documentEvents={};
global.$=id=>nodes[id]||{};global.renderPitchDirections={controller:null};global.onlineInputBlocked=()=>false;global.unlockAudio=()=>{};
global.settings={cursorShift:0,cursorLift:0,pitchCursorShift:32,pitchCursorLift:40,leftHanded:false};
global.renderer={screenToAim:(x,y)=>({x,y})};
global.addEventListener=(type,fn)=>(windowEvents[type]??=[]).push(fn);
global.document={hidden:false,addEventListener:(type,fn)=>(documentEvents[type]??=[]).push(fn)};
vm.runInThisContext(readFunction('swing(event)',' const types='));
vm.runInThisContext(readFunction('bindFieldAim(el)',' bindFieldAim($(\'game-canvas\'))'));
const handlers={};
const el={addEventListener:(type,fn)=>handlers[type]=fn,setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:480,height:540})};
bindFieldAim(el);
const buttonHandlers={};nodes.swing.addEventListener=(type,fn)=>buttonHandlers[type]=fn;
global.utilityTab='';global.modalKind='';document.body={};
vm.runInThisContext(app.slice(app.indexOf(" $('swing').addEventListener('pointerdown'"),app.indexOf(' const releases=',app.indexOf(" $('swing').addEventListener('pointerdown'"))));
const event=(type,extra={})=>({type,pointerId:1,pointerType:'mouse',button:0,isPrimary:true,clientX:game?.pitch?.targetX||0,clientY:game?.pitch?.targetY||0,timeStamp:wallNow,preventDefault(){},...extra});
function make({assist=false,windup=false,mirror=false,quality=true}={}){
 const g=new NightGame('match','standard',()=>{},{userHome:true,weather:'clear',wind:0,conditionSeed:'bbg',qualityMatch:quality});
 g.half='bottom';g.battingAssist=assist;g.power=false;g.bases=[false,false,false];
 g.createPitch({id:'fast'},{x:0,y:0});g.setPhase(windup?'windup':'pitch');g.cursor={x:g.pitch.targetX,y:g.pitch.targetY};
 if(mirror){g.mirror=true;g._ptBase=0;g._ptAt=wallNow;g.mirrorSend=m=>{g.sent=m;return true;};}
 game=g;return g;
}
function step(g,dt){const f=NightInputTiming.begin(g,wallNow,wallNow+dt);wallNow+=dt;if(g.mirror)g.mirrorTick(dt);else g.update(dt);NightInputTiming.end(g,f);}
function simulate(hz,time,{assist=false,windup=false,relative=false,mirror=false,irregular=false,postFrame=false}={}){
 wallNow=10000;const g=make({assist,windup,mirror});const duration=g.pitch.duration;
 const arrival=assist?.62*duration+(.38*duration)/.76:duration;
 const at=(windup?g.pitch.windupMs:0)+(relative?arrival+time:time),base=wallNow;
 handlers.pointerdown(event('pointerdown'));let i=0;
 while(true){const dt=irregular?[9,22,13,31,7,18,11][i++%7]:1000/hz;if(wallNow-base+dt>=at)break;step(g,dt);}
 const eventTime=base+at;
 if(postFrame){step(g,Math.min(45,eventTime-wallNow+3));handlers.pointerup(event('pointerup',{timeStamp:eventTime}));}
 else{wallNow=eventTime;handlers.pointerup(event('pointerup'));}
 return {g,value:{phase:g.phase,perfect:g.hit?.perfect??null,angle:g.hit?.sprayAngle===0?0:g.hit?.sprayAngle??null,kmh:g.hit?.exitKmh??null,delta:g.sent?Math.round(g.sent.delta*1e10)/1e10:null}};
}
const oldRandom=Math.random;Math.random=()=>.5;
try{
 const rates=[30,60,90,120];let comparisons=0;
 for(const at of [697,818]){
  const rows=rates.map(hz=>({hz,...simulate(hz,at).value}));for(const row of rows.slice(1))assert.deepEqual({...row,hz:30},rows[0]);
  console.log('timestamped UI',at,JSON.stringify(rows));
 }
 for(const assist of [false,true])for(const windup of [false,true])for(let offset=-140;offset<=140;offset+=2){
  const ref=simulate(120,offset,{relative:true,assist,windup}).value;
  for(const hz of rates){assert.deepEqual(simulate(hz,offset,{relative:true,assist,windup}).value,ref,JSON.stringify({hz,offset,assist,windup}));comparisons++;}
  assert.deepEqual(simulate(60,offset,{relative:true,assist,windup,irregular:true}).value,ref);
 }
 // A queued event evaluated inside a retained segment agrees with an event
 // delivered between frames. No extra update() is called by the UI handler.
 for(const at of [697,730,790])assert.deepEqual(simulate(60,at,{postFrame:true}).value,simulate(120,at).value);
 for(const hz of rates)assert.deepEqual(simulate(hz,697,{mirror:true}).value,simulate(120,697,{mirror:true}).value);
 // All production entry points pass the event timestamp, not an extra frame.
 const entryResults=[];
 for(const entry of ['button','keyboard','assistive','mouse','pen','right-thumb','left-thumb']){
  wallNow=10000;const g=make();for(let i=0;i<40;i++)step(g,1000/60);wallNow=10697;
  if(entry==='button'){buttonHandlers.pointerdown(event('pointerdown'));buttonHandlers.click(event('click',{detail:1}));}
  else if(entry==='keyboard')documentEvents.keydown.forEach(fn=>fn(event('keydown',{code:'Space',target:document.body,repeat:false})));
  else if(entry==='assistive')buttonHandlers.click(event('click',{detail:0}));
  else{settings.leftHanded=entry==='left-thumb';settings.cursorShift=entry.includes('thumb')?17:0;settings.cursorLift=entry.includes('thumb')?37:0;const x=g.pitch.targetX-(settings.leftHanded?settings.cursorShift:-settings.cursorShift),y=g.pitch.targetY+settings.cursorLift;const opts={pointerType:entry==='pen'?'pen':entry.includes('thumb')?'touch':'mouse',clientX:x,clientY:y};handlers.pointerdown(event('pointerdown',opts));handlers.pointerup(event('pointerup',opts));}
  assert(g.pitch.inputEvaluation,'timestamp recorded for '+entry);entryResults.push([g.phase,g.hit?.perfect,g.hit?.sprayAngle,g.hit?.exitKmh,g.session.swings]);
 }
 for(const row of entryResults)assert.deepEqual(row,entryResults[0]);settings.leftHanded=false;settings.cursorShift=settings.cursorLift=0;
 // Integrating across both assist boundaries cannot depend on the subdivision.
 for(const start of [0,619.999999,620,800,1119.999999,1120]){
  const whole=NightGame.advancePitchTime(start,800,1000,true);let tiny=start;
  for(let i=0;i<800;i++)tiny=NightGame.advancePitchTime(tiny,1,1000,true);
  assert(Math.abs(whole-tiny)<1e-7);
 }
 const cancellation=[
  ()=>handlers.pointercancel(event('pointercancel')),
  ()=>handlers.lostpointercapture(event('lostpointercapture')),
  ()=>handlers.pointerdown(event('pointerdown',{pointerId:2})),
  ()=>windowEvents.blur.forEach(fn=>fn()),
  ()=>windowEvents.resize.forEach(fn=>fn()),
  ()=>{document.hidden=true;documentEvents.visibilitychange.forEach(fn=>fn());document.hidden=false;},
  ()=>{game.paused=true;},()=>{game.paused=true;step(game,16);game.paused=false;},()=>NightInputTiming.reset(game,'modal'),()=>{nodes.modal.hidden=false;},
  ()=>{game.createPitch({id:'fast'},{x:0,y:0});game.setPhase('pitch');},
  ()=>{game.half='top';},()=>{game.balls++;},()=>{online={sync:{epoch:1}};}
 ];
 for(const cancel of cancellation){wallNow=10000;online=null;nodes.modal.hidden=true;const g=make();handlers.pointerdown(event('pointerdown'));step(g,20);cancel();handlers.pointerup(event('pointerup'));assert(!g.pitch.swung,'cancelled gesture must not swing');}
 online=null;nodes.modal.hidden=true;
 // Invalid coalesced samples never replace the final release coordinates.
 wallNow=10000;let coalesced=make();handlers.pointerdown(event('pointerdown'));step(coalesced,20);handlers.pointermove(event('pointermove',{clientX:.2,getCoalescedEvents:()=>[{clientX:999,clientY:999,timeStamp:1}]}));assert.equal(coalesced.cursor.x,.2);handlers.pointercancel(event('pointercancel'));
 wallNow=10000;let g=make();step(g,20);let inp=NightInputTiming.input(g,{timeStamp:wallNow});assert.equal(g.swing(inp),true);assert.equal(g.swing(inp),false,'one input one attempt');
 wallNow=10000;g=make();step(g,20);step(g,1000);assert(NightInputTiming.input(g,{timeStamp:10010}).rejected,'discard the interval capped after a long stall');
 assert.equal(NightInputTiming.normalizeEventTime({timeStamp:1700000010000},10000,1700000000000).time,10000);
 assert(NightInputTiming.normalizeEventTime({timeStamp:0},10000).fallback);
 assert(NightInputTiming.normalizeEventTime({timeStamp:NaN},10000).fallback);
 assert(NightInputTiming.normalizeEventTime({timeStamp:999999},10000).fallback);
 assert.equal(NightInputTiming.normalizeEventTime({timeStamp:100},10000).time,null);
 wallNow=10000;g=make({quality:false});assert.equal(NightInputTiming.input(g,{timeStamp:wallNow}),undefined);assert(g.swing(),'legacy no-argument API');
 console.log('PASS v383: '+comparisons+' UI-event Hz/assist/windup comparisons; irregular clocks, queued events, mirror deltas, cancellations, discontinuities and legacy API');
}finally{Math.random=oldRandom;}
