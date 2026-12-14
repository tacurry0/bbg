const assert = require('node:assert/strict');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch(e) { throw new Error('Playwright required', {cause:e}); }
  const { createServer } = require('node:http');
  const { readFile,writeFile,mkdir } = require('node:fs/promises');
  const { extname, resolve, sep, dirname } = require('node:path');
  const dir = resolve(__dirname, '../dist');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const server = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost');
    const name = decodeURIComponent(u.pathname) === '/' ? '/index.html' : decodeURIComponent(u.pathname);
    const f = resolve(dir, '.' + name);
    if (!f.startsWith(dir + sep)) { res.writeHead(403); res.end(); return; }
    try { let data = await readFile(f); if(f.endsWith('/app.js'))data=Buffer.from(data.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;', 'globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__onlinePregame={get game(){return game},get online(){return online}};Object.defineProperty(window,"__game",{get(){return game}});')); res.writeHead(200, { 'Content-Type': mime[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const CHAN = 'nightball-v217-test-' + Math.random().toString(36).slice(2, 9);
  const initScript = require('./helpers/fake-peer.cjs')(CHAN);

  const browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.ONLINE_RENDERER==='canvas'?['--disable-webgl']:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
  const report={status:'running',browser:await browser.version(),renderer:process.env.ONLINE_RENDERER==='canvas'?'canvas':'webgl',checks:[]};let pages=[];
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
    const host=await ctx.newPage(),guest=await ctx.newPage(),errors=[];pages=[host,guest];report.errors=errors;
    const url='http://127.0.0.1:'+port+'/';
    for(const p of [host,guest]){
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(initScript);
      await p.addInitScript(()=>{
        window.__browserTiming={longTasks:[],timerGaps:[],frameCount:0,frames:[]};
     let frameLast=null;requestAnimationFrame(function observeFrame(now){const d=__browserTiming;d.frameCount++;if(frameLast!==null){const g=window.__onlineQA?.game||window.__onlinePregame?.game;d.frames.push({at:Math.round(now),ms:Math.round((now-frameLast)*100)/100,phase:g?.phase,pt:g?Math.round(g.phaseTime):null});if(d.frames.length>120)d.frames.shift();}frameLast=now;requestAnimationFrame(observeFrame);});
        try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.duration>200){__browserTiming.longTasks.push({at:Math.round(e.startTime),ms:Math.round(e.duration)});if(__browserTiming.longTasks.length>30)__browserTiming.longTasks.shift();}}).observe({type:'longtask',buffered:true});}catch{}
        let last=performance.now();setInterval(()=>{const now=performance.now();if(now-last>500){__browserTiming.timerGaps.push({at:Math.round(now),ms:Math.round(now-last)});if(__browserTiming.timerGaps.length>30)__browserTiming.timerGaps.shift();}last=now;},100);
      });
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>document.querySelector('[data-mode="online"]')?.onclick);
      await p.evaluate(()=>NightCommunity.setName('Regression '+(document.title||'Nightball').slice(0,10)));
      await p.waitForFunction(()=>!!window.__onlinePregame);
    }
    const tap=async(p,s)=>p.locator(s).first().tap();
    const kind=async(p,k)=>p.locator('#modal-content[data-kind="'+k+'"]').waitFor({state:'visible'});
    const fit=async(p)=>{const b=await p.evaluate(()=>{const m=document.querySelector('#modal-content'),body=m.querySelector('.pf-body'),f=m.querySelector('.pf-footer'),r=f.getBoundingClientRect();return {width:body.scrollWidth<=body.clientWidth+1,footer:r.top>=0&&r.bottom<=innerHeight+1,modal:m.scrollHeight<=m.clientHeight+1};});assert(b.width&&b.footer&&b.modal,JSON.stringify(b));};
    // Create a custom park through the responsive editor, before connecting.
    await tap(host,'[data-mode="match"]');await kind(host,'setup');
    await tap(host,'[data-action="ui-park-open"]');await kind(host,'park-picker');
    await tap(host,'[data-action="stadium-editor"]');await kind(host,'stadium-editor');
    await tap(host,'[data-su="template"][data-value="harbor"]');
    await host.locator('#stadium-name').fill('Custom Online 219');await host.locator('#stadium-name').blur();
    await tap(host,'[data-su="panel"][data-value="shape"]');await host.locator('select.su-where').selectOption('1');
    const setNumber=async(key,value)=>{const n=host.locator('input[data-num][data-stadium-field="'+key+'"]');await n.fill(value);await n.blur();};
    const go=async key=>{await tap(host,'.su-top [data-su="panel"][data-value="menu"]');await tap(host,'.su-scroll [data-su="panel"][data-value="'+key+'"]');};
    await setNumber('leftGap','148');
    await setNumber('height1','7');
    for(const [w,h] of [[320,568],[390,844],[412,915]]){
      await host.setViewportSize({width:w,height:h});
      const layout=await host.evaluate(()=>{const p=document.querySelector('#stadium-preview3d'),b=document.querySelector('.su-scroll'),f=document.querySelector('.su-bar [data-su=save]'),r=p.getBoundingClientRect();return {pinned:r.bottom<=b.getBoundingClientRect().top,saveVisible:f.getBoundingClientRect().top>=0&&f.getBoundingClientRect().bottom<=innerHeight+1,width:b.scrollWidth<=b.clientWidth+1,canvas:p.width>0&&p.height>0&&!p.hidden};});
      assert(Object.values(layout).every(Boolean),JSON.stringify({w,h,layout}));
    }
    await go('ground');await host.locator('[data-stadium-field="surface"]').selectOption('artificial');
    await host.locator('[data-stadium-field="mow"]').selectOption('checker');
    await go('environment');await host.locator('[data-stadium-field="weather"]').selectOption('clear');
    await host.locator('[data-stadium-field="windMode"]').selectOption('fixed');
    await setNumber('windSpeed','5');
    await setNumber('windDirection','90');
    await tap(host,'[data-su="save"]');
    const custom=await host.evaluate(()=>NightStadium.loadSpecs().find(x=>x.name==='Custom Online 219'));
    assert(custom&&custom.leftGap===148&&custom.height1===7&&custom.surface==='artificial'&&custom.windDirection===90);
    assert.equal(await guest.evaluate(id=>NightPlayers.parks.some(p=>p.id===id),custom.id),false);
    await tap(host,'[data-su="back"]');await kind(host,'park-picker');await tap(host,'[data-action="ui-park-back"]');await kind(host,'setup');await tap(host,'.pf-header [data-action="close"]');
    await tap(host,'[data-mode="online"]');await tap(host,'[data-action="online-host"]');
    const code=(await host.locator('.online-code').innerText()).trim();
    await host.waitForFunction(()=>document.querySelector('.pf-online-status')?.textContent.includes('接続を待って'));
    for(const [width,height] of [[320,568],[390,844],[412,915]]){await host.setViewportSize({width,height});await fit(host);}
    await tap(host,'[data-action="online-teams-open"]');await kind(host,'online-teams');
    await tap(host,'[data-online-group="npb"]');
    const hostClub=await host.locator('[data-online-club]').first().getAttribute('data-online-club');
    await tap(host,'[data-online-club="'+hostClub+'"]');await kind(host,'online');
    await tap(host,'[data-online-side="away"]');await tap(host,'[data-online-innings="9"]');
    await tap(host,'[data-action="online-park-open"]');await kind(host,'online-park');
    await tap(host,'[data-online-park-group="custom"]');
    const park=custom.id;assert(await host.locator('[data-online-park="'+park+'"]').count(),'the newly saved custom park is available');
    await tap(host,'[data-online-park="'+park+'"]');
    await tap(host,'[data-action="online-options-open"]');await kind(host,'online-options');
    await tap(host,'[data-toggle="variantMetalBat"]');await tap(host,'[data-online-handicap="userRuns:2"]');
    await tap(host,'.pf-footer [data-action="online-lobby-back"]');
    await tap(guest,'[data-mode="online"]');await guest.locator('#online-code-input').fill(code);await tap(guest,'[data-action="online-join"]');
    await guest.waitForFunction(()=>document.querySelector('.pf-online-status')?.textContent.includes('接続しました'));
    await tap(guest,'[data-action="online-teams-open"]');await tap(guest,'[data-online-group="npb"]');
    // Same-club match deliberately exercises explicit host/guest side mapping.
    await tap(guest,'[data-online-club="'+hostClub+'"]');
    await guest.locator('[data-action="online-lineup-open"]').waitFor({state:'visible'});
    assert(await host.locator('[data-action="online-start"]').isDisabled(),'guest not yet ready');
    const edited=[];
    for(const [p,swapIndex] of [[host,1],[guest,2]]){
      await tap(p,'[data-action="online-pitchers-open"]');await kind(p,'online-pitchers');
      const pitcher=Number(await p.locator('[data-online-pitcher]').nth(swapIndex).getAttribute('data-online-pitcher'));
      await p.locator('[data-online-pitcher]').nth(swapIndex).tap();await tap(p,'.pf-footer [data-action="online-lobby-back"]');
      await tap(p,'[data-action="online-lineup-open"]');await kind(p,'lineup');
      const forms=()=>p.locator('[data-editor-player]').evaluateAll(xs=>Object.fromEntries(xs.map(x=>[x.dataset.editorPlayer,Number(x.querySelector('.lineup-condition-face')?.dataset.condition)])));
      const before=await forms();assert(Object.values(before).every(v=>Number.isInteger(v)&&v>=-2&&v<=2));
      assert.equal(await p.locator('.lineup-preview-fixed .rating-tiles .rank-tile').count(),5);
      const order=()=>p.locator('.squad-starter-row [data-editor-player]').evaluateAll(xs=>xs.map(x=>x.dataset.editorPlayer));
      const original=await order();
      await tap(p,'.squad-starter-row [data-editor-player]');await p.locator('.squad-starter-row [data-editor-player]').nth(swapIndex).tap();
      const swapped=await order();assert.equal(swapped[0],original[swapIndex]);assert.equal(swapped[swapIndex],original[0]);assert.deepEqual(await forms(),before);
      const pos=p.locator('[data-editor-position]').first(),target=(await pos.inputValue())==='C'?'1B':'C';
      await pos.selectOption(target);
      const fielding=await p.locator('[data-editor-position]').evaluateAll(xs=>Object.fromEntries(xs.map(x=>[x.value,x.dataset.editorPosition])));
      await fit(p);
      await tap(p,'.pf-footer [data-action="online-lineup-done"]');
      await tap(p,'[data-action="online-lineup-open"]');assert.deepEqual(await forms(),before);
      await tap(p,'.pf-footer [data-action="online-lineup-done"]');
      edited.push({order:swapped,fielding,pitcher,forms:before});
    }
    assert.deepEqual(edited[0].forms,edited[1].forms,'same seed on both clients');
    await tap(guest,'[data-action="online-ready"]');
    await host.waitForFunction(()=>!document.querySelector('[data-action="online-start"]').disabled);
    // Editing after readiness revokes it; confirming a lineup alone does not start the match.
    await tap(guest,'[data-action="online-lineup-open"]');
    await host.waitForFunction(()=>document.querySelector('[data-action="online-start"]').disabled);
    await tap(guest,'.pf-footer [data-action="online-lineup-done"]');await tap(guest,'[data-action="online-ready"]');
    await host.waitForFunction(()=>!document.querySelector('[data-action="online-start"]').disabled);
    await tap(host,'[data-action="online-start"]');
    const wire=await host.evaluate(()=>window.__bcLog.find(x=>x.t==='start'));
    assert.equal(wire.home,hostClub);assert.equal(wire.away,hostClub);assert.equal(wire.hostHome,false);assert.equal(wire.park,park);assert.equal(park,custom.id);assert.equal(wire.parkSpec.leftGap,148);assert.equal(wire.parkSpec.height1,7);assert.equal(wire.parkSpec.surface,'artificial');assert.equal(wire.innings,9);assert.equal(wire.rules.metalBat,true);
    for(const [idx,entry] of [[0,wire.hostLineup],[1,wire.guestLineup]]){
      assert.deepEqual(entry.order,edited[idx].order);assert.deepEqual(entry.fielding,edited[idx].fielding);assert.equal(entry.pitcher,edited[idx].pitcher);
    }
    for(const [i,p] of [host,guest].entries()){
      await p.waitForFunction(()=>window.__game?.onlineGame,null,{timeout:30000});
      const state=await p.evaluate(()=>{const g=window.__game;return {home:g.userHome,seed:g.conditionSeed,forms:Object.fromEntries(g.teams[g.userSide].batters.map(b=>[b.id,g.conditionFor(b)])),own:g.lineups[g.userSide].map(b=>b.id),other:g.lineups[g.opponentSide].map(b=>b.id),fielding:Object.fromEntries(g.lineups[g.userSide].map(b=>[b.fieldPos,b.id])),pitcher:g.homePitcherIndex,oppPitcher:g.awayPitcherIndex,metal:g.variantRules.metalBat,score:g.awayScore};});
      assert.equal(state.home,i===1);assert.equal(state.seed,wire.conditionSeed);assert.deepEqual(state.forms,edited[i].forms);assert.deepEqual(state.own,edited[i].order);assert.deepEqual(state.other,edited[1-i].order);assert.deepEqual(state.fielding,edited[i].fielding);assert.equal(state.pitcher,edited[i].pitcher);assert.equal(state.oppPitcher,edited[1-i].pitcher);assert.equal(state.metal,true);assert.equal(state.score,2);
    }
    report.checks.push('pregame configuration/layout/lineup/readiness');console.log('PASS pregame configuration/layout/lineup/readiness');
    // v218: two browser clients share a pause/bench/replay lock.
    const gameWait=async(p,fn)=>{
      try{await p.waitForFunction(fn,null,{timeout:40000,polling:100});}
      catch(e){console.error('online game state',await p.evaluate(()=>({phase:window.__game?.phase,pt:window.__game?.phaseTime,paused:window.__game?.paused,modal:document.querySelector('#modal-content')?.dataset.kind,hidden:document.hidden,last:window.__bcLog.slice(-10).map(x=>x.t),timing:window.__browserTiming})),errors);throw e;}
    };
    const click=(p,s)=>p.evaluate(sel=>document.querySelector(sel).click(),s);
    // In a headless two-tab test Chromium can deprioritize the
    // host's animation loop while the guest's lineup is being edited.
    await host.bringToFront();
    for(const p of [host,guest])await p.waitForFunction(()=>window.__game&&!window.__game.startBlocked,null,{timeout:90000});
    await host.evaluate(()=>document.querySelector('#match-intro button')?.click());
    await gameWait(host,()=>window.__game?.phase==='aim'&&!window.__game.broadcastIntro);
    await gameWait(guest,()=>window.__game?.phase==='aim'&&!window.__game.broadcastIntro);
    await click(host,'#pause');await kind(host,'pause');await kind(guest,'online-hold');
    const phaseTime=await host.evaluate(()=>window.__game.phaseTime);
    await guest.evaluate(()=>{const g=window.__game;g.mirrorSend({t:'pitch-decision',pitchType:'fast',aim:{x:0,y:0}});});
    await host.waitForTimeout(350);
    assert.equal(await host.evaluate(()=>window.__game.phaseTime),phaseTime);
    await click(host,'#modal-content [data-action="close"]');
    for(const p of [host,guest])await gameWait(p,()=>!window.__game.paused&&document.querySelector('#modal').hidden);
    await click(guest,'#pause');await kind(guest,'pause');await kind(host,'online-hold');
    await click(guest,'#modal-content [data-action="bench"]');await kind(guest,'bench');
    await click(guest,'[data-bench-tab="pitch"]');
    const replacement=await guest.locator('[data-bench-pitch]:not([disabled])').first().getAttribute('data-bench-pitch');
    await click(guest,'[data-bench-pitch="'+replacement+'"]');
    await gameWait(guest,()=>window.__game.substitutions.some(s=>s.type==='pitch'));
    await guest.locator('[data-bench-pitch="'+replacement+'"].chosen').waitFor({state:'visible'});
    assert.equal(await guest.evaluate(()=>window.__game.homePitcherIndex),Number(replacement));
    assert.equal(await host.evaluate(()=>window.__game.awayPitcherIndex),Number(replacement));
    await click(guest,'#modal-content [data-action="close"]');
    for(const p of [host,guest])await gameWait(p,()=>!window.__game.paused&&document.querySelector('#modal').hidden);
    report.checks.push('pause, ACK release and guest pitcher substitution');console.log('PASS pause, ACK release and guest pitcher substitution');
    // Put a genuine pitch into the guest-eligible ABS call state, then
    // delay the challenge packet past the old host-side countdown.
    // A real relief cinematic runs after the synchronized bench lock. Wait
    // for its legal pitch window and create the pitch atomically there.
    await gameWait(host,()=>window.__game?.remoteThrowPitch()===true);
    await host.evaluate(()=>{
      const g=window.__game;
      if(!g.pitch)throw Error('expected pitch '+JSON.stringify({phase:g.phase,mirror:g.mirror,paused:g.paused,startBlocked:g.startBlocked,remotePitching:g.remotePitching,userHome:g.userHome,half:g.half,outs:g.outs,cut:g.broadcastCut,intro:g.broadcastIntro}));
      g.pitch.targetX=1.2;g.pitch.targetY=0;g.pitch.isStrike=false;g.pitch.progress=1.24;
      g.absCall={...NightGame.absLocation(1.2,0),strike:false,umpireStrike:false,cpu:true,remote:true};
      g.setPhase('abs-call');g.notify();
    });
    await guest.locator('#abs-challenge').waitFor({state:'visible'});
    await guest.evaluate(()=>{window.__delay['abs-challenge']=2000;});
    await guest.waitForTimeout(1750);
    assert(await guest.locator('#abs-challenge').isVisible(),'guest receives full window');
    await click(guest,'#abs-challenge');
    await gameWait(host,()=>window.__game.phase==='abs-review');
    await gameWait(guest,()=>window.__game.phase==='abs-review');
    await host.evaluate(()=>{const g=window.__game;g.resolveAbsCall(true);g.prepare();});
    await gameWait(host,()=>window.__game.phase==='aim');
    report.checks.push('delayed ABS challenge');console.log('PASS delayed ABS challenge');
    // Skip is a shared operation (already in v382): either endpoint stops
    // both replays, then the host waits for the guest's release ACK. Delay
    // only that transport packet so the paused assertion cannot race a
    // correct, immediate ACK. Independent natural completion is covered by
    // online-sync-v218; exercise each real skip button here.
    report.replays=[];
    for(const initiator of [host,guest]){
      if(initiator===guest)await host.evaluate(()=>window.__game.prepare());
      await gameWait(host,()=>window.__game?.remoteThrowPitch()===true);
      await host.evaluate(()=>{const g=window.__game;g.pitch.duration=8000;g.setPhase('result');g.emit('scoring-walk');});
      await guest.locator('#replay-skip').waitFor({state:'visible'});
      await host.locator('#replay-skip').waitFor({state:'visible'});
      const started=await Promise.all([host,guest].map(p=>p.evaluate(()=>{const s=__onlinePregame.online.sync;return {epoch:s.epoch,id:s.lock?.id,paused:__game.paused};})));
      assert.deepEqual(started[0],started[1]);assert(started[0].paused&&Number.isInteger(started[0].id));
      await guest.evaluate(()=>{window.__delay['sync-release-ack']=2000;});
      await click(initiator,'#replay-skip');
      for(const p of [host,guest])await gameWait(p,()=>__onlinePregame.online.sync.lock?.releasing===true&&__game.paused);
      const heldTime=await host.evaluate(()=>__game.phaseTime);
      await host.waitForTimeout(250);
      assert.equal(await host.evaluate(()=>__game.phaseTime),heldTime,'simulation remains paused while ACK is in transit');
      assert(await guest.evaluate(()=>__game.paused),'guest also remains paused before ACK');
      for(const p of [host,guest])await gameWait(p,()=>!__game.paused&&!__onlinePregame.online.sync.lock&&document.querySelector('#modal').hidden);
      const released=await Promise.all([host,guest].map(p=>p.evaluate(()=>__onlinePregame.online.sync.epoch)));
      assert.equal(released[0],started[0].epoch+1);assert.equal(released[0],released[1]);
      await guest.evaluate(()=>{delete window.__delay['sync-release-ack'];});
      report.replays.push({initiator:initiator===host?'host':'guest',started:started[0],heldWhileAckInTransit:true,releasedEpoch:released[0]});
    }
    // v397 deliberately keeps source-only history, local ads and personal
    // event choices off the wire. Assert every retained field independently.
    const {id,updatedAt,...expected}=custom;
    const {generation,variant,locks,updatedAt:stamp,ads,events,brand,vision,benches,...visible}=expected.ultra;
    assert.deepEqual(await host.evaluate(()=>window.__game.park.customSpec),expected);
    assert.deepEqual(await guest.evaluate(()=>window.__game.park.customSpec),{...expected,ultra:visible});
    assert.deepEqual(wire.parkSpec.ultra,visible);
    assert.equal(await guest.evaluate(id=>NightPlayers.parks.some(p=>p.id===id),custom.id),false,'guest uses a transient park');
    assert.deepEqual(errors,[]);
    report.status='passed';report.checks.push('canonical replay, both-side skip/release and transient custom park');console.log('PASS: online pregame layout, same-club sides, both lineups, form, pitchers, readiness, rules, synchronized pause/bench/replay and delayed ABS');
  }catch(error){
    report.status='failed';report.failure={name:error.name,message:error.message};report.states=[];
    for(const p of pages)try{report.states.push(await p.evaluate(()=>{const g=window.__game,o=window.__onlinePregame?.online;return {now:performance.now(),phase:g?.phase,pt:g?.phaseTime,paused:g?.paused,cut:g?.broadcastCut,intro:g?.broadcastIntro,modal:document.querySelector('#modal-content')?.dataset.kind,sync:o?.sync,session:{open:o?.session?.open,recovering:o?.session?.recovering,dead:o?.session?.dead},timing:window.__browserTiming,last:window.__bcLog?.slice(-16).map(x=>({t:x.t,ts:x.ts,gt:x.gt,epoch:x.epoch}))};}));}catch(e){report.states.push({unavailable:e.message});}
    console.error('pregame failure states',JSON.stringify(report.states));throw error;
  }finally{const output=resolve(process.env.ONLINE_PREGAME_REPORT||'work/online-pregame-v217-report.json');await mkdir(dirname(output),{recursive:true});await writeFile(output,JSON.stringify(report,null,2));await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
