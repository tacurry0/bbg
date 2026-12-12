const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('dist/app.js','utf8'),code=source.slice(source.indexOf(' function bindFieldAim('),source.indexOf(" bindFieldAim($('game-canvas'))"));
function setup(defending=true){
 const listeners={},events=[],globalListeners={},modal={hidden:true},game={paused:false,phase:defending?'aim':'pitch',half:'top',inning:1,defending,touch:null,setCursor(x,y){this.cursor={x,y};}},settings={leftHanded:false,cursorShift:64,cursorLift:80,pitchCursorShift:32,pitchCursorLift:40};
 const sandbox={game,screen:'game',settings,online:null,onlineInputBlocked:()=>false,$:()=>modal,window:{addEventListener(n,fn){globalListeners[n]=fn;}},document:{hidden:false,addEventListener(n,fn){globalListeners[n]=fn;}},renderer:{screenToAim:(x,y)=>({x,y})},unlockAudio(){},swing(){events.push(game.defending?'pitch':'bat');}},el={addEventListener(n,fn){listeners[n]=fn;},setPointerCapture(){},getBoundingClientRect:()=>({left:10,top:20,width:390,height:640})};
 vm.createContext(sandbox);vm.runInContext(code+'\nbindFieldAim(el);',Object.assign(sandbox,{el}));
 const emit=(name,extra={})=>listeners[name]({pointerId:1,button:0,clientX:200,clientY:400,preventDefault(){},...extra});return {sandbox,game,events,emit,globalListeners,modal};
}
let t=setup();t.emit('pointerdown');assert.equal(t.events.length,0);assert.equal(t.game.cursor.x,158);assert.equal(t.game.cursor.y,340);t.emit('pointermove',{clientX:225});assert.equal(t.game.cursor.x,183);t.emit('pointerup',{clientX:225});assert.deepEqual(t.events,['pitch']);assert.equal(t.game.touch,null);t.emit('pointerup');assert.equal(t.events.length,1);
t=setup(false);t.emit('pointerdown');assert.equal(t.game.cursor.x,126);assert.equal(t.game.cursor.y,300);t.emit('pointerup');assert.deepEqual(t.events,['bat']);
for(const cancel of ['pointercancel','lostpointercapture']){t=setup();t.emit('pointerdown');t.emit(cancel);t.emit('pointerup');assert.equal(t.events.length,0);assert.equal(t.game.touch,null);}
for(const change of [t=>t.game.paused=true,t=>t.game.half='bottom',t=>t.game.inning=2,t=>t.sandbox.game={...t.game},t=>t.sandbox.screen='home']){t=setup();t.emit('pointerdown');change(t);t.emit('pointerup');assert.equal(t.events.length,0);}
t=setup();t.emit('pointerdown');t.emit('pointerdown',{pointerId:2});t.emit('pointerup',{pointerId:2});assert.equal(t.events.length,0);t.emit('pointerup');assert.equal(t.events.length,0,'a second contact cancels the held gesture');
t=setup();t.game.phase='windup';t.emit('pointerdown');t.emit('pointerup');assert.equal(t.events.length,0);
t=setup();t.sandbox.settings.leftHanded=true;t.emit('pointerdown');assert.equal(t.game.cursor.x,222);t.emit('pointercancel');
for(const change of [t=>t.game.balls=1,t=>t.game.strikes=1,t=>t.game.plateAppearanceKey='next',t=>t.modal.hidden=false,t=>{t.sandbox.online={sync:{epoch:2}};},t=>t.sandbox.onlineInputBlocked=()=>true]){t=setup();t.emit('pointerdown');change(t);t.emit('pointerup');assert.equal(t.events.length,0);}
for(const event of ['blur','visibilitychange']){t=setup();t.emit('pointerdown');t.sandbox.document.hidden=true;t.globalListeners[event]();t.emit('pointerup');assert.equal(t.events.length,0);assert.equal(t.game.touch,null);}
t=setup();t.sandbox.settings.pitchCursorLift=12;t.sandbox.settings.pitchCursorShift=8;t.emit('pointerdown');assert.equal(t.game.cursor.x,182);assert.equal(t.game.cursor.y,368);t.emit('pointercancel');
t=setup(false);t.sandbox.settings.leftHanded=true;t.emit('pointerdown');assert.equal(t.game.cursor.x,254);assert.equal(t.game.cursor.y,300);t.emit('pointercancel');
for(const pointerType of ['mouse','pen']){t=setup();t.emit('pointerdown',{pointerType});assert.equal(t.game.cursor.x,190);assert.equal(t.game.cursor.y,380);t.emit('pointercancel');}
assert(source.includes('pitchCursorLift:40,pitchCursorShift:32'));assert(!source.includes("$('pitch-deck-label').textContent"));assert(!fs.readFileSync('dist/index.html','utf8').includes('id="pitch-deck-label"'));
console.log('PASS: release to pitch/bat, adjustable thumb offset, cancellation, pause/half/game changes, multitouch and duplicate release.');
