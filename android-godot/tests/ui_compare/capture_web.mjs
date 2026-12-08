// Capture actual pinned Web app UI through its normal click handlers.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
const dist=resolve(process.argv[2]),out=resolve(process.argv[3]);
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
 const f=resolve(dist,'.'+(pathname==='/'?'/index.html':pathname));
 if(!f.startsWith(dist+sep)){res.writeHead(403).end();return;}
 try{const b=await readFile(f);res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(b);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
let browser;
const rows=[];
try{
 browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage','--no-sandbox','--enable-unsafe-swiftshader']});
 for(const [name,selectors,proof] of [
  ['home',[],'#home'],
  ['match-setup',['[data-mode="match"]'],'.pf-matchup'],
  ['match-setup-pitcher',['[data-mode="match"]','[data-action="ui-pitcher-open"]'],'.pf-pitcher-row'],
  ['normal-match-batting',['[data-mode="match"]','[data-match-home="false"]','[data-action="ui-match-start"]'],'#pitch-deck:not([hidden])'],
  ['normal-match-pitching',['[data-mode="match"]','[data-match-home="true"]','[data-action="ui-match-start"]'],'#pitch-deck:not([hidden])'],
  ['aligned-match-setup',['[data-mode="match"]'],'.pf-matchup'],
  ['aligned-match-batting',['[data-mode="match"]','[data-action="ui-match-start"]'],'#pitch-deck:not([hidden])'],
  ['aligned-match-pitching',['[data-mode="match"]','[data-action="ui-match-start"]'],'#pitch-deck:not([hidden])'],
  ['team-selection',['[data-mode="match"]','[data-ui-team-side="home"]'],'.pf-team-tile'],
  ['park-selection',['[data-mode="match"]','[data-action="ui-park-open"]'],'.pf-park-grid'],
  ['lineup',['[data-mode="match"]','[data-action="match-lineup"]'],'.squad-board'],
  ['control-settings',['#menu-settings'],'.settings-page'],
  ['directory-teams',['#clubhouse'],'[data-directory-club]'],
  ['directory-roster',['#clubhouse','[data-directory-club]'],'#ui-directory-rows'],
  ['directory-player',['#clubhouse','[data-directory-club]','[data-directory-player]'],'.ui-player-rating'],
  ['directory-pitcher',['#clubhouse','[data-directory-club]','[data-directory-tab="pitcher"]','[data-directory-player]'],'.ui-player-rating']
 ]){
  const context=await browser.newContext({viewport:{width:360,height:736},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'ja-JP'});
  const page=await context.newPage();
  const aligned=name.startsWith('aligned-match-');
  const gameplay=name.endsWith('-batting')||name.endsWith('-pitching');
  if(aligned)await page.addInitScript(s=>localStorage.setItem('nightball.settings',JSON.stringify(s)),{matchTeam:'owls',matchOpponent:'foxes',matchUserHome:name!=='aligned-match-batting',park:'night',gameLighting:'night',matchWeather:'clear',innings:3,randomRoster:false,cursorVersion:4,leftHanded:false});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort());
  try{
   await page.goto(url+'/',{waitUntil:'load',timeout:60000});
   for(const selector of selectors)await page.locator(selector).first().click({timeout:15000});
   if(gameplay){
    // The full application is running, including app.js and the original
    // HUD. Do not suppress the app loop or cover the canvas with a test div.
    await page.locator('#match-intro button').waitFor({state:'visible',timeout:90000}).catch(async e=>{
     if(!await page.locator('#pitch-deck:not([hidden])').isVisible())throw e;
    });
    if(await page.locator('#match-intro button').isVisible())await page.locator('#match-intro button').click();
    await page.waitForFunction(role=>{
     const deck=document.querySelector('#pitch-deck'),canvas=document.querySelector('#game-canvas'),game=document.querySelector('#game');
     return !game.hidden&&!deck.hidden&&deck.getBoundingClientRect().width>0&&getComputedStyle(deck).visibility==='visible'&&canvas.dataset.graphics==='webgl-3d'&&deck.classList.contains('opponent-repertoire')===role.endsWith('-batting');
    },name,{timeout:90000});
   }
   await page.locator(proof).first().waitFor({state:'visible',timeout:15000});
   await page.evaluate(()=>document.fonts.ready);
   const layout=await page.evaluate(name=>{
    const selectors=(name.endsWith('-batting')||name.endsWith('-pitching'))?['.topbar','#scoreboard','#pitcher-card','#player-card','#pitch-deck','.pitch-types','.pitch-ball','.pt-arrow-mark','.pitch-type','#atbat-chart','#stage-message','#thumb-hint','#defense-shifts','#field-speed','#auto-defense','#running-mode','.pitch-info']:['.pf-header','.pf-matchup','.pf-team-logo','.pf-conditions','.pf-conditions .pf-choice','.pf-cpu','.pf-venue','.pf-roster','.pf-footer','.pf-pitcher-row'];
    return {width:innerWidth*devicePixelRatio,height:innerHeight*devicePixelRatio,boxes:selectors.flatMap(s=>Array.from(document.querySelectorAll(s)).slice(0,24).map((n,i)=>{
     const r=n.getBoundingClientRect(),style=getComputedStyle(n);return {id:s+'#'+i,visible:r.width>0&&r.height>0&&style.display!=='none'&&style.visibility==='visible',x:r.x*devicePixelRatio,y:r.y*devicePixelRatio,w:r.width*devicePixelRatio,h:r.height*devicePixelRatio};
    }))};
   },name);
   await page.screenshot({path:resolve(out,name+'.png'),animations:'disabled'});
   const fixture=aligned?await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('nightball.settings')||'{}');return {own:s.matchTeam,opponent:s.matchOpponent,home:s.matchUserHome,park:s.park,lighting:s.gameLighting,weather:s.matchWeather,innings:s.innings,score:document.querySelector('#scoreboard')?.innerText,pitcher:document.querySelector('#pitcher-card')?.innerText,batter:document.querySelector('#player-card')?.innerText};}):undefined;
   if(aligned&&(!fixture||fixture.own!=='owls'||fixture.opponent!=='foxes'||fixture.park!=='night'||fixture.home!==(name!=='aligned-match-batting')||fixture.lighting!=='night'||fixture.weather!=='clear'||fixture.innings!==3))throw new Error('Aligned source settings not retained: '+JSON.stringify(fixture));
   rows.push({name,ok:true,errors,layout,fixture});
  }catch(e){rows.push({name,ok:false,error:String(e),errors});}
  finally{await context.close();}
 }
}finally{await browser?.close();server.close();await writeFile(resolve(out,'metadata.json'),JSON.stringify({baseline:'496de56e013247e0a0bbe33febdc9d37eab91d0f',cases:rows},null,2));}
if(rows.length!==16||rows.some(x=>!x.ok)){console.error(rows);process.exitCode=1;}
