// Old build -> current build on the real /bbg/ project path, isolated storage.
// The private app accessor is injected by this server, never shipped.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const current=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const previous=resolve(process.env.BBG_BASELINE_DIST||'../../../bbg-baseline/source/NIGHTBALL-v56/dist');
const out=resolve(process.env.PWA_UPGRADE_OUT||'work/pwa-upgrade-v383');await mkdir(out,{recursive:true});
const version=Number(await readFile(new URL('../VERSION',import.meta.url),'utf8'));
let published='old';const requests=[];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.mp4':'video/mp4','.woff':'font/woff','.glb':'model/gltf-binary'};
const injection='globalThis.__upgrade={get game(){return game},get settings(){return settings},home,updateResume,checkpoint,save,vault:new SongVault()};';
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://local');if(!u.pathname.startsWith('/bbg/'))return res.writeHead(404).end();
 const name=decodeURIComponent(u.pathname.slice(5))||'index.html',root=published==='old'?previous:current,path=resolve(root,name);
 if(!path.startsWith(root+sep))return res.writeHead(403).end();
 try{let data=await readFile(path);if(name==='app.js')data=Buffer.from(data.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;'+injection));requests.push({phase:published,path:name,bytes:data.length,at:Date.now()});res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-cache','Service-Worker-Allowed':'/bbg/'});res.end(data);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/bbg/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={version,browser:await browser.version(),checks:[]};const check=(name,value)=>{assert(value,name);report.checks.push(name);console.log('PASS',name);};
