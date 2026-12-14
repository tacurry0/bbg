// Optional localhost-only dev preview. Never served by the game or cached by its SW.
// node tools/bbg-broadcast/preview.mjs [--port 8761] [--dist /path/to/dist]
import {createServer} from 'node:http';
import {readFile,realpath,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {sep,resolve,extname} from 'node:path';
const value=flag=>{const i=process.argv.indexOf(flag);return i>-1?process.argv[i+1]:undefined;};
const dist=await realpath(value('--dist')||fileURLToPath(new URL('../../dist/',import.meta.url)));
const port=Number(value('--port')||0);
if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Invalid port');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ico':'image/x-icon','.glb':'model/gltf-binary','.woff':'font/woff','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
const needle="globalThis.NightballAppVersion=APP_BUILD_VERSION;";
const hook=`
globalThis.NightballLocalPreview=Object.freeze({
 renderer,
 paint(input,again=false){
  if(!previewGame||!again){
   const park=NightPlayers.parks.find(p=>p.id===input.park);
   const g=new NightGame('match','standard',()=>{},{park:park?.id,userHome:input.view==='pitch',conditionSeed:'bbg-broadcast-preview',qualityMatch:true,weather:'clear',innings:9,crowdAttendance:input.crowd});
   if(g.broadcastIntro)g.skipIntro();
   g.half='top';g.phase='aim';g.phaseTime=300;g.pitch=null;g.field=null;g.broadcastCut=null;
   g.balls=input.full?3:0;g.strikes=input.full?2:0;
   g.seedRunners(3,input.full?2:0);
   for(let i=0;i<3;i++)if(!(input.bases&(1<<i))){g.bases[i]=false;g.baseIds[i]=null;g.basePitcherIds[i]=null;}
   g.awayScore=input.full?12:0;g.homeScore=input.full?10:0;
   const bp=g.batter,pp=g.pitcher;
   if(bp)Object.defineProperty(g,'batter',{value:{...bp,hand:input.bats}});
   if(pp)Object.defineProperty(g,'pitcher',{value:{...pp,hand:input.throws}});
   settings.gameLighting=input.light;previewGame=g;
  }
  const g=previewGame,prior=game,priorSaved=saved;
  document.documentElement.classList.add('nightball-playing');
  $('home').hidden=true;$('game').hidden=false;$('modal').hidden=true;
  try{game=g;saved=true;updateUI();renderer.resize();renderer.render(g,g.time||1000);}
  finally{game=prior;saved=priorSaved;}
 },
 get game(){return previewGame;}
});
let previewGame;
`;
const panel=await readFile(new URL('./preview-panel.js',import.meta.url));
const server=createServer(async(req,res)=>{
 if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port){res.writeHead(403).end();return;}
 try{
  const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if(path==='/sw.js'){res.writeHead(404).end();return;} // Convenience sandbox is not a PWA.
  if(path==='/__bbg_panel.js'){res.writeHead(200,{'Content-Type':mime['.js'],'Cache-Control':'no-store'}).end(panel);return;}
  const file=await realpath(resolve(dist,'.'+(path==='/'?'/index.html':path)));
  if(!file.startsWith(dist+sep)||(await stat(file)).isDirectory()){res.writeHead(404).end();return;}
  let data=await readFile(file);
  if(file===resolve(dist,'index.html'))data=data.toString().replace('</body>','<script defer src="/__bbg_panel.js"></script></body>');
  if(file===resolve(dist,'app.js')){
   const source=data.toString();
   if(source.split(needle).length!==2)throw new Error('App version hook mismatch');
   data=source.replace(needle,needle+hook);
  }
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(data);
 }catch(err){if(err.code!=='ENOENT')console.error(err.message);res.writeHead(404).end();}
});
server.listen(port,'127.0.0.1',()=>console.log('BBG HUD preview: http://127.0.0.1:'+server.address().port+'/'));
