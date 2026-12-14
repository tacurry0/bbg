// Visual regression through the existing app, not a standalone HUD reimplementation.
// The server adds an ephemeral observation hook and a frozen fixture *in memory only*.
// HUD_DIST=../.../dist HUD_OUT=... HUD_CASE=old|start|restore|candidate node tools/bbg-broadcast/qa/classic-hud-browser.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile,writeFile,mkdir}=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const root=resolve(process.env.HUD_DIST||resolve(__dirname,'../../../dist'));
const out=resolve(process.env.HUD_OUT||resolve(__dirname,'../../../tests/screenshots/classic-hud'));
const kind=process.env.HUD_CASE||'candidate';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4','.glb':'model/gltf-binary','.woff2':'font/woff2'};
const hook='globalThis.__classic={get game(){return game},get desk(){return Desk},renderer,settings,applyHUDSizes,applyLocalDisplay,updateUI,updateCenterPitchHUD,updateScoreCube,updatePlayerHUD,paint(){renderMatchIntro(game);renderLiveCut(game);renderer.render(game,game.time);renderPitchDirections.controller?.refreshLayout()}};';
let restored=0;
const server=createServer(async(req,res)=>{
 const path=decodeURIComponent(new URL(req.url,'http://local').pathname).replace(/^\/bbg\//,'/');
 const f=resolve(root,'.'+(path==='/'?'/index.html':path));
 if(!f.startsWith(root+sep))return res.writeHead(403).end();
 try{
  let body=await readFile(f);
  if(f===resolve(root,'app.js'))body=body.toString()
   .replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;'+hook)
   .replace('function frame(now){','function frame(now){if(globalThis.__classic?.freeze)return;')
   .replace("lineupConditionSeed('match',true):undefined,wind:matchWind","'classic-3-2':undefined,wind:matchWind");
  if(kind==='restore'&&f===resolve(root,'game-hud.css')){
   body=body.toString().replace(/^#stage\[data-air(?:-risp)?\](?:\[data-air\])? \.(?:score-cube|hud-)[^\n]*$/gm,()=>{restored++;return '';});
  }
  res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(body);
 }catch{res.writeHead(404).end();}
});
(async()=>{
 await mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const origin='http://127.0.0.1:'+server.address().port;
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await context.addInitScript(()=>{
   let seed=0x3250021;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
   localStorage.setItem('nightball.settings',JSON.stringify({park:'tokyo-dome',matchTeam:'owls',matchOpponent:'foxes',matchUserHome:true,graphicsQuality:'standard',presentationMode:'full',gameLighting:'night',stadiumDJ:false,tts:false,sound:false,hudScale:100,controlsScale:100}));
  });
  const page=await context.newPage(),errors=[],assets=[];
  page.setDefaultTimeout(150000);
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
  page.on('response',r=>{if(r.url().includes('.glb'))assets.push(r.url().replace(origin,''));});
  await page.goto(origin+'/bbg/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-mode="match"]').click();
  await page.locator('[data-action="ui-match-start"]').click();
  await page.waitForFunction(()=>globalThis.__classic?.game&&!__classic.game.startBlocked);
  await page.locator('#match-intro .mi-top button').click();
  await page.waitForFunction(()=>!__classic.game.broadcastIntro);
  await page.evaluate(()=>{
   const q=__classic,g=q.game;q.freeze=true;
   Object.assign(g,{paused:false,time:1125,phaseTime:200,phase:'aim',field:null,pitch:null,broadcastCut:null,batFinished:false,inning:1,half:'top',awayScore:3,homeScore:2,balls:2,strikes:1,outs:2,bases:[true,false,true]});
   const slot=g.lineups.away.findIndex(p=>/^(SS|[123]B|IF)$/.test(p.fieldPos||p.pos));
   if(slot<0)throw Error('No infielder');
   g.battingIndex.away=slot;
   g.baseIds=g.bases.map((v,i)=>v?g.lineups.away[(slot-i-1+9)%9].id:null);
   q.updateUI();q.paint();
  });
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(900);
  await page.evaluate(()=>{__classic.updateUI();__classic.paint();});
  await page.waitForTimeout(400);
  const pic=name=>page.screenshot({path:resolve(out,kind+'-'+name+'.png')});
  await page.locator('.score-cube').waitFor({state:'visible'});
  await pic('tokyo-390x844');
  const summary=await page.evaluate(()=>{
   const g=__classic.game,node=s=>document.querySelector(s);
   const paint=s=>{const e=node(s),c=getComputedStyle(e),r=e.getBoundingClientRect();return {text:e.innerText||e.textContent.trim().replace(/\s+/g,' '),background:c.backgroundImage==='none'?c.backgroundColor:c.backgroundImage,fill:c.fill,ink:c.color,rect:[r.x,r.y,r.width,r.height]};};
   return {version:NightballAppVersion,park:g.park.id,seed:g.conditionSeed,mode:g.mode,settings:{graphics:g.graphicsQuality,light:__classic.settings.gameLighting},canvas:{...node('#game-canvas').dataset},score:node('.score-cube').getAttribute('aria-label'),field:g.batter.fieldPos,defending:g.defending,desk:{...node('#stage').dataset},measurements:Object.fromEntries(['.score-cube','.cube-score-panel','.cube-bag.lit','[data-at-bat=away]','#pitcher-card','#player-card','#player-card .hud-name','#player-card .hud-position','#pitcher-card .hud-name'].map(s=>[s,paint(s)]))};
  });
  console.log(JSON.stringify({kind,summary,assets,restored}));
  assert.equal(summary.canvas.parkModel,'tokyo-dome-real');assert.equal(summary.canvas.cameraView,'center-field');
  assert(summary.score.includes('3対2')&&summary.score.includes('1塁・3塁')&&summary.score.includes('2ボール 1ストライク 2アウト'));
  assert.equal(summary.park,'tokyo-dome');assert.equal(summary.seed,'classic-3-2');assert.equal(summary.defending,true);
  if(kind==='restore')assert.equal(restored,14);
  const report={kind,browser:browser.version(),summary,assets,restored};
  if(kind==='candidate'&&!process.env.HUD_SNAP_ONLY)await exercise(page,report,pic);
  assert.deepEqual(errors,[]);
  await writeFile(resolve(out,kind+'-report.json'),JSON.stringify(report,null,2)+'\n');
 }finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

async function exercise(page,report,pic){
 const tests=await page.evaluate(async()=>{
  const q=__classic,g=q.game,el=id=>document.getElementById(id);
  const a=el('player-card'),p=el('pitcher-card'),s=el('scoreboard');
  const hud=()=>{q.updateScoreCube(s,g);q.updatePlayerHUD(a,p,g);};
  async function unchanged(language){
   NightI18n.setLanguage(language);hud();await Promise.resolve();
   const before=JSON.stringify(g.snapshot()),observer=new MutationObserver(()=>{});
   for(const n of [s,a,p])observer.observe(n,{attributes:true,childList:true,characterData:true,subtree:true});
   let layouts=0;
   const original=Element.prototype.getBoundingClientRect;
   Element.prototype.getBoundingClientRect=function(){layouts++;return original.call(this);};
   const start=performance.now();try{for(let i=0;i<100;i++)hud();}finally{Element.prototype.getBoundingClientRect=original;}
   const ms=performance.now()-start,mutations=observer.takeRecords().length;observer.disconnect();
   return {language,calls:100,layouts,mutations,ms,sameState:before===JSON.stringify(g.snapshot())};
  }
  const checks=[];
  for(const code of ['ja','zh-TW','ko'])checks.push(await unchanged(code));
  NightI18n.setLanguage('ja');hud();
  const cube=s.querySelector('.score-cube'),node=selector=>cube.querySelector(selector);
  const palettes=[];
  for(const [park,light,weather] of [['tokyo-dome','night','clear'],['koshien','day','clear'],['koshien','night','rain']]){
   const stage=el('stage');
   const trial=Object.create(g,{park:{value:NightPlayers.parks.find(p=>p.id===park)},weather:{value:weather}});
   q.desk.applyDesk(stage,trial,light);
   const paint=Object.fromEntries(['#player-card .hud-name','#pitcher-card .hud-name','.cube-score-panel','.cube-bag.lit','[data-at-bat=away]'].map(sel=>{
    const style=getComputedStyle(stage.querySelector(sel));return [sel,[style.color,style.backgroundImage,style.fill]];
   }));
   palettes.push({air:stage.dataset.air,weather,risp:stage.hasAttribute('data-air-risp'),paint});
  }
  q.desk.applyDesk(el('stage'),g,q.settings.gameLighting);
  const counts=[];
  for(let mask=0;mask<8;mask++){
   const bases=[0,1,2].map(i=>!!(mask&(1<<i)));
   const score=[[0,0],[12,10],[123,105],[90,99]][mask%4];
   const half=mask%2?'bottom':'top',inning=mask>2?11:1;
   Object.assign(g,{bases,awayScore:score[0],homeScore:score[1],half,inning,balls:3,strikes:2,outs:2});hud();
   const lit=[...cube.querySelectorAll('.cube-bag.lit')].reduce((n,b)=>n+(1<<(b.dataset.bag-1)),0);
   const stripe=['away','home'].filter(side=>getComputedStyle(node('[data-at-bat='+side+']')).opacity==='1');
   const read=[...cube.querySelectorAll('[data-score]')].map(e=>+e.textContent);
   const scoreFits=[...cube.querySelectorAll('[data-score]')].every(e=>{const box=e.getBBox();return box.x>=31&&box.x+box.width<=66.6;});
   const mirrors=[1,3].map(i=>node('[data-bag="'+i+'"]').parentElement.getBoundingClientRect());
   const balanced=Math.abs(mirrors[0].width-mirrors[1].width)<.01&&Math.abs(mirrors[0].height-mirrors[1].height)<.01;
   const bso=['B','S','O'].map(l=>cube.querySelectorAll('[data-count='+l+'].lit').length);
   counts.push({mask,half,inning,score,lit,stripe,read,scoreFits,balanced,bso});
  }
  const pulses=[];
  for(const animation of cube.getAnimations({subtree:true}))animation.finish();
  const record=(kind,action)=>{
   const previous=new Set(cube.getAnimations({subtree:true}));
   action();
   const added=cube.getAnimations({subtree:true}).filter(a=>!previous.has(a)).map(a=>a.effect.target.dataset);
   pulses.push({kind,added:JSON.parse(JSON.stringify(added))});
  };
  record('unchanged',hud);
  g.balls=2;g.bases[1]=false;record('clear',hud);
  g.balls=3;g.bases[1]=true;g.homeScore++;record('relight',hud);
  record('same snapshot',hud);
  document.getElementById('app').classList.add('reduce-motion');
  g.homeScore++;record('reduced motion',hud);
  document.getElementById('app').classList.remove('reduce-motion');
  return {checks,counts,pulses,palettes};
 });
 Object.assign(report,tests);console.log(JSON.stringify(tests));
 for(const t of report.checks){assert.equal(t.layouts,0);assert.equal(t.mutations,0);assert(t.sameState);}
 assert.deepEqual(report.palettes.map(p=>p.air),['dome','day','night']);
 for(const t of report.palettes){assert(t.risp);assert.deepEqual(t.paint,report.palettes[0].paint);}
 assert.deepEqual(report.pulses.map(p=>p.added.length),[0,0,3,0,0]);
 for(const t of report.counts){
  assert.equal(t.lit,t.mask);assert.deepEqual(t.stripe,[t.half==='top'?'away':'home']);assert.deepEqual(t.read,t.score);
  assert(t.scoreFits);assert(t.balanced);assert.deepEqual(t.bso,[3,2,2]);
 }
 await page.evaluate(()=>{const q=__classic;q.game.awayScore=120;q.game.homeScore=105;q.updateUI();q.paint();});
 await page.waitForTimeout(600);await pic('extra-bottom-full');
 report.matrix=[];
 for(const [width,height] of [[390,844],[320,568],[430,932],[844,390],[1280,720]]){
  await page.setViewportSize({width,height});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  for(const [hudScale,controlsScale] of [[75,75],[120,120],[75,120],[120,75],[100,100]]){
   const row=await page.evaluate(async({hudScale,controlsScale})=>{
    const q=__classic,g=q.game;
    Object.assign(q.settings,{hudScale,controlsScale});q.applyHUDSizes();
    const box=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(z=>Math.round(z*1000)/1000);};
    const find=sel=>document.querySelector(sel);
    const variants=[];
    for(const role of ['bat','aim','flight']){
     Object.assign(g,{half:role==='bat'?'bottom':'top',phase:role==='flight'?'pitch':'aim'});
     q.updateUI();q.updateCenterPitchHUD(g);
     const score=box(find('.score-cube')),arm=box(find('#pitcher-card')),bat=box(find('#player-card'));
     const grades=[...document.querySelectorAll('.hud-player-ratings>span')].map(n=>({text:n.innerText,width:n.clientWidth,content:n.scrollWidth}));
     const fits=grades.every(t=>t.width+1>=t.content);
     const clear=score[0]+score[2]<=arm[0]&&bat[0]>=0&&bat[0]+bat[2]<=innerWidth+.5&&bat[1]+bat[3]<=innerHeight+.5;
     const side=role==='bat'?bat[0]<innerWidth/2:bat[0]>innerWidth/2;
     variants.push({role,score,arm,bat,fits,clear,side,...(!fits?{grades}:{})});
    }
    const delta=Math.max(...variants.flatMap(v=>v.score.map((n,i)=>Math.abs(n-variants[0].score[i]))));
    return {width:innerWidth,height:innerHeight,hudScale,controlsScale,variants,delta};
   },{hudScale,controlsScale});
   report.matrix.push(row);
   if(row.delta>1||row.variants.some(v=>!v.fits||!v.clear||!v.side))console.log('FAIL geometry',JSON.stringify(row));
  }
 }
 await labels(page,report,pic);
 for(const row of report.matrix){assert(row.delta<=1);for(const v of row.variants)assert(v.fits&&v.clear&&v.side,JSON.stringify(v));}
}

async function labels(page,report,pic){
 report.names=[];
 for(const [width,height] of [[320,568],[390,844],[844,390]]) {
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{
   const q=__classic;
   Object.assign(q.game,{phase:'aim',half:'top',inning:1,awayScore:3,homeScore:2,balls:2,bases:[true,false,true]});
   q.updateUI();q.paint();
  });
  for(const language of ['ja','zh-TW','ko']){
   const batch=await page.evaluate(async language=>{
    const q=__classic,g=q.game;
    const el=id=>document.getElementById(id),a=el('player-card'),p=el('pitcher-card');
    NightI18n.setLanguage(language);q.updateUI();
    const rows=[];
    const sample=async(batter,pitcher,club,source)=>{
     // Render a fixture copy with alternate identities. Never rewrite the live roster.
     const trial=Object.create(g,{
      batter:{value:{...g.batter,...batter}},pitcher:{value:{...g.pitcher,...pitcher}},
      lineups:{value:{away:[{...g.batter,...batter}],home:g.lineups.home}},
      teams:{value:{away:club,home:g.teams.home}}
     });
     q.updatePlayerHUD(a,p,trial);await Promise.resolve();
     const info=(e,expected)=>{
      const name=e.querySelector('.hud-name-text'),pos=e.querySelector('.hud-position');
      const plate=e.querySelector('.hud-name'),c=getComputedStyle(name);
      return {expected,shown:name.innerText,title:name.title,aria:e.getAttribute('aria-labelledby').split(' ').map(id=>el(id).textContent).join(' '),position:e.dataset.positionStyle,ink:getComputedStyle(pos).color,
       plateInk:getComputedStyle(plate).color,font:parseFloat(c.fontSize),height:e.getBoundingClientRect().height,textHeight:name.offsetHeight,boxHeight:plate.offsetHeight,overflow:name.scrollWidth>name.clientWidth+1};
     };
     rows.push({source,bat:info(a,batter.name),arm:info(p,pitcher.name),deck:el('pitch-deck').getBoundingClientRect().y});
    };
    const away=g.teams.away,roster=NightTeams.get('npb-g'),hh=NightTeams.get('kbo-hh');
    await sample(g.batter,g.pitcher,away,'CPBL');
    const player=roster.batters?.[0]||roster.players?.[0],arm=hh.pitchers.find(p=>p.name.includes('エルナンデス'))||hh.pitchers[0];
    if(player)await sample({...player,fieldPos:player.pos},arm,roster,'NPB/KBO');
    for(const [i,[name,fieldPos]] of [['矢野','C'],['H. Roberts','CF'],['정현성','DH'],['ジャン・クリストフ・ルドヴィック','3B'],['Alexandria Washington','LF'],['春夏秋冬野球部長太郎 #99','2B']].entries()){
     await sample({id:'test-'+i,name,fieldPos},{name:i%2?'ウィルケル・エルナンデス':'吳念庭'},{...away,name:'仮想球団・超長名で計測',custom:true,uniformBaseId:'npb-g'},'custom');
    }
    q.updatePlayerHUD(a,p,g);await Promise.resolve();
    return {language,width:innerWidth,rows};
   },language);
   report.names.push(batch);
   if(width===390||language==='ja')await pic([width+'x'+height,language,'aim'].join('-'));
  }
 }
 for(const batch of report.names){
  const first=batch.rows[0];
  for(const rec of batch.rows){
   for(const key of ['arm','bat']){
    const d=rec[key];assert(d.title.includes(d.expected)&&d.aria.includes(d.expected),JSON.stringify(d));
    assert.equal(d.ink,d.plateInk);assert(d.font>=10.9&&d.textHeight<=d.boxHeight+1);
    assert(Math.abs(d.height-first[key].height)<1,JSON.stringify([first[key],d]));
   }
   assert.equal(rec.deck,first.deck);
  }
 }
 await page.evaluate(()=>{NightI18n.setLanguage('ja');});
 await page.locator('#player-card').tap();await page.locator('#modal').waitFor({state:'visible'});
 report.detailOpened=true;
}
