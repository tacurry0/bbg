/* Validate shipped canvas/WebP channels in actual renderer methods, without an extra field/GPU pass. */
import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url), {chromium}=require('playwright');
const stage=process.argv[2]||'after', root=resolve('dist'),out=resolve(process.env.KIT_OUT||'work/uniforms');
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const server=createServer(async(req,res)=>{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/bbg\//,'/'),f=resolve(root,'.'+(path==='/'?'/index.html':path));if(!f.startsWith(root+sep))return res.writeHead(403).end();
 try{let b=await readFile(f);
 res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
const proof=stage==='proof',report={kind:'isolated Chromium image decoder + StadiumRenderer.styleGamePlayer on real player materials, no field raster in matrix',proof,errors:[],wire:false,rows:[],extras:[]};
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});report.browser=await browser.version();
 const page=await browser.newPage({serviceWorkers:'block'});page.setDefaultTimeout(90000);
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.route('**/bbg/stage.html',r=>r.fulfill({body:'<html lang="ja"><body></body></html>',contentType:'text/html'}));
 await page.goto('http://127.0.0.1:'+server.address().port+'/bbg/stage.html');
 for(const f of ['ratings-data','pitching-expansion-2026','batting-expansion-2026','players','pro-parks','uniform-editor','pennant','apbc-data','npb-data','npb-rosters','kbo-data','kbo-rosters','opening-lineups-2026','custom-teams','dream-teams','studio-ug-reference','mochi-face','yosi-face'])await page.addScriptTag({url:'./'+f+'.js'});
 let attempt=0;
 await page.route('**/owls/home.webp',async r=>{
  // Two real failed HTTP responses followed by an intact WebP for the same ID.
  if(!attempt)return r.continue();
  if(attempt++===1)return r.fulfill({status:404,body:''});
  if(attempt===3)return r.fulfill({status:200,contentType:'image/webp',body:'broken'});
  return r.continue();
 });
 await page.exposeFunction('kitBreakImage',()=>{attempt=1;});
 const data=await page.evaluate(async proof=>{
  const T=await import('./vendor/three.module.min.js'),{StadiumRenderer}=await import('./stadium3d.js'),{decorateChibiPlayer}=await import('./stadium-premium.js'),{backName,prepareKitArt,closeKitArt}=await import('./uniform-render.js');
  const U=NightUniforms,r=Object.create(StadiumRenderer.prototype);r.scene=new T.Scene();r.materials=new Map();r.gl={isSoftwareRenderer:false};
  r.geometries={sphere:new T.SphereGeometry(1,16,12),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};
  const actors=['pitcher','batter','runner','fielder','catcher'].map(role=>{const p=r.makePlayer(role,'home',18);decorateChibiPlayer(r,p);return p;});
  const clubs=[...NightTeams.matchTeams.filter(t=>!t.custom&&!t.customModel),...NightTeams.international],rows=[],extras=[];
  const assert=(v,msg)=>{if(!v)throw Error(msg)};
  assert((new Set(clubs.map(c=>c.id))).size===34&&clubs.length===34,'coverage');
  const cloth=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true});};
  const cases=[['0','周思齊'],['00','TANAKA'],['7','김도영'],['88','山田 太郎'],['123','WACHARAWONGPHONGSA'],['19','É. MUÑOZ'],['52','張育成'],['16','H. CHANG']];
  async function sample(club,side,i){
   const a=actors[i%5],[no,name]=cases[i%cases.length],g={teams:{[side]:club},conditionSeed:192},profile={id:club.id+'/'+side+'-p',no:no==='0'?0:no,name,hand:'R'};
   const id=club.id+'/'+side;const kit=U.defaultKit(club,side);
   if(!r.kitAtlases?.has(id))prepareKitArt(r,g);
   r.styleGamePlayer(a,g,side,profile);const ticket=a.kitTicket;
   assert(ticket,'ticket '+id);await ticket.entry.ready;assert(a.kitArtApplied===id,'asset '+id);const img=ticket.entry.image;
   assert(a.styleNo===profile.no,'number loss');assert(a.arms.every(m=>m.material.map===ticket.entry.sleeve.map)&&a.socksMat.map===ticket.entry.socks&&a.legMat.map,'trims');
   const map=a.torsoMat.map,c=cloth(512,256),ref=cloth(512,256);c.setTransform(-1,0,0,1,512,0);c.drawImage(map.image,0,0);ref.drawImage(img,0,0,512,256,0,0,512,256);
   const src=ref.getImageData(0,0,512,256).data,actual=c.getImageData(0,0,512,256).data;
   function diff(x1,y1,x2,y2){
    let changed=0;
    for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++){
     const j=(x+y*512)*4;if(Math.abs(src[j]-actual[j])+Math.abs(src[j+1]-actual[j+1])+Math.abs(src[j+2]-actual[j+2])>15)changed++;
    }
    return changed;
   }
   assert(diff(176,20,336,129)===0,'front unexpectedly covered or flipped: '+id);
   const left=diff(0,72,64,185),right=diff(448,72,512,185);
   assert(left>20&&right>20&&diff(193,134,248,184)>18,'number seam/chest '+id);
   assert(diff(0,36,78,70)+diff(434,36,512,70)>65,'missing name '+name);
   const cap=cloth(64,64);cap.drawImage(img,0,256,64,64,0,0,64,64);
   assert(cap.canvas.toDataURL()===a.logoCanvas.toDataURL(),'cap '+id);
   const assembled=cloth(140,117),expected=cloth(140,117);
   assembled.drawImage(c.canvas,442,70,70,117,0,0,70,117);assembled.drawImage(c.canvas,0,70,70,117,70,0,70,117);
   expected.drawImage(img,442,70,70,117,0,0,70,117);expected.drawImage(img,0,70,70,117,70,0,70,117);
   const w=Math.min(117*.57,121/no.length);for(let n=0;n<no.length;n++)expected.drawImage(img,6+50*Number(no[n]),324,50,88,70+(n-no.length*.5)*w,0,w,117);
   const x=assembled.getImageData(0,2,140,114).data,y=expected.getImageData(0,2,140,114).data;
   let sum=0;for(let j=0;j<x.length;j++)sum+=Math.abs(x[j]-y[j]);const mean=sum/x.length;
   assert(mean<2.5,'unwrapped back differs from independently composed upright atlas digits '+id+': '+mean);
   r.styleGamePlayer(a,g,side,profile);assert(a.torsoMat.map===map,'cache lost');
   return {id,role:a.role,no,name:backName(name),left,right,meanError:mean};
  }
  for(const c of proof?[clubs.find(t=>t.id==='owls')]:clubs)for(const side of ['home','away'])rows.push(await sample(c,side,rows.length));
  const c=clubs.find(t=>t.id==='owls'),a=actors[0];
  for(const [i]of cases.entries())extras.push(await sample(c,'home',i));
  const g={teams:{home:c,away:c},conditionSeed:111},profile={id:'qa',no:42,name:'FONT',hand:'R'};
  U.apply([c],{owls:{color:'#245582',home:{wordmark:'MY KIT'}}});
  r.styleGamePlayer(a,g,'home',profile);assert(!a.kitArtApplied&&!a.kitTicket&&!a.socksMat.map&&a.capMat.color.getHexString()==='245582'&&a.uniformTextureKey.includes('MY KIT'),'local and legacy override');
  for(const side of ['home','away']){
   const wire={...U.defaultKit(c,side),shirt:'#dd2321',wordmark:'REMOTE',frontNumber:false};g.uniformKits={[side]:wire};r.styleGamePlayer(a,g,side,profile);
   assert(!a.kitTicket&&a.torsoMat.userData.uniformBase===wire.shirt&&a.uniformTextureKey.includes('REMOTE'),'wire wins '+side);
  }
  U.apply([c],{});delete g.uniformKits;r.styleGamePlayer(a,g,'home',profile);const previous=a.kitTicket;
  const simple={id:'test-user',custom:true,color:'#123456',accent:'#ffaabb',mark:'X'};
  r.stylePlayer(a,'home',42,simple,null,'normal',profile);await previous.entry.ready;
  assert(!a.kitTicket&&!a.kitArtApplied&&!a.socksMat.map,'custom retained');
  for(const club of NightTeams.matchTeams.filter(t=>t.customModel)){
   r.stylePlayer(a,'home',18,club,null,'normal',profile);assert(!a.kitTicket&&!a.kitArtApplied,club.id);
  }
  assert(r.uniformTextures.size<=32,'texture cache');
  const cache=r.kitAtlases.size;assert(cache<=6,'atlas LRU '+cache);
  closeKitArt(r);assert(r.kitAtlases.size===0,'retained atlas');
  const replay=Object.create(StadiumRenderer.prototype);
  Object.assign(replay,{scene:r.scene,materials:new Map(),gl:r.gl,geometries:r.geometries});
  const p=replay.makePlayer('pitcher','home',18);decorateChibiPlayer(replay,p);
  await window.kitBreakImage();const fallback=[];
  const home={teams:{home:c}};
  for(const pass of ['404','invalid-webp','retry']){
   prepareKitArt(replay,home);replay.styleGamePlayer(p,home,'home',profile);
   const ok=await p.kitTicket.entry.ready;
   fallback.push({pass,ok,applied:p.kitArtApplied,visible:!!p.torsoMat.map});
   assert(!!p.torsoMat.map&&ok===(pass==='retry')&&p.kitArtApplied===(ok?'owls/home':null),'fallback or retry: '+pass);
  }
  // No event-loop turn before the second selection: a request from the old match
  // cannot replace the new shirt even if that old WebP decodes successfully.
  const away={teams:{away:c}};
  prepareKitArt(replay,away);replay.styleGamePlayer(p,away,'away',profile);const stale=p.kitTicket;
  assert(stale.entry.state==='pending','stale test was cached');
  prepareKitArt(replay,home);replay.styleGamePlayer(p,home,'home',profile);
  assert(await stale.entry.ready&&p.kitArtApplied==='owls/home','wrong previous-game kit');
  closeKitArt(replay);assert(!replay.kitAtlases.size,'failed atlas retained');
  return {rows,extras,wire:true,fallback,staleRetained:false,customPreserved:NightTeams.matchTeams.filter(t=>t.customModel).map(t=>t.id),atlasCache:cache,torsoCache:r.uniformTextures.size};
 },proof);
 Object.assign(report,data);assert.equal(report.rows.length,proof?2:68);assert.deepEqual(report.errors,[]);console.log('PASS',report.rows.length,'regular uniforms; 8 seam samples; both wire sides; legacy; custom guards');
}finally{
 await writeFile(out+'/'+stage+'-matrix.json',JSON.stringify(report,null,2));await browser?.close();server.close();
}
