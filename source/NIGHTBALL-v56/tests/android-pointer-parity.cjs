// Independent Web v323 input expectations using the actual source handlers and
// NightGame.swing/setCursor. Native lifecycle checks run separately. This is not
// a hardware latency, renderer, or end-to-end Web/native parity measurement.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const between=(source,start,end)=>{
 const a=source.indexOf(start),b=source.indexOf(end,a+start.length);
 assert(a>=0&&b>a,'pinned source block missing: '+start);
 return source.slice(a,b);
};
(async()=>{
 const app=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8');
 const engine=fs.readFileSync(path.join(__dirname,'../dist/game.js'),'utf8');
 const code={
  field:between(app,'function bindFieldAim(el){',"bindFieldAim($('game-canvas'))"),
  action:between(app,'function swing(){if(game?.broadcastIntro',' const types=NightGame.TYPES;'),
  buttonsAndKeys:between(app,"$('swing').addEventListener('pointerdown'",' const releases='),
  swing:engine.match(/^ swing\(\)\{[^\n]+\}/m)?.[0],
  cursor:engine.match(/^ setCursor\(x,y\)\{[^\n]+\}/m)?.[0]
 };
 assert(code.swing&&code.cursor,'pinned NightGame input methods missing');
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:480,height:540},hasTouch:true});
  await page.setContent('<body style="margin:0"><canvas id="game-canvas" width="480" height="540" style="position:absolute;inset:0;touch-action:none"></canvas><button id="swing">Swing</button><div id="aim-pad"></div><div id="modal" hidden></div></body>');
  const result=await page.evaluate(code=>{
   const $=id=>document.getElementById(id),el=$('game-canvas');
   const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
   const referenceSwing=new Function('return ({'+code.swing+'}).swing;')();
   const referenceCursor=new Function('clamp','return ({'+code.cursor+'}).setCursor;')(clamp);
   const online=null,screen='game',utilityTab=null,modalKind='';
   const settings={leftHanded:false,cursorShift:0,cursorLift:0};
   // Isolate handler offsets/final coordinates from the Three.js projection.
   const renderer={screenToAim:(x,y)=>({x:2*x/480-1,y:2*y/540-1})};
   const unlockAudio=()=>{},onlineInputBlocked=()=>false,updatePad=()=>{};
   const unexpected=()=>{throw Error('unrelated UI route in input fixture');};
   const utilityBack=unexpected,closeModal=unexpected,continueHalf=unexpected;
   const pause=()=>{game.paused=!game.paused;};
   let game,attempts=[],swingInvocations=0;
   const reset=()=>{
    attempts=[];swingInvocations=0;
    Object.assign(settings,{leftHanded:false,cursorShift:0,cursorLift:0});
    game={half:'top',inning:1,defending:false,phase:'pitch',paused:false,
     cursor:{x:0,y:0},pitch:{progress:.94,swung:false},power:false,
     setCursor:referenceCursor,
     swing(){swingInvocations++;return referenceSwing.call(this);},
     // Stop at the real swing -> attempt boundary; contact physics is separate.
     attempt(aim,power,delta,cpu){
      attempts.push({aim:{...aim},power,delta,cpu});
      this.pitch.swung=true;this.phase='field';
     }
    };
    $('swing').disabled=false;
   };
   // Synthetic DOM pointers cannot acquire hardware capture. Only capture is
   // stubbed; ownership, cancellation, and stale-state guards are source code.
   el.setPointerCapture=()=>{};
   eval(code.action+'\n'+code.field+'\nbindFieldAim(el);\n'+code.buttonsAndKeys);
   const pointer=(type,id,x,y,target=el,pointerType='touch')=>target.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType,button:0,clientX:x,clientY:y,bubbles:true,cancelable:true}));
   const key=(type,code,key,repeat=false)=>document.body.dispatchEvent(new KeyboardEvent(type,{code,key,repeat,bubbles:true,cancelable:true}));
   const snapshot=()=>({aim:{...game.cursor},attempts:attempts.map(a=>({...a,aim:{...a.aim}})),calls:swingInvocations,touchCleared:game.touch==null});
   const cases={};
   reset();pointer('pointerdown',1,240,270);
   const center={...game.cursor};
   pointer('pointerdown',2,480,540);pointer('pointermove',2,480,540);pointer('pointerup',2,480,540);
   cases.secondPointer={center,...snapshot()};
   pointer('pointermove',1,300,200);cases.fieldMove=snapshot();
   pointer('pointerup',1,360,135);cases.fieldRelease=snapshot();
   pointer('pointerup',1,0,0);cases.duplicateRelease=snapshot();
   for(const type of ['pointercancel','lostpointercapture']){
    reset();pointer('pointerdown',3,240,270);pointer(type,3,360,135);pointer('pointerup',3,360,135);
    cases[type]=snapshot();
   }
   reset();pointer('pointerdown',4,240,270);game.half='bottom';
   pointer('pointerup',4,360,135);cases.staleHalf=snapshot();
   reset();pointer('pointerdown',5,240,270);game.paused=true;
   pointer('pointerup',5,360,135);cases.pausedRelease=snapshot();
   for(const [name,leftHanded,pointerType] of [['rightThumb',false,'touch'],['leftThumb',true,'touch'],['mouse',false,'mouse'],['pen',false,'pen']]){
    reset();Object.assign(settings,{leftHanded,cursorShift:64,cursorLift:80});
    pointer('pointerdown',6,240,270,el,pointerType);cases[name]=snapshot();
    pointer('pointercancel',6,240,270,el,pointerType);
   }
   reset();Object.assign(settings,{cursorShift:140,cursorLift:160});
   pointer('pointerdown',7,240,270);cases.maximumOffset=snapshot();pointer('pointercancel',7,240,270);
   reset();pointer('pointerdown',8,240,270,$('swing'));cases.buttonDown=snapshot();
   game.pitch.progress=1.1;pointer('pointerup',8,240,270,$('swing'));
   $('swing').dispatchEvent(new MouseEvent('click',{detail:1,bubbles:true}));
   cases.buttonUpAndSyntheticClick=snapshot();
   reset();pointer('pointerdown',9,300,200);pointer('pointerdown',10,0,0,$('swing'));
   cases.secondFingerButton=snapshot();pointer('pointerup',10,0,0,$('swing'));pointer('pointerup',9,360,135);
   // Web calls swing again on field up; the real NightGame.swing guard rejects
   // a second attempt. Keep invocation count distinct from accepted attempts.
   cases.fieldUpAfterButton=snapshot();
   for(const [code,keyName] of [['Space',' '],['Enter','Enter']]){
    reset();key('keydown',code,keyName,true);cases[code+'RepeatBeforeDown']=snapshot();
    key('keydown',code,keyName);cases[code+'Down']=snapshot();game.pitch.progress=1.1;
    key('keydown',code,keyName,true);key('keyup',code,keyName);cases[code+'RepeatAndUp']=snapshot();
   }
   reset();key('keydown','ArrowLeft','ArrowLeft');key('keydown','ArrowUp','ArrowUp');cases.arrowStep=snapshot();
   key('keydown','ArrowLeft','ArrowLeft',true);key('keydown','ArrowUp','ArrowUp',true);cases.arrowRepeat=snapshot();
   for(let i=0;i<30;i++){key('keydown','ArrowLeft','ArrowLeft',true);key('keydown','ArrowUp','ArrowUp',true);}
   cases.arrowClamp=snapshot();return cases;
  },code);
  const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-12,actual+' != '+expected);
  const aim=(actual,x,y)=>{near(actual.x,x);near(actual.y,y);};
  const noSwing=entry=>{assert.equal(entry.calls,0);assert.equal(entry.attempts.length,0);};
  aim(result.secondPointer.center,0,0);aim(result.secondPointer.aim,0,0);noSwing(result.secondPointer);
  aim(result.fieldMove.aim,.25,2*200/540-1);noSwing(result.fieldMove);
  aim(result.fieldRelease.aim,.5,-.5);assert.equal(result.fieldRelease.attempts.length,1);
  aim(result.fieldRelease.attempts[0].aim,.5,-.5);assert(result.fieldRelease.touchCleared);
  assert.deepEqual(result.duplicateRelease,result.fieldRelease);
  for(const name of ['pointercancel','lostpointercapture','staleHalf','pausedRelease']){noSwing(result[name]);assert(result[name].touchCleared);}
  aim(result.rightThumb.aim,-64/240,-80/270);aim(result.leftThumb.aim,64/240,-80/270);
  aim(result.mouse.aim,0,0);aim(result.pen.aim,0,0);aim(result.maximumOffset.aim,-140/240,-160/270);
  for(const name of ['rightThumb','leftThumb','mouse','pen','maximumOffset'])noSwing(result[name]);
  assert.equal(result.buttonDown.calls,1);assert.equal(result.buttonDown.attempts.length,1);
  near(result.buttonDown.attempts[0].delta,-.06);assert.deepEqual(result.buttonUpAndSyntheticClick,result.buttonDown);
  assert.equal(result.secondFingerButton.calls,1);assert.equal(result.secondFingerButton.attempts.length,1);
  aim(result.secondFingerButton.attempts[0].aim,.25,2*200/540-1);
  assert.equal(result.fieldUpAfterButton.calls,2);assert.equal(result.fieldUpAfterButton.attempts.length,1);assert(result.fieldUpAfterButton.touchCleared);
  for(const code of ['Space','Enter']){
   noSwing(result[code+'RepeatBeforeDown']);assert.equal(result[code+'Down'].calls,1);assert.equal(result[code+'Down'].attempts.length,1);
   near(result[code+'Down'].attempts[0].delta,-.06);assert.deepEqual(result[code+'RepeatAndUp'],result[code+'Down']);
  }
  aim(result.arrowStep.aim,-.1,-.1);aim(result.arrowRepeat.aim,-.2,-.2);aim(result.arrowClamp.aim,-1.55,-1.55);
  noSwing(result.arrowStep);noSwing(result.arrowRepeat);noSwing(result.arrowClamp);
  console.log('WEB_POINTER_PASS '+JSON.stringify({scope:'independent_web_handler_lifecycle',cases:Object.keys(result).length,buttonDelta:result.buttonDown.attempts[0].delta,fieldReleaseAim:result.fieldRelease.aim,fieldUpAfterButton:{calls:result.fieldUpAfterButton.calls,attempts:result.fieldUpAfterButton.attempts.length}}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
