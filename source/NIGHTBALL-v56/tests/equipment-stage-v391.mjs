import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const out=path.resolve(process.env.OUT||'qa-equipment-stage');fs.mkdirSync(out,{recursive:true});
(async()=>{
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary','.woff':'font/woff','.mp3':'audio/mpeg','.mp4':'video/mp4'};
const root=path.resolve('dist');
const server=require('node:http').createServer(async(req,res)=>{const file=new URL(req.url,'http://local').pathname;if(file==='/fixture'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end('<!doctype html><html><meta charset="utf-8"><body>'+['ratings-data','players','pennant','game','uniform-editor'].map(f=>'<script src="./'+f+'.js"></script>').join('')+'</body></html>');}const f=path.resolve(root,'.'+(file==='/'?'/index.html':file));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();try{let b=await fs.promises.readFile(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));server.unref();process.env.BASE_URL='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});


try{
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,700));});
 await page.goto(process.env.BASE_URL+'fixture');const results=await page.evaluate(async()=>{
 const T=await import('/vendor/three.module.min.js'),{StadiumRenderer}=await import('/stadium3d.js'),{prepareGear,poseGear}=await import('/match-equipment.js');
 const r=Object.create(StadiumRenderer.prototype);
 r.scene=new T.Scene();r.scene.scale.z=-1;r.materials=new Map();r.gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.gl.setSize(248,278);
 r.geometries={sphere:new T.SphereGeometry(1,16,12),lowSphere:new T.SphereGeometry(1,10,7),box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,12)};r.players=[];r.foleyContacts=[];
 const g=new NightGame('match','standard',()=>{},{qualityMatch:true,userHome:true,homeTeamId:'owls',awayTeamId:'foxes',innings:1,park:'night',weather:'clear',wind:0,conditionSeed:'presentation383',manualRunning:false});
 const role=name=>{const p=r.makePlayer(name,'home',18);r.players.push(p);p.shadow.visible=false;return p;};
 r.batter=role('batter');r.catcher=role('catcher');r.pitcher=role('pitcher');r.fielders=Array.from({length:9},(_,i)=>[2,3,6].includes(i)?role('fielder'):null);
 r.scene.background=new T.Color(0xd4dfe0);r.scene.add(new T.HemisphereLight(0xfffff7,0xb1bbc7,2.03));const key=new T.DirectionalLight(0xffeee1,2.35);key.position.set(1,4,4);r.scene.add(key);
 const camera=new T.OrthographicCamera(-1.76,1.76,1.9729,-1.9729,.1,42);camera.position.set(-.61,2.82,-8);camera.lookAt(0,1.76,0);
 const sheet=document.createElement('canvas'),cols=6,w=264,h=319;sheet.width=w*cols;sheet.height=h*10;const ctx=sheet.getContext('2d');ctx.fillStyle='#112438';ctx.fillRect(0,0,sheet.width,sheet.height);
 const checks=[];g.broadcastIntro=false;g.phase='aim';r.parkReady=new Promise(()=>{});
 for(const alloy of [false,true]){
  g.variantRules.metalBat=alloy;await prepareGear(r,g);const ids=[...r.matchGear.models.keys()].sort();
  for(const id of ids){
   if(checks.some(z=>z.id===id))continue;
   const kind=id.split('-')[0];
   const [index,slot]=({infield:[3,'glove'],outfield:[6,'glove'],first:[2,'glove'],catcher:['catcher','glove'],pitcher:['pitcher','glove'],batting:['batter','battingGloves'],alloy:['batter','bat'],wood:['batter','bat'],armour:['catcher','armour'],mask:['catcher','mask'],helmet:['batter','helmet'],elbow:['batter','elbowGuard'],shin:['batter','shinGuard'],cleat:['pitcher','cleats'],shades:[3,'sunglasses']})[kind];
   const a=typeof index==='number'?r.fielders[index]:r[index],hand=+id.slice(-1)%2?'R':'L';
   const profile={...g.batter,no:18,id:'equip-sample-'+id,hand,throwHand:hand,equipment:{[slot]:id}};
   g.batter.hand=hand;g.pitcher.hand=hand;
   for(const o of r.players)o.root.visible=o===a;
   r.styleGamePlayer(a,g,'home',profile);a.batHand=hand;a.throwHand=hand;a.batForm=NightGame.battingForm(profile);a.pitchForm='overhand';a.fromSet=false;
   r.animatePlayer(a,0,0,0,190,false,a.role==='pitcher'?.72:0);
   if(a.role==='catcher')r.poseCenterCatcher(g);
   poseGear(a);a.shadow.visible=false;r.scene.updateMatrixWorld(true);
   const holder=[];a.root.traverseVisible(m=>{if(m.isMesh&&m.geometry.name.startsWith(id+'/')){m.onAfterRender=()=>holder.push(m.geometry.name);}});
   r.gl.render(r.scene,camera);
   const i=checks.length,x=i%cols*w,y=Math.floor(i/cols)*h;
   ctx.drawImage(r.gl.domElement,x+8,y+8);ctx.fillStyle='#e8f1f2';ctx.font='bold 15px DejaVu Sans Mono';ctx.fillText(id.toUpperCase(),x+12,y+309);ctx.fillStyle='#90b9b3';ctx.fillText(hand,x+w-31,y+309);
   checks.push({id,hand,actor:a.role,draws:holder.slice(),calls:r.gl.info.render.calls,triangles:r.gl.info.render.triangles});
  }
 }
 const glError=r.gl.getContext().getError();r.gl.dispose();return {checks,glError,data:sheet.toDataURL('image/png').split(',')[1]};
 });
 fs.writeFileSync(path.join(out,'rig-gallery.png'),Buffer.from(results.data,'base64'));delete results.data;
 fs.writeFileSync(path.join(out,'rig-gallery.json'),JSON.stringify({...results,browser:browser.version(),errors},null,2));
 assert.deepEqual(errors,[]);assert.equal(results.glError,0);assert.equal(results.checks.length,60);assert.deepEqual(results.checks.filter(x=>!x.draws.length),[]);console.log('PASS',results.checks.length);
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
