// Playwright + Chromium; local fixture, no network or production game data.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {readFile,mkdir,writeFile}=require('node:fs/promises'),{resolve,extname,sep}=require('node:path');
const root=resolve(__dirname,'../../dist'),dest=process.env.STADIUM_REPORT_DIR;
const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=require('node:http').createServer(async(req,res)=>{
 try{const path=new URL(req.url,'http://127.0.0.1').pathname;
  const file=resolve(root,'.'+(path==='/'?'/index.html':decodeURIComponent(path)));
  assert(file.startsWith(root+sep));const contents=await readFile(file);
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(contents);
 }catch{res.writeHead(404);res.end();}
});
const report={clicks:[],errors:[],images:[]};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
 page.on('pageerror',e=>{report.errors.push(e.message);console.warn(e.stack);});
 page.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('404'))console.warn(msg.text());});
 await page.route('**/*',r=>/^http:\/\/127\.0\.0\.1:/.test(r.request().url())?r.continue():r.abort());
 page.setDefaultTimeout(20000);
 if(dest)await mkdir(dest,{recursive:true});
 const snap=async(name)=>{if(dest){await page.screenshot({path:resolve(dest,name+'.png')});report.images.push(name);}};
 const tap=async(q)=>{const loc=page.locator(q).first();await loc.tap();report.clicks.push(q);};
 const set=async(key,value)=>page.locator('[data-nb="'+key+'"]').selectOption(value);
 const act=name=>tap('[data-nb-do="'+name+'"]');
 const nav=name=>tap('[data-su="panel"][data-value="'+name+'"]');
 try{
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.NightBrand&&!!window.NightParkEvents&&!!window.NightStadiumData&&!!window.NightballAppVersion);
 report.version=await page.evaluate(()=>window.NightballAppVersion);
 await page.evaluate(()=>document.querySelector('#menu-team-edit').click());
 await tap('[data-editor="stadium"]');
 await tap('[data-su="template"][data-value="harbor"]');
 await tap('[data-su="team"]');await nav('brand');
 await set('club','2');await act('team');
 await snap('01-club');
 await tap('[data-su="parent"]');await nav('ads');
 await set('zone','lf');await set('scope','lf:0');
 await set('mode','custom');
 await page.locator('[data-nb="copy"]').fill('NIGHT GAME');
 await act('ads');
 assert.equal(await page.locator('[data-nb="copy"]').inputValue(),'NIGHT GAME');
 await set('moveTo','rc:0');await act('swap');
 await set('zone','rc');await set('scope','rc:0');
 assert.equal(await page.locator('[data-nb="copy"]').inputValue(),'NIGHT GAME');
 await snap('02-print');
 await tap('[data-su="parent"]');await nav('menu');await nav('vision');await act('wide');
 await set('aux','both');await page.locator('[data-nb="clock"]').check();
 await tap('[data-su="view"][data-value="batter"]');await snap('03-scoreboard');
 await tap('[data-su="home"]');await nav('events');await set('preset','festive');
 report.audio=[];
 for(const k of ['start','score','hr']){
  await set('event',k);await act('play');
  await page.waitForFunction(()=>document.querySelector('[data-nb-status]')?.textContent);
  report.audio.push(await page.locator('[data-nb-status]').innerText());
  if(k==='hr')await snap('04-fireworks');
  await act('stop');
 }
 report.data=await page.evaluate(async()=>{
  const B=NightBrand,E=NightParkEvents,D=NightStadiumData,L=NightStadiumLayout,S=NightStadium;
  const {buildCustomPark}=await import('./custom-park3d.js?v=397');
  const T=await import('./vendor/three.module.min.js'),{clearStudio}=await import('./stadium-render-ultra.js?v=397');
  const wait=(n=0)=>new Promise(r=>setTimeout(r,n));
  const boardTexture=new T.CanvasTexture(document.createElement('canvas'));
  let disposed=false;boardTexture.addEventListener('dispose',()=>disposed=true);
  const colors=[],g=new T.Group(),built=[];
  for(const meta of L.templates){
   const s=B.applyTeam(L.suggest(L.template(meta.id)),NightTeams.all[0]);
   s.ultra.vision.aux='both';s.ultra.vision.clock=true;s.ultra.events=E.normalize({preset:'festive'});
   const p=S.makePark(s,'custom-test');
   buildCustomPark(g,p,{boardTexture,software:true});
   const face=g.getObjectByName('Studio · aux');
   const hand=g.userData.parkDisplay,cue={park:p,phase:'intro',inning:1,half:'top',side:'away',homeScore:0,awayScore:0};
   E.sync(cue,{enabled:false,active:true});cue.field={resolved:true,outcome:'hr'};cue.awayScore++;E.onEvent(cue,'hit',{kind:'hr'});
   hand.update(cue);
   let finite=true;g.traverse(x=>{for(const n of x.geometry?.attributes?.position?.array||[])if(!Number.isFinite(n))finite=false;});
   built.push({id:meta.id,ads:hand.report.mounted.length,cuts:hand.report.suppressed,aux:hand.report.aux.length,shared:face?.material.map===boardTexture,finite,burst:!!g.getObjectByName('Studio · fireworks'),dome:!!p.roofHeight});
   E.sync(null,{});clearStudio(g);
  }
  for(const team of [...NightTeams.all,...NightTeams.custom,...NightTeams.npb,...NightTeams.kbo]){const s=B.applyTeam(L.template('harbor'),team);colors.push({color:s.wallColor,contrast:B.contrast(s.wallColor),logo:s.ultra.brand.team.logo});}
  const c=document.createElement('canvas');c.width=240;c.height=90;const ctx=c.getContext('2d');ctx.fillStyle='#fe2739';ctx.fillRect(0,0,120,90);ctx.fillStyle='#00aa0e';ctx.fillRect(120,0,120,90);
  const png=await D.putAsset(new File([await new Promise(r=>c.toBlob(r,'image/png'))],'art.png',{type:'image/png'}));
  const wav=new Uint8Array(44+16000),dv=new DataView(wav.buffer);
  for(const [pos,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])wav.set(new TextEncoder().encode(str),pos);
  for(const [pos,val] of [[4,wav.length-8],[16,16],[24,8000],[28,16000],[40,wav.length-44]])dv.setUint32(pos,val,true);
  for(const [pos,val] of [[20,1],[22,1],[32,2],[34,16]])dv.setUint16(pos,val,true);
  const audio=await E.importSong(new File([wav],'cue.wav',{type:'audio/wav'}));
  const base=B.applyTeam(L.template('harbor'),NightTeams.all[0]);base.ultra.vision.aux='both';
  const s=B.editAd(B.editAd(base,'all','real'),'rc:0','custom',{image:png.id,text:'Fallback'});
  s.ultra.events=E.normalize({preset:'festive',hr:{track:audio.id}});
  const real=S.makePark(s,'custom-brand');
  buildCustomPark(g,real,{preview:true,software:true});
  const report=g.userData.parkDisplay.report;
  for(let n=0;n<60&&report.images.length<3;n++)await wait(32);
  const art=report.images.includes(png.id),original=report.images.some(x=>x.endsWith('boards.webp')),fallback=B.teamShape({name:'Alpha',logo:'https://invalid.invalid/'}).logo;
  const localTrack=await E.preview(s,'hr');E.stopPreview();
  const saved=D.save(s),snapshot=D.decode(D.share(saved));
  const roundtrip=JSON.stringify(snapshot).includes(png.id)&&JSON.stringify(snapshot).includes(audio.id);
  clearStudio(g);
  return {built,colors,art,original,fallback,localTrack,roundtrip,disposed,children:g.children.length};
 });
 const display=await page.evaluate(async()=>{
  const {StadiumRenderer}=await import('./stadium3d.js?v=397');
  const boardCanvas=document.createElement('canvas');boardCanvas.width=1024;boardCanvas.height=448;
  const s=NightBrand.applyTeam(NightStadiumLayout.template('classic'),{name:'東アジアベースボールクラブ',mark:'東',primary:'#067059',accent:'#efae54'});
  s.name='日本・台湾・韓国 NIGHTBALL スペシャルクラシックスタジアム 2026';
  const p=NightStadium.makePark(s,'custom-board-qa');
  const T=await import('./vendor/three.module.min.js'),{buildCustomPark}=await import('./custom-park3d.js?v=397'),{clearStudio}=await import('./stadium-render-ultra.js?v=397');
  const group=new T.Group(),boardTexture=new T.CanvasTexture(boardCanvas);
  buildCustomPark(group,p,{boardTexture,software:true});
  const stage={parkKey:p.id,scene:{userData:{}},boardCanvas,boardTexture,customBoardStyle:'classic',clubImages:new Map(),loadClubLogo:()=>null};
  const g={phase:'aim',inMatch:true,inning:9,half:'top',park:p,teams:{home:{name:'NIGHTBALL CHAMPIONS',color:'#dc3a84',scoreMark:'NBC'},away:{name:'東アジアベースボールクラブ',color:'#257e52',scoreMark:'東'}},
   away:[2,1,1,0,0,2,1,1,12],home:[3,2,2,0,1,3,2,4],homeScore:17,awayScore:20,homeHits:24,awayHits:22,homeErrors:1,awayErrors:2,
   balls:3,strikes:2,outs:2,batter:{id:'one',name:'ロングネーム・スラッガー',no:34},pitcher:{id:'two',name:'LONG NAME PITCHER',no:28}};
  StadiumRenderer.prototype.drawBoard.call(stage,g);
  const d=group.userData.parkDisplay;d.update(g);
  const before=boardCanvas.toDataURL(),version=boardTexture.version;
  d.update(g);if(boardTexture.version!==version)throw Error('Redundant board upload');
  g.balls=0;d.update(g);if(boardTexture.version<=version)throw Error('Stale count on board');
  g.awayScore++;g.away[8]++;g.phase='result';g.hit={kind:'hr',exitKmh:147};
  StadiumRenderer.prototype.drawBoard.call(stage,g);
  const calls=boardCanvas.toDataURL();d.update(g);if(boardCanvas.toDataURL()!==calls)throw Error('Result overwritten');
  clearStudio(group);
  return [before,calls];
 });
 assert.notEqual(display[0],display[1],'board updated');
 if(dest)for(const [i,name] of ['05-classic-count','06-classic-runs'].entries()){
  await writeFile(resolve(dest,name+'.png'),Buffer.from(display[i].split(',')[1],'base64'));report.images.push(name);
 }
 const data=report.data;
 assert.equal(data.children,0);assert.equal(data.disposed,false);assert(data.art&&data.original);assert(data.roundtrip);assert(!data.fallback);
 assert(data.built.every(b=>b.ads>=20&&b.aux===2&&b.shared&&b.finite&&b.burst!==b.dome));
 assert(data.colors.every(c=>c.contrast>=6&&c.logo));
 assert(report.audio.every(t=>t.includes('試聴中')));assert.equal(data.localTrack,'playing');
 assert.equal(report.errors.length,0);
 console.log('PASS',JSON.stringify(report));
 }catch(e){await snap('failure');console.warn(report,await page.locator('body').innerText().then(t=>t.slice(-320)));throw e;}
 finally{if(dest)await writeFile(resolve(dest,'results.json'),JSON.stringify(report,null,2));}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
