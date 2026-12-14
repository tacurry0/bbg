// Two fresh browser clients; all game and reconnection code except the PeerJS
// network transport is the app under test. No public lobby or server involved.
'use strict';
const assert=require('node:assert/strict');
const {readFile,mkdir}=require('node:fs/promises');
const {extname,resolve,sep}=require('node:path');
const {createServer}=require('node:http');
const {chromium}=require('playwright');
const fake=require('../helpers/fake-peer.cjs');
const base=resolve(__dirname,'../../dist');
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav','.png':'image/png','.json':'application/json','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const name=new URL(req.url,'http://localhost').pathname;
  const path=resolve(base,'.'+(name==='/'?'/index.html':decodeURIComponent(name)));
  if(!path.startsWith(base+sep))throw Error('bad path');
  let data=await readFile(path);
  if(path.endsWith('/app.js')){
   const marker='globalThis.NightballAppVersion=APP_BUILD_VERSION;';
   data=data.toString().replace(marker,marker+'globalThis.probe={get game(){return game},get online(){return online},get settings(){return settings},onlineSendLobbyConfig};');
  }
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
const log=process.env.STADIUM_REPORT_DIR;
async function snap(page,label){if(log){await mkdir(log,{recursive:true});await page.screenshot({path:resolve(log,label+'.png'),timeout:25000});}}
const tap=async(p,selector)=>p.locator(selector).first().tap();
const kind=async(p,k)=>p.locator('#modal-content[data-kind="'+k+'"]').waitFor({state:'visible'});
const wait=(p,fn,v)=>p.waitForFunction(fn,v,{timeout:30000});
const errors=[];
const device={viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'};
function handle(p){
 p.setDefaultTimeout(18000);p.on('pageerror',e=>errors.push(e.message));
 // Keep all storage and traffic inside a disposable loopback-only profile.
 return p.route('**/*',r=>/^https?:\/\/127\.0\.0\.1:/.test(r.request().url())?r.continue():r.abort());
}
async function system(page){
 await wait(page,()=>!!document.querySelector('#menu-settings')?.onclick);
 await tap(page,'#menu-settings');await kind(page,'settings');
 const btn=page.locator('[data-settings-section=system]');
 if(await btn.getAttribute('aria-expanded')!=='true')await btn.tap();
}
async function media(browser,url){
 const source=await browser.newContext(device),target=await browser.newContext(device);
 const a=await source.newPage(),b=await target.newPage();
 for(const p of [a,b]){
  await handle(p);await p.goto(url,{waitUntil:'domcontentloaded'});await wait(p,()=>!!window.NightStadiumData&&!!window.NightStadiumLayout);
 }
 // Generate a two-colour test image and a tenth of a second of PCM silence.
 const files=await a.evaluate(async()=>{
  const D=NightStadiumData,L=NightStadiumLayout;
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d');ctx.fillStyle='#ffaa00';ctx.fillRect(5,5,100,100);ctx.fillStyle='#145643';ctx.fillRect(5,5,12,30);
  const png=await new Promise(r=>c.toBlob(r,'image/png'));
  const bytes=new Uint8Array(44+1600),dv=new DataView(bytes.buffer);
  for(const [pos,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])bytes.set(new TextEncoder().encode(str),pos);
  for(const [pos,val] of [[4,bytes.length-8],[16,16],[24,8000],[28,16000],[40,1600]])dv.setUint32(pos,val,true);
  for(const [pos,val] of [[20,1],[22,1],[32,2],[34,16]])dv.setUint16(pos,val,true);
  const img=await D.putAsset(new File([png],'private.png',{type:'image/png'}));
  const snd=await D.putAsset(new File([bytes],'private.wav',{type:'audio/wav'}));
  const input=L.suggest(L.template('harbor'));input.ultra.ads={mode:'custom',image:img.id,faces:{'lc:0':{mode:'custom',image:img.id}}};
  input.ultra.events={preset:'festive',hr:{track:snd.id}};const spec=D.save(input);
  const draft={spec,editId:spec.id,zone:'rf',view:'pitch',pending:{key:'height0',value:'2.'},cam:{angle:3,elev:18,zoom:1.4},history:{past:[L.template('local')],future:[]}};
  D.draft(draft);D.savePart(spec,'ads','テスト素材');
  const data=Object.fromEntries(Object.keys(localStorage).filter(k=>k==='nightball.customParks'||k.startsWith('nightball.stadium.')).map(k=>[k,localStorage.getItem(k)]));
  let rejected=0;
  for(const bad of [new File(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'],'svg',{type:'image/svg+xml'}),new File([bytes],'x.png',{type:'image/png'}),new File(['RIFF0000WAVEbad'],'x.wav',{type:'audio/wav'})]){
   try{await D.putAsset(bad);}catch{rejected++;}
  }
  return {id:spec.id,ids:[img.id,snd.id],backup:{app:'nightball',version:1,data},code:D.share(spec),none:await (await D.exportFile(spec)).text(),full:await (await D.exportFile(spec,[img.id,snd.id])).text(),rejected};
 });
 assert.equal(files.rejected,3);
 assert(!JSON.stringify(files.backup).includes('private.png'));
 assert.equal(JSON.parse(files.none).media.length,0);
 assert.equal(JSON.parse(files.full).media.length,2);assert(!files.full.includes('private.'));
 await system(a);
 const [backup]=await Promise.all([a.waitForEvent('download'),tap(a,'[data-action=backup-export]')]);
 const jsonBackup=await readFile(await backup.path());
 const parsed=JSON.parse(jsonBackup);
 for(const [k,val] of Object.entries(files.backup.data))assert.equal(parsed.data[k],val);
 assert.equal(JSON.stringify(parsed).includes('private.png'),false);
 await tap(a,'#menu-home');
 await tap(a,'[data-mode=match]');await kind(a,'setup');await tap(a,'[data-action=ui-park-open]');await kind(a,'park-picker');
 await tap(a,'[data-action=stadium-editor]');await kind(a,'stadium-editor');
 await tap(a,'[data-su=entry][data-value=saved]');await tap(a,'[data-su=share][data-value="'+files.id+'"]');
 const checks=a.locator('.nbsd-media input');
 await checks.first().check();assert(await a.locator('[data-nbsd=download]').isDisabled());
 await a.locator('[data-nbsd=rights]').check();assert(await a.locator('[data-nbsd=download]').isEnabled());
 await checks.nth(1).check();assert(await a.locator('[data-nbsd=download]').isDisabled());
 await a.locator('[data-nbsd=rights]').check();await a.locator('[data-nbsd=download]').scrollIntoViewIfNeeded();await snap(a,'07-share-390');
 const [download]=await Promise.all([a.waitForEvent('download'),tap(a,'[data-nbsd=download]')]);
 assert.match(download.suggestedFilename(),/\.nbpark$/);
 assert.equal(await readFile(await download.path(),'utf8'),files.full);
 const missing=await b.evaluate(async f=>{
  const D=NightStadiumData;
  const desc=await D.importFile(new File([f.none],'spec.nbpark'));const copy=D.save(desc.spec,{asNew:true});
  const doc=JSON.parse(f.full);doc.media[1].bytes=doc.media[0].bytes;
  let rejected=false;try{await D.importFile(new File([JSON.stringify(doc)],'bad.nbpark'));}catch{rejected=true;}
  return {missing:(await D.assets(copy)).filter(v=>v.missing).length,id:copy.id,rejected,untouched:!await D.asset(f.ids[0]),right:copy.right};
 },files);
 assert(missing.rejected&&missing.untouched&&missing.missing===2&&files.id!==missing.id&&missing.right===94);
 await b.evaluate(async f=>{
  const D=NightStadiumData;await D.importFile(new File([f.full],'spec.nbpark'));
 },files);
 await system(b);
 const [chooser]=await Promise.all([b.waitForEvent('filechooser'),tap(b,'[data-action=backup-import]')]);
 await Promise.all([b.waitForNavigation({waitUntil:'domcontentloaded'}),chooser.setFiles({name:'nightball-backup.json',mimeType:'application/json',buffer:jsonBackup})]);
 await wait(b,()=>!!window.NightStadiumData);
 const after=await b.evaluate(async f=>{
  const D=NightStadiumData,draft=D.recover(),spec=D.list().find(s=>s.id===f.id),rows=await D.assets(spec);
  return {ids:rows.map(r=>r.id),types:rows.map(r=>r.type),draftOk:draft?.spec.id===spec.id&&draft.pending.value==='2.'&&draft?.history?.past?.length===1,
   shared:D.copies('ads')[0].spec.ultra.ads.image===spec.ultra.ads.image,exact:D.share(spec)===f.code};
 },files);
 assert(after.draftOk&&after.shared&&after.exact);assert.deepEqual(after.ids,files.ids);assert.deepEqual(after.types,['image/png','audio/wav']);
 console.log('PASS two isolated profiles: custom PNG and WAV, rights reset, actual download, missing assets, corrupt media rollback, backup, shelf, draft, reload, re-share');
 await source.close();await target.close();
}
async function editor(browser,url){
 const c=await browser.newContext(device),p=await c.newPage();
 await handle(p);
 const enter=async()=>{
  await wait(p,()=>document.querySelector('[data-mode=match]')?.onclick&&!!window.probe);
  await tap(p,'[data-mode=match]');await kind(p,'setup');await tap(p,'[data-action=ui-park-open]');await kind(p,'park-picker');
  await tap(p,'[data-action=stadium-editor]');await kind(p,'stadium-editor');
 };
 await p.goto(url,{waitUntil:'domcontentloaded'});await enter();
 const selected=()=>p.evaluate(()=>probe.settings.park),start=await selected();
 await tap(p,'[data-su=template][data-value=harbor]');await tap(p,'[data-su=terrace][data-value=right]');
 const name=p.locator('#stadium-name');await name.fill('確認用テラス');await name.blur();
 await tap(p,'[data-su=save]');
 const first=await p.evaluate(()=>NightStadiumData.list()[0]);assert(first&&first.right===94&&first.name==='確認用テラス');assert.equal(await selected(),start);
 await name.fill('保存しない編集');await name.blur();await tap(p,'[data-su=view][data-value=batter]');
 await wait(p,()=>NightStadiumData.recover()?.spec.name==='保存しない編集');
 await p.reload({waitUntil:'domcontentloaded'});await enter();await tap(p,'[data-su=resume]');
 assert.equal(await name.inputValue(),'保存しない編集');
 assert.equal(await p.evaluate(()=>NightStadiumData.list()[0].name),'確認用テラス');
 assert(await p.locator('[data-su=undo]').isEnabled());
 // Simulate a full browser store only during an intentional overwrite.
 await p.evaluate(()=>{
   const set=Storage.prototype.setItem;
   window.restoreSpace=()=>{Storage.prototype.setItem=set;};
   Storage.prototype.setItem=function(k,v){if(k===NightStadium.KEY)throw new DOMException('Out of space','QuotaExceededError');return set.call(this,k,v);};
 });
 await tap(p,'[data-su=save]');await p.locator('.su-warning').waitFor({state:'visible'});
 assert.equal(await p.evaluate(()=>NightStadiumData.list()[0].name),'確認用テラス');
 assert.equal(await name.inputValue(),'保存しない編集');
 await snap(p,'07-quota-before-retry');
 await p.evaluate(()=>restoreSpace());await tap(p,'.su-warning [data-su=save]');
 const saved=await p.evaluate(()=>NightStadiumData.list()[0]);assert.equal(saved.id,first.id);assert.equal(saved.name,'保存しない編集');
 await tap(p,'[data-su=more]');
 await p.locator('[data-nbsd=copy-name]').fill('別名テスト');await tap(p,'[data-nbsd=copy]');
 const copy=await p.evaluate(()=>NightStadiumData.list().find(s=>s.name==='別名テスト'));
 assert(copy&&copy.id!==first.id);assert.equal(await selected(),start);
 await tap(p,'[data-nbsd=match]');await kind(p,'setup');assert.equal(await selected(),copy.id);
 await tap(p,'[data-action=ui-park-open]');await kind(p,'park-picker');await tap(p,'[data-action=stadium-editor]');await kind(p,'stadium-editor');
 await tap(p,'[data-su=entry][data-value=saved]');await tap(p,'[data-su=delete][data-value="'+copy.id+'"]');await tap(p,'[data-su=confirm]');
 assert.notEqual(await selected(),copy.id);assert.equal(await p.evaluate(()=>NightStadiumData.list().length),1);
 console.log('PASS app UI setup→editor→save without selection change→unsaved draft reload→overwrite→new ID copy→explicit match→selected-park deletion');
 await c.close();
}
async function online(browser,url){
 const context=await browser.newContext(device),host=await context.newPage(),guest=await context.newPage();
 const init=fake('park-reconnect-'+Date.now());
 for(const p of [host,guest]){
  await handle(p);await p.addInitScript(init);
  await p.goto(url,{waitUntil:'domcontentloaded'});await wait(p,()=>document.querySelector('[data-mode=online]')?.onclick&&!!window.probe);
  await p.evaluate(()=>NightCommunity.setName('Stadium tester'));
 }
 try{
  const park=await host.evaluate(()=>{
   const s=NightStadiumLayout.suggest(NightStadiumLayout.template('harbor'));
   Object.assign(s,{name:'同名球場',height0:11,bounce:1.13,roll:.8,wallRebound:.44,weather:'clear',surface:'artificial',windMode:'fixed',windDirection:90,windSpeed:5,venue:'retractable',roofHeight:68,roofOpen:'open',adText:'private'});
   s.ultra.events={preset:'festive',hr:{track:'su-'+'a'.repeat(64)}};s.ultra.ads={mode:'custom',image:'su-'+'b'.repeat(64)};
   return NightStadiumData.save(s);
  });
  await guest.evaluate(data=>{
   // Simulate a different profile whose SAME ID refers to an unrelated dome.
   const other={...NightStadiumLayout.template('dome'),id:data.id,name:data.name};
   NightStadium.register({getItem:()=>JSON.stringify([other])});
  },park);
  await tap(host,'[data-mode=online]');await tap(host,'[data-action=online-host]');
  const code=(await host.locator('.online-code').innerText()).trim();
  await wait(host,()=>document.querySelector('.pf-online-status')?.textContent.includes('接続を待って'));
  await tap(host,'[data-action=online-teams-open]');await kind(host,'online-teams');await tap(host,'[data-online-group=npb]');await tap(host,'[data-online-club]');
  await tap(host,'[data-action=online-park-open]');await kind(host,'online-park');await tap(host,'[data-online-park-group=custom]');await tap(host,'[data-online-park="'+park.id+'"]');
  await tap(guest,'[data-mode=online]');await guest.locator('#online-code-input').fill(code);await tap(guest,'[data-action=online-join]');
  await wait(guest,()=>document.querySelector('.pf-online-status')?.textContent.includes('接続しました'));
  await tap(guest,'[data-action=online-teams-open]');await tap(guest,'[data-online-group=npb]');await tap(guest,'[data-online-club]');
  await wait(guest,id=>probe.online.config?.park===id,park.id);
  assert(await host.locator('[data-action=online-start]').isDisabled());
  const envelope=await guest.evaluate(()=>probe.online.config.parkSpec);
  assert.equal(envelope.right,94);assert.equal(envelope.height0,11);assert(!/su-[0-9a-f]{64}|private/.test(JSON.stringify(envelope)));
  // A corrupt manifest must not silently select the guest's conflicting park.
  await host.evaluate(()=>{
   const packet=__bcLog.findLast(m=>m.t==='lobby-config');
   probe.online.session.send({...packet,parkSpec:{...packet.parkSpec,center:91}});
  });
  await wait(guest,()=>!probe.online.config&&probe.online.status.includes('競技条件'));
  await host.evaluate(()=>probe.onlineSendLobbyConfig());await wait(guest,()=>!!probe.online.config?.parkSpec);
  await tap(guest,'[data-action=online-ready]');
  await wait(host,()=>!document.querySelector('[data-action=online-start]').disabled);
  await Promise.all([snap(host,'07-online-lobby-host'),snap(guest,'07-online-lobby-guest')]);
  await tap(host,'[data-action=online-start]');
  for(const p of [host,guest])await wait(p,()=>window.probe.game?.onlineGame&&!probe.game.startBlocked);
  const capture=p=>p.evaluate(()=>{
   const {game:g,online:o}=probe;
   return {epoch:o.sync.epoch,id:g.park.id,geometry:g.park.fenceAnchors,heights:g.park.heightAnchors,weather:g.weather,wind:g.windVector(),check:NightStadiumData.online(g.park.customSpec).parkCheck};
  });
  const before=await capture(host);assert.deepEqual(await capture(guest),before);assert.equal(before.check,envelope.parkCheck);
  assert.equal(before.geometry[8],94);assert.equal(before.heights[0],11);assert.equal(before.wind.x,5);
  const wire=await host.evaluate(()=>__bcLog.find(m=>m.t==='start').parkSpec);assert.deepEqual(wire,envelope);
  await guest.evaluate(()=>probe.online.session.conn.close());
  for(const p of [host,guest])await wait(p,n=>probe.online.sync.epoch>n&&!probe.online.sync.recovering&&probe.online.session.open,before.epoch);
  const after=await capture(host);assert.deepEqual(after,{...before,epoch:before.epoch+1});assert.deepEqual(await capture(guest),after);
  assert(await host.evaluate(()=>__bcLog.some(m=>m.t==='sync-resume')));
  assert.equal(await guest.evaluate(id=>NightPlayers.parks.find(s=>s.id===id).customSpec.venue,park.id),'dome');
  console.log('PASS host + guest: same-ID isolation, corrupt lobby rejection, start manifest, 9 distances and heights, fixed wind, connection close, replacement channel, sync epoch + ACK',JSON.stringify(after));
 }catch(e){
  console.error('Client diagnostics:',await Promise.all([host,guest].map(p=>p.evaluate(()=>({modal:document.querySelector('#modal-content')?.dataset.kind,online:probe.online?.status,phase:probe.game?.phase,log:__bcLog.slice(-7).map(m=>m.t)})))),errors);
  throw e;
 }finally{await context.close();}
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
  await media(browser,url);await editor(browser,url);await online(browser,url);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
