import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {extname,resolve,sep} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff':'font/woff','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'),name=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname).slice(1),f=resolve(dir,name);
 if(!f.startsWith(resolve(dir)+sep)){res.writeHead(403);res.end();return;}
 try{const data=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/',key='nightball.community.v1';
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});

 await ctx.addInitScript(()=>{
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
 for(const p of [host,guest])p.on('pageerror',e=>errors.push(e.message));
 await host.goto(url,{waitUntil:'domcontentloaded'});
 await host.waitForFunction(()=>!!document.querySelector('#game-canvas')?.dataset.graphics,null,{timeout:30000});await host.locator('[data-mode="board"]').tap({timeout:30000});
 await host.locator('[data-action="board-start"]').waitFor();
 assert.equal(await host.locator('.rb-preview svg').count(),1);
 await host.locator('[data-board-side="away"]').click();
 await host.locator('[data-action="board-start"]').click();
 await host.locator('#game.real-board-active').waitFor();
 await host.waitForTimeout(3000);
 assert(await host.locator('#bench-button').isHidden());assert(await host.locator('#bunt').isHidden());
 await host.screenshot({path:'/tmp/bbg-real-board-cpu.png'});
 assert.equal(await host.evaluate(()=>JSON.parse(localStorage.getItem('nightball.realBoard')).state.realBoard),true);
 await host.reload({waitUntil:'domcontentloaded'});
 await host.waitForFunction(()=>!!document.querySelector('#game-canvas')?.dataset.graphics,null,{timeout:30000});await host.locator('[data-mode="board"]').tap({timeout:30000});
 await host.locator('[data-action="board-resume"]').waitFor();
 await host.locator('[data-action="board-online"]').click();
 if(await host.locator('#online-first-name').count()){await host.locator('#online-first-name').fill('野球盤ホスト');await host.locator('#online-first-name-form button[type=submit]').click();}
 await host.locator('[data-action="online-host"]').click();
 await host.locator('[data-online-mode="board"]').waitFor();
 assert.equal(await host.locator('[data-online-mode="board"]').getAttribute('aria-pressed'),'true');
 const code=await host.locator('.online-code').textContent();
 await guest.goto(url,{waitUntil:'domcontentloaded'});
 await guest.waitForFunction(()=>!!document.querySelector('#game-canvas')?.dataset.graphics,null,{timeout:30000});await guest.locator('[data-mode="online"]').tap({timeout:30000});
 if(await guest.locator('#online-first-name').count()){await guest.locator('#online-first-name').fill('野球盤ゲスト');await guest.locator('#online-first-name-form button[type=submit]').click();}
 await guest.locator('#online-code-input').fill(code);
 await guest.locator('[data-action="online-join"]').click();
 await guest.locator('[data-action="online-ready"]:not([disabled])').waitFor({timeout:20000});
 assert.match(await guest.locator('.pf-online-mode').textContent(),/リアル野球盤/);
 await guest.locator('[data-action="online-ready"]').click();
 await host.locator('[data-action="online-start"]:not([disabled])').click();
 await Promise.all([host.locator('#game.real-board-active').waitFor(),guest.locator('#game.real-board-active').waitFor()]);
 await host.waitForTimeout(3000);
 assert(await host.locator('#bench-button').isHidden());assert(await guest.locator('#bunt').isHidden());
 await host.screenshot({path:'/tmp/bbg-real-board-host.png'});await guest.screenshot({path:'/tmp/bbg-real-board-guest.png'});
 assert.deepEqual(errors,[]);console.log('PASS v284 browser: field preview, CPU mode, isolated resume, host/guest lobby, shared mode and live game.');
 await ctx.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
