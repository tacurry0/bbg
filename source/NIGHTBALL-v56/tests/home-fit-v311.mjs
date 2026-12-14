// Test the actual checked-in HTML/CSS in a real browser, independently of
// network opponents and the WebGL renderer. Check geometry, not just overflow:hidden.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 const file=resolve(dir,decodeURIComponent(name));
 if(!file.startsWith(resolve(dir)+sep)){res.writeHead(403);res.end();return;}
 try{res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(await readFile(file));}
 catch{res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const sizes=[[320,568],[360,640],[375,667],[390,844],[412,760],[430,932],[540,960],[768,1024],[1024,1366],[568,320],[844,390],[1024,600],[1280,720],[1440,900]];
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
 // Load the real styles and markup; keep game initialization out of this CSS test.
 await page.route('**/*.js?*',route=>/\/(?:i18n-catalog|i18n|release-notes)\.js\?/.test(route.request().url())?route.continue():route.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'});
 const snapshot=()=>page.evaluate(()=>{
  const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};};
  const home=document.getElementById('home'),nav=document.getElementById('utility-nav-home');
  home.scrollTop=0;
  const visible=[...home.querySelectorAll('button')].filter(e=>!e.hidden&&e.getClientRects().length);
  const buttons=visible.map(e=>({
   name:e.id||e.dataset.mode||e.getAttribute('aria-label')||e.textContent.trim(),...rect(e),
   hit:(()=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})()
  }));
  for(const [i,e] of visible.entries()){
   if(buttons[i].hit)continue;
   e.scrollIntoView({block:'center',behavior:'instant'});
   const r=rect(e);
   buttons[i].hit=r.top>=rect(home).top-1&&r.bottom<=rect(home).bottom+1&&e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
  }
  home.scrollTop=0;
  const sections=[...home.querySelector('.menu-content').children].filter(e=>!e.hidden&&e.getClientRects().length).map(e=>({name:e.className||e.id,...rect(e)}));
  return {width:innerWidth,height:innerHeight,docW:document.documentElement.scrollWidth,docH:document.documentElement.scrollHeight,
   home:rect(home),nav:rect(nav),app:rect(document.getElementById('app')),buttons,sections,
   scrollY,pan:home.scrollHeight-home.clientHeight,layout:getComputedStyle(home.querySelector('.menu-content')).display};
 });
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  for(const language of ['ja','zh-TW','ko']){
   await page.evaluate(lang=>globalThis.NightI18n.setLanguage(lang),language);
   for(const resume of [false,true]){
   await page.evaluate(resume=>{document.getElementById('resume-game').hidden=!resume;document.getElementById('resume-label').textContent='6回ウラ　2-1';},resume);
   const s=await snapshot(),label=width+'x'+height+' '+language+' resume='+resume;
   assert(s.docH<=s.height+1&&s.docW<=s.width+1,label+' document overflow '+JSON.stringify(s));
   assert(Math.abs(s.app.bottom-s.height)<=1,label+' fills viewport '+JSON.stringify({app:s.app,height:s.height}));
   assert(s.nav.bottom<=s.height+s.pan+1,label+' bottom navigation');
   if(width===390&&height===844||width===844&&height===390)assert(s.pan<=1,label+' home should fit '+s.pan);
   for(const b of s.buttons.filter(b=>['match','pennant-mode','resume-game','menu-team-edit'].includes(b.name)))assert(b.height>=44&&b.width>=44,label+' main target size '+JSON.stringify(b));
   assert.equal(s.layout,width>height&&width>=480?'grid':'flex',label+' orientation layout');
   for(const e of [...s.sections,...s.buttons]){
    assert(e.width>0&&e.height>0&&e.left>=-1&&e.right<=s.width+1&&e.top>=s.home.top-1&&e.bottom<=s.height+s.pan+1,label+' clipping '+JSON.stringify(e));
    if('hit' in e)assert(e.hit,label+' unreachable '+e.name+' '+JSON.stringify(e));
   }
   await page.evaluate(()=>window.scrollTo(0,10000));
   assert.equal(await page.evaluate(()=>scrollY),0,label+' must not scroll');
  }
  }
  console.log('PASS',width+'x'+height,'all three languages, with and without resume');
 }
 // The lock must not leak into another screen; a long mode page can still scroll.
 await page.evaluate(()=>{
  document.getElementById('home').hidden=true;
  const pennant=document.getElementById('pennant');pennant.hidden=false;
  const content=document.createElement('div');content.style.height='2400px';pennant.append(content);
 });
 assert(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight));
 await page.evaluate(()=>window.scrollTo(0,200));
 assert(await page.evaluate(()=>scrollY>0),'other pages retain scrolling');
 console.log('PASS: home only viewport lock, every entry reachable, short screens pan inside home');
} finally {await browser?.close();await new Promise(r=>server.close(r));}
