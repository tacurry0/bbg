// Menu mascot uses the same game model and reacts without a second renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../dist'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const markup=read('index.html'),css=read('home-motion.css'),sw=read('sw.js'),js=read('home-motion.js');
const hero=markup.match(/<section class="menu-hero"[\s\S]*?<\/section>/)[0];
assert(hero.includes('<button type="button" class="nb-home-momonga" aria-label="モモンガ"><img src="./assets/menu/momonga-v297.webp"'));
assert(hero.includes('class="nightball-logo"')&&hero.includes('data-home-clip="hero"'));
for(const value of ['position:absolute','max-width:34%','pointer-events:auto','z-index:2','touch-action:none'])
 assert(css.match(/#home \.menu-hero \.nb-home-momonga \{[^}]+\}/)[0].includes(value),value);
assert(css.includes('object-fit:contain')&&css.includes('@media (prefers-reduced-motion:no-preference)'));
assert(css.includes('#home.nb-home-motion-paused .nb-home-momonga {animation-play-state:paused;}'));
for(const f of ['momonga-v297','momonga-v309-peace','momonga-v309-smile','momonga-v309-cry','momonga-turntable-v314']){
 const file='assets/menu/'+f+'.webp',img=fs.readFileSync(path.join(root,file));
 assert.equal(img.toString('ascii',0,4),'RIFF');assert.equal(img.toString('ascii',8,12),'WEBP');
 assert(img.length>1000&&img.length<(f.includes("turntable")?260000:160000));assert(sw.includes("'./"+file+"'"),file);
}
for(const file of ['home-motion.css','home-motion.js']){
 const liveURL=markup.match(new RegExp(file.replaceAll('.','\\.')+'\\?v=\\d+'))?.[0];
 assert(liveURL&&sw.includes(liveURL),'home controller and worker use the same live asset: '+file);
}
assert(markup.includes('app.js?v='+fs.readFileSync(path.resolve(root,'../VERSION'),'utf8').trim()));
// Execute the real home controller using a minimal DOM and deterministic clock.
const events={},imgEvents={},docEvents={},winEvents={},timers=new Map(),voices=[],preloads=[];let token=0,observer;
const neutral='./assets/menu/momonga-v297.webp';
const image={src:neutral,getAttribute:()=>neutral,addEventListener:(k,fn)=>imgEvents[k]=fn};
const button={dataset:{},style:{setProperty(){}},querySelector:()=>image,addEventListener:(k,fn)=>events[k]=fn};
const home={hidden:false,classList:{toggle(){}},querySelector:k=>k==='.nb-home-momonga'?button:null,querySelectorAll:()=>[]};
const modal={hidden:true};
const doc={hidden:false,getElementById:id=>id==='home'?home:id==='modal'?modal:null,addEventListener:(k,fn)=>docEvents[k]=fn};
const context={document:doc,window:{addEventListener:(k,fn)=>winEvents[k]=fn,dispatchEvent:e=>voices.push(e)},matchMedia:()=>({matches:true,addEventListener(){}}),Image:class{constructor(){preloads.push(this)}},CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},MutationObserver:class{constructor(fn){observer=fn;}observe(){}},Math:Object.assign(Object.create(Math),{random:()=>0}),setTimeout:fn=>{timers.set(++token,fn);return token;},clearTimeout:id=>timers.delete(id),setInterval:()=>0,clearInterval(){}};
vm.runInNewContext(js,context);
events.click();assert.equal(button.dataset.reaction,'peace');assert(image.src.endsWith('peace.webp'));assert.equal(timers.size,1);
events.click();assert.equal(button.dataset.reaction,'victory-smile');assert(image.src.endsWith('smile.webp'));assert.equal(timers.size,1);
[...timers.values()][0]();assert.equal(image.src,neutral);assert(!button.dataset.reaction);
context.Math.random=()=>.99;events.click();assert.equal(button.dataset.reaction,'cry');assert(image.src.endsWith('cry.webp'));
modal.hidden=false;observer();assert.equal(image.src,neutral);events.click();assert(!button.dataset.reaction);
modal.hidden=true;events.click();assert(button.dataset.reaction);doc.hidden=true;docEvents.visibilitychange();assert(!button.dataset.reaction);
doc.hidden=false;events.click();imgEvents.error();assert.equal(image.src,neutral);
assert.equal(timers.size,0);
assert(voices.some(e=>e.type==='nightball-momonga-menu-voice'&&e.detail==='sparkle1'));
assert(voices.some(e=>e.type==='nightball-momonga-menu-voice'&&e.detail==='inningEnd'));
preloads.find(i=>i.src.endsWith('turntable-v314.webp')).onload();
const pt=(x,t)=>({isPrimary:true,button:0,pointerId:1,clientX:x,clientY:0,timeStamp:t,detail:1});
const voiceCount=()=>voices.filter(e=>e.type==='nightball-momonga-menu-voice').length;
const before=voiceCount();events.pointerdown(pt(0,0));events.pointermove(pt(60,40));
assert.equal(button.dataset.turnFrame,'18');assert(!button.dataset.reaction);
events.pointerup(pt(60,100));events.click(pt(60,100));assert.equal(voiceCount(),before);
events.pointerdown(pt(60,110));events.pointerup(pt(60,120));events.click(pt(60,120));
assert(!button.dataset.turnFrame);assert(button.dataset.reaction);assert.equal(voiceCount(),before+1);

console.log('PASS v309: original menu banner, model reactions, repeated taps, reset, reduced motion, modal/visibility cleanup and cached images');
