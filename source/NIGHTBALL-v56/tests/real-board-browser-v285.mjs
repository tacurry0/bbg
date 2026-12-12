import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {extname,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.BOARD_TEST_DIST?resolve(process.env.BOARD_TEST_DIST):fileURLToPath(new URL('../dist/',import.meta.url));
const traceEnabled=process.env.BOARD_TRACE==='1';
const diagnostic={dist:dir,traceEnabled,limits:'The original eight timer-driven pointerups, render cap and production deadlines are unchanged. Tracing reads real game/RAF state and does not advance its clock.',passed:false,pages:[]};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff':'font/woff','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'),name=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname).slice(1),f=resolve(dir,name);
 if(!f.startsWith(resolve(dir)+sep)){res.writeHead(403);res.end();return;}
 try{const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/',key='nightball.community.v1';
let browser;
const shots=process.env.BOARD_TEST_OUTPUT?resolve(process.env.BOARD_TEST_OUTPUT):resolve(fileURLToPath(new URL('./',import.meta.url)),'screenshots');await mkdir(shots,{recursive:true});
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});

 await ctx.addInitScript(()=>{
   Object.defineProperty(document,'hidden',{get:()=>false});
   const uid=()=>Math.random().toString(36).slice(2)+Date.now();
   window.Peer=class {
     constructor(id){this.id=typeof id==='string'?id:uid();this.events={};this.channel=new BroadcastChannel('bbg-board-test');this.conns=new Map();
       this.channel.onmessage=({data:m})=>{
        if(m.to!==this.id)return;
        if(m.op==='connect'){const c=this.makeConn(m.id,m.from,m.meta);this.emit('connection',c);this.send({op:'accept',id:m.id,to:m.from});c.open=true;c.emit('open');}
        else {const c=this.conns.get(m.id);if(!c)return;if(m.op==='accept'){c.open=true;c.emit('open');}else if(m.op==='data')c.emit('data',m.data);else if(m.op==='close'){c.open=false;c.emit('close');}}
       };
       setTimeout(()=>this.emit('open',this.id),20);
     }
     on(e,f){(this.events[e]??=[]).push(f);return this;}
     emit(e,v){for(const f of this.events[e]||[])f(v);}
     send(m){this.channel.postMessage({...m,from:this.id});}
     makeConn(id,to,metadata){const p=this,c={metadata,peer:to,open:false,events:{},on(e,f){(this.events[e]??=[]).push(f);return this;},emit(e,v){for(const f of this.events[e]||[])f(v);},send(data){p.send({op:'data',to,id,data});},close(){this.open=false;p.send({op:'close',to,id});this.emit('close');}};this.conns.set(id,c);return c;}
     connect(to,opts){const id=uid(),c=this.makeConn(id,to,opts?.metadata);this.send({op:'connect',id,to,meta:opts?.metadata});return c;}
     destroy(){this.destroyed=true;this.channel.close();}
     reconnect(){}
   };
 });
 const host=await ctx.newPage(),guest=await ctx.newPage(),errors=[];
 const observe=async(page,hold=false)=>page.evaluate(async ({hold,traceEnabled})=>{
   const source=await(await fetch(new URL('./app.js',location.href))).text();
   const modulePath=source.match(/from ['"](\.\/stadium3d\.js\?v=\d+)['"]/)?.[1];
   const {StadiumRenderer}=await import(modulePath),original=StadiumRenderer.prototype.prepareMatch;
   StadiumRenderer.prototype.prepareMatch=async function(g,retry){window.__boardGame=g;await original.call(this,g,retry);if(hold)await new Promise(r=>window.__releaseLoad=r);};
   const state=g=>g?{phase:g.phase,pt:g.phaseTime,id:g.boardExtension?.id,round:g.boardExtension?.round,stage:g.boardExtension?.stage,taps:g.boardExtension?.taps||0,tapAt:g.boardExtension?.tapAt,tapStart:g.boardExtension?.tapStart,paused:g.paused,blocked:g.startBlocked,mirror:!!g.mirror}:null;
   const trace=window.__boardTrace=[];
   const note=item=>{if(traceEnabled){trace.push({wall:performance.now(),...item});if(trace.length>400)trace.shift();}};
   if(traceEnabled){
    const tap=NightGame.prototype.boardTap,update=NightGame.prototype.updateBoardExtension;
    NightGame.prototype.boardTap=function(side){const before=state(this),accepted=tap.call(this,side);note({kind:'boardTap',side,before,accepted,after:state(this)});return accepted;};
    NightGame.prototype.updateBoardExtension=function(dt){const before=state(this),result=update.call(this,dt);note({kind:'extensionUpdate',dt,before,after:state(this)});return result;};
    document.querySelector('#board-extension-overlay').addEventListener('pointerup',()=>note({kind:'pointerup',state:state(window.__boardGame)}),true);
   }
   // Two software-WebGL pages can starve the mock transport on CI. Keep the
   // actual preparation render and a real frame per ceremony stage, but cap
   // online redraws after loading so network heartbeat and input stay responsive.
   const render=StadiumRenderer.prototype.render;
   StadiumRenderer.prototype.render=function(g,time){
    if(g?.onlineGame&&g.realBoard&&!g.startBlocked){
     const now=performance.now(),key=g.phase+'/'+g.boardExtension?.id+'/'+g.boardExtension?.stage;
     if(this.__qaRenderKey===key&&now-(this.__qaRenderAt||0)<1200)return;
     this.__qaRenderKey=key;this.__qaRenderAt=now;
    }
    if(!traceEnabled)return render.call(this,g,time);
    const at=performance.now(),before=state(g),result=render.call(this,g,time);
    if(g?.realBoard&&before?.phase==='board-extension')note({kind:'ceremonyRender',duration:performance.now()-at,before,after:state(g)});
    return result;
   };
 },{hold,traceEnabled});
 for(const p of [host,guest])p.on('pageerror',e=>{errors.push(e.message);console.error('page error:',e.message);});
 await host.goto(url,{waitUntil:'domcontentloaded'});
 await host.waitForFunction(()=>!!document.querySelector('#game-canvas')?.dataset.graphics,null,{timeout:30000});await observe(host);await host.locator('[data-mode="board"]').tap({timeout:30000});
 await host.locator('[data-action="board-start"]').waitFor();
 assert.equal(await host.locator('.rb-preview svg').count(),1);
 assert.doesNotMatch(await host.locator('#modal-content').innerText(),/土下座|延長/);
 const preview=await host.locator('.rb-preview svg').boundingBox();assert(preview.width>280&&preview.height>160,JSON.stringify(preview));
 const footer=await host.locator('[data-action="board-start"]').boundingBox();assert(footer.y+footer.height<=844);
 await host.screenshot({path:resolve(shots,'real-board-v285-setup.png')});
 await host.locator('[data-board-side="away"]').click();
 await host.locator('[data-action="board-start"]').click();
 await host.locator('#game.real-board-active').waitFor();
 await host.waitForFunction(()=>window.__boardGame&&!window.__boardGame.startBlocked,null,{timeout:90000});
 await host.waitForTimeout(3000);
 assert(await host.locator('#bench-button').isHidden());assert(await host.locator('#bunt').isHidden());
 await host.screenshot({path:resolve(shots,'real-board-v285-cpu.png')});
 assert.equal(await host.evaluate(()=>JSON.parse(localStorage.getItem('nightball.realBoard')).state.realBoard),true);
 await host.reload({waitUntil:'domcontentloaded'});
 await host.waitForFunction(()=>!!document.querySelector('#game-canvas')?.dataset.graphics,null,{timeout:30000});await observe(host);await host.locator('[data-mode="board"]').tap({timeout:30000});
 await host.locator('[data-action="board-resume"]').waitFor();
 await host.locator('[data-action="board-online"]').click();
 if(await host.locator('#online-first-name').count()){await host.locator('#online-first-name').fill('野球盤ホスト');await host.locator('#online-first-name-form button[type=submit]').click();}
 await host.locator('[data-action="online-host"]').click();
 await host.locator('[data-online-mode="board"]').waitFor();
 assert.equal(await host.locator('[data-online-mode="board"]').getAttribute('aria-pressed'),'true');
 const code=await host.locator('.online-code').textContent();
 await guest.goto(url,{waitUntil:'domcontentloaded'});
 await guest.waitForFunction(()=>!!document.querySelector('#game-canvas')?.dataset.graphics,null,{timeout:30000});await observe(guest,true);await guest.locator('[data-mode="online"]').tap({timeout:30000});
 if(await guest.locator('#online-first-name').count()){await guest.locator('#online-first-name').fill('野球盤ゲスト');await guest.locator('#online-first-name-form button[type=submit]').click();}
 await guest.locator('#online-code-input').fill(code);
 await guest.locator('[data-action="online-join"]').click();
 await guest.locator('[data-action="online-teams-open"]').click({timeout:30000});
 await guest.locator('[data-online-club="foxes"]').click({timeout:30000});
 await guest.locator('[data-action="online-ready"]:not([disabled])').waitFor({timeout:30000});
 assert.match(await guest.locator('.pf-online-mode').textContent(),/リアル野球盤/);
 await guest.locator('[data-action="online-ready"]').click();
 await host.locator('[data-action="online-start"]:not([disabled])').click();
 await Promise.all([host.locator('#game.real-board-active').waitFor(),guest.locator('#game.real-board-active').waitFor()]);
 await guest.waitForFunction(()=>typeof window.__releaseLoad==='function',null,{timeout:90000});
 await host.waitForFunction(()=>document.querySelector('#loading-label').textContent.includes('相手の準備'),null,{timeout:90000});
 await host.waitForTimeout(1200);
 for(const p of [host,guest])assert.deepEqual(await p.evaluate(()=>[__boardGame.startBlocked,__boardGame.phase,__boardGame.phaseTime]),[true,'intro',0]);
 await host.screenshot({path:resolve(shots,'real-board-v285-wait.png')});
 console.log('PASS both clients remain at intro time 0 until guest completes');
 await guest.evaluate(()=>__releaseLoad());
 await Promise.all([host,guest].map(p=>p.waitForFunction(()=>window.__boardGame&&!__boardGame.startBlocked,null,{timeout:30000})));
 assert(await host.locator('#bench-button').isHidden());assert(await guest.locator('#bunt').isHidden());
 await host.evaluate(()=>{const g=__boardGame;g.inning=g.totalInnings;g.half='bottom';g.homeScore=g.userSide==='home'?0:3;g.awayScore=g.userSide==='away'?0:3;g.finish();});
 // Current offer UI uses eight consecutive taps, not the retired request button.
 await host.evaluate(async()=>{const panel=document.querySelector('#board-extension-overlay');for(let i=0;i<8;i++){panel.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,cancelable:true,pointerType:'touch',isPrimary:true}));await new Promise(r=>setTimeout(r,100));}});
 await guest.locator('[data-extra="respond"][data-accept="true"]:not([disabled])').waitFor({timeout:20000});
 await guest.screenshot({path:resolve(shots,'real-board-v285-dogeza.png')});
 console.log('PASS remote loser ceremony and winner response available');
 await guest.locator('[data-extra="respond"][data-accept="true"]').click();
 await Promise.all([host,guest].map(p=>p.waitForFunction(()=>__boardGame.phase==='change'&&__boardGame.boardExtensionUsed&&__boardGame.inning===__boardGame.totalInnings,null,{timeout:90000})));
 assert.equal(await host.evaluate(()=>__boardGame.inning),await guest.evaluate(()=>__boardGame.inning));
 await host.screenshot({path:resolve(shots,'real-board-v285-host.png')});await guest.screenshot({path:resolve(shots,'real-board-v285-guest.png')});
 // Force the rare roll at a second decisive result, with the guest now losing.
 const firstExtra=await host.evaluate(()=>__boardGame.inning);
 await host.evaluate(()=>{const g=__boardGame;g.inning=g.totalInnings;g.half='bottom';g.homeScore=g.userSide==='home'?4:3;g.awayScore=g.userSide==='away'?4:3;const random=Math.random;try{Math.random=()=>0;g.finish();}finally{Math.random=random;}});
 await guest.waitForFunction(()=>__boardGame.phase==='board-extension'&&__boardGame.boardExtension?.stage==='offer');
 await guest.evaluate(async()=>{const panel=document.querySelector('#board-extension-overlay');for(let i=0;i<8;i++){panel.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,cancelable:true,pointerType:'touch',isPrimary:true}));await new Promise(r=>setTimeout(r,120));}});
 await host.locator('[data-extra="respond"][data-accept="true"]:not([disabled])').waitFor({timeout:30000});
 assert.match(await host.locator('[data-extra="respond"][data-accept="true"]').innerText(),/再延長/);
 assert.equal(await guest.evaluate(()=>__boardGame.boardExtension.round),2);
 await host.locator('[data-extra="respond"][data-accept="true"]').click();
 await Promise.all([host,guest].map(p=>p.waitForFunction(n=>__boardGame.phase==='change'&&__boardGame.inning===n&&!__boardGame.boardEncorePending,firstExtra+1,{timeout:90000})));
 console.log('PASS v286 rare encore: guest requests, host approves, both enter the next inning.');

 assert.deepEqual(errors,[]);diagnostic.passed=true;console.log('PASS v285 browser: mobile pregame, real load barrier, CPU, online two-peer preparation, dogeza accept and extra inning.');
 if(traceEnabled)for(const p of [host,guest])diagnostic.pages.push(await p.evaluate(()=>({version:NightballAppVersion,trace:window.__boardTrace,game:window.__boardGame&&{phase:__boardGame.phase,pt:__boardGame.phaseTime,ext:__boardGame.boardExtension}})));
 await ctx.close();
}catch(e){diagnostic.error=e.stack;for(const ctx of browser?.contexts()||[])for(const [i,p] of ctx.pages().entries()){try{const info=await p.evaluate(()=>({version:globalThis.NightballAppVersion,status:document.querySelector('.pf-online-status')?.textContent,modal:document.querySelector('#modal-content')?.dataset.kind,load:document.querySelector('#loading-label')?.textContent,game:window.__boardGame&&{phase:__boardGame.phase,blocked:__boardGame.startBlocked,time:__boardGame.phaseTime,ext:__boardGame.boardExtension},trace:window.__boardTrace}));diagnostic.pages.push(info);console.error('browser diagnostics',i,{...info,trace:undefined});await p.screenshot({path:resolve(shots,'real-board-v285-error-'+i+'.png')});}catch{}}throw e;}finally{if(traceEnabled)await writeFile(resolve(shots,'diagnostics.json'),JSON.stringify(diagnostic,null,2));await browser?.close();await new Promise(r=>server.close(r));}
