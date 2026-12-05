// Real browser DOM pointer dispatch through the unmodified v323 bindFieldAim function.
// Isolated fixture: no full renderer, network, audio, or game UI boot.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8');
 const start=source.indexOf('function bindFieldAim(el){');
 const end=source.indexOf("bindFieldAim($('game-canvas'))",start);
 assert(start>=0&&end>start);
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:480,height:540},hasTouch:true});
 await page.setContent('<canvas id="surface" width="480" height="540" style="position:absolute;inset:0;touch-action:none"></canvas>');
 const result=await page.evaluate(code=>{
  const game={half:'top',inning:1,defending:true,phase:'aim',cursor:null,setCursor(x,y){this.cursor={x,y};}};
  const online=null,screen='game',settings={leftHanded:false,cursorShift:0,cursorLift:0};
  const renderer={screenToAim:(x,y)=>({x:2*x/480-1,y:2*y/540-1})};
  let swings=0;const swing=()=>swings++,unlockAudio=()=>{};
  const el=document.querySelector('#surface');
  // Synthetic touch pointer events have no active hardware pointer capture.
  // Stub only capture; all gesture state and event handlers are production source.
  el.setPointerCapture=()=>{};
  eval(code+'\nbindFieldAim(el);');
  const fire=(type,id,x,y)=>el.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:y,bubbles:true,cancelable:true}));
  fire('pointerdown',1,240,270);
  const center={...game.cursor};
  fire('pointermove',2,480,540);
  const ignored=game.cursor.x===center.x&&game.cursor.y===center.y;
  fire('pointermove',1,360,135);
  const drag={...game.cursor};
  fire('pointercancel',1,360,135);
  fire('pointerup',1,360,135);
  const cancel=game.touch===null&&swings===0;
  fire('pointerdown',3,240,270);
  fire('pointerup',3,360,135);
  return {center,ignored,drag,cancel,swings};
 },source.slice(start,end));
 assert.deepEqual(result.center,{x:0,y:0});assert.deepEqual(result.drag,{x:.5,y:-.5});assert(result.ignored&&result.cancel&&result.swings===1);
 console.log('WEB_POINTER_PASS '+JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
