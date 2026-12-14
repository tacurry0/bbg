// Run against either tree: node tools/bbg-broadcast/qa/controls-broadcast.cjs <dist> <evidence-directory>
// Set CHROMIUM_PATH for an external Chromium binary. BASELINE=1 records known
// v394 differences without weakening any input assertions. NO_WEBGL=1 runs
// the fallback renderer. LANDSCAPE=1 records extra rotated reference frames.
// The match fixture is made available only by this loopback HTTP server.
const assert=require('node:assert/strict');
const {readFile,mkdir,writeFile}=require('node:fs/promises');
const {extname,resolve,sep}=require('node:path');
const {createServer}=require('node:http');
const {chromium}=require('playwright');
const root=resolve(process.argv[2]||resolve(__dirname,'../../../dist')),out=resolve(process.argv[3]||'tests/screenshots/controls-broadcast');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4','.wasm':'application/wasm'};
const hook=`globalThis.__controls={
 get g(){return game;},get kind(){return renderer.constructor.name;},settings,
 // Freeze the simulation and draw once per test fixture, not per touch sample.
 freeze(){const draw=renderer.render.bind(renderer);this.draw=()=>draw(game,game.time);renderer.render=()=>{};},
 ui(){applyHUDSizes();updateUI();updateCenterPitchHUD(game);updateRunningUI(game);updatePlayTools();},
 scene(scene){
  const g=game;resetSeed();
  Object.assign(g,{paused:false,phase:"aim",half:['pitch','field'].includes(scene)?'top':'bottom',inning:1,awayScore:3,homeScore:2,outs:2,balls:2,strikes:1,bases:[true,false,true],pitch:null,field:null,broadcastCut:null,batFinished:false,manualRunning:true,autoDefense:false,autoBatting:false,pitchType:"fast"});
  g.atBatPitches=[{id:'fast',x:-.5,y:.4,result:'miss'},{id:'curve',x:1.2,y:-.7,result:'ball'},{id:'split',x:.3,y:-1.3,result:'ball'}];
  g.batter.hand=scene==='batR'?'R':'L';
  g.baseIds=[g.lineups[g.side][8].id,null,g.lineups[g.side][7].id];
  g.pitcher.pitches=NightGame.TYPES.map(t=>t.id);
  if(scene==='field'||scene==='run')g.startField(27,12,0,scene==='field');
  this.ui();if(!this.matrix)this.draw();
 },
 size(hudScale,controlsScale,language){
  Object.assign(settings,{hudScale,controlsScale,language:setLanguage(language)});
  this.ui();window.dispatchEvent(new Event('resize'));
 }
};`;
const server=createServer(async(req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://local').pathname).replace(/^\/bbg\//,'/');
 const f=resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!f.startsWith(root+sep)){res.writeHead(403).end();return;}
 try{
  const external=process.env.HUD_DIST&&['game-hud.js','game-hud.css'].some(n=>f===resolve(root,n));
  let body=await readFile(external?resolve(process.env.HUD_DIST,'.'+name):f);
  if(f===resolve(root,'app.js'))body=body.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','$&'+hook);
  res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404).end();}
});
async function main(){
 await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader',...(process.env.NO_WEBGL?['--disable-webgl']:[])]});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await context.addInitScript(()=>{
   globalThis.resetSeed=()=>{let s=394;Math.random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);};
   resetSeed();
   localStorage.setItem('nightball.settings',JSON.stringify({park:'tokyo-dome',matchUserHome:true,manualRunning:true,runningModeChosen:true,graphicsQuality:'standard',presentationMode:'full',stadiumDJ:false,tts:false,sound:false,crowdVolume:0,reduceMotion:true}));
  });
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(30000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  const cdp=await context.newCDPSession(page);
  const touch=async(type,x,y)=>{
   // The CDP command can return before the pointercancel task is dispatched.
   const ack=type==='touchCancel'?await page.evaluate(()=>trusted.pointercancel||0):null;
   await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
   if(ack!==null)await page.waitForFunction(n=>trusted.pointercancel>n,ack,{timeout:5000});
  };
  const snap=async name=>{await page.screenshot({path:resolve(out,name+'.png')});};
  const scene=async name=>{await page.evaluate(n=>__controls.scene(n),name);await page.waitForTimeout(150);};
  await page.goto('http://127.0.0.1:'+server.address().port+'/bbg/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-mode="match"]').tap();
  await page.locator('[data-action="ui-match-start"]').tap();
  await page.waitForFunction(()=>globalThis.__controls?.g&&!__controls.g.startBlocked);
  await page.locator('#match-intro button').tap();
  await page.evaluate(()=>{__controls.freeze();__controls.g.update=()=>{};__controls.g.maybeBroadcastCut=()=>{};});
  const baseline=!!process.env.BASELINE;
  const box=s=>page.locator(s).first().boundingBox();
  const center=async s=>{const b=await box(s);assert(b,'missing '+s);return [b.x+b.width/2,b.y+b.height/2];};
  const press=async s=>{const before=await box(s);await touch('touchStart',...await center(s));return before;};
  const tap=async s=>{await page.touchscreen.tap(...await center(s));};
  const info=()=>page.evaluate(()=>{
   const g=__controls.g;
   return {pitch:g.pitchType,defense:g.defense,power:g.power,target:g.field?.manual?.defenseTarget,boost:g.field?.manual?.defensePower,
    selected:g.selectedRunnerIds(),runners:g.field?.runners.map(r=>[r.id,r.progress,r.command,r.runBoost,r.runButtonAction]),events:globalThis.trusted};
  });
  const report={browser:browser.version(),baseline,renderer:await page.evaluate(()=>__controls.kind),webglDisabled:!!process.env.NO_WEBGL,interactions:{},movement:[]};
  const check=async n=>{const s=await info();console.log(n,JSON.stringify(s));report.interactions[n]=s;return s;};
  const stable=async(s,before)=>{const after=await box(s);report.movement.push({s,before,after});if(!baseline)assert.deepEqual(after,before,'target moved '+s);};
  async function aimCorners(mode){
   const cv=await box('#game-canvas');
   const move=(event,x,y)=>touch(event,cv.x+cv.width*x,cv.y+cv.height*y);
   await move('touchStart',.54,.59);
   const aim=[];
   for(const [x,y] of [[.025,.025],[.975,.025],[.975,.975],[.025,.975],[.5,.5]]){
    await move('touchMove',x,y);
    await page.waitForFunction(([x,y])=>{const t=__controls.g.touch;return t&&Math.abs(t.x/480-x)<.01&&Math.abs(t.y/540-y)<.01;},[x,y],{timeout:5000});
    aim.push(await page.evaluate(()=>({...__controls.g.cursor})));
   }
   await touch('touchCancel');
   assert(await page.evaluate(()=>!__controls.g.touch&&__controls.g.phase==='aim'&&!__controls.g.pitch));
   for(const q of aim)assert(Number.isFinite(q.x)&&Number.isFinite(q.y));
   assert(aim[0].x!==aim[1].x&&aim[1].y!==aim[2].y);report[mode+'Aim']=aim;
  }
  const trace=()=>writeFile(resolve(out,'touch.json'),JSON.stringify(report,null,2)+'\n');
  await page.evaluate(()=>{
   globalThis.trusted={};
   for(const key of ['pointerdown','pointerup','pointercancel','pointermove','click'])document.addEventListener(key,e=>{
    if(e.isTrusted)trusted[key]=(trusted[key]||0)+1;
   },true);
  });
  if(process.env.MATRIX_ONLY){await matrix(page,cdp,baseline);return;}
  await scene('pitch');await snap('pitch');
  const start=await page.evaluate(()=>[__controls.g.park.id,__controls.g.qualityMatch,__controls.g.defending,document.querySelectorAll('#pitch-types button').length]);
  console.log('fixture',start);assert.deepEqual(start,['tokyo-dome',true,true,6]);
  await aimCorners('pitch');
  const group='.pitch-slot[data-direction="down"]';
  let before=await press(group);
  await page.waitForSelector('.pitch-choice-menu',{timeout:15000});await stable(group,before);
  const option='.pitch-choice:nth-child(2)',choice=await page.locator(option).getAttribute('data-pitch-choice');
  report.choices=await page.evaluate(()=>Array.from(document.querySelectorAll('.pitch-choice>span:not(.pt-arrow-mark)')).map(el=>({name:el.textContent,width:el.clientWidth,height:el.clientHeight,overflow:el.scrollWidth-el.clientWidth})));
  if(!baseline)for(const el of report.choices){assert(el.height<26&&el.overflow<=1,'vertical/wrapped pitch: '+el.name);}
  await touch('touchMove',...await center(option));await page.waitForSelector(option+'.drag-target',{timeout:15000});
  assert.equal((await check('hover')).pitch,'fast');await snap('hover');
  await touch('touchEnd');assert.equal((await check('picked')).pitch,choice);await snap('picked');
  await press(group);await page.waitForSelector('.pitch-choice-menu',{timeout:15000});
  await touch('touchCancel');assert.equal((await check('cancel')).pitch,choice);assert.equal(await page.locator('.pitch-choice-menu').count(),0);
  await tap('.pitch-slot[data-direction="up"]');assert.equal((await check('nextPitch')).pitch,'fast');
  const deep='[data-alignment="deep"]';before=await press(deep);await page.waitForTimeout(110);await stable(deep,before);
  await touch('touchEnd');assert.equal((await check('deep')).defense,'deep');await snap('deep');
  await tap(deep);assert.equal((await check('clear')).defense,'normal');
  await tap('#auto-defense');
  assert.equal(await page.evaluate(()=>__controls.g.autoDefense&&document.querySelector('#pitch-deck').hidden&&document.querySelector('#ibb').hidden),true);
  await tap('#auto-defense');
  assert.equal(await page.evaluate(()=>!__controls.g.autoDefense&&!document.querySelector('#pitch-deck').hidden&&!document.querySelector('#ibb').hidden),true);
  await scene('bat');await snap('bat');
  report.opponentVisible=await page.locator('#pitch-deck').isVisible();if(!baseline)assert(!report.opponentVisible);
  await aimCorners('bat');
  await tap('#power');assert.equal((await check('power')).power,true);await snap('power');
  await tap('#contact');assert.equal((await check('contact')).power,false);
  assert(await page.evaluate(()=>['ibb','auto-defense','defense-shifts'].every(id=>document.getElementById(id).hidden)));
  await scene('field');await snap('field');
  for(const target of [1,4,'relay',2]){
   const s='[data-defense-base="'+target+'"]';before=await press(s);await page.waitForTimeout(110);await stable(s,before);
   await touch('touchEnd');assert.equal((await check('throw'+target)).target,target);if(target==='relay'||target===2)await snap('throw'+target);
  }
  const base3='[data-defense-base="3"]';
  await press(base3);await page.waitForTimeout(345);await touch('touchEnd');
  const powered=await check('charged');assert.equal(powered.target,3);assert(powered.boost);
  await press('[data-defense-base="1"]');await touch('touchCancel');
  assert.equal((await check('interruptedThrow')).target,3);
  await scene('run');await check('unselected');assert(!await page.locator('#run-actions').isVisible());
  for(let n of [1,2]){
   const {x,y}=await page.evaluate(index=>{const {e,f}=document.querySelectorAll('[data-runner-id]')[index].getScreenCTM();return {x:e,y:f};},n);
   await page.touchscreen.tap(x,y);
  }
  const picked=await check('multi');await snap('run');assert.equal(picked.selected.length,2);
  await page.evaluate(()=>{
   for(const r of __controls.g.field.runners)if(__controls.g.selectedRunnerIds().includes(r.id))r.progress=Math.floor(r.progress)+.25;
   __controls.ui();
  });
  for(const [i,action] of ['advance','return','advance'].entries()){
   const id='#run-'+action;
   const prior=await info();
   before=await press(id);await page.waitForTimeout(110);await stable(id,before);
   await touch('touchCancel');assert.deepEqual((await check(action+i+'-interrupted')).runners,prior.runners);
   for(let n=0;n<4;n++){
    await page.evaluate(()=>{__controls.g.field.elapsed+=.14;});
    await tap(id);
    const next=await info();assert.equal(next.events.click,prior.events.click+n+1);
    for(const r of next.runners.filter(([who])=>next.selected.includes(who))){
     assert.equal(r[4],action);assert.equal(r[2],action==='advance'?Math.ceil(r[1]):Math.floor(r[1]));
     assert.equal(r[3],Math.min((n+1)*.02,.06));
    }
    await stable(id,before);
   }
   await check(action+i);await snap(action+i);
  }
  assert(report.interactions.advance2.events.pointercancel>=7);
  await trace();assert.deepEqual(errors,[]);
  if(!process.env.NO_MATRIX)await matrix(page,cdp,baseline);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
async function matrix(page,cdp,baseline){
 const rows=[];
 if(process.env.LANDSCAPE){
  await page.setViewportSize({width:844,height:390});await page.waitForTimeout(250);
  for(const scale of [100,120]){
   await page.evaluate(s=>__controls.size(s,s,'ja'),scale);
   for(const name of ['pitch','bat','batR','field','run']){
    await page.evaluate(n=>{__controls.scene(n);if(n==='run'){__controls.g.selectRunner(__controls.g.field.runners[1].id);__controls.ui();}},name);
    await page.waitForTimeout(210);await page.screenshot({path:resolve(out,'wide-'+scale+'-'+name+'.png')});
   }
  }
 }
 for(const [width,height] of [[390,844],[320,568],[430,932],[844,390],[1280,720]]){
  await page.setViewportSize({width,height});
  const safe={top:0,left:0,bottom:0,right:0};
  if(width===430){safe.top=24;safe.bottom=21;}
  if(width===844){safe.left=safe.right=18;safe.bottom=10;}
  await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe});
  await page.waitForTimeout(110);
  const scales=[75,100,120],languages=['ja','zh-TW','ko'];
  const scenarios=process.env.FULL_MATRIX
   ?scales.flatMap(a=>scales.flatMap(b=>languages.map(c=>[a,b,c])))
   :[[100,100,'ja'],[75,75,'zh-TW'],[120,120,'ko'],[120,75,'ja'],[75,120,'zh-TW']];
  for(const [hud,keys,lang] of scenarios){
   const rec=await page.evaluate(async({hud,keys,lang})=>{
    const ctrl=__controls;ctrl.matrix=true;ctrl.size(hud,keys,lang);
    const states={};
    const area=el=>{if(!el)return null;const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100);};
    const visible=b=>b.offsetWidth&&getComputedStyle(b).visibility==='visible'&&getComputedStyle(b).pointerEvents!=='none';
    for(const name of ['pitch','bat','batR','field','run']){
     ctrl.scene(name);if(NightI18n.language!==lang)throw Error('language mismatch');
     if(name==='run'){ctrl.g.selectRunner(ctrl.g.field.runners[1].id);ctrl.ui();}
     await new Promise(r=>requestAnimationFrame(r));
     const buttons={};
     for(const b of document.querySelectorAll('#pitch-types button,#bat-options button,#defense-shifts button,#run-actions button,.defense-bases button,#ibb,#auto-defense,#field-speed,#running-mode')){
      if(!visible(b)||b.disabled||b.closest('.opponent-repertoire'))continue;
      const key=b.id||b.dataset.direction||b.dataset.alignment||b.dataset.defenseBase;
      const [x,y,w,h]=area(b);const label=b.querySelector('.pt-name')||b;
      const range=document.createRange();range.selectNodeContents(label);
      const text=range.getBoundingClientRect();
      const hit=[[.5,.5],[.23,.23],[.77,.23],[.23,.77],[.77,.77]].map(([u,v])=>{
       const el=document.elementFromPoint(x+w*u,y+h*v)?.closest('button');
       return el===b?'ok':el?.id||el?.dataset.direction||el?.dataset.alignment||el?.dataset.defenseBase||'-';
      });
      buttons[key]={box:[x,y,w,h],hit,overflow:Math.max(0,text.width-w,text.height-h)};
     }
     const read=s=>area(document.querySelector(s));
     states[name]={buttons,hand:ctrl.g.battingHand,stage:read('#stage'),cards:['#scoreboard','#pitcher-card','#player-card','.atbat-chart'].map(read)};
    }
    return states;
   },{hud,keys,lang});
   rows.push({width,height,safe,hud,keys,lang,states:rec});
  }
  await writeFile(resolve(out,'bounds.json'),JSON.stringify(rows)+'\n');console.log('bounds',width,height,rows.length);
 }
 const center=[],outside=[],overflow=[],blocked=[];
 for(const row of rows)for(const [name,{buttons}] of Object.entries(row.states))for(const [id,{hit,box,overflow:o}] of Object.entries(buttons)){
  const mark=[row.width,row.hud,row.keys,name,id];
  const [x,y,w,h]=box;
  if(hit[0]!=='ok')center.push([...mark,hit]);
  if(hit.some(x=>x!=='ok'))blocked.push([...mark,hit]);
  if(x<0||y<0||x+w>row.width+.01||y+h>row.height+.01)outside.push([...mark,box]);
  if(o>1)overflow.push([...mark,o]);
 }
 await writeFile(resolve(out,'issues.json'),JSON.stringify({center,outside,overflow,blocked},null,2)+'\n');
 console.log('matrix',center.length,outside.length,overflow.length,blocked.length);
 if(!baseline){
  for(const r of rows){
   assert.deepEqual(r.states.bat.cards[3],r.states.pitch.cards[3]);
   assert.equal(r.states.bat.hand,'L');assert.equal(r.states.batR.hand,'R');
  }
  assert.deepEqual(outside,[]);assert.deepEqual(overflow,[]);
  if(process.env.REQUIRE_CLEAR)assert.equal(blocked.length,0,JSON.stringify(blocked.slice(0,4)));
 }
}
