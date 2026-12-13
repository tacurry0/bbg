// Inspection stage only. Reuses the game's actual materials, kit, player factory
// and pose pipeline. It never calls a remote host or writes a game setting.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),{engineFiles}=require('./helpers/action-fixtures-v383.cjs');
const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url))),out=resolve(process.env.PORTRAIT_OUT||'work/portrait-gallery-v391');
const html='<!doctype html><meta charset="utf-8"><canvas id="screen" style="width:240px;height:240px"></canvas>'+engineFiles.map(file=>'<script src="/'+file+'.js"></script>').join('');
const server=createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);
 const f=resolve(root,'.'+p);if(!f.startsWith(root+sep))return res.writeHead(403).end();
 try{const b=await readFile(f);res.writeHead(200,{'Content-Type':({'.js':'text/javascript; charset=utf-8','.glb':'model/gltf-binary','.json':'application/json','.webp':'image/webp','.png':'image/png'})[extname(f)]||'application/octet-stream'}).end(b);}catch{res.writeHead(404).end();}
});
const baseline=process.env.PORTRAIT_BASELINE==='1',proof=process.env.PORTRAIT_PROOF==='1';
await new Promise(r=>server.listen(0,'127.0.0.1',r));await mkdir(out,{recursive:true});let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});page.setDefaultTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 const setup=await page.evaluate(async baseline=>{
   const {UniformPreview}=await import('/stadium3d.js'),T=await import('/vendor/three.module.min.js');
   const vis=baseline?null:await import('/human-portraits.js?v=391');
   const c=document.querySelector('#screen'),v=new UniformPreview(c),r=v.r;
   const club=NightTeams.get('owls'),profile=club.batters[0],g=new NightGame('match','standard',()=>{},{qualityMatch:true,clubs:{home:club,away:club},userHome:true,innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'portrait391',manualRunning:false});
   g.phase='intro';g.broadcastIntro=false;r._renderGame=g;r.players=Object.values(v.players);
   const catalogue=vis?.portraits;
   globalThis.buildSheet=({category,samples,cols,W=212,H=210})=>{
    const b=document.createElement('canvas');b.width=W*cols;b.height=(H+26)*Math.ceil(samples.length/cols)+48;const ctx=b.getContext('2d');ctx.fillStyle='#0a1628';ctx.fillRect(0,0,b.width,b.height);ctx.fillStyle='#efefef';ctx.font='bold 18px sans-serif';ctx.fillText('NIGHTBALL  /  '+category.toUpperCase(),14,29);ctx.font='13px sans-serif';ctx.fillStyle='#5de0bc';ctx.textAlign='right';ctx.fillText('PLAYER STUDIO    •    '+(baseline?'v390':'03')+'     /    '+samples.length,b.width-16,29);ctx.textAlign='left';
    const inspected=[];
    r.gl.setSize(W,H,false);v.camera.aspect=W/H;
    for(let i=0;i<samples.length;i++){
      const {key='',profileNo=0,role='pitcher',look='normal',blink=1,angle=.04,full=false,params={},label}=samples[i];
      const p=v.players[role];for(const a of r.players){a.root.visible=a===p;a.shadow.visible=false;}
      const identity={...profile,portrait:params};
      if(!baseline&&key)identity.id='inspection/'+key;
      r.styleGamePlayer(p,g,'home',identity);
      p.root.position.set(0,0,0);p.body.position.set(0,0,0);p.head.rotation.set(0,0,0);p.root.rotation.set(0,0,0);p.body.rotation.set(0,0,0);
      r.resetActorPresentation(p);p.bat.visible=p.glove.visible=false;p.shadow.visible=false;
      for(let h=0;h<2;h++){
       const sign=h?1:-1;p.hands[h].position.set(.36*sign,.56,.14);r.poseArm(p,h,[sign*.245,.94,0],p.hands[h].position.toArray());
      }
      r.finishHumanTorso(p);r.finishHumanExpression(p,g);
      if(!baseline&&look)vis.express(p,g,0,0,null,blink,look);
      r.scene.updateMatrixWorld(true);
      const target=p.head.getWorldPosition(new T.Vector3());
      if(full)target.y=1.72;else target.y-=.03;
      v.camera.position.copy(target).addScaledVector(new T.Vector3(Math.sin(angle),full?.055:.012,-Math.cos(angle)),full?8.45:3.7);
      v.camera.lookAt(target);v.camera.fov=full?26:24;v.camera.updateProjectionMatrix();
      r.gl.render(r.scene,v.camera);
      const x=i%cols*W,y=48+Math.floor(i/cols)*(H+26);ctx.drawImage(c,x+1,y,W-2,H);ctx.fillStyle='#cee4ef';ctx.font='13px monospace';ctx.fillText(label||key,x+10,y+H+17);
      inspected.push({label:label||key,role,ids:p._portrait?.ids,look:p._portrait?.expression,blink,draws:r.gl.info.render.calls,triangles:r.gl.info.render.triangles});
    }
    return {png:b.toDataURL(),inspected};
   };
   globalThis.stage=v;
   return {catalogue,mode:c.dataset.graphics,profile:profile.id};
 },baseline);
 await page.waitForFunction(()=>globalThis.stage?.players?.pitcher.normalJersey!=null,null,{timeout:40000});
 assert.equal(setup.mode,'webgl-3d');
 const records=[];
 async function save(opts){
  const {png,inspected}=await page.evaluate(opts=>globalThis.buildSheet(opts),opts);
  await writeFile(resolve(out,opts.category+'.png'),Buffer.from(png.split(',')[1],'base64'));
  records.push({sheet:opts.category,inspected});console.log('Rendered',opts.category,inspected.length);
 }
 const hero=[{label:'01   CAP'},{label:'02   SIDE',angle:1.08},{label:'03   NAPE',angle:2.53},{label:'04   HELMET',role:'batter',angle:-.54},{label:'05   CATCHER',role:'catcher',angle:.19},{label:'06   BUILD',full:true}];
 await save({category:baseline?'before':'after',samples:hero,cols:3,W:320,H:320});
 if(!baseline&&!proof){
   const entries=Object.entries(setup.catalogue),picked=Object.fromEntries(entries.map(([k,items])=>[k,items[0][0]]));
   for(const [category,items] of entries){
    const samples=items.map(([id])=>({key:id,look:category==='expression'?id:'normal',params:{...picked,beard:'none',[category]:id},full:category==='body',angle:category==='hair'?.64:.02}));
    await save({category,samples,cols:category==='body'?3:category==='expression'?4:5,W:category==='body'?270:220,H:category==='body'?300:214});
    if(category==='hair')await save({category:'nape',samples:samples.map(o=>({...o,angle:2.63})),cols:5});
   }
   await save({category:'blink',samples:[1,.7,.4,.12,.4,.7,1].map((blink,i)=>({label:'0'+(i+1)+'   '+blink,blink})),cols:7,W:185,H:186});
 }
 assert.deepEqual(errors,[]);await writeFile(resolve(out,'stage.json'),JSON.stringify({browser:await browser.version(),render:setup.mode,scene:'inspection only, shipped UniformPreview and NightGame.style via StadiumRenderer',profile:setup.profile,records},null,2));
}finally{await browser?.close();await new Promise(r=>server.close(r));}
