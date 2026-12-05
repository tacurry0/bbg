// Read-only capture of the pinned, actual Web renderer (not a recreation).
// Run from this directory after installing playwright@1.56.1.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const spec=JSON.parse(await readFile(new URL('./cases.json',import.meta.url),'utf8'));
const dist=resolve(process.argv[2]);
const output=resolve(process.argv[3]);
await mkdir(output,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.glb':'model/gltf-binary','.mp3':'audio/mpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  const name=u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname);
  const f=resolve(dist,'.'+name);
  if(!f.startsWith(dist+sep)){res.writeHead(403).end();return;}
  try{const bytes=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);}
  catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
let browser;
const results=[];
try {
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox']});
  for(const c of spec.cases){
    // Fresh context per case; no persisted settings, save, live game or network access.
    const context=await browser.newContext({viewport:{width:c.width,height:c.height},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==url)return route.abort();
      // Keep the original HTML/classic data scripts, suppress the app loop/PWA only.
      if(u.pathname==='/app.js'||u.pathname==='/pwa-update.js')return route.fulfill({contentType:'text/javascript',body:''});
      return route.continue();
    });
    try{
      await page.goto(url+'/',{waitUntil:'load',timeout:60000});
      await page.waitForFunction(()=>!!window.NightGame&&!!window.NightTeams&&!!window.NightPlayers,{timeout:20000});
      const result=await page.evaluate(async({c,spec})=>{
        const {StadiumRenderer}=await import('./stadium3d.js?v=323');
        const {styleMochi}=await import('./mochi-model.js?v=308');
        const T=await import('./vendor/three.module.min.js');
        let seed=323;
        Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
        window.nightSettings={gameLighting:c.lighting};
        // The original scripts have loaded; isolate the 3D surface from page CSS/HUD.
        const stage=document.createElement('div');
        stage.style.cssText='position:fixed;inset:0;overflow:hidden;background:#000;z-index:2147483647';
        const canvas=document.createElement('canvas');
        canvas.style.cssText='display:block;width:'+c.width+'px;height:'+c.height+'px;max-width:none;max-height:none';
        stage.appendChild(canvas);
        document.body.appendChild(stage);
        const game=new NightGame('match','standard',()=>{},{
          homeTeamId:spec.home,awayTeamId:spec.away,userHome:false,innings:3,
          park:c.web_park,weather:spec.weather,wind:spec.wind,crowdAttendance:'full',
          pitcher:0,opponentPitcher:0,conditionSeed:'parity-1-01',umpireId:'standard'
        });
        game.half=c.role==='batting'?'top':'bottom';
        const side=game.side,def=side==='home'?'away':'home';
        game.battingIndex[side]=0;
        game.lineups[side][0]={...game.lineups[side][0],no:spec.batter_no,hand:c.hand};
        // The actual jersey number is tracked in styleNo, not the constructor's no. Verify the rendered kit identity.
        game.pitchingStaff[def]=game.pitchingStaff[def].slice();
        game.pitchingStaff[def][0]={...game.pitchingStaff[def][0],no:spec.pitcher_no,hand:'R'};
        game.setPhase('aim');
        const r=new StadiumRenderer(canvas);
        if(canvas.dataset.graphics!=='webgl-3d')throw Error('Canvas fallback is not a WebGL baseline');
        if(r.hud)r.hud.style.display='none';
        await r.prepareMatch(game);
        if(!r.uniformModel)throw Error('Actual jersey GLB did not load');
        r.render(game,0);
        // One repeated draw, no time progression. Park and model loads must finish first.
        await new Promise(requestAnimationFrame);
        r.render(game,0);
        r.stylePlayer(r.batter,side,spec.batter_no,game.teams[side]);
        r.stylePlayer(r.pitcher,def,spec.pitcher_no,game.teams[def]);
        if(c.pitch_form){
          r.pitcher.pitchForm=c.pitch_form;r.pitcher.throwHand=c.pitch_hand;r.pitcher.releaseProgress=null;r.pitcher.fromSet=false;
          r.animatePlayer(r.pitcher,0,18.4,Math.PI,0,false,c.motion_phase);
        }
        if(c.bat_form){
          r.batter.batForm=c.bat_form;r.batter.batHand=c.hand;r.batter.pitchProgress=c.motion_phase;r.batter.swingActive=false;r.batter.bunting=false;
          r.animatePlayer(r.batter,c.hand==='L'?1.65:-1.65,-.25,c.hand==='L'?-.65:.65,0,false,0);
        }
        if(c.view!=='play'){
          const actor=c.view==='batter'?r.batter:r.pitcher;
          const origin=actor.root.getWorldPosition(new T.Vector3());
          const forward=actor.root.localToWorld(new T.Vector3(0,0,1)).sub(origin).normalize();
          r.camera.position.copy(origin).addScaledVector(forward,c.closeup_distance??spec.closeup.distance).add(new T.Vector3(0,spec.closeup.height,0));
          r.camera.lookAt(origin.clone().add(new T.Vector3(0,spec.closeup.focus_height,0)));
          r.camera.fov=spec.closeup.fov;
          r.camera.updateProjectionMatrix();r.camera.updateMatrixWorld(true);
          r.gl.render(r.scene,r.camera);
        }
        const vector=v=>v.toArray().map(n=>Number(n.toFixed(5)));
        const hex=c=>'#'+c.getHexString().toLowerCase();
        const kitColors=['shirt','pants','cap','helmet','visor','trim','letters','outline','number','stripe','socks'];
        const measure=p=>{
          const face=p.head.children.find(o=>o.isMesh);
          if(!face)throw Error('Human face mesh not found');
          face.geometry.computeBoundingBox();
          const dimensions=face.geometry.boundingBox.getSize(new T.Vector3());
          const scale=face.getWorldScale(new T.Vector3());
          dimensions.multiply(new T.Vector3(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z)));
          const position=p.head.getWorldPosition(new T.Vector3());
          const screen=position.clone().project(r.camera);
          // Read the kit actually resolved by stylePlayer. Record actual material
          // colors as well, so metadata cannot silently describe the wrong kit.
          const resolved=globalThis.NightUniforms?.resolvedKit(p.styleClub,p.styleSide,p.styleWire);
          if(!resolved)throw Error('Missing resolved Web uniform for '+p.role);
          const kit={};
          for(const key of kitColors){
            if(typeof resolved[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(resolved[key]))throw Error('Invalid Web kit color '+key);
            kit[key]=resolved[key].toLowerCase();
          }
          for(const key of ['wordmark','capMark','pattern','font','frontNumber'])kit[key]=resolved[key];
          const materials={shirt:p.torsoMat.userData.uniformBase.toLowerCase(),pants:hex(p.pantsMat.color),
            headgear:hex(p.capMat.color),visor:hex(p.visorMat.color),trim:hex(p.accentMat.color),socks:hex(p.socksMat.color),
            sleeve:hex(p.jerseyMat.color),skin:hex(face.material.color)};
          const expected={shirt:kit.shirt,pants:kit.pants,headgear:['batter','runner','catcher'].includes(p.role)?kit.helmet:kit.cap,
            visor:kit.visor,trim:kit.trim,socks:kit.socks,sleeve:kit.pattern==='contrast'?kit.trim:kit.shirt};
          for(const key of Object.keys(expected))if(materials[key]!==expected[key])throw Error('Web rendered kit mismatch '+p.role+' '+key);
          return {number:p.styleNo??p.no,root:vector(p.root.getWorldPosition(new T.Vector3())),root_scale:vector(p.root.scale),
            head_center:vector(position),head_size:vector(dimensions),head_uv:[(screen.x+1)/2,(1-screen.y)/2],kit,materials};
        };
        const metadata={id:c.id,park:game.park.id,park_model:canvas.dataset.parkModel||null,
          lighting:r.lightingMode,weather:game.weather,role:c.role,hand:game.battingHand,
          width:canvas.width,height:canvas.height,renderer:canvas.dataset.graphics,
          jersey:canvas.dataset.playerModel,vertical_fov:r.camera.fov,
          camera:vector(r.camera.position),batter:measure(r.batter),pitcher:measure(r.pitcher),
          fence:[game.park.left,game.park.leftCenter,game.park.center,game.park.rightCenter,game.park.right],
          fence_height:game.park.wallHeight??null};
        if(canvas.width!==c.width||canvas.height!==c.height||metadata.hand!==c.hand||game.defending!==(c.role==='pitching'))throw Error('Capture conditions mismatch '+JSON.stringify(metadata));
        metadata.mascot=c.mascot||'normal';
        if(c.mascot){
          const actor=r.batter;
          styleMochi(r,actor,c.mascot);
          if(!actor.isMochi||actor.mochiParts.mode!==c.mascot)throw Error('Source mascot not active: '+c.mascot);
          actor.root.updateWorldMatrix(true,true);
          const bounds=new T.Box3();
          let meshes=0;
          actor.mochiParts.model.traverseVisible(o=>{
            if(!o.isMesh||!o.geometry)return;
            o.geometry.computeBoundingBox();
            bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
            meshes++;
          });
          if(meshes<2||bounds.isEmpty())throw Error('Empty mascot '+c.mascot);
          metadata.mascot_meshes=meshes;
          metadata.mascot_bounds=vector(bounds.getSize(new T.Vector3()));
          const pos=bounds.getCenter(new T.Vector3()).project(r.camera);
          metadata.mascot_uv=[(pos.x+1)/2,(1-pos.y)/2];
        }
        // Read the current WebGL backbuffer synchronously after the real draw.
        r.gl.render(r.scene,r.camera);
        return {metadata,png:canvas.toDataURL('image/png').split(',')[1]};
      },{c,spec});
      assert.equal(result.metadata.park,c.web_park);
      assert.equal(result.metadata.lighting,c.lighting);
      assert.equal(result.metadata.batter.number,spec.batter_no);
      assert.equal(result.metadata.pitcher.number,spec.pitcher_no);
      await writeFile(resolve(output,c.id+'.png'),Buffer.from(result.png,'base64'));
      results.push(result.metadata);
      console.log('WEB',c.id,JSON.stringify(result.metadata));
      assert.deepEqual(errors,[],'Web page errors in '+c.id);
    }finally{
      await context.close();
      await writeFile(resolve(output,'metadata.json'),JSON.stringify({engine:'web',commit:spec.web_commit,cases:results},null,2));
    }
  }
  assert.equal(results.length,spec.cases.length);
}finally{
  await browser?.close();
  await new Promise(r=>server.close(r));
}
