// Run with Node 22 + playwright 1.56.1. Serves a loopback copy, never uses an owner's save.
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.env.BBG_DIST||fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve(process.env.FIELD_OUT||'work/field-sky'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const requests=[],errors=[],rows=[],before=!!process.env.FIELD_BEFORE;
const server=createServer(async(req,res)=>{const pn=new URL(req.url,'http://local').pathname;requests.push(pn);const f=resolve(root,'.'+(pn==='/'?'/index.html':pn));if(!f.startsWith(root+sep))return res.writeHead(403).end();try{let b=await readFile(f);if(f.endsWith('/app.js'))b=Buffer.from(b.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__fieldQA={renderer,settings,rainFrame(g,t){const prior=screen;screen="game";try{rainFrame(g,t)}finally{screen=prior;}}};'));res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const [width,height]=(process.env.FIELD_SIZE||'844x390').split('x').map(Number);
const report={width,height,browser:browser.version(),type:'WebGL (SwiftShader); actual BBG match renderer, HUD hidden; additional inspection cameras only in non-player views.',before,rows,errors};
const cases=(process.env.FIELD_CASES||'tokyo-dome:night:clear,koshien:day:clear,koshien:day:rain').split(',');
try {
 const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});page.on('pageerror',e=>errors.push(e.message));
 page.on('console',consoleMsg=>{if(consoleMsg.type()==='error'&&/WebGL|Shader|TypeError|RangeError|ReferenceError/.test(consoleMsg.text())){errors.push(consoleMsg.text());console.error(consoleMsg.text().slice(0,2200));}});
 await page.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,graphicsQuality:'standard',reduceMotion:false,gameLighting:'day'})));
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>!!globalThis.__fieldQA,undefined,{timeout:120000}); console.log('home ready');
 report.homeLoads=requests.filter(p=>p.includes('-real.glb')||p.includes('/assets/atmosphere/'));assert.deepEqual(report.homeLoads,[]);
 await page.addStyleTag({content:'#home,#modal,.stadium-hud,#live-cut,body>header{display:none!important} #game{display:block!important} #stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-height:none!important;margin:0!important;border:0!important} #stage>:not(#game-canvas){visibility:hidden!important} #game-canvas{width:100vw!important;height:100vh!important;display:block!important;position:absolute!important;inset:0!important}'});
 await page.evaluate(async()=>{document.querySelector('#game').hidden=false;await __fieldQA.renderer.uniformReady;__fieldQA.renderer.resize();});
 for(const test of cases){
   const [id,mode='day',weather='clear',seed='0']=test.split(':');
   const flow=!!process.env.FIELD_READY;const row=await page.evaluate(async({id,mode,weather,seed,flow})=>{
     const q=__fieldQA,r=q.renderer;nightSettings.gameLighting=mode;
     const club=NightTeams.get('owls'),prev=Math.random;let s=666;
     const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
     Math.random=random;let g;try{g=q.g=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:seed!=='bat',innings:9,park:id,weather,wind:0,conditionSeed:'atmosphere/'+seed,manualRunning:false});}finally{Math.random=prev;}
     const tm=performance.now();await r.prepareMatch(g);const load=performance.now()-tm;
     if(flow){Math.random=random;try{g.skipIntro();}finally{Math.random=prev;}}
     const state=JSON.stringify(g.snapshot());r.render(g,g.time);q.rainFrame(g,1200);r.scene.updateMatrixWorld(true);
     const model=r.scene.children.find(c=>c.parkId===id);
     return {id:g.park.id,mode:r.lightingMode,inMatch:g.inMatch,regular:g.regularPlay,weather:g.weather,phase:g.phase,defending:g.defending,artRain:!!r.matchRainSprite,contactGain:r.matchContactStrength,load,park:r.canvas.dataset.parkModel,changed:JSON.stringify(g.snapshot())!==state,materials:model?.getObjectByName('Field')?.children.map(m=>m.name),sky:r.sky?.visible,night:r.sky?.material.uniforms.uNight.value,memory:r.gl.info.memory,atmosphere:r.canvas.dataset.atmosphere,draw:r.gl.info.render};
   },{id,mode,weather,seed,flow});
   console.log(id,row.park,row.mode,row.weather,row.atmosphere,row.regular,Math.round(row.load));
   rows.push(row);await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));assert(!row.changed);assert.equal(row.id,id);assert.equal(row.park,id+'-real');assert(row.materials.length);
   if(!before){assert.match(row.atmosphere,/^grain\/fx\/(interior|horizon|sky)$/);if(row.atmosphere.endsWith('interior'))assert(!row.sky);}
   if(flow)assert.notEqual(row.phase,'intro');
   for(const view of (process.env.FIELD_VIEWS||'player,home,mound,base,wide').split(',')){
    const data=await page.evaluate(view=>{
      const {g,renderer:r}=__fieldQA,c=r.camera;
      const specs={home:[[.08,2.5,2],[0,0,-.08],54],mound:[[2.7,1.85,-15.8],[0,.12,-18.1],50],base:[[18.35,.77,-18.6],[19.4,.04,-19.4],42],wide:[[.1,12,15],[0,9,-76],51],sky:[[0,4,9],[0,85,-136],53],high:[[0,54,16],[0,0,-39],60]};
      if(specs[view]){const [p,a,f]=specs[view];c.clearViewOffset();c.position.set(...p);c.lookAt(...a);c.fov=f;c.updateProjectionMatrix();c.updateMatrixWorld(true);}

      r.renderScene(g);
      const rain=document.querySelector('#rain-overlay');if(view==='player'&&!rain.hidden&&rain.width){const combined=document.createElement('canvas');combined.width=r.canvas.width;combined.height=r.canvas.height;const c=combined.getContext('2d');c.drawImage(r.canvas,0,0);c.drawImage(rain,0,0,combined.width,combined.height);return combined.toDataURL('image/png').split(',')[1];}
      return r.canvas.toDataURL('image/png').split(',')[1];
    },view);
    const bytes=Buffer.from(data,'base64');assert(bytes.length>5000);await writeFile(resolve(out,[id,mode,weather,seed,view].join('_')+'.png'),bytes);
   }
 }
 assert.deepEqual(errors,[]);
}finally{report.assets=requests.filter(p=>p.includes('/assets/atmosphere/'));await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();server.close();}
