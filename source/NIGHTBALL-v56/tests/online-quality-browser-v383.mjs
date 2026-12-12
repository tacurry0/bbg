import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),__dirname=fileURLToPath(new URL('.',import.meta.url));
'use strict';
// Two real app pages; only transport is a deterministic BroadcastChannel peer.
// No host simulation or protocol handler is replaced by this test fixture.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{createServer}=require('node:http');
const {chromium}=require('playwright'),fakePeer=require('./helpers/fake-peer.cjs');
(async()=>{
 const dir=path.resolve(__dirname,'../dist'),out=path.resolve(process.env.ONLINE_QUALITY_OUT||'work/online-quality-v383');await fs.mkdir(out,{recursive:true});
 const qualityPair=(process.env.ONLINE_QUALITY_PAIR||'low,high').split(',').map(s=>s.trim());
 assert(qualityPair.length===2&&qualityPair[0]!==qualityPair[1]&&qualityPair.every(q=>['low','standard','high','ultra'].includes(q)),'ONLINE_QUALITY_PAIR requires two distinct supported quality levels');
 const inject=`globalThis.__onlineQA={get game(){return game},get online(){return online},get renderer(){return renderer},get settings(){return settings},get review(){return review},get modalKind(){return modalKind},updateUI,onlineTick,onlineSendGameInput};`;
 const traceDecision=`if(m?.t==='pitch-decision'){const g=game,o=online,entry={at:performance.now(),packet:{epoch:m.epoch,pitchSeq:m.pitchSeq,atBat:m.atBat,ibb:!!m.ibb},before:{phase:g?.phase,plate:g?.plateAppearanceKey,intro:g?.broadcastIntro,cut:g?.broadcastCut?.id,paused:g?.paused,remotePitching:g?.remotePitching,seq:o?.pitchSeq,epoch:o?.sync?.epoch,lock:o?.sync?.lock?.kind,recovering:o?.sync?.recovering}};(globalThis.__pitchDecisionTrace??=[]).push(entry);queueMicrotask(()=>{entry.after={phase:g?.phase,seq:o?.pitchSeq,plate:g?.plateAppearanceKey};});}`;
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.mp3':'audio/mpeg','.woff':'font/woff','.glb':'model/gltf-binary'};
 const server=createServer(async(req,res)=>{const u=new URL(req.url,'http://local'),p=path.resolve(dir,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));if(!p.startsWith(dir+path.sep))return res.writeHead(403).end();try{let data=await fs.readFile(p);if(p.endsWith('/app.js'))data=Buffer.from(data.toString().replace('globalThis.NightballAppVersion=APP_BUILD_VERSION;','globalThis.NightballAppVersion=APP_BUILD_VERSION;'+inject).replace(' function onlineHostData(m){',' function onlineHostData(m){'+traceDecision));res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const canvasFallback=process.env.ONLINE_RENDERER==='canvas';
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(canvasFallback?['--disable-webgl']:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
 const report={browser:await browser.version(),transport:'test-only FakePeer/BroadcastChannel; production Session/codec/epoch handlers',status:'running',qualityPair,hardware:canvasFallback?'headless Canvas compatibility renderer, no physical devices':'headless software WebGL, no physical devices',runs:[],checks:[]};
 const check=(name,value)=>{assert(value,name);report.checks.push(name);console.log('PASS',name);};
 try{
  for(const hostHome of [true,false]){
   const roleName=hostHome?'host-home':'host-away';
   console.log('stage setup',hostHome);
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'}),host=await context.newPage(),guest=await context.newPage(),errors=[];
   host.setDefaultTimeout(45000);guest.setDefaultTimeout(45000);
   const chan='bbg383-'+Math.random().toString(36).slice(2),url='http://127.0.0.1:'+server.address().port+'/';
   const run={hostHome,hostQuality:hostHome?qualityPair[0]:qualityPair[1],guestQuality:hostHome?qualityPair[1]:qualityPair[0],hostViewport:[390,844],guestViewport:[960,540],pointerHz:hostHome?[30,120]:[120,30],phases:[],errors};report.runs.push(run);
   const diagnostics=()=>Promise.all([host,guest].map(p=>p.evaluate(()=>{const q=__onlineQA,g=q.game,o=q.online;return{now:performance.now(),phase:g.phase,pt:g.phaseTime,mirror:g.mirror,plate:g.plateAppearanceKey,defending:g.defending,remotePitching:g.remotePitching,paused:g.paused,broadcastIntro:g.broadcastIntro,broadcastCut:g.broadcastCut,mirrorThrew:g._mirrorThrew,mirrorIbbPending:g._mirrorIbbPending,seq:[o.pitchSeq,o.remotePitchSeq],driver:window.__driverStatus,driverError:window.__driverError,decisionTrace:window.__pitchDecisionTrace,actions:window.__uiActions,packets:__bcLog.filter(m=>!['state','pose','ping','pong','latency'].includes(m.t)).slice(-12).map(m=>({t:m.t,seq:m.pitchSeq,epoch:m.epoch,atBat:m.atBat})),recentPackets:__bcLog.slice(-16).map(m=>({t:m.t,ts:m.ts,gt:m.gt,epoch:m.epoch,pitchSeq:m.pitchSeq})),sync:{lastRx:o.sync.lastRx,recovering:o.sync.recovering,awaitResume:o.sync.awaitResume,resumeEpoch:o.sync.resumeEpoch,lock:o.sync.lock,epoch:o.sync.epoch,disconnected:o.sync.disconnected},session:{open:o.session.open,recovering:o.session.recovering,dead:o.session.dead,connOpen:o.session.conn?.open},modal:q.modalKind,timing:window.__browserTiming};})));

   for(const [i,p] of [host,guest].entries()){
    await p.setViewportSize(i?{width:960,height:540}:{width:390,height:844});p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(fakePeer(chan));
    await p.addInitScript(()=>{
     window.__browserTiming={longTasks:[],timerGaps:[],frameCount:0,frames:[]};
     let frameLast=null;requestAnimationFrame(function observeFrame(now){const d=__browserTiming;d.frameCount++;if(frameLast!==null){const g=window.__onlineQA?.game||window.__onlinePregame?.game;d.frames.push({at:Math.round(now),ms:Math.round((now-frameLast)*100)/100,phase:g?.phase,pt:g?Math.round(g.phaseTime):null});if(d.frames.length>120)d.frames.shift();}frameLast=now;requestAnimationFrame(observeFrame);});
     try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.duration>200){__browserTiming.longTasks.push({at:Math.round(e.startTime),ms:Math.round(e.duration)});if(__browserTiming.longTasks.length>30)__browserTiming.longTasks.shift();}}).observe({type:'longtask',buffered:true});}catch{}
     let last=performance.now();setInterval(()=>{const now=performance.now();if(now-last>500){__browserTiming.timerGaps.push({at:Math.round(now),ms:Math.round(now-last)});if(__browserTiming.timerGaps.length>30)__browserTiming.timerGaps.shift();}last=now;},100);
    });
    await p.addInitScript(({quality,side})=>{localStorage.setItem('nightball.settings',JSON.stringify({sound:false,stadiumDJ:false,tts:false,characterVoice:false,vibration:false,battingAssist:false,graphicsQuality:quality,presentationMode:side?'fast':'full',matchWeather:'clear',manualRunning:false,runningModeChosen:true,cursorVersion:5,cursorLift:0,cursorShift:0,pitchCursorLift:0,pitchCursorShift:0,innings:1}));}, {quality:i?run.guestQuality:run.hostQuality,side:i});
    await p.goto(url,{waitUntil:'domcontentloaded'});console.log('loaded',hostHome,i);await p.waitForFunction(()=>!!window.__onlineQA&&!!document.querySelector('[data-mode="online"]')?.onclick);await p.evaluate(i=>NightCommunity.setName('Quality383 '+i),i);
   }
   const tap=async(p,s)=>{console.log('tap',p===host?'host':'guest',s);await p.locator(s).first().tap();};
   await tap(host,'[data-mode="online"]');await tap(host,'[data-action="online-host"]');
   await host.waitForFunction(()=>__onlineQA.online?.session?.peer&&document.querySelector('.online-code'));
   const code=(await host.locator('.online-code').innerText()).trim();
   await tap(host,'[data-online-side="'+(hostHome?'home':'away')+'"]');await tap(host,'[data-online-innings="1"]');
   await tap(guest,'[data-mode="online"]');await guest.locator('#online-code-input').fill(code);await tap(guest,'[data-action="online-join"]');
   await guest.waitForFunction(()=>__onlineQA.online?.session?.open);
   await tap(guest,'[data-action="online-teams-open"]');await tap(guest,'[data-online-club]');
   await guest.waitForFunction(()=>document.querySelector('[data-action="online-ready"]')&&!document.querySelector('[data-action="online-ready"]').disabled);
   await tap(guest,'[data-action="online-ready"]');await host.waitForFunction(()=>!document.querySelector('[data-action="online-start"]').disabled);await tap(host,'[data-action="online-start"]');
   for(const p of [host,guest])await p.waitForFunction(()=>__onlineQA.game?.onlineGame&&!__onlineQA.game.startBlocked,null,{timeout:90000});
   check('ordinary online quality gate '+roleName,(await Promise.all([host,guest].map(p=>p.evaluate(()=>__onlineQA.game.qualityMatch)))).every(Boolean));
   run.renderers=await Promise.all([host,guest].map(p=>p.evaluate(()=>document.querySelector('#game-canvas').dataset.graphics)));
   check('requested rendering path '+roleName,run.renderers.every(kind=>canvasFallback?['canvas-3d','flat-compat'].includes(kind):kind==='webgl-3d'));
   check('local quality and shared presentation policy '+roleName,await host.evaluate(q=>__onlineQA.game.graphicsQuality===q&&__onlineQA.game.presentationMode==='full',run.hostQuality)&&await guest.evaluate(q=>__onlineQA.game.graphicsQuality===q&&__onlineQA.game.presentationMode==='full',run.guestQuality));
   for(const [i,p] of [host,guest].entries())await p.screenshot({path:path.join(out,(hostHome?'home':'away')+'-'+(i?'guest':'host')+'-start.png')});
   // Production button handlers drive pitches/optional scene skips. No phase,
   // count, score, RNG or field outcome is assigned by the autoplay fixture.
   for(const [i,p] of [host,guest].entries())await p.evaluate(({hz,batOnce})=>{
    window.__uiActions={pitches:0,pitchRequests:0,pitchRetries:[],walkRequests:0,walkRetries:[],swings:0,swingAttempts:[],fieldOpportunities:[],normalFieldOpportunity:false,walks:0,moves:0,aimSamples:[],defenseTargets:[],skips:0,halves:new Set(),evaluations:[]};window.__drive=true;window.__scoreSetup=false;
    let lastPitch='',lastPitchAt=-Infinity,pitchAttempts=0,lastWalk='',lastWalkAt=-Infinity,walkAttempts=0,lastSwing='',lastThrow='',pointer=383,held=null,interval=1000/hz;const observedPitches=new Set(),observedFields=new Set(),maxSwings=8;window.__driverStatus={};
    const visible=e=>e&&e.getClientRects().length&&!e.disabled;
    window.__driver=setInterval(()=>{
     if(!window.__drive)return;const q=__onlineQA,g=q.game,o=q.online;if(!g||!o||g.startBlocked)return;
     const now=performance.now();
     if(g.defending&&['windup','pitch'].includes(g.phase)){observedPitches.add([g.inning,g.half,o.pitchSeq??o.remotePitchSeq].join('/'));window.__uiActions.pitches=observedPitches.size;}
     if(window.__scoreSetup&&g.defending&&g.half==='top')window.__uiActions.walks=Math.min(4,Object.values(g.box).reduce((n,b)=>n+(b.bb||0),0)-window.__walkBaseline);
     window.__uiActions.halves.add(g.inning+'/'+g.half);window.__driverStatus={phase:g.phase,defending:g.defending,lastPitch,lastPitchAt,pitchAttempts,lastWalk,lastWalkAt,walkAttempts,lastSwing,lastThrow,held,at:now};
     for(const sel of ['#match-intro button','#live-cut button','#replay-skip','#half-continue']){const e=document.querySelector(sel);if(visible(e)){e.click();window.__uiActions.skips++;window.__driverStatus.skip=sel;return;}}
     if(g.paused||g.broadcastIntro||g.broadcastCut||o.sync?.recovering||o.sync?.lock||!document.querySelector('#modal').hidden){window.__driverStatus.blocked=true;return;}
     const key=[g.inning,g.half,g.plateAppearanceKey,g.balls,g.strikes,o.pitchSeq||o.remotePitchSeq].join('/');window.__driverStatus.key=key;
     if(g.phase==='field'&&g.field&&!observedFields.has(key)){
      const f=g.field,eligible=!!(f.manual&&!f.foul&&!f.resolved);
      observedFields.add(key);window.__uiActions.fieldOpportunities.push({key,defending:g.defending,manual:!!f.manual,foul:!!f.foul,resolved:!!f.resolved,bunt:f.buntResult||null,contactKind:f.contact3D?.kind||null,eligible,canDirectDefense:g.canDirectDefense,throwReleased:!!(f.throw&&f.throw.t>=(f.throw.release||0))});
      const lastAttempt=window.__uiActions.swingAttempts.at(-1);
      if(!g.defending&&eligible&&f.contact3D&&lastAttempt?.kind==='normal'&&lastAttempt.key===key)window.__uiActions.normalFieldOpportunity=true;
     }
     // After the first contact and reconnect, four legal intentional walks
     // force a real score without assigning bases or a synthetic outcome.
     if(window.__scoreSetup&&g.defending&&g.half==='top'&&g.phase==='aim'&&window.__uiActions.walks<4){
      const e=document.getElementById('ibb'),retry=key===lastWalk&&now-lastWalkAt>=750;
      if((key!==lastWalk||retry)&&visible(e)&&g.canIntentionalWalk){
       if(key!==lastWalk)walkAttempts=0;
       if(walkAttempts>=5){window.__driverError='intentional walk was not accepted after five UI requests: '+key;return;}
       if(retry)window.__uiActions.walkRetries.push({key,at:now});
       e.click();lastWalk=key;lastWalkAt=now;walkAttempts++;window.__uiActions.walkRequests++;
      }return;
     }
     // A mirror's _mirrorThrew only means "sent", not host acceptance. A
     // newer authoritative aim snapshot clears it after an input crossed an
     // intro/cut boundary. Retry that real gesture at most four times; never
     // force a phase, clear a pending flag or bypass the host's input gates.
     const pitchRetry=key===lastPitch&&g.mirror&&!g._mirrorThrew&&!g._mirrorIbbPending&&now-lastPitchAt>=750;
     if(g.defending&&g.phase==='aim'&&(key!==lastPitch||pitchRetry)){
      if(key!==lastPitch)pitchAttempts=0;
      if(pitchAttempts>=5){window.__driverError='pitch was not accepted after five UI requests: '+key;return;}
      q.renderer.screenToAim(0,0,g);
      const e=document.getElementById('game-canvas'),b=e.getBoundingClientRect(),f=q.renderer.centerFrame?.()||{s:1,x:0,y:0};
      const at=q.renderer.aimPoint?q.renderer.aimPoint(0,0):{x:(f.x+f.s*300)*b.width/480,y:(f.y+f.s*259)*b.height/540},id=pointer++;
      for(const type of ['pointerdown','pointerup'])e.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:id,pointerType:'touch',isPrimary:true,button:0,clientX:b.x+at.x,clientY:b.y+at.y}));
      if(g.phase==='windup'||g._mirrorThrew){if(pitchRetry)window.__uiActions.pitchRetries.push({key,at:now});lastPitch=key;lastPitchAt=now;pitchAttempts++;window.__uiActions.pitchRequests++;}
     }
     if(g.phase==='field'&&g.canDirectDefense&&key!==lastThrow){
      const choices=['relay','2','1'].map(base=>document.querySelector('[data-defense-base="'+base+'"]'));
      if(choices.every(visible)){const beforeRelease=!g.field.throw||!!(g.field.throw.pendingPrepare&&g.field.throw.t<g.field.throw.release);for(const e of choices)e.click();lastThrow=key;window.__uiActions.defenseTargets.push({key,beforeRelease,last:g._defensePreview?.base??g.field.manual?.defenseTarget??g.field.throw?.directedChoice});}
     }
     // A centered bunt followed by a normal contact per role uses real held
     // gestures. A bunt has no directed-defense field, and a normal swing
     // can foul or miss, so two swings alone do not prove that the opposing
     // defender received a legal opportunity. Retry normal real gestures
     // until that field exists, with an eight-swing ceiling and no assigned
     // pitch timing, field outcome, RNG, count, or simulation state.
     // Subsequent pointermoves therefore reach bindFieldAim; an unheld move
     // would be discarded and could not establish different input rates.
     const canvas=document.getElementById('game-canvas');
     if(batOnce&&!g.defending&&!window.__uiActions.normalFieldOpportunity&&window.__uiActions.swings<maxSwings&&key!==lastSwing&&canvas&&['windup','pitch'].includes(g.phase)&&g.pitch){
      const b=canvas.getBoundingClientRect(),aim={x:g.pitch.targetX,y:g.pitch.targetY};
      const at=q.renderer.aimPoint?q.renderer.aimPoint(aim.x,aim.y):{x:(265+75*aim.x)*b.width/480,y:(400+64*aim.y)*b.height/540};
      const dispatch=type=>canvas.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:held,pointerType:'touch',isPrimary:true,button:0,clientX:b.x+at.x,clientY:b.y+at.y}));
      if(held===null){held=pointer++;dispatch('pointerdown');}
      dispatch('pointermove');window.__uiActions.moves++;
      if(window.__uiActions.aimSamples.length<8)window.__uiActions.aimSamples.push({x:g.cursor.x,y:g.cursor.y,wantX:aim.x,wantY:aim.y,held:!!g.touch});
      const first=window.__uiActions.swings===0;
      if(g.phase==='pitch'&&g.pitch.progress>(first?.82:.96)&&g.pitch.progress<1.24){
       const pitch=g.pitch;g.bunt=first;g.power=false;dispatch('pointerup');held=null;
       if(pitch.swung||g._mirrorSwung){lastSwing=key;window.__uiActions.swings++;window.__uiActions.swingAttempts.push({key,kind:first?'bunt':'normal',progress:pitch.progress,duration:pitch.duration,evaluation:pitch.inputEvaluation?{...pitch.inputEvaluation}:null});if(pitch.inputEvaluation)window.__uiActions.evaluations.push({...pitch.inputEvaluation});}
      }
     }
    },interval);
   },{hz:run.pointerHz[i],batOnce:true});
   // Wait for an actual field play, verify contact payload and targeted bases
   // from both authority directions, then let both legal throws resolve.
   try{for(const p of [host,guest])await p.waitForFunction(()=>__onlineQA.game?.phase==='field',null,{timeout:30000});}catch(error){run.fieldFailure=await diagnostics();console.error('field wait state',JSON.stringify(run.fieldFailure));throw error;}
   check('contact descriptor shared with mirror '+roleName,await host.evaluate(()=>!!__onlineQA.game.field?.contact3D)&&await guest.evaluate(()=>!!__onlineQA.game.field?.contact3D));
   const beforeCut=await host.evaluate(()=>({epoch:__onlineQA.online.sync.epoch,inning:__onlineQA.game.inning,half:__onlineQA.game.half,score:[__onlineQA.game.homeScore,__onlineQA.game.awayScore]}));
   for(const p of [host,guest])await p.evaluate(()=>window.__drive=false);
   await guest.evaluate(()=>__onlineQA.online.session.conn.close());
   for(const p of [host,guest])await p.waitForFunction(()=>__onlineQA.online.sync.recovering&&__onlineQA.game.paused,null,{timeout:10000});
   check('short disconnect pauses both views '+roleName,true);
   try{for(const p of [host,guest])await p.waitForFunction(()=>__onlineQA.online.session.open&&!__onlineQA.online.sync.recovering&&!__onlineQA.game.paused,null,{timeout:20000});}catch(error){run.resumeFailure=await diagnostics();console.error('resume failure',JSON.stringify(run.resumeFailure));throw error;}
   const resumed=await Promise.all([host,guest].map(p=>p.evaluate(()=>({epoch:__onlineQA.online.sync.epoch,lock:__onlineQA.online.sync.lock,score:[__onlineQA.game.homeScore,__onlineQA.game.awayScore]}))));
   check('resume advances shared epoch and discards locks '+roleName,resumed[0].epoch>beforeCut.epoch&&resumed[0].epoch===resumed[1].epoch&&!resumed[0].lock&&!resumed[1].lock);
   check('resume preserves authoritative score '+roleName,JSON.stringify(resumed[0].score)===JSON.stringify(resumed[1].score));
   const stale=await guest.evaluate(oldEpoch=>{const q=__onlineQA,g=q.game;const m={t:'swing',delta:0,aim:{x:0,y:0},power:true,epoch:oldEpoch,pitchSeq:q.online.remotePitchSeq,atBat:g.plateAppearanceKey};q.online.session.send(m);q.online.session.send(m);return m;},beforeCut.epoch);run.stalePacket=stale;run.resume=resumed;
   // Keep the first-contact 30 s gate scoped to an actual pitch and contact.
   // Scoring setup belongs after that verified contact and reconnect. Its
   // individual authoritative events use the existing 30 s action budget,
   // and still consume the unchanged overall 240 s match-completion budget.
   const deadline=Date.now()+240000,actionBudget=()=>Math.max(1,Math.min(30000,deadline-Date.now()));
   const beforeWalks=await host.evaluate(()=>Object.values(__onlineQA.game.box).reduce((n,b)=>n+(b.bb||0),0));
   for(const p of [host,guest])await p.evaluate(baseline=>{window.__walkBaseline=baseline;window.__scoreSetup=true;window.__drive=true;},beforeWalks);
   run.scoring=[];
   try{
    for(const p of [host,guest])await p.waitForFunction(()=>!__onlineQA.game.field||__onlineQA.game.field.resolved,null,{timeout:actionBudget()});
    for(let walk=1;walk<=4;walk++){
     for(const p of [host,guest])await p.waitForFunction(expected=>Object.values(__onlineQA.game.box).reduce((n,b)=>n+(b.bb||0),0)>=expected,beforeWalks+walk,{timeout:actionBudget()});
     const scores=await Promise.all([host,guest].map(p=>p.evaluate(()=>[__onlineQA.game.homeScore,__onlineQA.game.awayScore])));
     run.scoring.push({walk,scores});console.log('scoring setup',roleName,walk,JSON.stringify(scores));
    }
   }catch(error){run.scoringFailure=await diagnostics();console.error('scoring setup failure',JSON.stringify(run.scoringFailure));throw error;}
   let changedAt=Date.now(),diagnosed=false;
   while(Date.now()<deadline){
    const state=await host.evaluate(()=>{const q=__onlineQA,g=q.game;return {phase:g.phase,inning:g.inning,half:g.half,outs:g.outs,balls:g.balls,strikes:g.strikes,score:[g.homeScore,g.awayScore],paused:g.paused,lock:q.online.sync.lock?.kind,modal:q.modalKind,pitches:g.session.thrown,driverError:window.__driverError};});
    if(run.phases.at(-1)?.phase!==state.phase||run.phases.at(-1)?.half!==state.half){run.phases.push(state);changedAt=Date.now();diagnosed=false;console.log('stage',hostHome,JSON.stringify(state));}
    assert(!state.driverError,state.driverError);
    if(state.phase==='ended')break;
    if(!diagnosed&&Date.now()-changedAt>12000){diagnosed=true;run.idle=await diagnostics();console.error('idle state',JSON.stringify(run.idle));}
    await new Promise(r=>setTimeout(r,1500));
   }
   for(const p of [host,guest])await p.waitForFunction(()=>__onlineQA.game.phase==='ended'&&document.querySelector('#modal-content')?.dataset.kind==='result',null,{timeout:15000});
   const results=await Promise.all([host,guest].map(p=>p.evaluate(()=>{const g=__onlineQA.game,o=__onlineQA.online;window.__drive=false;clearInterval(window.__driver);return {score:[g.homeScore,g.awayScore],hits:[g.homeHits,g.awayHits],line:[g.home,g.away],phase:g.phase,innings:g.totalInnings,quality:g.graphicsQuality,roles:{mirror:g.mirror,home:g.userHome},epoch:o.sync.epoch,driverError:window.__driverError,decisionTrace:window.__pitchDecisionTrace,timing:window.__browserTiming,packets:window.__bcLog.map(m=>m.t),actions:{...window.__uiActions,halves:[...window.__uiActions.halves]}};})));
   run.results=results;assert(results.every(r=>!r.driverError),'bounded UI driver did not exhaust retries');assert.deepEqual(results[0].score,results[1].score);assert.deepEqual(results[0].hits,results[1].hits);assert.deepEqual(results[0].line,results[1].line);
   check('both halves and final result agree '+roleName,results.every(x=>x.innings===1&&x.actions.halves.includes('1/top')&&x.actions.halves.includes('1/bottom')));
   check('actual scoring event survives synchronization '+roleName,results[0].score[1]>0&&results.reduce((n,x)=>n+x.actions.walks,0)===4);
   check('both role inputs used timestamp evaluation '+roleName,results.every(x=>x.actions.swings>=2&&x.actions.swings<=8&&x.actions.evaluations.length===x.actions.swings&&x.actions.evaluations.every(e=>Number.isFinite(e.time))&&x.actions.swingAttempts[0]?.kind==='bunt'&&x.actions.swingAttempts.slice(1).every(s=>s.kind==='normal')));
   check('different-rate held gestures reach actual aim handler '+roleName,results.every(x=>x.actions.moves>0&&x.actions.aimSamples.some(s=>s.held&&Math.abs(s.x-s.wantX)<.01&&Math.abs(s.y-s.wantY)<.01)));
   if(!results.every(x=>x.actions.normalFieldOpportunity&&x.actions.defenseTargets.some(t=>t.beforeRelease&&t.last===1))){run.defenseFailure=results.map(x=>({roles:x.roles,swings:x.actions.swingAttempts,fields:x.actions.fieldOpportunities,targets:x.actions.defenseTargets,normalFieldOpportunity:x.actions.normalFieldOpportunity}));console.error('defense opportunity failure',JSON.stringify(run.defenseFailure));}
   check('both defenders can change relay/base target before release '+roleName,results.every(x=>x.actions.normalFieldOpportunity&&x.actions.defenseTargets.some(t=>t.beforeRelease&&t.last===1)));
   check('unchanged protocol families '+roleName,results[0].packets.includes('state')&&results[0].packets.includes('end')&&results[1].packets.includes('pitch-decision')&&results[1].packets.includes('swing'));
   check('no uncaught browser exceptions '+roleName,errors.length===0);
   for(const [i,p] of [host,guest].entries()){await p.waitForFunction(()=>{const el=document.getElementById('toast');return !el||!el.classList.contains('show')&&Number(getComputedStyle(el).opacity)<.01;},null,{timeout:10000});await p.screenshot({path:path.join(out,(hostHome?'home':'away')+'-'+(i?'guest':'host')+'-result.png')});}
   await context.close();
  }
  report.status='passed';console.log('PASS v383: two actual app clients, different local quality/aspect/input rates, host-side swaps, both innings, timestamped contact, short disconnect/epoch recovery and canonical results');
 }catch(error){report.status='failed';report.failure={name:error.name,message:error.message};throw error;}finally{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
