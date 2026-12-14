// Run after overlaying core & one or more regions. The combined build requires
//   CHROMIUM_PATH=/path/to/chrome node tests/browser/real-ads-v396.cjs --all
// This isolated probe uses the production Image.decode, Canvas fallback,
// layout cache and local requests. The real game camera matrix is separate.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {createServer}=require('node:http');
const {chromium}=require('playwright');
const dist=path.resolve(__dirname,'../../dist'),root=path.resolve(process.env.REAL_ADS_DIR||path.join(dist,'assets/real-ads'));
const ids=fs.readdirSync(path.join(dist,'assets/3d')).filter(f=>f.endsWith('-real.glb')).map(f=>f.slice(0,-9)).sort();
const installed=ids.filter(id=>fs.existsSync(path.join(root,id,'manifest.json')));
if(process.argv.includes('--all'))assert.deepEqual(installed,ids);
assert(installed.length,'Install at least one regional artwork overlay.');
const scripts=['ratings-data','players','pro-parks','bbg-backstop-jp','bbg-backstop-tw','bbg-backstop-kr','bbg-backstop-anchors','bbg-backstop-layout','bbg-real-ads','renderer'].map(k=>k+'.js');
const types={'.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png'};
const seen=[],errors=[];
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1'),name=url.pathname.slice(5);
 if(url.pathname==='/bbg/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(
   '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><canvas style="width:390px;height:844px"></canvas>'+
   scripts.map(f=>'<script src="./'+f+'"></script>').join(''));
 let file;
 if(scripts.includes(name)||['canvas3d.js','pack-supporters.js','vendor/three.module.min.js','bbg-backstop-3d.js'].includes(name))file=path.join(dist,name);
 else if(/^assets\/real-ads\/[a-z0-9-]+\/(manifest\.json|[a-zA-Z0-9_-]+\.(webp|png))$/.test(name)&&url.search==='?v=396'){
  file=path.join(root,name.slice('assets/real-ads/'.length));seen.push(name);
 }
 if(!file||!url.pathname.startsWith('/bbg/'))return res.writeHead(404).end();
 try{
  const b=await fs.promises.readFile(file);
  res.writeHead(200,{'Cache-Control':'no-store','Content-Type':types[path.extname(file)]}).end(b);
 }catch{res.writeHead(404).end();}
});
(async()=>{
 let browser;
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||process.env.CHROME||undefined,headless:true,args:['--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ja-JP',serviceWorkers:'block'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(new URL(req.url()).origin!=='http://127.0.0.1:'+server.address().port)errors.push('external request');});
  await page.goto('http://127.0.0.1:'+server.address().port+'/bbg/');
  await page.evaluate(()=>{
   window.r=new NightRenderer(document.querySelector('canvas'));
   const hero=new NightRenderer(document.createElement('canvas'),true);
   hero.prepareMatch({park:NightPlayers.parks[0]});
  });
  // Exercise the real CPU material path with an asymmetric two-colour
  // swatch. A clipped quad should issue three texture draws (2+1), not
  // one textured triangle and a white trapezoid.
  const clip=await page.evaluate(async()=>{
   const T=await import('./vendor/three.module.min.js');
   const {CanvasSceneRenderer}=await import('./canvas3d.js?v=396');
   const {makeVenueSigns,disposeBackstopVisual}=await import('./bbg-backstop-3d.js?v=396');
   const surface=document.createElement('canvas'),image=document.createElement('canvas');
   image.width=image.height=64;
   const ink=image.getContext('2d');ink.fillStyle='#f11';ink.fillRect(0,0,32,64);
   ink.fillStyle='#1ff';ink.fillRect(32,0,32,64);
   const renderer=new CanvasSceneRenderer({canvas:surface});renderer.setSize(192,192);
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.08,30),ctx=renderer.ctx;
   let draws=0;
   const paint=ctx.drawImage.bind(ctx);ctx.drawImage=(src,...args)=>{if(src===image)draws++;return paint(src,...args);};
   const park={id:'tokyo-dome'};
   function pass(back,near){
    const z=near?.02:-2;
    const sign={id:'orientation',mount:'quad',src:[0,0,64,64],corners:[[-.5,.4,z],[.5,.4,z],[.5,-.4,-2],[-.5,-.4,-2]]};
    const group=makeVenueSigns(park,{image,parkId:park.id,signs:[sign]},true,[],true);
    scene.add(group);cam.position.z=back?-4:0;cam.lookAt(0,0,-2);
    scene.userData.staticRevision=(scene.userData.staticRevision||0)+1;
    draws=0;renderer.render(scene,cam);
    const left=ctx.getImageData(65,95,1,1).data,right=ctx.getImageData(126,95,1,1).data;
    disposeBackstopVisual(group);
    return {draws,oriented:left[0]>left[1]&&right[1]>right[0]};
   }
   return [pass(false,false),pass(true,false),pass(false,true)];
  });
  assert.deepEqual(clip.map(c=>c.draws),[2,0,3]);assert(clip[0].oriented);
  console.log('PASS Canvas3D front artwork, hidden reverse, near-plane triangle split');
  assert.deepEqual(seen,[],'unexpected preload before choosing a park');
  let signs=0,images=0,bytes=0,backdrops=0,fields=0,partial=0;
  // Force a second visit to the initial venue without a browser HTTP cache.
  for(const id of [...installed,installed[0]]){
   const manifest=JSON.parse(fs.readFileSync(path.join(root,id,'manifest.json'),'utf8'));
   const expected=['manifest.json'];if(manifest.signs.length)expected.push(manifest.atlas);
   const start=seen.length;
   const row=await page.evaluate(async id=>{
    const park=NightPlayers.parks.find(v=>v.id===id),g={park,phase:'aim',inMatch:true,regularPlay:true,centerFieldView:true};
    const require=(ok,label)=>{if(!ok)throw Error(id+' '+label);};
    const layout=BbgBackstopLayout,api=BbgRealAds;
    const previous=api.state(r);
    r.prepareMatch(g);const e=api.state(r);
    require(e?.parkId===id&&e.status==='loading','load');
    require(!previous||(previous.status==='released'&&!previous.image&&!previous.field&&!previous.batting),'previous arena still referenced');
    const initial=layout.canvasView(g,r);require(initial===layout.canvasView(g,r),'loading redraw');
    await e.ready;require(e.status==='ready',e.error||'not ready');
    require(!r._bbgBackdrop,'stale blank cache');
    const ready=layout.canvasView(g,r);
    require(ready!==initial&&ready===layout.canvasView(g,r),'dirty cache');
    r.drawCenterPark(r.ctx,g);
    require(r.canvas.dataset.plateBackdrop==='canvas','legacy center view');
    require(layout.canvasView({...g,derby:true},r)===null,'eligibility changed');
    const plate=e.signs.some(s=>s.mount!=='quad'&&s.mount!=='fence');
    const fence=e.signs.some(s=>s.mount==='fence');
    if(plate)require(ready.canvas.toDataURL()!==initial.canvas.toDataURL(),'no change on 2D wall');
    if(fence){
     const project=(x,y,z)=>r.fieldPoint(x,y,z);
     for(const f of [null,project]){
      const c=api.fieldArt(r,park,f);
      require(c&&api.fieldArt(r,park,f)===c,'not cached');
      const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let painted=false;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>0){painted=true;break;}
      require(painted,'empty 2D fence');
     }
    }
    if(!e.signs.length){require(!e.image,'blank region read an image');return {id,signs:0};}
    const im=e.image;
    require(im.complete&&im.naturalWidth>0&&im.naturalHeight>0&&im.src.startsWith('blob:'),'decode');
    api.checkImage(e.signs,im);
    const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
    const data=ctx.getImageData(0,0,c.width,c.height).data;
    for(const s of e.signs){
     const [x,y,w,h]=s.src;
     let opaque=0,min=256,max=-1;
     for(let j=y;j<y+h;j++)for(let i=4*(j*c.width+x),end=i+4*w;i<end;i+=4){
      const alpha=data[i+3],value=alpha<16?-1:data[i]+data[i+1]+data[i+2];
      if(alpha>=90)opaque++;
      min=Math.min(min,value);max=Math.max(max,value);
     }
     require(opaque>=4&&min!==max,s.id+' blank crop');
    }
    return {id,w:c.width,h:c.height,signs:e.signs.length,plate,fence,liteOnly:e.signs.filter(s=>s.liteOnly).length};
   },id);
   assert.equal(row.signs,manifest.signs.length);
   assert.deepEqual(seen.slice(start),expected.map(f=>'assets/real-ads/'+id+'/'+f),'foreign or repeated request: '+id);
   if(start===0||id!==installed[0]){
    console.log(JSON.stringify(row));
    signs+=row.signs;images+=Number(!!row.w);backdrops+=Number(!!row.plate);fields+=Number(!!row.fence);partial+=row.liteOnly||0;
    for(const f of expected)bytes+=fs.statSync(path.join(root,id,f)).size;
   }
   if(installed.length===1)await page.evaluate(()=>r.releaseVenueSigns());
  }
  await page.evaluate(()=>{r.releaseVenueSigns();if(r._bbgBackdrop||BbgRealAds.state(r)||r.canvas.dataset.realAdPark)throw Error('leaked art');});
  assert.deepEqual(errors,[]);
  console.log('PASS real browser local decode, all crop bounds/ink, selected-only requests, legacy Canvas dirty caches, park switching & cleanup.');
  console.log(JSON.stringify({browser:browser.version(),venues:installed.length,images,signs,bytes,backdrops,fields,liteOnly:partial}));
 }finally{
  await browser?.close();
  server.closeAllConnections();server.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