async function waitForObserved(page,predicate,arg,label){
 const deadline=Date.now()+120000;let observed;
 // Await the actual boolean in Node: an async waitForFunction predicate
 // itself can be treated as truthy before its false result is resolved.
 while(Date.now()<deadline){
  observed=await page.evaluate(predicate,arg);
  (report.observations??={})[label]=observed;
  if(observed.ready)return observed;
  await new Promise(done=>setTimeout(done,250));
 }
 assert.fail(label+' did not become ready in 120 s: '+JSON.stringify(observed));
}
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{if(!localStorage.getItem('nightball.settings'))localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,tts:false}));});
 await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>globalThis.__upgrade&&NightballAppVersion===382);
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:120000});
 report.initialOld={requests:requests.length,bytes:requests.reduce((n,x)=>n+x.bytes,0)};
 const before=await page.evaluate(async()=>{
  const team=NightCustomTeams.create({name:'保存互換テスト球団',short:'互換',baseId:'npb-g',model:'normal',park:'night',edits:{}});
  if(!team)throw Error('legacy club fixture');
  NightUniforms.save({[team.id]:{shirt:'#123456',cap:'#654321'}});
  NightMatchPresets.add('旧版の対戦',NightMatchPresets.snapshot({...__upgrade.settings,innings:9,matchTeam:team.id,matchOpponent:'dream-npb'},0));
  __upgrade.settings.music={...__upgrade.settings.music,cheer:61,results:47,overlap:20,assignments:{['team:'+team.id]:{cheer:'user:compatibility'}}};
  __upgrade.settings.matchTeam=team.id;__upgrade.settings.matchOpponent='dream-npb';__upgrade.settings.unrelatedUserFlag='keep';__upgrade.settings.characterVoiceVolume=65;__upgrade.save();
  await __upgrade.vault.put({id:'user:compatibility',name:'旧版で登録した曲',blob:new Blob([new Uint8Array([1,3,3,7])],{type:'audio/wav'})});
  const g=new NightGame('match','standard',()=>{},{innings:3,conditionSeed:'upgrade-383',homeTeamId:team.id,awayTeamId:'owls',weather:'clear',wind:0});
  g.inning=2;g.home[0]=1;g.away[0]=0;g.homeScore=1;g.setPhase('aim');
  localStorage.setItem('nightball.match',JSON.stringify(g.snapshot()));__upgrade.updateResume();
  return {storage:Object.fromEntries(['nightball.customTeams','nightball.uniforms','nightball.matchPresets','nightball.match'].map(k=>[k,localStorage.getItem(k)])),rosters:NightTeams.matchTeams.map(c=>[c.id,c.batters.length,c.pitchers.length]),dream:NightDream.get('dream-npb').startingOrder,settings:JSON.parse(localStorage.getItem('nightball.settings')),teamId:team.id};
 });
 await page.locator('#resume-game').tap();await page.waitForFunction(()=>__upgrade.game&&!__upgrade.game.startBlocked,null,{timeout:90000});
 await page.evaluate(()=>__upgrade.game.paused=true);
 published='new';await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
 const waitingWorker=await waitForObserved(page,async()=>{const reg=await navigator.serviceWorker.getRegistration();return {ready:reg?.waiting?.state==='installed',waiting:reg?.waiting&&{state:reg.waiting.state,scriptURL:reg.waiting.scriptURL},active:reg?.active&&{state:reg.active.state,scriptURL:reg.active.scriptURL}};},null,'waitingWorker');
 check('new worker waits while old match remains on v382',waitingWorker.ready&&await page.evaluate(()=>NightballAppVersion===382&&!document.querySelector('#game').hidden&&document.querySelector('#nightball-update-banner').hidden));
 await page.evaluate(()=>__upgrade.home());
 await page.locator('[data-pwa-apply]').tap();
 await page.waitForFunction(v=>globalThis.NightballAppVersion===v&&!!globalThis.__upgrade,version,{timeout:120000});
 const after=await page.evaluate(async()=>({storage:Object.fromEntries(['nightball.customTeams','nightball.uniforms','nightball.matchPresets'].map(k=>[k,localStorage.getItem(k)])),rosters:NightTeams.matchTeams.map(c=>[c.id,c.batters.length,c.pitchers.length]),dream:NightDream.get('dream-npb').startingOrder,settings:__upgrade.settings,song:await __upgrade.vault.get('user:compatibility')}));
 for(const [key,value] of Object.entries(after.storage))check('preserved '+key,value===before.storage[key]);
 assert.deepEqual(after.rosters,before.rosters);check('registered roster IDs and counts preserved',true);assert.deepEqual(after.dream,before.dream);check('dream team membership preserved',true);
 check('user song survives IndexedDB update',after.song?.name==='旧版で登録した曲'&&await page.evaluate(async()=>Array.from(new Uint8Array(await (await __upgrade.vault.get('user:compatibility')).blob.arrayBuffer())).join(','))==='1,3,3,7');
 check('legacy settings migrate without changing voice or custom values',after.settings.graphicsQuality==='standard'&&after.settings.unrelatedUserFlag==='keep'&&after.settings.characterVoiceVolume===65&&after.settings.music.cheer===61&&after.settings.music.assignments['team:'+before.teamId].cheer==='user:compatibility');
 await page.locator('#resume-game').tap();await page.waitForFunction(()=>__upgrade.game&&!__upgrade.game.startBlocked,null,{timeout:90000});
 check('old match resumes with same inning, score and custom team',await page.evaluate(id=>__upgrade.game.totalInnings===3&&__upgrade.game.inning===2&&__upgrade.game.homeScore===1&&__upgrade.game.teams.home.id===id,before.teamId));
 await page.evaluate(()=>__upgrade.home());
 // Complete all optional cache entries before testing the advertised full offline set.
 const required=await page.evaluate(async()=>{const text=await(await fetch('./sw.js')).text();const list=text.match(/const FILES=(\[[^;]+\]);/)[1];return Function('return '+list)();});
 await page.evaluate(()=>navigator.serviceWorker.controller.postMessage({type:'WARM_OFFLINE'}));
 const completeCache=await waitForObserved(page,async files=>{const names=await caches.keys(),name=names.find(n=>n.startsWith('nightball-v383-'));if(!name)return {ready:false,declared:files.length,present:0,missing:files};const c=await caches.open(name),found=await Promise.all(files.map(f=>c.match(f))),missing=files.filter((_,i)=>!found[i]);return {ready:missing.length===0,name,declared:files.length,present:files.length-missing.length,missing};},required,'completeOfflineCache');
 check('complete offline cache contains every declared entry',completeCache.ready&&completeCache.present===required.length&&completeCache.missing.length===0);
 await ctx.setOffline(true);await page.reload({waitUntil:'load'});await page.waitForFunction(v=>NightballAppVersion===v,version);
 check('offline /bbg/ reload runs actual current build',await page.locator('[data-mode="match"]').isVisible());
 await page.locator('[data-mode="match"]').tap();await page.locator('[data-action="ui-match-start"]').waitFor({state:'visible'});
 check('offline setup retains all nine inning choices',await page.locator('[data-innings]').count()===9);
 await page.screenshot({path:resolve(out,'offline-setup.png')});
 await page.evaluate(()=>__upgrade.home());await page.locator('#notice-card').tap();
 check('offline latest notice identifies current release',(await page.locator('#modal-content').innerText()).includes('v'+version));
 report.errors=errors;check('upgrade and offline flow have no uncaught errors',errors.length===0);
 report.requests={old:requests.filter(x=>x.phase==='old').reduce((n,x)=>n+x.bytes,0),updated:requests.filter(x=>x.phase==='new').reduce((n,x)=>n+x.bytes,0),count:requests.length};
 await ctx.close();
 // Fresh install: observe worker traffic together with the page, before idle warm.
 const fresh=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1}),p=await fresh.newPage();let start=requests.length;
 await p.addInitScript(()=>localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,tts:false})));
 await p.goto(url,{waitUntil:'load'});await p.waitForFunction(v=>NightballAppVersion===v,version);await p.evaluate(async()=>{await navigator.serviceWorker.ready;});
 const initial=requests.slice(start);report.fresh={requests:initial.length,bytes:initial.reduce((n,x)=>n+x.bytes,0),audio:initial.filter(x=>x.path.endsWith('.mp3')).map(x=>x.path),archive:initial.some(x=>x.path.includes('release-history-'))};
 check('fresh page and worker avoid eager audio and archive',report.fresh.audio.length===0&&!report.fresh.archive);
 await fresh.close();
 console.log('PASS real service-worker update, storage migration, project path and complete offline startup');
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));await browser.close();await new Promise(r=>server.close(r));}
