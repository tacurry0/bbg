import {bindNameHold,createBreak} from './field-break.js?v=412';
import {arena,setup,profiles,summary,ready} from './field-brawl.js?v=412';
import {word as homeWord,matchSummary,DugoutPortrait,ace,scouting} from './home-dugout.js?v=398';
import { campaignHub } from './campaign-view.js?v=323';
import { CustomParkPreview } from './custom-park3d.js?v=401';
import { JapaneseDesk } from './pack-commentary-ja.js?v=394';
import { AbsReview, absActorBounds } from './abs-review.js?v=3';
import { PlayReview, CHALLENGES, challengeWon, hitReadout } from './play-review.js?v=408';
import {playoffHTML} from './playoff-view.js?v=77';
import {buildMatchReport,buildOnlineMatchEnd,readOnlineMatchReport,resultReportHTML,playerBoxHTML,lineScoreHTML,heroInterviewHTML,finalScoreCard,resultHighlightsHTML,replayHighlightsHTML,halfBreakScoreHTML} from './results.js?v=383';
import { renderRunnerMap, bindRunnerMap } from './runner-map.js?v=428';
import {careerUsage, careerScoreboard, careerResult, careerSetup, careerDashboardHTML, updateCareerSetup} from './career-view.js?v=383';
import { BallparkMusic, isRetiredSupporterTrack, CHARACTER_SOUNDS, SongVault, musicSettings, MUSIC_SLOTS, PRESETS, DEFAULT_CAREER_CHEER, defaultTeamCheer, defaultTeamResult, teamMusicKey, playerMusicKey, careerMusicKey, trackForEvent } from './music.js?v=419';
 import {audienceProbe} from './foul-warning.js?v=389';
import * as Desk from './7p-broadcast-desk.js?v=395';
import {updateScoreCube,updatePlayerHUD,energyColor} from './game-hud.js?v=419';
import {openVisionPreview,summaryPanel} from './vision-preview.js?v=412';
import { StadiumRenderer, UniformPreview } from './stadium3d.js?v=428';
import { GAME_LIGHTING_OPTIONS, gameLightingMode } from './game-lighting.js?v=398';
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const {text: localize, setLanguage}=NightI18n;
 const icons={
 sound:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 6 6m0-6-6 6"/>',
 settings:'<path d="m9 3-.6 2.2-2 .9L4.3 5.5 2.5 8.6 4 10.3v2.3l-1.5 1.8 1.8 3.1 2.1-.6 2 .9L9 20h3.6l.6-2.2 2-.9 2.2.6 1.8-3.1-1.6-1.8v-2.3l1.6-1.7-1.8-3.1-2.2.6-2-.9-.6-2.2H9Z"/><circle cx="10.8" cy="11.5" r="3"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 bat:'<path d="m5 20 3-3m-1-1L19 3c1-1 4 2 3 3L9 18l-2-2ZM4 18l3 3"/>',
 diamond:'<path d="m12 2 10 10-10 10L2 12 10 2Z"/><path d="m12 8 4 4-4 4-4-4 4-4Z"/><path d="M12 16v6M8 12H2m14 0h6M12 8V2"/>',
 ball:'<circle cx="12" cy="12" r="9"/><path d="M6 5c6 3 6 11 0 14M18 5c-6 3-6 11 0 14"/>',
 target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>'
 };
 function svg(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.ball}</svg>`;}
 const MATCH_INNINGS=Array.from({length:9},(_,i)=>i+1);
 const defaults={fpsMonitor:false,graphicsQuality:'standard',presentationMode:'full',reduceMotion:false,matchWeather:'auto',crowdAttendance:'full',gameLighting:'auto',hudScale:100,controlsScale:100,manualRunning:true,runningModeChosen:false,difficulty:'standard',cpuLevel:'strong',sound:true,characterVoice:true,characterVoiceVolume:80,audioCues:false,soundVolume:78,crowdVolume:50,vibration:true,assist:false,cursorVersion:5,cursorLift:80,cursorShift:64,pitchCursorLift:40,pitchCursorShift:32,timingGuide:true,battingAssist:true,timingSound:true,sensitivity:1,releaseSwing:true,leftHanded:false,fieldSpeed:1,innings:5,park:'night',pitcher:NightPlayers.defaultPitcherIndex?.(NightTeams.get('owls'))??0,practiceClub:'owls',practiceBatter:'o1',practicePitch:'random',pitchingClub:'owls',pitchingPlayer:null,bullpenClub:'owls',bullpenPlayer:null,derbyMode:'tournament',derbyEntrants:[],derbyPark:'tokyo-dome',derbyClub:'owls',derbyBatter:'o4',showTrace:true,matchTeam:'owls',matchOpponent:'foxes',matchUserHome:true,randomRoster:false,variantFullCount:false,variantMetalBat:false,variantLowReboundBat:false,variantNoBreaking:false,variantTwoOuts:false,hardcore:false,handicapUserRuns:0,handicapCpuRuns:0,handicapUserOuts:3,handicapCpuOuts:3,taKind:'bat',taSeconds:90,defenseSpeed:1,apbcTeam:'apbc-taipei',apbcOpponent:'apbc-japan',apbcUserHome:true,apbcInnings:5,apbcLineups:{},matchLineups:{},pennantGamesPerOpponent:4,tiebreak:false,onlineTiebreak:true,injuries:'normal',tts:false,stadiumDJ:true,stadiumDJVolume:90,customDifficulty:{bat:0,pitch:0,field:0,run:0},order:NightPlayers.owls.map(p=>p.id)};
 const recordDefaults={games:0,wins:0,draws:0,hr:0,hits:0,maxDistance:0,bestTimedDerby:0,bestTimedDerbyDistance:0,perfect:0,grandSlam:false,ks:0,thrown:0,practicePitches:0,practiceHits:0,practiceHr:0,practiceMaxDistance:0,practiceThrown:0,practiceKs:0,achievements:{},winStreak:0,bestStreak:0};
 let settings,records;
 try{settings={...defaults,...JSON.parse(localStorage.getItem('nightball.settings')||'{}')};records={...recordDefaults,...JSON.parse(localStorage.getItem('nightball.records')||'{}')};}catch{settings={...defaults};records={...recordDefaults};}
 if(!['low','standard','high','ultra'].includes(settings.graphicsQuality))settings.graphicsQuality='standard';
 if(!['full','standard','fast'].includes(settings.presentationMode))settings.presentationMode='full';
 settings.reduceMotion=settings.reduceMotion===true;
 settings.fpsMonitor=settings.fpsMonitor===true;
 if(!['casual','standard','pro'].includes(settings.difficulty))settings.difficulty='standard';
 if(!Object.hasOwn(NightGame.CPU_LEVELS,settings.cpuLevel))settings.cpuLevel='strong';
 try{if(!JSON.parse(localStorage.getItem('nightball.settings')||'{}').cursorVersion){settings.difficulty='standard';settings.assist=false;}}catch{}if(settings.cursorVersion<4){settings.cursorLift=80;settings.cursorShift=64;settings.leftHanded=false;}settings.cursorVersion=5;settings.releaseSwing=true;settings.pitchCursorLift=Math.max(0,Math.min(160,Number.isFinite(Number(settings.pitchCursorLift))?Number(settings.pitchCursorLift):40));settings.pitchCursorShift=Math.max(0,Math.min(140,Number.isFinite(Number(settings.pitchCursorShift))?Number(settings.pitchCursorShift):32));settings.cursorShift=Math.max(0,Math.min(140,Number(settings.cursorShift)||0));
 settings.innings=MATCH_INNINGS.includes(settings.innings)?settings.innings:5;settings.fieldSpeed=settings.fieldSpeed===2?2:1;settings.pitcher=Math.max(0,Math.min(NightPlayers.homePitchers.length-1,settings.pitcher||0));settings.cursorLift=Math.max(0,Math.min(160,(Number.isFinite(Number(settings.cursorLift))?Number(settings.cursorLift):80)));if(!Array.isArray(settings.order)||settings.order.length!==9||new Set(settings.order).size!==9||settings.order.some(id=>!NightPlayers.rosters.owls.batters.some(p=>p.id===id)))settings.order=NightPlayers.owls.map(p=>p.id);
 if(settings.matchTeam==='dream')settings.matchTeam='dream-cpbl';if(settings.matchOpponent==='dream')settings.matchOpponent='dream-cpbl';
 if(!NightDream.get(settings.matchTeam)&&!NightTeams.matchTeams.some(c=>c.id===settings.matchTeam))settings.matchTeam='owls';
 if(!NightDream.get(settings.matchOpponent)&&!NightTeams.matchTeams.some(c=>c.id===settings.matchOpponent)||settings.matchOpponent===settings.matchTeam)settings.matchOpponent=NightTeams.matchTeams.find(c=>c.id!==settings.matchTeam).id;
 // Upgrade the former automatic Samsung home assignment once; keep other park choices.
 if(settings.mochiParkRevision!==1){
  const home=NightTeams.get(settings.matchUserHome?settings.matchTeam:settings.matchOpponent);
  if(home?.id===NightCustomTeams.DEFAULT_ID&&settings.park===NightTeams.get('kbo-ss').park)settings.park=home.park;
  settings.mochiParkRevision=1;
 }
 // Upgrade the v291 Momonga home assignment once, preserving other selected parks.
 if(settings.momongaParkRevision!==2){
  const home=NightTeams.get(settings.matchUserHome?settings.matchTeam:settings.matchOpponent);
  if(home?.id===NightCustomTeams.YOSI_ID&&settings.park===NightTeams.get('npb-f').park)settings.park=home.park;
  if(home?.id===NightCustomTeams.MOMONGA_ID&&settings.park===NightTeams.get('npb-g').park)settings.park=home.park;
  settings.momongaParkRevision=2;
 }
 if(!settings.matchLineups||typeof settings.matchLineups!=='object'||Array.isArray(settings.matchLineups))settings.matchLineups={};
 if(settings.openingLineupRevision!==2026){
  const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((id,i)=>id===b[i]);
  for(const club of NightTeams.matchTeams||[]){if(!club.openingLineup)continue;const old=club.previousStartingOrder;const cfg=settings.matchLineups[club.id];if(cfg&&same(cfg.order,old)){cfg.order=club.startingOrder.slice();cfg.fielding={...club.startingFielding};if(cfg.pitcher===0)cfg.pitcher=NightPlayers.defaultPitcherIndex(club);}if(club.id==='owls'&&same(settings.order,old)){settings.order=club.startingOrder.slice();if(settings.pitcher===0)settings.pitcher=NightPlayers.defaultPitcherIndex(club);}}
  settings.openingLineupRevision=2026;
 }
 // Replace only stale pitcher-at-bat placeholders in saved starting orders.
 for(const club of NightTeams.matchTeams||[]){const cfg=settings.matchLineups[club.id];if(!cfg||!Array.isArray(cfg.order))continue;
  const old=cfg.order.find(id=>club.batters.some(p=>p.id===id&&p.openingPitcherBatter));if(!old)continue;
  const best=club.batters.filter(p=>!cfg.order.includes(p.id)&&!p.openingPitcherBatter&&p.pos!=='P').sort((a,b)=>NightSquad.overall(b)-NightSquad.overall(a))[0];if(!best)continue;
  cfg.order=cfg.order.map(id=>id===old?best.id:id);for(const pos of Object.keys(cfg.fielding||{}))if(cfg.fielding[pos]===old)cfg.fielding[pos]=best.id;
 }
 settings.pennantGamesPerOpponent=Number.isInteger(settings.pennantGamesPerOpponent)?Math.max(1,Math.min(10,settings.pennantGamesPerOpponent)):4;
 settings.customDifficulty={bat:0,pitch:0,field:0,run:0,...(settings.customDifficulty&&typeof settings.customDifficulty==='object'?settings.customDifficulty:{})};
 for(const k of ['bat','pitch','field','run'])settings.customDifficulty[k]=Math.max(-10,Math.min(10,Math.round(Number(settings.customDifficulty[k])||0)));
 globalThis.NightGameCustomDifficulty=settings.customDifficulty;
 if(!records.achievements||typeof records.achievements!=='object')records.achievements={};
 records.winStreak??=0;records.bestStreak??=0;
 settings.soundVolume=Math.max(0,Math.min(100,Number.isFinite(Number(settings.soundVolume))?Number(settings.soundVolume):78));
 if(!NightGame.crowdOptions.includes(settings.crowdAttendance))settings.crowdAttendance='full';
 if(!['auto','clear','cloudy','rain'].includes(settings.matchWeather))settings.matchWeather='auto';
 settings.crowdVolume=Math.max(0,Math.min(100,Number.isFinite(Number(settings.crowdVolume))?Number(settings.crowdVolume):50));
 settings.stadiumDJVolume=Math.max(0,Math.min(100,Number.isFinite(Number(settings.stadiumDJVolume))?Number(settings.stadiumDJVolume):90));
 settings.characterVoice=settings.characterVoice!==false;settings.characterVoiceVolume=Math.max(0,Math.min(100,Number.isFinite(Number(settings.characterVoiceVolume))?Number(settings.characterVoiceVolume):80));
 settings.music=musicSettings(settings.music);
 for(const name of ['hudScale','controlsScale'])settings[name]=Math.max(75,Math.min(120,Number(settings[name])||100));
 settings.gameLighting=gameLightingMode(settings.gameLighting);
 // v109: manual baserunning becomes the default. Settings saved by older
 // versions always contain manualRunning (the whole object is persisted),
 // so a stored false cannot be told apart from the old default; choices
 // made through the running controls record runningModeChosen instead.
 // Without that marker, treat the stored value as the old default and
 // migrate to manual once. The marker is set here so the migration runs
 // only once, and any later explicit choice (including auto) is kept.
 if(!settings.runningModeChosen){settings.manualRunning=true;settings.runningModeChosen=true;}
 settings.language=setLanguage(settings.language);
 window.nightSettings=settings;
 // v120: saved uniform colour overrides recolour the shared club objects.
 let uniformOverrides=NightUniforms.load(),uniformClub='owls',uniformSide='home',uniformRole='pitcher',uniformAngle=0,uniformDraft=null,uniformPreview=null,uniformFrame=0;
 const allClubs=()=>[...NightTeams.all,...(NightTeams.npb||[]),...(NightTeams.kbo||[]),...(NightTeams.custom||[])];
 function applyUniforms(){NightUniforms.apply(allClubs(),uniformOverrides);}
 applyUniforms();
 const stadiumAudio=new NightAudio(),songVault=new SongVault(),ballparkMusic=new BallparkMusic(stadiumAudio,songVault);
 globalThis.NightParkEvents?.configure({music:ballparkMusic,vault:songVault,presets:PRESETS,unlock:unlockAudio,getSettings:()=>settings});
 const jpDesk=new JapaneseDesk(stadiumAudio,settings);
 const review=new PlayReview({lighting:g=>renderer.replayLighting?.(g)});
 let derbyWatch=null,derbyFxTimer=0,derbyCountdown=-1;
 let game=null,screen='home',modalKind='',saved=false,pendingSpectate=false,pendingUmpire=false,pendingTimeAttack=false,pendingSurvival=false,pendingDraft=false,pendingConquest=false,conquestCtx=null,conquestUser=null,draftState=null,draftFilter='ALL',draftOrigin=new Map(),lastMode='match',lastFocus=null,toastTimer;
 function makeRenderer(id,hero=false){try{return new StadiumRenderer($(id),hero);}catch(e){console.error('3D stadium initialization failed',e);const el=$(id),replacement=el.cloneNode(true);el.parentElement.querySelector('.stadium-hud')?.remove();replacement.dataset.graphics='flat-compat';el.replaceWith(replacement);return new NightRenderer(replacement,hero);}}
 const renderer=makeRenderer('game-canvas');
 const absReview=new AbsReview($('abs-canvas'));
 const reduceAbsMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function applyLocalDisplay(g=game,initial=false){
  const reduce=settings.reduceMotion||reduceAbsMotion.matches;
  $('app').classList.toggle('reduce-motion',reduce);
  renderer.setGraphicsQuality?.(settings.graphicsQuality);renderer.reducedMotion=reduce;
  if(g){
   g.graphicsQuality=settings.graphicsQuality;g.reduceMotion=reduce;
   // Presentation length is local-only; online peers retain their shared clock.
   if(initial)g.presentationMode=g.qualityMatch&&!g.onlineGame&&!g.mirror?settings.presentationMode:'full';
  }
  window.dispatchEvent(new CustomEvent('nightball-display-policy',{detail:{reduceMotion:reduce}}));
 }
 reduceAbsMotion.addEventListener?.('change',()=>applyLocalDisplay());
 applyLocalDisplay(null);
 function applyHUDSizes(){
  $('app').style.setProperty('--hud-scale',settings.hudScale/100);
  $('app').style.setProperty('--control-scale',settings.controlsScale/100);
 }
 applyHUDSizes();
 document.addEventListener('error',e=>{const img=e.target;if(img?.tagName==='IMG'&&img.dataset.fallbackSrc){const fallback=img.dataset.fallbackSrc;delete img.dataset.fallbackSrc;if(img.getAttribute('src')!==fallback)img.src=fallback;}},true);
 const portrait=new DugoutPortrait(UniformPreview);
 let previewKit=null,scoutClub=null,scoutMode=false;
 function renderMenuClubs(){
  refreshDugout();
  const clubs=NightTeams.all,key=clubs.map(c=>c.id).join('/');
  if($('menu-club-logos').dataset.clubs!==key){$('menu-club-logos').dataset.clubs=key;$('menu-club-logos').innerHTML=clubs.map(c=>`<img src="${c.logo?.endsWith('monkeys.png')?'./assets/clubs/monkeys-thumb-v383.webp':c.logo}" data-fallback-src="${c.logo}" alt="" width="32" height="32" loading="eager">`).join('');}
 }
 function save(){try{localStorage.setItem('nightball.settings',JSON.stringify(settings));localStorage.setItem('nightball.records',JSON.stringify(records));}catch{}renderMenuClubs();updateSound();}
 function updateSound(){$('sound').innerHTML=svg(settings.sound?'sound':'mute');$('sound').setAttribute('aria-label',settings.sound?'サウンドをオフ':'サウンドをオン');$('sound').setAttribute('aria-pressed',String(settings.sound));syncAudio();}
 function syncAudio(){
  const enabled=settings.sound&&!document.hidden,playing=screen==='game'&&game&&game.phase!=='ended';
  const active=!!playing&&!game.startBlocked&&(!game.paused||derbyWatch||game.onlineDerby&&online?.derbySpectator)&&$('modal').hidden;
  const view=derbyWatch?.game||(game?.onlineDerby?online?.derbySpectator:null)||game;
  if(screen!=='game')stadiumAudio.stopStrikeoutMusic();
  if(view&&active)stadiumAudio.setAtmosphere(NightGame.stadiumAtmosphere(view));
  syncRainAudio(view,enabled&&active);
  stadiumAudio.update({enabled,active,fullMatch:!!view?.regularPlay&&!!playing&&!view.spectate&&!view.fastForward&&!view.replayView&&!review.playback,rain:view?.weather==='rain',volume:settings.soundVolume,crowd:settings.crowdVolume,cues:!!settings.audioCues,park:view?.park?.theme||NightPlayers.parks.find(p=>p.id===settings.park)?.theme||'night',parkId:view?.park?.id||settings.park,umpireId:view?.umpireId});
  const results=screen==='game'&&game?.phase==='ended'&&['result','career-result'].includes(modalKind);
  if(!enabled||(!settings.stadiumDJ&&!settings.tts))stopDJ();
  ballparkMusic.awaitingReplay=!!playing&&!!playFeedback.pendingReplay&&!review.playback;
  jpDesk.sync(screen==='game'?game:null,!!review.playback,active,results,modalKind==='settings',djSpeaking());
  const replay=!!review.playback||!!playing&&(playFeedback.pendingReplay||online?.sync?.lock?.kind==='replay');
  ballparkMusic.update(playing||results||replay?view:null,settings.music,enabled,active||results,settings.characterVoice,settings.characterVoiceVolume,{replay,announcing:djSpeaking()||jpDesk.speaking,menu:screen==='home'&&!$('home').hidden&&$('modal').hidden&&!document.hidden});
  globalThis.NightParkEvents?.sync(playing?view:null,{enabled,active,replay:!!review.playback||online?.sync?.lock?.kind==='replay'});
 }
 function playCharacterVoice(view,data){
  if(!view||!settings.characterVoice||!settings.characterVoiceVolume||review.playback)return;
  syncAudio();
  if(ballparkMusic.game!==view||!ballparkMusic.enabled||!ballparkMusic.pageActive||!Object.hasOwn(CHARACTER_SOUNDS,data?.clubId))return;
  const source=view.characterClub(data.side,data.playerId?{id:data.playerId}:undefined);if(source?.id!==data.clubId)return;
  // PA and character audio can coexist without interrupting each other.
  ballparkMusic.characterVoice(view,data);
 }
 function unlockAudio(){stadiumAudio.unlock();if((settings.stadiumDJ||settings.tts)&&settings.sound)djLoadAssets();syncAudio();}
 window.addEventListener('nightball-momonga-menu-voice',e=>{if(screen==='home'&&!$('home').hidden&&$('modal').hidden){unlockAudio();ballparkMusic.menuCharacterVoice(e.detail);}});
 window.addEventListener('nightball-momonga-menu-stop',()=>{if(ballparkMusic.menuActive)ballparkMusic.clearCharacterVoice();});
 function sound(name,wire){
   if(review.playback&&name!=='tap')return;
   syncAudio();const view=derbyWatch?.game||(game?.onlineDerby?online?.derbySpectator:null)||game;
   if(name==='strikeout-cancel'){stadiumAudio.stopStrikeoutMusic();return;}
   if((name==='strikeout-music'||name==='foul-ball-warning')&&(!view||view.fastForward||view.spectate||view.replayView||review.playback))return;
   if(view)stadiumAudio.setAtmosphere(NightGame.stadiumAtmosphere(view));
   const F=NightPlayFeel,detail=wire?F.sanitize(wire):F.detail(view,name);
   const located=stadiumAudio.spatialDetail(name,detail,view,renderer.camera);
   stadiumAudio.play(name,located);
   if(!view||view.fastForward||view.spectate||view.replayView||review.playback)return;
   const own=detail.side===view.userSide;
   if(name==='homer'&&own)vibrate([30,30,60]);
   else if((name==='hit'||name==='perfect')&&own)vibrate(F.contactSound(detail).vibration);
   else if((name==='great'||name==='catch')&&!own)vibrate(name==='great'?[18,20,22]:11);
   else if(name==='pitch'&&!own&&view.phase==='pitch'&&!view.derby&&!view.pitch?.releaseGrade)vibrate(7);
 }
 function vibrate(v){if(settings.vibration&&navigator.vibrate)try{navigator.vibrate(v);}catch{}}
 function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').classList.remove('show');$('toast').textContent='';},2500);}
 // Loading progress (v169, checker item loading-progress-display): one shared
 // overlay for waits that used to look like a freeze — match-start preparation
 // (indeterminate, set by activateGame) and the on-demand Tokyo Dome download
 // (real byte progress, reported by tokyo-nightball.js through
 // 'nightball-loading' events). The overlay appears only when a wait outlasts
 // a 250ms grace period, so fast cached loads never flash it, and while it is
 // up it blocks taps so a waiting user cannot double-fire a start button.
 const loadingState={prep:false,asset:null,shown:false,timer:0};
 let matchReady=null;
 function currentLoading(){
  const b=matchReady;
  if(b&&!b.started&&screen==='game'&&modalKind!=='online-gone'){
   if(b.error)return {label:'球場を読み込めませんでした',fraction:null};
   if(b.local)return {label:'相手の準備を待っています',fraction:1};
   return loadingState.asset||{label:'球場・選手を準備しています',fraction:null};
  }
  return screen==='game'?null:loadingState.asset;
 }
 function paintLoading(){
  const el=$('loading-overlay');if(!el)return;
  const active=currentLoading();
  if(!active){if(loadingState.shown){el.hidden=true;loadingState.shown=false;}return;}
  el.hidden=false;loadingState.shown=true;$('loading-label').textContent=active.label||'読み込んでいます';const f=active.fraction,bar=$('loading-bar');bar.style.width=f==null?'40%':Math.max(2,Math.round(f*100))+'%';bar.classList.toggle('indeterminate',f==null);$('loading-pct').textContent=f==null?'':Math.round(f*100)+'%';
  const b=matchReady,waiting=screen==='game'&&b&&!b.started;
  $('loading-retry').hidden=!waiting||!b.error;$('loading-exit').hidden=!waiting;
  const peers=$('loading-players');peers.hidden=!waiting||!b.role;
  if(!peers.hidden)peers.innerHTML='<span>あなた <b>'+(b.error?'再試行':b.local?'準備完了':'読み込み中')+'</b></span><span>相手 <b>'+(b.peer?'準備完了':'準備中')+'</b></span>';
 
 }
 function renderLoading(){
  const el=$('loading-overlay');if(!el)return;
  if(!currentLoading()){clearTimeout(loadingState.timer);loadingState.timer=0;if(loadingState.shown){el.hidden=true;loadingState.shown=false;}return;}
  if(loadingState.shown){paintLoading();return;}
  // The grace timer is armed once per wait, never re-armed by progress
  // updates (they arrive faster than the grace period during a download).
  if(!loadingState.timer)loadingState.timer=setTimeout(()=>{loadingState.timer=0;paintLoading();},250);
 }
 function releasePreparation(b){
  if(matchReady!==b)return;
  game.startBlocked=false;loadingState.prep=false;loadingState.asset=null;
  if(game.onlineDerby)for(const g of online.derbyGames||[])g.startBlocked=false;
  renderLoading();updateUI();
 }
 function receivePreparation(m){
  const b=matchReady;if(!b||screen!=='game'||m.id!==b.id)return;
  if(b.receive(m))releasePreparation(b);
  renderLoading();
 }
 function tickPreparation(now){
  const b=matchReady;if(!b||b.started)return;
  if(b.role){
   if(online?.session?.open&&modalKind!=='online-gone'&&now-(b.sentAt||0)>500){b.sentAt=now;online.session.send(b.packet());}
   if(!online?.session?.open||online?.sync?.disconnected||online?.sync?.recovering)return;
  }
  if(b.advance(m=>online?.session?.send(m)))releasePreparation(b);
 }
 // Pack 07: no exterior fetch on the title, during park selection, or in
 // Canvas/fast mode. Fetch races the existing work but never joins its barrier.
 let exteriorShot=null;
 function closeExterior(){
  const shot=exteriorShot;if(!shot)return;
  exteriorShot=null;shot.stop.abort();shot.asset?.close();delete renderer.canvas.dataset.exterior;
 }
 function startExterior(g){
  closeExterior();
  try{
   if(!renderer.gl?.isWebGLRenderer||typeof createImageBitmap!=='function')return;
   const cut=globalThis.NightIntro?.exterior?.(g);if(!cut)return;
   const lite=settings.graphicsQuality==='low'||settings.reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
   const night=settings.gameLighting==='auto'?!(g.park.daylight||['sky','brick','toyama','taoyuan'].includes(g.park.theme||g.park.id)):settings.gameLighting==='night';
   const shot=exteriorShot={...cut,g,lite,stop:new AbortController()};
   // Start the selected asset before large interior downloads, independently
   // of module evaluation. Only this optional pair is joined, never game prep.
   const key=cut.id+(lite?(night?'-night.webp':'-day.webp'):'.glb');
   const media=fetch('./assets/pack-exterior-07/'+key,{signal:shot.stop.signal}).then(r=>{
    if(!r.ok)throw Error('Exterior unavailable');
    return lite?r.blob():r.arrayBuffer();
   });
   Promise.all([import('./pack-exterior-view.js?v=394'),media]).then(async ([api,data])=>{
    if(shot!==exteriorShot)return;
    const asset=await api.requestExterior(cut.id,night,lite,shot.stop.signal,data);
    if(shot!==exteriorShot){asset.close();return;}
    shot.api=api;shot.asset=asset;
   }).catch(()=>{if(shot===exteriorShot)closeExterior();});
  }catch{closeExterior();}
 }
 function drawExteriorIfReady(g){
  const s=exteriorShot;if(!s)return false;
  // Lock once, on the first prepared image. Never cut back out from inside.
  if(s.g!==g||!s.asset||!g.broadcastIntro||g.phaseTime>=s.end||g.park.id!==s.id||g.half!=='top'){closeExterior();return false;}
  try{
   s.api.drawExterior(renderer,s.asset,s.view,s.lite?.5:Math.min(1,g.phaseTime/s.end));
   renderer.canvas.dataset.exterior=s.lite?'still':s.view;
   return true;
  }catch{closeExterior();return false;}
 }
 async function prepareGame(b,g,retry=false){
  startExterior(g);
  b.error=false;b.local=false;loadingState.prep=true;loadingState.asset=null;renderLoading();
  try{
   await Promise.all([renderer.prepareMatch?.(g,retry),djPrepare(g)]);
   if(matchReady!==b||game!==g||screen!=='game')return;
   renderer.render(g,g.time);
   drawExteriorIfReady(g);
   // A rendered frame with all required assets, then a paint opportunity.
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(matchReady!==b||game!==g||screen!=='game')return;
   b.ready();globalThis.NightPerformance?.mark('match-ready');renderLoading();tickPreparation(performance.now());
  }catch(error){if(matchReady!==b)return;closeExterior();console.warn('Match preparation',error);b.fail();loadingState.asset=null;renderLoading();}
 }
 function beginGamePreparation(){
  globalThis.NightPerformance?.mark('match-preparation');
  const g=game,role=g.onlineGame?online?.role:null,id=role?(g.onlineDerby?online.derbyConfig.contestId:online.conditionSeed):null;
  const b=matchReady=new NightMatchReady(id,role);g.startBlocked=true;g.touch=null;
  if(g.onlineDerby)for(const x of online.derbyGames||[])x.startBlocked=true;
  prepareGame(b,g);
 }
 document.getElementById('loading-retry').addEventListener('click',()=>{if(matchReady?.error&&game)prepareGame(matchReady,game,true);});
 document.getElementById('loading-exit').addEventListener('click',()=>{home();});
  window.addEventListener('nightball-loading',e=>{const d=e.detail||{};loadingState.asset=(d.phase==='done'||d.phase==='error')?null:{label:d.label,fraction:d.fraction};renderLoading();});
 // Tab swipe navigation (v171, checker item tab-swipe-navigation): on tabbed
 // screens a decisive horizontal swipe moves to the adjacent tab, exactly as
 // if that tab had been tapped. Swipes starting on form controls or the game
 // canvas never trigger it, vertical-dominant and slow drags are ignored,
 // and the ends of the tab row do not wrap.
 function attachTabSwipe(el,buttonsSel){
  if(!el||el.dataset.swipeBound)return;el.dataset.swipeBound='1';
  let sx=0,sy=0,st=0,tracking=false;
  el.addEventListener('touchstart',e=>{
   if(e.touches.length!==1||e.target.closest('input,textarea,select,canvas,[data-no-swipe]')){tracking=false;return;}
   const t=e.touches[0];sx=t.clientX;sy=t.clientY;st=Date.now();tracking=true;
  },{passive:true});
  el.addEventListener('touchend',e=>{
   if(!tracking)return;tracking=false;
   const t=e.changedTouches[0];if(!t)return;
   const dx=t.clientX-sx,dy=t.clientY-sy;
   if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.6||Date.now()-st>700)return;
   const buttons=[...el.querySelectorAll(buttonsSel)];
   if(buttons.length<2)return;
   const cur=buttons.findIndex(b=>b.getAttribute('aria-current')==='page'||b.getAttribute('aria-pressed')==='true');
   if(cur<0)return;
   const next=cur+(dx<0?1:-1);
   if(next<0||next>=buttons.length)return;
   buttons[next].click();
  },{passive:true});
 }
 attachTabSwipe($('career'),'.career-tabs [data-tab]');
 attachTabSwipe($('pennant'),'.pennant-league-options [data-pennant-league]');
 // Screen history (v174, checker item back-navigation-consistency; the
 // match-ending part was pre-fixed in v167): top-level screens record
 // themselves in a stack mirrored into the browser history, so the
 // device/browser Back button closes an open modal first and then walks
 // back to the previous screen instead of leaving the app mid-flow.
 // Home is the root. In-app transitions push one history entry; when the
 // navigation is itself caused by a Back press (navPop), the stack is
 // updated without pushing. Match screens keep their own stronger
 // double-entry guard from v167 and stay out of this stack.
 let screenStack=['home'],navPop=false;
 // The bottom navigation is shared by the home and four real page views.
 // Reuse the content element so existing delegated controls and IDs survive.
 let utilityTab='',utilityHomeScroll=0;
 const utilityKinds=Object.freeze({'directory-teams':'players','directory-roster':'players','directory-player':'players',records:'records',trophies:'trophies',settings:'settings','record-room':'records',totals:'records'});
 const utilityRoots=new Set(['directory-teams','records','trophies','settings']);
 function selectUtilityNav(tab){
  const ids={home:'menu-home',players:'clubhouse',records:'records',trophies:'menu-trophies',settings:'menu-settings'};
  Object.entries(ids).forEach(([k,id])=>{if(k===tab)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');});
 }
 function leaveUtilityPage(){
  if(!utilityTab)return false;
  const page=$('utility-page'),content=$('modal-content'),backdrop=$('modal');
  utilityTab='';modalKind='';ballparkMusic.stop('preview');
  backdrop.append(content);
  content.classList.remove('utility-content');content.setAttribute('role','dialog');content.setAttribute('aria-modal','true');
  $('utility-nav-home').append($('utility-nav'));
  page.hidden=true;$('home').hidden=false;selectUtilityNav('home');
  document.body.style.overflow=page.dataset.previousOverflow||'';
  restorePageScroll(utilityHomeScroll);
  return true;
 }
 function utilityBack(){
  if(modalKind==='directory-player'){directoryRoster(directoryClub,directoryRosterScroll);return;}
  if(modalKind==='directory-roster'){directoryTeams();return;}
  if(['record-room','totals'].includes(modalKind)){recordModal();return;}
  leaveUtilityPage();
 }
 function utilityPage(html,kind){
  const tab=utilityKinds[kind],page=$('utility-page'),content=$('modal-content'),backdrop=$('modal');
  if(!utilityTab){
   if(!backdrop.hidden)closeModal(false);
   utilityHomeScroll=window.scrollY;
   page.dataset.previousOverflow=document.body.style.overflow;
   $('utility-page-body').append(content);$('utility-page-nav').append($('utility-nav'));
   $('home').hidden=true;page.hidden=false;backdrop.hidden=true;
   document.body.style.overflow='hidden';window.scrollTo(0,0);
  }
  const same=utilityTab===tab&&modalKind===kind,scroll=same?content.scrollTop:0;
  const openDetails=same?new Set([...content.querySelectorAll('details[data-ui-section][open]')].map(d=>d.dataset.uiSection)):new Set();
  utilityTab=tab;modalKind=kind;selectUtilityNav(tab);
  content.getAnimations?.().forEach(a=>a.cancel());
  content.classList.remove('preflight');backdrop.classList.remove('preflight-backdrop');
  content.classList.add('utility-content');content.dataset.kind=kind;
  content.setAttribute('role','region');content.removeAttribute('aria-modal');
  content.innerHTML=html;
  if(same)content.querySelectorAll('details[data-ui-section]').forEach(d=>d.open=openDetails.has(d.dataset.uiSection));
  const root=utilityRoots.has(kind);
  const close=content.querySelector('.modal-top .close-button');
  if(close){
   if(root)close.remove();
   else{close.textContent='‹';close.setAttribute('aria-label','戻る');}
  }
  if(root)content.querySelectorAll(':scope > button[data-action="close"]').forEach(b=>b.remove());
  content.scrollTop=scroll;
 }
 function utilityDestination(kind){
  return screen==='home'&&!!utilityKinds[kind]&&(kind!=='record-room'&&kind!=='totals'||utilityTab==='records');
 }
 const screenScrollPositions=new Map();
 const pregameScrollPositions=new Map();
 const pregameKinds=new Set(['setup','match-teams','park-picker','match-pitchers','match-options','match-presets','lineup','match-presentation']);
 let scrollView='home',modalScrollOrigin=null;
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 function changeScreen(next,view=next){
  const y=window.scrollY;
  if(screen===next&&scrollView===view)return y;
  if(screen==='game'&&next!=='game')renderer.releaseVenueSigns?.();
  if(screen!=='game')screenScrollPositions.set(scrollView,y);
  if(next!=='game'){$('variety-window').hidden=true;$('variety-bar').hidden=true;$('variety-fx').hidden=true;$('variety-deal').hidden=true;varietyExpanded=null;matchReady=null;loadingState.prep=false;loadingState.asset=null;renderLoading();$('board-extension-overlay').hidden=true;stopDJ();renderMatchIntro(null);renderLiveCut(null);hideImpact();}
  screen=next;scrollView=view;document.documentElement.classList.toggle('nightball-playing',next==='game');
  return screenScrollPositions.get(view)??0;
 }
 function restorePageScroll(y){
  if(window.scrollY!==y)window.scrollTo(0,y);
 }
 function trackScreen(next){
  if(screenStack[screenStack.length-1]===next)return;
  screenStack.push(next);
  if(!navPop)try{history.pushState({nightball:'screen',screen:next},'',location.href);}catch{}
 }
 function trackHome(){screenStack=['home'];}
 function backToPreviousScreen(){
  const ability=$('lineup-ability');
  if(ability?.open){ability.close();try{history.pushState({nightball:'screen',screen},'',location.href)}catch{}return;}
  if(utilityTab){utilityBack();try{history.pushState({nightball:'screen',screen:'home'},'',location.href);}catch{}return;}
  navPop=true;
  try{
   if(modalKind){if(returnFromEditModal()){try{history.pushState({nightball:'screen',screen},'',location.href);}catch{}return;}if(['online-teams','online-park','online-pitchers','online-options','derby-online-player'].includes(modalKind)||(modalKind==='lineup'&&lineupContext==='online')){if(lineupContext==='online'&&modalKind==='lineup')saveLineup('online');onlineModal();}else if(modalKind==='online'&&online){onlineCleanup();closeModal(false);}else if(['match-teams','park-picker','match-pitchers','match-options','match-presets','match-presentation'].includes(modalKind)||(modalKind==='lineup'&&lineupContext==='match')||(modalKind==='roster'&&pregameRoster))setupMatch();else if(modalKind==='derby-player')setupDerby();else if(modalKind==='directory-player')directoryRoster(directoryClub,directoryRosterScroll);else if(modalKind==='directory-roster')directoryTeams();else closeModal(false);try{history.pushState({nightball:'screen',screen},'',location.href);}catch{}return;}
   if(screen==='home')return;
   if(leagueEditorFromHub&&screen==='pennant'&&scrollView==='pennant-editor'){returnToEditLeagues();return;}
   screenStack.pop();
   const prev=screenStack[screenStack.length-1]||'home';
   if(prev==='pennant')leagueDashboard();
   else if(prev==='career')worldDashboard();
   else if(prev==='apbc-cup')apbcDashboard();
   else home();
  }finally{navPop=false;}
 }
 function modal(html,kind){
  $('modal').removeAttribute('data-bbg-presentation');
  globalThis.NightInputTiming?.reset(game,'modal');
  if(modalKind==='custom-team')disposeCustomTeamPreview();
  renderPitchDirections.controller?.dismiss();
  if(utilityDestination(kind)){utilityPage(html,kind);return;}
  if(utilityTab)leaveUtilityPage();
  const backdrop=$('modal'),content=$('modal-content');
  if(modalKind==='stadium-editor')disposeStadiumPreview();
  if(modalKind==='lineup-preview')disposeLineupPreview();
  if(modalKind==='vision-preview'){closeVisionPreview?.();closeVisionPreview=null;}
  if(modalKind==='uniform'&&kind!=='uniform'){disposeUniformPreview();uniformDraft=null;}
  const same=!backdrop.hidden&&modalKind===kind;
  const scroller=content.querySelector('.pf-body')||content;
  if(pregameKinds.has(modalKind))pregameScrollPositions.set(modalKind,scroller.scrollTop);
  const scroll=same?scroller.scrollTop:pregameKinds.has(kind)&&pregameKinds.has(modalKind)?pregameScrollPositions.get(kind)||0:0;
  const openDetails=same?new Set([...content.querySelectorAll('details[data-ui-section][open]')].map(d=>d.dataset.uiSection)):new Set();
  if(backdrop.hidden){
   lastFocus=document.activeElement;
   modalScrollOrigin={screen,y:window.scrollY,overflow:document.body.style.overflow};
  }
  if(game?.phase!=='ended')stadiumAudio.stopEffects();
  if(kind!=='music-settings')ballparkMusic.stop('preview');
  modalKind=kind;content.dataset.kind=kind;
  // Never leave a transform animation attached to the fixed-size pregame shell.
  if(!same)content.getAnimations?.().forEach(animation=>animation.cancel());
  content.innerHTML=html;
  content.classList.toggle('preflight',!!content.querySelector(':scope > .pf-header'));
  backdrop.classList.toggle('preflight-backdrop',content.classList.contains('preflight'));
  if(same)content.querySelectorAll('details[data-ui-section]').forEach(d=>d.open=openDetails.has(d.dataset.uiSection));
  backdrop.hidden=false;document.body.style.overflow='hidden';
  if(!same&&!settings.reduceMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const body=content.querySelector('.pf-body');
   if(body)body.animate?.([{opacity:.65},{opacity:1}],{duration:140,easing:'ease-out'});
   else content.animate?.([{opacity:.55,transform:'translateY(10px) scale(.99)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:160,easing:'ease-out'});
  }
  (content.querySelector('.pf-body')||content).scrollTop=scroll;
  if(!same){
   const button=content.querySelector('button');
   if(button)setTimeout(()=>{if(!backdrop.hidden&&content.contains(button))button.focus({preventScroll:true});},30);
  }
 }
 let pregameRoster=false;
 function closeModal(resume=true){
  if(resume&&modalKind==='stadium-trial-result'&&stadiumTrial){leaveStadiumTrial();return;}
  if(utilityTab){if(resume)utilityBack();else leaveUtilityPage();return;}
  if(resume&&modalKind==='derby-draw'&&game?.derby){derbyRoundPreview(game);return;}
  if(resume&&returnFromEditModal())return;
  if(resume&&onlineMatchActive()){
   if(online.sync.disconnected||online.sync.recovering||modalKind==='online-gone')return;
   if(online.sync.lock){if(!onlineOwnsMenu())return;if(online.sync.subPending!=null){toast('交代内容を同期しています…');return;}closeModal(false);onlineFinishLocalLock();return;}
  }
  const previous=modalKind,backdrop=$('modal');
  if(previous==='online'){globalThis.NightCommunity?.unmount();if(!online)globalThis.NightCommunity?.leaveIfIdle();}
  if(previous==='online-name'&&!globalThis.NightCommunity?.hasName())derbyOnlineIntent=false;
  if(previous==='stadium-editor')disposeStadiumPreview();
  if(previous==='lineup-preview')disposeLineupPreview();
  if(previous==='vision-preview'){closeVisionPreview?.();closeVisionPreview=null;}
  if(previous==='custom-team')disposeCustomTeamPreview();
  if(previous==='uniform'){disposeUniformPreview();uniformDraft=null;}
  pregameRoster=false;
  ballparkMusic.stop('preview');modalKind='';
  if(!backdrop.hidden){
   const origin=modalScrollOrigin;
   backdrop.hidden=true;
   document.body.style.overflow=origin?.overflow??'';
   if(origin?.screen===screen)restorePageScroll(origin.y);
   modalScrollOrigin=null;
   lastFocus?.focus?.({preventScroll:true});lastFocus=null;
  }
  if(resume&&game&&screen==='game'&&game.phase!=='ended'&&(!game.onlineDerby||onlineDerbyMyTurn())&&!derbyWatch)game.paused=false;
  if(resume&&game&&screen==='game')updateUI();
  if(resume&&game?.phase==='career-ready')$('career-field-overlay').querySelector('button')?.focus({preventScroll:true});
  if(resume&&screen==='game'&&game?.phase==='ended'&&!['result','career-result'].includes(previous))finish(game);
 }
 const modalTitle=(en,ja,close=true)=>`<div class="modal-top"><h2 id="modal-title">${({'今夜の試合':'試合設定','親指の操作・ゲーム設定':'設定','押して、狙って、離す。':'遊び方','ひと休み。':'タイム','練習おつかれさま':'練習結果','選手・ベンチ':'選手データ'})[ja]||ja}</h2>${close?'<button class="close-button" data-action="close" aria-label="閉じる">×</button>':''}</div>`;
 // Keep the legacy CPBL save key and one independent season for each league.
 const pennantLeagues={...NightPennant.leagues};
 try{if(localStorage.getItem('nightball.pennant.npb'))pennantLeagues.npb='旧NPB';}catch{}
 try{for(const d of NightLeague.list())pennantLeagues[d.id]=d.name;}catch{}
 let selectedLeague=Object.hasOwn(pennantLeagues,settings.pennantLeague)?settings.pennantLeague:'cpbl';
 let league,selectedClub,selectedGamesPerOpponent,leagueSaveWarned=false,leagueSlot=1;
 // v136 pennant save slots: 3 slots per league. Slot 1 is the legacy key
 // itself (see NightPennantSlots in pennant.js), so existing saves carry
 // over untouched; slots 2/3 live under new <base>.slot<N> keys.
 const leagueSaveKey=(id,slot=leagueSlot)=>NightPennantSlots.key(id,slot);
 function resetLeaguePicker(){
  selectedClub=league?.clubId||NightPennant.clubsFor(selectedLeague)[0].id;
  selectedGamesPerOpponent=Math.max(1,Math.min(10,league?.gamesPerOpponent||settings.pennantGamesPerOpponent||1));
  const def=NightLeague.get(selectedLeague);
  if(def){selectedGamesPerOpponent=def.gamesPerOpponent;if(!def.clubIds.includes(selectedClub))selectedClub=def.clubIds[0];}
 }
 function loadLeague(id,slot){
  league=null;leagueSaveWarned=false;NightPennantHub.initPicker();
  leagueSlot=slot===undefined?NightPennantSlots.getActive(localStorage,id):NightPennantSlots.setActive(localStorage,id,slot);
  try{
   const restored=NightPennantSlots.restore(localStorage,id,leagueSlot);
   if(restored)league=restored;
   if(league){league.managed=true;NightPennant.injuryRate=settings.injuries||'normal';}
  }catch{}
  resetLeaguePicker();
 }
 loadLeague(selectedLeague);
 function saveLeague(){
  if(!league)return false;
  NightPennant.injuryRate=settings.injuries||'normal';
  let ok=false;
  try{ok=NightPennantSlots.write(localStorage,league.leagueId,leagueSlot,league);}catch{}
  if(!ok&&!leagueSaveWarned)toast('保存できません。前回のセーブを保持しています。空き容量を確認してください。');
  leagueSaveWarned=!ok;
  return !!ok;
 }
 function slotListHTML(){
  const slots=NightPennantSlots.list(localStorage,selectedLeague);
  const fmt=t=>{if(!t)return '';const d=new Date(t);return Number.isNaN(d.getTime())?'':`${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;};
  return `<h2 class="arcade-section-title">セーブスロット（リーグごとに3つ）</h2><div class="pennant-slot-list">${slots.map(s=>`<div class="pennant-slot-row ${s.slot===leagueSlot?'selected':''}"><button data-pennant-slot="${s.slot}" aria-pressed="${s.slot===leagueSlot}"><b>スロット${s.slot}</b><span>${s.exists?(s.valid?`${s.clubShort||s.clubId||''} · ${s.season||1}年目 · ${s.played} / ${s.totalGamesAll??s.totalGames} 試合${s.savedAt?` · 最終保存 ${fmt(s.savedAt)}`:''}`:'読み込めないデータ'):'空き'}</span></button>${s.exists?`<button class="league-inline-button" data-slot-delete="${s.slot}">削除</button>`:''}</div>`).join('')}</div><p class="league-footnote">スロット1は従来のセーブそのものです。開始すると選択中のスロット（スロット${leagueSlot}）に保存されます。</p>`;
 }
 const leagueTabs=()=>`<div class="pennant-league-options" role="group" aria-label="ペナントのリーグ">${Object.entries(pennantLeagues).map(([id,label])=>`<button data-pennant-league="${id}" aria-pressed="${id===selectedLeague}">${label}</button>`).join('')}</div>`;
 function matchClub(id){return NightDream.get(id)||NightTeams.get(id);}
 const clubBadge=(id,small=false)=>{
  const c=NightCareerLife.foreignClub(id)||matchClub(id);
  return `<span class="club-badge ${small?'small':''}" style="--club:${c.color};--accent:${c.accent}" aria-hidden="true">${c.logo?`<img src="${c.logo}" alt="">`:`<b class="career-foreign-mark">${c.scoreMark}</b>`}</span>`;
 };
 function showLeagueScreen(view){
  trackScreen('pennant');closeModal(false);
  const y=changeScreen('pennant',view);
  $('career').hidden=true;$('apbc-cup').hidden=true;$('home').hidden=true;$('game').hidden=true;$('pennant').hidden=false;
  $('pause').hidden=true;$('sub').hidden=true;$('settings').hidden=false;
  history.replaceState({nightball:'pennant'},'',location.href);
  return y;
 }
 function unreadableSlot(){
  try{const s=NightPennantSlots.list(localStorage,selectedLeague).find(v=>v.slot===leagueSlot);return !s||s.exists&&!s.valid;}
  catch{return true;}
 }
 function leaguePicker(){
  const y=showLeagueScreen('pennant-picker');
  $('pennant').innerHTML=NightPennantHub.picker({id:selectedLeague,club:selectedClub,count:selectedGamesPerOpponent,slot:leagueSlot,
   badge:clubBadge,slots:slotListHTML(),leagueTabs:leagueTabs(),previous:league,invalid:unreadableSlot()});
  restorePageScroll(y);
 }
 let leagueDraft=null;
 function captureLeagueDraftName(){const input=$('league-name-input');if(input&&leagueDraft)leagueDraft.name=input.value;}
 function leagueEditor(def,fromHub=false){
  leagueEditorFromHub=fromHub;
  leagueDraft=def?{...def,clubIds:[...def.clubIds]}:{name:'',clubIds:NightTeams.all.map(c=>c.id),gamesPerOpponent:4,dh:true,playoffs:true};
  renderLeagueEditor();
 }
 function renderLeagueEditor(){
  const y=showLeagueScreen('pennant-editor');
  const d=leagueDraft,v=NightLeague.validate({id:d.id||'custom-draft',name:d.name,clubIds:d.clubIds,gamesPerOpponent:d.gamesPerOpponent,dh:d.dh,playoffs:d.playoffs}),n=d.clubIds.length;
  const groups=[['CPBL',NightTeams.all],['NPB',NightTeams.npb||[]],['KBO',NightTeams.kbo||[]],...(NightTeams.custom?.length?[['カスタム',NightTeams.custom]]:[])];
  $('pennant').innerHTML=`<div class="league-heading"><button class="text-button" data-league-action="picker">◀ 戻る</button><h1>カスタムリーグ${d.id?'編集':'作成'}</h1></div><p class="league-footnote">既存リーグの球団プールから参加球団を選びます。球団数は偶数（${NightPennant.CUSTOM_MIN_CLUBS}球団以上）で指定してください。奇数だと毎節1球団が試合のない節になってしまうため作成できません。</p><div class="setup-section"><label for="league-name-input">リーグ名</label><input id="league-name-input" class="field-select league-name-input" type="text" maxlength="24" value="${String(d.name||'').replace(/"/g,'&quot;')}" placeholder="リーグ名を入力"></div><h2 class="arcade-section-title">参加球団（${n}球団${n%2?'・奇数のため作成できません':''}）</h2>${groups.map(([label,list])=>`<h3 class="arcade-section-title">${label}</h3><div class="club-grid">${list.map(c=>`<button class="club-choice ${d.clubIds.includes(c.id)?'selected':''}" data-league-draft-club="${c.id}" aria-label="${c.name}" aria-pressed="${d.clubIds.includes(c.id)}">${clubBadge(c.id)}<strong>${c.short}</strong><span class="choice-check">${d.clubIds.includes(c.id)?'✓':''}</span></button>`).join('')}</div>`).join('')}<section class="season-length-picker"><div class="season-length-heading"><h2>対戦数</h2><strong>${n>=2?d.gamesPerOpponent*(n-1):0}<small>試合 / 球団</small></strong></div><p class="league-footnote">各対戦カード${d.gamesPerOpponent}試合ずつ、シーズン全${n>=2?NightLeague.totalFixtures(d):0}試合。</p><div class="season-length-options" role="group" aria-label="各相手との対戦数">${Array.from({length:10},(_,i)=>i+1).map(x=>`<button data-league-draft-games="${x}" class="${x===d.gamesPerOpponent?'selected':''}" aria-pressed="${x===d.gamesPerOpponent}">${x}<small>試合ずつ</small></button>`).join('')}</div></section><div class="league-rule"><b>ルール</b><div class="setting-label">DH（指名打者）</div><div class="segmented" role="group" aria-label="DHのありなし">${[[true,'あり'],[false,'なし']].map(([val,label])=>`<button data-league-draft-toggle="dh" data-league-draft-toggle-value="${val}" class="${d.dh===val?'active':''}" aria-pressed="${d.dh===val}">${label}</button>`).join('')}</div><div class="setting-label">プレーオフ</div><div class="segmented" role="group" aria-label="プレーオフのありなし">${[[true,'あり（上位3球団）'],[false,'なし']].map(([val,label])=>`<button data-league-draft-toggle="playoffs" data-league-draft-toggle-value="${val}" class="${d.playoffs===val?'active':''}" aria-pressed="${d.playoffs===val}">${label}</button>`).join('')}</div></div>${v.ok?'':`<p class="league-save-reason" role="alert">保存できません：${v.errors.join(' / ')}</p>`}<button class="primary-button" data-league-action="league-editor-save" ${v.ok?'':'disabled'}>保存する</button><button class="secondary-button" data-league-action="picker">キャンセル</button><h2 class="arcade-section-title">共有コード</h2><p class="league-footnote">${d.id?'「コードを発行」を押すと、このリーグを表す文字列コードを発行してコピーします。':''}受け取ったリーグのコードは下の欄に貼って読み込んでください。名前が同じリーグがある場合は、上書きせず別名で追加されます。</p><div class="setup-section"><label for="share-league-code">リーグの共有コード</label><textarea id="share-league-code" class="field-select" rows="3" placeholder="NB1.LEAGUE.…"></textarea></div>${d.id?'<button class="secondary-button" data-league-action="league-share-export">コードを発行</button>':''}<button class="secondary-button" data-league-action="league-share-import">コードを読み込む</button>`;
  const nameInput=$('league-name-input');
  if(nameInput)nameInput.addEventListener('input',()=>{
   captureLeagueDraftName();if(!leagueDraft)return;
   const vv=NightLeague.validate({id:leagueDraft.id||'custom-draft',name:leagueDraft.name,clubIds:leagueDraft.clubIds,gamesPerOpponent:leagueDraft.gamesPerOpponent,dh:leagueDraft.dh,playoffs:leagueDraft.playoffs});
   const btn=document.querySelector('[data-league-action="league-editor-save"]');if(btn)btn.disabled=!vv.ok;
   let reason=document.querySelector('.league-save-reason');
   if(!vv.ok){if(!reason&&btn){reason=document.createElement('p');reason.className='league-save-reason';reason.setAttribute('role','alert');btn.before(reason);}if(reason){reason.textContent='保存できません：'+vv.errors.join(' / ');reason.hidden=false;}}
   else if(reason)reason.hidden=true;
  });
  restorePageScroll(y);
 }
 function standingsHTML(id=league.leagueId){
  const rows=league.standings(id),own=id===league.leagueId;
  return `<div class="league-section-head"><h2>${league.completed?'最終順位':'順位表'}</h2><span>${own?`${league.played} / ${league.totalGamesAll} 試合`:pennantLeagues[id]}</span></div><div class="standings-wrap"><table class="standings-table" aria-label="ペナント順位表"><colgroup><col style="width:25px"><col><col style="width:24px"><col style="width:24px"><col style="width:21px"><col style="width:40px"><col style="width:47px"><col style="width:36px"></colgroup><thead><tr><th>順位</th><th>球団</th><th>勝</th><th>敗</th><th>分</th><th>勝率</th><th>得 / 失</th><th>得失差</th></tr></thead><tbody>${rows.map(r=>{const c=NightTeams.get(r.id);return `<tr class="${r.id===league.clubId?'your-club':''}"><td><b class="place-number">${r.rank}</b></td><th scope="row"><span class="standing-club">${clubBadge(c.id,true)}<span>${c.short}${c.id===league.clubId?'<i>操作球団</i>':''}</span></span></th><td>${r.wins}</td><td>${r.losses}</td><td>${r.draws||0}</td><td>${r.wins+r.losses?(r.wins/(r.wins+r.losses)).toFixed(3).replace(/^0/,""):"−"}</td><td class="runs-for-against"><b>${r.for}</b><span> / </span>${r.against}</td><td class="run-difference ${r.diff>0?'positive':r.diff<0?'negative':''}"><b>${r.diff>0?'+':''}${r.diff}</b></td></tr>`;}).join('')}</tbody></table></div><p class="league-footnote">${league.isNPB?'勝率、勝利数、同順位の球団間の対戦成績、得失点差の順で順位を決定。':'同じ勝敗のときは得失点差で順位を決定。'}</p>`;
 }
 function otherStandingsHTML(){
  return league.isNPB?`<details class="league-schedule"><summary>${pennantLeagues[league.otherLeague]}順位表 <span>＋</span></summary>${standingsHTML(league.otherLeague)}</details>`:'';
 }
 function fixtureHTML(f){
  const r=league.results[f.id]||league.interleague?.results?.[f.id],own=[f.home,f.away].includes(league.clubId),a=NightTeams.get(f.away),h=NightTeams.get(f.home);
  return `<div class="fixture-row ${own?'own-fixture':''}"><div class="fixture-team">${clubBadge(a.id,true)}<b>${a.short.replace(/(ドラゴンズ|ライオンズ|ガーディアンズ|モンキーズ|ホークス)$/,'<br>$1')}</b>${a.id===league.clubId?'<i>自分</i>':''}</div><div class="fixture-score"><strong>${r?`${r.awayScore}<span> − </span>${r.homeScore}`:'vs'}</strong><small>${r?r.cold?`${r.innings}回コールド`:r.innings>league.rulesFor(f).innings?`延長${r.innings}回`:r.awayScore===r.homeScore?'引き分け':'試合終了':'試合前'}</small></div><div class="fixture-team right"><b>${h.short.replace(/(ドラゴンズ|ライオンズ|ガーディアンズ|モンキーズ|ホークス)$/,'<br>$1')}</b>${clubBadge(h.id,true)}${h.id===league.clubId?'<i>自分</i>':''}</div></div>`;
 }
 function championshipCeremony(){
  if(!league?.postseasonCompleted||league.postseason.champion!==league.clubId||league.celebrated)return;
  league.celebrated=true;saveLeague();unlockAchievement('champion');
  showCelebration('優勝！',league.club.short+' チャンピオン',5200);
  modal(modalTitle('','🏆 優勝セレモニー')+'<p class="career-status-line">'+league.club.name+' が'+(league.isNPB?'日本シリーズ':'プレーオフ')+'を制覇しました！</p><p class="modal-note">'+(league.season||1)+'年目のチャンピオンです。おめでとうございます。</p><button class="primary-button" data-action="close">閉じる</button>','ceremony');
 }
 function pennantOptions(){
  const owner=league;
  return {clubBadge,onSave:saveLeague,onBack:()=>{NightPennantHub.open();leagueDashboard();},render:leagueDashboard,sound,
   visible:()=>league===owner&&screen==='pennant',forecast:ensurePennantForecast,report:r=>resultReportHTML(r)+heroInterviewHTML(r),
   standings:standingsHTML,otherStandings:otherStandingsHTML,fixture:fixtureHTML,playoff:()=>{
    const view=document.createElement('template');
    view.innerHTML=playoffHTML(league,'');
    view.content.querySelectorAll('[data-league-action="home"],[data-league-action="picker"]').forEach(el=>el.remove());
    return view.innerHTML;
   },leagueTabs,
   slot:leagueSlot,failed:leagueSaveWarned,hasBox:game?.mode==='pennant'&&game?.phase==='ended'&&game?.leagueFixtureId===league?.activeFixture?.id};
 }
 function leagueDashboard(){
  if(!league){leaguePicker();return;}
  if(league.interleagueActive)league.advanceInterleagueByes();
  const markup=NightPennantHub.panel(league,pennantOptions());
  const y=showLeagueScreen('pennant-'+league.id+'-'+league.season+'-'+NightPennantHub.view());
  $('pennant').innerHTML=markup;
  restorePageScroll(y);
  championshipCeremony();
 }
 function playoffReport(){
  const report=league?.activeResult?.report;if(!report)return;
  modal(`${modalTitle('','プレーオフ 試合成績')}${resultReportHTML(report)}${playerBoxHTML(report,'away')}${playerBoxHTML(report,'home')}<button class="primary-button" data-action="close">戻る</button>`,'playoff-report');
 }
 function playLeague(ready=false){
  if(!league)return;
  const pre=!league.postseason&&league.preseasonActive?league.preseasonFixture:null;
  if(!pre&&(league.activeRoundDone||!league.userInActiveFixture))return;
  const f=pre||league.activeFixture;if(!f)return;
  const rules=league.rulesFor(f),clubs={home:league.clubRoster(f.home),away:league.clubRoster(f.away)};
  const restored=league.currentGame?NightGame.restore(JSON.parse(JSON.stringify(league.currentGame)),onEvent,{clubs}):null;
  if(league.currentGame&&(!restored||restored.leagueFixtureId!==f.id||restored.phase==='ended')){toast('試合の復元に失敗しました。保存データは変更していません');return;}
  if(!restored&&!NightPennantHub.validRoster(league,f)){toast('登録選手が不足しています。編成を確認してください');return;}
  if(!(restored&&restored.leagueFixtureId===f.id&&restored.phase!=='ended')&&!ready){lineupModal('league');return;}
  closeModal(false);unlockAudio();saved=false;lastMode='pennant';
  if(restored&&restored.leagueFixtureId===f.id&&restored.phase!=='ended'){
   game=restored;game.fieldSpeed=settings.fieldSpeed;game.battingAssist=settings.battingAssist;
   // Preserve pitch progress and delivery to avoid charging a resumed pitch twice.
  }else{
   const pennantWeather=ensurePennantForecast(f),rank=league.standings().find(row=>row.id===f.home)?.rank;
   game=new NightGame('pennant',settings.difficulty,onEvent,{crowdAttendance:'auto',crowdPostseason:!!f.playoff||!!league.postseason,crowdRankBoost:Number.isFinite(rank)?Math.max(0,.15-(rank-1)*.025):0,conditionSeed:lineupConditionSeed('league',true),weather:pennantWeather.weather,wind:pennantWeather.wind,npbPostseason:league.isNPB&&f.playoff,innings:rules.innings,maxInnings:rules.maxInnings,pennantPlan:league.controlPlan,pennantSeed:NightPennantHub.seed(league,f),dh:league.dh,drawClinches:f.drawClinches,homeTeamId:f.home,awayTeamId:f.away,userHome:f.home===league.clubId,park:NightTeams.get(f.home).park,defenseSpeed:settings.defenseSpeed,opponentPitcher:league.starterIndexFor(league.clubId===f.home?f.away:f.home),pitcher:lineupConfig('league').config.pitcher,order:lineupConfig('league').config.order,fielding:lineupConfig('league').config.fielding,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,battingAssist:settings.battingAssist,tiebreak:rules.loadedStart&&settings.tiebreak,injured:pre?{home:league.injuredIds(f.home),away:league.injuredIds(f.away)}:{home:[...league.injuredIds(f.home),...league.farmIds(f.home)],away:[...league.injuredIds(f.away),...league.farmIds(f.away)]},clubs,mastery:league.mastery});game.leagueFixtureId=f.id;if(pre)game.preseasonGame=true;
  }
  $('distance').textContent='';$('timing-result').textContent='';activateGame();onEvent('clear');if(game.phase==='intro')game.message('PENNANT PLAY BALL',`${pre?'オープン戦 第'+(league.preseason.index+1)+'戦':league.postseason?(league.isNPB?NightNPBPostseason.title(league.activeSeries):league.activeSeries.id==='qualifier'?'準決勝':'決勝')+' 第'+f.game+'戦':league.interleagueActive?'交流戦 第'+(league.interleague.index+1)+'戦':'第'+(league.played+1)+'戦'} · ${game.userHome?'後攻':'先攻'}でプレイ`,NightPennantHub.rules(rules));else if(['result','change'].includes(game.phase)){const last=game.log.at(-1);if(last)onEvent('message',last);}updateUI();
 }
 function foldLeagueStats(g,season=league){
  const stats=season.playerStats||={};
  const clubOf=id=>{for(const side of ['home','away']){const club=g.teams[side];if([...club.batters,...club.pitchers].some(p=>p.id===id))return club;}return null;};
  const row=(id,club)=>stats[club.id+'/'+id]||={name:([...club.batters,...club.pitchers].find(p=>p.id===id)?.name||id),clubId:club.id,pos:([...club.batters,...club.pitchers].find(p=>p.id===id)?.pos||'DH'),pa:0,ab:0,h:0,hr:0,rbi:0,outs:0,k:0,runs:0,pitches:0,bb:0,doubles:0,triples:0};
  for(const [id,s] of Object.entries(g.box||{})){const club=clubOf(id);if(!club)continue;const r=row(id,club);r.pa+=s.pa||0;r.ab+=s.ab||0;r.h+=s.h||0;r.hr+=s.hr||0;r.rbi+=s.rbi||0;r.bb+=s.bb||0;r.doubles+=s.doubles||0;r.triples+=s.triples||0;}
  for(const [id,s] of Object.entries(g.pitchingStats||{})){const club=clubOf(id);if(!club)continue;const r=row(id,club);r.outs+=s.outs||0;r.k+=s.k||0;r.runs+=s.runs||0;r.pitches+=s.pitches||0;}
 }
 function disposeUniformPreview(){
  cancelAnimationFrame(uniformFrame);uniformFrame=0;uniformPreview?.dispose();uniformPreview=null;
 }
 const uniformLabels={shirt:'シャツ',pants:'パンツ',cap:'野球帽',visor:'つば',helmet:'ヘルメット',trim:'襟・袖口',letters:'胸文字',outline:'文字の縁',number:'背番号',stripe:'ライン',socks:'ソックス'};
 const uniformEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function refreshUniformPreview(){
  cancelAnimationFrame(uniformFrame);
  uniformFrame=requestAnimationFrame(()=>{
   if(modalKind!=='uniform'||!uniformPreview||!uniformDraft)return;
   const club=allClubs().find(c=>c.id===uniformClub);
   if(club)uniformPreview.update(club,uniformSide,uniformDraft[uniformSide],uniformRole,uniformAngle);
  });
 }
 function uniformModal(){
  const club=allClubs().find(c=>c.id===uniformClub)||allClubs()[0];uniformClub=club.id;
  if(!uniformDraft)uniformDraft={home:NightUniforms.kit(club,'home'),away:NightUniforms.kit(club,'away')};
  const k=uniformDraft[uniformSide];
  const colors=NightUniforms.COLORS.map(key=>`<label class="kit-color"><span>${uniformLabels[key]}</span><input type="color" data-kit-field="${key}" value="${k[key]}"></label>`).join('');
  const groups=[['CPBL',NightTeams.all],['NPB',NightTeams.npb||[]],['KBO',NightTeams.kbo||[]],...(NightTeams.custom?.length?[['カスタム',NightTeams.custom]]:[])];
  const options=groups.map(([label,clubs])=>`<optgroup label="${label}">${clubs.map(c=>`<option value="${c.id}" ${c.id===club.id?'selected':''}>${uniformEsc(c.name)}</option>`).join('')}</optgroup>`).join('');
  modal(`${modalTitle('UNIFORM','ユニフォーム')}<div class="kit-selector">${clubBadge(club.id)}<label>球団<select id="uniform-club-select">${options}</select></label></div>
   <div class="segmented kit-side"><button data-uniform-side="home" class="${uniformSide==='home'?'active':''}" aria-pressed="${uniformSide==='home'}">HOME</button><button data-uniform-side="away" class="${uniformSide==='away'?'active':''}" aria-pressed="${uniformSide==='away'}">VISITOR</button></div>
   <div class="kit-stage"><canvas id="uniform-preview3d" aria-label="3Dユニフォーム"></canvas><span class="kit-stage-label">3D PREVIEW</span></div>
   <div class="segmented kit-role">${[['pitcher','投手'],['batter','打者'],['catcher','捕手']].map(([v,n])=>`<button data-uniform-role="${v}" class="${uniformRole===v?'active':''}" aria-pressed="${uniformRole===v}">${n}</button>`).join('')}</div>
   <label class="kit-angle">回転 <input id="uniform-angle" type="range" min="-180" max="180" step="5" value="${uniformAngle}"></label>
   <div class="setting-label">デザイン</div>
   <div class="kit-fields"><label>胸文字<input data-kit-field="wordmark" maxlength="22" value="${uniformEsc(k.wordmark)}"></label><label>帽子マーク<input data-kit-field="capMark" maxlength="4" value="${uniformEsc(k.capMark)}"></label><label>柄<select data-kit-field="pattern">${[['plain','無地'],['pinstripe','縦縞'],['contrast','袖切替'],['panel','サイドパネル'],['chevron','矢印ライン']].map(([v,n])=>`<option value="${v}" ${v===k.pattern?'selected':''}>${n}</option>`).join('')}</select></label><label>胸文字の書体<select data-kit-field="font"><option value="block" ${k.font==='block'?'selected':''}>ブロック体</option><option value="script" ${k.font==='script'?'selected':''}>筆記体風</option></select></label></div>
   <label class="kit-check"><input data-kit-field="frontNumber" type="checkbox" ${k.frontNumber?'checked':''}> 胸番号を表示</label>
   <div class="setting-label">カラー</div><div class="kit-colors">${colors}</div>
   <p class="modal-note">ホーム・ビジターを個別に編集できます。保存すると両方のデザインが試合に反映されます。</p>
   <button class="primary-button" data-action="uniform-save">保存して反映</button>
   <button class="secondary-button" data-action="uniform-reset-side">表示中のデザインを初期状態に戻す</button><button class="secondary-button" data-action="uniform-reset">この球団の全ユニフォームをリセット</button><button class="secondary-button" data-action="close">閉じる</button>`,'uniform');
  try{if(uniformPreview)$('uniform-preview3d').replaceWith(uniformPreview.canvas);else uniformPreview=new UniformPreview($('uniform-preview3d'));refreshUniformPreview();}catch(err){console.warn('Uniform preview unavailable',err);}
 }
 function scoutingModal(oppId,fromMatch=false){
   let club=null,report=null;
   if(oppId){club=fromMatch?matchClub(oppId):NightTeams.get(oppId);}
   else if(screen==='pennant'&&league){const f=league.activeFixture;if(!f)return;oppId=f.home===league.clubId?f.away:f.home;report=league.scoutingReport(oppId);club=league.clubRoster(oppId);}
   if(!club)return;
   const starter=report?.starter||club.pitchers.filter(p=>p.role==='SP')[0]||club.pitchers[0];
   const lineup=NightGame.arrangeLineup(club);
   const avg=k=>Math.round(lineup.reduce((s,p)=>s+(p[k]||0),0)/Math.max(1,lineup.length));
   const lefts=lineup.filter(p=>p.hand==='L').length;
   const sluggers=[...lineup].sort((a,b)=>(b.power||0)-(a.power||0)).slice(0,2);
   const tags=[];
   if(avg('power')>=68)tags.push('長打力のある打線');
   if(avg('contact')>=70)tags.push('巧打者揃い');
   if(avg('run')>=70)tags.push('機動力が高い');
   if(!tags.length)tags.push('バランス型の打線');
   const pitchList=starter?(starter.pitches||[]).map(id=>{const spec=NightGame.pitchSpec(starter,id);return `${spec.name} ${Math.round(spec.speed)}km/h`;}).join(' / '):'';
   const formHTML=report?`<h3 class="arcade-section-title">直近の調子</h3><p>${report.standing?`${report.standing.rank}位 · ${report.standing.wins}勝${report.standing.losses}敗<br>`:''}${report.form.length?report.form.map(g=>`${g.win?'○':'●'} ${g.for}-${g.against} vs ${NightTeams.get(g.opponent)?.short||''}`).join('　'):'まだ試合がありません'}</p>${(report.leaders.hr||report.leaders.avg||report.leaders.era)?`<h3 class="arcade-section-title">今季の主力</h3><p>${[report.leaders.avg?`打率 ${report.leaders.avg.name}（${(report.leaders.avg.h/Math.max(1,report.leaders.avg.ab)).toFixed(3).replace(/^0/,'')}）`:'',report.leaders.hr?`本塁打 ${report.leaders.hr.name}（${report.leaders.hr.hr}本）`:'',report.leaders.era?`防御率 ${report.leaders.era.name}（${(report.leaders.era.runs*27/Math.max(1,report.leaders.era.outs)).toFixed(2)}）`:''].filter(Boolean).join('<br>')}</p>`:''}`:'';
   modal(`${modalTitle('SCOUTING',`${club.name} スカウティング`)}<h3 class="arcade-section-title">監督</h3><p>${NightGame.managerFor(club.id).label} — ${NightGame.managerFor(club.id).desc}</p><h3 class="arcade-section-title">先発投手</h3>${starter?`<p><b>${starter.name}</b>（${starter.hand==='L'?'左':'右'}投） 最速 ${starter.velocity}km/h · 制球 ${starter.control} · 体力 ${starter.stamina}${starter.trait?`<br>特性：${starter.trait}`:''}<br>球種：${pitchList}</p>`:'<p>投手情報がありません</p>'}<h3 class="arcade-section-title">打線の特徴</h3><p>ミート ${avg('contact')} · パワー ${avg('power')} · 走力 ${avg('run')}（先発9人の平均）<br>左打者 ${lefts}人 / 右打者 ${lineup.length-lefts}人<br>${tags.join('・')}<br>主砲：${sluggers.map(p=>`${p.name}（パワー${p.power}）`).join('、')}</p>${formHTML}<button class="primary-button" data-action="${fromMatch?'ui-park-back':'close'}">${fromMatch?'試合設定に戻る':'閉じる'}</button>`,'scouting');
 }
 let leadersMetric='avg',leadersScope='league';
 function leadersModal(){
  // v170 (checker item records-sort-options): the ranking used to print a
  // fixed top-10 for every metric at once. It now shows one metric at a
  // time, switchable, with a league-wide / own-team scope toggle.
  const rows=Object.values(league.playerStats||{});
  const saber=NightGame.saberMetrics(rows);
  const scoped=leadersScope==='team'?rows.filter(r=>r.clubId===league.clubId):rows;
  const bat=scoped.filter(r=>r.ab>=3),pit=scoped.filter(r=>r.outs>=9);
  const metrics=[
   ['avg','打率','bat',(a,b)=>b.h/Math.max(1,b.ab)-a.h/Math.max(1,a.ab),r=>(r.h/r.ab).toFixed(3).replace(/^0/,'')],
   ['hr','本塁打','bat',(a,b)=>b.hr-a.hr||b.rbi-a.rbi,r=>r.hr+' 本'],
   ['rbi','打点','bat',(a,b)=>b.rbi-a.rbi,r=>r.rbi+' 打点'],
   ['ops','OPS','bat',(a,b)=>saber.calc(b).ops-saber.calc(a).ops,r=>saber.calc(r).ops.toFixed(3)],
   ['era','防御率','pit',(a,b)=>a.runs*27/Math.max(1,a.outs)-b.runs*27/Math.max(1,b.outs),r=>(r.runs*27/r.outs).toFixed(2)],
   ['k','奪三振','pit',(a,b)=>b.k-a.k,r=>r.k+' K'],
   ['warBat','WAR相当（打者）','bat',(a,b)=>saber.calc(b).batWar-saber.calc(a).batWar,r=>saber.calc(r).batWar.toFixed(1)],
   ['warPit','WAR相当（投手）','pit',(a,b)=>saber.calc(b).pitWar-saber.calc(a).pitWar,r=>saber.calc(r).pitWar.toFixed(1)],
  ];
  const m=metrics.find(x=>x[0]===leadersMetric)||metrics[0];
  const items=[...(m[2]==='bat'?bat:pit)].sort(m[3]).slice(0,10);
  const list=items.length?items.map((r,i)=>`<div class="career-list-row"><div><b>${i+1}. ${r.name}</b><small>${NightTeams.get(r.clubId)?.short||''}</small></div><strong>${m[4](r)}</strong></div>`).join(''):'<p class="modal-note">まだ記録がありません</p>';
  modal(`${modalTitle('','個人成績ランキング')}<p class="modal-note">シーズン全試合（自動進行分も含む）の通算成績です。指標と範囲を切り替えて表示できます。</p><div class="segmented leaders-scope">${[['league','リーグ全体'],['team','自チームのみ']].map(([v,l])=>`<button data-leaders-scope="${v}" class="${leadersScope===v?'active':''}" aria-pressed="${leadersScope===v}">${l}</button>`).join('')}</div><div class="segmented leaders-metrics">${metrics.map(([k,t])=>`<button data-leaders-metric="${k}" class="${m[0]===k?'active':''}" aria-pressed="${m[0]===k}">${t}</button>`).join('')}</div><h3 class="arcade-section-title">${m[1]}${leadersScope==='team'?'（自チーム）':''}</h3>${list}<p class="modal-note">対象は打者3打数以上・投手9アウト以上、上位10人まで表示します。WAR相当はゲーム独自の換算です（打者はwOBA、投手は防御率と投球回をもとに、リーグ平均との差から算出）。</p><button class="primary-button" data-action="close">閉じる</button>`,'leaders');
 }
 function tradeNegotiationModal(){
  if(!league?.tradeOffer)return;
  const o=league.tradeOffer,neg=league.tradeNegotiation(),from=NightTeams.get(o.fromClub);
  const mine=league.clubRoster(league.clubId),theirs=league.clubRoster(o.fromClub);
  const give=[...theirs.batters,...theirs.pitchers].find(x=>x.id===o.giveId);
  const pool=[...mine.batters.slice(2,12),...mine.pitchers.slice(1,6)].filter(x=>x.id!==o.takeId);
  const val=x=>Math.round(league.playerValue(x));
  const hist=neg.history.length?`<h3 class="arcade-section-title">交渉の経過</h3>${neg.history.map(h=>`<div class="career-list-row"><div><b>${h.takeName}</b><small>${h.response==='accepted'?'受諾':h.response==='rejected'?'拒否'+(h.counterTakeId?' · 逆提示あり':''):h.response}</small></div></div>`).join('')}`:'';
  modal(`${modalTitle('TRADE','トレード交渉')}<p class="modal-note">${from?.short||''}の ${o.giveName}（評価 ${give?val(give):'―'}）⇄ あなたの ${o.takeName} という提案が届いています。別の選手を代わりに提示して交渉できます。断られた選手は再提示できず、交渉は${NightPennant.TRADE_NEG_MAX}回まで。期限は第${o.expiresRound+1}節までです。</p>${neg.counterTakeId?`<p class="modal-note">相手の逆提示: あなたの <b>${neg.counterTakeName}</b> なら合意できます。下の一覧から提示してください。</p>`:''}${hist}<h3 class="arcade-section-title">代わりに提示する選手</h3>${pool.map(x=>{const rejected=neg.rejectedTakeIds.includes(x.id);return `<div class="career-list-row"><div><b>${x.name}</b><small>${x.pos} · 評価 ${val(x)}${x.id===neg.counterTakeId?' · 相手の要求':''}</small></div>${rejected?'<strong>拒否済み</strong>':`<button class="league-inline-button" data-trade-counter="${x.id}">提示する</button>`}</div>`;}).join('')}<button class="primary-button" data-trade-accept>元の条件で承諾（${o.takeName}）</button><button class="secondary-button" data-trade-decline>見送る</button><button class="secondary-button" data-action="close">閉じる</button>`,'trade-negotiation');
 }
 function draftModal(){
  if(!league?.offseason)return;
  let faHTML='';
  if(league.draftDone&&!league.faDone&&league.ensureFaMarket()){
   const fa=league.offseason.fa,pts=fa.points[league.clubId]??0;
   const line=p=>p.pos==='P'?`投手 球速${p.velocity} 制球${p.control} スタミナ${p.stamina}`:`${p.pos} ミート${p.contact} パワー${p.power} 走${p.run} 守${p.field}`;
   faHTML=`<h3 class="arcade-section-title">FA市場（残り ${pts} pt）</h3><p class="modal-note">ドラフト後のFA市場です。獲得にはサインポイントを使います（各球団100pt、コストは能力に応じて12〜60pt）。安い金額で交渉もでき、断られると相手の要求額（逆提示）が示されます。同じ金額以下では再提示できず、交渉は1選手3回までです。他球団を自由契約になった選手も市場に出ます。CPU球団も獲得し、残りポイントは来季に持ち越せません。</p>${fa.signed.filter(s=>s.clubId===league.clubId).map(s=>`<div class="career-list-row"><div><b>${s.name}</b><small>獲得済み · ${s.cost}pt</small></div></div>`).join('')}${[...fa.pool].sort((a,b)=>league.playerValue(b)-league.playerValue(a)).map(p=>{const cost=league.faCost(p),ses=league.faNegotiation(p.id),lastOffer=ses?.history?.at(-1)?.offer||0,offers=[Math.max(1,Math.floor(cost*.8)),Math.max(1,Math.floor(cost*.9))].filter((v,i,a)=>v<cost&&a.indexOf(v)===i&&v>lastOffer&&v<=pts);const negHTML=ses?.status==='closed'?'<small>交渉決裂（即決のみ可）</small>':ses&&ses.history.length?`<small>交渉${ses.rounds}回 · 相手の要求 ${ses.counter}pt</small>${ses.counter&&ses.counter<=pts?`<button class="league-inline-button" data-fa-neg="${p.id}" data-fa-amount="${ses.counter}">要求額 ${ses.counter}pt で提示</button>`:''}`:offers.length?offers.map(v=>`<button class="league-inline-button" data-fa-neg="${p.id}" data-fa-amount="${v}">${v}pt で交渉</button>`).join(''):'';return `<div class="career-list-row"><div><b>${p.name}</b><small>${line(p)}${league.ages[p.id]?' · '+league.ages[p.id]+'歳':''}</small></div>${negHTML}${cost<=pts?`<button class="league-inline-button" data-fa-sign="${p.id}">即決 ${cost}pt</button>`:`<strong>${cost}pt</strong>`}</div>`;}).join('')||'<p class="modal-note">市場に選手はいません</p>'}`;
   saveLeague();
  }
  const d=league.offseason,done=league.draftDone,currentClub=d.order[d.pickIndex%d.order.length],myTurn=!done&&currentClub===league.clubId;
  const taken=new Set(d.picks.map(k=>k.playerId)),pool=d.pool.filter(p=>!taken.has(p.id)).sort((a,b)=>league.playerValue(b)-league.playerValue(a));
  const poolHTML=pool.map(p=>`<div class="career-list-row"><div><b>${p.name}</b><small>${p.pos==='P'?`投手 球速${p.velocity} 制球${p.control} スタミナ${p.stamina}`:`${p.pos} ミート${p.contact} パワー${p.power} 走${p.run} 守${p.field}`}</small></div>${myTurn?`<button class="league-inline-button" data-draft-pick="${p.id}">指名</button>`:`<strong>${league.playerValue(p).toFixed(0)}</strong>`}</div>`).join('');
  const picksHTML=d.picks.map((k,i)=>`<div class="career-list-row"><div><b>${i+1}. ${k.name}</b><small>${NightTeams.get(k.clubId)?.short||''} · ${k.pos}</small></div></div>`).join('');
  const lastPick=d.picks.at(-1),lastRound=lastPick?Math.floor((d.picks.length-1)/d.order.length)+1:0;
  const announceHTML=lastPick?`<div class="draft-announce"><span>第${lastRound}巡目</span><strong>${NightTeams.get(lastPick.clubId)?.short||''} が ${lastPick.name}（${lastPick.pos}）を指名！</strong></div>`:'';
  const stepHTML=done?'':myTurn?'<p class="modal-note">あなたの指名ターンです。候補から1名選んでください。</p>':`<button class="primary-button" data-action="draft-step">次の指名へ進む（${NightTeams.get(currentClub)?.short||''}）</button><button class="secondary-button" data-action="draft-skip">自分のターンまで進める</button>`;
  modal(`${modalTitle('',(league.season||1)+'年目 ドラフト会議')}${announceHTML}<button class="secondary-button" data-action="pen-front">契約・補強を確認</button><p class="modal-note">${done?'全指名が終了しました。':myTurn?'':`残り ${d.order.length*d.rounds-d.pickIndex} 指名`}</p>${stepHTML}${picksHTML?`<h3 class="arcade-section-title">指名済み</h3>${picksHTML}`:''}<h3 class="arcade-section-title">候補選手</h3>${poolHTML}${faHTML}${done?(league.faDone?'<button class="primary-button" data-action="draft-finish">来シーズンを開始</button>':'<button class="primary-button" data-action="fa-finish">FAを終えて来シーズンへ</button>'):'<button class="primary-button" data-action="close">閉じる</button>'}`,'draft');
 }
 function awardsModal(){
  if(!league)return;const a=league.seasonAwards(),club=r=>NightTeams.get(r.clubId)?.short||'';
  const batLine=r=>`打率${a.avg(r).toFixed(3).replace(/^0/,'')} · ${r.hr}本塁打 · ${r.rbi}打点`;
  const pitLine=r=>`防御率${a.era(r).toFixed(2)} · ${r.k}奪三振 · ${(r.outs/3).toFixed(1)}回`;
  const head=(title,r,line,score)=>r?`<h3 class="arcade-section-title">${title}</h3><div class="career-list-row"><div><b>${r.name}</b><small>${club(r)}</small></div><strong>${score}</strong></div><p class="modal-note">${line}</p>`:'';
  modal(`${modalTitle('','シーズン表彰')}${head('MVP',a.mvp,a.mvp?batLine(a.mvp):'',a.mvp?a.batScore(a.mvp).toFixed(0)+' pts':'')}${head('最優秀投手',a.bestPitcher,a.bestPitcher?pitLine(a.bestPitcher):'',a.bestPitcher?a.pitScore(a.bestPitcher).toFixed(0)+' pts':'')}${head('新人王',a.rookie,a.rookie?(a.rookie.outs>=12&&a.rookie.ab<8?pitLine(a.rookie):batLine(a.rookie)):'','')}<h3 class="arcade-section-title">ベストナイン</h3>${a.bestNine.length?a.bestNine.map(({pos,player})=>`<div class="career-list-row"><div><b>${pos}　${player.name}</b><small>${club(player)}</small></div><strong>${pos==='P'?'防御率 '+a.era(player).toFixed(2):'打率 '+a.avg(player).toFixed(3).replace(/^0/,'')}</strong></div>`).join(''):'<p class="modal-note">まだ記録が不足しています。</p>'}<button class="primary-button" data-action="close">閉じる</button>`,'awards');
 }
 function formGraphModal(){
  if(!league)return;const hist=league.history||[];
  if(hist.length<2){modal(`${modalTitle('','順位・成績の推移')}<p class="modal-note">節が進むと、ここに順位の推移グラフが表示されます。</p><button class="primary-button" data-action="close">閉じる</button>`,'form');return;}
  const clubs=league.clubs,W=320,H=170,pad=18;
  const x=i=>pad+i*(W-2*pad)/Math.max(1,hist.length-1),y=r=>pad+(r-1)*(H-2*pad)/Math.max(1,clubs.length-1);
  const lines=clubs.map(c=>{const pts=hist.map((h,i)=>h.ranks[c.id]?`${x(i).toFixed(1)},${y(h.ranks[c.id]).toFixed(1)}`:null).filter(Boolean).join(' ');const own=c.id===league.clubId;return `<polyline points="${pts}" fill="none" stroke="${own?'#ffd34d':c.color}" stroke-width="${own?3:1.2}" opacity="${own?1:.55}"/>`;}).join('');
  const userRows=hist.map(h=>`<div class="career-list-row"><div><b>第${h.round+1}節</b><small>${h.ranks[league.clubId]}位</small></div><strong>${h.user.avg!=null?'打率 '+h.user.avg.toFixed(3).replace(/^0/,''):'―'}${h.user.era!=null?' · 防御率 '+h.user.era.toFixed(2):''}</strong></div>`).join('');
  modal(`${modalTitle('','順位・成績の推移')}<svg viewBox="0 0 ${W} ${H}" class="form-graph" role="img" aria-label="順位推移グラフ">${lines}</svg><div class="form-legend">${clubs.map(c=>`<span><i style="background:${c.id===league.clubId?'#ffd34d':c.color}"></i>${c.short}</span>`).join('')}</div><h3 class="arcade-section-title">自球団の推移（累計）</h3>${userRows}<button class="primary-button" data-action="close">閉じる</button>`,'form');
 }
 function farmModal(){
  if(!league)return;
  const roster=league.clubRoster(league.clubId),farm=new Set(league.farmIds(league.clubId)),inj=new Set(league.injuredIds(league.clubId));
  const row=p=>`<div class="career-list-row"><div><b>${p.name}</b><small>${p.pos==='P'||p.velocity?`投手 球速${p.velocity} 制球${p.control} スタミナ${p.stamina}`:`${p.pos} ミート${p.contact} パワー${p.power} 走${p.run} 守${p.field}`}${inj.has(p.id)?' · 負傷中（二軍で調整すると復帰が早まる）':''} · 育成ボーナス +${league.farmProgress[p.id]?.bonus||0}/6</small></div><button class="league-inline-button" data-farm-player="${p.id}">${farm.has(p.id)?'一軍へ昇格':'二軍へ降格'}</button></div>`;
  modal(`${modalTitle('','二軍（ファーム）')}<p class="modal-note">二軍の選手は一軍の試合（プレイ・シミュレーションとも）に出場しません。節ごとに少しずつ成長し（最大+6）、負傷中の選手は復帰が早まります。入れ替えは次の試合から反映されます。</p>${league.canPlayFarmGame()?`<button class="primary-button" data-league-action="farm-game">二軍戦をプレイ（vs ${NightTeams.get(league.farmGameOpponent())?.short||''} 二軍 · 3回制）</button><p class="modal-note">1節に1試合だけプレイできます。出場した二軍選手には通常の2節分の育成クレジットが入ります。</p>`:league.completed?'':`<p class="modal-note">今節の二軍戦はプレイ済みです（1節に1試合）。</p>`}<h3 class="arcade-section-title">野手</h3>${roster.batters.map(row).join('')}<h3 class="arcade-section-title">投手</h3>${roster.pitchers.map(row).join('')}<button class="primary-button" data-action="close">閉じる</button>`,'farm');
 }
 function allstarModal(){
  if(!league?.allstarDue)return;
  const {home,away}=league.allstarClubs();
  const ownRoster=league.clubRoster(league.clubId),ownIds=new Set([...(ownRoster?.batters||[]),...(ownRoster?.pitchers||[])].map(p=>p.id));
  const ownCount=[away,home].reduce((sum,c)=>sum+c.batters.filter(p=>ownIds.has(p.id)).length+c.pitchers.filter(p=>ownIds.has(p.id)).length,0);
  const list=c=>`<h3 class="arcade-section-title">${c.name}</h3>${c.batters.slice(0,9).map(p=>`<div class="career-list-row ${ownIds.has(p.id)?'allstar-own':''}"><div><b>${p.name}${ownIds.has(p.id)?' <span class="allstar-own-mark">自球団</span>':''}</b><small>${p.pos}</small></div></div>`).join('')}<p class="modal-note">先発投手: ${c.pitchers[0]?.name||'―'}${c.pitchers[0]&&ownIds.has(c.pitchers[0].id)?' <span class="allstar-own-mark">自球団</span>':''}</p>`;
  modal(`${modalTitle('','オールスターゲーム')}<p class="modal-note">シーズン前半の成績で選出しました（成績が少ない選手は能力値で選出）。あなたはホームチームを操作します。</p><p class="allstar-own-summary">${league.club.short} から ${ownCount} 人選出</p>${list(away)}${list(home)}<button class="primary-button" data-action="allstar-play">試合をする</button><button class="secondary-button" data-action="allstar-sim">シミュレート</button><button class="secondary-button" data-action="close">閉じる</button>`,'allstar');
 }
 function playAllstar(){
  if(!league?.allstarDue)return;
  const {home,away}=league.allstarClubs();
  closeModal(false);unlockAudio();lastMode='match';saved=false;
  game=new NightGame('match',settings.difficulty,onEvent,{clubs:{home,away},homeTeamId:home.id,awayTeamId:away.id,userHome:true,innings:5,park:home.park,pitcher:0,opponentPitcher:0,order:home.startingOrder,fielding:home.startingFielding,defenseSpeed:settings.defenseSpeed,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,battingAssist:settings.battingAssist});
  game.allstarEvent=true;
  activateGame();updateStyle();updateUI();
 }
 let scrimmageState=null,scrimmageSelection=null;
 function scrimmageModal(source){
  const base=source==='pennant'&&league?league.clubRoster(league.clubId):matchClub(settings.matchTeam);
  if(!base)return;
  if(!scrimmageState||scrimmageState.baseId!==base.id||scrimmageState.source!==source)scrimmageState={source,baseId:base.id,split:NightScrimmage.splitClub(base)};
  scrimmageSelection=null;renderScrimmageModal();
 }
 function renderScrimmageModal(){
  if(!scrimmageState)return;const {split}=scrimmageState;
  const side=(club,label)=>`<h3 class="arcade-section-title">${label}${club.scrimmageSide==='red'?'（あなたが操作）':''}</h3>${club.batters.map(p=>`<div class="career-list-row"><div><b>${p.name}</b><small>${p.scrimmagePitcherBatter?'DH（先発投手）':(Object.entries(club.startingFielding).find(([,id])=>id===p.id)?.[0]||p.pos)} ミート${p.contact} パワー${p.power}</small></div>${p.scrimmagePitcherBatter?'':`<button class="league-inline-button" data-scrimmage-player="${p.id}">${scrimmageSelection===p.id?'選択中':'入替'}</button>`}</div>`).join('')}<p class="modal-note">先発投手: ${club.pitchers[0]?.name||'―'} ／ 投手 ${club.pitchers.length}人</p>`;
  modal(`${modalTitle('SCRIMMAGE','紅白戦')}<p class="modal-note">同じ球団の選手を紅組・白組に分ける練習試合です。二軍戦（他球団の二軍との対戦）とは別物です。野手はポジション適性で自動分割し、各組の最速投手がDHで打席にも立ちます（登録野手16人のため）。結果はペナントの順位・シーズン成績・二軍育成には影響せず、記録室にも記録されません。3回制。</p><p class="modal-note">${scrimmageSelection?'入れ替える相手（反対の組の野手）をタップしてください。守備位置と打順は自動で組み直します。':'野手を2人（紅・白1人ずつ）タップすると入れ替えできます。'}</p>${side(split.red,'🔴 紅組')}${side(split.white,'⚪ 白組')}<button class="primary-button" data-action="scrimmage-play">紅白戦を開始（3回制）</button><button class="secondary-button" data-action="close">閉じる</button>`,'scrimmage');
 }
 function startScrimmage(){
  if(!scrimmageState)return;
  const {red,white}=scrimmageState.split;
  closeModal(false);unlockAudio();lastMode='match';saved=false;
  game=new NightGame('match',settings.difficulty,onEvent,{clubs:{home:red,away:white},homeTeamId:red.id,awayTeamId:white.id,userHome:true,innings:3,park:red.park,pitcher:0,opponentPitcher:0,order:red.startingOrder,fielding:red.startingFielding,defenseSpeed:settings.defenseSpeed,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,battingAssist:settings.battingAssist});
  game.scrimmageGame=true;game.scrimmageSource=scrimmageState.source;
  activateGame();updateStyle();updateUI();
 }
 function startFarmGame(){
  if(!league?.canPlayFarmGame())return;
  const oppId=league.farmGameOpponent(),home=league.farmClub(league.clubId),away=league.farmClub(oppId);
  if(!home||!away)return;
  closeModal(false);unlockAudio();lastMode='match';saved=false;
  game=new NightGame('match',settings.difficulty,onEvent,{clubs:{home,away},homeTeamId:home.id,awayTeamId:away.id,userHome:true,innings:3,park:home.park,pitcher:0,opponentPitcher:0,order:home.startingOrder,fielding:home.startingFielding,defenseSpeed:settings.defenseSpeed,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,battingAssist:settings.battingAssist,mastery:league.mastery});
  game.farmGame=true;
  activateGame();updateStyle();updateUI();
 }
 function finishLeague(g){
  if(!league)return;
  const pre=!league.postseason&&league.preseasonActive,f=pre?league.preseasonFixture:league.activeFixture;
  if(!f||g.leagueFixtureId!==f.id||!pre&&league.activeResult)return;
  const day=league.calendar().find(v=>v.id===f.id)?.day||null;
  // Fold the live box through the same boundary as an automatic score,
  // before rank history, growth and the newsroom sample this fixture.
  const delta={};
  if(!pre&&!league.postseason)foldLeagueStats(g,delta);
  const score=delta.playerStats?{...g,stats:delta.playerStats}:g;
  if(pre?league.completePreseasonGame(g,g):league.completeActiveGame(score)){
   if(!pre){
    if(!league.postseason)league.addMasteryFromGame(g);
    league.activeResult.report=buildMatchReport(g);
   }
   NightPennantHub.headline(league,g,f,day);
   NightPennantHub.open();
   commit(g);checkAchievements(g);
   if(league.completed&&league.playoffSeeds()[0]?.clubId===league.clubId)unlockAchievement('seasonFirst');
   saveLeague();if(g.userScore>g.opponentScore)sound('win');
  }
  leagueDashboard();restorePageScroll(0);
 }
 $('pennant-mode').onclick=leagueDashboard;
 function penEvent(e){
  if(!league)return false;
  const o=pennantOptions();
  return globalThis.NightPennantOffice?.handle(e,league,o)||NightPennantHub.handle(e,league,o);
 }
 $('pennant').addEventListener('change',penEvent);
 $('pennant').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;unlockAudio();
  if(leagueSaveWarned&&!b.dataset.penRetry&&
    (b.dataset.leagueAction||b.dataset.penSim||b.dataset.pennantLeague||b.dataset.pennantSlot||b.dataset.slotDelete)&&!saveLeague()){
   toast('空き容量を確保して、再保存してください');return;
  }
  if(NightPennantHub.pickerAction(b,leaguePicker)||penEvent(e))return;
  if(b.dataset.pennantLeague){
   const id=b.dataset.pennantLeague;
   if(id!==selectedLeague&&Object.hasOwn(pennantLeagues,id)){
    if(game?.mode==='pennant')game=null;
    selectedLeague=settings.pennantLeague=id;
    save();loadLeague(id);leagueDashboard();
   }
   return;
  }
  if(b.dataset.pennantSlot){const n=Number(b.dataset.pennantSlot);if(game?.mode==='pennant')game=null;loadLeague(selectedLeague,n);leaguePicker();return;}
  if(b.dataset.slotDelete){const n=Number(b.dataset.slotDelete);if(!confirm(localize(`スロット${n}のペナントを削除しますか？この操作は取り消せません。`)))return;NightPennantSlots.remove(localStorage,selectedLeague,n);if(n===leagueSlot){league=null;game=null;}toast(`スロット${n}を削除しました`);leaguePicker();return;}
  if(b.dataset.leagueGames){selectedGamesPerOpponent=Number(b.dataset.leagueGames);settings.pennantGamesPerOpponent=selectedGamesPerOpponent;save();leaguePicker();return;}
  if(b.dataset.clubChoice){selectedClub=b.dataset.clubChoice;leaguePicker();return;}
  if(b.dataset.leagueDraftClub&&leagueDraft){captureLeagueDraftName();const id=b.dataset.leagueDraftClub;leagueDraft.clubIds=leagueDraft.clubIds.includes(id)?leagueDraft.clubIds.filter(c=>c!==id):[...leagueDraft.clubIds,id];renderLeagueEditor();return;}
  if(b.dataset.leagueDraftGames&&leagueDraft){captureLeagueDraftName();leagueDraft.gamesPerOpponent=Number(b.dataset.leagueDraftGames);renderLeagueEditor();return;}
  if(b.dataset.leagueDraftToggle&&leagueDraft){captureLeagueDraftName();const key=b.dataset.leagueDraftToggle;leagueDraft[key]=b.dataset.leagueDraftToggleValue!==undefined?b.dataset.leagueDraftToggleValue==='true':!leagueDraft[key];renderLeagueEditor();return;}
  switch(b.dataset.leagueAction){
   case'home':home();break;
   case'picker':if(leagueEditorFromHub){returnToEditLeagues();break;}resetLeaguePicker();leaguePicker();break;
   case'dashboard':leagueDashboard();break;
   case'league-editor':leagueEditor();break;
   case'league-editor-edit':{const def=NightLeague.get(selectedLeague);if(def)leagueEditor(def);break;}
   case'league-editor-delete':{let hasSeason=league?.leagueId===selectedLeague;try{hasSeason=hasSeason||NightPennantSlots.anyExists(localStorage,selectedLeague);}catch{}if(hasSeason){toast('進行中のペナントがあるため削除できません');break;}NightLeague.remove(selectedLeague);delete pennantLeagues[selectedLeague];selectedLeague=settings.pennantLeague='cpbl';save();loadLeague('cpbl');leaguePicker();break;}
   case'league-editor-save':{captureLeagueDraftName();const saved=NightLeague.upsert(leagueDraft);if(!saved){renderLeagueEditor();break;}pennantLeagues[saved.id]=saved.name;if(leagueEditorFromHub){returnToEditLeagues();toast('リーグを保存しました');break;}selectedLeague=settings.pennantLeague=saved.id;save();loadLeague(saved.id);leaguePicker();break;}
   case'league-share-export':{const code=leagueDraft?.id?NightShare.exportLeague(leagueDraft.id):null;if(!code){toast('共有コードを発行できませんでした');break;}const box=$('share-league-code');if(box)box.value=code;copyText(code).then(ok=>toast(ok?'共有コードをコピーしました':'コードを発行しました（欄からコピーしてください）'));break;}
   case'league-share-import':{const result=NightShare.importCode($('share-league-code')?.value,undefined,'league');if(!result.ok){toast(result.error);break;}pennantLeagues[result.item.id]=result.item.name;if(leagueEditorFromHub){returnToEditLeagues();toast('リーグを追加しました');break;}selectedLeague=settings.pennantLeague=result.item.id;save();loadLeague(result.item.id);leaguePicker();toast(`リーグ「${result.item.name}」を追加しました${result.renamed?'（名前が重なったため別名で追加）':''}`);break;}
   case'create':{
    if(selectedLeague==='npb'||unreadableSlot()){toast('空きスロットを選んでください');break;}
    if(league&&!confirm(localize(`スロット${leagueSlot}（${league.club.short}）を上書きしますか？`)))break;
    const previous=league;
    league=NightPennantHub.create(selectedLeague,selectedClub,selectedGamesPerOpponent);
    if(!saveLeague()){league=previous;leagueSaveWarned=false;leaguePicker();break;}
    game=null;leagueDashboard();break;
   }
   case'play':playLeague();break;
   case'playoff-start':if(league.startPlayoffs()){game=null;saveLeague();leagueDashboard();}break;
   case'playoff-next':if(league.nextPlayoff()){game=null;saveLeague();leagueDashboard();}break;
   case'playoff-simulate':if(league.simulatePlayoffGame()){game=null;saveLeague();leagueDashboard();}break;
   case'playoff-report':playoffReport();break;
   case'lineup':lineupModal('league');break;
   case'scout':scoutingModal();break;
   case'next':if(league.next()){game=null;saveLeague();leagueDashboard();}break;
   case'interleague-next':if(league.nextInterleague()){game=null;saveLeague();leagueDashboard();}break;
   case'interleague-sim':if(league.simulateInterleagueGame()){game=null;saveLeague();leagueDashboard();}break;
   case'preseason-sim':if(league.simulatePreseasonGame()){game=null;saveLeague();leagueDashboard();}break;
   case'preseason-skip':if(league.skipPreseason()){game=null;saveLeague();leagueDashboard();}break;
   case'box':boxModal();break;
   case'roster':rosterModal(null,game?.mode==='pennant'?game.userSide:'home');break;
   case'farm':farmModal();break;
   case'farm-game':startFarmGame();break;
   case'scrimmage':scrimmageModal('pennant');break;
   case'allstar':allstarModal();break;
   case'leaders':leadersModal();break;
   case'awards':awardsModal();break;
   case'form':formGraphModal();break;
   case'trade-negotiate':tradeNegotiationModal();break;
   case'trade-accept':if(league.acceptTrade()){saveLeague();leagueDashboard();}break;
   case'trade-decline':league.declineTrade();saveLeague();leagueDashboard();break;
   case'offseason':
    if(league.offseason)draftModal();
    else if(league.beginOffseason()){
     saveLeague();
     if(globalThis.NightPennantOffice){NightPennantHub.open('front');leagueDashboard();}
     else draftModal();
    }
    break;
  }
 });

 function refreshDugout(){
  if(modalKind==='match-teams'&&!$('modal').hidden&&!document.hidden){
   const club=matchClub(scoutClub||(matchPickSide==='home'?settings.matchTeam:settings.matchOpponent));
   portrait.show($('scout-player'),club,previewKit||'home',false);
  }else portrait.clear();
 }
 function pendingOrdinaryMatch(){
  try{return matchSummary(localStorage)}catch{return null}
 }
 function checkpoint(){
  if(game?.stadiumTry)return;
  if(game?.campaign){if(!saved&&screen==='game')campaigns.checkpoint(game);return;}
  if(game?.variety){if(!game.onlineGame&&!game.ctFixture&&!saved&&game.phase!=='ended'&&screen==='game')try{localStorage.setItem(varietySaveKey,JSON.stringify(game.snapshot()));}catch{}return;}
  if(game?.realBoard){if(!game.onlineGame&&!game.ctFixture&&!saved&&game.phase!=='ended'&&screen==='game')try{localStorage.setItem(boardSaveKey,JSON.stringify(game.snapshot()));}catch{}return;}
  if(screen==='game'&&game?.worldFixture&&game.worldFixture===world?.active?.id&&game.phase!=='ended'){
   world.currentGame=game.snapshot();saveWorld();return;
  }
  if(screen==='game'&&game?.career&&game.career.fixtureId===career?.fixture?.id&&!['ended','career-pregame'].includes(game.phase)){
   career.currentGame=game.snapshot();saveCareer();
  }
  if(screen==='game'&&game?.mode==='pennant'&&league&&(league.preseasonActive?league.preseasonFixture:league.activeFixture)&&game.leagueFixtureId===(league.preseasonActive?league.preseasonFixture:league.activeFixture).id&&game.phase!=='ended'){league.currentGame=game.snapshot();saveLeague();}if(screen==='game'&&game?.apbcFixtureId&&game.apbcFixtureId===tournament?.active?.id&&game.phase!=='ended'){tournament.currentGame=game.snapshot();saveTournament();}if(game?.mode==='match'&&!game.apbcFixtureId&&!game.ctFixture&&!game.onlineGame&&!game.timeAttack&&!game.scrimmageGame&&!saved&&game.phase!=='ended')try{localStorage.setItem('nightball.match',JSON.stringify({...game.snapshot(),updatedAt:new Date().toISOString()}));}catch{}}
 function clearCheckpoint(){try{localStorage.removeItem('nightball.match');}catch{}}

 var introOwner,introScene,introSkipSent,introLanguage;
 function renderMatchIntro(g){
  if(exteriorShot&&(!g?.broadcastIntro||g!==exteriorShot.g||g.phaseTime>=exteriorShot.end))closeExterior();
  const root=$('match-intro');if(!root)return;
  if(!g?.broadcastIntro){if(introOwner){stadiumAudio.stopIntro?.();globalThis.NightStartingLineup?.clear(root.querySelector('.mi-content'));}root.hidden=true;$('stage').classList.remove('match-intro-active');for(const k of ['program','shot','card','wipe','playball','kind','environment','lineupMode'])delete root.dataset[k];introOwner=null;introScene=-1;introSkipSent=false;introLanguage=null;return;}
  if(introOwner!==g){introOwner=g;introScene=-1;introSkipSent=false;root.querySelector('button').disabled=false;}
  root.hidden=false;$('stage').classList.add('match-intro-active');
  const t=Math.max(0,g.phaseTime),frame=globalThis.NightIntro?.enabled(g)?NightIntro.frame(g):null,legacy=t<2000?0:t<4000?1:t<5500?2:t<7000?3:t<9000?4:5;
  const scene=frame?frame.seed+'/'+frame.index:legacy,kind=frame?.kind??['venue','versus','away-pitcher','home-pitcher','lineup','playball'][legacy],lang=globalThis.NightI18n?.language;
  if(frame){root.dataset.program=frame.program;root.dataset.shot=frame.shot[0];root.dataset.card=String(frame.card);root.dataset.wipe=String(frame.wipe);root.dataset.playball=String(frame.playball);root.dataset.kind=kind;root.dataset.environment=g.weather==='rain'?'rain':g.park.theme==='dome'?'dome':/night/.test(g.park.id)?'night':'day';}
  if(scene===introScene&&lang===introLanguage){if(kind==='lineup'&&frame)globalThis.NightStartingLineup?.render(root.querySelector('.mi-content'),g,frame,lang);return;}
  const first=introScene===-1,changed=scene!==introScene;introScene=scene;introLanguage=lang;
  const zh=/^zh/i.test(lang||''),ko=/^ko/i.test(lang||'');
  const word=(ja,tw,kr)=>zh?tw:ko?kr:ja;
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const color=c=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:'#487b99';
  const mark=c=>c.logo?'<img src="'+safe(c.logo)+'" alt="">':'<b class="mi-mark">'+safe(c.scoreMark||c.name?.slice(0,2))+'</b>';
  const club=side=>{const c=g.teams[side];return '<div class="mi-club" style="--club:'+color(c.color)+'">'+mark(c)+'<small>'+side.toUpperCase()+'</small><strong>'+safe(c.name)+'</strong></div>';};
  const special=g.apbcFinal?'FINAL':g.npbPostseason?'POSTSEASON':g.apbcFixtureId?'APBC 2026':g.onlineGame?'ONLINE MATCH':g.mode==='pennant'?'PENNANT':'NIGHTBALL';
  const ids=[g.teams.home.id,g.teams.away.id],league=ids.every(id=>String(id).startsWith('npb-'))?'NPB':ids.every(id=>String(id).startsWith('kbo-'))?'KBO':ids.every(id=>String(id).startsWith('cpbl-'))?'CPBL':g.apbcFixtureId?'APBC':'';
  root.dataset.league=league;root.dataset.special=String(special==='FINAL'||special==='POSTSEASON');root.dataset.scene=String(['venue','versus','away-pitcher','home-pitcher','lineup','playball'].indexOf(kind));
  root.querySelector('.mi-kicker').textContent=frame?.half==='bottom'?special+' · '+word('1回裏','一局下','1회말'):special;
  root.querySelector('button').textContent=introSkipSent?word('同期中…','同步中…','동기화 중…'):word('スキップ','跳過','건너뛰기')+' ›';
  const content=root.querySelector('.mi-content');
  if(kind!=='lineup')globalThis.NightStartingLineup?.clear(content);
  if(kind==='venue'||kind==='field'||kind==='crowd'){content.innerHTML='<div class="mi-venue"><small>'+(exteriorShot?.asset?word('試合会場','比賽場地','경기장'):kind==='crowd'?word('スタンドから','來自看台','관중석에서'):kind==='field'?word('グラウンド','球場內野','그라운드'):word('試合会場','比賽場地','경기장'))+'</small><strong>'+safe(g.park.name||g.park.label||g.park.id)+'</strong><span>'+safe(g.park.theme==='dome'?'DOME':g.weatherLabel||'')+'</span></div>';if(first)stadiumAudio.cheer(.9,2.5);}
  else if(kind==='versus'||kind==='faceoff'){content.innerHTML='<div class="mi-versus">'+club('away')+'<i>VS</i>'+club('home')+'</div>';}
  else if(kind==='away-pitcher'||kind==='home-pitcher'||kind==='detail'){const side=kind==='away-pitcher'?'away':'home',c=g.teams[side],p=g.introStarter(side),s=p?.stats||{},era=Number(s.era),w=Number(s.w??s.wins),l=Number(s.l??s.losses);
   const record=[s.era!=null&&Number.isFinite(era)?'ERA '+era.toFixed(2):'',(s.w!=null||s.wins!=null)&&(s.l!=null||s.losses!=null)&&Number.isFinite(w)&&Number.isFinite(l)?w+' W / '+l+' L':''].filter(Boolean).join('　');
   content.innerHTML='<div class="mi-pitcher" style="--club:'+color(c.color)+'">'+mark(c)+'<div><small>'+safe(c.name)+' · '+word('先発投手','先發投手','선발 투수')+'</small><strong><i>#'+safe(p?.no??'—')+'</i> '+safe(p?.name??'—')+'</strong><span>'+safe([p?.hand==='L'?'LHP':'RHP',Number.isFinite(p?.speed)?p.speed+' km/h':'',record].filter(Boolean).join(' · '))+'</span></div></div>';
  }else if(kind==='lineup'&&frame&&globalThis.NightStartingLineup){NightStartingLineup.render(content,g,frame,lang);}
  else if(kind==='lineup'){const lineup=side=>{const c=g.teams[side];return '<div class="mi-lineup" style="--club:'+color(c.color)+'"><header>'+mark(c)+'<b>'+safe(c.name)+'</b></header>'+g.lineups[side].slice(0,9).map((p,i)=>'<div><i>'+(i+1)+'</i><b>'+safe(p.name)+'</b><span>'+safe(p.fieldPos||p.pos||'')+'</span></div>').join('')+'</div>';};content.innerHTML='<div class="mi-lineups">'+lineup('away')+lineup('home')+'</div>';}
  else if(kind==='batter'){const c=g.teams.away,p=g.lineups.away.slice(0,9).reduce((a,b)=>!a||(b.power||0)>(a.power||0)?b:a,null);content.innerHTML='<div class="mi-pitcher" style="--club:'+color(c.color)+'">'+mark(c)+'<div><small>'+word('注目打者','焦點打者','주목 타자')+'</small><strong><i>#'+safe(p?.no??'—')+'</i> '+safe(p?.name??'—')+'</strong><span>'+safe((p?.hand==='L'?word('左打','左打','좌타'):word('右打','右打','우타'))+' · '+c.name)+'</span></div></div>';}
  else if(kind==='entrance'||kind==='huddle'||kind==='practice'||kind==='battery'){const c=g.teams.home,caption={entrance:word('選手入場','球員進場','선수 입장'),huddle:word('チーム一丸','團隊一心','팀 한마음'),practice:word('守備練習','守備練習','수비 연습'),battery:word('投球練習','投球練習','투구 연습')}[kind];content.innerHTML='<div class="mi-venue"><small>'+safe(caption)+'</small><strong>'+safe(c.name)+'</strong><span>'+safe(g.park.name||g.park.id)+'</span></div>';}
  else{content.innerHTML='<div class="mi-playball"><strong>'+(frame?.half==='bottom'?word('1回裏','一局下','1회말'):'PLAY BALL')+'</strong></div>';if(changed)stadiumAudio.cheer(1.15,2);}
  Desk.intro(root,g,kind,lang);
  if(frame&&changed){stadiumAudio.introBeat?.(kind,frame.card);}
 }
 function skipMatchIntro(){
  const g=game;if(!g?.broadcastIntro||introSkipSent||g.paused||onlineInputBlocked())return;
  if(onlineMatchActive()&&online.role==='guest'){
   if(online.sync.lock||online.sync.disconnected)return;
   if(online.session?.send({t:'intro-skip',epoch:online.sync.epoch,halfKey:NightIntro.halfKey(g)})){introSkipSent=true;$('match-intro').querySelector('button').disabled=true;$('match-intro').querySelector('button').textContent='…';}
  }else if(g.skipIntro()){if(onlineMatchActive())onlineTick(g,true);renderMatchIntro(null);}
 }
 $('match-intro').querySelector('.mi-top button').addEventListener('click',e=>{e.stopPropagation();skipMatchIntro();});
 var liveCutOwner,liveCutId;
 function renderLiveCut(g){
  const root=$('live-cut'),cut=g?.phase==='cinematic'&&!g.replayView?g.broadcastCut:null;
  if(!cut){if(lastFX?.source==='cut')hideLastCount();if(liveCutOwner&&$('impact-fx')?.dataset.source==='cut'){if(g?.phase==='result'&&g.pitch?.strikeCelebration){const el=$('impact-fx');el.dataset.source='result';el.dataset.settled='true';el.hidden=false;impactRemaining=Math.max(350,playFeedback.resultTime);}else hideImpact();}root.hidden=true;$('stage').classList.remove('live-cut-active');liveCutOwner=null;liveCutId=null;return;}
  if(cut.kind==='last'){
   root.hidden=true;$('stage').classList.remove('live-cut-active');
   if(liveCutOwner!==g||liveCutId!==cut.id){liveCutOwner=g;liveCutId=cut.id;lastFXSeen.add(cut.key);showLastCount(cut,Math.max(120,cut.duration-g.phaseTime),'cut');}
   return;
  }
  root.hidden=false;$('stage').classList.add('live-cut-active');
  if(liveCutOwner===g&&liveCutId===cut.id)return;
  liveCutOwner=g;liveCutId=cut.id;root.dataset.kind=cut.kind;root.querySelector('button').disabled=false;
  if(['homer','strikeout'].includes(cut.kind))showImpact({en:cut.kind==='homer'?'HOME RUN':'STRIKEOUT',celebration:cut},{cut:true,duration:Math.max(120,cut.duration-g.phaseTime)});
  const team=g.teams[cut.side],tr=s=>window.NightI18n?.text(s)??s;
  if(cut.kind==='catch'){showGreatPlay(cut);stadiumAudio.cheer(.85,1.7);}
  const labels={relief:'PITCHING CHANGE','pinch-hit':'PINCH HITTER',homer:'HOME RUN',strikeout:'STRIKEOUT','momonga-conceded':tr('失点'),catch:'GREAT PLAY',pressure:'BIG MOMENT','final-inning':g.inning>g.totalInnings?'EXTRA INNING':'FINAL INNING',walkoff:'WALK-OFF WIN','walkoff-party':'WALK-OFF WIN','batter-intro':'AT BAT','doubleplay':'DOUBLE PLAY','inning-end':'SIDE RETIRED','big-hit':'EXTRA BASE HIT',steal:'STOLEN BASE','steal-out':'CAUGHT STEALING'};
  root.querySelector('.lc-tag').textContent=['homer','strikeout','catch'].includes(cut.kind)?'':labels[cut.kind]||'NIGHTBALL';
  root.querySelector('.lc-name').textContent=['walkoff','walkoff-party'].includes(cut.kind)?team.name:cut.name||g.pitcher.name;
  root.querySelector('.lc-detail').textContent=cut.kind==='homer'?[(cut.distance?cut.distance+' m':''),cut.runs?('+'+cut.runs):''].filter(Boolean).join(' · '):cut.kind==='strikeout'?`${cut.ks||1} K${cut.speed?' · '+cut.speed+' km/h':''}`:cut.kind==='momonga-conceded'?cut.runs+tr('失点'):cut.kind==='relief'||cut.kind==='pinch-hit'?(cut.previous?cut.previous+' → '+cut.name:''):cut.kind==='catch'?['#'+(cut.no??''),cut.pos].filter(Boolean).join(' · '):['walkoff','walkoff-party'].includes(cut.kind)?g.awayScore+' – '+g.homeScore:cut.kind==='batter-intro'?NightBroadcastVisuals.batterIntroDetail(cut,settings.language):['steal','steal-out','big-hit'].includes(cut.kind)?cut.base+tr('塁')+' · '+team.name:cut.kind==='pressure'||cut.kind==='final-inning'?g.inning+tr('回')+' · '+g.awayScore+' – '+g.homeScore:team.name;
  root.querySelector('button').textContent=tr('スキップ')+' ›';
  Desk.live(root,g,cut,settings.language);
  if(['walkoff','walkoff-party'].includes(cut.kind))stadiumAudio.cheer(1.25,2.4);
  else if(['doubleplay','big-hit','steal'].includes(cut.kind))stadiumAudio.cheer(.62,1.0);
 }
 function skipLiveCut(){
  const g=game,c=g?.broadcastCut;if(!c||g.phase!=='cinematic'||g.paused)return;
  if(onlineMatchActive()&&online.role==='guest'){
   if(online.sync.lock||online.sync.disconnected)return;
   if(online.session?.send({t:'cut-skip',id:c.id,epoch:online.sync.epoch}))$('live-cut').querySelector('button').disabled=true;
  }else if(g.endBroadcastCut()){hideImpact();if(onlineMatchActive())onlineTick(g,true);renderLiveCut(null);}
 }
 $('live-cut').addEventListener('click',skipLiveCut);
 function activateGame(){
  applyLocalDisplay(game,true);
  game.batStylePause=true;game.controlDefenders=true;
  derbyWatch=null;derbyCountdown=-1;const oldVictory=$('derby-victory-overlay');if(oldVictory)oldVictory.hidden=true;renderDerbyIntro(null);const fx=$('derby-spectacle');if(fx)fx.hidden=true;$('derby-watch-bar').hidden=true;
  renderMatchIntro(null);renderLiveCut(null);
  stageResultShown=new Set();stageResultKey='';
  if(!game.umpireMode&&(game.career||game.worldFixture||game.mode==='pennant'||game.mode==='match'&&!game.competition&&!game.apbcFixtureId)){
   game.absRemaining??=2;
   game.absCpuRemaining??=2;
  }
  if(game.isFixture||game.career||game.worldFixture||game.mode==='pennant'||game.mode==='match'){
   game.playChallenges??=2;
   game.playCpuChallenges??=2;
  }
  stopReplay();review.reset();resetPlayFeedback();[...$('bases').children].forEach(e=>e.classList.remove('on'));$('bases').setAttribute('aria-label','走者なし');updatePlayTools();updateChallenge();resetCareerOverlay();changeScreen('game');$('career').hidden=true;queuedBench=false;stadiumAudio.stopEffects();$('apbc-cup').hidden=true;$('home').hidden=true;$('pennant').hidden=true;$('game').hidden=false;$('pause').hidden=false;$('settings').hidden=false;document.querySelector('.controls').classList.toggle('left-handed',settings.leftHanded);history.replaceState({nightball:'home'},'',location.href);history.pushState({nightball:'game'},'',location.href);history.pushState({nightball:'game'},'',location.href);/* v167: two guard entries — one lost popstate must never exit mid-match */window.scrollTo(0,0);renderer.resize();beginGamePreparation();}
 function resumeGame(){try{const snapshot=JSON.parse(localStorage.getItem('nightball.match')||'null');const restored=NightGame.restore(snapshot,onEvent);if(!restored){clearCheckpoint();toast('再開できる試合がありません');return;}closeModal(false);game=restored;saved=false;lastMode=game.competition==='apbc2026'?'apbc':'match';matchContext=lastMode;game.fieldSpeed=settings.fieldSpeed;game.battingAssist=settings.battingAssist;activateGame();onEvent('clear');if(['pitch','windup'].includes(game.phase)){game.setPhase('windup');game.pitch.progress=0;game.pitch.swung=false;game.pitch.cpuActed=false;}else if(game.phase==='result'){const last=game.log.at(-1);if(last)onEvent('message',last);}updateUI();}catch{toast('保存した試合を読み込めませんでした');}}
 let lineupContext='match',pregameTarget=null,matchPickSide='home',matchContext='match',apbcPickSide='own',matchClubGroup=settings.matchTeam?.startsWith('kbo-')?'kbo':settings.matchTeam?.startsWith('npb-')?'npb':'cpbl';
 let career=null,careerSaveWarned=false,careerTab='next',alumni=[];
 try{
  const savedAlumni=JSON.parse(localStorage.getItem(NightCareerLife.archiveKey)||'[]');
  if(Array.isArray(savedAlumni))alumni=savedAlumni.filter(p=>NightCareer.validName(p?.name)&&p.player&&Object.hasOwn(NightCareer.skills,p.mentorSkill));
 }catch{}
 function archiveCareer(){
  if(!career||career.stage!=='retired')return false;
  const profile=NightCareerLife.archive(career);
  try{
   const archive=[profile,...alumni.filter(p=>p.id!==profile.id)].slice(0,16);
   localStorage.setItem(NightCareerLife.archiveKey,JSON.stringify(archive));
   alumni=archive;
   return true;
  }catch{
   toast('OB記録を保存できませんでした');
   return false;
  }
 }
 try{career=NightCareer.restore(JSON.parse(localStorage.getItem(NightCareer.key)||'null'));}catch{}
 function saveCareer(){
  try{localStorage.setItem(NightCareer.key,JSON.stringify({...career.save(),updatedAt:new Date().toISOString()}));}
  catch{if(!careerSaveWarned){toast('キャリアを保存できませんでした');careerSaveWarned=true;}}
 }
 let world=null,worldCountry='',worldAlumni=[],worldPickerOpen=false,worldCreating=null;
 let worldActive=false;
 const worldStore=NightCareerWorldSave;
 try{world=NightCareerWorldSlots.load();}catch{toast('キャリアの保存枠を読み込めませんでした。データは削除していません');}
 try{worldAlumni=JSON.parse(localStorage.getItem(NightCareerWorld.alumniKey)||'[]');}catch{}
 function saveWorld(){
  try{if(NightCareerWorldSlots.save(world))return true;throw Error('slot save failed');}
  catch{toast('選手キャリアを保存できませんでした');return false;}
 }
 function worldDashboard(){
  worldActive=true;trackScreen('career');
  resetCareerOverlay();closeModal(false);
  if(game?.worldFixture||game?.career){stadiumAudio.stopEffects();game=null;}
  const y=changeScreen('career',worldPickerOpen?'career-slots':'career-world');
  for(const id of ['home','game','pennant','apbc-cup','pause'])$(id).hidden=true;
  if(world&&!worldPickerOpen){NightCareerWorldSuccess.activate(world);saveWorld();}
  $('career').innerHTML=worldPickerOpen?NightCareerWorldView.slots(NightCareerWorldSlots.list(),!!career):
   world?NightCareerWorldView.dashboard(world,!!career):NightCareerWorldView.setup(worldCountry,!!career,worldAlumni);
  $('career').hidden=false;
  history.replaceState({nightball:'career'},'',location.href);
  restorePageScroll(world&&!worldPickerOpen?0:y);
 }
 $('career').addEventListener('submit',e=>{
  if(e.target.id!=='world-create'||world)return;
  e.preventDefault();
  const f=Object.fromEntries(new FormData(e.target));
  try{
   world=new NightCareerWorld({...f,name:f.name.trim(),country:worldCountry,growth:+f.growth,short:f.season==='short'});
   const recent=worldAlumni.find(a=>a.country===worldCountry);
   if(recent)world.note('入学式でOBの'+recent.name+'が新入生を激励');
  }catch(error){toast(error.message);return;}
  const committed=NightCareerWorldSlots.create(world,worldCreating);
  if(!committed){world=null;toast('新しい保存枠に保存できませんでした。既存データは残っています');return;}
  worldCreating=false;worldPickerOpen=false;worldCountry='';worldDashboard();
 });
 function worldAction(e){
  const b=e.target.closest('[data-world-action]');
  if(!b)return;
  unlockAudio();
  const action=b.dataset.worldAction,v=b.dataset.value;
  if(action==='home'){home();return;}
  if(action==='legacy'){careerTab='next';careerDashboard();return;}
  if(action==='slots'){
   if(world&&!saveWorld())return;
   worldPickerOpen=true;worldDashboard();return;
  }
  if(action==='slots-close'){
   worldPickerOpen=false;worldCreating=false;
   try{world=NightCareerWorldSlots.load();}catch{toast('保存枠の読み込みに失敗しました');}
   worldDashboard();return;
  }
  if(action==='slot-open'){
   if(world&&!saveWorld())return;
   const selected=NightCareerWorldSlots.open(+v);
   if(!selected){toast('この選手データは読み込めません。既存データは削除していません');return;}
   world=selected;worldPickerOpen=false;worldCreating=false;worldCountry='';
   worldDashboard();return;
  }
  if(action==='slot-create'){
   if(world&&!saveWorld())return;
   if(NightCareerWorldSlots.list().slots.length>=NightCareerWorldSlots.capacity){toast('選手は最大3人までです');return;}
   world=null;worldCountry='';worldPickerOpen=false;worldCreating=+v;
   worldDashboard();return;
  }
  if(action==='country'){worldCountry=v;worldDashboard();return;}
  const w=world;
  if(!w)return;
  if(w.success?.pending&&action!=='success-choice'&&action!=='result-next'){toast('先にイベントを確認してください');return;}
  if(action==='tab'){NightCareerWorldView.setTab(v);if(v==='skills')NightCareerWorldView.setAbilityTab('basic');worldDashboard();return;}
  if(action==='ability-tab'){NightCareerWorldView.setAbilityTab(v);worldDashboard();return;}
  if(action==='progress-menu'||action==='career-options'||action==='training-open'){
   const key=action==='progress-menu'?'progressMenu':action==='career-options'?'careerOptions':'trainingDeck';
   modal(modalTitle('',action==='progress-menu'?'日程進行':action==='career-options'?'キャリア設定':'練習・休養')+NightCareerWorldView[key](w),'career-world-detail');return;
  }
  if(action==='spotlight-dismiss'){w.spotlight=null;saveWorld();worldDashboard();return;}
  if(action==='music'){musicMenu('world-career');return;}
  if(action==='last-result'){if(w.last)showWorldResult();return;}
  if(action==='result-next'){
   if(screen==='game')worldDashboard();else closeModal(false);
   return;
  }
  if(action==='detail'){
   modal(modalTitle('',({schedule:'日程・大会',skills:'フォーム・特殊能力',players:'選手・成績',life:'契約・生活',international:'国際大会',history:'年表・記録'})[v]||'キャリア詳細')+
    NightCareerWorldView.detail(w,v),'career-world-detail');
   return;
  }
  const Z=NightCareerWorldSuccess;
  const quick=()=>{if(Z.state(w).quickAdvance&&Z.state(w).lastOutcome!=='覚醒'&&!w.health.injury)w.run('training-week');return true;};
  const change={
   'train-direct':()=>Z.direct(w,v,Z.state(w).specialTraining)&&quick(),
   'rest-direct':()=>{if(!Z.action(w,'rest'))return false;if(Z.state(w).quickAdvance)w.run('training-week');return true;},
   advance:()=>{NightCareerWorldView.setTab('home');return w.run(v);},simulate:()=>{NightCareerWorldView.setTab('home');return w.finishDay();},
   'success-action':()=>NightCareerWorldSuccess.action(w,v),
   'success-skill':()=>NightCareerWorldSuccess.skill(w,v),
   'success-choice':()=>NightCareerWorldSuccess.choose(w,v),
   'success-event':()=>NightCareerWorldSuccess.openEvent(w),
   'success-dismiss':()=>{if(!w.success?.inbox)return false;w.success.inbox=null;return true;},
   'success-back':()=>{if(w.success?.pending)return false;NightCareerWorldSuccess.state(w).menu=null;return true;},
   train:()=>w.train(v),form:()=>w.changeForm(v),convert:()=>w.conversion(v),learn:()=>w.learn(v),life:()=>w.lifestyle(v),social:()=>w.lifestyle('social',v),
   'draft-apply':()=>w.draftApply(true),'draft-next':()=>w.draftReveal(false),'draft-all':()=>w.draftReveal(true),
   'draft-sign':()=>w.signDraft(),amateur:()=>w.amateur(v),request:()=>w.openMarket(true),
   refuse:()=>w.refuse(),negotiate:()=>w.negotiate(+v),accept:()=>w.accept(+v),stay:()=>w.stay(),
   retire:()=>{if(!window.confirm(localize('この選手は現役を引退します。続けますか？')))return false;return w.retire();},
   new:()=>{
    worldAlumni=[{name:w.name,country:w.country,games:w.lifetime.g},...worldAlumni].slice(0,16);
    try{localStorage.setItem(NightCareerWorld.alumniKey,JSON.stringify(worldAlumni));}
    catch{toast('OB記録を保存できませんでした');return false;}
    if(!saveWorld())return false;
    worldPickerOpen=true;worldDashboard();return true;
   }
  };
  if(action==='play'){playWorld(v||'self');return;}
  if(change[action]?.()){
   if(action!=='new'){
    const reopenTraining=screen==='career'&&b.closest('#modal-content')&&action==='success-action'&&['quick-toggle','intensity-toggle'].includes(v);
    const keepAbilityScroll=action==='learn'||action==='success-action'&&v?.startsWith('boost:');
    const abilityScroll=window.scrollY;
    saveWorld();worldDashboard();
    if(keepAbilityScroll)restorePageScroll(abilityScroll);
    if(reopenTraining)modal(modalTitle('','練習・休養')+NightCareerWorldView.trainingDeck(w),'career-world-detail');
    if(action==='simulate'&&w.last)showWorldResult();
   }
  }else if(action!=='retire')toast('この操作は現在実行できません');
 }
 $('career').addEventListener('click',worldAction);
 $('modal-content').addEventListener('click',worldAction);
 // v126: swap the loaded game for a career live match defensively. The
 // previous game is dropped BEFORE the new one is built, and construction
 // plus the first UI pass run under a guard: if anything throws, the user
 // lands back on the career dashboard with a message instead of a game
 // screen still showing the previous match behind the career HUD.
 function beginCareerLive(create,fallback){
  stopReplay();review.reset();resetPlayFeedback();game=null;onEvent('clear');
  try{
   const g=create();
   game=g;activateGame();updateUI();
   return g;
  }catch(error){
   console.error('Career match could not start',error);
   game=null;onEvent('clear');fallback();
   toast('試合を開始できませんでした。もう一度お試しください');
   return null;
  }
 }
 function restoreCareerGame(data,options){
  if(!data)return null;
  try{return NightGame.restore(data,onEvent,options);}
  catch(error){console.error('Career match could not be restored',error);return null;}
 }
 function playWorld(chosen){
  const data=world.currentGame;
  const format=data?.state?.career?.format||(data?.state?.mode==='match'?'full':chosen);
  const options=world.liveOptions(format)||(!data&&format==='full'?world.liveOptions('self'):null);
  if(!options)return;
  const mode=options.career?(options.career.pitching?'career-pitch':'career-bat'):'match';
  const difficulty={easy:'casual',normal:'standard',hard:'pro'}[world.difficulty];
  const restored=restoreCareerGame(data,options);
  if(data&&!restored){toast('中断した試合を再開できませんでした');return;}
  closeModal(false);saved=false;lastMode=mode;onEvent('clear');
  const g=beginCareerLive(()=>restored||new NightGame(mode,difficulty,onEvent,{...options,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,
   battingAssist:settings.battingAssist,defenseSpeed:settings.defenseSpeed}),worldDashboard);
  if(!g)return;
  if(g.phase==='career-ready')careerAppearance(g);
 }
 function finishWorld(g){
  if(!saved){
   if(!world?.completeLive(g)){worldDashboard();return;}
   saveWorld();saved=true;
  }
  resetCareerOverlay();
  showWorldResult(g);
 }
 function showWorldResult(g){
  const line=g?lineScoreHTML(buildMatchReport(g)):'';
  modal(`${modalTitle('','試合結果',false)}${NightCareerWorldView.matchResult(world)}${line}
   <button class="primary-button" data-world-action="result-next">キャリアへ戻る</button>`,'career-result');
 }

 let careerLifeTab='leisure',careerDrillAim=null;
 function careerDashboard(){
  worldActive=false;trackScreen('career');
  let content;
  try{content=career?careerDashboardHTML(career,clubBadge,careerTab,careerLifeTab,careerDrillAim):careerSetup(alumni);}
  catch(error){
   console.error('Career screen could not be displayed',error);
   content=`<section class="career-panel" role="alert"><h2>キャリアを表示できませんでした</h2>
    <p>セーブデータは保持されています。</p>
    <button type="button" class="primary-button" data-career-action="tab" data-tab="next">もう一度表示</button>
    <button type="button" class="secondary-button" data-career-action="home">ホームへ戻る</button></section>`;
  }
  resetCareerOverlay();
  closeModal(false);
  if(game?.career){stadiumAudio.stopEffects();game=null;}
  const y=changeScreen('career','career-legacy');
  for(const id of ['home','game','pennant','apbc-cup','pause'])$(id).hidden=true;
  $('career').innerHTML=content;
  $('career').hidden=false;
  $('career').querySelector('.career-heading')?.insertAdjacentHTML('beforeend','<button type="button" class="career-back" data-action="world-dashboard">新キャリア</button>');
  document.querySelector('#career [data-action="world-dashboard"]')?.addEventListener('click',()=>worldDashboard());
  if(career)$('career').querySelector('.career-heading')?.insertAdjacentHTML('beforeend',
   '<button type="button" class="career-back" data-career-action="music">応援歌設定</button>');
  history.replaceState({nightball:'career'},'',location.href);
  restorePageScroll(y);
 }
 $('career').addEventListener('submit',e=>{
  if(e.target.id!=='career-create'||career)return;
  e.preventDefault();
  const form=new FormData(e.target),name=form.get('name').trim();
  if(!NightCareer.validName(name)){
   $('career-error').textContent='名前は16文字以内で、文字・数字・空白・中点・ハイフンが使えます。';
   $('career-error').hidden=false;
   return;
  }
  career=new NightCareer(name,form.get('school'),form.get('style'),form.get('hand'),form.get('position'));
  const mentor=alumni.find(p=>p.id===form.get('mentor'));
  if(mentor)career.mentor={name:mentor.name,skill:mentor.mentorSkill};
  saveCareer();careerDashboard();
 });
 function careerChoiceState(){
  const {skills,fatigue,injury,wallet}=career;
  return {skills:{...skills},fatigue,injury,wallet,role:career.fixture?.role};
 }
 function showCareerChoice(title,detail,before,grade=null){
  const changes=before?Object.entries(career.skills).filter(([key,value])=>before.skills[key]!==value)
   .map(([key,value])=>NightCareer.skills[key]+' '+before.skills[key]+' → '+value+'（+'+(value-before.skills[key])+'）'):[];
  if(before&&before.fatigue!==career.fatigue)changes.push('疲労 '+before.fatigue+'% → '+career.fatigue+'%');
  if(before&&before.injury!==career.injury)changes.push(career.injury?'回復まであと '+career.injury+' 試合相当':'故障から回復');
  if(before&&before.wallet!==career.wallet)changes.push('育成資金 '+NightCareer.money(career.wallet));
  const role=career.fixture?.role;
  if(before?.role&&role&&before.role!==role)changes.push('次戦の起用 '+careerUsage(career,career.fixture));
  career.choiceHistory.push({title,detail:[grade,detail,...changes].filter(Boolean).join(' ／ ')});
  if(career.choiceHistory.length>30)career.choiceHistory.shift();
  saveCareer();
  careerDashboard();
  modal(`${modalTitle('',grade?'練習結果':'行動の結果',false)}<div class="career-choice-result" data-grade="${grade||''}">
   ${grade?`<div class="career-practice-verdict"><h3>${title}</h3>
    <strong class="career-practice-grade">${grade}</strong></div>`:`<h3>${title}</h3>`}
   <div class="career-practice-details">
    ${detail?`<p>${detail}</p>`:''}
    ${changes.length?`<ul>${changes.map(change=>`<li>${change}</li>`).join('')}</ul>`:''}
   </div></div>
   <button class="primary-button" data-action="close">確認して次へ</button>`,grade?'career-practice-result':'career-choice-result');
 }
 $('career').addEventListener('click',e=>{
  const extra=e.target.closest('button[data-extra]');
  if(extra&&career){
   const [kind,id,item,value]=extra.dataset.extra.split(':');
   const E=NightCareerExtras;
   if(kind==='life-tab'){careerLifeTab=id;careerDashboard();return;}
   let outcome=null;
   if(kind==='life')outcome=E.lifeAction(career,id,item,value);
   if(kind==='base')outcome=E.practiceWeekStart(career,id,item);
   if(kind==='practice'&&id==='auto'){careerDrillAim=null;outcome=E.quickDrill(career);}
   if(kind==='answer'){
    if(id==='timing'){
     if(!careerDrillAim)return;
     const elapsed=(performance.now()-careerDrillAim.start)%1100;
     outcome=E.practiceAnswer(career,careerDrillAim.choice,false,elapsed>=440&&elapsed<=800);
     careerDrillAim=null;
    }else if(id==='auto'){
     careerDrillAim=null;outcome=E.practiceAnswer(career,null,true);
    }else{
     careerDrillAim={choice:Number(id),start:0};careerDashboard();careerDrillAim.start=performance.now();
     $('career').querySelector('[data-extra="answer:timing"]')?.focus({preventScroll:true});return;
    }
   }
   if(outcome){saveCareer();careerDashboard();$('career').querySelector('.career-extra-result')?.focus({preventScroll:true});}
   return;
  }
  const b=e.target.closest('button[data-career-action]');
  if(!b)return;
  const key=b.dataset.careerAction;
  const before=['camp','rest'].includes(key)&&career?careerChoiceState():null;
  switch(key){
   case'home':home();return;
   case'music':musicMenu('career');return;
   case'episode':{
    const result=NightCareerExtras.resolveEpisode(career,b.dataset.choice);
    if(result){saveCareer();careerDashboard();
     $('career').querySelector(result.continuing?'#career-story-title':'.career-story-recap')?.focus({preventScroll:true});}
    return;
   }
   case'tab':
    careerDrillAim=null;careerTab=b.dataset.tab;careerDashboard();
    $('career').querySelector('[aria-current="page"]')?.focus({preventScroll:true});
    return;
   case'calendar':{
    const calendar=$('career-calendar');
    calendar?.scrollIntoView({block:'start'});
    calendar?.focus({preventScroll:true});
    return;
   }
   case'activity':
    if(!career?.selectActivity(b.dataset.id))return;
    saveCareer();careerDashboard();
    $('career').querySelector('.career-next .primary-button')?.focus({preventScroll:true});
    return;
   case'tryout':
    if(career?.startSchoolTryout()){saveCareer();careerDashboard();careerPregame();}
    return;
   case'cancel-tryout':
    if(!career?.currentGame&&career?.schoolTryoutFor){career.schoolTryoutFor=null;saveCareer();careerDashboard();}
    return;
   case'play':careerPregame(b.dataset.format);return;
   case'miss':if(career?.missGame())showCareerResult();return;
   case'decline':
    if(career?.declineDraft(b.dataset.id))showCareerChoice(b.dataset.id+'でドラフト再挑戦','選考試合でアピールして、次の指名を目指します。');
    return;
   case'camp':
    if(career?.chooseCamp(b.dataset.id))showCareerChoice(NightCareerLife.camps[b.dataset.id][0],'春季キャンプの選択を反映しました。',before);
    return;
   case'overseas':
    if(career?.goOverseas(b.dataset.id))showCareerChoice('海外キャンプへ参加',NightCareerLife.foreign[b.dataset.id].name+'の選考に進みます。');
    return;
   case'overseas-sign':
    if(career?.signOverseas())showCareerChoice('海外球団と契約','海外リーグに1年間参加します。');
    return;
   case'overseas-return':
    if(career?.returnHome())showCareerChoice('台湾球界に復帰','来季の契約を確認できます。');
    return;
   case'retire':
    if(!career?.canRetire)return;
    modal(`${modalTitle('','引退しますか？')}<p>通算成績とライバルとの対戦はOB記録に保存されます。</p>
     <button class="primary-button" data-action="career-retire">現役を引退する</button>
     <button class="secondary-button" data-action="close">戻る</button>`,'career-retire');
    return;
   case'new-career':
    if(!archiveCareer())return;
    career=null;careerTab='next';
    try{localStorage.removeItem(NightCareer.key);}catch{}
    careerDashboard();return;
   case'auto-series':{
    const results=NightCareerExtras.autoFixtures(career);
    if(!results.length)return;
    if(results.length>1)career.last.events=[...(career.last.events||[]),...results.slice(0,-1).map(r=>
     r.label+' '+r.team+' '+r.score.own+'–'+r.score.opp+' '+r.opponent)];
    showCareerResult();return;
   }
   case'skip':
    if(!career?.skip())return;
    showCareerResult();return;
   case'apbc':
    if(career?.startAPBC())showCareerChoice('台湾代表に合流','APBCの初戦に向けて準備します。');
    return;
   case'rest':
    if(career?.rest())showCareerChoice('休養',null,before);
    return;
   case'sign':
    if(career?.signDraft(Number(b.dataset.offer)))
     showCareerChoice(NightTeams.get(career.clubId).name+'に入団',NightCareer.levels[career.level]+' · 年俸 '+NightCareer.money(career.pay));
    return;
   case'negotiate':{
    const result=career?.counterOffer(Number(b.dataset.offer));
    if(!result)return;
    const offer=career.offers[Number(b.dataset.offer)];
    showCareerChoice('年俸交渉',result+'。提示額 '+NightCareer.money(offer.pay));
    return;
   }
   case'offer':{
    const index=Number(b.dataset.offer),offer=career?.offers[index];
    if(!offer)return;
    modal(`${modalTitle('','来季の契約を確認')}<p>${NightTeams.get(offer.clubId).name} · 年俸 ${NightCareer.money(offer.pay)} · ${offer.years||1}年</p>
    <button class="primary-button" data-action="career-contract" data-offer="${index}">契約して次の年へ</button>
    <button class="secondary-button" data-action="close">条件の比較に戻る</button>`,'career-contract');
    return;
   }
   case'reset':
    modal(`${modalTitle('','新しい選手を作る')}<p>今の選手とキャリアの成績を削除します。</p><button class="primary-button" data-action="career-reset">削除して作り直す</button><button class="secondary-button" data-action="close">戻る</button>`,'career-reset');
    return;
  }
 });
 $('career').addEventListener('change',e=>{
  const input=e.target;
  if(['career-new-school','career-new-position','career-new-style'].includes(input.id)){
   updateCareerSetup(input.form);
   return;
  }
  if(input.id==='career-plan')career.setPlan(...input.value.split('|'));
  else if(input.id==='career-training-plan')career.setTrainingPlan(input.value);
  else if(input.id==='career-role')career.deployAs(input.value);
  else if(input.id==='career-position')career.setPosition(input.value);
  else if(input.id==='career-form')career.setForm(input.value);
  else if(input.id==='career-difficulty')career.setDifficulty(input.value);
  else if(input.id==='career-intro')career.shortIntro=input.value==='short';
  else if(input.id==='career-running')career.manualRunning=input.value==='manual';
  else return;
  saveCareer();careerDashboard();
  $(input.id)?.focus({preventScroll:true});
 });
 function resetCareerOverlay(){
  const overlay=$('career-field-overlay');
  overlay.hidden=true;overlay.innerHTML='';
  $('game').classList.remove('career-presentation');
  for(const id of ['game-canvas','bat-options','pitch-deck','defense-shifts','runner-map','player-card','pitcher-card','field-speed','tactics-tool'])$(id).inert=false;
 }
 function showCareerOverlay(html,focusDelay=0){
  const overlay=$('career-field-overlay');
  overlay.innerHTML=html;
  overlay.hidden=false;
  $('game').classList.add('career-presentation');
  for(const id of ['game-canvas','bat-options','pitch-deck','defense-shifts','runner-map','player-card','pitcher-card','field-speed','tactics-tool'])$(id).inert=true;
  const button=overlay.querySelector('button');
  if(focusDelay)setTimeout(()=>{if(button?.isConnected&&$('modal').hidden)button.focus({preventScroll:true});},focusDelay);
  else button?.focus({preventScroll:true});
 }
 function careerPregame(format='quick'){
  playCareer(format,!career?.currentGame);
 }
 const careerBatLabels={single:'安打',double:'二塁打',triple:'三塁打',hr:'本塁打',walk:'四球',hbp:'死球',strikeout:'三振',
  groundout:'ゴロ',flyout:'フライ',lineout:'ライナー',forceout:'フォースアウト',doubleplay:'併殺打',sacrifice:'犠打',
  error:'失策で出塁',out:'アウト'};
 function careerAppearance(g){
  if(screen!=='game'||g!==game||g.phase!=='career-ready')return;
  const pitching=g.defending,score=g.userScore-g.opponentScore;
  const runners=g.bases.map((occupied,i)=>occupied?['一塁','二塁','三塁'][i]:null).filter(Boolean);
  const inning=g.inning+'回'+(g.half==='top'?'表':'裏');
  const difference=score===0?'同点':Math.abs(score)+'点'+(score>0?'リード':'を追う');
  const changes=Array.isArray(g.career.simulatedRuns)?g.career.simulatedRuns:[];
  const startingLead=changes.reduce((lead,e)=>lead+(e.side===g.userSide?-e.runs:e.runs),score);
  let lead=startingLead;
  const latest=changes.map(e=>{
   const previousLead=lead,friendly=e.side===g.userSide;
   lead+=friendly?e.runs:-e.runs;
   const turnaround=(friendly?previousLead<=0&&lead>0:previousLead>=0&&lead<0)?'で勝ち越し':
    (lead===0&&previousLead!==0)?'で同点':(friendly&&previousLead<lead&&lead<0)?'を返す':'';
   return e.inning+'回'+(e.side==='home'?'裏に':'表に')+(friendly?'味方':'相手')+'が'+e.runs+'点'+turnaround;
  });
  const opponent=pitching?g.batter:g.pitcher;
  const sub=g.career.completed===0&&(['pinch','defense','school-relief','fireman','setup','mop','closer'].includes(g.career.role));
  const history=g.career.atBats||[];
  const names={home:g.teams.home.name,away:g.teams.away.name},totals={home:g.homeScore,away:g.awayScore};
  const line={home:g.home,away:g.away,unknown:{
   home:NightCareerLeagues.missingRuns(g.home,g.homeScore),away:NightCareerLeagues.missingRuns(g.away,g.awayScore)}};
  const announce=sub&&!g.career.shortIntro;
  showCareerOverlay(`<div class="career-field-content${announce?' career-with-entrance':''}">
   ${sub?`<p class="career-substitution">${pitching?'投手交代':g.career.role==='defense'?'途中出場':'代打'}　<strong>${g.worldFixture?world.name:career.name}</strong></p>`:''}
   <div class="career-field-details">${careerScoreboard(names,totals,line,g.inning,changes)}
   <div class="career-field-panel career-field-context">
   <h2 class="career-field-situation">${inning} <span>${difference}</span></h2>
   <p class="career-field-runners">${g.outs}アウト · ${runners.length===3?'満塁':runners.join('・')||'走者なし'}</p>
   <p class="career-field-opponent">${pitching?'先頭打者':'相手投手'}　<strong>${opponent.name}</strong></p>
   ${g.career.trainingGoal?`<p class="career-field-note">練習の課題　${NightCareerExtras.curricula[g.career.trainingGoal]?.cue||''}</p>`:''}
   ${latest.length?`<p class="career-field-note">${latest.join(' ／ ')}</p>`:''}
   ${history.length?`<p class="career-field-note">今日の打席　${history.map(a=>'第'+a.number+'打席 '+(careerBatLabels[a.kind]||'打席終了')).join(' ／ ')}</p>`:''}
   </div>
   <button class="career-field-button" data-field-action="appearance">${pitching?'マウンドへ':'打席へ'}</button>
   </div></div>`,announce?360:0);
 }
 $('career-field-overlay').addEventListener('click',e=>{
  const key=e.target.closest('[data-field-action]')?.dataset.fieldAction;
  if(key==='cancel'){careerDashboard();return;}
  if(key==='start'&&game?.phase==='career-pregame'){
   resetCareerOverlay();game.setPhase('intro');showCareerIntro();updateUI();return;
  }
  if(key==='appearance'&&game?.phase==='career-ready'&&!game.paused&&$('modal').hidden){
   resetCareerOverlay();game.acknowledgeCareerAppearance();$('game-canvas').focus({preventScroll:true});
  }
 });
 function showCareerIntro(){
  if(!game.career.shortIntro)game.message('PLAY BALL',game.teams.home.name+' vs '+game.teams.away.name,game.career.label,'career-intro');
 }
 function playCareer(format='quick',pregame=false){
  if(!career||career.injury>=2&&!career.currentGame)return;
  const data=career.currentGame,options=career.gameOptions(data?.state?.career?.format||format);
  if(!options)return;
  Object.assign(options.career,{presentation:true,shortIntro:career.shortIntro||matchMedia('(prefers-reduced-motion: reduce)').matches});
  const mode=options.career.pitching?'career-pitch':'career-bat';
  const difficulty={relaxed:'casual',challenging:'standard',expert:'pro'}[career.difficulty]||'standard';
  const restored=restoreCareerGame(data,options);
  if(data&&!restored){toast('中断データを読み込めなかったため、この試合を最初から開始します');}
  closeModal(false);unlockAudio();saved=false;lastMode=mode;onEvent('clear');
  const started=beginCareerLive(()=>{
   const created=restored||new NightGame(mode,difficulty,onEvent,{...options,fieldSpeed:settings.fieldSpeed,
    battingAssist:settings.battingAssist&&career.difficulty!=='expert'});
   if(created.field&&['field','result'].includes(created.phase)&&created.mode==='career-bat')created.career.queuedRunningMode=options.manualRunning;
   else created.manualRunning=options.manualRunning;
   if(pregame)created.setPhase('career-pregame');
   return created;
  },careerDashboard);
  if(!started)return;
  if(pregame){
   const f=career.fixture,{home,away}=game.teams;
   const date=NightCareerLeagues.calendar(career,f)?.next;
   const title=f.gameName.split('・'),round=title.length>1?title.pop():null;
   showCareerOverlay(`<div class="career-field-content career-field-pregame">
    <div class="career-field-panel career-field-matchup">
    <p class="career-field-competition">${date?date+' · ':''}${title.join('・')}</p>
    ${round?`<h2 class="career-field-round">${round}</h2>`:''}
    <div class="career-field-teams"><strong>${home.name}</strong><span>VS</span><strong>${away.name}</strong></div>
    <p class="career-field-opponent">${game.park.name}${game.park.school?' · 両翼 '+game.park.corner+' m / 中堅 '+game.park.center+' m':''}</p>
    <p class="career-field-role"><strong>${career.name}</strong>　${careerUsage(career,f)}</p>
    ${career.injury?'<p class="career-field-note">軽い故障を抱えて出場</p>':''}
    </div>
    <button class="career-field-button" data-field-action="start">試合開始</button>
    <button class="career-field-back" data-field-action="cancel">キャリアへ戻る</button></div>`);
   return;
  }
  if(game.phase==='intro')showCareerIntro();
  if(restored&&restored.phase==='result'){
   const last=game.log.at(-1);
   if(last)onEvent('message',last);
  }
  if(game.phase==='career-ready')careerAppearance(game);
 }
 function finishCareer(g){
  if(!career?.complete(g)){careerDashboard();return;}
  saved=true;showCareerResult();
 }
 function showCareerResult(){
  resetCareerOverlay();
  saveCareer();
  modal(`${modalTitle('',career.last.label==='紅白戦・出場選考'?'紅白戦の選考結果':'試合結果',false)}${careerResult(career)}
   <button class="primary-button" data-action="career-dashboard">次へ</button>`,'career-result');
 }
 const Tournament=NightAPBCTournament;
 let tournament=null,apbcDraftTeam='apbc-taipei',apbcDraftInnings=1,apbcDraftRosters={},apbcSelection=null;
 try{tournament=Tournament.restore(JSON.parse(localStorage.getItem('nightball.apbc-tournament')||'null'));}catch{}
 function saveTournament(){
  try{localStorage.setItem('nightball.apbc-tournament',JSON.stringify(tournament.snapshot()));}
  catch{toast('大会データを保存できませんでした');}
 }
 function apbcHub(){
  matchContext='apbc';
  modal(`${modalTitle('','APBC 2026')}<div class="apbc-event-strip"><b>4代表</b><span>東京ドーム</span></div><div class="apbc-country-line">${NightTeams.international.map(c=>clubBadge(c.id)).join('')}</div>
   ${tournament?`<button class="primary-button" data-action="apbc-dashboard">${tournament.place?'前回の大会結果':'大会を続ける'}<small>　${NightTeams.get(tournament.team).short} · ${tournament.innings}回制</small></button>`:''}
   <button class="${tournament?'secondary':'primary'}-button" data-action="apbc-new">新しい大会</button><button class="secondary-button" data-action="apbc-single">代表対戦（1試合）</button>`,'apbc-hub');
 }
 function apbcDraft(){
  const ids=apbcDraftRosters[apbcDraftTeam]||=Tournament.official(apbcDraftTeam);
  const roster=Tournament.rosterStatus(apbcDraftTeam,ids);
  modal(`${modalTitle('','APBC 大会設定')}<div class="apbc-event-strip"><b>予選3試合＋順位決定戦</b><span>東京ドーム</span></div>
   <h3 class="apbc-section-label">操作する代表</h3><div class="team-select-grid apbc-national-grid apbc-four">${NightTeams.international.map(c=>`<button data-apbc-draft-team="${c.id}" class="${c.id===apbcDraftTeam?'selected':''}" aria-pressed="${c.id===apbcDraftTeam}">${clubBadge(c.id)}<strong>${c.short}</strong></button>`).join('')}</div>
   <h3 class="apbc-section-label">試合の長さ</h3><div class="segmented apbc-length">${[[1,'毎回2アウト満塁'],[9,'延長は無死一・二塁']].map(([n,note])=>`<button data-apbc-draft-innings="${n}" class="${apbcDraftInnings===n?'active':''}" aria-pressed="${apbcDraftInnings===n}">${n}イニング<small>${note}</small></button>`).join('')}</div>
   <button class="secondary-button" data-action="apbc-selection">代表選考　${ids.length}/28人</button>
   <button class="primary-button" data-action="apbc-create" ${roster.valid?'':'disabled'}>大会を開始</button>
   ${tournament&&!tournament.place?'<p class="modal-note">開始すると進行中のAPBC大会を置き換えます。</p>':''}
   <button class="secondary-button" data-action="apbc-hub">戻る</button>`,'apbc-draft');
 }
 function apbcSelectionModal(scroll=null){
  const {team,ids,kind,clubFilter}=apbcSelection,club=NightTeams.get(team),pool=Tournament.pool(team),status=Tournament.rosterStatus(team,ids),official=new Set(Tournament.official(team));
  const expanded=team==='apbc-taipei';
  const visible=pool.filter(p=>(kind==='pitchers'?p.pos==='P':p.pos!=='P')&&(!expanded||clubFilter==='all'||(clubFilter==='registered'?ids.includes(p.id):clubFilter==='other'?!p.sourceClubId:p.sourceClubId===clubFilter)));
  const filters=[['all','全候補'],['registered','登録済み'],...NightTeams.all.map(c=>[c.id,c.short]),['other','海外所属']];
  const renderPlayer=p=>{
   const selected=ids.includes(p.id),rank=NightPlayers.grade(NightSquad.overall(p));
   return `<button class="apbc-register-player ${selected?'registered':''}" data-apbc-register="${p.id}" aria-pressed="${selected}"><span class="apbc-register-check" aria-hidden="true">${selected?'✓':'＋'}</span><span><b>${p.name}</b><small>${p.club||club.short} · ${official.has(p.id)?'実際の代表':'追加候補'}${p.ratingsProvisional?' · 暫定査定':''}</small></span><span class="apbc-register-grade grade-${rank}"><small>${NightSquad.label(p.pos)}</small><b>${rank}</b></span></button>`;
  };
  const focusId=document.activeElement?.dataset.apbcRegister;
  modal(`${modalTitle('','代表選考')}<div class="apbc-register-toolbar"><div>${clubBadge(team)} <b>${club.short}</b><small>野手 ${status.batters} ・ 投手 ${status.pitchers}</small></div><button class="arcade-go" data-action="apbc-selection-done" ${status.valid?'':'disabled'}>${ids.length}/28人 · 決定</button></div>
   <div class="apbc-selection-controls"><div class="segmented"><button class="${kind==='bats'?'active':''}" data-apbc-selection-kind="bats">野手</button><button class="${kind==='pitchers'?'active':''}" data-apbc-selection-kind="pitchers">投手</button></div><button class="text-button" data-action="apbc-official">実際の代表に戻す</button></div>
   <p class="apbc-selection-note">${ids.length===28?'入れ替える選手の登録を外してから追加できます。':'登録には野手9人以上（捕手を含む）・投手2人以上が必要です。'}</p>
   ${expanded?`<label class="apbc-club-filter">所属球団・登録状況<select class="field-select" id="apbc-club-filter">${filters.map(([id,label])=>`<option value="${id}" ${id===clubFilter?'selected':''}>${label}</option>`).join('')}</select></label><p class="apbc-selection-note">${visible.length}人表示 · 大会の年齢・プロ年数制限なし</p>`:''}
   <div class="apbc-register-list">${visible.length?visible.map(renderPlayer).join(''):'<p class="apbc-selection-note">該当する選手がいません。</p>'}</div><button class="secondary-button" data-action="apbc-draft">戻る</button>`,'apbc-selection');
  if(scroll!==null)$('modal-content').scrollTop=scroll;
  if(focusId)requestAnimationFrame(()=>$('modal-content').querySelector(`[data-apbc-register="${CSS.escape(focusId)}"]`)?.focus({preventScroll:true}));
 }
 function apbcResultRow(m){
  const a=NightTeams.get(m.away),h=NightTeams.get(m.home);
  return `<div class="apbc-fixture-row ${[m.away,m.home].includes(tournament.team)?'own':''}"><span>${clubBadge(a.id)}<b>${a.short}</b></span><strong>${m.awayScore??'—'} <i>−</i> ${m.homeScore??'—'}</strong><span><b>${h.short}</b>${clubBadge(h.id)}</span></div>`;
 }
 function apbcDashboard(){
  if(!tournament){apbcHub();return;}
  trackScreen('apbc-cup');
  closeModal(false);const y=changeScreen('apbc-cup');matchContext='apbc';$('home').hidden=true;$('game').hidden=true;$('pennant').hidden=true;$('apbc-cup').hidden=false;$('pause').hidden=true;$('sub').hidden=true;
  history.replaceState({nightball:'apbc-cup'},'',location.href);
  const t=tournament,club=NightTeams.get(t.team),active=t.active,dayLabel=active?.day===3?(active.slot===1?'決勝':'3位決定戦'):`予選 第${t.day+1}戦`;
  const lastDay=t.results.filter(r=>r.day===t.day-1),last=lastDay.find(r=>r.report),result=last&&((last.home===t.team)===(last.homeScore>last.awayScore)?'勝利':'敗戦');
  $('apbc-cup').innerHTML=`<div class="league-heading"><button class="text-button" data-apbc-cup="home">← ホーム</button><h1>APBC 2026</h1></div>
   <div class="league-club-header">${clubBadge(club.id)}<div><h2>${club.short}</h2><small>${t.innings}イニング · ${t.day}/4試合終了</small></div></div>
   <section class="apbc-cup-card apbc-next">${t.place?`<h2>${['','優勝','準優勝','3位','4位'][t.place]}</h2>${last?apbcResultRow(last):''}<button class="secondary-button" data-apbc-cup="new">新しい大会</button>`:`<h2>${dayLabel}</h2>${apbcResultRow(active)}<button class="primary-button" data-apbc-cup="play">${t.currentGame?'試合を再開':'オーダー編成へ'}</button>`}</section>
   ${lastDay.length?`<section class="apbc-cup-card"><h2>${t.day===4?'順位決定戦':`予選 第${t.day}日の結果`}${result?`<small>　${result}</small>`:''}</h2>${lastDay.map(apbcResultRow).join('')}${last?.report?`<details><summary>自チームの試合詳細</summary>${resultReportHTML(last.report)}<details><summary>打撃・投手成績</summary>${playerBoxHTML(last.report,last.home===t.team?'home':'away')}</details></details>`:''}</section>`:''}
   <section class="apbc-cup-card"><h2>予選順位</h2><table class="apbc-standings"><thead><tr><th>順位</th><th>チーム</th><th>勝</th><th>敗</th><th>得失点差</th></tr></thead><tbody>${t.standings.map((r,i)=>`<tr class="${r.id===t.team?'own':''}"><td>${i+1}</td><th>${clubBadge(r.id)}${NightTeams.get(r.id).short}</th><td>${r.w}</td><td>${r.l}</td><td>${r.delta>0?'+':''}${r.delta}</td></tr>`).join('')}</tbody></table><p>同勝数は直接対戦の勝数、得失点差、総得点の順。</p></section>
   ${t.results.length?`<details class="apbc-cup-card"><summary>大会の全結果</summary>${t.results.map(apbcResultRow).join('')}</details>`:''}`;
  restorePageScroll(y);
 }
 function playTournament(ready=false){
  const t=tournament,f=t?.active;if(!f)return;
  const restored=NightGame.restore(t.currentGame,onEvent);
  if(!restored&&!ready){lineupModal('apbc-cup');return;}
  closeModal(false);unlockAudio();saved=false;lastMode='apbc-cup';matchContext='apbc';
  if(restored){
   game=restored;game.fieldSpeed=settings.fieldSpeed;game.battingAssist=settings.battingAssist;
   if(['pitch','windup'].includes(game.phase)){game.setPhase('windup');game.pitch.progress=0;game.pitch.swung=false;game.pitch.cpuActed=false;}
  }else{
   const {config}=lineupConfig('apbc-cup');
   game=new NightGame('match',settings.difficulty,onEvent,{conditionSeed:lineupConditionSeed('apbc-cup',true),competition:'apbc2026',apbcFixtureId:f.id,apbcFinal:f.day===3&&f.slot===1,apbcRoster:{team:t.team,ids:t.roster},homeTeamId:f.home,awayTeamId:f.away,userHome:f.home===t.team,innings:t.innings,park:'tokyo-dome',order:config.order,fielding:config.fielding,pitcher:config.pitcher,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,defenseSpeed:settings.defenseSpeed,battingAssist:settings.battingAssist});
  }
  activateGame();onEvent('clear');
  if(game.phase==='intro')game.message('APBC 2026',f.day===3?(f.slot===1?'決勝':'3位決定戦'):`予選 第${f.day+1}戦`,t.innings===1?'1イニング · 2アウト満塁':'9イニング');
  else if(['result','change'].includes(game.phase)&&game.log.length)onEvent('message',game.log.at(-1));
  updateUI();
 }
 function finishTournament(g){
  if(tournament?.complete(g,buildMatchReport(g))){commit(g);saveTournament();if(g.userScore>g.opponentScore)sound('win');}
  apbcDashboard();
 }
 $('apbc-cup').addEventListener('click',event=>{
  switch(event.target.closest('button')?.dataset.apbcCup){
   case 'play':playTournament();break;
   case 'new':apbcDraft();break;
   case 'home':home();break;
  }
 });
 function setupAPBC(){
  matchContext='apbc';const countries=NightTeams.international;
  if(!countries.some(c=>c.id===settings.apbcTeam))settings.apbcTeam=countries[0].id;
  if(!countries.some(c=>c.id===settings.apbcOpponent)||settings.apbcOpponent===settings.apbcTeam)settings.apbcOpponent=countries.find(c=>c.id!==settings.apbcTeam).id;
  const own=NightTeams.get(settings.apbcTeam),opp=NightTeams.get(settings.apbcOpponent),selected=apbcPickSide==='own'?own:opp;
  modal(`${modalTitle('','APBC 2026')}<div class="apbc-event-strip"><b>4代表対戦</b><span>東京ドーム</span></div><div class="team-versus-picker apbc-versus"><button data-apbc-side="own" class="${apbcPickSide==='own'?'selected':''}"><small>自チーム</small>${clubBadge(own.id)}<b>${own.short}</b></button><span>VS</span><button data-apbc-side="opponent" class="${apbcPickSide==='opponent'?'selected':''}"><small>相手チーム</small>${clubBadge(opp.id)}<b>${opp.short}</b></button></div><div class="team-select-grid apbc-national-grid">${countries.map(c=>`<button data-apbc-club="${c.id}" class="${selected.id===c.id?'selected':''}" aria-pressed="${selected.id===c.id}">${clubBadge(c.id)}<strong>${c.short}</strong></button>`).join('')}</div><div class="apbc-options"><div><label>先攻・後攻</label><div class="segmented">${[[false,'先攻'],[true,'後攻']].map(([home,label])=>`<button data-apbc-home="${home}" class="${settings.apbcUserHome===home?'active':''}" aria-pressed="${settings.apbcUserHome===home}">${label}</button>`).join('')}</div></div><div><label>イニング</label><div class="segmented">${MATCH_INNINGS.map(n=>`<button data-apbc-innings="${n}" class="${settings.apbcInnings===n?'active':''}" aria-pressed="${settings.apbcInnings===n}">${n}回</button>`).join('')}</div></div></div>${lightingField()}<button class="primary-button" data-action="apbc-lineup">オーダー編成へ</button><button class="secondary-button" data-action="apbc-roster">代表選手・能力</button><details class="apbc-data-note"><summary>収録メンバーについて</summary>${countries.map(c=>`<p><b>${c.short}</b> ${c.rosterStatus}<br>${c.rosterSources.map((url,i)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">出典${i+1} ↗</a>`).join(' ')}</p>`).join('')}<p>2026年の個人成績を同じ計算式で換算。守備・肩、未計測の球速・球種はゲーム用推定を含みます。</p></details>`,'apbc');
 }
 function startAPBC(){
  const {club,config}=lineupConfig('apbc'),opponent=NightTeams.get(settings.apbcOpponent),userHome=settings.apbcUserHome!==false;
  clearCheckpoint();closeModal(false);unlockAudio();saved=false;lastMode='apbc';matchContext='apbc';$('distance').textContent='';$('timing-result').textContent='';
  game=new NightGame('match',settings.difficulty,onEvent,{conditionSeed:lineupConditionSeed('apbc',true),competition:'apbc2026',homeTeamId:userHome?club.id:opponent.id,awayTeamId:userHome?opponent.id:club.id,userHome,innings:settings.apbcInnings,park:'tokyo-dome',order:config.order,fielding:config.fielding,pitcher:config.pitcher,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,defenseSpeed:settings.defenseSpeed,battingAssist:settings.battingAssist});activateGame();updateStyle();updateUI();
 }
 const pitchRole=p=>({SP:'先発',RP:'中継ぎ',CP:'抑え'}[p.role]||'先発');
 const positionOptions=['C','1B','2B','3B','SS','LF','CF','RF','DH'];
 // v132 random roster (regular versus only): the drawn clubs and their
 // editable configs live only in memory, keyed by the chosen matchup, so
 // a rematch (a fresh start) draws again and nothing random is ever
 // written into the saved per-club lineups.
 let randomMatch=null;
 function ensureRandomMatch(){
  if(!settings.randomRoster){randomMatch=null;return null;}
  const key=settings.matchTeam+'|'+settings.matchOpponent;
  if(!randomMatch||randomMatch.key!==key){
   const seed=(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0;
   const built=NightRandomRoster.buildMatch(matchClub(settings.matchTeam),matchClub(settings.matchOpponent),NightTeams.matchTeams,seed);
   randomMatch={key,seed,clubs:{[settings.matchTeam]:built.home,[settings.matchOpponent]:built.away},configs:{}};
   for(const id of [settings.matchTeam,settings.matchOpponent]){const c=randomMatch.clubs[id];randomMatch.configs[id]={order:c.startingOrder.slice(),pitcher:0,fielding:{...c.startingFielding}};}
  }
  return randomMatch;
 }
 function randomConfigFor(clubId){
  const rm=ensureRandomMatch();if(!rm)return null;
  const club=rm.clubs[clubId];if(!club)return null;
  const config=rm.configs[clubId],players=NightGame.arrangeLineup(club,config.order,config.fielding);
  config.order=players.map(p=>p.id);config.fielding=Object.fromEntries(players.map(p=>[p.fieldPos,p.id]));
  if(!Number.isInteger(config.pitcher)||!club.pitchers[config.pitcher])config.pitcher=0;
  return {club,config,players};
 }
 function lineupConfig(kind){
  if(kind==='online'){
   const club=onlineOwnClub(online);
   const config=online.myLineup ||= onlineNormalizeLineup(club,{pitcher:online.myPitcher});
   const players=NightSquad.normalize(club,config);
   return {club,config,players};
  }
  if(kind==='apbc-cup'){
   const club=Tournament.club(tournament.team,tournament.roster);
   const config=tournament.lineup ||= {order:club.startingOrder.slice(),pitcher:0,fielding:{...club.startingFielding}};
   const players=NightGame.arrangeLineup(club,config.order,config.fielding);
   config.order=players.map(p=>p.id);config.fielding=Object.fromEntries(players.map(p=>[p.fieldPos,p.id]));
   if(!club.pitchers[config.pitcher])config.pitcher=0;return {club,config,players};
  }
  if(kind==='match'&&settings.randomRoster){const drawn=randomConfigFor(settings.matchTeam);if(drawn)return drawn;}
  const club=kind==='league'?league.clubRoster(league.clubId):kind==='apbc'?NightTeams.get(settings.apbcTeam):matchClub(settings.matchTeam);
  if(kind==='apbc'){settings.apbcLineups ||= {};if(!settings.apbcLineups[club.id])settings.apbcLineups[club.id]={order:club.startingOrder.slice(),pitcher:0,fielding:{...(club.startingFielding||{})}};const config=settings.apbcLineups[club.id],players=NightGame.arrangeLineup(club,config.order,config.fielding);config.order=players.map(p=>p.id);config.fielding=Object.fromEntries(players.map(p=>[p.fieldPos,p.id]));if(!club.pitchers[config.pitcher])config.pitcher=0;return {club,config,players};}
  if(kind!=='league'&&!settings.matchLineups[club.id])settings.matchLineups[club.id]={order:club.id==='owls'?settings.order.slice():(club.startingOrder||club.batters.slice(0,9).map(p=>p.id)),pitcher:club.id==='owls'?settings.pitcher:(NightPlayers.defaultPitcherIndex?.(club)??0),fielding:club.id==='owls'?undefined:{...(club.startingFielding||{})}};
  const config=kind==='league'?league:settings.matchLineups[club.id],players=NightGame.arrangeLineup(club,config.order,config.fielding);
  config.order=players.map(p=>p.id);config.fielding=Object.fromEntries(players.map(p=>[p.fieldPos,p.id]));
  if(!Number.isInteger(config.pitcher)||!club.pitchers[config.pitcher])config.pitcher=0;
  return {club,config,players};
 }
 let reliefSelection=null;
 function unifiedPitchers(kind){return ['match','online'].includes(kind)&&!(kind==='online'&&(online?.realBoard||online?.variety||online?.draftEnabled));}
 function reliefPregameState(kind,club,config){
  const innings=kind==='online'&&online?.role==='guest'?online.config?.innings||settings.innings:settings.innings;
  const limit=NightGame.reliefLimit(innings),staff=club.pitchers,ids=NightGame.reliefSelections(club,config.pitcher,innings,config.reliefPitchers);
  const starter=staff[config.pitcher],eligible=staff.filter((p,i)=>i!==config.pitcher&&p.role!=='SP');
  return {innings,limit,ids,eligible,staff,starter,key:JSON.stringify([kind,club.id,config.pitcher,innings])};
 }
 function pitcherExchangeAllowed(state,from,to){
  if(!from||!to||from===to)return false;
  const a=state.staff.find(p=>p.id===from),b=state.staff.find(p=>p.id===to);
  if(!a||!b)return false;
  if(state.starter?.id===from||state.starter?.id===to)return true;
  if(state.ids.includes(from)===state.ids.includes(to))return false;
  return (state.ids.includes(from)?b:a).role!=='SP';
 }
 function pitcherCardMetrics(p){
  const c=NightPlayers.grade(p.control),t=NightPlayers.grade(p.stamina);
  return `<span class="relief-metrics"><b title="球速">${p.velocity??'—'}</b><b title="コントロール" class="grade-${c}">${c}</b><b title="スタミナ" class="grade-${t}">${t}</b></span>`;
 }
 function reliefPregame(kind,club,config,seed){
  if(!unifiedPitchers(kind))return '';
  const state=reliefPregameState(kind,club,config),{limit,ids,staff,starter,key}=state;
  const picked=reliefSelection?.key===key?staff.find(p=>p.id===reliefSelection.id):null;
  const card=(p)=>{
   const inspecting=picked?.id===p.id,selected=inspecting&&reliefSelection.armed,target=picked&&reliefSelection.armed&&pitcherExchangeAllowed(state,picked.id,p.id);
   return `<div class="relief-row"><span class="ui-drag-handle" data-relief-handle="${uiEscape(p.id)}" aria-label="${uiEscape(p.name)}を移動">⠿</span><button type="button" class="squad-player tone-pitcher relief-card ${p.role==='SP'?'pitch-role-sp':'pitch-role-rp'} ${selected?'chosen':inspecting?'inspecting':''} ${target?'relief-target':''}" data-relief-id="${uiEscape(p.id)}" data-relief-kind="${kind}" data-relief-role="${uiEscape(p.role||'')}" aria-pressed="${selected}" aria-label="${uiEscape(p.name)}・${pitchRole(p)}・球速${p.velocity}・制球${NightPlayers.grade(p.control)}・スタミナ${NightPlayers.grade(p.stamina)}">
    <span class="relief-card-body"><span class="relief-identity">${fittedName(p.name)}${lineupConditionFace(seed,p)}</span>${pitcherCardMetrics(p)}</span>
   </button></div>`;
  };
  const bench=ids.map(id=>staff.find(p=>p.id===id)).filter(Boolean),outside=staff.filter(p=>p.id!==starter?.id&&!ids.includes(p.id));
  return `<section class="setup-section relief-pregame"><h3 class="pf-section-label">投手編成</h3>${picked&&reliefSelection.armed?`<p class="editor-hint relief-hint" role="status">${uiEscape(picked.name)}を選択中</p>`:''}<div class="squad-board relief-board"><section class="squad-column"><h3>先発</h3><div class="relief-starter">${starter?card(starter):''}</div><h3>ベンチ入り <small>${bench.length}/${limit}人</small></h3><div class="squad-list" data-relief-column="in">${bench.map(card).join('')||'<p class="modal-note">該当なし</p>'}</div></section><section class="squad-column reserves"><h3>ベンチ外 <small>${outside.length}人</small></h3><div class="squad-list" data-relief-column="out">${outside.map(card).join('')||'<p class="modal-note">該当なし</p>'}</div></section></div><button type="button" class="secondary-button" data-relief-auto="${kind}">控え投手をおまかせ</button></section>`;
 }
 function refreshReliefPregame(kind){
  const root=$('modal-content'),outer=(root.querySelector('.pf-body')||root).scrollTop,saved=Object.fromEntries([...root.querySelectorAll('[data-relief-column]')].map(e=>[e.dataset.reliefColumn,e.scrollTop]));
  if(modalKind==='match-pitchers'||modalKind==='online-pitchers')matchPitchers(kind);
  else lineupModal(kind,null,root.scrollTop);
  for(const e of root.querySelectorAll('[data-relief-column]'))e.scrollTop=saved[e.dataset.reliefColumn]||0;
  (root.querySelector('.pf-body')||root).scrollTop=outer;
 }
 function pitcherExchange(kind,from,to){
  if(!unifiedPitchers(kind))return false;
  const {club,config}=lineupConfig(kind),state=reliefPregameState(kind,club,config);
  if(!pitcherExchangeAllowed(state,from,to))return false;
  const {starter,ids,innings}=state;
  if(starter.id===from||starter.id===to){
   const next=starter.id===from?to:from,slot=ids.indexOf(next);
   if(slot>=0){if(starter.role!=='SP')ids[slot]=starter.id;else ids.splice(slot,1);}
   config.pitcher=club.pitchers.findIndex(p=>p.id===next);
  }else{
   const inside=ids.includes(from)?from:to,outside=inside===from?to:from;
   ids[ids.indexOf(inside)]=outside;
  }
  config.reliefPitchers=NightGame.reliefSelections(club,config.pitcher,innings,ids);
  const {key}=reliefPregameState(kind,club,config);
  reliefSelection={key,id:to,armed:false};editorDetail=to;editorSelection=null;editorInspection=null;
  if(kind==='online')onlineBeginEdit();saveLineup(kind);sound('tap');refreshReliefPregame(kind);return true;
 }
 function reliefPick(kind,id){
  if(!unifiedPitchers(kind))return;
  const {club,config}=lineupConfig(kind),state=reliefPregameState(kind,club,config),{staff,key}=state;
  if(!staff.some(p=>p.id===id))return;
  const first=reliefSelection?.key===key&&staff.some(p=>p.id===reliefSelection.id)?reliefSelection.id:null;
  editorDetail=id;editorSelection=null;editorInspection=null;
  if(first===id){reliefSelection={key,id,armed:!reliefSelection.armed};refreshReliefPregame(kind);return;}
  if(first&&reliefSelection.armed&&pitcherExchange(kind,first,id))return;
  reliefSelection={key,id,armed:false};refreshReliefPregame(kind);
 }
 function saveLineup(kind){if(kind==='online'){online.myPitcher=lineupConfig('online').config.pitcher;onlineSendClub();return;}if(kind==='match'&&settings.randomRoster&&randomMatch)return;if(kind==='league')saveLeague();else if(kind==='apbc-cup')saveTournament();else if(kind==='apbc')save();else{const {club,config}=lineupConfig('match');if(club.id==='owls'){settings.order=config.order.slice();settings.pitcher=config.pitcher;}save();}}
 // Draw each pending fixture once; changing a lineup or reopening it
 // never rerolls form. The same seed is consumed by the actual match.
 let lineupConditionSerial=0;
 const lineupConditionSeeds=new Map();
 function lineupConditionKey(kind){
  if(kind==='match')return 'match/'+settings.matchTeam+'/'+settings.matchOpponent;
  if(kind==='apbc')return 'apbc/'+settings.apbcTeam+'/'+settings.apbcOpponent;
  if(kind==='league'){const f=(!league?.postseason&&league?.preseasonActive?league.preseasonFixture:league?.activeFixture);return f?'league/'+league.id+'/'+league.season+'/'+league.clubId+'/'+f.id:null;}
  if(kind==='apbc-cup'){const f=tournament?.active;return f?'apbc-cup/'+tournament.team+'/'+f.id:null;}
  return null;
 }
 function lineupConditionSeed(kind,consume=false){
  if(kind==='online')return online?.conditionSeed||null;
  const key=lineupConditionKey(kind);if(!key)return null;
  if(kind==='league')return key;
  if(!lineupConditionSeeds.has(key)){
   if(lineupConditionSeeds.size>=32)lineupConditionSeeds.delete(lineupConditionSeeds.keys().next().value);
   lineupConditionSeeds.set(key,Date.now()+'/'+(++lineupConditionSerial)+'/'+Math.random().toString(36).slice(2));
  }
  const seed=lineupConditionSeeds.get(key);if(consume)lineupConditionSeeds.delete(key);return seed;
 }
 function lineupConditionFace(seed,p){
  if(seed==null)return '';
  const level=NightGame.conditionForSeed(seed,p),info=NightGame.conditionInfo(level);
  return `<svg class="lineup-condition-face" data-condition="${level}" role="img" aria-label="${info.label}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.6" fill="${info.color}" stroke="#173452" stroke-width=".7"/><circle cx="8.4" cy="9.6" r="1.35" fill="#18243b"/><circle cx="15.6" cy="9.6" r="1.35" fill="#18243b"/><path d="${info.mouth}" fill="${level>=2?'#18243b':'none'}" stroke="#18243b" stroke-width="1.6" stroke-linecap="round"/></svg>`;
 }
 const positionNames={P:'投手',C:'捕手','1B':'一塁手','2B':'二塁手','3B':'三塁手',SS:'遊撃手',LF:'左翼手',CF:'中堅手',RF:'右翼手',DH:'指名打者'};
 // Keep underlying 0–100 values and full-position membership unchanged.
 // The visible label uses the Round 3 aptitude thresholds, not raw numbers.
 function positionGrade(n){
  if(!Number.isFinite(n))return '?';
  if(n<=0)return '－';
  return n>=90?'S':n>=80?'A':n>=70?'B':n>=60?'C':n>=50?'D':n>=40?'E':n>=20?'F':'G';
 }
 function positionSuitabilityList(p){
  const map=globalThis.NightPositions26,values=map?.get(p)||{};
  return Object.keys(positionNames).filter(pos=>p.pos===pos||p.positions?.includes(pos)||map?.full(p,pos)||Number.isFinite(values[pos])&&values[pos]>0);
 }
 function positionSuitabilityRank(p,pos){
  const n=globalThis.NightPositions26?.get(p)?.[pos];
  if(pos==='DH'&&!Number.isFinite(n))return '';
  return positionGrade(n);
 }
 function positionBadge(pos,p=null){
  const rank=p?positionSuitabilityRank(p,pos):'';
  return `<span class="lineup-pos-badge compact-pos ${p?'aptitude-tile':''} tone-${NightSquad.tone(pos)}" aria-label="${positionNames[pos]||NightSquad.label(pos)}${rank?' '+rank:''}"><span class="position-symbol">${NightSquad.label(pos)}</span>${p?`<b class="aptitude-grade grade-${rank||'unknown'}">${rank||'－'}</b>`:''}</span>`;
 }
 function showLineupAbility(){
  const details=$('modal-content').querySelector('.editor-player-detail');
  if(!details||$('lineup-ability'))return;
  const dialog=document.createElement('dialog');
  dialog.id='lineup-ability';
  const heading=document.createElement('h2');
  heading.textContent=details.querySelector('summary').textContent;
  const back=document.createElement('button');
  back.type='button';back.className='pf-primary';back.textContent=localize('戻る');
  back.onclick=()=>dialog.close();
  dialog.append(heading);
  for(const child of details.children)if(child.tagName!=='SUMMARY')dialog.append(child.cloneNode(true));
  dialog.append(back);
  const trigger=$('modal-content').querySelector('[data-lineup-ability]');
  dialog.addEventListener('close',()=>{dialog.remove();trigger?.focus({preventScroll:true})},{once:true});
  $('modal-content').append(dialog);dialog.showModal();dialog.scrollTop=0;
 }
 function lineupPreview(p,seed,assigned=null){
  const pitcher=p.pos==='P',info=seed==null?null:NightGame.conditionInfo(NightGame.conditionForSeed(seed,p));
  const ratings=pitcher?rankTile('制球',p.control)+rankTile('スタミナ',p.stamina):batRatings(p);
  const club=NightTeams.get(p.teamId),portrait=club?.customModel==='momonga'?'<img src="'+uiEscape(club.logo)+'" alt="" width="27" height="27" style="object-fit:contain;flex-shrink:0">':'';
  return `<section class="editor-preview lineup-live-preview" data-preview-player="${uiEscape(p.id)}" aria-live="polite"><div class="lineup-preview-heading"><span class="lineup-preview-identity">${portrait}${lineupConditionFace(seed,p)}${fittedName(p.name,'strong','editor-selected-name')}${info?`<small class="lineup-condition-label">${info.label}</small>`:''}</span><small class="lineup-preview-number">#${p.no} · ${p.hand==='S'?'両':p.hand==='L'?'左':'右'}${pitcher?'投':'打'}${pitcher?' '+p.velocity+'km/h':''}</small></div><div class="lineup-pos-strip">${assigned?`<span class="lineup-pos-caption">守備位置</span>${positionBadge(assigned)}`:''}<span class="lineup-pos-caption">適性</span>${positionSuitabilityList(p).map(pos=>positionBadge(pos,p)).join('')}<button type="button" data-lineup-ability aria-haspopup="dialog">${homeWord('能力詳細','能力詳情','능력 상세')} ›</button></div><span class="rating-tiles">${ratings}</span></section>`;
 }
 let editorSelection=null,editorDetail=null,editorInspection=null;
 function fittedName(name,tag='span',className='squad-name'){
  const units=Array.from(name).reduce((sum,ch)=>sum+(/[MW@%]/u.test(ch)?1.08:/[\u0000-\u007f]/u.test(ch)?.83:1),.28);
  return `<${tag} class="${className} fit-player-name"><span style="--player-name-units:${units}">${name}</span></${tag}>`;
 }

 function defensiveFit(reserve,active){
  if(!reserve||!active)return '';
  const pos=active.fieldPos||active.pos,map=globalThis.NightPositions26;
  if(!positionOptions.includes(pos)||pos==='DH')return '';
  if(map?map.full(reserve,pos):reserve.pos===pos||reserve.positions?.includes(pos))return 'fit-full';
  return pos!=='C'&&map?.get(reserve)?.[pos]>0?'fit-partial':'';
 }
 function defensePicks(g,side,can){
  const active=g.lineups[side],bench=g.bench();
  const column=(players,out)=>players.map(p=>{
   const pos=out?p.fieldPos||p.pos:p.pos;
   const disabled=!can||!g.defending||g.phase==='windup'||(out&&['P','DH'].includes(pos));
   const select=out?`<select data-bench-position="${uiEscape(p.id)}" aria-label="${uiEscape(p.name)}の守備位置" ${!can||pos==='P'?'disabled':''}>${(pos==='P'?['P']:positionOptions).map(k=>`<option value="${k}" ${k===pos?'selected':''}>${positionOption(p,k)}</option>`).join('')}</select>`:'';
   return `<div class="def-row"><button type="button" data-def-pick="${uiEscape(p.id)}" data-out="${out}" aria-pressed="false" ${disabled?'disabled':''}>${uiEscape(p.name)}<small>${out?'':NightSquad.label(pos)+' · '}${batSkills(p)}</small></button>${select}</div>`;
  }).join('');
  return `<p class="bench-window-note">${g.defending?'選手を2人タップ':'守備時に交代できます'}　｜　ミート・パワー・走力</p><div class="def-picks"><section><h4>出場中</h4><div class="def-col">${column(active,true)}</div></section><section><h4>控え</h4><div class="def-col">${column(bench,false)||'控えなし'}</div></section></div><button type="button" class="def-confirm" data-def-confirm disabled>出場中と控えから1人ずつ選択</button>`;
 }
 function defensePick(b){
  const root=$('modal-content'),buttons=[...root.querySelectorAll('[data-def-pick]')];
  const select=b.getAttribute('aria-pressed')!=='true',active=game.lineups[game.userSide],bench=game.bench();
  for(const item of buttons)if(item.dataset.out===b.dataset.out)item.setAttribute('aria-pressed',String(item===b&&select));
  const chosen=out=>buttons.find(item=>item.dataset.out===String(out)&&item.getAttribute('aria-pressed')==='true')?.dataset.defPick;
  const a=active.find(p=>p.id===chosen(true)),r=bench.find(p=>p.id===chosen(false));
  for(const item of buttons){
   const out=item.dataset.out==='true',p=(out?active:bench).find(q=>q.id===item.dataset.defPick);
   const fit=item.disabled||item.dataset.out===b.dataset.out?'':out?defensiveFit(r,p):defensiveFit(p,a);
   item.classList.remove('fit-full','fit-partial');
   if(fit)item.classList.add(fit);
   item.querySelector('small').dataset.mark=fit==='fit-full'?'◎':fit?'△':'';
  }
  const confirm=root.querySelector('[data-def-confirm]'),fit=defensiveFit(r,a);
  confirm.disabled=!a||!r||((a.fieldPos||a.pos)==='C'&&!fit);
  confirm.dataset.outId=a?.id||'';confirm.dataset.inId=r?.id||'';
  confirm.textContent=!a||!r?'出場中と控えから1人ずつ選択':confirm.disabled?'捕手適性が必要です':`${a.name} → ${r.name}　${fit==='fit-full'?'':fit?'△ ': '適性外 '}交代する`;
 }
 function playerTile(p,{club,slot=null,pos=p.fieldPos||p.pos,selected=false,inspecting=false,fit='',attrs='',disabled=false,conditionSeed=null}={}){
  const grade=NightPlayers.grade(NightSquad.overall(p)),momo=club?.custom&&club.uniformBaseId==='npb-g',displayName=momo?'モモンガ':p.name;
  return `<button class="squad-player tone-${NightSquad.tone(pos)} ${fit} ${selected?'chosen':inspecting?'inspecting':''}" ${attrs} ${disabled?'disabled':''} ${selected?'aria-pressed="true"':'aria-pressed="false"'} aria-label="${slot!=null?slot+1+'番 ':''}${uiEscape(displayName)} ${NightSquad.label(pos)} 総合${grade}" title="総合ランク ${grade}${fit?fit==='fit-full'?' ◎':' △':''}"><span class="squad-rank grade-${grade}">${grade}</span>${fittedName(displayName)}${lineupConditionFace(conditionSeed,p)}${slot==null&&!momo?`<small class="squad-number">#${p.no}</small>`:''}</button>`;
 }
 function editorPick(id){
  const {club,config}=lineupConfig(lineupContext),scroll=$('modal-content').scrollTop;
  editorDetail=id;reliefSelection=null;
  if(!editorSelection){if(editorInspection===id){editorSelection=id;editorInspection=null;}else editorInspection=id;}
  else if(editorSelection===id){editorSelection=null;editorInspection=id;}
  else if(NightSquad.swap(club,config,editorSelection,id)){editorSelection=null;editorInspection=id;saveLineup(lineupContext);sound('tap');}
  else {editorSelection=null;editorInspection=id;}
  lineupModal(lineupContext,id,scroll);
 }
 // Keep the native picker (and every aptitude label) intact. Only the
 // compact closed control displays the position as a single glyph.
 function lineupPositionControl(p){
  const pos=p.fieldPos;
  return `<div class="squad-position squad-position-wrap tone-${NightSquad.tone(pos)}"><span aria-hidden="true" class="squad-position-label">${uiEscape(NightSquad.label(pos))}</span><select class="squad-position-native" data-editor-position="${uiEscape(p.id)}" aria-label="${uiEscape(p.name)}の守備位置">${positionOptions.map(k=>`<option value="${k}" ${k===pos?'selected':''}>${uiEscape(positionOption(p,k))}</option>`).join('')}</select></div>`;
 }
 function lineupModal(kind='match',selectedId=null,scroll=null){
  const listScroll=modalKind==='lineup'?[...$('modal-content').querySelectorAll('.squad-list')].map(e=>e.scrollTop):[];
  if(modalKind!=='lineup'||lineupContext!==kind){editorSelection=null;editorDetail=null;editorInspection=null;}
  lineupContext=kind;const shared=kind==='match'||kind==='online',done=kind==='online'?'online-lineup-done':'ui-lineup-done';const {club,config,players}=lineupConfig(kind),starter=club.pitchers[config.pitcher],bench=club.batters.filter(p=>!config.order.includes(p.id));
  const seed=lineupConditionSeed(kind),selected=[...club.batters,...club.pitchers].find(p=>p.id===(selectedId||editorDetail||editorSelection))||players[0];editorDetail=selected.id;
  const preview=lineupPreview(selected,seed,players.find(p=>p.id===selected.id)?.fieldPos);
  const pickedStarter=players.find(p=>p.id===editorSelection),pickedBench=bench.find(p=>p.id===editorSelection);
  const rows=players.map((p,i)=>`<div class="squad-starter-row"><span class="ui-order-grip" data-editor-handle="${p.id}" aria-label="${i+1}番の選手を移動"><b class="squad-slot">${i+1}</b><span class="ui-drag-handle" aria-hidden="true">⠿</span></span>${playerTile(p,{club,fit:defensiveFit(pickedBench,p),slot:i,conditionSeed:seed,selected:editorSelection===p.id,inspecting:editorInspection===p.id&&!editorSelection,attrs:`data-editor-player="${p.id}" draggable="false"`})}${lineupPositionControl(p)}</div>`).join('');
  const lineupBody=`<div class="editor-toolbar">${kind==='edit'?`<select id="editor-club" class="field-select" aria-label="編成する球団">${NightTeams.matchTeams.map(c=>`<option value="${c.id}" ${c.id===club.id?'selected':''}>${c.short}</option>`).join('')}</select>`:`<span class="editor-club">${clubBadge(club.id,true)}<b>${club.short}</b></span>`}<button class="arcade-go" data-action="${kind==='edit'?'editor-done':shared?done:'lineup-play'}">${kind==='edit'||shared?'決定':'試合開始'}</button></div>${kind==='apbc'?`<p class="apbc-roster-status">${club.rosterStatus}</p>`:''}${editorSelection?`<p class="editor-hint" role="status">${([...players,...bench].find(p=>p.id===editorSelection)?.name||'選択した選手')}を選択中</p>`:''}<div class="squad-board"><section class="squad-column"><h3>スタメン</h3><div class="squad-list">${rows}</div></section><section class="squad-column reserves"><h3>控え <small>${bench.length}人</small></h3><div class="squad-list">${bench.map(p=>`<div class="ui-bench-row"><span class="ui-drag-handle" data-editor-handle="${p.id}" aria-hidden="true">⠿</span>${playerTile(p,{club,fit:defensiveFit(p,pickedStarter),conditionSeed:seed,selected:editorSelection===p.id,inspecting:editorInspection===p.id&&!editorSelection,attrs:`data-editor-player="${p.id}" draggable="false"`})}</div>`).join('')}</div></section></div><div class="editor-actions"><button data-editor-auto>おまかせ</button><button data-editor-reset>リセット</button></div>${unifiedPitchers(kind)?'':`<details class="editor-pitchers" data-ui-section="pitchers"><summary>先発投手 ${lineupConditionFace(seed,starter)}${fittedName(starter.name,'b','editor-starter-name')}<span>${starter.velocity}km/h　▼</span></summary><div class="editor-pitcher-grid">${club.pitchers.map((p,i)=>`<button class="squad-player tone-pitcher ${config.pitcher===i?'chosen':''}" data-lineup-pitcher="${i}" aria-pressed="${config.pitcher===i}"><span class="lineup-pitcher-name">${lineupConditionFace(seed,p)}${fittedName(p.name)}</span><small>${p.velocity}km/h · ${pitchRole(p)}${p.pitchingEstimated?' · 推定':''}</small></button>`).join('')}</div></details>`}${reliefPregame(kind,club,config,seed)}<details class="editor-player-detail" data-ui-section="player-detail"><summary>${fittedName(selected.name+'の能力','span','editor-detail-name')}</summary>${abilityHTML(selected,false)}</details>${shared?'':'<button class="secondary-button" data-action="lineup-back">戻る</button>'}`;
  if(shared)pfScreen('オーダー編成',lineupBody,'lineup',`<button class="pf-primary pf-wide" data-action="${done}">決定</button>`,done,`<div class="lineup-preview-fixed">${preview}</div>`);else modal(modalTitle('',kind.startsWith('apbc')?'APBC オーダー編成':'オーダー編成')+preview+lineupBody,'lineup');
  if(scroll!==null&&!shared)$('modal-content').scrollTop=scroll;
  $('modal-content').querySelectorAll('.squad-list').forEach((e,i)=>e.scrollTop=listScroll[i]||0);
 }
 let benchTab='hit',runnerBase=0,queuedBench=false;
 function requestBench(){if(!game?.isFixture||game.umpireMode||game.phase==='ended')return;if(onlineMatchActive()){if(onlineOwnsMenu()){if(game.substitutionWindow)benchModal();else toast('次の投球前に交代できます');}else onlineRequestMenu('bench');return;}if(game.substitutionWindow&&!(game.defending&&game.phase==='windup')){queuedBench=false;benchModal();}else{queuedBench=true;closeModal(false);game.paused=false;toast('このプレー後にベンチを開きます');updateUI();}}
 function orderedPitchers(g,side,staff){
  return staff.map((p,i)=>{
   const current=i===g.homePitcherIndex,used=current||g.usedPitchers.includes(i);
   const unavailable=g.pennantUnavailable?.[side]?.includes(p.id);
   return {p,i,current,used,unavailable,rank:used||unavailable?3:({RP:0,CP:1}[p.role]??2)};
  }).filter(row=>g.onPitchingRoster(side,row.i)).sort((a,b)=>a.rank-b.rank||a.i-b.i);
 }
 function benchGrade(n){
  const rank=Number.isFinite(n)?NightPlayers.grade(n):'–';
  return `<b class="grade-${rank}" data-no-localize>${rank}</b>`;
 }
 function benchName(g,p,detail){
  const form=Math.max(-2,Math.min(2,g.conditionFor(p)));
  return `<span class="sub-name"><strong data-no-localize>${uiEscape(p.name)}</strong><small>#${p.no??'–'} · ${detail} <i aria-label="調子" style="color:${['#84bfff','#9adfff','#ddd','#ffcf60','#ff8993'][form+2]}">${['↓','↘','→','↗','↑'][form+2]}</i></small></span>`;
 }
 function batSkills(p){return [p.contact,p.power,p.run].map(benchGrade).join('');}
 function reliefPanel(g,side){
  const staff=g.pitchingStaff[side];
  const rows=orderedPitchers(g,side,staff).filter(row=>!row.current).map(({p,i,used,unavailable})=>{
   const pct=g.remainingFor(p,side),status=used?'登板済':unavailable?'登板不可':pitchRole(p);
   return `<button type="button" class="sub-line arms" data-bench-pitch="${i}" ${used||unavailable||!g.canChangePitcher()?'disabled':''}>
    ${benchName(g,p,status+' · '+(p.hand==='L'?'左':'右')+'投')}
    <b>${p.velocity}</b>${benchGrade(p.control)}${benchGrade(p.stamina)}
    <span class="sub-energy">${g.pitchingLine(p,side)?.pitches||0}球<i style="width:${pct}%;background:${energyColor(pct)}"></i></span></button>`;
  });
  return `<section class="sub-list"><div class="sub-line arms"><span>控え投手</span><span>球速</span><span>制球</span><span>スタミナ</span><span>残体力</span></div>${rows.join('')||'<p>控えなし</p>'}</section>`;
 }
 function benchModal(tab=game?.defending?'pitch':'hit'){
  if(!game?.isFixture)return;game.paused=true;benchTab=tab;
  const g=game,side=g.userSide,can=g.substitutionWindow;
  if(!g.bases[runnerBase])runnerBase=Math.max(0,g.bases.findIndex(Boolean));
  const defense=tab==='defense',run=tab==='run';
  let body='';
  if(tab==='pitch')body=reliefPanel(g,side);
  else if(defense)body=defensePicks(g,side,can);
  else{
   const list=g.bench().slice().sort((a,b)=>run?b.run-a.run:b.contact*.6+b.power*.4-a.contact*.6-a.power*.4);
   const runners=g.baseIds.map((id,i)=>{
    const p=g.lineups[side].find(b=>b.id===id);
    return p&&g.bases[i]&&!g.defending?`<button data-runner-base="${i}" aria-pressed="${i===runnerBase}">${i+1}塁 ${uiEscape(p.name)}</button>`:'';
   }).join('');
   const hint=g.defending?'攻撃時に起用できます':run?runners||'走者なし':'代打対象　'+uiEscape(g.nextUserBatter?.name||'—');
   const rows=list.map((p,i)=>{
    const name=benchName(g,p,NightSquad.label(p.fieldPos||p.pos)+' · '+({L:'左',R:'右',S:'両'}[p.hand]||'—')+'打');
    const allowed=run?g.canPinchRun(runnerBase):g.canPinchHit();
    return `<button type="button" class="sub-line" data-bench-player="${p.id}" data-sub-kind="${tab}" ${allowed?'':'disabled'}>${name}${batSkills(p)}</button>`;
   }).join('');
   body=`<div class="sub-target">${hint}</div><section class="sub-list"><div class="sub-line"><span>控え野手</span><span>ミート</span><span>パワー</span><span>走力</span></div>${rows||'<p>控えなし</p>'}</section>`;
  }
  modal(`${modalTitle('','選手交代')}<div class="bench-tabs">${[['hit','代打'],['run','代走'],['pitch','投手'],['defense','守備']].map(([id,label])=>`<button data-bench-tab="${id}" class="${tab===id?'selected':''}">${label}</button>`).join('')}</div>${!can?'<p class="bench-window-note">投球前に交代できます</p>':''}${body}<p class="bench-window-note">交代した選手は再出場できません</p>${g.substitutions.length?`<details class="substitution-log"><summary>交代履歴</summary>${g.substitutions.map(x=>`<p>${x.outName} → ${x.inName}</p>`).join('')}</details>`:''}<button class="primary-button" data-action="close">試合に戻る</button>`,'bench');
 }
 // v143 (settings-hub-consolidation): this one field is shared by every
 // setup screen (gear settings / match / APBC / derby); all of them read
 // and write the single settings.gameLighting value — no per-screen copy.
 function lightingField(){
  return `<div class="setup-section"><label for="game-lighting">試合の時間帯</label><select id="game-lighting" class="field-select">${GAME_LIGHTING_OPTIONS.map(([mode,label])=>`<option value="${mode}" ${settings.gameLighting===mode?'selected':''}>${label}</option>`).join('')}</select></div>`;
 }
 function parkOptions(selected){
  const option=p=>`<option value="${p.id}" ${p.id===selected?'selected':''}>${p.name}${p.school?' · 両翼 '+p.corner+' m':''}</option>`;
  const groups=[
   ['台湾',p=>!p.custom&&!p.school&&!p.league&&!['toyama','tokyo-dome'].includes(p.id)],
   ['日本',p=>p.league==='npb'||['tokyo-dome','toyama'].includes(p.id)],
   ['韓国',p=>p.league==='kbo'],
   ['高校野球・小型球場',p=>p.school],
   ['カスタム球場',p=>p.custom]
  ];
  return groups.map(([label,filter])=>`<optgroup label="${label}">${NightPlayers.parks.filter(filter).map(option).join('')}</optgroup>`).join('');
 }
 function parkDimensions(park){
  const dimensions=[['左翼',park.left],['左中間',park.leftCenter],['中堅',park.center],['右中間',park.rightCenter],['右翼',park.right]];
  return `<dl class="park-dimensions">${dimensions.map(([label,d],i)=>`<div><dt>${label}</dt><dd>${!park.alleysVerified&&i%2?'約':''}${Number(d.toFixed(1))}<small>m</small></dd></div>`).join('')}</dl>`;
 }
 const stadiumSections=[
  ['shape','フェンス・形状',[['fieldArt','フィールドデザイン'],['fenceShape','フェンス形状'],['wallHeight','全体の高さ（一括）','m',.1],...NightStadium.DISTANCES.map((k,i)=>[k,['左翼','左翼寄り','左中間','左中堅','中堅','右中堅','右中間','右翼寄り','右翼'][i],'m',.5]),...NightStadium.HEIGHTS.map((k,i)=>[k,['左翼','左翼寄り','左中間','左中堅','中堅','右中堅','右中間','右翼寄り','右翼'][i]+' 高さ','m',.1]),['foulWidth','ファウルグラウンド幅','m',.5],['wallColor','フェンス色'],['railColor','フェンス上部色']]],
  ['ground','グラウンド',[['surface','外野の地面'],['infield','内野の地面'],['mow','芝の模様'],['turfColor','芝の色'],['clayColor','土の色'],['trackColor','ウォーニングトラック色'],['trackWidth','トラック幅','m',.5],['infieldSize','内野土の広さ','m',.5],['bounce','打球の反発倍率','倍',.05],['roll','打球の転がり倍率','倍',.05],['wallRebound','フェンス反発率','',.05]]],
  ['stands','観客席・屋根',[['venue','球場タイプ'],['standLayout','観客席配置'],['standRows','観客席の列数','列',1],['standSlope','観客席の傾斜','°',1],['seatColor','座席の色'],['crowd','観客の入り','%',5],['roofShape','屋根の形'],['roofOpen','開閉式屋根の状態'],['roofHeight','屋根の高さ','m',1],['roofColor','屋根色']]],
  ['facilities','設備',[['boardPosition','スコアボード位置'],['boardStyle','スコアボードデザイン'],['boardWidth','スコアボード幅','m',1],['boardHeight','スコアボード高さ','m',1],['boardElevation','スコアボード設置高さ','m',1],['lightLayout','照明配置'],['lightCount','照明塔の数','基',2],['lightHeight','照明塔の高さ','m',1],['bullpen','ブルペン配置'],['dugoutOffset','ベンチの位置（ラインから）','m',.5],['dugoutSize','ベンチの長さ','m',.5],['dugoutColor','ベンチの色'],['eyeWidth','バックスクリーン幅','m',1],['eyeHeight','バックスクリーン高さ','m',.5],['eyeColor','バックスクリーン色'],['adText','広告の文字'],['adColor','広告背景色']]],
  ['environment','試合環境',[['daylight','時間帯'],['weather','天候'],['windMode','風の設定'],['windSpeed','風速','m/s',.5],['windDirection','風向（中堅方向=0°）','°',1]]],
  ['saved','保存・共有',[]]
 ];
 const stadiumOptionLabels={standard:'通常','mochi-face':'もちにゃみ FACE','mochi-logos':'もちにゃみ LIONS','mie-face':'みーちゃん FACE','mie-logos':'みーちゃん LOGOS','momonga-face':'モモンガ FACE','momonga-logos':'モモンガ LOGOS','yosi-face':'ヨッシースタンプ FACE','yosi-logos':'ヨッシースタンプ LOGOS',curve:'曲線',straight:'直線',grass:'天然芝',artificial:'人工芝',dirt:'土',cutouts:'ベース周りのみ土',stripes:'縦縞',checker:'市松模様',diagonal:'斜め縞',plain:'無地',outdoor:'屋外',dome:'ドーム',retractable:'開閉式ドーム',school:'学校・小型球場',full:'全周',outfield:'外野',infield:'内野',left:'左側',right:'右側',none:'なし',arch:'アーチ',gable:'切妻',barrel:'かまぼこ',open:'開く',closed:'閉じる',center:'中央',digital:'デジタル',classic:'クラシック',around:'全周',corners:'四隅',outside:'場外',inside:'場内',auto:'球場標準',day:'デイゲーム',night:'ナイター',random:'ランダム',clear:'晴れ',cloudy:'曇り',rain:'雨',fixed:'固定'};
 let stadiumDraft=null,stadiumEditId=null,stadiumSection='shape',stadiumPreview=null,stadiumPreviewTimer=null;
 function disposeStadiumPreview(){clearTimeout(stadiumPreviewTimer);(stadiumPreview?.dispose||stadiumPreview?.close)?.call(stadiumPreview);stadiumPreview=null;}
 function refreshStadiumPreview(){clearTimeout(stadiumPreviewTimer);stadiumPreviewTimer=setTimeout(()=>{if(stadiumPreview&&stadiumDraft){try{stadiumPreview.update(NightStadium.makePark(stadiumDraft,'preview'));}catch(err){console.error('Stadium preview',err);}}},80);}
 function stadiumField([key,label,unit='',step=1]){
  const v=stadiumDraft[key],L=NightStadium.LIMITS[key],options=NightStadium.OPTIONS[key],color=NightStadium.COLORS[key];
  const control=options?'<select class="field-select" data-stadium-field="'+key+'">'+options.map(o=>'<option value="'+o+'" '+(v===o?'selected':'')+'>'+stadiumOptionLabels[o]+'</option>').join('')+'</select>':color?'<input type="color" data-stadium-field="'+key+'" value="'+v+'"><span class="stadium-color-value">'+v+'</span>':L?'<div class="stadium-number"><input type="range" data-stadium-field="'+key+'" aria-label="'+label+'" min="'+L[0]+'" max="'+L[1]+'" step="'+step+'" value="'+v+'"><input type="number" class="field-select" data-stadium-field="'+key+'" aria-label="'+label+' 数値" min="'+L[0]+'" max="'+L[1]+'" step="'+step+'" value="'+v+'"><span>'+unit+'</span></div>':'<input class="field-select" type="text" data-stadium-field="'+key+'" maxlength="40" value="'+uiEscape(v)+'">';
  return '<label class="stadium-field"><span>'+label+(L?' <small>'+L[0]+'–'+L[1]+' '+unit+'</small>':'')+'</span>'+control+'</label>';
 }
 function stadiumSavedHTML(){
  const customs=NightPlayers.parks.filter(p=>p.custom);
  return '<div class="stadium-template"><label>既存の球場をベースに作成<select id="stadium-template" class="field-select"><option value="">球場を選択</option>'+NightPlayers.parks.map(p=>'<option value="'+uiEscape(p.id)+'">'+uiEscape(p.name)+'</option>').join('')+'</select></label><button class="secondary-button" data-action="stadium-template">ベースから新規作成</button></div><h3 class="arcade-section-title">カスタム球場（標準収録・保存済み）</h3>'+(!customs.length?'<p class="modal-note">まだ保存された球場はありません。</p>':'')+customs.map(p=>'<div class="career-list-row stadium-saved-row"><div><b>'+uiEscape(p.name)+'</b><small>'+p.left+' / '+p.center+' / '+p.right+' m</small></div><span class="stadium-list-actions"><button class="stadium-list-button" data-action="stadium-edit" data-park-id="'+uiEscape(p.id)+'">編集</button><button class="stadium-list-button" data-action="stadium-duplicate" data-park-id="'+uiEscape(p.id)+'">複製</button><button class="stadium-list-button" data-action="stadium-share" data-park-id="'+uiEscape(p.id)+'">共有コード</button>'+(p.preset?'':'<button class="stadium-list-button danger" data-action="stadium-delete" data-park-id="'+uiEscape(p.id)+'">削除</button>')+'</span></div>').join('')+'<h3 class="arcade-section-title">共有コード</h3><p class="modal-note">旧バージョンのコードも読み込めます。新しいコードにはすべての編集設定が含まれます。</p><textarea id="share-park-code" class="field-select" rows="3" placeholder="NB1.PARK.…"></textarea><button class="secondary-button" data-action="stadium-share-import">コードを読み込む</button>';
 }
 function stadiumSectionHTML(){
  const section=stadiumSections.find(s=>s[0]===stadiumSection)||stadiumSections[0];
  if(section[0]==='saved')return stadiumSavedHTML();
  const note=section[0]==='shape'?'9か所の距離と高さを自由に組み合わせられます。全体の高さは9か所を一括変更します。':section[0]==='environment'?'屋根が閉じた球場では雨と風は無効です。固定風向はホームから中堅方向を0°、右翼方向を正とします。':section[0]==='ground'?'地面と反発・転がりの設定は試合の打球にも反映されます。':section[0]==='stands'?'屋根の形・高さはドームと開閉式ドームに適用されます。':'位置やサイズを変更して球場をデザインできます。';
  return '<div class="stadium-section-head"><p class="modal-note">'+note+'</p><button class="stadium-list-button" data-action="stadium-reset">この項目を初期化</button></div><div class="stadium-fields">'+section[2].map(stadiumField).join('')+'</div>';
 }
 function stadiumSetSection(section){stadiumSection=section;const body=$('stadium-fields');if(!body)return;body.innerHTML=stadiumSectionHTML();body.scrollTop=0;document.querySelectorAll('[data-stadium-section]').forEach(b=>{b.classList.toggle('active',b.dataset.stadiumSection===section);b.setAttribute('aria-selected',String(b.dataset.stadiumSection===section));});}
 // The editor is a modal in the same app; preview and one-PA trial never set
 // match settings or replace a suspended ordinary match.
 let stadiumTrial=null,stadiumOrigin='',stadiumTrialTransition=false,stadiumUltraModule,stadiumRequest=0,stadiumSourceTeam=null;
 function stadiumEditorModal(editId=null,initial=null,section='shape',continuation=null){
  if(['setup','park-picker','match-options','edit-hub','custom-team'].includes(modalKind)){
   stadiumOrigin=modalKind;
   if(modalKind!=='custom-team')stadiumSourceTeam=null;
  }
  const current=NightPlayers.parks.find(p=>p.custom&&p.id===editId)||null;
  if(stadiumUltraModule===undefined){
   const ticket=++stadiumRequest;
   modal(`${modalTitle('','球場エディタ')}<p class="modal-note" role="status">球場エディタを準備しています…</p>`,'stadium-editor');
   import('./stadium-editor-ultra.js?v=402').then(({NightStadiumUltra})=>{stadiumUltraModule=NightStadiumUltra||null;},error=>{
    console.error('Stadium workshop did not load',error);stadiumUltraModule=null;
   }).then(()=>{
    if(ticket===stadiumRequest&&modalKind==='stadium-editor'&&!$('modal').hidden)stadiumEditorModal(editId,initial,section,continuation);
   });
   return;
  }
  if(stadiumUltraModule?.open){
   modal('<div id="stadium-ultra"></div>','stadium-editor');
   const team=(stadiumOrigin==='custom-team'&&stadiumSourceTeam&&NightCustomTeams.make(customTeamDraft))||matchClub(settings.matchUserHome?settings.matchTeam:settings.matchOpponent);
   stadiumPreview=stadiumUltraModule.open({
    renderPlate,host:$('stadium-ultra'),editId:current?.id??null,initialSpec:initial||current?.customSpec||null,
    sections:stadiumSections,labels:stadiumOptionLabels,team,teams:onlineSelectionClubs(),
    resume:continuation?.snapshot,practiceResult:continuation?.result,
    onClose:closeStadiumToOrigin,
    onMatch:(park)=>{const chosen=NightPlayers.parks.find(p=>p.custom&&p.id===(park?.id||park));if(!chosen){toast('先に球場を保存してください');return;}settings.park=chosen.id;matchForecast=null;save();editHubChild='';setupMatch();},
    onDeleted:(id)=>{let changed=false;if(settings.park===id){settings.park='night';matchForecast=null;changed=true;}if(settings.derbyPark===id){settings.derbyPark='tokyo-dome';changed=true;}if(varietyPrefs.park===id)varietyPrefs.park='night';if(changed)save();},
    testHit:(spec,options)=>NightGame.stadiumTestHit(NightStadium.makePark(spec,'custom-editor-probe'),options),
    onPractice:(spec,role)=>startStadiumTrial(spec,role,stadiumPreview?.snapshot?.()),
   });
   return;
  }
  const editing=NightPlayers.parks.find(p=>p.custom&&p.id===editId)||null;
  stadiumEditId=editing?.id||null;stadiumDraft=NightStadium.clampSpec(initial||editing?.customSpec||{});stadiumSection=section;
  modal('<div class="stadium-editor-shell">'+modalTitle('','球場エディタ')+'<div class="stadium-name-row"><input id="stadium-name" class="field-select" type="text" maxlength="40" aria-label="球場名" value="'+uiEscape(stadiumDraft.name)+'"><button class="stadium-list-button" data-action="stadium-new">新規</button></div><div class="stadium-preview3d"><canvas id="stadium-preview3d" aria-label="球場の3Dプレビュー"></canvas><div class="stadium-preview-hint">ドラッグで回転 · ピンチ / ホイールで拡大縮小</div><button class="stadium-list-button stadium-camera-reset" data-action="stadium-camera-reset">視点リセット</button></div><div class="stadium-editor-tabs" role="tablist">'+stadiumSections.map(([k,l])=>'<button role="tab" aria-selected="'+(k===section)+'" class="'+(k===section?'active':'')+'" data-stadium-section="'+k+'">'+l+'</button>').join('')+'</div><div id="stadium-fields" class="stadium-fields-scroll">'+stadiumSectionHTML()+'</div><div class="stadium-editor-footer"><button class="secondary-button" data-action="stadium-back">'+(editHubChild==='stadium'?'戻る':'試合設定へ')+'</button><button class="primary-button" data-action="stadium-save">'+(editing?'変更を保存':'球場を保存')+'</button></div></div>','stadium-editor');
  const root=$('modal-content');
  $('stadium-name').addEventListener('input',e=>{stadiumDraft.name=e.target.value;});
  try{stadiumPreview=new CustomParkPreview($('stadium-preview3d'));stadiumPreview.update(NightStadium.makePark(stadiumDraft,'preview'));}catch(err){console.error('Stadium preview unavailable',err);$('stadium-preview3d').hidden=true;}
  $('stadium-fields').addEventListener('input',e=>{
   const key=e.target.dataset.stadiumField;if(!key)return;
   if(e.target.type==='number'&&e.target.value==='')return;
   const old=stadiumDraft[key];stadiumDraft[key]=e.target.value;
   if(NightStadium.DISTANCES.includes(key)&&old!==Number(e.target.value))stadiumDraft.detailShape=true;
   if(key==='wallHeight')NightStadium.HEIGHTS.forEach(k=>stadiumDraft[k]=e.target.value);
   stadiumDraft=NightStadium.clampSpec(stadiumDraft);
   document.querySelectorAll('[data-stadium-field]').forEach(el=>{if(el.dataset.stadiumField===key&&el!==e.target||el.dataset.stadiumField==='fenceShape')el.value=stadiumDraft[el.dataset.stadiumField];if(key==='wallHeight'&&NightStadium.HEIGHTS.includes(el.dataset.stadiumField))el.value=stadiumDraft[el.dataset.stadiumField];});
   if(e.target.type==='color')e.target.parentElement.querySelector('.stadium-color-value').textContent=stadiumDraft[key];
   refreshStadiumPreview();
  });
  $('stadium-fields').addEventListener('change',e=>{const key=e.target.dataset.stadiumField;if(key)e.target.value=stadiumDraft[key];});
 }
 function closeStadiumToOrigin(){
  if(stadiumOrigin==='custom-team'&&stadiumSourceTeam){
   const {id,player}=stadiumSourceTeam;stadiumSourceTeam=null;customTeamEditor(id,player,true);
  }else if(editHubChild==='stadium'||stadiumOrigin==='edit-hub')editHubModal();
  else if(stadiumOrigin==='park-picker')parkPicker();
  else if(stadiumOrigin==='match-options')matchOptions();
  else if(stadiumOrigin==='setup')setupMatch();
  else closeModal(false);
 }
 // One reusable still renderer. Preview games never enter the game loop,
 // save slots, sound system or the online session.
 let studioStill;
 function renderPlate(host,spec,view,selectedTeam){
  const canvas=studioStill?.canvas||document.createElement('canvas');
  canvas.className='su-still';host.append(canvas);
  const engine=studioStill??=new StadiumRenderer(canvas);
  engine.hud.remove(); // editor draws its own zone, without the gameplay reticle
  const park=NightStadium.makePark(spec,'custom-editor-camera');
  const live=studioGame(park,view==='pitcher'?'pitch':'bat',{selectedTeam},true);
  live.beginHalf();live.setPhase('aim');live.paused=true;live.studioPreview=true;
  engine.render(live,0);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>engine.aimPoint(x,y));
 }
 function studioGame(definition,choice,snapshot,preview=false){
  const selected=!!snapshot?.selectedTeam&&onlineSelectionClubs().find(c=>c.id===snapshot.selectedTeam);
  const h=selected||matchClub(settings.matchUserHome?settings.matchTeam:settings.matchOpponent)||NightTeams.get('owls');
  let a=matchClub(settings.matchUserHome?settings.matchOpponent:settings.matchTeam)||NightTeams.get('foxes');
  if(a.id===h.id)a=trainingOpponent(h.id);
  let live;
  live=new NightGame('match',settings.difficulty,(type,data,wire)=>{
   if(!preview&&live&&game===live)onEvent(type,data,wire);
  },{qualityMatch:true,clubs:{home:h,away:a},userHome:true,innings:1,park:definition.id,parkDefinition:definition,
   conditionSeed:'stadium-editor-trial',weather:NightGame.rollForecast(definition,()=>.5).weather,wind:0,
   crowdAttendance:settings.crowdAttendance,manualRunning:false,fieldSpeed:settings.fieldSpeed,defenseSpeed:settings.defenseSpeed,battingAssist:settings.battingAssist});
  live.stadiumTry=true;live.half=choice==='pitch'?'top':'bottom';
  return live;
 }
 function startStadiumTrial(spec,role='bat',snapshot=null){
  if(online?.started||stadiumTrial?.game&&!stadiumTrial.done)return;
  const previous=stadiumTrial?.previous||{editHubChild,stadiumOrigin,lastMode,saved,matchContext};
  const choice=role==='pitch'?'pitch':'bat',definition=NightStadium.makePark(spec,'custom-editor-trial');
  const live=studioGame(definition,choice,snapshot);
  closeModal(false);unlockAudio();game=live;saved=true;lastMode='stadium-trial';
  stadiumTrial={game:live,spec,role:choice,snapshot:snapshot||stadiumTrial?.snapshot,previous,done:false};
  $('game').dataset.stadiumTrial=choice;
  activateGame();$('settings').hidden=true;onEvent('clear');live.beginHalf();
  stadiumTrial.batter=live.batter.id;
  stadiumTrial.startPA=live.box[live.batter.id]?.pa||0;
  updateStyle();updateUI();
  toast('1打席試遊 · 通常のセーブ・成績には反映しません');
 }
 function stadiumTrialResult(g){
  const t=stadiumTrial;if(!t||t.game!==g||t.done)return;
  t.done=true;g.paused=true;playFeedback.pendingReplay=false;
  const call=[...g.log].reverse().find(row=>/^(FLY OUT|LINE OUT|STRIKEOUT|WALK|HIT BY PITCH|HBP|SINGLE|DOUBLE|TRIPLE|HOME RUN|GROUND-RULE DOUBLE|BUNT HIT|BUNT OUT|OUT|OUT AT FIRST|DOUBLE PLAY|FORCE OUT|SACRIFICE FLY|SACRIFICE BUNT|ERROR)$/.test(row.en));
  const result=call?.ja||call?.en||'打席終了';
  t.result=result;
  modal(`${modalTitle('','1打席の結果',false)}<p class="modal-note">${uiEscape(g.park.name)} · ${t.role==='pitch'?'投球':'打撃'}</p><div class="result-stats stadium-trial-stats"><div><strong>${uiEscape(result)}</strong><span>試遊の結果</span></div>${g.session.maxDistance>0?`<div><strong>${Math.round(g.session.maxDistance)} m</strong><span>飛距離</span></div>`:''}</div><p class="modal-note">成績・セーブデータには反映されません。</p><button class="primary-button" data-action="stadium-trial-retry">もう一度</button><button class="secondary-button" data-action="stadium-trial-back">編集に戻る</button>`,'stadium-trial-result');
 }
 function leaveStadiumTrial(result=null){
  const t=stadiumTrial;if(!t)return;
  stadiumTrial=null;game=null;matchReady=null;loadingState.asset=null;closeExterior();
  delete $('game').dataset.stadiumTrial;stadiumTrialTransition=true;
  try{home();}finally{stadiumTrialTransition=false;}renderLoading();
  ({editHubChild,stadiumOrigin,lastMode,saved,matchContext}=t.previous);
  stadiumEditorModal(t.snapshot?.editId||null,t.spec,'shape',{snapshot:t.snapshot,result:result||t.result});
 }
 function stadiumDeleteConfirmModal(parkId){
  const park=NightPlayers.parks.find(p=>p.custom&&p.id===parkId);if(!park){stadiumEditorModal();return;}
  const selected=settings.park===parkId;
  modal(`${modalTitle('','球場を削除しますか？')}<p>カスタム球場「${park.name}」を削除します。この操作は取り消せません。</p>${selected?'<p class="stadium-delete-note">この球場は試合設定で選択中です。削除すると、試合設定の球場は既定の球場に戻ります。</p>':''}<button class="primary-button danger-button-solid" data-action="stadium-delete-confirm" data-park-id="${park.id}">削除する</button><button class="secondary-button" data-action="stadium-editor">キャンセル</button>`,'stadium-delete-confirm');
 }
 const arcadeClubs=NightTeams.playable.map(c=>c.id.startsWith('apbc-')?Tournament.club(c.id):c);
 function refreshCustomArcade(){arcadeClubs.splice(0,arcadeClubs.length,...arcadeClubs.filter(c=>!c.custom),...(NightTeams.custom||[]));applyUniforms();}
 function alumniClub(){
  const batters=alumni.filter(p=>!p.pitching&&!p.fanOnly).map(p=>({...p.player,id:'ob-'+p.id}));
  if(!batters.length)return null;
  return {...NightTeams.all[0],id:'career-alumni',name:'キャリアOB',short:'キャリアOB',batters:[...batters,...NightTeams.all[0].batters],alumni:batters};
 }
 function arcadeClub(id){return (id==='career-alumni'?alumniClub():arcadeClubs.find(c=>c.id===id))||arcadeClubs[0];}
 function trainingOpponent(id){return NightTeams.get(id==='foxes'?'falcons':'foxes');}
 function arcadeClubOptions(selected){
  const options=clubs=>clubs.map(c=>`<option value="${uiEscape(c.id)}" ${c.id===selected?'selected':''}>${uiEscape(c.name)}</option>`).join('');
  return `<optgroup label="CPBL">${options(arcadeClubs.filter(c=>!c.custom&&!c.id.startsWith('apbc-')&&!c.id.startsWith('npb-')&&!c.id.startsWith('kbo-')))}</optgroup>
   <optgroup label="NPB 2026・ファーム含む14球団">${options(arcadeClubs.filter(c=>c.id.startsWith('npb-')))}</optgroup>
   <optgroup label="KBO 2026・10球団">${options(arcadeClubs.filter(c=>c.id.startsWith('kbo-')))}</optgroup>
   <optgroup label="APBC 2026">${options(arcadeClubs.filter(c=>c.id.startsWith('apbc-')))}</optgroup>${NightTeams.custom?.length?'<optgroup label="カスタム">'+options(NightTeams.custom)+'</optgroup>':''}`;
 }
 // v262 tournament setup, per-pitch records, and shared broadcast HUD.
 
 const derbyLeague=c=>c.custom&&c.uniformBaseId==='npb-g'?'NPB':c.custom?'KBO':c.id.startsWith('npb-')?'NPB':c.id.startsWith('kbo-')?'KBO':c.id.startsWith('apbc-')?'APBC':'CPBL';
 const derbyModes=[['tournament','国内大会'],['international','国際ダービー'],['record','記録挑戦'],['festival','HOME RUN FESTIVAL']];
 function derbyEligible(club){const list=settings.derbyMode==='international'?arcadeClubs.filter(c=>!c.id.startsWith('apbc-')):arcadeClubs.filter(c=>derbyLeague(c)===derbyLeague(club));return list.length?list:arcadeClubs;}
 function derbyPicks(){return Array.isArray(settings.derbyEntrants)?settings.derbyEntrants:[];}
 function derbyEntrantOptions(club){
  const teams=derbyEligible(club),chosen=teams.find(c=>c.id===settings.derbyPickClub)||teams[0];
  if(!chosen)return '';
  const players=chosen.batters.filter(p=>!(chosen.id===club.id&&p.id===settings.derbyBatter));
  return '<details class="derby-custom" data-ui-section="derby-custom"><summary>出場選手を選ぶ（任意） '+derbyPicks().length+'/7</summary><div class="derby-select-row"><select id="derby-pick-club" class="field-select">'+teams.map(c=>'<option value="'+c.id+'" '+(c.id===chosen.id?'selected':'')+'>'+uiEscape(c.name)+'</option>').join('')+'</select><select id="derby-pick-player" class="field-select">'+players.map(p=>'<option value="'+p.id+'">'+uiEscape(p.name+(chosen.custom&&chosen.uniformBaseId==='npb-g'?' #'+p.no:''))+' · パワー '+NightPlayers.grade(p.power)+' '+p.power+'</option>').join('')+'</select><button class="secondary-button" data-action="derby-add-entrant">追加</button></div><div class="derby-picked">'+derbyPicks().map((e,i)=>{const c=teams.find(c=>c.id===e.clubId),p=c?.batters.find(p=>p.id===e.playerId);return p?'<button data-derby-remove="'+i+'">'+uiEscape(p.name)+' ×</button>':'';}).join('')+'</div><small>空いている枠は強打者からランダムで選出されます。</small></details>';
 }
 function derbyBestKey(g,mode){return [mode||g.derby.mode,g.teams.home.id,g.batter.id,g.park.id,g.difficulty].join('/');}
 function derbyRecord(g,history,mode){
  const table=records.derbyBests||(records.derbyBests={}),key=derbyBestKey(g,mode);
  const hrs=history.filter(h=>h.hr),bestRound=Math.max(0,...Array.from(new Set(hrs.map(h=>(h.round||0)+'/'+!!h.extra)),k=>hrs.filter(h=>(h.round||0)+'/'+!!h.extra===k).length));
  const old=table[key]||{hr:0,distance:0,exitKmh:0};const next={hr:Math.max(old.hr,bestRound),distance:Math.max(old.distance,...hrs.map(h=>h.distance||0)),exitKmh:Math.max(old.exitKmh,...history.map(h=>h.exitKmh||0))};table[key]=next;
  records.bestTimedDerby=Math.max(records.bestTimedDerby,next.hr);records.bestTimedDerbyDistance=Math.max(records.bestTimedDerbyDistance,next.distance);save();return next;
 }
 function derbyStats(history,park,title='打球記録'){
  const hits=history.filter(h=>Number.isFinite(h.x)&&Number.isFinite(h.y)&&!['take','miss','strike'].includes(h.kind)),hrs=hits.filter(h=>h.hr);
  const mean=hrs.length?Math.round(hrs.reduce((n,h)=>n+h.distance,0)/hrs.length):0,max=Math.max(0,...hrs.map(h=>h.distance||0)),velo=Math.max(0,...hits.map(h=>h.exitKmh||0));
  const scale=145/Math.max(145,park.center||120,...hits.map(h=>Math.hypot(h.x,h.y))),cx=170,cy=174;
  const fence=Array.from({length:41},(_,i)=>{const a=(i/40-.5)*Math.PI/2,r=NightPlayers.wallDistance(park,a);return (cx+Math.sin(a)*r*scale).toFixed(1)+','+(cy-Math.cos(a)*r*scale).toFixed(1);}).join(' ');
  const dots=hits.map(h=>'<circle cx="'+(cx+h.x*scale).toFixed(1)+'" cy="'+(cy-h.y*scale).toFixed(1)+'" r="'+(h.hr?4:2.6)+'" fill="'+(h.hr?'#ffd44d':'#aabbd0')+'" stroke="'+(h.hr?'#fff3bf':'#495b68')+'" stroke-width="1"><title>'+Math.round(h.distance)+'m / '+h.exitKmh+'km/h</title></circle>').join('');
  const height=Math.max(195,...hits.map(h=>Math.ceil(cy-h.y*scale+12)));
  const stats=[['本塁打',hrs.length,'本'],['平均飛距離',mean,'m'],['最長飛距離',max,'m'],['最高打球速度',velo,'km/h']];
  return '<section class="derby-stat-card"><h3>'+title+'</h3><div class="derby-stat-grid">'+stats.map(([label,value,unit])=>'<div><small>'+label+'</small><b>'+value+'<em>'+unit+'</em></b></div>').join('')+'</div><div class="dr-map-frame"><svg class="derby-map" width="340" height="'+height+'" viewBox="0 0 340 '+height+'" aria-label="着弾マップ"><path d="M170 174 L'+fence.replaceAll(' ',' L')+' Z" fill="#28784f" stroke="#99dcab" stroke-width="2"/><path d="M170 174 L133 137 L170 100 L207 137 Z" fill="#b08a56"/><path d="M170 167 L143 137 L170 110 L197 137 Z" fill="#438b5f"/><path d="M170 174 L64 68 M170 174 L276 68" fill="none" stroke="#fff" opacity=".55"/>'+dots+'<circle cx="170" cy="174" r="3" fill="#fff"/></svg></div><div class="derby-map-legend"><span>● ホームラン</span><span>● その他の打球</span></div><details class="dr-shot-details" data-ui-section="derby-shots"><summary>全打球（'+hits.length+'）</summary><div class="derby-shot-list">'+hits.map((h,i)=>'<div><b>'+String(i+1).padStart(2,'0')+'</b><span class="'+(h.hr?'hr':'')+'">'+(h.hr?'HR':h.kind==='foul'?'FOUL':'HIT')+'</span><b>'+h.distance+' m</b><small>'+h.exitKmh+' km/h · '+h.launchAngle+'°</small></div>').join('')+'</div></details></section>';
 }
 function derbyHud(g){
  const d=g.derby;if(!d)return;if(d.festival){festivalHUD(g);return;}
  const o=g.onlineDerby&&online,c=o?.derbyContest,watch=derbyWatch,spectator=!!(o&&c&&c.active!==o.derbyMyIndex),view=watch?.game||(spectator?o.derbySpectator:g)||g;
  const active=c?c.players[c.active]:null,other=c?c.players[1-c.active]:null;
  const hr=c?NightOnlineDerby.roundHR(c,c.active):watch?watch.hr:d.turnHR,op=c?c.rounds[c.round][1-c.active]:watch?d.turnHR:d.matchup?d.score[1-d.userIndex]:null;
  const history=c?active.results.filter(r=>r.round===c.round):watch?watch.game.derby.turnHistory:d.turnHistory;
  const rem=c?(spectator?o.derbyRemoteClock??NightOnlineDerby.duration(c):d.remaining):watch?watch.remaining:d.remaining;
  const label=c?(c.round?'オンライン · 延長':'オンライン'):d.label+(d.extra?' · 延長':'');
  const order=c?(c.active===c.first?'先攻':'後攻'):d.matchup?((watch?!d.userBatsSecond:d.userBatsSecond)?'後攻':'先攻'):'';
  const target=c?NightOnlineDerby.target(c):watch?watch.target:d.matchup&&d.userBatsSecond?op:null;
  const record=d.mode==='record',personal=records.derbyBests?.[derbyBestKey(g)]?.hr||0;
  const need=Number.isFinite(target)?Math.max(0,target-hr+1):null;
  let streak=0;for(let i=history.length-1;i>=0&&history[i].hr;i--)streak++;
  const batterName=active?.name||watch?.entry.player.name||g.batter.name,oppName=other?.name||(watch?g.batter.name:d.matchup?.entrants[1-d.userIndex]?.player.name)||'自己ベスト';
  const activeClub=view.teams.home,oppClub=c?NightTeams.get(other.clubId):watch?g.teams.home:d.matchup?.entrants[1-d.userIndex]?.club;
  const goal=record?'自己ベストに挑戦':need===null?'先攻 · 本数を伸ばそう':need===0?'WALK-OFF':'勝利まであと '+need+' 本';
  const best=Math.max(0,...history.filter(h=>h.hr).map(h=>h.distance||0)),latest=history.at(-1);
  const sb=$('scoreboard'),key=[d.round,d.extra,active?.name||batterName,!!watch,!!spectator].join('/');
  const previous=sb.querySelector('.dr-hud')?.dataset.key===key?Number(sb.querySelector('.dr-hud-active>b')?.dataset.hr):NaN;
  const markup='<div class="dr-hud" data-key="'+uiEscape(key)+'"><div class="dr-hud-top"><span class="dr-live-dot"></span><strong>HOME RUN DERBY</strong><small>'+label+(order?' / '+order:'')+(spectator||watch?' / 観戦':'')+'</small></div><div class="dr-hud-match"><div class="dr-hud-side dr-hud-active"><span>'+derbyClubMark(activeClub)+'<small>'+uiEscape(batterName)+'</small></span><b data-hr="'+hr+'">'+hr+'<em>HR</em></b></div><div class="dr-hud-clock"><small>残り時間</small><strong id="derby-clock"></strong><div class="derby-timer-track"><i id="derby-time-fill"></i></div></div><div class="dr-hud-side"><span>'+(oppClub?derbyClubMark(oppClub):'<i>★</i>')+'<small>'+uiEscape(oppName)+'</small></span><b>'+(record?personal:op??'—')+'<em>HR</em></b></div></div><div class="dr-hud-goal">'+goal+'</div><div class="dr-hud-metrics"><span><small>最長</small><b>'+(best||'—')+'<em>m</em></b></span><span'+(streak>=3?' class="hot"':'')+'><small>連続HR</small><b>'+streak+'</b></span><span><small>打球速度</small><b>'+(latest?.exitKmh||'—')+'<em>km/h</em></b></span></div></div>';
  if(!sb.querySelector('.dr-hud')||sb._derbyMarkup!==markup){sb.innerHTML=markup;sb._derbyMarkup=markup;if(hr>previous&&!matchMedia('(prefers-reduced-motion: reduce)').matches)sb.querySelector('.dr-hud-active>b')?.animate?.([{transform:'scale(1.3)',color:'#fff7ca'},{transform:'scale(1)'}],{duration:430,easing:'ease-out'});}
  updateDerbyClock(g,rem);
 }
 function derbySpark(result,streak=0,walkoff=false,champion=false){
  if(!result||(!result.hr&&!Number.isFinite(result.x)&&!walkoff&&!champion))return;
  let fx=$('derby-spectacle');if(!fx){fx=document.createElement('div');fx.id='derby-spectacle';fx.className='derby-spectacle';fx.setAttribute('aria-hidden','true');$('stage').append(fx);}
  const view=derbyWatch?.game||((game?.onlineDerby&&!onlineDerbyMyTurn())?online?.derbySpectator:game)||game;
  const deep=result.distance>=140,level=walkoff||deep||streak>=5?3:streak>=3?2:1;
  clearTimeout(derbyFxTimer);fx.hidden=true;fx.classList.remove('fire');
  if(result.hr||champion){
   // Use the actual match HOME RUN animation, never a duplicate text banner.
   hideStageBanner();
   const tag=walkoff?'WALK-OFF HOME RUN':deep?'MONSTER SHOT':streak>=3?streak+' IN A ROW':'HOME RUN';
   showImpact({en:'HOME RUN',celebration:{tag,level,distance:result.distance,exitKmh:result.exitKmh}},{derby:true,duration:walkoff?2200:level>=2?1450:1080});
  }else{
   // Short feedback accompanies the still-moving ball; it does not gate play.
   fx.className='derby-spectacle dr-other-shot';
   fx.innerHTML='<div class="dr-hr-banner"><strong>'+(result.kind==='foul'?'FOUL':'打球')+'</strong><div><b>'+Math.round(result.distance||0)+' m</b></div></div>';
   fx.hidden=false;void fx.offsetWidth;fx.classList.add('fire');derbyFxTimer=setTimeout(()=>{fx.hidden=true;},result.kind==='foul'?180:220);
  }
  if(!champion&&result.hr&&(walkoff||result.distance>=130))djSay(game,(walkoff?'Walk-off home run!':'Home run!')+' '+djPlayer(view?.batter),3,'derby/'+(online?.derbyContest?.taken??game?.session?.pitches??0)+'/'+walkoff,view?.batter);
 }
 function renderDerbyIntro(view){
  let el=$('derby-intro-overlay');if(!el){el=document.createElement('div');el.id='derby-intro-overlay';el.className='derby-intro-overlay';el.hidden=true;$('stage').append(el);}
  if(!view?.derbyCountdownActive||!$('modal').hidden){el.hidden=true;el.dataset.scene='';return;}
  const number=Math.min(3,Math.max(1,Math.ceil((view.introDuration-view.phaseTime)/1000)));
  el.hidden=false;
  const key=number+'/'+view.batter.id+'/'+view.park.id;
  if(el.dataset.scene===key)return;el.dataset.scene=key;
  el.innerHTML='<div class="dr-start-count" role="status" aria-live="polite"><small>'+(view.derby.festival?'HOME RUN FESTIVAL':'HOME RUN DERBY')+'</small><b>'+number+'</b><div class="dr-count-bars" aria-hidden="true">'+[3,2,1].map(i=>'<i'+(i>=number?' class="lit"':'')+'></i>').join('')+'</div><span>GET READY</span></div>';
  sound('tap');
 }
 function derbyWatchClips(g){
  const d=g?.derby,m=d?.matchup;if(!m)return [];
  return (d.extra?m.extraClips:m.normalClips)||[];
 }
 function derbyWatchButton(g){return derbyWatchClips(g).length?'<button class="secondary-button" data-action="derby-watch">相手の打撃を見る</button>':'';}
 function startDerbyWatch(){
  const g=game,clips=derbyWatchClips(g);if(!g||!clips.length)return;
  const entry=g.derby.opponent,preview=modalKind==='derby-bracket',duration=g.derby.extra?60000:120000;
  closeModal(false);g.paused=true;
  const cpu=new NightGame('derby','standard',(type,data)=>{if(type==='sound')sound(data);else if(type==='character-voice')playCharacterVoice(cpu,data);},{clubs:{home:entry.club,away:g.teams.home},park:g.park.id,parkDefinition:g.park,practiceBatter:entry.player.id,weather:'clear',wind:0,crowdAttendance:'full',derby:{enhanced:true,mode:'simulation'}});
  cpu.setPhase('intro');cpu.swingAge=9999;
  derbyWatch={game:cpu,entry,clips,index:0,hr:0,remaining:duration,preview,elapsed:0,started:false,target:g.derby.userBatsSecond?null:g.derby.turnHR};
  const b=$('derby-watch-bar');b.classList.remove('online');b.hidden=false;updateUI();
 }
 function endDerbyWatch(){
  const w=derbyWatch;if(!w)return;derbyWatch=null;$('derby-watch-bar').hidden=true;const fx=$('derby-spectacle');if(fx)fx.hidden=true;hideImpact();renderDerbyIntro(null);
  if(game?.derby){if(w.preview)derbyRoundPreview(game);else derbyTurnResult(game);updateUI();}
 }
 function derbyWatchFrame(dt){
  const w=derbyWatch;if(!w)return null;if(dt<=0)return w.game;
  const g=w.game,step=Math.min(100,dt);g.time+=step;g.swingAge+=step;
  if(g.phase==='intro'){g.phaseTime+=step;if(g.phaseTime>=g.introDuration){g.setPhase('derby-watch-ready');}return g;}
  const shot=w.clips[w.index];if(!shot){endDerbyWatch();return null;}
  w.remaining=Math.max(0,w.remaining-dt);
  if(!w.started){g.field=null;g.hit=null;g.createPitch(NightGame.TYPES[0],shot.pitch);g.setPhase('windup');w.elapsed=0;w.started=true;}
  w.elapsed+=step;g.phaseTime+=step;
  if(g.phase==='windup'&&w.elapsed>=shot.windup){g.setPhase('pitch');sound('pitch');}
  if(g.phase==='pitch'){
   g.phaseTime=w.elapsed-shot.windup;g.pitch.progress=g.phaseTime/g.pitch.duration;
   if(g.phaseTime>=shot.contactTime){g.swingAge=0;g.pitch.swung=true;if(shot.miss){g.setPhase('miss');sound('swing');}else g.startField(shot.speed,shot.launch,shot.spray,true,shot.perfect);}
  }else if(g.phase==='miss'&&g.phaseTime>=330){g.completePitch('miss');g.setPhase('result');sound('strike');derbyHud(game);}
  else if(g.phase==='field'){
   let left=step/1000;while(left>1e-6&&g.phase==='field'){const sub=Math.min(left,1/120);g.updateField(sub);left-=sub;}
   if(g.phase==='result'){w.hr+=+shot.result.hr;if(shot.result.hr){if(shot.walkoff){g.derby.pendingFinish=true;g.field.homerCelebration={...g.field.homerCelebration,walkoff:true,level:3,tag:'WALK-OFF HOME RUN'};}derbySpark(shot.result,g.derby.streak,shot.walkoff);}else derbySpark(shot.result);derbyHud(game);}
  }else if(g.phase==='result'){
   g.updateDerbyRoll(step/1000);
   if(g.phaseTime>=shot.resultMs){w.index++;w.started=false;g.derby.pendingFinish=false;}
  }
  updateDerbyClock(game,w.remaining);return g;
 }

 function derbyClubMark(club){return club.logo?'<img src="'+uiEscape(club.logo)+'" alt="">':'<b>'+uiEscape(club.short||club.name.slice(0,2))+'</b>';}
 function derbySelection(){
  if(!derbyModes.some(m=>m[0]===settings.derbyMode))settings.derbyMode='tournament';
  const club=arcadeClub(settings.derbyClub),list=club.alumni||club.batters;
  const batter=list.find(p=>p.id===settings.derbyBatter)||list.slice().sort((a,b)=>b.power-a.power)[0];
  const park=NightPlayers.parks.find(p=>p.id===settings.derbyPark)||NightPlayers.parks.find(p=>p.id==='tokyo-dome')||NightPlayers.parks[0];
  settings.derbyClub=club.id;settings.derbyBatter=batter.id;settings.derbyPark=park.id;
  return {club,batter,park,best:records.derbyBests?.[[settings.derbyMode,club.id,batter.id,park.id,settings.difficulty].join('/')]||{}};
 }
 function derbyPower(p){return '<span class="dr-power grade-'+NightPlayers.grade(p.power)+'"><small>パワー</small><b>'+NightPlayers.grade(p.power)+'</b><em>'+p.power+'</em></span>';}
 function derbySelectedPlayer(club,p){return '<span class="dr-player-mark">'+derbyClubMark(club)+'</span><span class="dr-player-name"><small>'+uiEscape(club.name)+'  #'+uiEscape(String(p.no))+'</small><strong>'+uiEscape(p.name)+'</strong><span>'+uiEscape(NightSquad.label(p.fieldPos||p.pos))+' · '+(p.hand==='L'?'左打':'右打')+'</span></span>'+derbyPower(p);}
 function derbyClubSelect(club){return '<select id="derby-club" class="field-select" aria-label="打者の所属">'+arcadeClubOptions(club.id)+(alumniClub()?'<option value="career-alumni" '+(club.id==='career-alumni'?'selected':'')+'>キャリアOB</option>':'')+'</select>';}
 function setupDerby(){
  if(settings.derbyMode==='festival'){setupFestival();return;}
  const {club,batter,park,best}=derbySelection(),mode=settings.derbyMode;
  const cards=[['tournament','国内大会','8選手','trophy'],['international','国際大会','3リーグ','world'],['record','記録挑戦','自己ベスト','target']];
  const body='<section class="dr-hero"><div class="dr-hero-title">HOME RUN <strong>DERBY</strong></div><div class="dr-ball" aria-hidden="true"></div><img class="dr-hero-trophy" src="./assets/menu/trophy.svg" alt=""><div class="dr-rule-chips"><span>2:00</span><span>150 km/h</span></div></section>'+
   '<section class="dr-section"><h3>大会形式</h3><div class="dr-mode-grid">'+cards.map(([v,l,sub,icon])=>'<button data-derby-mode="'+v+'" class="dr-mode '+(mode===v?'active':'')+'" aria-pressed="'+(mode===v)+'"><span class="dr-mode-icon">'+('<svg viewBox="0 0 24 24" aria-hidden="true">'+(icon==='trophy'?'<path d="M7 3h10v8a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4M12 16v5m-4 0h8"/>':icon==='world'?'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z"/>':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>')+'</svg>')+'</span><b>'+l+'</b><span>'+sub+'</span></button>').join('')+'</div><button class="dr-online" data-action="derby-online"><span aria-hidden="true">●</span><b>オンライン対戦</b><i>›</i></button></section>'+
   '<button class="fest-entry" data-action="festival-open"><small>NEW · VARIETY GAME</small><strong>HOME RUN FESTIVAL</strong><span>6種目 / 特殊ボール / オンライン対戦 ›</span></button>'+
   '<section class="dr-section"><h3>出場打者</h3><button class="dr-selected-player" data-action="derby-player-open">'+derbySelectedPlayer(club,batter)+'<i>›</i></button></section>'+
   '<section class="dr-section"><h3>球場</h3><div class="dr-venue">'+parkMiniSVG(park)+'<div><select id="derby-park" class="field-select" aria-label="球場">'+parkOptions(park.id)+'</select><small>両翼 '+park.left+' / '+park.right+' m · 中堅 '+park.center+' m</small></div></div><div class="dr-light">'+pfChoice(GAME_LIGHTING_OPTIONS,settings.gameLighting,'data-derby-light')+'</div></section>'+
   (mode!=='record'?'<section class="dr-section dr-entrants">'+derbyEntrantOptions(club)+'</section>':'')+
   '<section class="dr-best"><header>自己ベスト</header><div><span><b>'+(best.hr||0)+'</b><small>本塁打</small></span><span><b>'+(best.distance||0)+'<em>m</em></b><small>最長飛距離</small></span><span><b>'+(best.exitKmh||0)+'<em>km/h</em></b><small>最高打球速度</small></span></div></section>'+
   '<details class="dr-rules"><summary>ルール</summary><p>1人120秒、球数無制限。打球中も残り時間は進みます。後攻は先攻の本数を超えればサヨナラ勝利。同数は1分延長、ボーナスタイムなし。</p></details>';
  pfScreen('ホームラン競争',body,'derby-setup','<button class="dr-start" data-action="start-derby"><span>'+pfIcon('play')+'</span><strong>'+(mode==='record'?'記録に挑戦':'大会を始める')+'</strong><i>›</i></button>','close');
 }
 function festivalConfig(form=settings.festivalForm||'solo',seed=null){
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const dailySeed='daily/'+day;
  return NightFestival.config({kind:form==='daily'?NightFestival.modes[NightFestival.hash(dailySeed)%6][0]:settings.festivalKind,theme:form==='daily'?NightFestival.themes[NightFestival.hash(dailySeed+'theme')%4][0]:settings.festivalTheme,form,seed:seed||(form==='daily'?dailySeed:onlineSeed())});
 }
 function setupFestival(){
  const cfg=festivalConfig();if(cfg.form==='daily')settings.derbyPark='tokyo-dome';
  const {club,batter,park}=derbySelection(),fs=NightFestival.create(cfg),best=records.festivalBests?.[NightFestival.bestKey(fs,club.id,batter.id,park.id,settings.difficulty)]||0;
  const modes=NightFestival.modes.map(([id,label,desc],i)=>`<button class="fest-mode ${cfg.kind===id?'chosen':''}" data-fest-kind="${id}" ${['cup','daily'].includes(cfg.form)?'disabled':''}><i>${['◎','♜','◉','↗','▦','✦'][i]}</i><strong>${label}</strong><small>${desc}</small></button>`).join('');
  const body=`<section class="fest-hero"><small>NIGHTBALL PRESENTS</small><h2>HOME RUN <em>FESTIVAL</em></h2><div class="fest-lightbar"></div><p>打球で遊ぶ、6つのバラエティ競技。</p><b>${fs.total} BALLS · POINT BATTLE</b></section><section class="dr-section"><h3>プレイ形式</h3><div class="fest-form">${[['solo','記録挑戦'],['cpu','CPU対戦'],['cup','3種目大会'],['daily','日替わり']].map(([v,l])=>`<button data-fest-form="${v}" class="${cfg.form===v?'chosen':''}">${l}</button>`).join('')}</div></section><section class="dr-section"><h3>競技 ${cfg.form==='cup'?'（抽選で3種目）':cfg.form==='daily'?'（日替わり固定）':''}</h3><div class="fest-grid">${modes}</div></section><section class="dr-section"><h3>ステージテーマ</h3><div class="fest-form">${NightFestival.themes.map(([v,l])=>`<button data-fest-theme="${v}" class="${cfg.theme===v?'chosen':''}" ${cfg.form==='daily'?'disabled':''}>${l}</button>`).join('')}</div><small>ムーンは低重力。テーマは実在球場の特設ステージに適用します。</small></section><section class="dr-section"><h3>出場打者</h3><button class="dr-selected-player" data-action="derby-player-open">${derbySelectedPlayer(club,batter)}<i>›</i></button></section><section class="dr-section"><h3>球場</h3><div class="dr-venue">${parkMiniSVG(park)}<div><select id="derby-park" class="field-select" ${cfg.form==='daily'?'disabled':''}>${parkOptions(park.id)}</select></div></div></section><section class="fest-best"><span>自己ベスト</span><b>${best.toLocaleString()} <small>PT</small></b></section><button class="dr-online fest-online" data-action="festival-online">● オンラインで対戦 <i>›</i></button><button class="secondary-button" data-action="festival-back">通常のホームラン競争へ</button>`;
  pfScreen('ホームランフェスティバル',body,'festival-setup','<button class="dr-start" data-action="start-derby"><strong>PLAY FESTIVAL</strong><i>›</i></button>','festival-back');
 }
 function festivalHUD(g){
  const o=g.onlineDerby&&online,c=o?.derbyContest,remote=c&&c.active!==o.derbyMyIndex,fs=c?.festival?.[c.active]||g.derby.festival;
  if(!fs)return;const latest=fs.history.at(-1),cur=NightFestival.current(fs),finished=fs.used>=fs.total,remain=fs.total-fs.used;
  const result=(remote?o.derbySpectator:g)?.phase==='result';
  const mode=result&&latest?latest.event:cur.kind,sp=result&&latest?latest.effect:NightFestival.special(fs);
  const targets=NightFestival.targets(fs),map=targets.length?'<svg class="fest-mini-map" viewBox="0 0 120 25" aria-label="ターゲットの方向">'+targets.map(t=>'<circle cx="'+(60+t.x*.9)+'" cy="'+(20-t.z*.5)+'" r="4" fill="'+(t.points>=500?'#ffe16d':'#71e9ff')+'" stroke="#101b38"/>').join('')+'</svg>':'';
  const board=$('scoreboard'),markup=`<div class="fest-hud"><div class="fest-hud-top"><strong>✦ FESTIVAL</strong><span>${c?(remote?'相手の打席 · 観戦':'あなたの打席'):'第 '+(cur.round+1)+' / '+fs.events.length+' 種目'}</span></div><div class="fest-hud-score"><div><small>${NightFestival.name(mode)}</small><b>${fs.score.toLocaleString()} <em>PT</em></b></div><div><small>残り球</small><b>${remain}<em> / ${fs.total}</em></b></div></div><div class="fest-track"><i style="width:${fs.used/fs.total*100}%"></i></div>${map}<div class="fest-effect"><span>${finished?'FINISH':NightFestival.specialName(sp)}</span><strong>${fs.combo>=3?'🔥 FEVER':latest?.combo>1?latest.combo+' COMBO':'★'}</strong>${c?'<span>相手 '+c.festival[1-c.active].score.toLocaleString()+' PT</span>':''}</div>${result&&latest?`<div class="fest-points ${latest.points?'hit':''}">+${latest.points.toLocaleString()} PT ${latest.contacts.length?' · '+latest.contacts.length+' HIT':''}${latest.bonus?' · BONUS':''}</div>`:''}</div>`;
  if(board._festMarkup!==markup||!board.querySelector('.fest-hud')){board.innerHTML=markup;board._festMarkup=markup;}
 }
 function festivalPreview(g){
  const f=g.derby.festival;g.paused=true;
  modal(modalTitle('HOME RUN FESTIVAL', '競技スタート',false)+`<div class="fest-preview"><b>${f.events.map(NightFestival.name).join(' → ')}</b><p>${f.total}球・時間制限なし。空振り、見逃しも1球としてカウント。ホームランとギミック命中でポイントを獲得！</p></div><button class="primary-button" data-action="close">開始</button><button class="secondary-button" data-action="home">戻る</button>`,'derby-bracket');
 }
 function festivalCPU(g,opp=trainingOpponent(g.teams.home.id)){
  const fs=g.derby.festival,p=NightOnlineDerby.pickBatter(opp),cpu=new NightGame('derby',g.difficulty,()=>{},{clubs:{home:opp,away:g.teams.home},park:g.park.id,parkDefinition:g.park,practiceBatter:p.id,crowdAttendance:'full',derby:{enhanced:true,mode:'record',festival:fs.config}});
  const rnd=i=>NightFestival.hash(fs.config.seed+'/cpu/'+opp.id+'/'+i)/4294967295;
  for(let i=0;i<fs.total;i++){cpu.prepare();const q=rnd(i),kind=NightFestival.current(cpu.derby.festival).kind;if(q<.1){cpu.completePitch('miss');continue;}const target=NightFestival.targets(cpu.derby.festival)[Math.floor(rnd(i+100)*Math.max(1,NightFestival.targets(cpu.derby.festival).length))];const aim=target?Math.atan2(target.x,target.y):0;cpu.startField(38+(p.power||60)*.12+q*7,kind==='bowling'?10:kind==='distance'?33:25+(rnd(i+300)-.5)*18,aim+(rnd(i+200)-.5)*.34,true,q>.8);for(let k=0;k<1600&&cpu.phase==='field';k++)cpu.update(20);if(cpu.phase==='field')cpu.finishDerbyBall(false);}
  return {name:p.name,score:cpu.derby.festival.score};
 }
 function festivalResult(g){
  const f=g.derby.festival,key=NightFestival.bestKey(f,g.teams.home.id,g.batter.id,g.park.id,g.difficulty),table=records.festivalBests||(records.festivalBests={}),best=f.score>(table[key]||0);
  if(!saved){table[key]=Math.max(table[key]||0,f.score);save();saved=true;}
  let title=best?'NEW RECORD':'FINISH',rival='';if(f.config.form==='cpu'||f.config.form==='cup'){const rivals=(f.config.form==='cup'?NightTeams.matchTeams.filter(t=>t.id!==g.teams.home.id).sort((a,b)=>NightFestival.hash(f.config.seed+a.id)-NightFestival.hash(f.config.seed+b.id)).slice(0,3):[trainingOpponent(g.teams.home.id)]).map(t=>festivalCPU(g,t));const high=Math.max(...rivals.map(t=>t.score));title=f.score===high?'DRAW':f.score>high?(f.config.form==='cup'?'CHAMPION':'VICTORY'):'DEFEAT';rival=rivals.sort((a,b)=>b.score-a.score).map(cpu=>`<p>${uiEscape(cpu.name)} · ${cpu.score.toLocaleString()} PT</p>`).join('');}
  g.setPhase('ended');g.paused=true;
  const show=()=>modal(`<div class="fest-result"><small>HOME RUN FESTIVAL</small><h2>${title}</h2><b>${f.score.toLocaleString()} <em>PT</em></b>${rival}<p>最高コンボ ${f.maxCombo} · ${f.used}球</p><div>${f.events.map((id,i)=>`<p>${NightFestival.name(id)} · ${f.history.filter(h=>h.round===i).reduce((n,h)=>n+h.points,0).toLocaleString()} PT</p>`).join('')}</div></div><button class="primary-button" data-action="restart">もう一度</button><button class="secondary-button" data-action="home">ホームへ戻る</button>`,'derby-result');
  if(['CHAMPION','VICTORY'].includes(title))derbyVictory(g,title==='CHAMPION',show);else show();
 }
 function derbyRosterList(list,batter,dataAttr='data-derby-batter'){
  return '<div class="dr-roster">'+list.map(p=>'<button type="button" class="dr-roster-player '+(p.id===batter.id?'chosen':'')+'" '+dataAttr+'="'+uiEscape(p.id)+'" aria-pressed="'+(p.id===batter.id)+'" aria-label="'+uiEscape(p.name)+' パワー '+NightPlayers.grade(p.power)+' '+p.power+'"><span class="dr-roster-no">#'+uiEscape(String(p.no))+'</span><span class="dr-roster-name"><strong>'+uiEscape(p.name)+'</strong><small>'+uiEscape(NightSquad.label(p.fieldPos||p.pos))+' · '+(p.hand==='L'?'左打':'右打')+'</small></span>'+derbyPower(p)+'<span class="dr-selected-check">'+(p.id===batter.id?'✓':'')+'</span></button>').join('')+'</div>';
 }
 function derbyPlayerSelect(){
  const {club,batter}=derbySelection(),list=(club.alumni||club.batters).slice().sort((a,b)=>b.power-a.power||b.contact-a.contact);
  const body='<section class="dr-player-picker-head"><h3>所属チーム</h3>'+derbyClubSelect(club)+'<p>パワー順 · '+list.length+'人</p></section>'+derbyRosterList(list,batter);
  pfScreen('出場打者を選ぶ',body,'derby-player','<button class="dr-start" data-action="derby-menu-back"><strong>決定 · '+uiEscape(batter.name)+'</strong><i>›</i></button>','derby-menu-back');
 }
 function onlineDerbyPlayerSelect(){
  if(!online?.myClub||online.mode!=='derby')return;
  const club=NightTeams.get(online.myClub),batter=club.batters.find(p=>p.id===online.myDerbyBatter)||NightOnlineDerby.pickBatter(club),list=club.batters.slice().sort((a,b)=>b.power-a.power||b.contact-a.contact);
  if(!batter)return;
  onlineBeginEdit();
  pfScreen('出場打者を選ぶ','<section class="dr-player-picker-head"><h3>'+uiEscape(club.name)+'</h3><p>パワー順 · '+list.length+'人</p></section>'+derbyRosterList(list,batter,'data-online-derby-player'),'derby-online-player','<button class="dr-start" data-action="online-lobby-back"><strong>決定 · '+uiEscape(batter.name)+'</strong><i>›</i></button>','online-lobby-back');
 }
 function derbyScoreText(m,i){
  const normal=m.normal[i],extra=m.extra[i];
  return normal==null?'—':extra==null?String(normal):`${normal} + ${extra}`;
 }
 function derbyBracket(g){
  const d=g.derby;
  const entry=(p,match,i,winner)=>{
   const normal=match?.normal[i],extra=match?.extra[i],score=normal==null?'—':String(normal);
   if(!p)return '<div class="derby-entry pending"><span class="dr-bracket-logo"></span><span class="derby-player">未定</span><b class="dr-bracket-score">—</b></div>';
   const name=uiEscape(p.player.name),label=name+(p.user?' · 自分':'')+(winner?' · 勝ち':'')+' · '+uiEscape(derbyScoreText(match||{normal:[null,null],extra:[null,null]},i));
   return `<div class="derby-entry${p.user?' user':''}${winner?' winner':''}" title="${label}" aria-label="${label}">
    <span class="dr-bracket-logo">${clubBadge(p.club.id,true)}</span>
    <span class="derby-player">${name}</span>
    <b class="dr-bracket-score">${score}${extra!=null?'<small>+'+extra+'</small>':''}</b>
   </div>`;
  };
  const rounds=['準々決勝','準決勝','決勝'];
  return `<section class="derby-bracket" role="region" aria-label="トーナメント表"><header class="dr-bracket-header"><span><strong>トーナメント表</strong></span><span class="dr-bracket-key"><i></i> 自分の勝ち上がり</span></header><div class="derby-tree">
   ${rounds.map((name,round)=>`<section class="derby-tree-round"><h3>${name}</h3><div class="derby-round-fixtures">${Array.from({length:4>>round},(_,slot)=>{
    const match=d.rounds[round]?.[slot],projected=round?[d.rounds[round-1]?.[slot*2]?.winner,d.rounds[round-1]?.[slot*2+1]?.winner]:[],entries=match?.entrants??projected;
    const current=match&&match===d.matchup,route=!!match?.winner?.user,joined=entries.some(p=>p?.user);
    return `<div class="derby-pair${current?' current':''}${route?' winner-path':''}${joined?' user-path':''}${match?.complete?' complete':''}"${match?.reason?' title="'+uiEscape(match.reason)+'"':''}>
     ${[0,1].map(i=>entry(entries[i],match,i,!!entries[i]&&entries[i]===match?.winner)).join('')}
    </div>`;
   }).join('')}</div></section>`).join('')}
   </div></section>`;
 }
 function derbyResultHero({title,call,round,player,club,score,opponent,opClub,opScore,won=false,champion=false,note=''}){
  const side=(name,c,n,isWin)=>`<div class="dr-result-side${isWin?' won':''}">${c?derbyClubMark(c):'<span class="dr-result-placeholder">★</span>'}<strong>${uiEscape(name)}</strong><b>${uiEscape(String(n).split(' + ')[0])}${String(n).includes(' + ')?'<small> + '+uiEscape(String(n).split(' + ')[1])+'</small>':''}</b></div>`;
  return `<section class="dr-result-hero${won?' won':''}${champion?' champion':''}"><div class="dr-result-kicker"><span>HOME RUN DERBY</span><span>${uiEscape(round)}</span></div><div class="dr-result-title"><h2 id="modal-title">${champion?'<img class="dr-champion-trophy" src="./assets/menu/trophy.svg" alt="">':''}${uiEscape(title)}</h2></div><div class="dr-result-match">${side(player,club,score,won)}<span class="dr-result-vs">–</span>${side(opponent,opClub,opScore,false)}</div>${note?'<p>'+uiEscape(note)+'</p>':''}</section>`;
 }
 function derbyRecordHero(g){
  const d=g.derby,best=records.derbyBests?.[derbyBestKey(g)]?.hr||0;
  return derbyResultHero({title:'記録挑戦 結果',call:d.turnHR>=best?'PERSONAL BEST':'RESULT',round:'記録挑戦',player:g.batter.name,club:g.teams.home,score:d.turnHR,opponent:'自己ベスト',opScore:best,won:d.turnHR>=best});
 }
 function derbyDraw(g){
  const slot=g.derby.drawSlot,club=g.teams.home;
  if(!Number.isInteger(slot)||slot<0){derbyRoundPreview(g);return;}
  g.paused=true;
  const clubArt=derbyClubMark(club),name=uiEscape(g.batter.name);
  const numbers=Array.from({length:8},(_,i)=>'<span style="--a:'+(i*45)+'deg"><b>'+(i+1)+'</b></span>').join('');
  modal('<section class="dr-draw"><header><small>HOME RUN DERBY</small><h2 id="modal-title">トーナメント抽選</h2><p>出場位置を決定します</p></header><div class="dr-draw-player">'+clubArt+'<strong>'+name+'</strong></div><div class="dr-wheel-box"><i class="dr-wheel-pointer"></i><div class="dr-wheel">'+numbers+'</div><div class="dr-wheel-hub"><b>DRAW</b></div></div><div class="dr-draw-status" role="status" aria-live="polite">抽選中…</div><div class="dr-draw-slots">'+Array.from({length:4},(_,i)=>'<div><small>第'+(i+1)+'試合</small><span data-draw-slot="'+(i*2)+'">'+(i*2+1)+'</span><span data-draw-slot="'+(i*2+1)+'">'+(i*2+2)+'</span></div>').join('')+'</div><button class="primary-button" data-action="derby-draw-skip">抽選をスキップ</button></section>','derby-draw');
  const content=$('modal-content'),wheel=content.querySelector('.dr-wheel'),status=content.querySelector('.dr-draw-status');
  const finish=()=>{if(game===g&&modalKind==='derby-draw'&&content.contains(wheel))derbyRoundPreview(g);};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
  const angle=360*4-slot*45;
  const spin=wheel.animate([{transform:'rotate(0deg)'},{transform:'rotate('+angle+'deg)'}],{duration:2600,easing:'cubic-bezier(.13,.74,.18,1)',fill:'forwards'});
  let active=-1;
  function highlight(){
   if(game!==g||modalKind!=='derby-draw'||!wheel.isConnected)return;
   const t=Math.max(0,Math.min(1,(spin.currentTime||0)/2600));
   if(t>=1){content.querySelectorAll('[data-draw-slot]').forEach(e=>e.classList.toggle('selected',Number(e.dataset.drawSlot)===slot));status.innerHTML='<strong>第'+(slot+1)+'枠</strong><span>第'+(Math.floor(slot/2)+1)+'試合に決定</span>';sound('homer');setTimeout(finish,800);return;}
   const transform=getComputedStyle(wheel).transform,m=new DOMMatrixReadOnly(transform),deg=Math.atan2(m.b,m.a)*180/Math.PI;
   const pos=((Math.round(-deg/45)%8)+8)%8;
   if(pos!==active){active=pos;content.querySelectorAll('[data-draw-slot]').forEach(e=>e.classList.toggle('selected',Number(e.dataset.drawSlot)===pos));sound('tap');}
   requestAnimationFrame(highlight);
  }
  requestAnimationFrame(highlight);
 }
 function derbyVictory(g,champion,done){
  if(g!==game){done();return;}
  const el=$('derby-victory-overlay')||document.createElement('div');
  el.id='derby-victory-overlay';el.className='derby-victory-overlay'+(champion?' champion':'');el.hidden=false;
  el.innerHTML='<div class="dr-victory-glow"></div><div class="dr-victory-head"><span>'+(g.derby.festival?'HOME RUN FESTIVAL':'HOME RUN DERBY')+'</span><small>'+uiEscape(g.derby.festival?'ポイント対決':g.derby.label||'オンライン対戦')+'</small></div><div class="dr-victory-copy">'+(champion?'<img src="./assets/menu/trophy.svg" alt="">':derbyClubMark(g.teams.home))+'<strong>'+(champion?'CHAMPION':'VICTORY')+'</strong><b>'+uiEscape(champion?'大会優勝！':g.onlineDerby?'対戦勝利！':g.derby.label+' 突破！')+'</b><span>'+uiEscape(g.batter.name)+'</span></div><button type="button" class="dr-victory-skip">結果を見る ›</button>';
  $('stage').append(el);hideImpact();hideStageBanner();renderDerbyIntro(null);g.paused=true;
  g.derbyVictory={elapsed:0,champion,duration:champion?2850:2100,done};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finishDerbyVictory(g);return;}
  sound('homer');el.querySelector('button').onclick=()=>finishDerbyVictory(g);
 }
 function finishDerbyVictory(g){
  const v=g?.derbyVictory;if(!v)return;g.derbyVictory=null;const el=$('derby-victory-overlay');if(el)el.hidden=true;
  if(game===g&&screen==='game')v.done();
 }
 function derbyRoundPreview(g){
  const d=g.derby;if(d.festival){festivalPreview(g);return;}
  if(d.mode==='record'){g.paused=true;modal(`${modalTitle('','記録挑戦',false)}<div class="derby-intro"><strong>${uiEscape(g.batter.name)}</strong><span>${clubBadge(g.teams.home.id,true)} ${uiEscape(g.park.name)}</span><b>2:00</b></div><p class="career-status-line">2分間で自己ベストを更新しよう</p><button class="primary-button" data-action="close">開始</button><button class="secondary-button" data-action="home">ホームへ戻る</button>`,'derby-bracket');return;}
  const turn=d.userBatsSecond?`後攻 · ${d.opponent.player.name}の${d.score[1-d.userIndex]}本を上回れば勝利`:'先攻 · 2分間で本数を伸ばそう';
  g.paused=true;
  modal(`${modalTitle('','ホームラン競走',false)}
   <p class="career-status-line">${d.label} · ${turn}</p>
   <div class="derby-intro"><span>${clubBadge(g.teams.home.id,true)} ${uiEscape(g.batter.name)}</span><b>VS</b><span>${clubBadge(d.opponent.club.id,true)} ${uiEscape(d.opponent.player.name)}</span></div>
   ${derbyBracket(g)}
   ${derbyWatchButton(g)}
   <button class="primary-button" data-action="close">対戦開始</button>
   <button class="secondary-button" data-action="home">ホームへ戻る</button>`,'derby-bracket');
 }
 function derbyTurnResult(g){
  const d=g.derby,action=g.derbyTransition,finished=action==='finish';if(d.festival){festivalResult(g);return;}
  if(d.mode!=='record'&&d.matchup?.winner?.user&&!g.derbyVictory&&g.derbyVictoryMatch!==d.matchup){
   g.derbyVictoryMatch=d.matchup;derbyVictory(g,finished&&!!d.champion?.user,()=>derbyTurnResult(g));return;
  }
  if(finished&&!saved){derbyRecord(g,d.history);commit(g);g.setPhase('ended');}
  if(d.mode==='record'){modal(derbyRecordHero(g)+'<div class="dr-result-actions"><button class="primary-button" data-action="restart">もう一度</button><button class="secondary-button" data-action="home">ホームへ戻る</button></div>'+derbyStats(d.history,g.park),'derby-result');return;}
  const match=d.matchup,index=d.userIndex,champion=finished&&!!d.champion?.user,won=!!match.winner?.user,extra=action==='extra';
  const title=champion?'優勝':finished?match.winner?'敗退':'引き分け':extra?'同点・延長戦':d.label+' 突破';
  const call=champion?'CHAMPION':finished?match.winner?'ELIMINATED':'DRAW':extra?'OVERTIME':'ROUND CLEAR';
  const note=match.walkOff?'サヨナラ勝利！':finished&&!champion&&d.champion?d.champion.player.name+' が優勝':'';
  const hero=derbyResultHero({title,call,round:d.label,player:g.batter.name,club:g.teams.home,score:derbyScoreText(match,index),opponent:d.opponent.player.name,opClub:d.opponent.club,opScore:derbyScoreText(match,1-index),won,champion,note});
  const history=finished?d.history:d.history.filter(h=>h.round===match.round);
  modal(hero+`<div class="dr-result-actions"><button class="primary-button" data-action="${finished?'restart':'derby-next'}">${finished?'もう一度':extra?'1分間の延長へ':'次のラウンドへ'} <span aria-hidden="true">›</span></button>${derbyWatchButton(g)}${finished?'<button class="secondary-button" data-action="home">ホームへ戻る</button>':''}</div>`+derbyBracket(g)+derbyStats(history,g.park,finished?'大会通算の打球記録':'ラウンドの打球記録'),'derby-result');
 }
 function updateDerbyClock(g,override){
  const clock=$('derby-clock');if(!clock)return;
  const c=g.onlineDerby&&online?.derbyContest,watch=derbyWatch,remote=c&&c.active!==online.derbyMyIndex;
  const remaining=override??(watch?watch.remaining:remote?online.derbyRemoteClock??NightOnlineDerby.duration(c):g.derby.remaining);
  const total=c?NightOnlineDerby.duration(c):g.derby.extra?60000:120000;
  const seconds=Math.max(0,Math.ceil(remaining/1000)),time=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  if(clock.textContent!==time)clock.textContent=time;clock.classList.toggle('low',seconds<=30);clock.classList.toggle('urgent',seconds<=10);
  const fill=$('derby-time-fill');if(fill){fill.style.width=Math.min(100,remaining/total*100)+'%';fill.classList.toggle('low',seconds<=30);}
  if(!watch&&!remote&&!g.paused&&seconds<=10&&seconds>0&&seconds!==derbyCountdown){derbyCountdown=seconds;sound('tap');}
  if(seconds>10)derbyCountdown=-1;
 }


 // Dedicated, reusable pregame screen shell. No changes to the live HUD.
 const pfIcons={back:'<path d="m15 5-7 7 7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',chevron:'<path d="m9 5 7 7-7 7"/>',swap:'<path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="M6 5a12 12 0 0 1 0 14M18 5a12 12 0 0 0 0 14"/>',lineup:'<path d="m12 3 9 9-9 9-9-9 9-9Z"/><path d="M12 9v6m-3-3h6"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',play:'<path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',check:'<path d="m5 12 4 4L19 6"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>'};
 const pfIcon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true">${pfIcons[id]||''}</svg>`;
 const pregameColor=c=>/^#[0-9a-f]{6}$/i.test(c?.color||'')?c.color:'#2785c4';
 const pfHeader=(title,back='close')=>`<header class="pf-header"><button type="button" class="pf-back" data-action="${back}" aria-label="${back==='close'?'閉じる':'戻る'}">${pfIcon(back==='close'?'close':'back')}</button><h2 id="modal-title">${title}</h2><span class="pf-header-mark" aria-hidden="true">${pfIcon('ball')}</span></header>`;
 function pfScreen(title,body,kind,footer='',back='ui-park-back',above=''){
  modal(`${pfHeader(title,back)}${above}<div class="pf-body">${body}</div>${footer?`<footer class="pf-footer">${footer}</footer>`:''}`,kind);
 }
 const pfChoice=(pairs,key,attribute)=>`<div class="pf-choice${pairs.length===9?' pf-innings':pairs.length===6?' pf-six-choices':''}" role="group">${pairs.map(([v,l])=>`<button type="button" ${attribute}="${v}" aria-pressed="${key===v}" class="${key===v?'active':''}">${l}</button>`).join('')}</div>`;
 const pfLink=(icon,label,value,action)=>`<button type="button" class="pf-link" data-action="${action}"><span class="pf-link-icon">${pfIcon(icon)}</span><span class="pf-link-copy"><small>${label}</small><b>${value}</b></span><span class="pf-chevron">${pfIcon('chevron')}</span></button>`;
 function matchTeamsHTML(){
  const own=matchClub(settings.matchTeam),opponent=matchClub(settings.matchOpponent);
  const card=(key,club,label,order)=>`<button type="button" class="pf-team" data-ui-team-side="${key}" style="--team-color:${pregameColor(club)}" aria-label="${label}：${uiEscape(club.name)}" title="${uiEscape(club.name)}"><span class="pf-team-label">${label}</span><span class="pf-team-logo">${clubBadge(club.id)}</span><b${club.custom?' data-no-localize':''}>${uiEscape(club.name)}</b><span class="pf-team-side">${order}</span><i class="pf-team-edit" aria-hidden="true">${pfIcon('swap')}</i></button>`;
  return `<div class="pf-matchup">${card('home',own,'自チーム',settings.matchUserHome?'後攻':'先攻')}<span class="pf-vs" aria-hidden="true">VS</span>${card('away',opponent,'相手チーム',settings.matchUserHome?'先攻':'後攻')}</div>`;
 }
 function matchPickerGroup(id){return NightDream.group(id)|| (id.startsWith('custom-team-')?'custom':id.startsWith('kbo-')?'kbo':id.startsWith('npb-')?'npb':'cpbl');}
 function matchDefaultPark(){return matchClub(settings.matchUserHome?settings.matchTeam:settings.matchOpponent).park;}
 function setupMatchTeams(reset=false){
  if(reset){
   scoutMode=false;scoutClub=null;
   previewKit=(matchPickSide==='home')===settings.matchUserHome?'home':'away';
  }
  matchContext='match';
  const chosen=matchPickSide==='home'?settings.matchTeam:settings.matchOpponent;
  const current=matchClub(scoutClub||chosen),park=NightPlayers.parks.find(p=>p.id===current.park),player=ace(current);
  const scout=`<section class="pf-scout" style="--team-color:${pregameColor(current)}">
   <span id="scout-player"></span>
   <div class="scout-info">
    <div class="scout-title">${clubBadge(current.id,true)}<b${current.custom?' data-no-localize':''}>${uiEscape(current.name)}</b></div>
    <span>${uiEscape(park?.name)} · #${uiEscape(player?.no)} ${uiEscape(player?.name)}</span>
    <div class="scout-grades">${scouting(current)}</div>
    ${pfChoice([['home',homeWord('ホーム','主場','홈')],['away',homeWord('ビジター','客場','원정')]],previewKit,'data-scout-kit')}
   </div>
  </section>
  <div class="scout-tools"><button type="button" data-scout-mode aria-pressed="${scoutMode}">${scoutMode?'✓ ':''}${homeWord('球団を見比べる','比較球隊','구단 비교')}</button>${scoutMode?`<button type="button" class="pf-primary" data-scout-choose="${uiEscape(current.id)}">${homeWord('この球団に決定','選擇此隊','이 구단 선택')}</button>`:''}</div>`;
  const clubs=matchClubGroup==='custom'?NightTeams.custom||[]:matchClubGroup==='npb'?NightTeams.npb:matchClubGroup==='kbo'?NightTeams.kbo:NightTeams.all;
  const tile=c=>`<button type="button" class="pf-team-tile ${current.id===c.id?'selected':''}" style="--team-color:${pregameColor(c)}" data-match-club="${c.id}" aria-pressed="${current.id===c.id}">${clubBadge(c.id)}<b${c.custom?' data-no-localize':''}>${uiEscape(c.short)}</b>${current.id===c.id?`<span class="pf-check">${pfIcon('check')}</span>`:''}</button>`;
  pfScreen('球団選択',`<div class="pf-select-side">${pfChoice([['home','自チーム'],['away','相手チーム']],matchPickSide,'data-match-side')}</div>${scout}<div class="pf-sticky-filter">${pfChoice([['cpbl','CPBL'],['npb','NPB'],['kbo','KBO'],...(NightTeams.custom?.length?[['custom','カスタム']]:[])],matchClubGroup,'data-match-group')}</div><div class="pf-team-grid">${clubs.map(tile).join('')}${NightDream.get('dream-'+matchClubGroup)?tile(NightDream.get('dream-'+matchClubGroup)):''}</div><details class="pf-source"><summary>査定の根拠・出典</summary><p class="modal-note">${matchClubGroup==='npb'?'2026年公式成績から個別査定。ファーム2球団も選択可能。球速・球種などはゲーム用推定です。':matchClubGroup==='kbo'?'KBO 2026年公式成績から査定。未確認の投打・守備位置・背番号、球速・球種はゲーム用推定または未設定です。':'選手名鑑で個別の査定情報を確認できます。'}</p></details>`,'match-teams');
  refreshDugout();
 }
 function matchPresetContext(){
  return {teamIds:[...NightTeams.matchTeams.map(c=>c.id),...NightDream.ids(),'dream'],parkIds:NightPlayers.parks.map(p=>p.id),defaults:{matchTeam:'owls',matchOpponent:'foxes',park:'night'}};
 }
 function matchPresetsHTML(){
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const presets=NightMatchPresets.load();
  const summary=p=>{const v=NightMatchPresets.sanitizeValues(p.values,matchPresetContext()),park=NightPlayers.parks.find(x=>x.id===v.park);return `${matchClub(v.matchTeam).short} vs ${matchClub(v.matchOpponent).short} · ${v.innings}イニング${park?' · '+park.name:''}`;};
  return `<div class="setup-section match-presets"><label for="match-preset-name">お気に入りプリセット</label><div class="match-preset-save"><input id="match-preset-name" class="field-select" type="text" maxlength="24" placeholder="プリセット名（例：いつもの設定）"><button type="button" class="match-preset-save-button" data-action="match-preset-save">現在の設定を保存</button></div>${presets.length?`<div class="match-preset-list">${presets.map(p=>`<div class="match-preset-row"><button type="button" class="match-preset-apply" data-match-preset="${p.id}"><b>${esc(p.name)}</b><small>${esc(summary(p))}</small></button><button type="button" class="match-preset-delete" data-action="match-preset-delete" data-preset-id="${p.id}" aria-label="${esc(p.name)}を削除">削除</button></div>`).join('')}</div>`:'<p class="modal-note">現在の対戦設定に名前を付けて保存すると、ここからワンタップで呼び出せます。</p>'}</div>`;
 }
 function applyMatchPreset(id){
  const preset=NightMatchPresets.get(id);
  if(!preset){toast('プリセットが見つかりませんでした');setupMatch();return;}
  // Stale entries (deleted custom park, removed club) fall back per-field
  // inside sanitizeValues; applying only rewrites the setup screen's
  // settings — the match still starts through the usual flow.
  const values=NightMatchPresets.sanitizeValues(preset.values,matchPresetContext());
  // v153: presets now also carry randomRoster + the variant rules.
  // Keys a pre-v153 preset does not carry are omitted from values, so
  // Object.assign leaves those live settings untouched. When the random
  // roster flag actually flips, drop the drawn roster like the setup
  // toggle handler does, so the next lineup is drawn under the new flag.
  const hadRandomRoster=settings.randomRoster;
  Object.assign(settings,values);settings.customDifficulty={...values.customDifficulty};globalThis.NightGameCustomDifficulty=settings.customDifficulty;
  if(settings.randomRoster!==hadRandomRoster)randomMatch=null;
  lineupConfig('match').config.pitcher=values.pitcher;
  save();setupMatch();toast(`プリセット「${preset.name}」を呼び出しました`);
 }
 const MATCH_WEATHER_CHOICES=[['auto','おまかせ'],['clear','晴れ'],['cloudy','曇り'],['rain','雨']];
 function selectedMatchWeather(park,choice=settings.matchWeather){
  return NightGame.isIndoorPark(park)?'clear':MATCH_WEATHER_CHOICES.some(([id])=>id===choice)?choice:'auto';
 }
 function matchWeatherForecast(park,choice=settings.matchWeather){
  const selected=selectedMatchWeather(park,choice),forecast=NightGame.rollForecast(park);
  if(selected!=='auto'){forecast.weather=selected;forecast.weatherLabel=NightGame.weatherLabelFor(selected);}
  return {...forecast,choice:selected};
 }
 let matchForecast=null,pennantForecast=null;
 function ensureMatchForecast(){
  const park=NightPlayers.parks.find(p=>p.id===settings.park)||NightPlayers.parks[0],choice=selectedMatchWeather(park);
  if(!matchForecast||matchForecast.park!==park.id||matchForecast.choice!==choice)matchForecast=matchWeatherForecast(park);
  return matchForecast;
 }
 function ensurePennantForecast(fixture){
  if(league?.forecast)return league.forecast(fixture);
  const park=NightPlayers.parks.find(p=>p.id===NightTeams.get(fixture.home).park)||NightPlayers.parks[0];
  let x=NightPennantHub.seed(league,fixture);const key=x+'@'+park.id;
  const draw=()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/4294967296);
  if(!pennantForecast||pennantForecast.key!==key)pennantForecast={key,...NightGame.rollForecast(park,draw,false)};
  return pennantForecast;
 }
 function weatherForecastHTML(forecast){
  const wind=forecast.wind||0,windText=forecast.windDirection!=null?`風速 ${wind} m/s · ${forecast.windDirection}°`:wind>0?`追い風 ${wind} m`:wind<0?`向かい風 ${Math.abs(wind)} m`:'無風';
  const icon=forecast.weather==='rain'?'🌧':forecast.weather==='cloudy'?'☁':'☀';
  const note=forecast.weather==='rain'?'雨で打球は失速し、守備のエラーが増える見込み':forecast.weather==='cloudy'?'天候による影響は小さい見込み':'好天の見込み。風向きに注意';
  return `<div class="weather-forecast" data-weather-forecast data-weather="${forecast.weather}" data-wind="${wind}" role="note" aria-label="天気予報 ${forecast.weatherLabel}、${windText}"><span class="weather-forecast-title">天気予報</span><b>${icon} ${forecast.weatherLabel}</b><span>${windText}</span><small>${note}</small></div>`;
 }
 const uiEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let parkMiniSerial=0;
 function mochiParkMiniSVG(park){
  const l=NightStadium.artLayout(park),s=park.customSpec,k=Math.min(144/l.width,89/l.height),ox=90-(l.minX+l.maxX)*k/2,oy=55+(l.minZ+l.maxZ)*k/2;
  const project=(x,z)=>[ox+x*k,oy-z*k],pts=NightStadium.outline(park).map(([x,z])=>project(x,z)),coords=pts.map(q=>q.map(n=>n.toFixed(2)).join(',')).join(' '),clip='mochi-park-'+(++parkMiniSerial);
  const fair=NightStadium.fairOutline(park),poles=[fair[0],fair.at(-1)].map(([x,z])=>project(x,z)),home=project(0,0),mound=project(0,18.4);
  const images=l.decals.map(d=>{const [x,y]=project(d.x,d.z);return `<image href="${d.src}" x="${x}" y="${y}" width="${d.w*k}" height="${d.h*k}" preserveAspectRatio="none"/>`;}).join('');
  const bases=[[0,0],[-19.4,19.4],[19.4,19.4],[0,38.8]].map(([x,z])=>project(x,z)),baseD=bases.map(([x,y])=>`<rect x="${x-1}" y="${y-1}" width="2" height="2" fill="#fff"/>`).join('');
  const dirt=s.infield==='cutouts'?bases.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.1" fill="${s.clayColor}"/>`).join(''):`<polygon points="${[bases[0],bases[1],bases[3],bases[2]].map(q=>q.join(',')).join(' ')}" fill="${s.clayColor}"/>`;
  const lines=`M${poles[0].join(' ')} L${home.join(' ')} L${poles[1].join(' ')}`;
  return `<svg class="ui-park-mini" viewBox="0 0 180 110" aria-hidden="true"><defs><clipPath id="${clip}"><polygon points="${coords}"/></clipPath></defs><rect width="180" height="110" rx="8" fill="#122e48"/><polygon points="${coords}" fill="${s.turfColor}" stroke="${s.seatColor}" stroke-width="15" stroke-linejoin="round"/><polygon points="${coords}" fill="${s.turfColor}" stroke="${s.railColor}" stroke-width="8" stroke-linejoin="round"/><g clip-path="url(#${clip})"><polygon points="${coords}" fill="${s.turfColor}"/>${images}${dirt}<circle cx="${mound[0]}" cy="${mound[1]}" r="1.7" fill="${s.clayColor}"/><path d="${lines}" fill="none" stroke="${NightStadium.faceArt(park)?'#536075':'#fff'}" stroke-width=".8"/>${baseD}</g><polygon points="${coords}" fill="none" stroke="${s.wallColor}" stroke-width="1.5"/>${poles.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.8" fill="#ffd34f" stroke="#80661f" stroke-width=".4"/>`).join('')}</svg>`;
 }
 function parkMiniSVG(park){
  if(NightStadium.mochi(park))return mochiParkMiniSVG(park);
  const scale=Math.min(.55,80/Math.max(park.center,park.left,park.right,...(park.fenceAnchors||[])));
  const points=Array.from({length:31},(_,i)=>{const a=-Math.PI/4+i*Math.PI/60,d=NightPlayers.wallDistance(park,a);return [90+Math.sin(a)*d*scale,98-Math.cos(a)*d*scale];});
  const coords=pts=>pts.map(pt=>pt.map(n=>n.toFixed(1)).join(',')).join(' ');
  const expanded=(scale)=>points.map(([x,y])=>[90+(x-90)*scale,98+(y-98)*scale]);
  const turf=park.turf!==undefined&&Number.isFinite(park.turf)?'#'+Math.round(park.turf).toString(16).padStart(6,'0').slice(-6):'#448d59';
  const dome=park.theme==='dome'||park.id?.includes('dome');
  const bands=[1.23,1.15,1.07].map((scale,k)=>`<polyline points="${coords(expanded(scale))}" stroke="${k===1?'#728c9b':'#476176'}" stroke-width="4.4" fill="none"/>`).join('');
  const foul=`M90 98 L${points[0].join(' ')} M90 98 L${points.at(-1).join(' ')}`;
  return `<svg class="ui-park-mini" viewBox="0 0 180 110" aria-hidden="true"><rect width="180" height="110" rx="8" fill="#122e48"/>${dome?'<ellipse cx="90" cy="55" rx="84" ry="49" fill="#213f57" stroke="#829bad" stroke-width="2"/>':''}${bands}<polygon points="90,98 ${coords(points)}" fill="${turf}" stroke="#b8d4c8" stroke-width="1.4"/><path d="M90 98 114 74 90 50 66 74Z" fill="#c89b70"/><path d="M90 92 108 74 90 56 72 74Z" fill="${turf}"/><path d="${foul}" fill="none" stroke="#f3f3e1" stroke-width=".8"/><circle cx="90" cy="74" r="3.7" fill="#c89b70"/><path d="M87 50h6v3h-6ZM66 72h4v4h-4ZM110 72h4v4h-4Z" fill="#fff"/><circle cx="90" cy="98" r="2" fill="#fff"/></svg>`;
 }
 function parkGroup(p){return p.custom?'custom':p.school?'school':p.league==='kbo'?'kbo':p.league==='npb'||['toyama','tokyo-dome'].includes(p.id)?'npb':'cpbl';}
 let parkPickerGroup='cpbl';
 function parkPicker(opening=false,kind='match'){
  const isOnline=kind==='online',selected=isOnline?onlineParkId():settings.park;
  if(opening)parkPickerGroup=parkGroup(NightPlayers.parks.find(p=>p.id===selected)||NightPlayers.parks[0]);
  const groups=[['cpbl','台湾'],['npb','日本'],['kbo','韓国'],['school','高校野球'],['custom','カスタム']];
  const parks=NightPlayers.parks.filter(p=>parkGroup(p)===parkPickerGroup);
  pfScreen('球場選択',`<div class="pf-sticky-filter">${pfChoice(groups,parkPickerGroup,isOnline?'data-online-park-group':'data-ui-park-group')}</div><div class="pf-park-grid">${parks.map(p=>`<button type="button" class="pf-park-tile ${p.id===selected?'selected':''}" data-${isOnline?'online':'ui'}-park="${uiEscape(p.id)}" aria-pressed="${p.id===selected}">${parkMiniSVG(p)}<span><b>${uiEscape(p.name)}</b><small>${p.left??p.corner} / ${p.center} / ${p.right??p.corner} m</small></span>${p.id===selected?`<span class="pf-check">${pfIcon('check')}</span>`:''}</button>`).join('')}</div>${isOnline?'<p class="modal-note">カスタム球場の設定は対戦相手へ自動で送信されます。</p>':'<button class="pf-secondary pf-wide" data-action="stadium-editor">球場エディタ（カスタム球場を作成）</button>'}`,isOnline?'online-park':'park-picker','',isOnline?'online-lobby-back':'ui-park-back');
 }
 function pitcherMetric(label,value){
  const v=Number(value),grade=Number.isFinite(v)?NightPlayers.grade(v):'—';
  return `<span class="pf-pitch-metric"><small>${label}</small><b class="grade-${grade}">${grade}</b><span>${Number.isFinite(v)?Math.round(v):'—'}</span></span>`;
 }
 function matchPitchers(kind='match'){
  const isOnline=kind==='online',{club,config}=lineupConfig(kind),seed=lineupConditionSeed(kind);
  const {key,staff}=reliefPregameState(kind,club,config),inspected=reliefSelection?.key===key?staff.find(p=>p.id===reliefSelection.id):null;
  const selected=inspected||club.pitchers[config.pitcher]||club.pitchers[0];
  const summary=selected?`<div class="pf-pitch-selected"><span class="pf-pitch-selected-label">${inspected?"投手詳細":"選択中の先発投手"}</span><div class="pf-pitch-selected-name">${lineupConditionFace(seed,selected)}<strong>${uiEscape(selected.name)}</strong><b>#${uiEscape(selected.no??'—')}</b></div><div class="pf-pitch-selected-stats"><span><small>球速</small><b>${selected.velocity??'—'} <i>km/h</i></b></span>${pitcherMetric('制球',selected.control)}${pitcherMetric('スタミナ',selected.stamina)}</div></div>`:'';
  const row=(p,i)=>`<button type="button" class="pf-pitcher-row pf-pitch-card ${config.pitcher===i?'selected':''}" data-${isOnline?'online':'ui'}-pitcher="${i}" aria-pressed="${config.pitcher===i}"><span class="pf-pitcher-no">${uiEscape(p.no??'—')}</span><span class="pf-pitcher-name"><b>${uiEscape(p.name)}</b><small>${p.hand==='L'?'左投':'右投'} · ${pitchRole(p)}</small></span>${lineupConditionFace(seed,p)}<span class="pf-pitcher-speed"><b>${p.velocity??'—'}</b><small>km/h</small></span><span class="pf-pitcher-grade grade-${NightPlayers.grade(NightSquad.overall(p))}">${NightPlayers.grade(NightSquad.overall(p))}</span><span class="pf-pitcher-check">${config.pitcher===i?pfIcon('check'):''}</span><span class="pf-pitch-card-metrics">${pitcherMetric('制球',p.control)}${pitcherMetric('スタミナ',p.stamina)}${pitcherMetric('変化量',p.movement)}</span></button>`;
  const groups=[['先発',p=>p.role==='SP'||!['RP','CP'].includes(p.role)],['中継ぎ',p=>p.role==='RP'],['抑え',p=>p.role==='CP']];
  const done=isOnline?'online-lobby-back':'ui-park-back';
  pfScreen('先発投手',`<div class="pf-current">${clubBadge(club.id,true)}<b>${uiEscape(club.name)}</b></div>${reliefPregame(kind,club,config,seed)}${unifiedPitchers(kind)?'':groups.map(([label,filter])=>{const list=club.pitchers.map((p,i)=>({p,i})).filter(({p})=>filter(p));return list.length?`<h3 class="pf-section-label">${label} <small>${list.length}人</small></h3><div class="pf-pitcher-list">${list.map(({p,i})=>row(p,i)).join('')}</div>`:'';}).join('')}`,isOnline?'online-pitchers':'match-pitchers',`<button class="pf-primary pf-wide" data-action="${done}">決定</button>`,done,summary);
 }

 function matchRuleCount(){
  return ['randomRoster','variantFullCount','variantMetalBat','variantLowReboundBat','variantNoBreaking','variantTwoOuts','hardcore'].filter(k=>settings[k]).length+(settings.handicapUserRuns>0?1:0)+(settings.handicapCpuRuns>0?1:0)+(settings.handicapUserOuts===4?1:0)+(settings.handicapCpuOuts===2?1:0);
 }
 function matchOptions(){
  pregameRoster=false;
  pfScreen('詳細設定',`<div class="pf-advanced"><div class="setup-section"><label>編成</label><div class="setting-row"><div><strong>ランダム編成</strong><small>両チームの選手を全リーグのプールから毎試合ランダムに編成（通常対戦のみ）</small></div><button class="toggle ${settings.randomRoster?'on':''}" data-toggle="randomRoster" role="switch" aria-checked="${!!settings.randomRoster}" aria-label="ランダム編成"></button></div></div><div class="setup-section"><label>変則ルール（通常対戦のみ・組み合わせ可）</label>${[['variantFullCount','フルカウント開始','全打席が2ボール2ストライクから始まる'],['variantMetalBat','金属バット','打球の初速が上がり、長打が出やすくなる（低反発バットとは同時使用不可）'],['variantLowReboundBat','低反発バット','打球の初速が下がり、長打が出にくくなる（金属バットとは同時使用不可）'],['variantNoBreaking','変化球禁止','両投手ともストレートのみ（球種ボタンも無効化）'],['variantTwoOuts','2アウト制','2アウトで攻守交代']].map(([v,l,d])=>`<div class="setting-row"><div><strong>${l}</strong><small>${d}</small></div><button class="toggle ${settings[v]?'on':''}" data-toggle="${v}" role="switch" aria-checked="${!!settings[v]}" aria-label="${l}"></button></div>`).join('')}</div><div class="setup-section"><label>情報制限ハードコア（通常対戦のみ）</label><div class="setting-row"><div><strong>ハードコアモード</strong><small>自分の打席で、球種・球速・変化量の表示、配球チャート、タイミングリング、前球マーカーをすべて消します。ボールの軌道と読みだけで打つ上級者向けです</small></div><button class="toggle ${settings.hardcore?'on':''}" data-toggle="hardcore" role="switch" aria-checked="${!!settings.hardcore}" aria-label="ハードコアモード"></button></div></div><div class="setup-section"><label>ハンデ（通常対戦のみ・CPUの能力は変わりません）</label><div class="setting-label">自分の先行点</div><div class="segmented">${[0,1,2,3].map(n=>`<button data-handicap="userRuns:${n}" class="${settings.handicapUserRuns===n?'active':''}">${n}点</button>`).join('')}</div><div class="setting-label">相手の先行点</div><div class="segmented">${[0,1,2,3].map(n=>`<button data-handicap="cpuRuns:${n}" class="${settings.handicapCpuRuns===n?'active':''}">${n}点</button>`).join('')}</div><div class="setting-label">自分の攻撃のアウト数</div><div class="segmented">${[[3,'3アウト（通常）'],[4,'4アウト（優遇）']].map(([n,l])=>`<button data-handicap="userOuts:${n}" class="${settings.handicapUserOuts===n?'active':''}">${l}</button>`).join('')}</div><div class="setting-label">相手の攻撃のアウト数</div><div class="segmented">${[[3,'3アウト（通常）'],[2,'2アウト（優遇）']].map(([n,l])=>`<button data-handicap="cpuOuts:${n}" class="${settings.handicapCpuOuts===n?'active':''}">${l}</button>`).join('')}</div></div><button class="league-inline-button" data-action="stadium-editor">球場エディタ（カスタム球場を作成）</button><button class="league-inline-button" data-action="match-scout">相手をスカウト</button><button class="league-inline-button" data-action="ui-match-roster">選手の能力を見る</button></div>`,'match-options',`<button class="pf-primary pf-wide" data-action="ui-park-back">決定</button>`);
 }
 function matchPresetsScreen(){
  pfScreen('お気に入りプリセット',`<div class="pf-advanced">${matchPresetsHTML()}</div>`,'match-presets');
 }
 const CROWD_CHOICES=[['full','満員'],['high','75%'],['medium','50%'],['low','25%'],['empty','無観客'],['auto','おまかせ']];
 function crowdChoice(onlineMode=false){return '<div class="pf-light"><label>観客数</label>'+pfChoice(CROWD_CHOICES,settings.crowdAttendance,onlineMode?'data-online-crowd':'data-match-crowd')+'</div>';}
 function weatherChoice(park,onlineMode=false,readonly=false,choice=settings.matchWeather){
  if(NightGame.isIndoorPark(park))return '<div class="pf-light"><label>天候</label><b>屋内（固定）</b></div>';
  const selected=selectedMatchWeather(park,choice);
  return '<div class="pf-light"><label>天候</label>'+(readonly?'<b>'+uiEscape(MATCH_WEATHER_CHOICES.find(([id])=>id===selected)?.[1]||'おまかせ')+'</b>':pfChoice(MATCH_WEATHER_CHOICES,selected,onlineMode?'data-online-weather':'data-match-weather'))+'</div>';
 }
 const CPU_LEVEL_CHOICES=[['easy','やさしい'],['normal','ふつう'],['strong','強い'],['expert','かなり強い'],['elite','最強'],['ultimate','超最強']];
 function cpuDifficultyHTML(){
  return `<section class="pf-cpu"><div class="pf-cpu-head"><b>CPUの強さ</b><small>推奨：強い</small></div>${pfChoice(CPU_LEVEL_CHOICES,settings.cpuLevel,'data-cpu-level')}<details class="pf-cpu-detail"><summary>打撃・投球・守備・走塁の個別調整</summary>${[['bat','CPU打撃','選球眼・ミート精度・タイミング'],['pitch','CPU投球','配球・コース・制球'],['field','CPU守備','初動・捕球の精度'],['run','CPU走塁','積極性・帰塁判断']].map(([k,l,d])=>`<div class="setting-slider"><label for="cd-${k}">${l}（${d}） <output id="cd-${k}-output">${settings.customDifficulty[k]>0?'+':''}${settings.customDifficulty[k]}</output></label><input id="cd-${k}" data-custom-diff="${k}" type="range" min="-10" max="10" step="1" value="${settings.customDifficulty[k]}"></div>`).join('')}<p class="modal-note">選択した強さに上乗せします。0は補正なし。</p></details></section>`;
 }
 function cpuMatchSettings(){return {cpuLevel:settings.cpuLevel,customDifficulty:{...settings.customDifficulty}};}
 function setupMatch(){
  globalThis.NightPerformance?.mark('setup');
  matchContext='match';pregameRoster=false;
  const pending=pendingOrdinaryMatch(),{club,config,players}=lineupConfig('match');
  const pitcher=club.pitchers[config.pitcher],park=NightPlayers.parks.find(p=>p.id===settings.park)||NightPlayers.parks[0],forecast=ensureMatchForecast();
  const wind=forecast.wind||0,windText=forecast.windDirection!=null?`風速 ${wind} m/s · ${forecast.windDirection}°`:wind>0?`追い風 ${wind} m`:wind<0?`向かい風 ${Math.abs(wind)} m`:'無風';
  const icon=forecast.weather==='rain'?'🌧':forecast.weather==='cloudy'?'☁':'☀',count=matchRuleCount();
  const pitcherValue=pitcher?`${uiEscape(pitcher.name)} <small class="pf-inline-stat">${pitcher.velocity} km/h</small>`:'—';
  const orderPreview=`<span class="pf-order-preview">${players.map((p,i)=>`<span><i>${i+1}</i><b>${uiEscape(p.name)}</b><small>${NightSquad.label(p.fieldPos||p.pos)}</small></span>`).join('')}</span>`;
  const ticket=`<section class="pf-ticket"><b>${uiEscape(park.name)}</b>
   <span>${settings.innings}${homeWord('回','局','회')} · CPU ${CPU_LEVEL_CHOICES.find(([v])=>v===settings.cpuLevel)?.[1]||'—'}</span>
   <span>${homeWord('操作','操作','플레이')}：${uiEscape(club.short)} · ${settings.matchUserHome?'後攻':'先攻'}</span>
   <span>${settings.manualRunning?homeWord('手動走塁','手動跑壘','수동 주루'):homeWord('自動走塁','自動跑壘','자동 주루')}</span></section>`;
  const body=`${matchTeamsHTML()}${ticket}<div class="pf-conditions"><div><label>先攻・後攻</label>${pfChoice([[false,'先攻'],[true,'後攻']],settings.matchUserHome,'data-match-home')}</div><div><label>イニング</label>${pfChoice(MATCH_INNINGS.map(n=>[n,n+'回']),settings.innings,'data-innings')}</div></div>${cpuDifficultyHTML()}
  <section class="pf-venue"><button type="button" class="pf-venue-main" data-action="ui-park-open">${parkMiniSVG(park)}<span><b>${uiEscape(park.name)}</b><small>${icon} ${forecast.weatherLabel} · ${windText}</small></span><span class="pf-chevron">${pfIcon('chevron')}</span></button><div class="pf-light"><label>時間帯</label>${pfChoice(GAME_LIGHTING_OPTIONS,settings.gameLighting,'data-ui-light')}</div>${crowdChoice()}${weatherChoice(park)}</section>
  <div class="pf-roster">${pfLink('ball','先発投手',pitcherValue,'ui-pitcher-open')}<button type="button" class="pf-link pf-order-link" data-action="match-lineup"><span class="pf-link-icon">${pfIcon('lineup')}</span><span class="pf-link-copy"><small>オーダー編成</small><b>${players.length}人</b></span><span class="pf-chevron">${pfIcon('chevron')}</span>${orderPreview}</button></div>
  <div class="pf-aux"><button type="button" data-action="ui-options-open">${pfIcon('gear')}<span>詳細設定</span>${count?`<b class="pf-count">${count}</b>`:''}${pfIcon('chevron')}</button><button type="button" data-action="ui-presets-open">${pfIcon('star')}<span>プリセット</span>${pfIcon('chevron')}</button></div><button class="pf-presentation-link" data-action="match-presentation">${pfIcon('play')}<span>試合の演出</span><b>${PRESENTATION_CHOICES.find(([v])=>v===settings.presentationMode)?.[1]||'フル'}</b>${pfIcon('chevron')}</button>`;
  const resume=pending?`<button type="button" class="pf-presentation-link pf-resume-match" data-action="ui-resume-match">${pfIcon('play')}<span>中断した試合を再開</span><b>${uiEscape(pending.detail)}</b>${pfIcon('chevron')}</button>`:'';
  pfScreen('対戦',resume+body,'setup',`${pending?'<p class="pf-warning">開始すると、中断中の試合を置き換えます。</p>':''}<div class="pf-launch"><button class="pf-secondary" data-action="spectate-start">観戦</button><button class="pf-primary" data-action="ui-match-start">${pfIcon('play')}<span>試合開始</span></button></div>`,'close');
 }

 const descriptions={韋駄天:'一塁への到達が速く、外野も広く守る俊足型。',巧打:'大きいミートカーソルでヒットを重ねる巧打型。',勝負強い:'二・三塁に走者がいるとミート範囲と打球の強さが上昇。',長距離砲:'高いパワーに加え、強振時に打ち出し角が上がる長打型。',強肩:'外野からの送球が速く、進塁を防ぐ。',強打:'強い打球を打つ中軸タイプ。',俊足巧打:'ミートと走力を両立し、打線をつなぐ。',守備職人:'広い捕球範囲と素早い打球反応でアウトを取る。',チャンスメーカー:'高いミートと走力で上位打線を支える。',本格派:'速球と変化球を組み合わせ、長いイニングを投げる。',精密制球:'四球の少なさが制球力に反映され、狙いを定めやすい。',速球派:'計測された速球の平均球速が高く、直球で押せる。',技巧派:'制球と変化球で打者の芯を外す。',変化球派:'変化球と緩急を組み合わせて打者を抑える。',奪三振型:'奪三振率と長打の抑制が球威に反映される。',緩急派:'速球と大きな速差の変化球でタイミングを外す。',先発型:'登板数と投球回に応じた持久力で試合を作る。',バランス:'各能力を本人の実成績から換算した選手。'};
 const rankTile=(label,n)=>`<span class="rank-tile grade-${NightPlayers.grade(n)}"><small>${label}</small><b>${NightPlayers.grade(n)}</b><em>${n}</em></span>`;
 const batRatings=p=>[['ミート',p.contact],['パワー',p.power],['走力',p.run],['守備',p.field],['肩',p.arm]].map(([l,n])=>rankTile(l,n)).join('');
 function apbcRatingEvidenceHTML(p){
  const s=p.stats||{},thrower=p.pos==='P',fmt=(v,d=0)=>Number.isFinite(v)?Number(v).toFixed(d):'—',v=p.velocityEvidence||{};
  const facts=thrower?[['防御率',fmt(s.era,2)],['投球回',s.ipText||'—'],['奪三振',fmt(s.k)],['K/9',fmt(s.k9,2)],['BB/9',fmt(s.bb9,2)],['WHIP',fmt(s.whip,2)]]:[['打率',fmt(s.avg,3).replace(/^0/,'')],['本塁打',fmt(s.hr)],['盗塁',fmt(s.sb)],['打席',fmt(s.pa)],['三振率',Number.isFinite(s.so)&&s.pa?fmt(s.so/s.pa*100,1)+'%':'—'],['OPS',fmt(s.ops,3)]];
  const small=thrower?s.ip<20:s.pa<100,period=Array.isArray(p.statsPeriod)?`${p.statsPeriod[0]} ～ ${p.statsPeriod[1]}`:p.statsPeriod||p.statsAsOf||'2026シーズン成績';
  return `<section class="rating-evidence"><div class="rating-evidence-heading"><b>${p.ratingsProvisional?'ゲーム用暫定査定':'成績に基づく査定'}</b><span>${p.season} / ${p.statsLevel}</span></div><p class="apbc-stat-label"><span>${p.club}</span>${p.nativeName&&p.nativeName!==p.name?`<span>${p.nativeName}</span>`:''}</p><div class="source-stats">${facts.map(([label,value])=>`<div><small>${label}</small><strong>${value}</strong></div>`).join('')}</div><p class="estimate-note">${thrower?'変化量・未計測の球速・未確認の球種は推定':'守備・肩は守備位置をもとに推定。走力は走塁成績の指標です。'}</p>${thrower?`<p class="speed-evidence">${p.speedEstimated?'速球（推定）':'速球の公開値'} <b>${fmt(v.fastAvg||p.velocity,1)} km/h</b>${v.fastMax?` / 最高 ${fmt(v.fastMax,1)}`:''}<small>${v.speedBasis||'ゲーム用推定'}${v.fastSamples?`・${v.fastSamples}球`:''}</small></p>`:''}${small?'<p class="sample-note">出場数が少ないため、平均で補正した査定です。</p>':''}${p.numberBasis?`<p class="sample-note">背番号：${p.numberBasis}</p>`:''}<details class="rating-basis"><summary>査定の根拠・出典</summary><p>${thrower?'制球は四球率、体力は投球回と登板数、球威・変化は奪三振率・被本塁打率・防御率から換算。':'ミートは打率と三振率、パワーは純長打率と本塁打率、走力は盗塁・三塁打から換算。'}既存の台湾選手と同じ式・比較母集団を使い、国別の強さ補正は加えていません。所属リーグ・一軍／二軍の違いにもご留意ください。</p><p>${period}${p.placementNote?'<br>'+p.placementNote:''}${p.statsNotes?.length?'<br>'+p.statsNotes.join('<br>'):''}</p><div class="evidence-links"><a href="${p.sourceUrl}" target="_blank" rel="noopener noreferrer">元の個人成績 ↗</a>${p.identityUrl?`<a href="${p.identityUrl}" target="_blank" rel="noopener noreferrer">選手資料 ↗</a>`:''}${v.speedSource||v.trackingUrl?`<a href="${v.speedSource||v.trackingUrl}" target="_blank" rel="noopener noreferrer">球速資料 ↗</a>`:''}${v.repertoireSource?`<a href="${v.repertoireSource}" target="_blank" rel="noopener noreferrer">球種資料 ↗</a>`:''}</div><small>確認：${p.retrieved}。本ゲーム独自の査定値です。</small></details></section>`;
 }
 function ratingEvidenceHTML(p){
  if(p.competition==='apbc2026')return apbcRatingEvidenceHTML(p);
  const s=p.stats,thrower=p.pos==='P';if(!s)return '';
  const fixed=(n,d=3)=>Number(n).toFixed(d),aver=n=>fixed(n).replace(/^0/,''),v=p.velocityEvidence||{};
  const facts=thrower?[['防御率',fixed(s.era,2)],['投球回',s.ipText],['奪三振',s.k],['K/9',fixed(s.k9,2)],['BB/9',fixed(s.bb9,2)],['WHIP',fixed(s.whip,2)]]:[['打率',aver(s.avg)],['本塁打',s.hr],['盗塁',s.sb],['打席',s.pa],['三振率',fixed(s.so/Math.max(1,s.pa)*100,1)+'%'],['OPS',fixed(s.ops,3)]];
  const small=thrower?s.ip<20:s.pa<100;
  return `<section class="rating-evidence"><div class="rating-evidence-heading"><b>実績から能力を換算</b><span>2026 / 3.28 − 10.06</span></div><div class="source-stats">${facts.map(([label,value])=>`<div><small>${label}</small><strong>${value}</strong></div>`).join('')}</div><p class="estimate-note">${thrower?'変化量・未計測の球種別球速は推定':'守備・肩は守備位置と受賞実績からの推定'}</p>${thrower?`<p class="speed-evidence">${p.speedEstimated?'設定球速（推定）':'速球平均'} <b>${fixed(v.fastAvg||p.velocity,1)} km/h</b>${v.fastMax?` / 最高 ${fixed(v.fastMax,1)}`:''}<small>${v.speedBasis||'ゲーム用の推定値'}${v.fastSamples?`・${v.fastSamples}球`:''}</small></p>`:''}${small?'<p class="sample-note">出場数が少ないため、リーグ平均で補正しています。</p>':''}<details class="rating-basis"><summary>能力の根拠・出典</summary><p>${thrower?'制球はBB/9、体力は登板数と投球回、球威・変化はK/9・被本塁打・防御率をもとに換算。持ち球は確認できた報道・資料を参照し、資料がない追加選手の球種はゲーム用に推定しています。個々の変化量と未計測の球種別球速も推定です。':'ミートは打率と三振率、パワーは純長打率と本塁打率、走力は盗塁企図率・三塁打などから換算。少数サンプルは平均へ補正しています。守備・肩は本職の守備位置と確認できた金手套賞などをもとにした推定です。'}${p.defenseEvidence?.winner?'<br>2026年金手套賞を守備評価に反映。':''}</p><div class="evidence-links"><a href="${p.sourceUrl}" target="_blank" rel="noopener noreferrer">Live成績 ↗</a>${thrower?`${v.speedSource||v.trackingUrl?`<a href="${v.speedSource||v.trackingUrl}" target="_blank" rel="noopener noreferrer">球速・選手資料 ↗</a>`:''}${v.repertoireSource?`<a href="${v.repertoireSource}" target="_blank" rel="noopener noreferrer">持ち球の資料 ↗</a>`:''}`:p.defenseSource?`<a href="${p.defenseSource}" target="_blank" rel="noopener noreferrer">守備評価の資料 ↗</a>`:''}</div><small>取得：2026/11/4　能力は本ゲーム独自の換算値です。</small></details></section>`;
 }
 function positionExperienceHTML(p){
  const map=globalThis.NightPositions26,positions=positionSuitabilityList(p);
  if(!positions.length)return '';
  const rows=positions.map(pos=>{
   const rank=positionSuitabilityRank(p,pos);
   return `<span>${positionNames[pos]} ${rank?`<b class="aptitude-grade grade-${rank}">${rank}</b>`:''}${pos!=='DH'&&map?.full(p,pos)?' ◎':''}</span>`;
  });
  return `<section class="position-evidence"><h4>守備適性ランク</h4><div>${rows.join('')}</div><small>過年度を含む出場実績から推定。<a href="./position-credits.txt" target="_blank" rel="noopener">出典</a></small></section>`;
 }
 function positionOption(p,pos){
  const label=NightSquad.label(pos),map=globalThis.NightPositions26,n=map?.get(p)?.[pos];
  if(pos==='DH')return label;
  const full=map?.full(p,pos)||p.pos===pos||p.positions?.includes(pos);
  return label+(full?' ◎':'')+(Number.isFinite(n)?' '+positionGrade(n):full?' ?':'');
 }
 function matchupEvidenceHTML(p){
  const e=p.matchupEvidence,positions=p.positionEvidence?.appearances,thrower=p.pos==='P';
  const split=e?.splits,fmt=n=>Number.isFinite(n)?n.toFixed(3).replace(/^0/,''):'—';
  const matchup=!thrower?split?`<section class="matchup-card"><h4>2026 投手タイプ別</h4><div class="matchup-splits">${['R','L'].map(hand=>{const a=split[hand];return `<div><b>${hand==='L'?'対左投':e.rawPitcherTypes?'対右・下手投':'対右投'}</b><strong>${fmt(a.avg)}</strong><span>${a.ab}打数 ${a.h}安打 / ${a.hr}HR</span><small>${Number.isFinite(a.slg)?'長打率 '+fmt(a.slg):'長打率未取得'}</small></div>`;}).join('')}</div><p>打率・取得済みの長打率を打撃へ反映。少数サンプルは総合成績へ補正。</p><details><summary>集計方法・出典</summary><p>${e.note}</p><a href="${e.source}" target="_blank" rel="noopener noreferrer">${e.publisher} ↗</a></details></section>`:'<p class="split-unavailable">左右別成績：未取得（総合成績を適用）</p>':'';
  const field=positions?`<section class="position-evidence"><h4>2026 守備出場</h4><div>${positions.map(a=>`<span>${({C:'捕手','1B':'一塁','2B':'二塁','3B':'三塁',SS:'遊撃',LF:'左翼',CF:'中堅',RF:'右翼',OF:'外野',DH:'指名打者'})[a.pos]||a.pos} <b>${a.games}</b>試合</span>`).join('')}</div><small>外野の「OF」は左・中・右の内訳未取得。守備・肩の能力値は推定。</small></section>`:!thrower?`<p class="position-fits">適性：${(p.positions||[p.pos]).map(pos=>({C:'捕','1B':'一','2B':'二','3B':'三',SS:'遊',LF:'左',CF:'中',RF:'右',DH:'指'})[pos]||pos).join(' / ')}${p.placementNote?'（一部配置は推定）':''}</p>`:'';
  const pitch=thrower?`<section class="repertoire-card"><h4>持ち球と設定球速</h4>${p.pitches.map(id=>{const spec=NightGame.pitchSpec(p,id),d=p.pitchDetails?.[id];return `<div><b>${spec.short}</b><strong>${Math.round(spec.speed)}<small> km/h</small></strong><span>${d?.speedBasis||'ゲーム用推定'}${Number.isFinite(d?.measuredAverage)?`・実測 ${d.measuredAverage} km/h`:''}${Number.isFinite(d?.measuredMax)?` / 最高 ${d.measuredMax} km/h`:''}${Number.isFinite(d?.usagePct)?` / ${d.usagePct}%`:''}</span></div>`;}).join('')}<small>変化量はゲーム用の推定。球速の根拠は各球種に表示。</small></section>`:'';
  return matchup+field+pitch;
 }
 function abilityHTML(p,includeMatch=true){
  const pitching=p.pos==='P',spec=pitching?[['平均球速',Math.round((p.velocity-110)*2),p.velocity+'km'],['制球',p.control],['体力',p.stamina],['球威・変化',p.movement]]:[['ミート',p.contact],['パワー',p.power],['走力',p.run],['守備',p.field],['肩',p.arm]];
  const stats=includeMatch?game?.box[p.id]:null;
  const card=globalThis.NightCard26,profile=globalThis.NightRoster26?.info(p);
  const records=card?.recordsHTML(p,false),panel=card?.skillHTML(p,includeMatch?game:null)||'',current=globalThis.NightRoster26?.season(p);
  const repeated=profile?.tags?.some(([key])=>globalThis.NightTraits26?.rules[key]?.[0]===p.trait);
  const legacyStats=!profile||(!current&&p.competition==='apbc2026');
  return `<div class="ability-hero"><div class="ability-header"><span class="jersey-number">${uiEscape(p.no??'—')}</span><div><strong data-no-localize>${uiEscape(p.name)}</strong><small>${p.pos} · ${p.hand==='S'?'両':p.hand==='L'?'左':'右'}${pitching?'投':'打'}</small>${repeated?'':'<span class="trait-chip">'+uiEscape(p.trait)+'</span>'}${!profile&&!pitching&&p.stats?.pa>=150&&Number.isFinite(p.stats?.rbi)?(p.stats.rbi/p.stats.pa>=.155?'<span class="trait-chip">勝負強い</span>':p.stats.rbi/p.stats.pa<=.085?'<span class="trait-chip">チャンスに弱い</span>':''):''}${includeMatch&&game?.isFixture?`<span class="trait-chip">今日の調子：${['絶不調','不調','普通','好調','絶好調'][game.conditionFor(p)+2]}</span>`:''}</div>${profile&&!includeMatch?'<canvas hidden width="256" height="256" class="nb26-portrait" aria-hidden="true"></canvas>':''}</div>${includeMatch?panel:''}${card?.bioHTML(p)||''}${includeMatch?'':panel}<div class="ability-bars ${pitching?'pitching-abilities':''}">${spec.map(([l,n,val])=>`<div class="ability-row"><span>${l}</span><i><i style="width:${n}%"></i></i><b class="grade-${NightPlayers.grade(n)}">${val||NightPlayers.grade(n)}${val?'':`<small>${n}</small>`}</b></div>`).join('')}</div><p class="ability-description">${repeated?'':descriptions[p.trait]||''}</p>${positionExperienceHTML(p)}${records||''}${legacyStats?ratingEvidenceHTML(p):''}${matchupEvidenceHTML(p)}${pitching?`<div class="stat-line">球種：${p.pitches.map(id=>NightGame.pitchSpec(p,id).short).join(' / ')}</div>`:stats?`<div class="stat-line">この試合：${stats.pa}打席　${stats.ab}打数 ${stats.h}安打 ${stats.hr}本塁打 ${stats.rbi}打点</div>`:''}</div>`;
 }
 function seasonGraphHTML(p,isPitcher){
   if(screen!=='pennant'||!league||typeof league.playerSeasonHistory!=='function')return '';
   const hist=league.playerSeasonHistory(p.id);
   if(!hist.length)return '';
   const fmt3=v=>v.toFixed(3).replace(/^0/,'');
   const metric=h=>isPitcher?(h.outs?h.runs*27/h.outs:null):(h.ab?h.h/h.ab:null);
   const pts=hist.map(h=>({h,v:metric(h)})).filter(x=>x.v!=null);
   let graph='';
   if(pts.length>=2){
     const vals=pts.map(x=>x.v);let min=Math.min(...vals),max=Math.max(...vals);if(max-min<1e-9){max+=.05;min-=.05;}
     const X=i=>14+i*(232/Math.max(1,pts.length-1)),Y=v=>8+(max-v)/(max-min)*44;
     graph=`<svg class="season-graph" viewBox="0 0 260 64" role="img" aria-label="${isPitcher?'防御率':'打率'}の年度推移"><path d="M14 8v44h232" stroke="#5f745d66" fill="none"/><path d="${pts.map((x,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(x.v).toFixed(1)}`).join('')}" stroke="#d5f36a" fill="none" stroke-width="1.6"/>${pts.map((x,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="3" fill="#d5f36a"/><text x="${X(i).toFixed(1)}" y="62" fill="#9cb09b" font-size="8" text-anchor="middle">S${x.h.season}</text>`).join('')}</svg>`;
   }
   const lines=hist.map(h=>isPitcher
     ?`<div class="career-list-row"><div><b>シーズン${h.season}${h.current?'（進行中）':''}</b></div><strong>${h.outs?(h.runs*27/h.outs).toFixed(2):'—'} · ${h.k||0} 奪三振</strong></div>`
     :`<div class="career-list-row"><div><b>シーズン${h.season}${h.current?'（進行中）':''}</b></div><strong>${h.ab?fmt3(h.h/h.ab):'—'} · ${h.hr||0} 本 · ${h.rbi||0} 打点</strong></div>`).join('');
   return `<h3 class="arcade-section-title">年度別成績</h3>${graph}${lines}`;
 }
 function masteryHTML(p,isPitcher){
   if(!isPitcher||screen!=='pennant'||!league)return '';
   const map=(league.mastery||{})[p.id];if(!map)return '';
   const rows=(p.pitches||[]).filter(id=>map[id]>0).map(id=>{const spec=NightGame.pitchSpec(p,id),v=Math.round(map[id]);return `<div class="career-list-row"><div><b>${spec.name}</b></div><span class="mastery-bar"><i style="width:${v}%"></i></span><strong>${v}</strong></div>`;}).join('');
   if(!rows)return '';
   return `<h3 class="arcade-section-title">球種熟練度</h3><p class="modal-note">投げるほど上がり、その球種の変化と制球が少しずつ良くなります（最大100）。</p>${rows}`;
 }
 function learnPitchHTML(p,isPitcher){
   if(!isPitcher||screen!=='pennant'||!league||game)return '';
   const roster=league.clubRoster(league.clubId),rp=roster?.pitchers.find(x=>x.id===p.id);if(!rp)return '';
   const owned=rp.pitches||[],learned=(league.learnedPitches||{})[p.id]||[],state=(league.pitchLearning||{})[p.id];
   const trained=!!state&&state.round===league.round,options=league.learnablePitches(p.id),chance=Math.round(league.learnChance(p.id)*100);
   const nameOf=id=>NightGame.TYPES.find(t=>t.id===id)?.name||id;
   return `<h3 class="arcade-section-title">新球種トレーニング</h3><p class="modal-note">持ち球 ${owned.length} / ${NightPennant.LEARN_MAX_PITCHES}（${owned.map(nameOf).join('・')}）${learned.length?`<br>習得済み: ${learned.map(nameOf).join('・')}`:''}<br>1節に1回だけ挑戦できます。成功率の目安 ${chance}%（変化球の能力と二軍調整で上昇）。同じ球種に3回失敗すると次は必ず習得できます。</p>${options.length?(trained?'<p class="modal-note">今節はトレーニング済みです。次の節にまた挑戦できます。</p>':options.map(id=>`<button class="league-inline-button" data-learn-pitch="${p.id}" data-learn-type="${id}">${nameOf(id)}を練習</button>`).join(' ')):'<p class="modal-note">持ち球が上限に達しています。</p>'}`;
 }
 // The home directory is a read-only view of the registered team rosters.
 // Keep it independent of the current/previous game and lineup editor settings.
 const directoryGroups=[
  ['CPBL',()=>NightTeams.all],
  ['NPB',()=>NightTeams.npb],
  ['KBO',()=>NightTeams.kbo],
  ['APBC',()=>NightTeams.international],...(NightTeams.custom?.length?[['カスタム',()=>NightTeams.custom]]:[])
 ];
 let directoryGroup='CPBL',directoryClub=null,directoryRosterScroll=0,directoryTab='all',directoryQuery='',directorySort='order';
 // One row per registration, including national-team alternates. Reuse the team
 // directory's keyboard, previous / next, sort and back-navigation behaviour.
 const scoutBook={id:'skills-2026',name:'特殊能力で探す'};
 let scoutFilter='PLAY';
 function scoutRows(){
  if(scoutBook.rows)return scoutBook.rows;
  const groups=directoryGroups.filter(([key])=>['NPB','CPBL','KBO','APBC'].includes(key));
  scoutBook.rows=groups.flatMap(([league,clubs])=>clubs().flatMap(source=>directoryPlayers(source).map(row=>{
   const id=row.p.id;
   const skills=(NightTraits26.effects[id]||[]).concat(globalThis.NightHistorySkills?.get(row.p)||[]);
   const entries=[...skills.map(e=>[e.abilityId,e.mode,e.level]),
    ...(NightBios26[id]?.tags||[]).map(([key,level])=>[key,'TAG',level])];
   return {...row,source,league,entries};
  }))).filter(row=>row.entries.length);
  return scoutBook.rows;
 }
 function matchingAbilities(entries){
  return entries.filter(([key,mode])=>key===scoutFilter||mode===scoutFilter);
 }
 function scoutControl(){
  const options=[['PLAY','試合で発動'],['CPU','CPUの傾向'],['TAG','2026年の特徴']];
  const opt=(key,name,count)=>'<option value="'+key+'"'+(key===scoutFilter?' selected':'')+'>'+uiEscape(name)+'（'+count+'）</option>';
  const menu=options.map(([type,label])=>{
   const counts=new Map();let slots=0;
   for(const row of scoutRows()){
    let found=false;
    for(const [id,mode] of row.entries)if(mode===type){found=true;counts.set(id,(counts.get(id)||0)+1);}
    if(found)slots++;
   }
   return '<optgroup label="'+label+'">'+opt(type,label+' すべて',slots)+[...counts.keys()].sort().map(key=>opt(key,NightTraits26.rules[key][0],counts.get(key))).join('')+'</optgroup>';
  });
  return '<select id="nb26-filter" class="field-select" aria-label="特殊能力または特徴を選択">'+menu.join('')+'</select>';
 }
 function directoryTeam(id){
  if(id===scoutBook.id)return scoutBook;
  return directoryGroups.flatMap(([,clubs])=>clubs()||[]).find(c=>c.id===id);
 }
 function directoryTeams(){
  const clubs=directoryGroups.find(([key])=>key===directoryGroup)?.[1]()||[];
  modal(`${modalTitle('','選手名鑑')}${globalThis.NightCard26?'<button class="nb26-find" data-directory-club="skills-2026"><strong>特殊能力で探す</strong><span>全リーグ　›</span></button>':''}<div class="segmented directory-leagues" role="group" aria-label="球団のリーグ">${directoryGroups.map(([key])=>`<button data-directory-group="${key}" class="${key===directoryGroup?'active':''}" aria-pressed="${key===directoryGroup}">${key}</button>`).join('')}</div><div class="team-select-grid directory-teams ui-team-grid">${clubs.map(c=>`<button data-directory-club="${c.id}">${clubBadge(c.id)}<strong>${c.short}</strong><small>${directoryPlayers(c).length}人</small></button>`).join('')}</div><button class="secondary-button" data-action="close">戻る</button>`,'directory-teams');
  $('modal-content').scrollTop=0;
 }
 function directoryPlayers(club){
  if(club===scoutBook)return scoutRows();
  const lineup=NightGame.arrangeLineup(club),ids=new Set(lineup.map(p=>p.id));
  const rows=[...lineup.map(p=>({p,group:'starter'})),...club.batters.filter(p=>!ids.has(p.id)).map(p=>({p,group:'bench'})),...club.pitchers.map(p=>({p,group:'pitcher'}))];
  const registered=new Set(rows.map(({p})=>p.id));
  const pool=[...(club.reserveBatters||[]),...(club.reservePitchers||[]),...(globalThis.NightAPBCCandidates?.[club.id]||[])];
  for(const p of pool)if(!registered.has(p.id)){registered.add(p.id);rows.push({p,group:p.pos==='P'?'pitcher':'bench',reserve:true});}
  return rows;
 }
 function filteredDirectory(club){
  const q=directoryQuery.normalize('NFKC').toLowerCase().trim();
  const rows=directoryPlayers(club).filter(({p,group,entries})=>(!entries||matchingAbilities(entries).length)&&(directoryTab==='all'||directoryTab===group||(directoryTab==='batters'&&group!=='pitcher'))&&(!q||globalThis.NightCard26?.search(p,q)||(/^#?\d+$/.test(q)?String(p.no)===q.replace(/^#/,''):[p.name,p.nativeName,p.pos,p.fieldPos].some(v=>String(v??'').normalize('NFKC').toLowerCase().includes(q)))));
  if(directorySort==='number')rows.sort((a,b)=>(Number(a.p.no)||0)-(Number(b.p.no)||0));
  if(directorySort==='rating')rows.sort((a,b)=>NightSquad.overall(b.p)-NightSquad.overall(a.p));
  return rows;
 }
 function directoryRowsHTML(club){
  const rows=filteredDirectory(club);
  return rows.length?rows.map(({p,group,reserve,source,league,entries})=>{
   const pitching=group==='pitcher',grade=NightPlayers.grade(NightSquad.overall(p)),pos=NightSquad.label(p.fieldPos||p.pos);
   const info=pitching?`${p.velocity??'—'} km/h · ${pitchRole(p)}`:`${pos} · ${p.hand==='S'?'両':p.hand==='L'?'左':'右'}打`;
   return `<button class="ui-directory-row" data-directory-player="${uiEscape(p.id)}"><b class="ui-directory-number">${uiEscape(p.no??'—')}</b><span class="ui-directory-name"><strong>${uiEscape(p.name)}</strong><small>${reserve?'候補 · ':''}${source?uiEscape(league+' · '+source.short+' · '):''}${info}</small>${entries?'<small class="nb26-list-fx">'+matchingAbilities(entries).map(([key,,lv])=>uiEscape(NightTraits26.rules[key][0])+' Lv.'+lv).join(' / ')+'</small>':''}</span><span class="rank-tile grade-${grade}"><b>${grade}</b></span><span aria-hidden="true">›</span></button>`;
  }).join(''):'<p class="modal-note">該当する選手がいません</p>';
 }
 function refreshDirectoryRows(){
  const club=directoryTeam(directoryClub),list=$('ui-directory-rows');if(club&&list){list.innerHTML=directoryRowsHTML(club);const n=$('ui-directory-count');if(n)n.textContent=filteredDirectory(club).length+(club===scoutBook?'枠':'人');}
 }
 function directoryRoster(id,scroll=0){
  const club=directoryTeam(id);if(!club){directoryTeams();return;}
  directoryClub=id;
  const tabs=[['all','全選手'],['starter','スタメン'],['bench','控え'],['pitcher','投手']];
  const scout=club===scoutBook;
  const heading=scout?scoutControl():`<div class="directory-heading">${clubBadge(id)}<div><strong>${club.name}</strong><small>${directoryPlayers(club).length}人</small></div><button class="league-inline-button" data-action="directory-teams">チーム変更</button></div>`;
  modal(`${modalTitle('',scout?'特殊能力で探す':'選手一覧')}${heading}<div class="segmented ui-directory-tabs">${tabs.map(([k,l])=>`<button data-directory-tab="${k}" class="${directoryTab===k?'active':''}" aria-pressed="${directoryTab===k}">${l}</button>`).join('')}</div><div class="ui-directory-filters"><input id="ui-directory-search" type="search" class="field-select" placeholder="名前・背番号・能力" aria-label="選手名・読み・英字・背番号・特殊能力で検索" value="${uiEscape(directoryQuery)}"><select id="ui-directory-sort" class="field-select" aria-label="並び替え">${[['order','登録順'],['number','背番号'],['rating','総合能力']].map(([k,l])=>`<option value="${k}" ${directorySort===k?'selected':''}>${l}</option>`).join('')}</select></div><small id="ui-directory-count">${filteredDirectory(club).length}${scout?'枠':'人'}</small><div id="ui-directory-rows" class="ui-directory-list">${directoryRowsHTML(club)}</div><button class="secondary-button" data-action="directory-teams">チーム選択に戻る</button>`,'directory-roster');
  $('modal-content').scrollTop=scroll;
 }
 function directoryPlayer(id){
  const book=directoryTeam(directoryClub);if(!book)return;
  const row=directoryPlayers(book).find(x=>x.p.id===id);if(!row)return;
  const {p}=row,club=row.source||book;
  if(modalKind==='directory-roster')directoryRosterScroll=$('modal-content').scrollTop;
  const list=filteredDirectory(book),index=list.findIndex(x=>x.p.id===id),prev=index>0?list[index-1].p:null,next=index>=0&&index+1<list.length?list[index+1].p:null;
  const pitching=p.pos==='P',grade=NightPlayers.grade(NightSquad.overall(p));
  modal(`${modalTitle('','選手データ')}<div class="directory-heading">${clubBadge(club.id,true)}<strong>${club.name}</strong><button class="league-inline-button" data-action="directory-roster">選手一覧に戻る</button></div><div class="ui-player-rating"><small>総合能力</small><span class="rank-tile grade-${grade}"><b>${grade}</b></span><strong>${uiEscape(p.name)}</strong></div>${abilityHTML(p,false)}<div class="ui-player-nav"><button class="secondary-button" ${prev?`data-directory-player="${uiEscape(prev.id)}"`:'disabled'}>‹ 前の選手</button><button class="secondary-button" ${next?`data-directory-player="${uiEscape(next.id)}"`:'disabled'}>次の選手 ›</button></div><button class="primary-button" data-action="directory-roster">選手一覧に戻る</button>`,'directory-player');
  globalThis.NightCard26?.portrait(club,p);
  $('modal-content').scrollTop=0;
 }
 function rosterModal(selectedId,team='home'){
  if(onlineMatchActive()&&!onlineOwnsMenu()){onlineRequestMenu('roster',[selectedId,team]);return;}
  if(game&&screen==='game')game.paused=true;
  const active=game&&((screen==='game')||(screen==='pennant'&&game.mode==='pennant'&&game.leagueFixtureId===league?.activeFixture?.id));
  const clubs=pregameRoster?{home:lineupConfig('match').club,away:randomConfigFor(settings.matchOpponent)?.club||matchClub(settings.matchOpponent)}:active?game.teams:screen==='pennant'?{home:league.club,away:NightTeams.get(league.activeFixture.home===league.clubId?league.activeFixture.away:league.activeFixture.home)}:{home:NightTeams.get(matchContext==='apbc'?settings.apbcTeam:settings.matchTeam),away:NightTeams.get(matchContext==='apbc'?settings.apbcOpponent:settings.matchOpponent)},club=clubs[team];
  const lineup=pregameRoster?(team==='home'?lineupConfig('match').players:NightGame.arrangeLineup(club)):active?game.lineups[team]:team==='home'?lineupConfig(screen==='pennant'?'league':matchContext==='apbc'?'apbc':'match').players:NightGame.arrangeLineup(club),retired=active?game.removedPlayers[team]:[],bench=club.batters.filter(p=>!lineup.some(b=>b.id===p.id)&&!retired.includes(p.id)),pitchers=active?club.pitchers.filter((_,i)=>game.onPitchingRoster(team,i)):club.pitchers;
  const selected=[...lineup,...bench,...pitchers,...club.batters.filter(p=>retired.includes(p.id))].find(p=>p.id===selectedId)||lineup[0];
  const grid=players=>`<div class="player-select-grid">${players.map(p=>playerTile(p,{club,selected:selected.id===p.id,attrs:`data-player="${p.id}" data-team="${team}"`})).join('')}</div>`;
  modal(`${modalTitle('','選手データ')}<div class="segmented"><button data-roster-team="home" class="${team==='home'?'active':''}">${clubs.home.short}</button><button data-roster-team="away" class="${team==='away'?'active':''}">${clubs.away.short}</button></div>${active&&game.isFixture&&team===game.userSide?'<button class="secondary-button" data-action="bench">選手交代へ</button>':!active&&team==='home'?`<button class="secondary-button" data-action="${pregameRoster?'match-lineup':'edit-lineup'}">オーダー編成</button>`:''}<details class="editor-player-detail" ${selectedId?'open':''}><summary>${fittedName(selected.name+'の能力','span','editor-detail-name')}</summary>${abilityHTML(selected,!pregameRoster)}</details>${seasonGraphHTML(selected,pitchers.some(p=>p.id===selected.id))}${masteryHTML(selected,pitchers.some(p=>p.id===selected.id))}${learnPitchHTML(selected,pitchers.some(p=>p.id===selected.id))}<h3 class="arcade-section-title">スタメン</h3>${grid(lineup)}<h3 class="arcade-section-title">控え</h3>${grid(bench)}<h3 class="arcade-section-title">投手</h3>${grid(pitchers)}${retired.length?`<details class="retired-list"><summary>交代済み</summary>${grid(club.batters.filter(p=>retired.includes(p.id)))}</details>`:''}<button class="primary-button" data-action="${pregameRoster?'ui-options-open':'close'}">戻る</button>`,'roster');
 }
 function tacticsModal(){if(!game)return;if(onlineMatchActive()&&!onlineOwnsMenu()){onlineRequestMenu('tactics');return;}game.paused=true;modal(`${modalTitle('GAME PLAN','守備の作戦')}<p>次に打球が飛んだときの野手の初期位置を変えます。</p><div class="segmented">${[['deep','長打警戒','外野を深く'],['in','前進守備','浅い打球に対応'],defenseSituation(game)].map(([v,l,d])=>`<button data-defense="${v}" aria-pressed="${game.defense===v}" class="${game.defense===v?'active':''}">${l}<small>${d}</small></button>`).join('')}</div><p class="modal-note">前進守備は頭上を越える打球、長打警戒は浅いヒットに弱くなります。</p><p>打者に合わせたシフト。</p><div class="segmented">${[['none','シフトなし','通常の守備位置'],['pull','引っ張りシフト','引っ張り方向へ寄せる']].map(([v,l,d])=>`<button data-shift="${v}" class="${game.shift===v?'active':''}">${l}<small>${d}</small></button>`).join('')}</div><p class="modal-note">シフトは引っ張り方向のゴロに強くなる代わり、逆方向を突かれやすくなります。</p><button class="primary-button" data-action="close">プレイに戻る</button>`,'tactics');}
 function historyModal(){
  if(onlineMatchActive()&&!onlineOwnsMenu()){onlineRequestMenu('history');return;}
  if(!game)return;game.paused=true;const pitches=game.pitchTrace.filter(p=>p.half===game.half&&p.inning===game.inning).slice(-6);
  const map=`<svg class="pitch-map" viewBox="0 0 210 180" aria-label="直近の投球位置"><rect x="45" y="30" width="120" height="120" rx="3" fill="#304a2b" stroke="#b8cc9a66"/><path d="M85 30v120m40-120v120M45 70h120M45 110h120" stroke="#b8cc9a22"/>${pitches.map((p,i)=>`<circle cx="${105+p.x*60}" cy="${90+p.y*60}" r="9" fill="${i===pitches.length-1?'#d5f36a':'#8a9c72'}"/><text x="${105+p.x*60}" y="${93+p.y*60}" fill="#182b15" text-anchor="middle" font-size="9" font-weight="bold">${i+1}</text>`).join('')}</svg>`;
  modal(`${modalTitle('GAME LOG','投球・試合の履歴')}${map}<p class="modal-note">同じイニングの直近6球。明るい色が最新です。</p>${game.log.slice(-20).reverse().map(l=>`<div class="history-item"><small>${l.inning}回${l.half==='top'?'表':'裏'} · ${l.batter}</small><b>${l.speech||l.ja}</b><span> ${l.speech?'':l.sub}</span></div>`).join('')}<button class="secondary-button" data-action="box-score">打撃成績を見る</button><button class="primary-button" data-action="close">戻る</button>`,'history');
 }
 function boxModal(side=game?.userSide||'home'){
  if(onlineMatchActive()&&!onlineOwnsMenu()){onlineRequestMenu('box',[side]);return;}
  if(!game)return;game.paused=true;const report=buildMatchReport(game);
  modal(`${modalTitle('BOX SCORE','この試合の個人成績')}${resultReportHTML(report)}<div class="segmented box-side-tabs">${['away','home'].map(k=>`<button data-box-side="${k}" class="${side===k?'active':''}">${game.teams[k].short}</button>`).join('')}</div>${playerBoxHTML(report,side)}<button class="primary-button" data-action="close">戻る</button>`,'box');
 }
 let trainingSelection=null;
 function setupTraining(mode){
  const pitching=mode==='pitching';
  const club=arcadeClub(settings[pitching?'pitchingClub':'practiceClub']);
  trainingSelection={mode,club:club.id,player:pitching?settings.pitchingPlayer||club.pitchers[settings.pitcher]?.id:settings.practiceBatter};
  trainingModal();
 }
 function trainingModal(){
  const pick=trainingSelection,pitching=pick.mode==='pitching',club=arcadeClub(pick.club);
  const players=pitching?club.pitchers:club.batters;
  pick.player=(players.find(p=>p.id===pick.player)||players[0]).id;
  const inGame=screen==='game';
  modal(`${modalTitle('',pitching?'投球練習':'打撃練習')}
   <div class="setup-section"><label for="training-club">${pitching?'投手':'打者'}の所属</label>
   <select class="field-select" id="training-club">${arcadeClubOptions(club.id)}</select></div>
   <div class="setup-section"><label for="training-player">${pitching?'投手':'打者'}</label>
   <select class="field-select" id="training-player">${players.map(p=>`<option value="${p.id}" ${p.id===pick.player?'selected':''}>${p.name} · ${pitching?p.velocity+' km/h':p.trait}</option>`).join('')}</select></div>
   ${pitching?'':`<div class="setup-section"><label for="practice-pitch">相手が投げる球種</label><select id="practice-pitch" class="field-select">
    <option value="random">ランダム配球</option>${NightGame.TYPES.map(p=>`<option value="${p.id}" ${(pick.pitch??settings.practicePitch)===p.id?'selected':''}>${p.name}</option>`).join('')}</select></div>`}
   ${inGame?'<p class="modal-note">選手を変更すると、現在の球をやり直します。</p>':''}
   <button class="primary-button" data-action="apply-practice">${inGame?'設定して練習を再開':'練習を開始'}</button>
   ${!pitching&&!inGame?'<button class="secondary-button running-demo-button" data-action="running-demo">右中間の二塁打を見る</button><button class="secondary-button" data-action="field-challenges">状況別チャレンジ</button><button class="secondary-button" data-action="dome-scenes">東京ドームで試す</button>':''}
   <button class="secondary-button" data-action="close">戻る</button>`,'practice-options');
 }
 function practiceModal(){
  if(!game||!['practice','pitching'].includes(game.mode))return;
  game.paused=true;
  setupTraining(game.mode);
 }
 function applyTraining(demo=false){
  const pick=trainingSelection,pitching=pick.mode==='pitching';
  const club=arcadeClub(pick.club),pitch=$('practice-pitch')?.value??'random';
  settings[pitching?'pitchingClub':'practiceClub']=club.id;
  settings[pitching?'pitchingPlayer':'practiceBatter']=pick.player;
  if(!pitching)settings.practicePitch=pitch;
  save();
  if(screen!=='game'){
   start(pick.mode);
   if(demo){game.runningDemo=true;game.startField(35,20,.4,false);}
   return;
  }
  const previousPitcher=game.pitcher.id;
  const opponent=trainingOpponent(club.id);
  if(game.teams.home.id!==club.id){
   game.teams.home=club;
   game.lineups.home=NightGame.arrangeLineup(club);
   game.pitchingStaff.home=club.pitchers;
  }
  if(game.teams.away.id!==opponent.id){
   game.teams.away=opponent;
   game.lineups.away=NightGame.arrangeLineup(opponent);
   game.pitchingStaff.away=opponent.pitchers;
   game.battingIndex.away=0;
   if(pitching){
    game.bases=[false,false,false];
    game.baseIds=[null,null,null];
    game.basePitcherIds=[null,null,null];
    game.resetCount();
   }
  }
  if(pitching){
   const index=club.pitchers.findIndex(p=>p.id===pick.player);
   if(previousPitcher!==pick.player||game.homePitcherIndex!==index){
    game.homePitcherIndex=index;
    game.pitchType='fast';
    game.stamina=100;
    game.pitchHistory=[];
   }
  }else{
   game.practiceBatter=pick.player;
   game.practicePitch=pitch;
  }
  closeModal(false);
  game.paused=false;
  game.prepare();
 }
 function thumbPreview(pitching=false){const lift=pitching?settings.pitchCursorLift:settings.cursorLift,shift=pitching?settings.pitchCursorShift:settings.cursorShift,sx=settings.leftHanded?shift:-shift;return `<div class="thumb-preview" aria-label="照準と指の位置のプレビュー"><span class="preview-finger"></span><i class="preview-line" style="width:${Math.hypot(shift*.5,lift*.5)}px;transform:rotate(${Math.atan2(-lift,sx)*180/Math.PI}deg)"></i><span class="preview-reticle" style="transform:translate(${sx*.5}px,${-lift*.5}px)">＋</span><small>照準</small><b>${settings.leftHanded?'左':'右'}親指</b></div>`;}
 let musicSelection={club:null,person:'',fromCareer:null};
 let importedTracks=[];
 const musicSlots=slot=>slot==='chance'?['chance','cheer']:slot==='thirdOut'?['thirdOut','out']:[slot];
 const htmlText=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function musicTarget(){
  const {club,person}=musicSelection;
  if(club==='world-career'){
   const team=game?.worldFixture?game.teams[game.userSide].id:world.active?world.owningClub(world.active):world.player.club;
   const teamKey=careerMusicKey(world.seed,true),key=person?careerMusicKey(world.seed):teamKey;
   const keys=person?[key,playerMusicKey(team,person),teamKey]:[key];
   return {key,keys:[...keys,teamMusicKey(team)]};
  }
  if(club==='career'){
   const teamKey=careerMusicKey(career.seed,true),key=person?careerMusicKey(career.seed):teamKey;
   return {key,keys:person?[key,teamKey]:[key]};
  }
  const teamKey=teamMusicKey(club),key=person?playerMusicKey(club,person):teamKey;
  return {key,keys:person?[key,teamKey]:[key]};
 }
 function musicTrack(slot,keys){
  const fallback=['cheer','chance'].includes(slot)?(musicSelection.club==='world-career'?DEFAULT_CAREER_CHEER:defaultTeamCheer(musicSelection.club,slot==='chance')):defaultTeamResult(keys.find(key=>key.startsWith('team:'))?.slice(5)||musicSelection.club,slot);
  return trackForEvent(settings.music,musicSlots(slot),keys,fallback);
 }
 function musicControls(){
  const {club,person}=musicSelection,settingsMusic=settings.music;
  const available=NightTeams.playable||NightTeams.all;
  const current=available.find(t=>t.id===club)||available[0];
  const people=club==='world-career'?[world.player]:club==='career'?[career.player()]:[...current.batters,...current.pitchers];
  const {key,keys}=musicTarget();
  const option=(value,label,selected)=>`<option value="${htmlText(value)}"${selected?' selected':''}>${htmlText(label)}</option>`;
  const rows=Object.entries(MUSIC_SLOTS).map(([slot,label])=>{
   const tracks=[...PRESETS,...importedTracks],saved=settingsMusic.assignments[key]?.[slot]||'',value=isRetiredSupporterTrack(saved)?'off':saved;
   if(value&&value!=='off'&&!tracks.some(t=>t.id===value))tracks.push({id:value,name:'保存済みの音源'});
   const resolved=musicTrack(slot,keys);
   const automatic=!person&&club?.startsWith('kbo-')&&['chance','cheer'].includes(slot)&&tracks.find(t=>t.id===defaultTeamCheer(club,slot==='chance'));
   const inherited=automatic?'自動：'+automatic.name:person?'チームの設定を使う':slot==='chance'?'通常の応援歌を使う':slot==='thirdOut'?'通常の判定曲を使う':
    club==='world-career'?'所属チームの設定を使う':defaultTeamResult(club,slot)?'我們兄弟（安打）':'曲なし';
   const choices=option('',inherited,value==='')+option('off','曲を流さない',value==='off')+
    tracks.map(t=>option(t.id,t.name,t.id===value)).join('');
   return `<div class="music-row"><label for="song-${slot}">${label}</label><select id="song-${slot}" class="field-select" data-song-slot="${slot}">${choices}</select>
    <div class="music-actions"><button type="button" data-music-preview="${slot}" ${resolved?'':'disabled'}>試聴</button>${!['cheer','chance'].includes(slot)?`<button type="button" data-music-preview="${slot}" data-music-quiet ${resolved?'':'disabled'}>小音量で試聴</button>`:''}
    <label class="music-import">音源を選ぶ<input type="file" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" data-music-upload="${slot}"></label>${value.startsWith('user:')?`<button type="button" data-music-delete="${slot}">音源を削除</button>`:''}</div></div>`;
  }).join('');
  const supporterSwitch=musicSelection.fromCareer?'':`<div class="setup-section" data-no-localize>
   <label for="pack-supporters-enabled">${resultReplayWord('応援席の演出','加油席動畫','응원석 연출')}</label>
   <select id="pack-supporters-enabled" class="field-select">
    ${option('off',resultReplayWord('オフ','關閉','끔'),!settingsMusic.supporters)}
    ${option('on',resultReplayWord('オン（通常対戦）','開啟（一般對戰）','켬 (일반 대전)'),settingsMusic.supporters)}
   </select>
   <p class="modal-note">${resultReplayWord('客席の旗や応援の動きだけを切り替えます。曲は自動再生しません。','只切換觀眾席的旗幟與應援動作，不會自動播放歌曲。','관중석 깃발과 응원 동작만 전환합니다. 노래를 자동 재생하지 않습니다.')}</p></div>`;
  return `${supporterSwitch}<div class="music-target"><div><label for="music-club">チーム</label><select id="music-club" class="field-select">${world?option('world-career','選手キャリア',club==='world-career'):''}${career?option('career',world?'従来キャリア':'選手キャリア',club==='career'):''}${available.map(t=>option(t.id,t.name,t.id===club)).join('')}</select></div>
   <div><label for="music-person">対象</label><select id="music-person" class="field-select">${option('','チーム全体',!person)}${people.map(p=>option(p.id,p.name,p.id===person)).join('')}</select></div></div>
   <p class="modal-note">応援とヒットは打者、アウトと3アウトは守備選手、三振は投手の設定を優先します。二塁か三塁に走者がいるとチャンステーマに切り替わります。</p>
   ${rows}<button class="secondary-button" data-action="music-stop">試聴を停止</button>
   <button class="secondary-button" data-action="music-back">戻る</button>`;
 }
 function drawMusicMenu(focus){
  if(modalKind!=='music-settings')return;
  const body=$('music-settings-body'),scroll=$('modal-content').scrollTop;
  body.innerHTML=musicControls();$('modal-content').scrollTop=scroll;
  if(focus)$(focus)?.focus({preventScroll:true});
 }
 function musicMenu(fromCareer=null){
  if(screen==='game')return;
  const club=game?.teams[game.userSide]?.id;
  const matchClub=(NightTeams.playable||NightTeams.all).some(c=>c.id===club)?club:settings.matchTeam;
  musicSelection={club:fromCareer||matchClub,person:fromCareer==='world-career'?world.player.id:fromCareer==='career'?career.player().id:'',fromCareer};
  modal(`${modalTitle('','球場の応援歌・結果曲')}<div id="music-settings-body">${musicControls()}</div>`,'music-settings');
  songVault.list().then(list=>{importedTracks=list;drawMusicMenu();}).catch(()=>{});
 }
 function setSongChoice(key,slot,value){
  const entry=settings.music.assignments[key]||={};
  if(value)entry[slot]=value;else delete entry[slot];
  save();
 }
 async function importSong(slot,file){
  if(!file)return;
  if(file.size>20*1024*1024){toast('音源は20 MB以下にしてください');return;}
  const {key}=musicTarget();unlockAudio();
  if(!stadiumAudio.context){toast('この端末では音源を読み込めません');return;}
  try{await stadiumAudio.context.decodeAudioData(await file.arrayBuffer());}
  catch{toast('再生できない形式です。MP3やWAVをお試しください');return;}
  const id='user:'+crypto.randomUUID();
  try{
   await songVault.put({id,name:file.name,file});
   importedTracks=await songVault.list();
   setSongChoice(key,slot,id);drawMusicMenu('song-'+slot);toast('音源を保存しました');
  }catch{toast('音源を保存できませんでした');}
 }
 async function removeSong(slot){
  const {key}=musicTarget(),id=settings.music.assignments[key]?.[slot];
  if(!id?.startsWith('user:'))return;
  if(!window.confirm(localize('この音源を端末から削除しますか？ 他の選手やチームで使っている設定からも外れます。')))return;
  try{
   await songVault.remove(id);ballparkMusic.stop('preview');ballparkMusic.buffers.delete(id);
   for(const entry of Object.values(settings.music.assignments))for(const type of Object.keys(MUSIC_SLOTS))if(entry[type]===id)delete entry[type];
   importedTracks=importedTracks.filter(t=>t.id!==id);save();drawMusicMenu('song-'+slot);
  }catch{toast('音源を削除できませんでした');}
 }
 // v227: environment settings and edit data are separate.  The same
 // persisted keys underpin both settings screens; match rules are never
 // presented as live controls, and online menus contain local controls only.
 function settingsScope(){
  if(screen!=='game'||!game)return 'home';
  return game.onlineGame||game.onlineDerby||game.mirror||onlineMatchActive()?'online':'match';
 }
 const settingsSectionState={home:{},match:{},online:{}};
 let settingsSectionScope='home';
 const settingsIcons={game:'home-ball','online-profile':'home-online',controls:'home-target',display:'home-sliders',sound:'home-note',system:'home-gear',speed:'home-clock',running:'home-flag'};
 function settingsSection(id,title,body){
  const open=!!settingsSectionState[settingsSectionScope][id];
  return `<div class="settings-section"><button type="button" class="settings-section-head" data-settings-section="${id}" aria-expanded="${open}"><span class="settings-section-name"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${settingsIcons[id]}"></use></svg><span>${title}</span></span><span class="settings-section-chevron" aria-hidden="true">${open?'▾':'▸'}</span></button><div class="settings-section-body" data-settings-body="${id}"${open?'':' hidden'}>${body}</div></div>`;
 }
 function toggleSettingsSection(b){
  const id=b.dataset.settingsSection,state=settingsSectionState[settingsSectionScope];
  state[id]=!state[id];const open=state[id];
  b.setAttribute('aria-expanded',String(open));const body=b.parentElement?.querySelector('[data-settings-body]');if(body)body.hidden=!open;
  const chevron=b.querySelector('.settings-section-chevron');if(chevron)chevron.textContent=open?'▾':'▸';
 }
 const settingsToggleRow=([v,l,d])=>`<div class="setting-row"><div><strong>${l}</strong><small>${d}</small></div><button class="toggle ${settings[v]?'on':''}" data-toggle="${v}" role="switch" aria-checked="${!!settings[v]}" aria-label="${l}"></button></div>`;
 function settingsControlRows(scope){
  const rows=[['timingGuide','タイミングリング','リングが小さい円に重なったら離す'],['leftHanded','左親指で操作','照準を指の右上に変更'],['assist','到達位置のガイド','変化しなかった場合の到達位置を表示（練習用）'],['showTrace','前の投球位置を表示','次の投球前に確認']];
  // Batting assist changes pitch time in the simulation, not just the HUD.
  if(scope!=='online')rows.splice(1,0,['battingAssist','打撃アシスト','手前のボールを少しゆっくりにする']);
  return rows;
 }
 const GRAPHICS_CHOICES=[['low','軽量'],['standard','標準'],['high','高画質'],['ultra','最高画質']];
 const PRESENTATION_CHOICES=[['full','フル'],['standard','標準'],['fast','高速']];
 function displayChoice(key,label,choices,note){
  return `<section class="display-choice"><h3 class="setting-label">${label}</h3><div class="display-choice-grid" role="group" aria-label="${label}">${choices.map(([value,text])=>`<button type="button" data-display-setting="${key}" data-display-value="${value}" aria-pressed="${settings[key]===value}" class="${settings[key]===value?'active':''}">${text}</button>`).join('')}</div><p class="modal-note">${note}</p></section>`;
 }
 function matchPresentationSettings(){
  pfScreen('試合の演出',displayChoice('presentationMode','演出の長さ',PRESENTATION_CHOICES,'フルは全演出、標準は短い紹介、高速は投球間の待ちを短縮。試合の判定は変わりません。')+`<p class="modal-note">画質や音量はホームの設定から変更できます。</p>`,'match-presentation',`<button class="pf-primary pf-wide" data-action="ui-park-back">決定</button>`);
 }
 const settingsAudioRows=[['sound','サウンド','録音の打球・捕球音と観客の歓声'],['timingSound','離すタイミングの合図','音と対応端末の短い振動'],['vibration','振動','ミートした手応え'],['characterVoice','キャラクター専用ボイス','モモンガの走塁・安打・アウト時の声'],['stadiumDJ','球場アナウンス','AI収録の英語スタジアムDJ。選手名・打席登場・選手交代・ホームラン・試合終了'],['tts','ホームラン音声','場内アナウンスが無効でもホームランを英語音声でお知らせ'],['audioCues','音響ガイド','判定（ストライク／ボール）と打球結果を音の高さとパターンで知らせる。審判モードでは自分のコール後にだけ鳴る']];
 function settingsToggleAllowed(key,scope){
  return key==='reduceMotion'||key==='fpsMonitor'||settingsControlRows(scope).some(row=>row[0]===key)||settingsAudioRows.some(row=>row[0]===key)||scope==='home'&&key==='tiebreak';
 }
 function musicVolumeControls(){
  return [['cheer','応援歌'],['results','結果曲'],['overlap','相手の応援と重なるとき']].map(([id,label])=>`<div class="setting-slider"><label for="music-${id}">${label}<output id="music-${id}-value">${settings.music[id]}%</output></label><input id="music-${id}" data-music-volume="${id}" type="range" min="0" max="100" value="${settings.music[id]}"></div>`).join('');
 }
 function onlineNameFields(first=false){
  const C=globalThis.NightCommunity,name=C?.hasName()?C.profile().name:'',id=first?'online-first-name':'online-settings-name';
  return `<form class="cl-name-form" id="${id}-form" novalidate><label for="${id}">ニックネーム</label><input id="${id}" type="text" maxlength="24" required autocomplete="nickname" placeholder="ニックネームを入力" value="${uiEscape(name)}"><p class="cl-name-help">${first?'オンライン対戦で使用する名前を設定してください。後からホームの設定で変更できます。':'オンライン対戦で表示される名前を変更します。'}</p><p class="cl-name-error" id="${id}-error" role="alert" hidden></p><button type="submit" class="primary-button">${first?'登録して進む':'名前を保存'}</button></form>`;
 }
 function bindOnlineNameForm(first=false){
  const id=first?'online-first-name':'online-settings-name',form=$(id+'-form'),input=$(id),error=$(id+'-error');
  if(!form||!input||!error)return;
  const clearError=()=>{error.hidden=true;input.removeAttribute('aria-invalid');};input.addEventListener('input',clearError);
  form.addEventListener('submit',e=>{
   e.preventDefault();
   if(!globalThis.NightCommunity?.setName(input.value)){error.textContent=localize('ニックネームを1〜24文字で入力してください。');error.hidden=false;input.setAttribute('aria-invalid','true');input.focus();return;}
   clearError();input.value=globalThis.NightCommunity.profile().name;
   if(first){onlineModal();}else toast('名前を保存しました');
  });
 }
 function onlineNameSetup(){
  globalThis.NightCommunity?.unmount();
  modal(`${modalTitle('','ニックネーム設定')}${onlineNameFields(true)}<button id="online-restore-start" class="secondary-button">以前のフレンドコードから引き継ぐ</button><button class="secondary-button" data-action="close">戻る</button>`,'online-name');
  bindOnlineNameForm(true);
  $('online-restore-start').onclick=()=>{globalThis.NightCommunity.openRecovery();onlineModal();};
 }
 function settingsModal(){
  const scope=settingsScope(),inGame=scope!=='home';
  if(inGame&&onlineMatchActive()&&!onlineOwnsMenu()){onlineRequestMenu('settings');return;}
  if(inGame&&(game.phase==='ended'||game.phase==='derby-break'||['derby-result','career-result'].includes(modalKind)))return;
  if(inGame)game.paused=true;
  settingsSectionScope=scope;
  const activeCareer=career&&!worldActive&&((inGame&&game.career)||screen==='career');
  const manual=inGame?game.manualRunning:activeCareer?career.manualRunning:settings.manualRunning;
  const scaleOptions=[['hudScale','スコア・選手情報'],['controlsScale','操作ボタン']].map(([id,label])=>`<div class="setting-slider"><label for="${id}">${label} <output id="${id}-output">${settings[id]}%</output></label><input id="${id}" data-ui-scale="${id}" type="range" min="75" max="120" step="5" value="${settings[id]}"></div>`).join('');
  const controls=`<section class="cursor-settings"><h3 class="setting-label">投球時</h3><div id="pitch-thumb-preview-wrap">${thumbPreview(true)}</div><div class="setting-slider"><label for="pitch-cursor-shift">指から横への距離 <output id="pitch-shift-output">${settings.pitchCursorShift}px</output></label><input id="pitch-cursor-shift" type="range" min="0" max="140" step="4" value="${settings.pitchCursorShift}"></div><div class="setting-slider"><label for="pitch-cursor-lift">指から上への距離 <output id="pitch-lift-output">${settings.pitchCursorLift}px</output></label><input id="pitch-cursor-lift" type="range" min="0" max="160" step="4" value="${settings.pitchCursorLift}"></div></section><section class="cursor-settings"><h3 class="setting-label">打撃時</h3><div id="thumb-preview-wrap">${thumbPreview()}</div><div class="setting-slider"><label for="cursor-shift">指から横への距離 <output id="shift-output">${settings.cursorShift}px</output></label><input id="cursor-shift" type="range" min="0" max="140" step="4" value="${settings.cursorShift}"></div><div class="setting-slider"><label for="cursor-lift">指から上への距離 <output id="lift-output">${settings.cursorLift}px</output></label><input id="cursor-lift" type="range" min="0" max="160" step="4" value="${settings.cursorLift}"></div></section>${settingsControlRows(scope).map(settingsToggleRow).join('')}`;
  const display=`${displayChoice('graphicsQuality','画質',GRAPHICS_CHOICES,'軽量は遠景と細かな演出を簡略化。標準は素材・接地影・球場の光を重視。高画質・最高画質は影や演出を強化します。負荷に応じて自動調整します。')}${scope==='online'?'':displayChoice('presentationMode','演出の長さ',PRESENTATION_CHOICES,'次の通常対戦から反映。フルは全演出、標準・高速は紹介と投球間の待ちを短縮します。')}${settingsToggleRow(['reduceMotion','画面の揺れを軽減','すぐに反映。カメラの揺れや画面の点滅を抑えます'])}${settingsToggleRow(['fpsMonitor','FPSモニター','試合中に左上のロゴを現在・平均FPS、描画三角形数、描画観客数、画質と解像度倍率に切り替えます'])}<section class="hud-settings"><h3 class="setting-label">試合画面のサイズ</h3>${scaleOptions}</section>`;
  const audio=`${settingsAudioRows.map(settingsToggleRow).join('')}${typeof jpDesk==='undefined'?'':jpDesk.controls(scope,game)}<div class="audio-settings"><div class="setting-label">音量</div><div class="setting-slider"><label for="sound-volume">全体音量 <output id="sound-volume-output">${settings.soundVolume}%</output></label><input id="sound-volume" type="range" min="0" max="100" step="1" value="${settings.soundVolume}"></div><div class="setting-slider"><label for="crowd-volume">観客・歓声 <output id="crowd-volume-output">${settings.crowdVolume}%</output></label><input id="crowd-volume" type="range" min="0" max="100" step="1" value="${settings.crowdVolume}"></div><div class="setting-slider"><label for="character-volume">キャラクターボイス音量 <output id="character-volume-output">${settings.characterVoiceVolume}%</output></label><input id="character-volume" type="range" min="0" max="100" step="1" value="${settings.characterVoiceVolume}"></div><div class="setting-slider"><label for="dj-volume">アナウンス音量 <output id="dj-volume-output">${settings.stadiumDJVolume}%</output></label><input id="dj-volume" type="range" min="0" max="100" step="1" value="${settings.stadiumDJVolume}"></div>${musicVolumeControls()}${inGame?'':`<div class="audio-preview-buttons"><button data-audio-test="perfect">打球音を試す</button><button data-audio-test="catch">捕球音を試す</button><button data-audio-test="homer">歓声を試す</button></div><details class="audio-credits"><summary>サウンド素材</summary><p>録音：martinimeniscus（打球・捕球）、eeease（球場環境）、benfree（歓声）、soundpost（スイッシュ）。CC0 1.0。編集・音量調整済み。</p><a href="./assets/audio/credits.json" target="_blank" rel="noopener">素材の出典・ライセンス一覧 ↗</a></details>`}</div>`;
  const running=`<div class="setting-label">${activeCareer?'キャリアの走塁':'走塁モード'}</div><div class="segmented">${[[false,'自動','状況に合わせて進塁'],[true,'手動',activeCareer?'自分の走者を操作':'走者をタップして選択・解除']].map(([value,label,sub])=>`<button data-running-mode="${value?'manual':'auto'}" class="${manual===value?'active':''}">${label}<small>${sub}</small></button>`).join('')}</div><p class="modal-note">${activeCareer?'手動では、自分が打った直後の打者走者に進塁・帰塁を指示します。味方走者は自動です。':'手動では走者をタップして複数選択し、進塁・帰塁ボタンで操作します。スワイプも使用できます。'} ${inGame?'プレー中の切り替えは次の投球前に行えます。':''}</p>`;
  const speed=`<div class="setting-label">打球後の速度</div><div class="segmented">${[1,2].map(n=>`<button data-field-speed="${n}" class="${(inGame?game.fieldSpeed:settings.fieldSpeed)===n?'active':''}">×${n}<small>${n===1?'通常':'2倍速'}</small></button>`).join('')}</div>`;
  const gameDefaults=`${lightingField()}${settingsToggleRow(['tiebreak','延長タイブレーク','同点の延長は無死二塁から（最大3回まで）'])}<div class="setting-label">ペナントの故障発生</div><div class="segmented">${[['off','なし','故障は発生しない'],['low','少なめ','たまに離脱'],['normal','ふつう','現実的な頻度']].map(([v,l,d])=>`<button data-injury-rate="${v}" class="${(settings.injuries||'normal')===v?'active':''}">${l}<small>${d}</small></button>`).join('')}</div>${speed}`;
  const system=`<div class="setup-section"><label for="game-language">表示言語</label><select id="game-language" class="field-select" data-no-localize>${[['ja','日本語'],['zh-TW','台灣華語（繁體中文）'],['ko','한국어']].map(([code,label])=>`<option value="${code}" lang="${code}"${settings.language===code?' selected':''}>${label}</option>`).join('')}</select></div><button class="secondary-button" data-action="fullscreen">全画面でプレイ</button><button class="secondary-button" data-action="install">ホーム画面への追加方法</button><div class="setting-label">セーブデータ</div><button class="secondary-button" data-action="backup-export">データを書き出す（JSON）</button><button class="secondary-button" data-action="backup-import">データを読み込む</button><p class="modal-note">記録・ペナント・キャリア・球場設定をまとめます。持ち込んだ球場の画像・音源は、球場エディタの「素材付きファイル」で別に書き出してください。読み込むと現在の設定に上書きされます。</p>`;
  const sections=inGame?[
   ['controls','操作',controls],['display','画面表示',display],['sound','サウンド',audio],
   ...(scope==='match'?[['speed','プレイ速度',speed],['running','走塁方式',running]]:[])
  ]:[
   ['game','ゲーム',gameDefaults],['controls','操作',controls+running],['display','画面表示',display],['sound','サウンド',audio],...(globalThis.NightCommunity?[['online-profile','オンライン対戦',onlineNameFields()]]:[]),['system','システム',system]
  ];
  const updateCard=inGame?'':`<section class="nb-manual-update"><div class="nb-manual-update-row"><div><strong>アプリの更新</strong><small>現在のバージョン <span data-pwa-current data-no-localize>v${Number(globalThis.NightballAppVersion)||Number(globalThis.NightballReleases?.[0]?.version)||'—'}</span></small></div><button type="button" class="secondary-button" data-pwa-check>手動更新</button></div><p data-pwa-status role="status" aria-live="polite"></p></section>`;
  modal(`${modalTitle('',inGame?'試合中設定':'設定')}${updateCard}<div class="settings-page" data-settings-scope="${scope}">${sections.map(row=>settingsSection(...row)).join('')}</div><button class="primary-button" data-action="close">${inGame?'試合に戻る':'OK'}</button>`,'settings');
  if(typeof jpDesk!=='undefined')jpDesk.bind($('modal-content'),save,toast);
  if(!inGame){bindOnlineNameForm();globalThis.NightballUpdater?.refresh();}
 }
 // The edit hub owns just the entry/return navigation, never the edit data.
 let editHubChild='',leagueEditorFromHub=false;
 function editHubModal(){
  if(screen!=='home')return;
  editHubChild='';
  const tiles=[['team','home-people','チーム編成'],['custom-team','home-people','チームエディタ'],['uniform','home-shirt','ユニフォーム'],['stadium','home-target','球場エディタ'],['league','home-trophy','リーグエディタ'],['music','home-note','応援歌・結果曲'],['lineup-preview','home-target','スタメン演出プレビュー'],['vision-preview','home-target','球場ビジョン']];
  modal(`${modalTitle('','エディットモード')}<div class="edit-hub-grid">${tiles.map(([id,icon,label])=>`<button type="button" class="edit-hub-tile" data-action="edit-hub-open" data-editor="${id}"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${icon}"></use></svg><strong>${label}</strong><span aria-hidden="true">›</span></button>`).join('')}</div>`,'edit-hub');
 }
 let closeVisionPreview=null;
 function openEditHubChild(kind){
  if(screen!=='home'||modalKind!=='edit-hub'||!['team','custom-team','uniform','stadium','league','music','lineup-preview','vision-preview'].includes(kind))return;
  editHubChild=kind;
  if(kind==='team')lineupModal('edit');
  else if(kind==='custom-team')customTeamEditor();
  else if(kind==='uniform')uniformModal();
  else if(kind==='stadium')stadiumEditorModal();
  else if(kind==='league')editLeagueList();
  else if(kind==='lineup-preview')lineupPreviewModal();
  else if(kind==='vision-preview'){
   const clubs=[...new Map(onlineSelectionClubs().filter(c=>c?.batters?.length>=9&&c.pitchers?.length).map(c=>[c.id,c])).values()];
   closeVisionPreview=openVisionPreview({renderer,clubs,settings,modal,modalTitle});
  }
  else musicMenu();
 }
 function returnFromEditModal(){
  if(screen==='home'&&modalKind==='stadium-editor'&&stadiumOrigin==='custom-team'&&stadiumSourceTeam){closeStadiumToOrigin();return true;}
  if(screen!=='home'||!editHubChild||!['lineup','custom-team','uniform','stadium-editor','stadium-delete-confirm','edit-leagues','music-settings','lineup-preview','vision-preview'].includes(modalKind))return false;
  editHubModal();return true;
 }

 // Read-only preview: reuse the live renderer rather than allocate another
 // WebGL context or start a match that could affect the player's records.
 let lineupPreviewState=null;
 const lineupPreviewLabels=["カード一覧","スポットライト","守備位置図","スコアボード","選手カタログ","スライド","3D チーム紹介","3D ヒーロー紹介","3D 選手入場","3D 守備紹介","実戦：守備紹介＋打順発表"];
 function disposeLineupPreview(){
  const p=lineupPreviewState;if(!p)return;lineupPreviewState=null;
  NightStartingLineup.clear(p.content);
  if(p.anchor.parentNode)p.anchor.replaceWith(renderer.canvas);else $('stage').prepend(renderer.canvas);
  renderer._lineupCamera=null;renderer._lineupFailedKey=null;renderer._lineupPack=null;renderer._lineupArrivalBounds=null;renderer.introRoute=null;
  renderer.camera?.clearViewOffset();for(const k of ['lineupReadyKey','lineupModelHeight','lineupTags','lineupLighting','lineupModelGap','lineupDirection','introProgram','introShot','introVariant'])delete renderer.canvas.dataset[k];
  renderer.width=renderer.height=0;
 }
 function lineupPreviewModal(){
  if(screen!=='home')return;
  const clubs=[...new Map(onlineSelectionClubs().filter(c=>c?.batters?.length>=9&&c.pitchers?.length).map(c=>[c.id,c])).values()],parks=NightPlayers.parks;
  if(!clubs.length||!parks.length){toast('プレビューを開けませんでした');return;}
  const away=clubs.find(c=>c.id===settings.matchOpponent)||clubs[0],home=clubs.find(c=>c.id===settings.matchTeam)||clubs.find(c=>c.id!==away.id)||away;
  const opts=(items,selected)=>items.map(([id,label])=>`<option value="${uiEscape(id)}" ${String(id)===String(selected)?'selected':''}>${uiEscape(label)}</option>`).join('');
  const teams=clubs.map(c=>[c.id,c.name]),parkOptions=parks.map(p=>[p.id,p.name||p.label||p.id]);
  const select=(id,title,items,selected,cls='')=>`<label class="${cls}">${title}<select id="lp-${id}" data-lineup-preview-option="${id}">${opts(items,selected)}</select></label>`;
  modal(modalTitle('','スタメン演出プレビュー')+`<div class="nbsl-preview-config">
   ${select('style','演出',lineupPreviewLabels.map((s,i)=>[i,(i+1)+'. '+s]),10,'nbsl-preview-style')}
   ${select('motion','入場パターン',[['auto','自動（全員）'],...NightStartingLineup.arrivalMotions.map(id=>[id,NightStartingLineup.arrivalProfiles[id].label])],'auto','nbsl-preview-style')}
   ${select('side','表示チーム',[['both','両チーム'],['away','先攻'],['home','後攻']],'both')}
   ${select('pair','実戦の構成',[['8/3','入場 ＋ スコアボード'],['9/10','守備位置紹介 ＋ 打順トリオ'],['6/4','ペア ＋ 選手名鑑'],['7/0','選手紹介 ＋ カード'],['2/1','守備図 ＋ 注目選手'],['8/5','入場 ＋ スライド']],'8/3','nbsl-preview-style')}
   ${select('half','実戦の回',[['top','1回表 開始前'],['bottom','1回裏 開始前']],'top')}
   ${select('away','先攻チーム',teams,away.id)}
   ${select('home','後攻チーム',teams,home.id)}
   ${select('park','球場',parkOptions,parks.find(p=>p.id===settings.park)?.id||parks[0].id)}
   ${select('layout','画面',[['portrait','縦画面'],['landscape','横画面']],innerWidth>innerHeight?'landscape':'portrait')}
   </div><div class="game-stage nbsl-preview-stage" id="lineup-preview-stage">
   <section class="match-intro" id="lineup-preview-overlay" data-kind="lineup" data-program="preview" data-lineup-mode="fallback" aria-label="スタメン発表"><div class="mi-content"></div></section>
   </div><div class="nbsl-preview-transport"><button type="button" data-preview-action="prev">‹ 前の演出</button><button type="button" data-preview-action="play">一時停止</button><button type="button" data-preview-action="restart">最初から</button><button type="button" data-preview-action="next">次の演出 ›</button></div>
   <div id="lp-status" class="nbsl-preview-status" role="status"></div><p class="nbsl-preview-hint">試合と同じ演出を確認できます。成績・セーブ・対戦設定には反映されません。</p><button class="secondary-button" data-action="close">エディットに戻る</button>`,'lineup-preview');
  const stage=$('lineup-preview-stage'),layer=$('lineup-preview-overlay'),anchor=document.createComment('lineup preview canvas');
  renderer.canvas.before(anchor);stage.prepend(renderer.canvas);
  const p=lineupPreviewState={clubs,parks,stage,layer,content:layer.querySelector('.mi-content'),anchor,game:null,elapsed:0,playing:true,dirty:true,last:0,load:null};
  const panel=$('modal-content');
  panel.querySelectorAll('[data-lineup-preview-option]').forEach(n=>n.addEventListener('change',()=>{
   if(lineupPreviewState!==p)return;
   if(n.dataset.lineupPreviewOption==='layout'){p.stage.dataset.layout=n.value;p.dirty=true;return;}resetLineupPreview(p);
  }));
  panel.querySelectorAll('[data-preview-action]').forEach(n=>n.addEventListener('click',()=>{
   if(lineupPreviewState!==p)return;const action=n.dataset.previewAction;
   if(action==='play'){if(!p.playing&&p.elapsed>=p.duration)p.elapsed=0;p.playing=!p.playing;p.last=0;p.dirty=true;}
   else if(action==='restart'){p.elapsed=0;p.playing=true;p.last=0;p.dirty=true;}
   else{const s=$('lp-style');s.value=String((Number(s.value)+(action==='next'?1:lineupPreviewLabels.length-1))%lineupPreviewLabels.length);resetLineupPreview(p);}
  }));
  resetLineupPreview(p);
 }
 function resetLineupPreview(p){
  if(lineupPreviewState!==p)return;
  const away=p.clubs.find(c=>c.id===$('lp-away').value)||p.clubs[0],home=p.clubs.find(c=>c.id===$('lp-home').value)||p.clubs[0],park=p.parks.find(v=>v.id===$('lp-park').value)||p.parks[0];
  const savedConfig=c=>settings.matchLineups?.[c.id]||(c.id==='owls'?{order:settings.order,pitcher:settings.pitcher}:{}),hc=savedConfig(home),ac=savedConfig(away);
  const g=new NightGame('match','standard',()=>{},{clubs:{home,away},userHome:true,park:park.id,parkDefinition:park,weather:'clear',wind:0,crowdAttendance:'full',order:hc.order,fielding:hc.fielding,pitcher:hc.pitcher,opponentPitcher:ac.pitcher});
  g.lineups.away=NightGame.arrangeLineup(away,ac.order,ac.fielding);g.participants.away=g.lineups.away.map(q=>q.id);
  const style=Number($('lp-style').value),side=$('lp-side').value;
  const integrated=style===10,requested=$('lp-motion').value,forced=style===8&&NightStartingLineup.arrivalMotions.includes(requested)?requested:'';
  $('lp-motion').closest('label').hidden=style!==8;
  $('lp-pair').closest('label').hidden=!integrated;
  $('lp-half').closest('label').hidden=!integrated;$('lp-side').closest('label').hidden=integrated;
  g.conditionSeed=integrated?'lineup-preview-live':NightStartingLineup.previewSeed(g,style);
  if(integrated){g.half=$('lp-half').value;g._lineupPreviewPair=$('lp-pair').value.split('/').map(Number);}else{g._lineupPreviewStyle=style;if(forced)g._lineupPreviewMotion=forced;}
  const plan=NightIntro.plan(g),scenes=plan.scenes.filter(s=>s.kind==='lineup'),scene={start:scenes[0].start,end:scenes.at(-1).end};
  NightStartingLineup.clear(p.content);
  const total=scene.end-scene.start;
  p.game=g;p.scene=scene;p.style=style;p.offset=integrated?0:side==='home'?total/2:0;p.duration=integrated||side==='both'?total:total/2;
  if(forced){
   // Replay just one chosen arrival, using the appropriate actual position.
   const S=NightStartingLineup,chosenSide=side==='away'?'away':'home',rows=S.roster(g,chosenSide);
   const preferred={'pitch-windup':['P'],'catcher-set':['C'],'first-stretch':['1B'],'quick-throw':['SS','2B'],'ground-ball':['3B'],'fly-catch':['CF','LF','RF']}[forced];
   const found=preferred?rows.findIndex(r=>preferred.includes(r.pos)):rows.findIndex(r=>!['P','C','DH'].includes(r.pos));
   const cut=Math.max(0,found),bounds=S.groupBounds({style:'3d-entrance',side:chosenSide},rows)[cut],halfDuration=total/2;
   p.offset=(chosenSide==='home'?halfDuration:0)+bounds[0]*halfDuration;
   p.duration=(bounds[1]-bounds[0])*halfDuration;
  }
  p.elapsed=0;p.last=0;p.dirty=true;p.playing=true;p.load=null;p.stage.dataset.layout=$('lp-layout').value;
  renderer._lineupCamera=null;renderer._lineupFailedKey=null;renderer._lineupPack=null;renderer._lineupArrivalBounds=null;renderer.introRoute=null;
 }
 function tickLineupPreview(now){
  const p=lineupPreviewState;if(!p)return;
  if(modalKind!=='lineup-preview'||screen!=='home'||!p.stage.isConnected){disposeLineupPreview();return;}if(!p.game)return;
  const dt=p.last?Math.max(0,Math.min(100,now-p.last)):0;p.last=now;
  if(p.playing&&!document.hidden){p.elapsed=Math.min(p.duration,p.elapsed+dt);p.dirty=true;if(p.elapsed>=p.duration)p.playing=false;}
  const play=$('modal-content').querySelector('[data-preview-action=play]'),label=p.playing?'一時停止':'再生';
  if(play.dataset.state!==label){play.dataset.state=label;play.textContent=label;}
  if(document.hidden)return;
  const box=renderer.canvas.getBoundingClientRect();if(!p.dirty&&Math.abs(box.width-renderer.width)<.5&&Math.abs(box.height-renderer.height)<.5)return;
  p.dirty=false;const g=p.game;g.phaseTime=p.scene.start+Math.min(p.scene.end-p.scene.start-1,p.offset+Math.min(p.duration-1,p.elapsed));g.time=g.phaseTime;
  const f=NightIntro.frame(g);NightStartingLineup.render(p.content,g,f,NightI18n.language);
  let ready=false;
  try{
   renderer.render(g,g.time);ready=NightStartingLineup.syncModels(p.content,renderer.canvas.dataset.lineupReadyKey);
   if(renderer.parkReady&&p.load!==renderer.parkReady){p.load=renderer.parkReady;Promise.allSettled([p.load,renderer.uniformReady]).then(()=>{if(lineupPreviewState===p){renderer._lineupCamera=null;p.dirty=true;}});}
  }catch(error){NightStartingLineup.syncModels(p.content,null);console.warn('Lineup preview fallback',error);}
  const shot=NightStartingLineup.selection(f);
  const status=shot.style.startsWith('3d-')&&!ready?'顔付き代替表示':'';
  const out=$('lp-status');if(out.dataset.state!==status){out.dataset.state=status;out.textContent=status;}
 }

 let customTeamDraft=null,customTeamPreview=null,customTeamPreviewAngle=180,miichanPreviewAngle=0;
 function disposeCustomTeamPreview(){customTeamPreview?.dispose();customTeamPreview=null;}
 function updateCustomTeamPreview(p){
  if(!customTeamPreview||!customTeamDraft)return;
  const c=NightCustomTeams.make(customTeamDraft);
  if(!c)return;
  const profile=[...c.batters,...c.pitchers].find(x=>x.sourcePlayerId===p.sourcePlayerId)||p;
  const mie=c.customModel==='mie',form=mie?$('ct-miichan-preview')?.value:NightCustomTeams.characterFormFor(c,profile,'editor-preview','home');
  customTeamPreview.update(c,'home',null,profile.pos==='P'?'pitcher':profile.pos==='C'?'catcher':'batter',mie?miichanPreviewAngle:customTeamPreviewAngle,profile.no,form,profile);
 }
 function customTeamCapture(){
  if(!customTeamDraft)return;
  const d=customTeamDraft;
  for(const [key,id] of [['name','ct-name'],['short','ct-short'],['model','ct-model'],['park','ct-park']]){const input=$(id);if(input)d[key]=input.value;}
  const sel=$('ct-player')?.value;if(!sel||!NightCustomTeams.original(sel))return;
  const edit={...d.edits[sel]};
  for(const input of document.querySelectorAll('[data-ct-stat]')){const k=input.dataset.ctStat;edit[k]=['name','mascot','momongaForm','ugCharacter'].includes(k)?input.value:Number(input.value);}
  d.edits[sel]=edit;
 }
 function customTeamEditor(id=NightCustomTeams.DEFAULT_ID,playerId=null,keep=false){
  if(!keep){const c=NightCustomTeams.get(id)||NightCustomTeams.list()[0];customTeamDraft=NightCustomTeams.wire(c);}
  const d=customTeamDraft,c=NightCustomTeams.make(d)||NightCustomTeams.get(NightCustomTeams.DEFAULT_ID),players=[...c.batters,...c.pitchers];
  const p=players.find(p=>p.sourcePlayerId===playerId)||players[0],stats=NightCustomTeams.fields[p.pos==='P'?'p':'b'];
  const studioUG=d.baseId===NightCustomTeams.UG_BASE;
  const labels={contact:'ミート',power:'パワー',run:'走力',field:'守備',arm:'肩力',velocity:'球速 (km/h)',control:'制球',movement:'変化球',stamina:'スタミナ'};
  const opt=(value,label,selected)=>`<option value="${uiEscape(value)}" ${value===selected?'selected':''}>${uiEscape(label)}</option>`;
  modal(`${modalTitle('CUSTOM TEAM','チームエディタ')}<div class="ct-editor">
   <div class="ct-hero"><img src="${uiEscape(c.logo)}" alt=""><div><small>${studioUG?'STUDIO UG':c.uniformBaseId==='npb-f'?'YOSISTAMP × FIGHTERS':c.uniformBaseId==='npb-g'?'MOMONGA × GIANTS':c.uniformBaseId==='npb-l'?'MAINICHI MIICHAN × SEIBU':'MOCHINYAMI × LIONS'}</small><h3>${uiEscape(c.name)}</h3><p>${uiEscape(NightTeams.get(c.uniformBaseId).name)}の選手データを元にした独立チーム</p></div></div>
   <label>チーム<select id="ct-team">${NightCustomTeams.list().map(t=>opt(t.id,t.name,d.id)).join('')}</select></label>
   <button class="secondary-button" data-action="ct-copy">＋ この設定で新しいチームを作成</button>
   <div class="ct-fields"><label>チーム名<input id="ct-name" maxlength="24" value="${uiEscape(d.name)}"></label><label>略称<input id="ct-short" maxlength="12" value="${uiEscape(d.short)}"></label>
   <label>選手モデル<select id="ct-model">${[['mochi','もちにゃみ'],['mochi-lion','たてがみ付き'],['mie','みーちゃん'],['momonga','モモンガ'],['yosi','ヨッシースタンプ'],['studio-ug','スタジオUG'],['normal','通常選手']].filter(([v])=>studioUG?['studio-ug','normal'].includes(v):d.baseId==='npb-f'?['yosi','normal'].includes(v):!['yosi','studio-ug'].includes(v)).map(([v,l])=>opt(v,l,d.model)).join('')}</select></label>
   <label>本拠地<select id="ct-park">${NightPlayers.parks.filter(p=>!p.custom||p.preset).map(p=>opt(p.id,p.name,d.park)).join('')}</select></label></div>
   <button type="button" class="secondary-button" data-action="ct-stadium">このチームの配色で球場を作る</button>
   <h3>選手の編集</h3><label>選手<select id="ct-player">${players.map(x=>opt(x.sourcePlayerId,'#'+x.no+' '+x.name+' · '+x.pos,p.sourcePlayerId)).join('')}</select></label>${d.baseId==='npb-f'?`<label>キャラクター<select data-ct-stat="mascot">${NightCustomTeams.YOSI_TYPES.map((v,i)=>opt(v,NightCustomTeams.YOSI_NAMES[i],p.mascot)).join('')}</select></label>`:''}${d.model==='studio-ug'?`<label>キャラクター<select data-ct-stat="ugCharacter">${NightCustomTeams.UG_TYPES.map((v,i)=>opt(v,NightCustomTeams.UG_NAMES[i],p.ugCharacter)).join('')}</select></label>`:''}${d.model==='momonga'?`<label>モモンガのフォルム<select data-ct-stat="momongaForm">${NightCustomTeams.MOMONGA_FORMS.map((v,i)=>opt(v,NightCustomTeams.MOMONGA_FORM_NAMES[i],p.momongaForm||'random')).join('')}</select></label>`:''}${d.model==='mie'?`<label>顔のプレビュー<select id="ct-miichan-preview">${NightCustomTeams.MIE_FORMS.map((v,i)=>opt(v,NightCustomTeams.MIE_FORM_NAMES[i],NightCustomTeams.characterFormFor(c,p,'editor-preview','home'))).join('')}</select></label>`:''}${['momonga','studio-ug','mie'].includes(d.model)?`<div class="kit-stage"><canvas id="ct-form-preview" aria-label="選手の3Dプレビュー" style="width:100%;height:260px;display:block"></canvas><span class="kit-stage-label">3D PREVIEW</span></div><label>回転<input id="ct-form-angle" type="range" min="0" max="360" step="5" value="${d.model==='mie'?miichanPreviewAngle:customTeamPreviewAngle}"></label>`:''}${d.model==='momonga'?`<p class="modal-note">初期設定はランダムです。通常を含む5種類から試合ごと・選手ごとに抽選します。試合中は固定され、個別指定もできます。</p>`:''}<label>名前<input maxlength="24" data-ct-stat="name" value="${uiEscape(p.name)}"></label>
   <div class="ct-fields">${stats.map(k=>`<label>${labels[k]}<input type="number" data-ct-stat="${k}" min="${k==='velocity'?100:1}" max="${k==='velocity'?165:99}" step="1" value="${p[k]}"></label>`).join('')}</div>
   <button class="primary-button" data-action="ct-save">チームを保存</button><button class="secondary-button" data-action="ct-uniform">保存してユニフォーム編集・3Dプレビュー</button>
   <h3>共有コード</h3><textarea id="ct-share" rows="3" placeholder="NB1.TEAM.…"></textarea><div class="ct-fields"><button class="secondary-button" data-action="ct-export">コード発行</button><button class="secondary-button" data-action="ct-import">読み込む</button></div>
   <p class="modal-note">通常対戦・オンライン・HR競争・カスタムリーグで使えます。カスタムチーム使用時の公開対戦はレート対象外です。</p><button class="secondary-button" data-action="close">戻る</button></div>`,'custom-team');
  const selected=p.sourcePlayerId;
  if($('ct-form-preview')){try{customTeamPreview=new UniformPreview($('ct-form-preview'));updateCustomTeamPreview(p);document.querySelector('[data-ct-stat="momongaForm"]')?.addEventListener('change',()=>{customTeamCapture();updateCustomTeamPreview(p);});$('ct-miichan-preview')?.addEventListener('change',()=>updateCustomTeamPreview(p));$('ct-form-angle').addEventListener('input',e=>{if(d.model==='mie')miichanPreviewAngle=Number(e.target.value);else customTeamPreviewAngle=Number(e.target.value);updateCustomTeamPreview(p);});}catch(err){console.warn('Custom team preview unavailable',err);disposeCustomTeamPreview();}}
  $('ct-model').addEventListener('change',()=>{customTeamCapture();customTeamEditor(d.id,selected,true);});
  const mascotInput=document.querySelector('[data-ct-stat="mascot"]');if(mascotInput)mascotInput.addEventListener('change',()=>{const nameInput=document.querySelector('[data-ct-stat="name"]');if(nameInput)nameInput.value=NightCustomTeams.YOSI_NAMES[NightCustomTeams.YOSI_TYPES.indexOf(mascotInput.value)];});
  const ugInput=document.querySelector('[data-ct-stat="ugCharacter"]');if(ugInput)ugInput.addEventListener('change',()=>{const i=NightCustomTeams.UG_TYPES.indexOf(ugInput.value);document.querySelector('[data-ct-stat="name"]').value=NightCustomTeams.UG_NAMES[i];customTeamCapture();updateCustomTeamPreview(p);});
  $('ct-player').addEventListener('change',e=>{const next=e.target.value;e.target.value=selected;customTeamCapture();customTeamEditor(d.id,next,true);});
  $('ct-team').addEventListener('change',e=>customTeamEditor(e.target.value));
 }
 function saveCustomTeam(){
  customTeamCapture();const c=NightCustomTeams.upsert(customTeamDraft);
  if(!c){toast('名前・保存内容を確認してください');return null;}
  refreshCustomArcade();toast('カスタムチームを保存しました');return c;
 }
 function editLeagueList(){
  if(screen!=='home'||editHubChild!=='league')return;
  const custom=NightLeague.list();
  modal(`${modalTitle('','リーグエディタ')}<button class="primary-button" data-action="edit-league-new">＋ カスタムリーグを作成</button><div class="edit-league-list">${custom.map(def=>`<div class="edit-league-row"><button class="secondary-button" data-action="edit-league-existing" data-league-id="${uiEscape(def.id)}">${uiEscape(def.name)} <small>${def.clubIds.length}球団</small></button><button class="edit-league-delete" data-action="edit-league-remove" data-league-id="${uiEscape(def.id)}">削除</button></div>`).join('')}</div><button class="secondary-button" data-action="close">戻る</button>`,'edit-leagues');
 }
 function returnToEditLeagues(){
  leagueEditorFromHub=false;home();editHubChild='league';editLeagueList();
 }
 function howto(){
  if(onlineMatchActive()&&!onlineOwnsMenu()){onlineRequestMenu('howto');return;}
  if(game&&screen==='game')game.paused=true;
  modal(`${modalTitle('THUMB BASEBALL / VOL. 17','押して、狙って、離す。')}<div class="how-step"><span class="step-num">01</span><div><strong>右親指で、そのまま打つ</strong><p>球場を押したまま指を動かすと、指の左上に照準が出ます。ボールが来るコースへ合わせて、指を離すとスイング。下の操作パッドやスイングボタンを押す必要はありません。</p></div></div><div class="how-step"><span class="step-num">02</span><div><strong>リングが重なったら離す</strong><p>投球の後半に出る大きなリングが、ボールの到達位置の小さい円へ縮みます。リングが重なったら指を離そう。案内文字は表示しません。打撃アシストでは手前のボールが少しゆっくりになります。</p></div></div><div class="how-step"><span class="step-num">R</span><div><strong>親指でマニュアル走塁</strong><p>投球前に「走塁：手動」へ切替。ミニマップ上の走者をタップすると白い丸が付き、複数選択できます。再タップで解除し、進塁・帰塁ボタンで選択中の走者をまとめて操作します。従来のスワイプによる個別操作もできます。1回の指示で隣の塁まで走り、到着したら停止します。フライ捕球後は元の塁へ帰ってから進塁してください。</p></div></div><div class="how-step"><span class="step-num">B</span><div><strong>バントで走者を送る</strong><p>縦に並ぶボタンでバントを選び、投球中に指を離します。90%で走者が1つ進塁して打者アウト、5%で進塁せずアウト、5%で打者もセーフのヒット。2アウトでは、打者アウトによる得点は入りません。</p></div></div><div class="how-step"><span class="step-num">03</span><div><strong>親指に合わせて設定</strong><p>右上の設定で、照準を指から左・上へどれだけ離すか個別に変えられます。左親指で遊ぶときは、照準を右上に切り替えられます。</p></div></div><p>打者と反対側のボタンでミートと強振を切り替え。選手、投手交代、履歴や練習設定は一時停止メニューから開けます。投手操作も球場で直接狙い、指を離すと投球。球種は球場内のボタンで選びます。通常・オンライン対戦では同じ球種をダブルタップすると、次の1球だけ全力投球になります。球速と球威が上がり、スタミナ消費は1.75倍です。連続使用すると制球が乱れます。もう一度ダブルタップするか、別の球種を選ぶと解除できます。守備では塁か中継をダブルタップで全力送球。打球が近づいたら「ダイブ」、フェンス際では「ジャンプ」で捕球に挑めます。守備回の自動進行は「守備を自動で進行」から開始。×1 / ×2で表示速度を切り替えられます。打球後の×1 / ×2も引き続き使えます。</p><button class="primary-button" data-action="close">プレイに戻る</button>`,'howto');
 }
 const ACHIEVEMENTS=[
  ['firstHit','◇','はじめの一打','初めてのヒットを記録'],
  ['firstHr','↗','夜を打ち抜け','初めてのホームランを記録'],
  ['firstWin','★','ウイニングナイト','対戦で初勝利'],
  ['distance130','◎','130mクラブ','130m以上の打球を記録'],
  ['derby5','♜','ホームランマシン','ダービーで5本以上を記録'],
  ['grandSlam','✦','グランドスラム','満塁ホームランを記録'],
  ['noHitter','◯','ノーヒットノーラン','3回以上の試合で相手を無安打に抑える'],
  ['perfectGame','◆','完全試合','3回以上の試合で走者を一人も出さない'],
  ['shutout','▦','完封','3回以上の試合で無失点勝利'],
  ['walkoff','☾','サヨナラ','サヨナラ勝ちを決める'],
  ['extraWin','⏱','延長制覇','延長戦で勝利'],
  ['tenRuns','⑩','二桁得点','1試合で10得点以上'],
  ['k10','🌀','奪三振ショー','1試合で10奪三振'],
  ['hr3','💥','ハットトリック','1人の選手が1試合3本塁打'],
  ['hits4','🎯','猛打賞プラス','1人の選手が1試合4安打'],
  ['streak5','🔥','5連勝','対戦で5連勝'],
  ['streak10','🌟','10連勝','対戦で10連勝'],
  ['games50','🏟','常連','対戦を50試合プレイ'],
  ['seasonFirst','🥇','レギュラーシーズン1位','ペナントで通常シーズン1位'],
  ['champion','🏆','チャンピオン','ペナントで優勝'],
  ['onlineWin','🌐','オンライン初勝利','オンライン対戦で勝利']
 ];
 function unlockAchievement(id){
  records.achievements||={};
  if(records.achievements[id])return false;
  records.achievements[id]=new Date().toISOString();
  const a=ACHIEVEMENTS.find(x=>x[0]===id);
  if(a)toast('🏆 実績解除: '+a[2]);
  save();return true;
 }
 function checkAchievements(g){
  if(!g||g.challenge||g.stadiumTry)return;
  if(g.session.hits>0)unlockAchievement('firstHit');
  if(g.session.hr>0)unlockAchievement('firstHr');
  if(g.session.maxDistance>=130)unlockAchievement('distance130');
  if(g.session.grandSlam)unlockAchievement('grandSlam');
  if(g.mode==='derby'&&g.derby){const best=Math.max(0,...g.derby.rounds.flat().map(m=>m.normal[m.entrants.findIndex(e=>e.user)]??0));if(best>=5)unlockAchievement('derby5');}
  if(!g.isFixture)return;
  const won=g.userScore>g.opponentScore;
  if(won)unlockAchievement('firstWin');
  if(won&&g.walkoffWin)unlockAchievement('walkoff');
  if(won&&g.inning>g.totalInnings)unlockAchievement('extraWin');
  if(g.userScore>=10)unlockAchievement('tenRuns');
  if(g.session.ks>=10)unlockAchievement('k10');
  const myIds=new Set([...g.teams[g.userSide].batters,...g.teams[g.userSide].pitchers].map(p=>p.id));
  for(const [id,b] of Object.entries(g.box||{}))if(myIds.has(id)){if((b.hr||0)>=3)unlockAchievement('hr3');if((b.h||0)>=4)unlockAchievement('hits4');}
  if(won&&g.totalInnings>=3){
   const oppHits=g.userSide==='home'?g.awayHits:g.homeHits;
   if(oppHits===0)unlockAchievement('noHitter');
   if(g.opponentScore===0)unlockAchievement('shutout');
   const walksAllowed=Object.entries(g.pitchingStats||{}).filter(([id])=>myIds.has(id)).reduce((s,[,v])=>s+(v.bb||0),0);
   const myErrors=g.userSide==='home'?g.homeErrors:g.awayErrors;
   if(oppHits===0&&g.opponentScore===0&&walksAllowed===0&&myErrors===0)unlockAchievement('perfectGame');
  }
  if((records.bestStreak||0)>=5)unlockAchievement('streak5');
  if((records.bestStreak||0)>=10)unlockAchievement('streak10');
  if(records.games>=50)unlockAchievement('games50');
 }
 function recordModal(section){
   const unlockedMap=records.achievements||{};
   const derived={firstHit:records.hits>0,firstHr:records.hr>0,firstWin:records.wins>0,distance130:records.maxDistance>=130,derby5:records.bestTimedDerby>=5,grandSlam:!!records.grandSlam,games50:records.games>=50,streak5:(records.bestStreak||0)>=5,streak10:(records.bestStreak||0)>=10};
   const achievements=ACHIEVEMENTS.map(([id,icon,title,desc])=>{const ok=!!unlockedMap[id]||!!derived[id];const date=unlockedMap[id]?new Date(unlockedMap[id]).toLocaleDateString('ja-JP'):'';return [ok,icon,title,desc+(date?'（'+date+'）':'')];});
   const achievementTiles=achievements.map(([ok,icon,title,desc])=>`<div class="achievement ${ok?'unlocked':''}"><span>${icon}</span><div><strong>${title}</strong><small>${desc}</small></div><i>${ok?'獲得':'未獲得'}</i></div>`).join('');
   if(section==='trophies'){
    modal(`${modalTitle('','トロフィー')}${achievementTiles}<button class="primary-button" data-action="close">閉じる</button>`,'trophies');
    return;
   }
   modal(`${modalTitle('YOUR BASEBALL STORY','プレイ記録')}<div class="stats-grid">${[[records.maxDistance,'m','最長飛距離'],[records.hr,'本','通算ホームラン'],[records.wins,'勝','対戦勝利数'],[records.bestTimedDerby,'本','ダービー最高記録']].map(([n,u,l])=>`<div class="stat-box"><strong>${n}<small>${u}</small></strong><span>${l}</span></div>`).join('')}</div><span class="eyebrow">ACHIEVEMENTS</span>${achievementTiles}<p class="modal-note">対戦 ${records.games}試合 / ${records.wins}勝 ${records.draws}分 / 通算 ${records.hits}安打<br>プレイを終了すると記録に反映されます。</p><button class="secondary-button" data-action="record-room">通算戦績ダッシュボード（記録室）を見る</button><button class="secondary-button" data-action="totals">選手通算成績（全モード）を見る</button>${records.practicePitches||records.practiceThrown?`<span class="eyebrow">PRACTICE</span><div class="stats-grid">${[[records.practiceHits,'安打','打撃練習 通算安打'],[records.practiceHr,'本','打撃練習 本塁打'],[records.practiceMaxDistance,'m','打撃練習 最長飛距離'],[records.practiceKs,'K','投球練習 奪三振']].map(([n,u,l])=>`<div class="stat-box"><strong>${n}<small>${u}</small></strong><span>${l}</span></div>`).join('')}</div><p class="modal-note">打撃練習 ${records.practicePitches}球 / 投球練習 ${records.practiceThrown}球</p>`:''}<button class="primary-button" data-action="close">閉じる</button>`, 'records');
 }
 function canSimulateWorldRemainder(g){
  return !!g?.worldFixture&&!!g.career?.continuous&&
   (['intro','career-ready','aim','change'].includes(g.phase)||g.phase==='windup'&&!g.pitch?.delivered);
 }
 function canSwitchWorldBatting(g){
  return !!g?.worldFixture&&g.worldFixture===world?.active?.id&&!world.pitching&&g.canSwitchWorldBatting(world.player.id);
 }
 function pause(){if(game?.stadiumTry){if(stadiumTrial?.done)return;game.paused=true;modal(`${modalTitle('','1打席試遊',false)}<p class="modal-note">通常の試合データは変わりません。</p><button class="primary-button" data-action="close">試遊を続ける</button><button class="secondary-button" data-action="stadium-trial-retry">最初から</button><button class="secondary-button" data-action="stadium-trial-back">編集に戻る</button>`,'stadium-trial-pause');return;}if(derbyWatch){endDerbyWatch();return;}if(game?.onlineDerby&&!onlineDerbyMyTurn()){if(!online?.ended)toast('相手の打撃を観戦中です');return;}if(review.playback){if(onlineMatchActive())onlineSkipReplay();else stopReplay();return;}if(onlineMatchActive()&&!onlineOwnsMenu()){onlineRequestMenu('pause');return;}if(game?.phase==='career-pregame'){navPop=true;careerDashboard();navPop=false;return;}if(!game||['ended','derby-break'].includes(game.phase))return;game.paused=true;try{checkpoint();}catch{}modal(`${modalTitle('TIME OUT','ひと休み。',false)}<div class="match-summary"><span>${game.derby?game.derby.label:`${game.inning}回${game.half==='top'?'表':'裏'} / ${game.loadedStart?'毎回2アウト満塁':game.totalInnings+'回制'}`}</span><span>${game.derby?game.derby.turnHR+' 本':`${game.teams.away.short} ${game.awayScore} - ${game.homeScore} ${game.teams.home.short}`}</span></div><button class="primary-button" data-action="close">プレイを再開</button>${canSwitchWorldBatting(game)?'<button class="secondary-button" data-action="world-batting-only">自分の打席だけに切り替え</button>':''}${canSimulateWorldRemainder(game)?'<button class="secondary-button" data-action="world-finish-auto">残りを自動進行</button>':''}${game.pennantPlan?.live&&!game.batFinished&&['aim','windup'].includes(game.phase)?'<button class="secondary-button" data-action="pen-delegate">この打席だけ任せる</button>':''}${game.isFixture&&!game.realBoard&&!game.onlineGame&&!game.umpireMode&&!game.career&&!game.worldFixture&&!game.apbcFixtureId?(game.fastForward||game.spectate?'<button class="secondary-button" data-action="auto-off">自動進行を止めて操作に戻る</button>':'<button class="secondary-button" data-action="fast-forward">残りを自動で高速進行</button>'):''}<button class="secondary-button" data-action="settings">試合中設定</button><button class="secondary-button" data-action="howto">遊び方</button>${game.isFixture&&!game.realBoard&&!game.umpireMode?'<button class="secondary-button" data-action="bench">選手交代・ベンチ</button>':''}<button class="secondary-button" data-action="roster">選手・打順</button><button class="secondary-button" data-action="history">投球履歴・成績</button>${game.inMatch&&!game.realBoard&&!game.umpireMode?'<button class="secondary-button" data-action="tactics">守備の作戦</button>':''}${['practice','pitching'].includes(game.mode)?'<button class="secondary-button" data-action="practice-options">練習設定</button>':''}<button class="secondary-button" data-action="leave">${game.campaign?'保存してホームへ':game.career||game.worldFixture?'保存してキャリアへ':game.apbcFixtureId?'保存して大会へ':game.mode==='pennant'?'保存してペナントへ': ['practice','pitching'].includes(game.mode)?'練習を終えて結果を見る':'中断してホームへ'}</button>${game.campaign||game.onlineGame||game.mode==='pennant'||game.apbcFixtureId||game.career||game.worldFixture?'':'<button class="secondary-button danger-button" data-action="restart">最初からやり直す</button>'}`,'pause');}
 function umpireSetup(){
  modal(`${modalTitle('UMPIRE MODE','審判モード')}<div class="umpire-howto"><p>両チーム自動の試合を、主審として裁くモードです。あなたの判定が、そのままコールとして試合に反映されます。</p><ul><li>見送られた投球ごとに、ボール／ストライクを判定します。</li><li>投球中はストライクゾーンが表示されません。ボールの行方だけを目で追って判定してください。</li><li>判定後にゾーンと実際の通過位置が表示され、答え合わせができます。</li><li>接戦の塁プレーでは、セーフ／アウトの判定も求められます。</li></ul><table class="umpire-points"><caption>得点（正解したときだけ入ります）</caption><tbody><tr><th>投球判定</th><td>ゾーンの縁から1インチ以内の際どい球：50点／2インチ以内：35点／3インチ以内：25点／5インチ以内：15点／それ以外：10点</td></tr><tr><th>塁上判定</th><td>セーフ／アウト正解で30点</td></tr></tbody></table><p class="modal-note">試合の長さは対戦設定のイニング数（現在 ${settings.innings} イニング）、対戦カードと球場も対戦設定に準じます。</p></div><button class="primary-button" data-action="umpire-start">審判として開始</button><button class="secondary-button" data-action="close">戻る</button>`,'umpire-setup');
 }
 function setupTimeAttack(){
  const best=NightTimeAttack.loadBest(),kind=settings.taKind==='pitch'?'pitch':'bat',secs=NightTimeAttack.DURATIONS.includes(settings.taSeconds)?settings.taSeconds:90;
  const own=NightTeams.get(settings.matchTeam),opp=NightTeams.get(settings.matchOpponent),park=NightPlayers.parks.find(p=>p.id===settings.park);
  modal(`${modalTitle('TIME ATTACK','タイムアタック')}<p class="modal-note">制限時間のあいだ同じ役割が続く短時間モードです。3アウトでも時間内は次のセットが始まります。球団・球場は対戦設定を使います（${own?own.short:''} vs ${opp?opp.short:''} / ${park?park.name:''}）。</p><div class="setup-section"><label>種別</label><div class="segmented">${[['bat','攻撃編','時間内に何点取れるか'],['pitch','守備編','時間内に何アウト取れるか']].map(([v,l,d])=>`<button data-ta-kind="${v}" class="${kind===v?'active':''}" aria-pressed="${kind===v}">${l}<small>${d}</small></button>`).join('')}</div></div><div class="setup-section"><label>制限時間</label><div class="segmented">${NightTimeAttack.DURATIONS.map(n=>`<button data-ta-seconds="${n}" class="${secs===n?'active':''}" aria-pressed="${secs===n}">${n}秒</button>`).join('')}</div></div><div class="derby-record"><span>攻撃編ベスト <b>${best.bat} 点</b></span><span>守備編ベスト <b>${best.pitch} アウト</b></span></div><button class="primary-button" data-action="ta-start">スタート</button><button class="secondary-button" data-action="close">戻る</button>`,'timeattack-setup');
 }
 function updateTimeAttackClock(g){
  const clock=$('ta-clock');if(!clock||!g.timeAttack)return;
  const seconds=Math.ceil(g.timeAttack.remaining/1000);clock.textContent=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
 }
 function finishTimeAttackResult(g){
  const r=g.timeAttack.result||{kind:g.timeAttack.kind,runs:0,hits:0,hr:0,outs:0,allowed:0,ks:0,halves:0};
  const rec=NightTimeAttack.recordBest(r.kind,NightTimeAttack.scoreOf(r));
  commit(g);checkAchievements(g);$('swing').disabled=true;
  const stats=r.kind==='bat'?[[r.runs,'得点'],[r.hits,'安打'],[r.hr,'本塁打']]:[[r.outs,'アウト'],[r.ks,'奪三振'],[r.allowed,'失点']];
  modal(`${modalTitle('TIME UP','タイムアタック結果',false)}<div class="result-stats">${stats.map(([n,l])=>`<div><strong>${n}</strong><span>${l}</span></div>`).join('')}</div>${rec.updated?'<div class="new-best">ベストスコア更新！</div>':''}<p class="modal-note">${r.kind==='bat'?'攻撃編':'守備編'} ベスト: ${r.kind==='bat'?rec.best.bat+' 点':rec.best.pitch+' アウト'}（制限時間 ${g.timeAttack.seconds} 秒 / ${r.halves+1} セット）</p><button class="primary-button" data-action="ta-restart">もう一度挑戦</button><button class="secondary-button" data-action="timeattack">設定を変える</button><button class="secondary-button" data-action="home">ホームへ戻る</button>`,'result');
 }
 function survivalSetup(){
  const best=NightSurvival.loadBest(),run=NightSurvival.loadRun();
  const own=NightTeams.get(settings.matchTeam),park=NightPlayers.parks.find(p=>p.id===settings.park);
  if(run&&run.status==='active'){
   const opp=NightTeams.get(run.opponentId),stage=NightSurvival.stageForWins(run.wins);
   const tiredP=Object.keys(run.fatiguePitchers).length,tiredB=Object.keys(run.fatigueBatters).length;
   modal(`${modalTitle('SURVIVAL LADDER','勝ち抜きサバイバル')}<p class="modal-note">現在 <b>${run.wins} 連勝中</b>（ステージ ${stage.stage} / 相手補正 ${stage.boost>0?'+':''}${stage.boost}）。次の相手は ${opp?opp.name:run.opponentId} です。疲労の持ち越し: 投手 ${tiredP} 名 / 野手 ${tiredB} 名。負けるか引き分け（引き分けは敗北扱い）で終了します。</p><div class="derby-record"><span>ベスト記録 <b>${best} 連勝</b></span></div><button class="primary-button" data-action="survival-next">次の試合へ（${run.wins+1} 戦目）</button><button class="secondary-button" data-action="survival-new">最初からやり直す</button><button class="secondary-button" data-action="close">戻る</button>`,'survival-setup');
   return;
  }
  modal(`${modalTitle('SURVIVAL LADDER','勝ち抜きサバイバル')}<p class="modal-note">連勝を重ねるほど相手が段階的に強くなるエンドレスモードです。自球団は対戦設定の球団（${own?own.name:''}）、球場は ${park?park.name:''} を使います。相手はランダムで、勝つと次の相手へ進みます。投手のスタミナ消耗と選手の疲労は次試合へ持ち越され、試合間に少しだけ回復します。負けるか引き分け（引き分けは敗北扱い）で終了です。進行は自動で保存されます。</p><div class="derby-record"><span>ベスト記録 <b>${best} 連勝</b></span></div><button class="primary-button" data-action="survival-new">サバイバル開始</button><button class="secondary-button" data-action="close">戻る</button>`,'survival-setup');
 }
 function startSurvivalRun(){
  const pool=(NightTeams.matchTeams||NightTeams.all).map(c=>c.id);
  const run=NightSurvival.createRun(settings.matchTeam,pool);
  if(!run){toast('相手球団を決められませんでした');return;}
  NightSurvival.saveRun(run);
  pendingSurvival=true;save();start('match');
 }
 function finishSurvivalResult(g){
  const run=NightSurvival.loadRun();
  commit(g);checkAchievements(g);$('swing').disabled=true;
  if(!run||run.status!=='active'){modal(`${modalTitle('SURVIVAL','勝ち抜きサバイバル結果',false)}<p class="modal-note">進行中の記録が見つかりませんでした。ベスト記録は ${NightSurvival.loadBest()} 連勝です。</p><button class="primary-button" data-action="home">ホームへ戻る</button>`,'result');return;}
  const usage={pitchers:{},batters:{}};
  const userClub=g.teams[g.userSide];
  for(const pl of userClub.pitchers){const rec=g.pitchingStats[pl.id];if(rec&&rec.pitches)usage.pitchers[pl.id]=rec.pitches;}
  for(const pl of userClub.batters){const rec=g.box[pl.id];if(rec&&rec.pa)usage.batters[pl.id]=rec.pa;}
  const won=g.userScore>g.opponentScore,draw=g.homeScore===g.awayScore;
  const res=NightSurvival.recordResult(run,{won,draw,usage,poolIds:(NightTeams.matchTeams||NightTeams.all).map(c=>c.id)});
  const score=`${g.teams.away.short} ${g.awayScore} - ${g.homeScore} ${g.teams.home.short}`;
  if(res&&!res.ended){
   const next=NightTeams.get(res.state.opponentId),stage=NightSurvival.stageForWins(res.state.wins);
   modal(`${modalTitle('SURVIVAL WIN','勝ち抜きサバイバル',false)}<div class="result-stats"><div><strong>${res.state.wins}</strong><span>連勝</span></div><div><strong>${stage.stage}</strong><span>次のステージ</span></div><div><strong>${stage.boost>0?'+':''}${stage.boost}</strong><span>次の相手補正</span></div></div><p class="modal-note">${score} で勝利。次の相手は ${next?next.name:res.state.opponentId}。疲労は少し回復して持ち越されます。ベスト記録 ${res.best} 連勝。</p><button class="primary-button" data-action="survival-next">次の試合へ</button><button class="secondary-button" data-action="home">中断してホームへ（進行は保存済み）</button>`,'result');
  }else{
   modal(`${modalTitle('SURVIVAL END','勝ち抜きサバイバル終了',false)}<div class="result-stats"><div><strong>${run.wins}</strong><span>連勝で終了</span></div><div><strong>${res?res.best:run.wins}</strong><span>ベスト記録</span></div></div>${res&&res.bestUpdated?'<div class="new-best">ベスト記録更新！</div>':''}<p class="modal-note">${score}（${draw?'引き分けは敗北扱いです':'敗戦'}）。おつかれさまでした。</p><button class="primary-button" data-action="survival">もう一度挑戦</button><button class="secondary-button" data-action="home">ホームへ戻る</button>`,'result');
  }
 }
 function conquestSetup(){
 const C=NightConquest,clubs=NightTeams.matchTeams;
 if(!conquestUser||!clubs.some(c=>c.id===conquestUser))conquestUser=settings.matchTeam;
 let progress=NightConquest.loadProgress(conquestUser);
 if(!progress){progress=C.createProgress(conquestUser);C.saveProgress(progress);}
 const own=clubs.find(c=>c.id===conquestUser),sum=C.summarize(progress,clubs);
 const beaten=new Set(progress.defeated);
 const groups=C.LEAGUES.map(l=>{
  const list=clubs.filter(c=>c.id!==conquestUser&&C.leagueOf(c)===l.id);
  const row=sum.byLeague.find(r=>r.id===l.id);
  return `<h3 class="arcade-section-title">${l.label} ${row.done}/${row.total}</h3><div class="draft-roster">${list.map(c=>beaten.has(c.id)?`<span>🏆 ${c.short} 制覇</span>`:`<button data-conquest-opp="${c.id}" class="draft-candidate"><b>${c.short}</b><small>${c.name} と対戦</small></button>`).join('')}</div>`;
 }).join('');
 modal(`${modalTitle('ALL-LEAGUES CONQUEST','全球団制覇チャレンジ')}<p class="modal-note">自球団を1つ選び、残り29球団を好きな順番で倒していく長期チャレンジです。勝った相手には制覇マークが付き、負けても進行は消えません（何度でも再挑戦できます）。対戦は通常対戦フロー（対戦設定のイニング数・球場）で行います。進行は自球団ごとに自動保存されます。</p>${sum.complete?'<div class="champion-banner"><span>ALL-LEAGUES CONQUEST</span><strong>🏆 全球団制覇達成！</strong><p>'+(own?own.name:conquestUser)+' で全29球団を制覇しました。おめでとうございます！</p></div>':`<div class="derby-record"><span>制覇 <b>${sum.done} / ${sum.total}</b> 球団</span><span>${sum.byLeague.map(r=>`${r.label} ${r.done}/${r.total}`).join(' ・ ')}</span></div>`}<div class="setup-section"><label>自球団（選ぶとその球団の進行を表示）</label><div class="draft-roster">${clubs.map(c=>`<button data-conquest-user="${c.id}" class="draft-candidate ${c.id===conquestUser?'selected':''}"><b>${c.short}</b></button>`).join('')}</div></div>${groups}<button class="secondary-button" data-action="conquest-reset">この球団の進行をリセット</button><button class="secondary-button" data-action="close">戻る</button>`,'conquest-setup');
}
function startConquestMatch(opponentId){
 const C=NightConquest,clubs=NightTeams.matchTeams;
 if(!conquestUser||!clubs.some(c=>c.id===conquestUser))conquestUser=settings.matchTeam;
 if(!clubs.some(c=>c.id===opponentId)||opponentId===conquestUser){toast('対戦相手を選んでください');return;}
 let progress=C.loadProgress(conquestUser);
 if(!progress){progress=C.createProgress(conquestUser);C.saveProgress(progress);}
 if(progress.defeated.includes(opponentId)){toast('その球団は制覇済みです');conquestSetup();return;}
 settings.matchTeam=conquestUser;settings.matchOpponent=opponentId;
 conquestCtx={userTeamId:conquestUser,opponentId};
 pendingConquest=true;save();start('match');
}
function finishConquestResult(g){
 const C=NightConquest,ctx=g.conquest,clubs=NightTeams.matchTeams;
 commit(g);checkAchievements(g);$('swing').disabled=true;
 const score=`${g.teams.away.short} ${g.awayScore} - ${g.homeScore} ${g.teams.home.short}`;
 let progress=C.loadProgress(ctx.userTeamId);
 if(!progress){progress=C.createProgress(ctx.userTeamId);}
 const won=g.userScore>g.opponentScore,draw=g.homeScore===g.awayScore;
 const res=NightConquest.recordResult(progress,{opponentId:ctx.opponentId,won,draw},clubs);
 const opp=clubs.find(c=>c.id===ctx.opponentId);
 if(res&&res.completedNow){
  sound('win');
  modal(`${modalTitle('CONQUEST COMPLETE','🏆 全球団制覇達成！',false)}<div class="result-stats"><div><strong>${res.done}</strong><span>制覇球団</span></div><div><strong>${res.total}</strong><span>全相手</span></div></div><p class="modal-note">${score} で ${opp?opp.name:ctx.opponentId} を倒し、全29球団の制覇が完了しました。おめでとうございます！</p><button class="primary-button" data-action="conquest">制覇一覧を見る</button><button class="secondary-button" data-action="home">ホームへ戻る</button>`,'result');
 }else if(res&&res.conqueredNow){
  sound('win');
  modal(`${modalTitle('CONQUERED','制覇！',false)}<div class="result-stats"><div><strong>${res.done}</strong><span>制覇球団</span></div><div><strong>${res.remaining}</strong><span>残り</span></div></div><p class="modal-note">${score} で勝利し、${opp?opp.name:ctx.opponentId} に制覇マークが付きました（${res.byLeague.map(r=>`${r.label} ${r.done}/${r.total}`).join(' ・ ')}）。</p><button class="primary-button" data-action="conquest">制覇一覧へ（次の相手を選ぶ）</button><button class="secondary-button" data-action="home">中断してホームへ（進行は保存済み）</button>`,'result');
 }else{
  modal(`${modalTitle('NO CONQUEST','制覇ならず',false)}<div class="result-stats"><div><strong>${res?res.done:progress.defeated.length}</strong><span>制覇球団</span></div></div><p class="modal-note">${score}（${draw?'引き分けでは制覇になりません':'敗戦'}）。制覇状況は消えていません。同じ相手に何度でも再挑戦できます。</p><button class="primary-button" data-conquest-opp="${ctx.opponentId}">同じ相手に再挑戦</button><button class="secondary-button" data-action="conquest">制覇一覧へ</button><button class="secondary-button" data-action="home">ホームへ戻る</button>`,'result');
 }
}
function draftSetup(){
 const own=NightTeams.get(settings.matchTeam),opp=NightTeams.get(settings.matchOpponent),park=NightPlayers.parks.find(p=>p.id===settings.park);
 modal(`${modalTitle('DRAFT BATTLE','ドラフト対決')}<p class="modal-note">全30球団（CPBL / NPB / KBO）の全選手プールから、あなたとCPUが交互に指名してチームを編成し、そのまま対戦する短期モードです。指名は蛇行方式（1巡目はあなた→CPU、2巡目はCPU→あなた…）で全${NightDraftBattle.ROUNDS}巡・各${NightDraftBattle.PICKS_PER_SIDE}名（スタメン野手9＋控え3＋投手5）。編成はこのモード専用で、保存済みオーダーには影響しません。自チームの看板は対戦設定の球団（${own?own.name:''}）、CPUは ${opp?opp.name:''}、球場は ${park?park.name:''} を使います。</p><button class="primary-button" data-action="draft-start">ドラフト開始</button><button class="secondary-button" data-action="close">戻る</button>`,'draft-setup');
}
function startDraftBattle(){
 draftOrigin=new Map();
 for(const c of NightTeams.matchTeams)for(const p of [...c.batters,...c.pitchers])draftOrigin.set(p.id,c.short);
 draftState=NightDraftBattle.createDraft(NightTeams.matchTeams,(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0);
 draftFilter='ALL';
 draftRender();
}
function draftRosterHtml(side,label){
 const D=NightDraftBattle,st=draftState,s=st.sides[side],g=D.guideFor(st,side);
 const posOf=new Map(Object.entries(g.fielding).map(([pos,id])=>[id,pos]));
 const rows=s.batters.map(p=>`<span>${posOf.get(p.id)||'控'} ${p.name}</span>`).join('')+s.pitchers.map(p=>`<span>投 ${p.name}</span>`).join('');
 return `<div class="setup-section"><label>${label}（${s.batters.length+s.pitchers.length}/${D.PICKS_PER_SIDE}名）</label><div class="draft-roster">${rows||'<span>まだ指名なし</span>'}</div></div>`;
}
function draftRender(){
 const D=NightDraftBattle,st=draftState;
 if(!st){draftSetup();return;}
 while(D.currentSide(st)==='cpu'){if(!D.cpuPick(st))break;}
 if(D.isComplete(st)){draftCompleteRender();return;}
 const guide=D.guideFor(st,'user');
 const round=Math.floor(st.picks.length/2)+1;
 const seq=D.pickSequence(),nextSides=seq.slice(st.picks.length,st.picks.length+4).map(s=>s==='user'?'あなた':'CPU').join(' → ');
 const avail=D.available(st);
 let cands;
 if(draftFilter==='P')cands=avail.pitchers.map(p=>({p,score:D.scoreCandidate(st,'user',p,()=>0.5)}));
 else if(draftFilter==='ALL')cands=[...avail.batters,...avail.pitchers].map(p=>({p,score:D.scoreCandidate(st,'user',p,()=>0.5)}));
 else cands=avail.batters.filter(p=>D.eligible(p,draftFilter)).map(p=>({p,score:D.scoreCandidate(st,'user',p,()=>0.5)}));
 cands=cands.filter(c=>c.score!==null).sort((a,b)=>b.score-a.score).slice(0,30);
 const filters=['ALL',...D.FIELD_POSITIONS,'P'];
 const candHtml=cands.map(({p})=>`<button data-draft-pick="${p.id}" class="draft-candidate"><b>${p.pos} ${p.name}</b><small>${draftOrigin.get(p.id)||''} · ${p.pos==='P'?`球速${p.velocity} 制球${p.control} スタ${p.stamina}`:`ミート${p.contact} パワー${p.power} 走${p.run} 守${p.field}`}</small></button>`).join('');
 modal(`${modalTitle('DRAFT BATTLE',`ドラフト対決 第${round}巡目`)}<p class="modal-note">あなたの指名です（指名順: ${nextSides}…／蛇行方式）。<br>ガイド: 不足ポジション <b>${guide.positionsNeeded.length?guide.positionsNeeded.join('・'):'なし'}</b> ／ 投手あと <b>${guide.pitchersNeeded}</b> 名 ／ 野手あと <b>${guide.battersNeeded}</b> 名（控え含む）。不足ポジションが埋まらなくなる指名は選べません。</p><div class="segmented draft-filters">${filters.map(f=>`<button data-draft-filter="${f}" class="${draftFilter===f?'active':''}" aria-pressed="${draftFilter===f}">${f==='ALL'?'全員':f==='P'?'投手':f}</button>`).join('')}</div><div class="draft-candidates">${candHtml||'<p class="modal-note">候補がいません。フィルターを変えてください。</p>'}</div>${draftRosterHtml('user','あなたの編成')}${draftRosterHtml('cpu','CPUの編成')}<button class="secondary-button" data-action="draft-auto">自動補完して完了する</button><button class="secondary-button" data-action="draft-quit">ドラフトをやめる</button>`,'draft-battle');
}
function draftCompleteRender(){
 const D=NightDraftBattle,st=draftState;
 modal(`${modalTitle('DRAFT COMPLETE','ドラフト完了')}<p class="modal-note">両チームの編成がそろいました。このまま通常対戦（対戦設定のイニング数・球場）で試合を始めます。編成はこの試合専用で、保存済みオーダーには影響しません。</p>${draftRosterHtml('user','あなたの編成')}${draftRosterHtml('cpu','CPUの編成')}<button class="primary-button" data-action="draft-finish">試合開始</button><button class="secondary-button" data-action="draft-quit">やめる</button>`,'draft-battle');
}
 const varietySaveKey='nightball.varietyMatch';
 let varietyPrefs={own:settings.matchTeam,opp:settings.matchOpponent,park:settings.park,innings:3,home:true,local:false,deck2:[],preset:'standard',config:NightVariety.config()};
 try{const x=JSON.parse(localStorage.getItem('nightball.varietyPrefs')||'null');if(x)varietyPrefs={...varietyPrefs,...x,preset:x.preset||'custom',config:x.preset==='standard'?NightVariety.preset('standard'):NightVariety.config(x.config)};}catch{}
 let varietyParam=null,varietyExpanded=null,varietyPage='hub',varietyDeckSide=1,varietyFxKey=null,varietyDealKey=null,varietyPending=null,varietyRequestId=0;
 const varModeLabels={full:'全カード各1枚',select:'デッキ選択',random:'ランダム配布',draw:'イニングドロー',roulette:'イニングルーレット',chaos:'ランダム強制発動',free:'無制限'};
 const varCard=id=>NightVariety.cards.find(c=>c.id===id);
 const varOpt=(values,value)=>values.map(([v,l])=>'<option value="'+uiEscape(String(v))+'" '+(String(v)===String(value)?'selected':'')+'>'+uiEscape(String(l))+'</option>').join('');
 const varCardHTML=(c,attributes='',state='',mark='',cfg=varietyPrefs.config)=>`<button type="button" class="var-card ${state}" data-rarity="${['bow','rewind','solo'].includes(c.id)?'SP':['four','super','loaded','all'].includes(c.id)?'R':'N'}" data-type="${c.type}" data-card="${c.id}" ${attributes}><small><span>${c.type}</span><span>${['bow','rewind','solo'].includes(c.id)?'SP':String(NightVariety.ids.indexOf(c.id)+1).padStart(2,'0')}</span></small>${NightVarietyArt.art(c.id)}<b>${c.name}</b><span>${c.desc}</span><small class="var-card-timing">${NightVariety.timing(c.id,cfg)}<br>${NightVariety.duration(c.id,cfg)}</small>${mark?'<em>'+mark+'</em>':''}</button>`;
 const varPresetLabels={standard:'カードバトル',strategy:'デッキ戦略',roulette:'ルーレット',party:'パーティー',chaos:'大乱闘バラエティ',free:'フリーバトル',custom:'カスタム'};
 function varietyRuleControls(c,guest=false){
  const choose=(key,title,values)=>`<label>${title}<select data-var-config="${key}" ${guest?'disabled':''}>${varOpt(values,c[key])}</select></label>`;
  const toggle=(key,label)=>`<label class="var-toggle"><input type="checkbox" data-var-config="${key}" ${c[key]?'checked':''} ${guest?'disabled':''}>${label}</label>`;
  return `<section class="var-section"><h3>ルールプリセット</h3>${guest?'':`<div class="var-presets">${Object.entries(varPresetLabels).filter(([id])=>id!=='custom').map(([id,l])=>`<button data-var-preset="${id}" class="${varietyPrefs.preset===id?'selected':''}">${l}</button>`).join('')}</div>`}<div class="var-controls">${choose('mode','使用方式',Object.entries(varModeLabels))}${c.mode==='full'?'<div class="var-rule-summary"><b>全種類を各1枚・1試合1回</b><small>半回の使用枚数・カード併用は無制限</small></div>':choose('hand','初期手札',[[3,'3枚'],[5,'5枚'],[7,'7枚'],[12,'12枚']])+choose('limit','半回ごとの使用上限',[[1,'1枚'],[2,'2枚'],[3,'3枚'],[99,'無制限']])}${c.mode==='draw'?choose('drawCount','イニング補充',[[0,'なし'],[1,'1枚'],[2,'2枚'],[3,'3枚']]):''}${['chaos','roulette'].includes(c.mode)?choose('chance','強制発動確率',[[0,'0%'],[20,'20%'],[35,'35%'],[55,'55%'],[75,'75%'],[100,'100%']])+(c.mode==='chaos'?choose('trigger','抽選タイミング',[['half','攻守開始時'],['all','攻守開始・プレー直後']]):''):''}${choose('bowRule','延長システム',[['common','共通機能'],['card','カード所持時'],['unlimited','回数制限なし']])}</div>${c.mode==='full'?'':toggle('duplicate','同じカードの複数所持')+toggle('combo','カードの組み合わせ')}${toggle('nominate','おかわり：同じ半回でアウトになった打者も指名可能')}${toggle('bow','土下座システムを有効化')}</section>`;
 }
 function varietyCardRules(c,guest=false){return `<section class="var-section"><h3>カード別設定</h3><p class="modal-note">各カードの使用可否・抽選の重み・回数などを設定します。重み0は抽選対象外です。</p><div class="var-rule-list">${NightVariety.cards.map(ca=>{const r=c.rules[ca.id],m=NightVariety.meta[ca.id],attr=key=>`data-var-card-rule="${ca.id}:${key}" ${guest?'disabled':''}`,choose=(k,label,opts)=>`<label>${label}<select ${attr(k)}>${varOpt(opts,r[k])}</select></label>`,toggle=(k,label)=>`<label class="var-toggle"><input type="checkbox" ${attr(k)} ${r[k]?'checked':''}>${label}</label>`;return `<details class="var-rule"><summary>${NightVarietyArt.art(ca.id)}<span><b>${ca.name}</b><small>${NightVariety.summary(ca.id,c)}</small></span><em>${c.enabled.includes(ca.id)?'ON':'OFF'}</em></summary><div class="var-rule-body"><button class="pf-secondary" data-var-enable="${ca.id}" ${guest?'disabled':''}>${c.enabled.includes(ca.id)?'カードを無効にする':'カードを有効にする'}</button><div class="var-controls">${choose('weight','抽選の重み',Array.from({length:11},(_,i)=>[i,i]))}${c.mode==='full'?'<label>1試合の上限<strong>1回（固定）</strong></label>':choose('max','1試合の上限',[[1,'1回'],[2,'2回'],[3,'3回'],[5,'5回'],[99,'無制限']])}${m.timed?choose('duration','効果時間',[['half','半回'],['plate','1打席']]):''}${m.both?choose('side','発動できる場面',[['any','攻守両方'],['attack','攻撃のみ'],['defense','守備のみ']]):''}</div>${c.mode==='full'?'':toggle('combo','他カードと併用できる')}${toggle('auto','ランダム強制発動の対象')}</div></details>`}).join('')}</div></section>`;}
 function varietyDeckHTML(c,guest=false){if(c.mode==='full')return `<section class="var-section"><h3>全カード各1枚（編集不要）</h3><p class="modal-note">両チームが同じカードを1枚ずつ持ちます。個別デッキを作るにはデッキ選択に変更してください。</p><div class="var-grid">${NightVariety.cards.filter(ca=>c.enabled.includes(ca.id)&&(ca.id!=='bow'||c.bow&&c.bowRule==='card')).map(ca=>varCardHTML(ca,'data-var-info="'+ca.id+'"','','',c)).join('')}</div></section>`;const deck=guest?online?.guestVarietyDeck||[]:varietyDeckSide===2&&!online?varietyPrefs.deck2||[]:c.deck;return `<section class="var-section"><h3>持ち込みデッキ <b class="var-counter">${deck.length} / ${c.hand}</b></h3><p class="modal-note">カードを選択して追加・解除。不足分は抽選で補充します。</p><div class="var-deck-slots">${Array.from({length:c.hand},(_,i)=>deck[i]?`<button data-var-remove="${i}" title="取り除く">${NightVarietyArt.art(deck[i])}<small>×</small></button>`:'<span>＋</span>').join('')}</div><div class="var-grid">${NightVariety.cards.filter(ca=>c.enabled.includes(ca.id)&&(ca.id!=='bow'||c.bow&&c.bowRule==='card')).map(ca=>varCardHTML(ca,'data-var-deck="'+ca.id+'"',deck.includes(ca.id)?'selected':'',deck.includes(ca.id)?'×'+deck.filter(x=>x===ca.id).length:'')).join('')}</div></section>`;}
 function varietyConfigHTML(c,guest=false){return `<details class="var-lobby-settings"><summary>カードルール・詳細設定　${varModeLabels[c.mode]}</summary>${varietyRuleControls(c,guest)}${varietyCardRules(c,guest)}</details>${c.mode==='select'?varietyDeckHTML(c,guest):''}`;}
 function saveVarietyPrefs(){varietyPrefs.config=NightVariety.config(varietyPrefs.config);varietyPrefs.deck2=NightVariety.config({...varietyPrefs.config,deck:varietyPrefs.deck2}).deck;try{localStorage.setItem('nightball.varietyPrefs',JSON.stringify(varietyPrefs));}catch{}}
 function varietySetup(page='hub'){
  if(varietyPage!==page&&document.querySelector('.pf-body'))document.querySelector('.pf-body').scrollTop=0;varietyPage=page;
  const c=varietyPrefs.config,clubs=onlineClubs(),ids=clubs.map(c=>c.id);if(!ids.includes(varietyPrefs.own))varietyPrefs.own=ids[0];if(!ids.includes(varietyPrefs.opp)||varietyPrefs.opp===varietyPrefs.own)varietyPrefs.opp=ids.find(id=>id!==varietyPrefs.own);
  let resume=false;try{resume=!!JSON.parse(localStorage.getItem(varietySaveKey)||'null')?.state?.variety;}catch{}
  const btn=(a,title,sub,art)=>`<button class="var-hub-link" data-action="${a}">${NightVarietyArt.art(art)}<span><b>${title}</b><small>${sub}</small></span><i>›</i></button>`;
  const back='variety-hub';
  if(page==='hub'){pfScreen('バラエティベースボール',`<div class="var-hero"><div><small>NIGHTBALL / CARD BATTLE</small><strong>VARIETY<br>BASEBALL</strong><p>切り札一枚で試合が変わる。</p></div><div class="var-hero-stack">${NightVarietyArt.art('loaded')}${NightVarietyArt.art('rewind')}${NightVarietyArt.art('super')}</div></div><div class="var-playstyles">${[['standard','CARD BATTLE','カードバトル','全12種を各1枚・併用自由','loaded'],['roulette','ROULETTE','ルーレット','攻守開始時に抽選','rewind'],['chaos','CHAOS','大乱闘','カードが次々に発動','solo']].map(([id,en,title,sub,art])=>`<button data-var-preset="${id}" class="${varietyPrefs.preset===id?'selected':''}">${NightVarietyArt.art(art)}<small>${en}</small><b>${title}</b><span>${sub}</span></button>`).join('')}</div><div class="var-summary"><span>${varPresetLabels[varietyPrefs.preset]||'カスタム'}</span><b>${varModeLabels[c.mode]} · ${c.mode==='full'?c.enabled.filter(id=>id!=='bow'||c.bow&&c.bowRule==='card').length:c.hand}枚</b></div><div class="var-menu-grid">${btn('variety-cpu','CPU対戦','ひとりでカードバトル','straight')}${btn('variety-local','2人交代対戦','同じ端末で交互にプレー','repeat')}${btn('variety-online','オンライン対戦','招待コードで対戦','reverse')}${btn('variety-cup','トーナメント','8チーム勝ち抜き','four')}${btn('variety-deck','デッキ編成','手札を選ぶ','super')}${btn('variety-rules','ルール設定','プリセット・個別設定','all')}${btn('variety-catalog','カード図鑑','全12種の効果と演出','rewind')}</div>`,'variety',resume?'<button class="pf-primary pf-wide" data-action="variety-resume">中断試合を再開</button>':'','close');return;}
  if(page==='rules'){pfScreen('ルール設定',varietyRuleControls(c)+varietyCardRules(c),'variety','<button class="pf-primary pf-wide" data-action="variety-hub">設定を保存</button>',back);return;}
  if(page==='deck'){pfScreen('デッキ編成',`<div class="var-summary"><b>${varModeLabels[c.mode]}</b>${c.mode!=='select'?'<button data-action="variety-select-mode">デッキ選択に変更</button>':''}</div><div class="var-presets"><button data-var-deck-side="1" class="${varietyDeckSide===1?'selected':''}">PLAYER 1</button><button data-var-deck-side="2" class="${varietyDeckSide===2?'selected':''}">PLAYER 2</button></div>${varietyDeckHTML(c)}`,'variety','<button class="pf-primary pf-wide" data-action="variety-hub">デッキを保存</button>',back);return;}
  if(page==='catalog'){pfScreen('カード図鑑',`<div class="var-grid var-catalog">${NightVariety.cards.map(ca=>varCardHTML(ca,'data-var-info="'+ca.id+'"')).join('')}</div>`,'variety','',back);return;}
  const options=clubs.map(c=>[c.id,c.name]),team=(k,l)=>`<label class="var-team"><span>${clubBadge(varietyPrefs[k])}</span><b>${l}</b><select data-var-pref="${k}" class="var-select">${varOpt(options,varietyPrefs[k])}</select></label>`;
  pfScreen(varietyPrefs.local?'2人交代対戦':'CPU対戦',`<div class="var-matchup">${team('own',varietyPrefs.local?'PLAYER 1':'自チーム')}<b>VS</b>${team('opp',varietyPrefs.local?'PLAYER 2':'相手チーム')}</div><section class="var-section"><h3>対戦条件</h3><div class="var-controls"><label>球場<select data-var-pref="park" class="var-select">${varOpt(NightPlayers.parks.map(p=>[p.id,p.name]),varietyPrefs.park)}</select></label><label>イニング<select data-var-pref="innings" class="var-select">${varOpt(MATCH_INNINGS.map(n=>[n,n+'回']),varietyPrefs.innings)}</select></label><label>攻撃順<select data-var-pref="home" class="var-select">${varOpt([['true','後攻'],['false','先攻']],varietyPrefs.home)}</select></label></div></section>${varietyPrefs.local?'':cpuDifficultyHTML()}<div class="var-summary"><b>${varModeLabels[c.mode]} · ${c.mode==='full'?c.enabled.filter(id=>id!=='bow'||c.bow&&c.bowRule==='card').length:c.hand}枚 · ${c.limit===99?'使用無制限':'半回'+c.limit+'枚'}</b><button data-action="variety-rules">ルール設定</button></div>${c.mode==='select'?'<button class="pf-secondary pf-wide" data-action="variety-deck">デッキ編成</button>':''}`,'variety',`<button class="pf-primary pf-wide" data-action="variety-start">${pfIcon('play')} 試合開始</button>`,back);
 }
 function varietyDetail(id){const c=varCard(id),m=NightVariety.meta[id];if(!c)return;varietyPage='catalog';if(document.querySelector('.pf-body'))document.querySelector('.pf-body').scrollTop=0;pfScreen(c.name,`<div class="var-detail-art" data-fx="${id}">${NightVarietyArt.art(id)}<b>${NightVarietyArt.fx[id][0]}</b></div><div class="var-detail-copy"><h3>${c.desc}</h3><dl><dt>種類</dt><dd>${c.type}</dd><dt>使用タイミング</dt><dd>${NightVariety.timing(id,varietyPrefs.config)}</dd><dt>有効期間</dt><dd>${NightVariety.duration(id,varietyPrefs.config)}</dd><dt>1試合の上限</dt><dd>${varietyPrefs.config.rules[id].max===99?'無制限':varietyPrefs.config.rules[id].max+'回'}</dd></dl><p class="modal-note">${id==='loaded'?'既にいる走者・アウト数・カウントは維持。空いた塁だけ補充します。':id==='all'?'通常の9人を含めて合計25人まで。投球前なら打席途中でも使用できます。':id==='far'?'走者がいても一塁だけ移動し、半回終了まで継続します。':id==='rewind'?'アウト・走者・得点・カウントと記録が戻ります。カード消費は戻りません。':id==='bow'?'相手の承認が必要です。':id==='bet'?'発動後、その打席が終わるまでに得点すればBET分加算、得点がなければ減算。試合中の点数のみを使用します。':'条件を満たした時にカードボタンから発動できます。'}</p></div>`,'variety','<button class="pf-primary pf-wide" data-action="variety-catalog">カード図鑑に戻る</button>','variety-catalog');}
 function startVariety(){
  const own=NightTeams.get(varietyPrefs.own),opp=NightTeams.get(varietyPrefs.opp);if(!own||!opp||own.id===opp.id){toast('異なる球団を選択してください');return;}
  saveVarietyPrefs();try{localStorage.removeItem(varietySaveKey);}catch{}closeModal(false);unlockAudio();lastMode='variety';saved=false;varietyParam=null;
  const home=varietyPrefs.home?own:opp,away=varietyPrefs.home?opp:own;
  game=new NightGame('match',settings.difficulty,onEvent,{...(varietyPrefs.local?{}:cpuMatchSettings()),variety:varietyPrefs.config,boardLocal:varietyPrefs.local,clubs:{home,away},userHome:varietyPrefs.local?false:varietyPrefs.home,innings:varietyPrefs.innings,park:varietyPrefs.park,parkDefinition:NightPlayers.parks.find(p=>p.id===varietyPrefs.park),crowdAttendance:settings.crowdAttendance,manualRunning:settings.manualRunning,battingAssist:settings.battingAssist,fieldSpeed:settings.fieldSpeed,defenseSpeed:settings.defenseSpeed});
  if(varietyPrefs.config.mode==='select'){const ownSide=varietyPrefs.home?'home':'away',other=NightVariety.other(ownSide);game.variety.hands[ownSide]=NightVariety.create(varietyPrefs.config).hands[ownSide];game.variety.hands[other]=NightVariety.create({...varietyPrefs.config,mode:varietyPrefs.local?'select':'random',deck:varietyPrefs.deck2}).hands[other];}game.variety.deal={id:0,home:game.variety.hands.home.length,away:game.variety.hands.away.length};
  activateGame();updateStyle();updateUI();
 }
 function resumeVariety(){try{const g=NightGame.restore(JSON.parse(localStorage.getItem(varietySaveKey)||'null'),onEvent);if(!g?.variety)throw Error('invalid');closeModal(false);unlockAudio();game=g;lastMode='variety';saved=false;activateGame();onEvent('clear');if(['pitch','windup'].includes(g.phase)&&g.pitch){g.setPhase('windup');g.pitch.progress=0;g.pitch.swung=false;g.pitch.cpuActed=false;}updateUI();}catch{toast('保存した試合を読み込めませんでした');}}
 function varietyFlash(g,id,title,sub,key){
  const el=$('variety-fx');if(!el)return;
  el.hidden=false;el.dataset.fx=id;el.dataset.key=key;el.style?.setProperty('--var-fx-accent',NightVarietyArt.palette[id]?.[1]||'#ffd76a');el.style?.setProperty('--var-fx-duration',g.variety?.window?.revealDuration?g.variety.window.revealDuration+'ms':'1550ms');el.innerHTML=`${g.variety?.window?.roulette?`<div class="var-roulette-disc" style="--roulette-angle:${1080-NightVariety.ids.indexOf(id)*30-15}deg"></div><b class="var-roulette-pointer">▼</b>`:''}<div class="var-fx-rays"></div><div class="var-fx-sparkfield">${Array.from({length:16},(_,i)=>`<i style="--a:${i*22.5}deg;--d:${i%4*.055}s"></i>`).join('')}</div><div class="var-fx-card">${NightVarietyArt.art(id)}</div><div class="var-fx-copy"><small>${uiEscape(sub)}</small><b>${uiEscape(title)}</b><span>${varCard(id)?.name||''}</span><strong class="var-reveal-term">${sub==='GAMBLE RESULT'||sub==='SUPER RUNNER'?'効果終了':NightVariety.duration(id,g.variety.config)}</strong></div>`;
  el.classList.remove('playing');void el.offsetWidth;el.classList.add('playing');setTimeout(()=>{if(el.dataset.key===key)el.hidden=true;},g.variety?.window?.revealDuration||1550);
 }
 let varietyFxGame=null,varietyBetKey=null,varietySuperKey=null;
 function varietyEffects(g){
  const v=g.variety;if(varietyFxGame!==g){varietyFxGame=g;varietyExpanded=null;varietyPending=null;varietyFxKey=null;varietyDealKey=null;varietyBetKey=null;varietySuperKey=null;$('variety-fx').hidden=true;}
  const deal=v.deal;if(deal&&varietyDealKey!==deal.id&&['intro','change','variety-window'].includes(g.phase)){
   varietyDealKey=deal.id;const n=deal[g.userSide]||0;const bar=$('variety-deal');if(n&&!g.boardLocal){bar.hidden=false;bar.innerHTML=`<div class="var-deal-stack"><i></i><i></i><i></i></div><b>${deal.id?'DRAW':'CARD DEAL'}　+${n}枚</b>`;bar.classList.remove('playing');void bar.offsetWidth;bar.classList.add('playing');setTimeout(()=>bar.hidden=true,1500);}
  }
  if(v.last&&varietyFxKey!==v.last.serial){varietyFxKey=v.last.serial;const l=v.last,fx=NightVarietyArt.fx[l.id];if(fx&&['variety-window','result'].includes(g.phase)){varietyFlash(g,l.id,l.clash?'相殺！ 通常守備に戻る':l.combo?'COMBO！ '+l.combo:fx[0],v.window?.roulette?'ROULETTE · '+g.teams[l.side].short:g.teams[l.side].short+' · CARD ACTIVATED','card:'+l.serial);sound(l.id==='rewind'?'swish':'tap');}}
  const bet=v.effects.bet,betKey=bet?.settled?g.inning+'/'+g.half+'/'+bet.start+'/'+v.lastBet:null;
  if(betKey&&betKey!==varietyBetKey){varietyBetKey=betKey;varietyFlash(g,'bet',v.lastBet>0?'BET成功！ +'+v.lastBet+'点':'BET失敗 '+v.lastBet+'点','GAMBLE RESULT','bet:'+betKey);}
  const sp=v.effects.super,spKey=sp?.paid?g.inning+'/'+g.half+'/'+sp.id:null;
  if(spKey&&spKey!==varietySuperKey){varietySuperKey=spKey;varietyFlash(g,'super','スーパー代走 +3点！','SUPER RUNNER','super:'+spKey);}
 }
 function varietyRender(g){
  const panel=$('variety-window'),bar=$('variety-bar'),v=g?.variety,w=g?.phase==='variety-window'?v?.window:null;
  bar.hidden=!v;if(!v){panel.hidden=true;panel.dataset.key='';bar.innerHTML='';bar.dataset.key='';$('variety-fx').hidden=true;$('variety-deal').hidden=true;return;}
  varietyEffects(g);
  const openSide=varietyExpanded?.split(':')[1],selected=openSide==='home'||openSide==='away'?openSide:null;
  const sides=g.boardLocal?['away','home']:[g.userSide],side=g.boardLocal?(selected||sides.find(s=>w&&!w.ready[s]&&NightVariety.legalCards(g,s).length)||g.side):g.userSide;
  const auto=['chaos','roulette'].includes(v.config.mode),inspect=NightVariety.inspectable(g);
  const usable=s=>!auto&&(w&&!w.ready[s]||!w&&inspect);
  const remaining=s=>NightVariety.inventory(v,s).length;
  const effects=NightVariety.activeEffects(g),kind=w?.kind||(inspect?(g.phase==='result'?'result':'pitch'):null),count=s=>kind&&!w?.ready[s]?NightVariety.legalCards(g,s,kind).length:0;
  const armed=v.armed?.[side];
  const barText=`<div class="var-card-buttons">${auto?`<span class="var-auto-tag">${v.config.mode==='roulette'?'ROULETTE':'CHAOS'}</span>`:sides.map(s=>`<button type="button" data-var-open="${s}" class="var-hand ${usable(s)?'available':''}" ${usable(s)?'':'disabled'} aria-label="${g.boardLocal?uiEscape(g.teams[s].short):'自分'}のカード"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6 13 3 17 18 7 21Z M16 5 21 6 21 21 11 21" stroke="currentColor" fill="none" stroke-width="1.7"/></svg><span class="var-hand-label"><strong>${g.boardLocal?uiEscape(g.teams[s].short):'カード'} <b>${v.config.mode==='free'?'∞':remaining(s)}</b></strong><small>${count(s)?'使用可 '+count(s)+'枚':usable(s)?'手札を確認':'プレー中'}</small></span></button>`).join('')}</div><div class="var-effects">${armed?`<span class="var-armed" title="次の使用可能な場面で自動発動">予約：${varCard(armed).name}</span>`:''}${effects.map(id=>`<span data-effect="${id}" title="${varCard(id).desc}" ><strong>${varCard(id).name}${id==='all'?' '+(9+v.effects.all.length)+'人':id==='bet'?' '+v.effects.bet.amount+'点':''}</strong><small>${NightVariety.duration(id,v.config)}</small></span>`).join('')}${!effects.length&&!armed?`<span class="var-idle">${auto?'抽選待ち':w?'カードチャンス':inspect?'手札を確認':'プレー中'}</span>`:''}</div>${g.onlineGame&&!auto?'<small class="var-rival">相手 '+(v.otherCount??v.hands[NightVariety.other(g.userSide)].length)+'枚</small>':''}`;
  if(bar.dataset.key!==barText){bar.dataset.key=barText;bar.innerHTML=barText;}
  if(!w||w.ready[side]){panel.hidden=true;panel.dataset.key='';varietyParam=null;if(!w&&!varietyExpanded?.startsWith('request:')){varietyExpanded=null;varietyPending=null;}return;}
  if(varietyExpanded==='request:'+side&&w.holding?.[side])varietyExpanded=w.id+':'+side;
  const expanded=varietyExpanded===w.id+':'+side;
  const revealing=v.last?.window===w.id&&g.phaseTime<w.revealUntil;panel.hidden=!expanded||revealing;
  if(!expanded||revealing){panel.dataset.key='';return;}
  if(varietyPending&&varietyPending.window===w.id&&w.ack?.[side]?.request===varietyPending.request){const ok=w.ack[side].ok;varietyPending=null;varietyParam=null;if(!ok){toast('条件が変わり、カードは消費されませんでした');}if(ok&&!NightVariety.legalCards(g,side).length){varietyFinishSelection(g,side,w);return;}}
  if(varietyParam?.window!==w.id||varietyParam?.side!==side)varietyParam=null;
  const key=[w.id,v.serial,side,w.ready.home,w.ready.away,w.holding?.[side],v.armed?.[side],varietyParam?.id,varietyPending?.id,JSON.stringify(v.hands[side]),g.outs,g.baseIds.join(',')].join('|');
  if(panel.dataset.key!==key){
   panel.dataset.key=key;
   const current=NightVariety.inventory(v,side),legal=id=>!!w.holding?.[side]&&!w.ready[side]&&NightVariety.available(g,side,id)&&!varietyPending;
   const unique=[...new Set(current)],tile=id=>{const c=varCard(id),reason=NightVariety.reasons(g,side,id),ok=legal(id),n=current.filter(x=>x===id).length;return `<button type="button" data-var-play="${id}" data-card="${id}" class="var-hand-item ${ok?'playable':'unavailable'}"><div class="var-hand-art">${NightVarietyArt.art(id)}${n>1?'<b>×'+n+'</b>':''}</div><div class="var-hand-info"><b>${c.name}</b><small>${NightVariety.timing(id,v.config)}</small><small class="var-hand-term">${NightVariety.duration(id,v.config)}</small><em>${v.armed?.[side]===id?'予約中':ok?'今すぐ使用可':uiEscape(reason)}</em></div></button>`;};
   const now=unique.filter(legal),later=unique.filter(id=>!legal(id)&&id!=='bow'),finish=unique.filter(id=>id==='bow');
   const group=(label,list)=>list.length?`<h4 class="var-hand-section">${label} <span>${list.length}枚</span></h4><div class="var-hand-list">${list.map(tile).join('')}</div>`:'';
   const handCards=group('今すぐ使える',now)+group('あとで使える',later)+group('試合終了時の切り札',finish);
   let params='';const ca=varCard(varietyParam?.id);
   if(ca){const m=NightVariety.meta[ca.id];params=`<div class="var-confirm"><div>${NightVarietyArt.art(ca.id)}<h4>${ca.name}</h4><p>${ca.desc} </p></div><div class="var-detail-spec"><span><small>使用タイミング</small><b>${NightVariety.timing(ca.id,v.config)}</b></span><span><small>有効期間</small><b>${NightVariety.duration(ca.id,v.config)}</b></span></div><div class="var-detail-extra"><p>${w.kind==='result'&&g.batFinished&&['all','straight','bet','solo'].includes(ca.id)?'次の打席に適用します。':''}</p></div>`;
    if(legal(ca.id)&&ca.id==='super'){const list=g.teams[side].batters.filter(p=>!g.lineups[side].some(b=>b.id===p.id)&&!g.removedPlayers[side].includes(p.id));params+=`<div class="var-params"><label>対象走者<select id="var-runner">${varOpt(g.baseIds.map((id,i)=>id?[i,(g.variety.effects.reverse?3-i:i+1)+'塁 '+(g.lineups[side].find(p=>p.id===id)?.name||'')]:null).filter(Boolean),g.baseIds.findIndex(Boolean))}</select></label><label>代走<select id="var-player">${varOpt([['','おまかせ'],...list.map(p=>[p.id,p.name+'（走力 '+p.run+'）'])],'')}</select></label></div>`;}
    if(legal(ca.id)&&ca.id==='bet')params+=`<div class="var-params"><label>BET点数<select id="var-bet">${varOpt(Array.from({length:Math.min(3,g[side+'Score'])},(_,i)=>[i+1,(i+1)+'点']),1)}</select></label><div id="var-bet-preview">${varietyBetPreview(g,side,1)}</div><small>発動前の得点は対象外。この打席での得点分だけを判定します。</small></div>`;
    if(legal(ca.id)&&ca.id==='rewind'&&g._varietyUndo?.state){const u=g._varietyUndo.state;params+=`<div class="var-undo-preview"><span>現在<b>${g.outs} OUT · ${g.balls}B ${g.strikes}S</b><small>${g.awayScore} − ${g.homeScore} / ${g.bases.map((b,i)=>b?i+1+'塁':'').filter(Boolean).join('・')||'走者なし'}</small></span><strong>→</strong><span>巻き戻し後<b>${u.outs} OUT · ${u.balls}B ${u.strikes}S</b><small>${u.awayScore} − ${u.homeScore} / ${u.bases?.map((b,i)=>b?i+1+'塁':'').filter(Boolean).join('・')||'走者なし'}</small></span></div>`;}
    if(legal(ca.id)&&ca.id==='repeat')params+=`<div class="var-params"><label>再打席の打者<select id="var-repeat">${varOpt(NightVariety.repeatCandidates(g).map(id=>[id,g.lineups[side].find(p=>p.id===id)?.name||id]),g.batter.id)}</select></label></div>`;
    if(legal(ca.id)&&ca.id==='all'){const roster=NightVariety.extraRoster(g);params+=`<div class="var-params"><div class="var-controls"><label>守備人数（合計）<select id="var-def-count">${varOpt(Array.from({length:roster.length+1},(_,i)=>[i,(9+i)+'人'+(i?'（追加'+i+'）':'')]),roster.length)}</select></label><label>配置<select id="var-def-preset">${varOpt([['spread','全体'],['infield','内野集中'],['outfield','外野集中']],'spread')}</select></label></div><small>最大25人・通常選手と同じサイズ。青＝既存野手、金＝追加野手。ドラッグで配置（投手・捕手固定）</small><svg id="var-def-map" class="var-map" viewBox="-85 -110 170 114" aria-label="守備配置"><path d="M0 0 L-78 -78 Q0 -145 78 -78 Z" fill="#367d4d" stroke="#fff"/><path d="M0 0 L19 -19 L0 -39 L-19 -19 Z" fill="#b18a58" stroke="#eee"/></svg></div>`;}
    params+=`<p class="var-reason">${uiEscape(NightVariety.reasons(g,side,ca.id)||'今すぐ発動できます')}</p><div class="var-ready"><button data-var-cancel="1">戻る</button>${ca.id==='bow'?'':`<button data-var-arm="${ca.id}">${v.armed?.[side]===ca.id?'予約取消':'次の機会に予約（自動）'}</button>`}${legal(ca.id)?`<button data-var-confirm="${ca.id}">発動</button>`:''}</div><p class="var-hint">予約は次の使用可能時に自動発動。対象・配置・BET点数はおまかせです。予約だけでは消費しません。</p></div>`;
   }
   panel.innerHTML=`<div class="var-panel"><div class="var-kicker"><span>${w.kind==='half'?'INNING CARD':w.kind==='pitch'?'BEFORE PITCH':'CHANCE CARD'} · ${uiEscape(g.teams[side].short)}</span><span id="var-countdown">―</span></div><h3>${g.side===side?'攻撃':'守備'}カード</h3><p>手札 ${current.length}枚　今使える ${now.length}枚　${v.config.limit===99?'併用上限なし':'この半回 あと'+Math.max(0,v.config.limit-v.used[side])+'枚'}</p>${!w.holding?.[side]?'<div class="var-wait">カード選択を同期しています…</div>':varietyPending?'<div class="var-wait">発動結果を同期しています…</div>':params||`<div class="var-hand-scroll">${handCards||'<p>手札なし</p>'}</div><p class="var-hint">カードを押すと詳細・発動・予約を確認できます。</p>`}<div class="var-ready"><button data-var-ready="${side}">カード選択を終了 ›</button></div></div>`;
   if(ca?.id==='all'&&legal(ca.id))varietyMapReset(g);
  }
  const timer=$('var-countdown');if(timer)timer.textContent=Math.max(0,Math.ceil((NightVariety.timeout(w,side)-g.phaseTime)/1000))+'秒';
 }
 function varietyBetPreview(g,side,n){return `<div class="var-bet-preview-grid"><span>成功（1点得点の例）<b>${g[side+'Score']+1+n} 点</b></span><span>失敗（無得点）<b>${g[side+'Score']-n} 点</b></span></div>`;}
 function varietyMapReset(g){
  const map=$('var-def-map');if(!map||!varietyParam)return;
  const p=NightVariety.positions(g,{count:Number($('var-def-count').value),preset:$('var-def-preset').value}),regular=NightVariety.regularPositions(g);
  varietyParam.positions=p.map(([_,x,y])=>[x,y]);varietyParam.regular=regular.map(([_,x,y])=>[x,y]);map.querySelectorAll('circle').forEach(c=>c.remove());
  for(const [list,kind] of [[regular,'regular'],[p,'positions']])list.forEach(([,x,y],i)=>{const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',x);c.setAttribute('cy',-y);c.setAttribute('r',kind==='regular'?4.2:3.5);c.setAttribute('fill',kind==='regular'?'#71dcff':'#ffcf62');c.setAttribute('stroke','#172e56');c.dataset.i=i;c.dataset.kind=kind;map.append(c);});
  let active=null;map.onpointerdown=e=>{if(e.target.tagName.toLowerCase()!=='circle'||e.target.dataset.kind==='regular'&&Number(e.target.dataset.i)<2)return;active=e.target;map.setPointerCapture(e.pointerId);e.preventDefault();};map.onpointermove=e=>{if(!active)return;const p=map.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(map.getScreenCTM().inverse()),y=Math.max(3,Math.min(105,-q.y)),x=Math.max(-y,Math.min(y,q.x));active.setAttribute('cx',x);active.setAttribute('cy',-y);varietyParam[active.dataset.kind][Number(active.dataset.i)]=[x,y];};map.onpointerup=map.onpointercancel=()=>active=null;
 }
 function varietyFinishSelection(g,side,w){if(g.mirror)onlineSendGameInput({t:'variety-ready',window:w.id});else g.varietyReady(side,w.id);varietyExpanded=null;varietyParam=null;varietyPending=null;if(onlineMatchActive()&&online.role==='host')onlineTick(g,true);varietyRender(g);}
 function varietyApplyInput(g,side,id,params={}){
  const w=g.variety.window;if(g.mirror){const request=++varietyRequestId;if(!onlineSendGameInput({t:'variety-card',window:w.id,id,params,request})){toast('送信できませんでした');return;}varietyPending={id,window:w.id,request};const pending=varietyPending;setTimeout(()=>{if(varietyPending===pending){varietyPending=null;toast('発動結果を確認してください');if(game===g)varietyRender(g);}},3500);}
  else if(!g.varietyUse(side,id,params)){toast(NightVariety.reasons(g,side,id)||'現在は使用できません');return;}
  varietyParam=null;if(!g.mirror&&!NightVariety.legalCards(g,side).length){varietyFinishSelection(g,side,w);return;}varietyRender(g);if(onlineMatchActive()&&online.role==='host')onlineTick(g,true);
 }
 $('variety-bar').addEventListener('click',ev=>{
  const b=ev.target.closest('[data-var-open]'),g=game;if(!b||b.disabled||!g?.variety||g.startBlocked||onlineInputBlocked()||g.paused)return;const side=b.dataset.varOpen;
  if(!g.boardLocal&&side!==g.userSide)return;
  let w=g.variety.window;
  if(!w){
   if(!NightVariety.inspectable(g))return;varietyExpanded='request:'+side;varietyParam=null;
   if(g.mirror){if(!onlineSendGameInput({t:'variety-inspect',phase:g.phase,atBat:g.plateAppearanceKey})){varietyExpanded=null;return;}const key=varietyExpanded;setTimeout(()=>{if(varietyExpanded===key){varietyExpanded=null;toast('次の投球前にカードを開いてください');}},1800);return;}
   if(!g.varietyInspect(side)){varietyExpanded=null;return;}w=g.variety.window;
  }
  if(!w.holding?.[side]){if(g.mirror){if(!onlineSendGameInput({t:'variety-hold',window:w.id})){toast('カード選択を開始できませんでした');return;}}else if(!g.varietyHold(side,w.id))return;}
  varietyExpanded=w.id+':'+side;varietyParam=null;varietyRender(g);if(onlineMatchActive()&&online.role==='host')onlineTick(g,true);
 });
 $('variety-window').addEventListener('click',ev=>{
  const g=game,w=g?.variety?.window;if(!w||g.startBlocked||onlineInputBlocked())return;const b=ev.target.closest('button');if(!b||b.disabled)return;const side=varietyExpanded?.split(':')[1]||g.userSide;
  if(b.dataset.varReady){varietyFinishSelection(g,side,w);return;}
  if(b.dataset.varArm){const id=b.dataset.varArm;if(varietyPending)return;if(g.mirror){const request=++varietyRequestId;if(!onlineSendGameInput({t:'variety-arm',window:w.id,id,request})){toast('予約を送信できませんでした');return;}varietyPending={id,window:w.id,request};const pending=varietyPending;setTimeout(()=>{if(varietyPending===pending){varietyPending=null;if(game===g)varietyRender(g);}},3500);}else if(!g.varietyArm(side,id)){toast('予約できないカードです');return;}varietyParam=null;$('variety-window').dataset.key='';varietyRender(g);if(onlineMatchActive()&&online.role==='host')onlineTick(g,true);return;}
  if(b.dataset.varCancel){varietyParam=null;$('variety-window').dataset.key='';varietyRender(g);return;}
  const id=b.dataset.varPlay,confirm=b.dataset.varConfirm;
  if(id){varietyParam={id,window:w.id,side};$('variety-window').dataset.key='';varietyRender(g);return;}
  if(confirm){const params=confirm==='super'?{base:Number($('var-runner').value),player:$('var-player').value}:confirm==='bet'?{bet:Number($('var-bet').value)}:confirm==='repeat'?{player:$('var-repeat').value}:confirm==='all'?{count:Number($('var-def-count').value),preset:$('var-def-preset').value,positions:varietyParam?.positions,regular:varietyParam?.regular}:{};varietyApplyInput(g,side,confirm,params);}
 });
 $('variety-window').addEventListener('change',e=>{if(['var-def-count','var-def-preset'].includes(e.target.id))varietyMapReset(game);if(e.target.id==='var-bet'&&$('var-bet-preview'))$('var-bet-preview').innerHTML=varietyBetPreview(game,varietyParam.side,Number(e.target.value));});
 function varietySettingsChanged(){
  const open=Array.from(document.querySelectorAll('.var-rule[open]')).map(e=>e.querySelector('[data-var-enable]')?.dataset.varEnable),scroll=document.querySelector('.pf-body')?.scrollTop||0,lobbyOpen=!!document.querySelector('.var-lobby-settings[open]');
  saveVarietyPrefs();if(online?.role==='host'&&online.variety&&!online.started){const prev=JSON.stringify({...online.variety,deck:[]});online.variety=NightVariety.config(varietyPrefs.config);if(prev!==JSON.stringify({...online.variety,deck:[]}))online.guestReady=false;onlineSendLobbyConfig();onlineModal();}
  else if(online?.role==='guest'&&online.variety&&!online.started){online.myReady=false;onlineSendClub();onlineModal();}else varietySetup(varietyPage);
  for(const e of document.querySelectorAll('.var-rule'))if(open.includes(e.querySelector('[data-var-enable]')?.dataset.varEnable))e.open=true;if(lobbyOpen&&document.querySelector('.var-lobby-settings'))document.querySelector('.var-lobby-settings').open=true;if(document.querySelector('.pf-body'))document.querySelector('.pf-body').scrollTop=scroll;
 }
 document.addEventListener('change',ev=>{const el=ev.target,k=el.dataset.varConfig,p=el.dataset.varPref,r=el.dataset.varCardRule;if(k){const c=varietyPrefs.config;c[k]=el.type==='checkbox'?el.checked:['hand','limit','drawCount','chance'].includes(k)?Number(el.value):el.value;varietyPrefs.preset='custom';varietySettingsChanged();}else if(r){const [id,key]=r.split(':');varietyPrefs.config.rules[id][key]=el.type==='checkbox'?el.checked:['weight','max'].includes(key)?Number(el.value):el.value;varietyPrefs.preset='custom';varietySettingsChanged();}else if(p){varietyPrefs[p]=p==='innings'?Number(el.value):p==='home'?el.value==='true':el.value;saveVarietyPrefs();varietySetup(varietyPage);}});
 document.addEventListener('click',ev=>{const b=ev.target.closest('[data-var-enable],[data-var-deck],[data-var-preset],[data-var-remove],[data-var-deck-side],[data-var-info]');if(!b||b.disabled)return;let c=varietyPrefs.config;
  if(b.dataset.varInfo){varietyDetail(b.dataset.varInfo);return;}
  if(b.dataset.varDeckSide){varietyDeckSide=Number(b.dataset.varDeckSide);varietySetup('deck');return;}
  if(b.dataset.varPreset){varietyPrefs.preset=b.dataset.varPreset;varietyPrefs.config=NightVariety.preset(b.dataset.varPreset);varietySettingsChanged();return;}
  if(b.dataset.varEnable){const id=b.dataset.varEnable;c.enabled=c.enabled.includes(id)?c.enabled.filter(x=>x!==id):[...c.enabled,id];c.deck=c.deck.filter(x=>c.enabled.includes(x));varietyPrefs.preset='custom';}
  if(b.dataset.varDeck||b.dataset.varRemove!==undefined){const guest=online?.role==='guest'&&online.variety&&!online.started,cfg=guest?online.variety:c,deck=guest?(online.guestVarietyDeck||=[]):varietyDeckSide===2&&!online?(varietyPrefs.deck2||=[]):c.deck,id=b.dataset.varDeck;
   if(b.dataset.varRemove!==undefined)deck.splice(Number(b.dataset.varRemove),1);else{const i=deck.indexOf(id);if(i>=0&&!cfg.duplicate)deck.splice(i,1);else if(deck.length<cfg.hand)deck.push(id);else if(i>=0)deck.splice(i,1);else{toast('デッキが満杯です');return;}}}
  varietySettingsChanged();
 });

const boardSaveKey='nightball.realBoard';
 let boardPrefs={own:settings.matchTeam,opp:settings.matchOpponent,home:true,innings:3,local:false};
 try{boardPrefs={...boardPrefs,...JSON.parse(localStorage.getItem('nightball.boardPrefs')||'{}')};}catch{}
 let boardPickSide='own',boardPickGroup='cpbl';
 function boardSetup(){
  const clubs=onlineClubs(),ids=clubs.map(c=>c.id);
  if(!ids.includes(boardPrefs.own))boardPrefs.own=ids[0];
  if(!ids.includes(boardPrefs.opp)||boardPrefs.own===boardPrefs.opp)boardPrefs.opp=ids.find(id=>id!==boardPrefs.own);
  let resumable=false;try{resumable=!!JSON.parse(localStorage.getItem(boardSaveKey)||'null')?.state?.realBoard;}catch{}
  const card=(key,label,side)=>{const club=clubs.find(c=>c.id===boardPrefs[key]);return `<button class="pf-team" data-board-team="${key}" style="--team-color:${pregameColor(club)}"><span class="pf-team-label">${label}</span><span class="pf-team-logo">${clubBadge(club.id)}</span><b>${uiEscape(club.short)}</b><span class="pf-team-side">${side}</span><i class="pf-team-edit">${pfIcon('swap')}</i></button>`;};
  pfScreen('リアル野球盤',`<div class="rb-hero"><div class="rb-hero-head"><span>REAL BOARD STADIUM</span><b>狙って打て、勝負の一打。</b></div><div class="rb-preview">${boardMiniSVG()}</div><div class="rb-legend"><span>1BH 単打</span><span>2BH 二塁打</span><span>3BH 三塁打</span><span>DP 併殺</span><span>OUT</span></div><small>守備なし。打球が止まった場所・接触したパネルで結果が決まります。マシン直撃はOUT。</small></div>
  <section class="rb-section"><h3>対戦形式</h3>${pfChoice([['cpu','CPU対戦'],['local','2人交代対戦']],boardPrefs.local?'local':'cpu','data-board-mode')}<div class="rb-mode-links"><button class="pf-secondary" data-action="board-online">オンライン対戦</button><button class="pf-secondary" data-action="board-cup">勝ち抜き大会</button></div></section>
  <section class="rb-section"><h3>対戦チーム</h3><div class="pf-matchup">${card('own',boardPrefs.local?'プレイヤー1':'自チーム',boardPrefs.home?'後攻':'先攻')}<span class="pf-vs">VS</span>${card('opp',boardPrefs.local?'プレイヤー2':'相手チーム',boardPrefs.home?'先攻':'後攻')}</div></section>
  <div class="pf-conditions rb-section"><div><label>イニング</label>${pfChoice(MATCH_INNINGS.map(n=>[n,n+'回']),boardPrefs.innings,'data-board-innings')}</div><div><label>自チームの攻撃順</label>${pfChoice([['away','先攻'],['home','後攻']],boardPrefs.home?'home':'away','data-board-side')}</div></div>${boardPrefs.local?'':cpuDifficultyHTML()}`,'real-board',`<button class="pf-primary pf-wide" data-action="board-start">${pfIcon('play')} 試合開始</button>${resumable?'<button class="pf-secondary pf-wide" data-action="board-resume">中断した野球盤を再開</button>':''}`,'close');
 }
 function boardTeamPicker(){
  const clubs=onlineClubs(),current=clubs.find(c=>c.id===boardPrefs[boardPickSide]);
  const groups=[['cpbl','CPBL'],['npb','NPB'],['kbo','KBO'],...(NightTeams.custom?.length?[['custom','カスタム']]:[])];
  const filtered=clubs.filter(c=>matchPickerGroup(c.id)===boardPickGroup);
  pfScreen('球団選択',`<div class="pf-current">${clubBadge(current.id)}<b>${uiEscape(current.name)}</b></div><div class="pf-sticky-filter">${pfChoice(groups,boardPickGroup,'data-board-group')}</div><div class="pf-team-grid">${filtered.map(c=>`<button class="pf-team-tile ${c.id===current.id?'selected':''}" data-board-club="${uiEscape(c.id)}" style="--team-color:${pregameColor(c)}">${clubBadge(c.id)}<b>${uiEscape(c.short)}</b></button>`).join('')}</div>`,'real-board-teams','','board-setup');
 }
 function boardMiniSVG(){
  const B=NightRealBoard,svgPoint=(x,y)=>[125+x*1.18,139-y*1.04],park=B.park();
  const arc=(lo,hi)=>Array.from({length:17},(_,i)=>{const a=lo+(hi-lo)*i/16,r=NightPlayers.wallDistance(park,a);return svgPoint(Math.sin(a)*r,Math.cos(a)*r).join(',');}).join(' L');
  const color=k=>'#'+B.kinds[k][1].toString(16).padStart(6,'0');
  const text=(x,y,label,size=4.7,fill='#fff')=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${fill}" font-size="${size}" font-weight="900">${label}</text>`;
  const face='M125,139 L'+arc(-Math.PI/4,Math.PI/4)+' Z';
  return `<svg viewBox="0 0 250 149" role="img" aria-label="野球盤フィールドの全体配置">`
   +'<path d="'+face+'" fill="#428453" stroke="#bad5b3" stroke-width="1.5"/>'
   +[0,1,2,3,4,5].map(i=>`<path d="M125 139 L${arc(-Math.PI/4+i*Math.PI/12,-Math.PI/4+(i+1)*Math.PI/12)} Z" fill="${i%2?'#ffffff08':'#102d1b20'}"/>`).join('')
   +B.panels.map(p=>{const a=(p.lo+p.hi)/2,r=NightPlayers.wallDistance(park,a),[x,y]=svgPoint(Math.sin(a)*r,Math.cos(a)*r);return '<path d="M'+arc(p.lo,p.hi)+'" stroke="'+color(p.kind)+'" stroke-width="8" fill="none"/>'+text(x,y,B.kinds[p.kind][0],3.4,p.kind==='single'?'#1a241e':'#fff');}).join('')
   +B.zones.map(z=>{const [x,y]=svgPoint(z.x-z.w/2,z.y+z.d/2);return `<rect x="${x}" y="${y}" width="${z.w*1.18}" height="${z.d*1.04}" fill="#1a412e33" stroke="${color(z.kind)}" stroke-width="1.7"/>`+text(x+z.w*.59,y+z.d*.52,B.kinds[z.kind][0]);}).join('')
   +[[-48,61],[0,84],[48,61]].map(([x,y])=>text(...svgPoint(x,y),'OUT',5.3)).join('')
   +B.targets.map(z=>{const [x,y]=svgPoint(z.x-z.w/2,z.y+z.d/2),single=z.kind==='single';return `<rect x="${x}" y="${y}" width="${z.w*1.18}" height="${Math.max(2.8,z.d*1.04)}" rx=".6" fill="${color(z.kind)}"/>`+(single?text(x+z.w*.59,y+z.d*.52,'1BH',3.8,'#18201a'):'');}).join('')
   +'<path d="M125 139 L148 118 L125 97 L102 118 Z" fill="none" stroke="#e0c4a0" stroke-width="2"/><circle cx="125" cy="120" r="6" fill="#a16b4c"/><rect x="122" y="117" width="6" height="6" rx="1" fill="#101a20" stroke="#acc2cd" stroke-width=".5"/><path d="M123 139 L125 137 L127 139 L125 141 Z" fill="#f5f6df"/></svg>';
 }
 function startBoard(){
  const clubs=onlineClubs(),own=clubs.find(c=>c.id===$('board-own')?.value)||clubs.find(c=>c.id===boardPrefs.own),opp=clubs.find(c=>c.id===$('board-opp')?.value)||clubs.find(c=>c.id===boardPrefs.opp);
  if(!own||!opp)return;if(own.id===opp.id){toast('異なる球団を選んでください');return;}
  boardPrefs.own=own.id;boardPrefs.opp=opp.id;try{localStorage.setItem('nightball.boardPrefs',JSON.stringify(boardPrefs));localStorage.removeItem(boardSaveKey);}catch{}
  closeModal(false);unlockAudio();lastMode='board';saved=false;
  const home=boardPrefs.home?own:opp,away=boardPrefs.home?opp:own;
  game=new NightGame('match',settings.difficulty,onEvent,{...(boardPrefs.local?{}:cpuMatchSettings()),realBoard:true,boardLocal:boardPrefs.local,clubs:{home,away},userHome:boardPrefs.local?false:boardPrefs.home,innings:boardPrefs.innings,park:'tokyo-dome',weather:'clear',wind:0,crowdAttendance:'full',pitcher:0,opponentPitcher:0,battingAssist:settings.battingAssist});
  activateGame();updateStyle();updateUI();
 }
 function resumeBoard(){
  try{const g=NightGame.restore(JSON.parse(localStorage.getItem(boardSaveKey)||'null'),onEvent);if(!g?.realBoard)throw Error('invalid');closeModal(false);unlockAudio();game=g;lastMode='board';saved=false;activateGame();onEvent('clear');if(['pitch','windup'].includes(g.phase)){g.setPhase('windup');g.pitch.progress=0;g.pitch.swung=false;g.pitch.cpuActed=false;}updateStyle();updateUI();}catch{toast('保存した野球盤を読み込めませんでした');}
 }
 function start(mode,challengeId=null,fixedPark=null){
  if(mode==='apbc'){startAPBC();return;}if(mode==='apbc-cup'){playTournament(true);return;}
  if(mode==='match'){
   const spec=NightPlayers.parks.find(p=>p.id===(fixedPark||settings.park))?.customSpec;
   if(spec&&globalThis.NightStadiumLayout){
    const warnings=NightStadiumLayout.inspect(spec);
    if(warnings.some(i=>i.patch))toast('球場チェック · '+warnings.find(i=>i.patch).label);
   }
   clearCheckpoint();
  }
  closeModal(false);unlockAudio();sound('tap');lastMode=mode;saved=false;$('distance').textContent='';$('timing-result').textContent='';
  const matchConfig=mode==='match'?lineupConfig('match').config:null,scenario=CHALLENGES[challengeId];
  const training=mode==='practice'||mode==='pitching';
  const club=mode==='match'?matchClub(settings.matchUserHome?settings.matchTeam:settings.matchOpponent)
   :arcadeClub(settings[mode==='derby'?'derbyClub':mode==='pitching'?'pitchingClub':'practiceClub']);
  const selectedPitcher=club.pitchers.findIndex(p=>p.id===settings.pitchingPlayer);
  if(mode==='derby')onEvent('clear');
  const windPark=NightPlayers.parks.find(p=>p.id===(fixedPark||scenario?.park||(mode==='derby'?settings.derbyPark:settings.park)));
  // v154: a forecast shown on the setup screen for this park is consumed
  // verbatim, so the match weather/wind equal the forecast exactly. Entry
  // points without a setup-screen forecast keep the on-the-spot rolls.
  const ordinaryMatch=mode==='match'&&!challengeId&&!pendingUmpire&&!pendingTimeAttack&&!pendingSurvival&&!pendingDraft&&!pendingConquest;
  const forecast=ordinaryMatch&&windPark?(matchForecast?.park===windPark.id&&matchForecast.choice===selectedMatchWeather(windPark)?matchForecast:matchWeatherForecast(windPark)):null;
  const matchWind=forecast?forecast.wind:(!training&&mode!=='derby'&&windPark&&!NightGame.isIndoorPark(windPark))?(Math.random()<.25?0:Math.round((Math.random()*10-5)*2)/2):0;
  const survRun=pendingSurvival&&mode==='match'?NightSurvival.loadRun():null;
  const survClubs=survRun&&survRun.status==='active'?(()=>{const user=NightTeams.get(survRun.userTeamId),opp=NightTeams.get(survRun.opponentId);if(!user||!opp)return undefined;return settings.matchUserHome?{home:user,away:opp}:{home:opp,away:user};})():undefined;
  const randomClubs=mode==='match'&&settings.randomRoster&&!pendingUmpire&&!pendingTimeAttack&&!pendingSurvival&&!pendingDraft&&!pendingConquest?(()=>{const rm=ensureRandomMatch();if(!rm)return undefined;const homeId=settings.matchUserHome?settings.matchTeam:settings.matchOpponent,awayId=settings.matchUserHome?settings.matchOpponent:settings.matchTeam;return {home:rm.clubs[homeId],away:rm.clubs[awayId]};})():undefined;
  const draftClubs=pendingDraft&&mode==='match'&&draftState&&NightDraftBattle.isComplete(draftState)?(()=>{const built=NightDraftBattle.buildMatch(draftState,matchClub(settings.matchTeam),matchClub(settings.matchOpponent));return settings.matchUserHome?{home:built.user,away:built.cpu}:{home:built.cpu,away:built.user};})():undefined;
  const draftUserClub=draftClubs?(settings.matchUserHome?draftClubs.home:draftClubs.away):null;
  game=new NightGame(mode,settings.difficulty,onEvent,{qualityMatch:ordinaryMatch,reliefRosterEnabled:ordinaryMatch,reliefPitchers:matchConfig?.reliefPitchers,...(ordinaryMatch?cpuMatchSettings():{}),crowdAttendance:mode==='derby'?'full':mode==='match'?settings.crowdAttendance:'auto',derby:mode==='derby'?{enhanced:true,mode:settings.derbyMode==='festival'?'record':settings.derbyMode,festival:settings.derbyMode==='festival'?festivalConfig():null,entrants:derbyPicks().filter(e=>derbyEligible(club).some(c=>c.id===e.clubId))}:undefined,conditionSeed:mode==='match'&&!challengeId&&!pendingUmpire&&!pendingTimeAttack&&!pendingSurvival&&!pendingDraft&&!pendingConquest?lineupConditionSeed('match',true):undefined,wind:matchWind,weather:mode==='derby'?'clear':forecast?forecast.weather:undefined,randomRoster:!!randomClubs,variantRules:mode==='match'&&!challengeId&&!pendingUmpire&&!pendingTimeAttack&&!pendingSurvival&&!pendingDraft&&!pendingConquest?{fullCount:!!settings.variantFullCount,metalBat:!!settings.variantMetalBat,lowReboundBat:!!settings.variantLowReboundBat,noBreaking:!!settings.variantNoBreaking,twoOuts:!!settings.variantTwoOuts}:undefined,handicap:mode==='match'&&!challengeId&&!pendingUmpire&&!pendingTimeAttack&&!pendingSurvival&&!pendingDraft&&!pendingConquest?{userRuns:settings.handicapUserRuns,cpuRuns:settings.handicapCpuRuns,userOuts:settings.handicapUserOuts,cpuOuts:settings.handicapCpuOuts}:undefined,timeAttack:pendingTimeAttack&&mode==='match'?{kind:settings.taKind,seconds:settings.taSeconds}:undefined,survival:survClubs?NightSurvival.gameOption(survRun):undefined,clubs:draftClubs||survClubs||randomClubs||(mode==='match'&&(settings.matchTeam==='dream'||settings.matchOpponent==='dream')?{home:matchClub(settings.matchUserHome?settings.matchTeam:settings.matchOpponent),away:matchClub(settings.matchUserHome?settings.matchOpponent:settings.matchTeam)}:mode==='derby'&&club.alumni?{home:club,away:trainingOpponent(club.id)}:undefined),homeTeamId:survClubs?(settings.matchUserHome?survRun.userTeamId:survRun.opponentId):club.id,arcadeRoster:training||mode==='derby',awayTeamId:survClubs?(settings.matchUserHome?survRun.opponentId:survRun.userTeamId):mode==='match'?(settings.matchUserHome?settings.matchOpponent:settings.matchTeam):trainingOpponent(club.id).id,userHome:mode==='match'?settings.matchUserHome:true,defenseSpeed:settings.defenseSpeed,innings:settings.innings,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,park:fixedPark||scenario?.park||(mode==='derby'?settings.derbyPark:settings.park),pitcher:draftClubs?0:matchConfig?matchConfig.pitcher:selectedPitcher>=0?selectedPitcher:settings.pitcher,practicePitch:settings.practicePitch,practiceBatter:mode==='derby'?settings.derbyBatter:settings.practiceBatter,order:draftUserClub?draftUserClub.startingOrder.slice():(matchConfig?.order??(club.id==='owls'?settings.order:undefined)),fielding:draftUserClub?{...draftUserClub.startingFielding}:matchConfig?.fielding,battingAssist:settings.battingAssist,tiebreak:settings.tiebreak,umpire:pendingUmpire&&mode==='match',hardcore:mode==='match'&&!!settings.hardcore});
  if(randomClubs)randomMatch=null;
  if(forecast)matchForecast=null;
  if(pendingDraft&&mode==='match'){game.draftBattle=true;pendingDraft=false;draftState=null;}
  if(pendingSpectate&&mode==='match'){game.spectate=true;game.autoBatting=true;game.autoDefense=true;pendingSpectate=false;}
  if(pendingUmpire&&mode==='match'){game.spectate=true;game.autoBatting=true;game.autoDefense=true;pendingUmpire=false;}
  if(pendingTimeAttack&&mode==='match')pendingTimeAttack=false;
  if(pendingSurvival&&mode==='match')pendingSurvival=false;
  if(pendingConquest&&mode==='match'){game.conquest=conquestCtx;pendingConquest=false;conquestCtx=null;}
  if(scenario){
   game.challenge=challengeId;
   game.manualRunning=challengeId==='tag';
   game.defense=scenario.defense||'normal';
   game.inning=challengeId==='walkoff'?game.totalInnings:1;
   game.outs=scenario.outs;
   game.bases[scenario.base-1]=true;
   game.baseIds[scenario.base-1]=game.lineups.home.find(p=>p.id!==game.batter.id).id;
   game.basePitcherIds[scenario.base-1]=game.pitcher.id;
   game.practicePitch='fast';
  }
  activateGame();updateStyle();updateUI();
  if(mode==='derby'){onEvent('clear');if(['tournament','international'].includes(game.derby.mode))derbyDraw(game);else derbyRoundPreview(game);}
  updateChallenge();
 }
 const DOME_SCENES={
  plate:{label:'打席でプレー'},
  gap:{label:'右中間の二塁打',shot:[35,20,.4]},
  fly:{label:'高いフライ',shot:[34,66,-.16]},
  replay:{label:'得点リプレイ',shot:[53,33,.12]}
 };
 function domeSceneMenu(){
  modal(`${modalTitle('','東京ドームで試す')}<div class="challenge-menu">${Object.entries(DOME_SCENES).map(([id,c])=>
   `<button class="league-inline-button" data-action="dome-shot" data-dome-scene="${id}">${c.label}</button>`).join('')}</div>
   <button class="secondary-button" data-action="back-batting">打撃練習へ戻る</button>`,'dome-scenes');
 }
 function startDomeScene(scene){
  const selection=DOME_SCENES[scene];if(!selection)return;
  start('practice',null,'tokyo-dome');
  game.domeScene=scene;
  if(!selection.shot){onEvent('clear');return;}
  game.runningDemo=true;
  if(scene==='replay')game.challenge='broadcast-replay';
  game.startField(...selection.shot,false,true);
 }
 function challengeMenu(){
  modal(`${modalTitle('','状況別チャレンジ')}<div class="challenge-menu">${Object.entries(CHALLENGES).map(([id,c])=>
   `<button class="league-inline-button" data-challenge="${id}"><strong>${c.title}</strong><span>${c.goal}</span></button>`).join('')}</div>
   <button class="secondary-button" data-action="back-batting">打撃練習へ戻る</button>`,'field-challenges');
 }
 function updateChallenge(done=false){
  const id=game?.challenge,c=CHALLENGES[id],panel=$('challenge-panel');
  panel.hidden=!c||!!review.playback;
  if(!c)return;
  const success=done&&challengeWon(id,game.field);
  $('challenge-title').textContent=done?(success?'クリア！':'チャレンジ失敗'):c.title;
  $('challenge-goal').textContent=done?c.goal:c.goal+(id==='tag'?'。捕球後、走者を本塁へスワイプ。':'');
  $('challenge-retry').hidden=!done;
  panel.classList.toggle('won',success);
 }
 function closeChallengeResult(){if(game?.challenge&&game.field?.resolved&&!game.field.foul)updateChallenge(true);}
 $('challenge-retry').onclick=()=>{if(game?.challenge)start('practice',game.challenge);};
 function updatePlayTools(){
  // Live play uses only the main verdict. Replay retains the optional
  // trajectory readout for reviewing the previous play.
  if($('hit-readout').textContent)$('hit-readout').textContent='';
  if(!$('play-tools').hidden)$('play-tools').hidden=true;
 }
 const playFeedback={score:null,scoreTime:0,callTime:0,resultTime:0,pendingReplay:false,baseVerdicts:[],catchLabel:null,umpireLast:null,umpireShownAt:0};
 let absShownCall=null,absShownResult=null,absFrozenCall=null,absTouch=null,absLastTap=null;
 function resetPlayFeedback(){
  hideLastCount();lastFXSeen=new Set();hideImpact();$('stage').dataset.absStrikeout='false';
  absShownCall=absShownResult=absFrozenCall=absTouch=absLastTap=null;
  for(const id of ['abs-actor','abs-count','abs-review','abs-challenge'])$(id).hidden=true;
  playFeedback.score=game?{away:game.awayScore,home:game.homeScore}:null;
  playFeedback.scoreTime=0;playFeedback.callTime=0;playFeedback.resultTime=0;playFeedback.pendingReplay=false;playFeedback.baseVerdicts=[];playFeedback.catchLabel=null;playCallSeen=null;playFeedback.umpireLast=null;playFeedback.umpireShownAt=0;
  $('scoring-chip').hidden=true;$('umpire-call').hidden=true;
  $('replay-skip').hidden=true;$('replay-skip').dataset.mode='';
 }
 function tickPlayFeedback(dt){
  if(impactRemaining>0){impactRemaining=Math.max(0,impactRemaining-dt);if(!impactRemaining&&!['cut','abs'].includes($('impact-fx')?.dataset.source))hideImpact();}
  tickLastCount(dt);
  playFeedback.scoreTime=Math.max(0,playFeedback.scoreTime-dt);
  // The base OUT/SAFE panel takes visual priority over the result banner.
  // Only count time during which the final result can actually be read.
  const coveredTime=Math.min(dt,playFeedback.callTime);
  playFeedback.callTime=Math.max(0,playFeedback.callTime-dt);
  playFeedback.resultTime=Math.max(0,playFeedback.resultTime-(dt-coveredTime));
  if(!playFeedback.scoreTime)$('scoring-chip').hidden=true;
  if(!playFeedback.callTime)$('umpire-call').hidden=true;
 }
 // Remember calls for this batted ball, not the visibility of the panel.
 // A challenge replaces the original ruling at its base; a distinct out
 // or a double play still has its own presentation.
 function recordBaseVerdict(calls,verdict,base,reviewed){
  if(reviewed){for(let i=calls.length-1;i>=0;i--){if(calls[i].base===base){calls.splice(i,1);break;}}}
  calls.push({verdict,base,reviewed});
 }
 function duplicateOutResult(calls,en){
  return ['OUT','OUT AT FIRST','FORCE OUT','BUNT OUT'].includes(en)&&calls.some(c=>c.verdict==='out');
 }
 function showPlayCall({verdict,base,overturn,lastPending,catchLabel,lastCount}){
  const panel=$('umpire-call'),caught=verdict==='out'&&['FLY OUT','LINE OUT'].includes(catchLabel),label=caught?catchLabel:verdict==='out'?'OUT':'SAFE',reviewed=typeof overturn==='boolean';
  if(caught){
   if(game?.fastForward||game?.replayView||review.playback)return;
   if(playFeedback.catchLabel===label)return;
   playFeedback.catchLabel=label;
   speakPlay({en:label,ja:label==='LINE OUT'?'ライナーアウト':'フライアウト',kind:'out'});
   if(lastCount){
    panel.hidden=true;playFeedback.callTime=0;queueLastCount(lastCount,0);return;
   }
  }else recordBaseVerdict(playFeedback.baseVerdicts,verdict,base,reviewed);
  if(lastPending&&!reviewed&&verdict==='out')return;
  panel.dataset.verdict=verdict;panel.dataset.review=String(reviewed);panel.dataset.catch=String(caught);
  panel.innerHTML=`<strong>${label}</strong>${reviewed?`<small>${overturn?'判定変更':'判定維持'}</small>`:''}`;
  if(reviewed){hideStageBanner();stageResultKey='';playFeedback.resultTime=0;}
  panel.hidden=false;playFeedback.callTime=caught?1500:reviewed?2000:verdict==='out'?1800:1500;
  if(typeof panel.animate==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   panel.getAnimations().forEach(animation=>animation.cancel());
   panel.animate([{opacity:0,transform:'translateY(7px) scale(.86)'},{opacity:1,transform:'translateY(0) scale(1)'}],
    {duration:235,easing:'cubic-bezier(.12,.74,.25,1)'});
  }
 }
 const ABS_LANG={
 ja:{label:'ABSチャレンジ',system:'ABS チャレンジシステム',splash:'チャレンジ',strike:'ストライク',ball:'ボール',inside:'ゾーン内 ',outside:'ゾーン外 ',unit:' cm',upheld:'判定維持',changed:'判定変更',remaining:n=>'残り'+n+'回',batter:'打者',catcher:'捕手',pitcher:'投手',by:r=>r+'のチャレンジ'},
 'zh-Hant':{label:'ABS 挑戰',system:'ABS 挑戰系統',splash:'挑戰',strike:'好球',ball:'壞球',inside:'好球帶內 ',outside:'距離好球帶 ',unit:' 公分',upheld:'維持原判',changed:'改判',remaining:n=>'剩餘'+n+'次',batter:'打者',catcher:'捕手',pitcher:'投手',by:r=>r+'提出挑戰'},
 ko:{label:'ABS 챌린지',system:'ABS 챌린지 시스템',splash:'챌린지',strike:'스트라이크',ball:'볼',inside:'존 안 ',outside:'존 밖 ',unit:' cm',upheld:'판정 유지',changed:'판정 번복',remaining:n=>'남은 '+n+'회',batter:'타자',catcher:'포수',pitcher:'투수',by:r=>r+' 챌린지'},
 en:{label:'ABS CHALLENGE',system:'ABS CHALLENGE SYSTEM',splash:'CHALLENGE',strike:'STRIKE',ball:'BALL',inside:'Inside zone ',outside:'Outside zone ',unit:' cm',upheld:'CALL STANDS',changed:'CALL OVERTURNED',remaining:n=>n+' left',batter:'Batter',catcher:'Catcher',pitcher:'Pitcher',by:r=>r+' challenge'}
 };
 function absHomeLanguage(g){
  const home=g?.teams?.home||{},id=String(home.id||'').toLowerCase(),country=String(home.country||home.nation||'').toLowerCase(),league=String(home.league||home.leagueId||'').toLowerCase();
  if(['jp','japan','ja','jpn'].includes(country)||league==='npb'||/^(npb-|apbc-japan|jp-|school-jp-)/.test(id))return 'ja';
  if(['kr','korea','south-korea','ko','kor'].includes(country)||league==='kbo'||/^(kbo-|apbc-korea|kr-|school-kr-)/.test(id))return 'ko';
  if(['tw','taiwan','taipei','twn','tpe'].includes(country)||league==='cpbl'||/^(cpbl-|apbc-taipei|tw-|school-tw-)/.test(id))return 'zh-Hant';
  if(['au','australia','aus','us','usa','uk','gb'].includes(country)||id==='apbc-australia')return 'en';
  if(globalThis.NightTeams?.npb?.some(t=>t.id===id))return 'ja';
  if(globalThis.NightTeams?.kbo?.some(t=>t.id===id))return 'ko';
  if(globalThis.NightTeams?.all?.some(t=>t.id===id))return 'zh-Hant';
  const schoolCountry=g?.career?.country;
  if(schoolCountry==='jp')return 'ja';if(schoolCountry==='kr')return 'ko';
  return 'zh-Hant';
 }
 function setAbsText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
 function updateAbsUI(g,draw=false){
  const interactive=g.absCanChallenge&&!g.paused&&$('modal').hidden&&onlineDecisionVisible('abs');
  const actor=$('abs-actor'),panel=$('abs-review'),call=g.absCall;
  const lang=absHomeLanguage(g),copy=ABS_LANG[lang];
  if(panel.lang!==lang){panel.lang=lang;panel.setAttribute('aria-label',copy.label);setAbsText('abs-system-label',copy.system);setAbsText('abs-splash-label',copy.splash);}
  const button=$('abs-challenge');if(button.lang!==lang){button.lang=lang;setAbsText('abs-challenge-label',copy.label);}
  const calledK=g.phase==='abs-call'&&!!call?.umpireStrike&&g.inMatch&&g.strikes>=2;
  $('stage').dataset.absStrikeout=String(calledK);
  if(!calledK&&$('impact-fx')?.dataset.source==='abs')hideImpact();
  actor.hidden=!interactive||calledK;
  // The button is positioned before any optional actor projection. In the
  // pitcher closeup there is no double-tap actor target over the button.
  const absBtn=$('abs-challenge');
  absBtn.hidden=!interactive||!!g.umpireMode;
  if(!absBtn.hidden){setAbsText('abs-challenge-count',copy.remaining(g.absRemaining));absBtn.disabled=false;}
  if(g.phase==='abs-call'&&call&&call!==absShownCall){
   absShownCall=call;absLastTap=null;
   const en=call.umpireStrike?'STRIKE':'BALL',speech=call.umpireStrike?'ストライク':'ボール';
   if(calledK){
    // Preview the umpire's third strike; the actual ABS decision is pending.
    hideStageBanner();showImpact({en:'STRIKEOUT',celebration:{speed:g.pitch?.speed||g.lastPitch?.speed||0}},{pending:true});
   }else onEvent('message',{en,ja:'',speech});
   const role=g.defending?copy.pitcher:copy.batter;
   actor.lang=lang;actor.setAttribute('aria-label',copy.by(role)+' · '+copy.remaining(g.absRemaining));
  }
  if(interactive&&!calledK){
   const bounds=absActorBounds(renderer,g);
   const canvas=$('game-canvas').getBoundingClientRect(),stage=$('stage').getBoundingClientRect();
   actor.style.left=canvas.left-stage.left+bounds.x+'px';
   actor.style.top=canvas.top-stage.top+bounds.y+'px';
   actor.style.width=bounds.w+'px';actor.style.height=bounds.h+'px';
  }
  // Explicit ABS challenge button: same entry point as the double-tap on
  // the actor overlay, shown only while a challenge is actually available.
  const opening=panel.hidden;
  panel.hidden=g.phase!=='abs-review'||!call||!$('modal').hidden;
  if(panel.hidden)return;
  if(opening){
   const challenger=$('abs-challenger');
   challenger.hidden=!call.cpu;
   if(call.cpu){
    const opponent=g.teams[g.userSide==='home'?'away':'home'];
    challenger.textContent=opponent.short+' · '+copy.by(g.defending?copy.batter:copy.catcher);
   }
  }
  const showResult=reduceAbsMotion.matches||g.phaseTime>=NightGame.ABS_TIMING.reviewReveal;
  $('abs-splash').hidden=reduceAbsMotion.matches||g.phaseTime>=530;
  const result=$('abs-verdict');
  if(showResult&&absShownResult!==call){
   absShownResult=call;
   hideStageBanner();
   result.dataset.strike=String(call.strike);
   setAbsText('abs-word',call.strike?copy.strike:copy.ball);
   setAbsText('abs-gap',(call.strike?copy.inside:copy.outside)+(Math.abs(call.gap)*100).toFixed(1)+copy.unit);
   setAbsText('abs-change',call.strike===call.umpireStrike?copy.upheld:copy.changed);
   // ABS verdict stays in the umpire/review presentation, not the PA.
  }
  result.hidden=!showResult;
  if(draw)absReview.draw(call,g.phaseTime,reduceAbsMotion.matches);
 }
 $('play-challenge').addEventListener('click',()=>{if(onlineDecisionVisible('play')&&game?.requestPlayChallenge())sound('tap');});
 function activateAbsButton(e){
  const button=$('abs-challenge');if(button.hidden||button.disabled||!game?.absCanChallenge||!onlineDecisionVisible('abs'))return false;
  e?.preventDefault();e?.stopPropagation();
  if(!game.requestAbsChallenge())return false;
  button.disabled=true;button.hidden=true;sound('tap');return true;
 }
 // Touch/pointer activation happens on press, not the delayed synthetic click.
 $('abs-challenge').addEventListener('pointerdown',e=>{if(e.button===0)activateAbsButton(e);});
 $('abs-challenge').addEventListener('click',e=>activateAbsButton(e));
 const absActor=$('abs-actor');
 absActor.addEventListener('pointerdown',e=>{
  if(e.button!==0||!game?.absCanChallenge)return;
  absTouch={x:e.clientX,y:e.clientY,id:e.pointerId,call:game.absCall};
 });
 absActor.addEventListener('pointercancel',()=>{absTouch=null;});
 absActor.addEventListener('pointerup',e=>{
  const touch=absTouch;absTouch=null;
  if(!touch||touch.id!==e.pointerId||touch.call!==game?.absCall||Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>16)return;
  const time=e.timeStamp,call=game.absCall;
  // A slow frame can delay delivery of the second touch. Count the same
  // time visible on the pitch-decision screen as well as the event time.
  const close=absLastTap?.call===call&&
   (time-absLastTap.time<=560||game.phaseTime-absLastTap.phaseTime<=400);
  if(close){
   absLastTap=null;
   if(onlineDecisionVisible('abs')&&game.requestAbsChallenge())sound('tap');
  }else absLastTap={call,time,phaseTime:game.phaseTime};
 });
 absActor.addEventListener('click',e=>{
  if(e.detail===0&&onlineDecisionVisible('abs')&&game?.requestAbsChallenge())sound('tap');
 });
 function updateScoringChip(g){
  const score=g.displayScore(),previous=playFeedback.score;
  if(previous&&score.away===previous.away&&score.home===previous.home)return;
  playFeedback.score=score;
  if(!previous||!['field','result'].includes(g.phase))return;
  const chip=$('scoring-chip');
  if(score.away<previous.away||score.home<previous.home){
   chip.hidden=true;playFeedback.scoreTime=0;
   return;
  }
  const badge=club=>club.scoreMark&&!(club.custom&&club.logo)?`<span class="scoring-mark" style="--team:${club.color}">${club.scoreMark}</span>`:
   `<img src="${club.logo}" width="23" height="23" alt="">`;
  chip.innerHTML=`${badge(g.teams.away)}<b>${score.away}</b><span class="score-separator">–</span><b>${score.home}</b>${badge(g.teams.home)}`;
  chip.setAttribute('aria-label',`${g.teams.away.name} ${score.away}対${score.home} ${g.teams.home.name}`);
  chip.hidden=false;playFeedback.scoreTime=960;
 }
 let playCallSeen=null;
 function updatePlayCallUI(g){
  const btn=$('play-challenge');if(!btn)return;
  if(g.phase==='play-call'&&g.baseCall){
   if(!playCallSeen||playCallSeen.base!==g.baseCall.base||playCallSeen.time!==g.baseCall.time||playCallSeen.runnerId!==g.baseCall.runnerId){playCallSeen=g.baseCall;try{if(!g.mirror)review.saveCurrentPlay(g);}catch{}}
   btn.hidden=!g.playCanChallenge||!$('modal').hidden||!!g.umpireMode||!onlineDecisionVisible('play');
   if(!btn.hidden)btn.textContent='チャレンジ（残り'+g.playChallenges+'）';
  }else{
   if(g.phase!=='play-review')playCallSeen=null;
   btn.hidden=true;
  }
  if(!onlineMatchActive()&&g.phase==='play-review'&&!review.playback&&$('modal').hidden&&!playFeedback.pendingReplay)launchReplay();
 }
 function updateUmpireUI(g){
  const panel=$('umpire-panel');if(!panel)return;
  const active=!!g?.umpireMode&&screen==='game'&&!review.playback;
  panel.hidden=!active;
  if(!active)return;
  const s=g.umpireStats;
  $('umpire-score').textContent=s.score;
  $('umpire-accuracy').textContent=s.calls?Math.round(s.correct/s.calls*100)+'%（'+s.correct+'/'+s.calls+'）':'—';
  const playWrap=$('umpire-play-wrap');if(playWrap){playWrap.hidden=!s.playCalls;if(s.playCalls)$('umpire-play-accuracy').textContent=Math.round(s.playCorrect/s.playCalls*100)+'%（'+s.playCorrect+'/'+s.playCalls+'）';}
  const last=s.last,feedback=$('umpire-feedback');
  if(last!==playFeedback.umpireLast){playFeedback.umpireLast=last;playFeedback.umpireShownAt=performance.now();}
  // Feedback must never cover the next pitch: it is hidden while a pitch is
  // being delivered (aim/windup/pitch) and fades out ~1.2s after the call.
  const inFlight=['intro','aim','windup','pitch'].includes(g.phase);
  const showFeedback=!!last&&!inFlight&&performance.now()-playFeedback.umpireShownAt<1200;
  feedback.hidden=!showFeedback;
  if(showFeedback){
   feedback.textContent=last.correct?'正解！ +'+last.points+'点':last.kind==='pitch'?'不正解（正解は'+(last.truth?'ストライク':'ボール')+'）':'不正解（正解は'+(last.truth==='safe'?'セーフ':'アウト')+'）';
   feedback.dataset.correct=String(last.correct);
  }
  const modalOpen=!$('modal').hidden;
  $('umpire-pitch-buttons').hidden=modalOpen||g.phase!=='umpire-call'||!g.umpirePending;
  const playButtons=$('umpire-play-buttons'),showPlay=!modalOpen&&g.phase==='play-call'&&!!g.baseCall;
  playButtons.hidden=!showPlay;
  if(showPlay)$('umpire-play-prompt').textContent=(['','一塁','二塁','三塁','本塁'][g.baseCall.base]||'')+'の接戦プレー、判定は？';
 }
 $('umpire-ball').addEventListener('click',()=>{if(game?.umpireCall(false))sound('tap');});
 $('umpire-strike').addEventListener('click',()=>{if(game?.umpireCall(true))sound('tap');});
 $('umpire-safe').addEventListener('click',()=>{if(game?.umpirePlayCall(true))sound('tap');});
 $('umpire-out').addEventListener('click',()=>{if(game?.umpirePlayCall(false))sound('tap');});
 function umpireResultHTML(g){
  const s=g.umpireStats,total=s.calls+s.playCalls,correct=s.correct+s.playCorrect,rate=total?Math.round(correct/total*100):0;
  return `<span class="eyebrow">UMPIRE MODE</span><div class="stats-grid">${[[s.score,'点','審判スコア'],[rate+'%','','総合正解率'],[s.correct+' / '+s.calls,'','投球判定（正解/全判定）'],[s.playCorrect+' / '+s.playCalls,'','塁上判定（正解/全判定）']].map(([n,u,l])=>`<div class="stat-box"><strong>${n}<small>${u}</small></strong><span>${l}</span></div>`).join('')}</div>`;
 }
 let resultReplaySession=null;
 function resultReplayWord(ja,tw,ko){return settings.language==='zh-TW'?tw:settings.language==='ko'?ko:ja;}
 function replayChrome(){
  $('game').classList.add('replay-active');$('replay-label').textContent=resultReplaySession?resultReplayWord('ハイライト','精彩回放','하이라이트'):review.playback.clip.challenge?'CHALLENGE':review.playback.clip.highlight?'GREAT PLAY':'REPLAY';$('replay-label').hidden=false;updatePlaySkip();
  Desk.replay($('replay-label'),game,review.playback.clip,settings.language);
  const arc=review.playback.projected?.homerPath;
  if(arc){
   const label=$('replay-label'),metrics=label.querySelector('.air-metrics');
   const height=resultReplayWord('最高点','最高點','최고점'),value=arc.apex.z.toFixed(1)+' m';
   if(metrics){
    const cell=document.createElement('span'),k=document.createElement('small'),v=document.createElement('b');
    k.textContent=height;v.textContent=value;cell.append(k,v);metrics.append(cell);
   }else label.append(' · '+Math.round(Math.hypot(arc.end.x,arc.end.y))+' m · '+height+' '+value);
  }
  if(review.playback.clip.challenge){$('umpire-call').hidden=true;playFeedback.callTime=0;hideStageBanner();}
  updatePlayTools();updateChallenge();syncAudio();
 }
 function launchReplay(){if(onlineMatchActive()){if(online.role==='host')onlineStartReplay();return;}launchReplayLocal();}
 function launchReplayLocal(){
  if(!game||review.playback||!$('modal').hidden||!review.open(game))return;
  replayChrome();return true;
 }
 function resultReplayControls(){
  let bar=$('result-replay-controls');
  if(!bar){bar=document.createElement('div');bar.id='result-replay-controls';bar.className='result-replay-controls';$('game').append(bar);}
  const s=resultReplaySession;if(!s){bar.hidden=true;return;}
  const item=review.highlights(game).find(c=>c.id===s.ids[s.index]),views=review.views(s.ids[s.index]);
  const label={pitch:resultReplayWord('投球','投球','투구'),pitcher:resultReplayWord('投手背後','投手後方','투수 뒤'),catcher:resultReplayWord('捕手寄り','捕手後方','포수 뒤'),batter:resultReplayWord('打者横','打者側面','타자 옆'),contact:resultReplayWord('バット接触','球棒觸球','배트 접촉'),overhead:resultReplayWord('上空','俯瞰','상공'),flight:resultReplayWord('打球を追う','追蹤擊球','타구 추적'),infield:resultReplayWord('塁側','壘側','베이스 쪽'),outfield:resultReplayWord('外野側','外野側','외야 쪽')};
  bar.hidden=false;
  bar.innerHTML=`<div class="result-replay-meta"><strong>${uiEscape(item?.batter||'')}</strong><span>${s.index+1} / ${s.ids.length}</span></div><div class="result-replay-actions">${views.length>1?`<label><span class="sr-only">${resultReplayWord('視点','視角','시점')}</span><select data-highlight-view>${views.map(v=>`<option value="${v}" ${review.playback?.view===v?'selected':''}>${label[v]}</option>`).join('')}</select></label>`:''}<button type="button" data-highlight-next>${resultReplayWord('次へ','下一段','다음')}</button><button type="button" data-highlight-end>${resultReplayWord('終了','結束','종료')}</button></div>`;
  bar.querySelector('[data-highlight-next]').onclick=()=>stopReplay(true,true);
  bar.querySelector('[data-highlight-end]').onclick=()=>stopReplay();
  bar.querySelector('[data-highlight-view]')?.addEventListener('change',e=>{if(review.setView(e.target.value))resultReplayControls();});
 }
 function startResultReplay(id){
  if(!game||game.phase!=='ended'||finalResultState?.g!==game||review.playback)return false;
  const ids=id==='all'?review.highlights(game).map(c=>c.id):review.highlights(game).filter(c=>c.id===id).map(c=>c.id);if(!ids.length)return false;
  const c=renderer.camera;
  resultReplaySession={g:game,ids,index:0,tab:finalResultState.tab,scroll:$('modal-content').scrollTop,camera:c?{position:c.position.clone(),quaternion:c.quaternion.clone(),fov:c.fov,focus:renderer.cameraFocus?.clone()}:null};
  closeModal(false);
  if(!review.openHighlight(game,ids[0])){resultReplaySession=null;showFinalResult();return false;}
  hideStageBanner();hideImpact();$('scoring-chip').hidden=true;$('umpire-call').hidden=true;replayChrome();resultReplayControls();return true;
 }
 $('modal-content').addEventListener('click',e=>{
  const b=e.target.closest('[data-highlight]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();unlockAudio();startResultReplay(b.dataset.highlight);
 },true);
 function stopReplay(notify=true,advance=false){
  if(!review.playback)return;
  const gallery=resultReplaySession;
  if(game?.phase==='play-review'&&!onlineMatchActive())game.phaseTime=Math.max(game.phaseTime,1300);
  review.close();
  if(gallery&&advance&&gallery.g===game&&++gallery.index<gallery.ids.length&&review.openHighlight(game,gallery.ids[gallery.index])){replayChrome();resultReplayControls();return;}
  resultReplaySession=null;$('result-replay-controls')?.setAttribute('hidden','');
  $('game').classList.remove('replay-active');$('replay-label').hidden=true;updatePlaySkip();if(onlineMatchActive()&&online.sync.lock?.kind==='replay'){game.paused=true;if(notify)onlineFinishLocalLock();}
  updatePlayTools();
  if(game?.challenge){updateChallenge(game.outs>=3);closeChallengeResult();}
  if(gallery&&gallery.g===game&&finalResultState?.g===game){
   const c=renderer.camera,s=gallery.camera;if(c&&s){c.position.copy(s.position);c.quaternion.copy(s.quaternion);c.fov=s.fov;c.updateProjectionMatrix();if(s.focus)renderer.cameraFocus?.copy(s.focus);}
   finalResultState.tab=gallery.tab;showFinalResult();$('modal-content').scrollTop=gallery.scroll;
  }
  syncAudio();
 }
 function updatePlaySkip(){
  const btn=$('replay-skip');
  const trot=screen==='game'&&game?.homeRunRunning&&!game.paused&&!onlineInputBlocked()&&(onlineMatchActive()||!playFeedback.pendingReplay)&&$('modal').hidden;
  const mode=resultReplaySession?'':review.playback?'replay':trot?'home-run':'';
  if(btn.dataset.mode===mode)return;
  btn.dataset.mode=mode;btn.hidden=!mode;
  btn.setAttribute('aria-label',mode==='home-run'?'ホームランの走塁をスキップ':'リプレイをスキップ');
 }
 $('replay-skip').onclick=()=>{
  if(review.playback){if(onlineMatchActive())onlineSkipReplay();else stopReplay();}
  else if(onlineMatchActive())onlineSkipHomeRun();
  else if(game?.skipHomeRunRun()){
   playFeedback.scoreTime=0;$('scoring-chip').hidden=true;
   updatePlaySkip();
  }
 };
 function showCelebration(title,sub,ms=3400){
  if(reduceAbsMotion.matches)return;
  const hr=$('hr-celebration');if(!hr)return;
  hr.querySelector('strong').textContent=title;
  $('hr-distance').textContent=sub||'';
  hr.hidden=false;hr.classList.remove('play');void hr.offsetWidth;hr.classList.add('play');
  clearTimeout(hr._hideTimer);hr._hideTimer=setTimeout(()=>{hr.hidden=true;},ms);
 }
 
 // Stadium PA v2: pre-rendered Kokoro speech, using the same unlocked Web Audio
 // context as foley. No network TTS at play time; each player's number/name is
 // one natural take, kept in a small lazily decoded club bank.
 const DJ_POS={P:'pitcher',C:'catcher','1B':'first baseman','2B':'second baseman','3B':'third baseman',SS:'shortstop',LF:'left fielder',CF:'center fielder',RF:'right fielder',DH:'designated hitter'};
 const DJ_ORDER=['','Leading off','Batting second','Batting third','Batting cleanup','Batting fifth','Batting sixth','Batting seventh','Batting eighth','Batting ninth'];
 const DJ_CLIP_ORDER=DJ_ORDER.map(s=>s.toLowerCase()),DJ_CLIP_POS=Object.values(DJ_POS);
 const DJ_PATH='./assets/audio/dj-pa-v2/';
 const DJ_RESULT_CLIPS={'HOME RUN':'hr'};
 var djAssetPromise,djIndex,djState;
 const djBankCache=new Map();
 function djNameKey(s){return String(s||'').normalize('NFKC').replace(/[\s・･.．]/g,'').toLowerCase();}
 function djEntry(index,p){
  if(!p||!index)return null;
  const key=djNameKey(p.name),no=String(p.no??'').replace(/^\?$/,'');
  const matches=e=>e&&djNameKey(e.name)===key&&e.no===no;
  const direct=index.byId?.[p.id];
  return matches(direct)?direct:(index.byName?.[key]||[]).find(matches)||null;
 }
 function djPlayer(p){
  if(!p)return '';
  const candidates=[djEntry(djIndex,p)?.spoken,p.englishName,p.nameEn,p.nameEN,p.romanizedName,p.romanName,p.latinName,p.nativeName,p.name];
  const name=candidates.find(n=>typeof n==='string'&&/[A-Za-z]/.test(n)&&/^[\p{Script=Latin}\p{M} .’'\-]+$/u.test(n.trim()))||p.name;
  const number=p.no!=null&&p.no!==''&&p.no!=='?'?'Number '+String(p.no).replace(/^0(\d)$/,'zero $1'):'';
  return [number,name?.trim()].filter(Boolean).join(', ');
 }
 function djBatter(g){const p=g.batter,n=(g.battingIndex?.[g.side]??0)%9+1;return [DJ_ORDER[n],DJ_POS[p?.fieldPos||p?.pos]&&'the '+DJ_POS[p?.fieldPos||p?.pos],djPlayer(p)].filter(Boolean).join(', ')+'!';}
 function djVoice(voices){
  const english=voices.filter(v=>/^en(?:[-_]|$)/i.test(v.lang||''));
  const male=/\b(male|david|mark|guy|ryan|george|daniel|alex|fred|tom|aaron|arthur|oliver|james|john|matthew|brian|eric|gordon|lee|reed|rishi|ralph|nathan|andrew|christopher|roger|brandon|steffan|william|richard)\b/i;
  const female=/\b(female|samantha|victoria|karen|moira|zira|susan|jenny|aria|emma|serena|tessa|ava|allison)\b/i;
  return english.find(v=>male.test(v.name)&&!female.test(v.name))||english.find(v=>!female.test(v.name))||english[0]||null;
 }
 function djNumberIds(no){
  const n=String(no??'');
  if(!/^\d+$/.test(n))return [];
  if(n.length<=2&&!/^0\d/.test(n))return ['num-'+Number(n)];
  return ['number',...n.split('').map(v=>'digit-'+v)];
 }
 function djClipIds(text,player){
  const t=String(text).toLowerCase(),ids=[];
  if(t.startsWith('ladies and gentlemen'))return ['welcome'];
  if(t.startsWith('that is the ballgame'))return ['final'];
  if(t.startsWith('after review'))return [t.includes('overturned')?'abs-overturned':'abs-stands'];
  if(t.startsWith('grand slam'))ids.push('grand');
  else if(t.startsWith('walk-off home run'))ids.push('walkoff');
  else if(t.startsWith('home run'))ids.push('hr');
  else if(t.startsWith('now pitching'))ids.push('pitching');
  else if(t.startsWith('now entering as a pinch hitter'))ids.push('pinch');
  else{
   const order=DJ_CLIP_ORDER.findIndex((p,i)=>i>0&&t.startsWith(p));
   if(order>0)ids.push('order-'+order);
   const pos=DJ_CLIP_POS.findIndex(p=>t.includes('the '+p)||t.includes('. '+p+'.'));
   if(pos>=0)ids.push('pos-'+pos);
  }
  if(!player){
   const n=t.match(/\bnumber\s+(zero\s+)?(\d+)/);
   if(n)ids.push(...djNumberIds((n[1]?'0':'')+n[2]));
  }
  return ids;
 }
 function djContext(){return typeof stadiumAudio!=='undefined'?stadiumAudio.context:null;}
 function djTimeout(p,ms){if(!p)return Promise.resolve(null);return new Promise(resolve=>{const timer=setTimeout(()=>resolve(null),ms);Promise.resolve(p).then(v=>{clearTimeout(timer);resolve(v);},()=>{clearTimeout(timer);resolve(null);});});}
 function djPack(pack){
  if(!/^[a-z0-9-]+$/.test(pack))return Promise.resolve(null);
  if(djBankCache.has(pack)){const p=djBankCache.get(pack);djBankCache.delete(pack);djBankCache.set(pack,p);return p;}
  const c=djContext();
  if(!c||typeof fetch!=='function')return Promise.resolve(null);
  // Decode only the clubs being used; bound long-session audio RAM. Common is pinned.
  while(djBankCache.size>=9){const oldest=[...djBankCache.keys()].find(k=>k!=='common');if(!oldest)break;djBankCache.delete(oldest);}
  const load=Promise.all([fetch(DJ_PATH+pack+'.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}),fetch(DJ_PATH+pack+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})]).then(async([meta,bytes])=>{
   if(meta.version!==2||meta.voice!=='am_michael'||!meta.clips)throw Error('PA bank version');
   return {clips:meta.clips,buffer:await c.decodeAudioData(bytes)};
  }).catch(()=>{if(djBankCache.get(pack)===load)djBankCache.delete(pack);return null;});
  djBankCache.set(pack,load);return load;
 }
 function djLoadAssets(){
  if(djAssetPromise)return djAssetPromise;
  if(!djContext()||typeof fetch!=='function')return null;
  djAssetPromise=Promise.all([fetch(DJ_PATH+'index.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();}),djPack('common')]).then(([index,common])=>{
   if(index.version!==2||index.voice!=='am_michael'||!common||!index.byId||!index.byName)throw Error('PA index version');
   djIndex=index;return {index,common};
  }).catch(()=>{djAssetPromise=null;return null;});
  return djAssetPromise;
 }
 async function djPrepare(g){
  if(!settings.sound||(!settings.stadiumDJ&&!settings.tts))return;
  const assets=await djTimeout(djLoadAssets(),2600);if(!assets)return;
  // Roster packs are based on the participants, not only club IDs (drafts and
  // custom teams can contain players from multiple clubs).
  const counts=new Map();
  for(const c of [g?.teams?.home,g?.teams?.away]){
   const list=[...(c?.batters||[]),...(c?.pitchers||[])];
   for(const p of list){const e=djEntry(assets.index,p);if(e)counts.set(e.pack,(counts.get(e.pack)||0)+1);}
  }
  await djTimeout(Promise.all([...counts].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([pack])=>djPack(pack))),3200);
 }
 function djVolume(){return Math.max(0,Math.min(100,Number(settings.stadiumDJVolume??90)))/100;}
 function djAllowed(g){return !!g&&screen==='game'&&settings.stadiumDJ&&settings.sound&&djVolume()>0&&!document.hidden&&!g.fastForward&&!g.spectate&&!g.umpireMode&&!g.timeAttack&&(g.isFixture||g.career||g.derby?.enhanced);}
 function djResultAllowed(g){return !!g&&screen==='game'&&settings.tts&&settings.sound&&djVolume()>0&&!document.hidden&&!g.fastForward&&!g.spectate;}
 function djRequestAllowed(g,r){return r?.kind==='result'?djResultAllowed(g):djAllowed(g);}
 function djSession(g){
  if(!djState||djState.game!==g){stopDJ();djState={game:g,plate:'',subs:g?.substitutions?.length||0,welcome:false,ended:false,current:null,priority:0,until:0,pending:null,keys:new Set()};}
  return djState;
 }
 function djCancelCurrent(d){
  const cur=d?.current;if(!cur)return;
  d.current=null;d.priority=0;d.until=0;
  if(cur.kind==='pa'){for(const s of cur.sources||[])try{s.stop();}catch{};for(const n of cur.nodes||[])try{n.disconnect();}catch{};}
  else try{window.speechSynthesis.cancel();}catch{}
 }
 function stopDJ(){if(djState){djCancelCurrent(djState);djState.pending=null;}}
 function djSpeaking(){return !!djState?.current&&performance.now()<djState.until;}
 function djNative(d,request){
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance!=='function'){d.current=null;d.priority=0;d.until=0;return false;}
  try{
   const synth=window.speechSynthesis,u=new SpeechSynthesisUtterance(request.fallback||request.text);
   const locale=request.kind==='result'?(request.lang||'en-US'):'en-US';
   u.lang=locale;
   if(locale==='en-US'){const voice=djVoice(synth.getVoices?.()||[]);if(voice){u.voice=voice;u.lang=voice.lang;}}
   u.rate=.99;u.pitch=.92;u.volume=Math.min(1,Math.max(0,settings.soundVolume/100))*djVolume();
   const token={kind:'native',utterance:u,request};d.current=token;d.until=performance.now()+Math.min(12000,1500+(request.fallback||request.text).length*95);
   const done=()=>{if(d.current===token){d.current=null;d.priority=0;d.until=0;}};
   u.onend=done;u.onerror=done;
   if(synth.speaking)synth.cancel();synth.resume?.();synth.speak(u);return true;
  }catch{d.current=null;d.priority=0;d.until=0;return false;}
 }
 async function djPlayPA(d,token,assets,request){
  if(d.current!==token||!djRequestAllowed(d.game,request))return;
  const c=djContext(),common=assets?.common;
  if(!common||!c||c.state!=='running'){djNative(d,request);return;}
  let ids=request.clip?[request.clip]:djClipIds(request.text,request.player);
  // Vary home-run calls without changing their meaning.
  const variants={hr:3,grand:2,walkoff:2},n=variants[ids[0]];
  if(n>1){const variant=1+Math.floor(Math.random()*n);if(variant>1&&common.clips[ids[0]+'-'+variant])ids[0]+='-'+variant;}
  let parts=ids.map(id=>({asset:common,id}));
  if(request.player){
   const entry=djEntry(assets.index,request.player);
   if(!entry){djNative(d,{...request,text:request.text});return;} // edited/unregistered player
   const bank=await djTimeout(djPack(entry.pack),1900);
   if(d.current!==token||!djRequestAllowed(d.game,request))return;
   if(!bank||!bank.clips[entry.clip]){djNative(d,{...request,text:request.text.replace(djPlayer(request.player),[request.player.no!=null&&request.player.no!==''&&request.player.no!=='?'?'Number '+request.player.no:'',entry.spoken].filter(Boolean).join(', '))});return;}
   parts.push({asset:bank,id:entry.clip});
  }
  if(!parts.length||parts.some(({asset,id})=>!asset.clips[id])){djNative(d,request);return;}
  try{
   let at=c.currentTime+.025;
   const gain=c.createGain();gain.gain.value=djVolume()*1.04;
   const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=150;
   const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5400;
   gain.connect(hp);hp.connect(lp);lp.connect(stadiumAudio.effects||stadiumAudio.master||c.destination);
   token.nodes=[gain,hp,lp];token.gain=gain;token.sources=[];
   for(const {asset,id} of parts){
    const [offset,duration]=asset.clips[id];if(!(offset>=0&&duration>0&&offset+duration<=asset.buffer.duration+.02))throw Error('PA clip bounds');
    const source=c.createBufferSource();source.buffer=asset.buffer;source.connect(gain);source.start(at,offset,duration);token.sources.push(source);at+=duration+.035;
   }
   d.until=performance.now()+Math.ceil((at-c.currentTime)*1000)+250;
   token.sources.at(-1).onended=()=>{for(const node of token.nodes)try{node.disconnect();}catch{};if(d.current===token){d.current=null;d.priority=0;d.until=0;}};
  }catch{djCancelCurrent(d);if(djRequestAllowed(d.game,request)){d.priority=request.priority;djNative(d,request);}}
 }
 function djStart(d,r){
  djCancelCurrent(d);d.priority=r.priority;d.until=performance.now()+12000;
  const assets=djLoadAssets();
  if(!assets)return djNative(d,r);
  const token={kind:'pa',request:r,sources:[],nodes:[]};d.current=token;
  djTimeout(assets,1900).then(a=>djPlayPA(d,token,a,r));
  return true;
 }
 function djSay(g,text,priority=1,key='',player=null,extra={}){
  const r={text,priority,player,kind:'pa',...extra};
  if(!text||!djRequestAllowed(g,r))return false;
  const d=djSession(g),now=performance.now();
  if(key&&d.keys.has(key))return false;
  if(key)d.keys.add(key);
  if(djSpeaking()){
   // Let walk-off/HR finish before the final announcement. A plate queued
   // behind the welcome/substitution expires before the next plate.
   if(priority===4&&d.priority>=3){d.pending={...r,expires:now+14000};return true;}
   if(priority<=d.priority){
    if(priority===1&&r.kind==='pa'&&d.pending?.priority!==4)d.pending={...r,expires:now+6000,plate:d.plate};
    return false;
   }
  }
  if(d.pending?.priority!==4)d.pending=null;
  return djStart(d,r);
 }
 function djPlateKey(g){const p=g.batter;return [g.inning,g.half,g.battingIndex?.[g.side],p?.id,g.box?.[p?.id]?.pa||0].join("/");}
 function djTick(g){
  const pa=djAllowed(g),result=djResultAllowed(g);
  if(!pa&&!result){stopDJ();return;}
  const d=djSession(g);
  if(d.current){
   if(!djSpeaking()||!djRequestAllowed(g,d.current.request))djCancelCurrent(d);
   else if(d.current.gain)d.current.gain.gain.value=djVolume()*1.04;
  }
  if(d.pending&&!djSpeaking()){
   const p=d.pending,valid=performance.now()<p.expires&&djRequestAllowed(g,p)&&(p.priority===4||(!d.ended&&p.plate===djPlateKey(g)&&['aim','windup','pitch'].includes(g.phase)));
   if(!valid)d.pending=null;
   else if(p.priority===4||(!g.paused&&!review.playback&&!g.replayView&&$('modal').hidden)){d.pending=null;djStart(d,p);}
  }
  if(!pa||g.derby||d.ended)return;
  // Pause/replay/overlays suppress new plate announcements, but do not cut
  // off a previously triggered home-run, review or player introduction.
  if(g.paused||review.playback||g.replayView||!$('modal').hidden)return;
  if(!d.welcome){d.welcome=true;if(g.broadcastIntro)djSay(g,'Ladies and gentlemen! Welcome to the ballpark. Here are your starting lineups!',2,'welcome');}
  const rows=g.substitutions||[];
  if(rows.length>d.subs){
   const latest=rows.slice(d.subs).reverse().find(x=>x.type==='pitch'||x.type==='hit');d.subs=rows.length;
   if(latest){const club=g.teams[latest.side],p=[...(club?.pitchers||[]),...(club?.batters||[])].find(p=>p.id===latest.inId)||{name:latest.inName};const label=latest.type==='pitch'?'Now pitching':'Now entering as a pinch hitter';djSay(g,label+', '+djPlayer(p)+'!',2,'sub/'+rows.length,p);}
  }
  const active=['aim','windup','pitch'].includes(g.phase)&&!g.batFinished&&g.outs<(g.outsNeeded||3);
  if(active){
   const p=g.batter,key=djPlateKey(g);
   if(key!==d.plate){d.plate=key;
    if(d.pending?.priority===1&&d.pending.plate!==key)d.pending=null;
    djSay(g,djBatter(g),1,'plate/'+key,p);
   }
  }else if(d.pending?.priority===1)d.pending=null;
 }
 function djResult(g,data){
  if(data?.en!=='HOME RUN')return false;
  if(g?.derby)return true;
  const c=data.celebration||{},tag=String(c.tag||'').toUpperCase();
  const call=/GRAND SLAM/.test(tag)?'Grand slam!':/WALK.OFF/.test(tag)?'Walk-off home run!': 'Home run!';
  return djSay(g,call+' '+djPlayer(g?.batter)+(g?.batter?'!':''),3,'hr/'+[g?.inning,g?.half,g?.homeScore,g?.awayScore,g?.batter?.id].join('/'),g?.batter)||!!djState?.keys.has('hr/'+[g?.inning,g?.half,g?.homeScore,g?.awayScore,g?.batter?.id].join('/'));
 }
 function djFinal(g){if(!djAllowed(g))return;const d=djSession(g);if(d.ended)return;d.ended=true;djSay(g,'That is the ballgame! Thank you for joining us, and have a great day!',4,'final');}
 function speakPlay(data){
  // Optional HR-only fallback; adjudication is never a PA or TTS event.
  if(data?.en!=='HOME RUN'||!settings.tts||!settings.sound||djSpeaking()||review.playback||game?.replayView)return;
  djSay(game,'Home run!',1,'',null,{kind:'result',clip:DJ_RESULT_CLIPS['HOME RUN'],fallback:'Home run!',lang:'en-US'});
 }
 // v159 (result-banner-once): a play result is announced exactly once, in
 // the one stage-banner design. The engine emits each result once, but the
 // banner itself had no lifetime of its own: it stayed visible until the
 // next 'clear' event and nothing else ever hid it, and the same result
 // could be delivered to onEvent a second time (the re-entry paths that
 // re-emit the last log entry — playLeague / resumeGame / career /
 // tournament starts — and online re-sends), presenting the identical
 // result again, including over the next at-bat's batting screen. Result
 // messages are therefore tracked by a signature (inning / half / batter /
 // en / ja / sub / outs / score): a second delivery of the same play's
 // result within one game-screen session is neither shown nor spoken
 // again, and updateUI hides a tracked result banner the moment a new
 // at-bat phase (aim / windup / pitch / miss / field / intro) begins, so a
 // stale result can never sit on the batting screen. activateGame() resets
 // the set, so a restored game may still present its in-progress result
 // once on entry. STRIKEOUT and WALK are included because they end the
 // at-bat exactly like FLY OUT (their pitch-call styling is unchanged —
 // only the duplicate announcement is suppressed); pure pitch calls that
 // do not end an at-bat (BALL / STRIKE / SWING & MISS / FOUL / TAKE) are
 // not tracked and keep their existing display behaviour.
 const RESULT_NON_RESULTS=['BALL','STRIKE','SWING & MISS','FOUL','TAKE'];
 // v220: semantic colours for the Stadium Vision verdict display (H).
 // Use raw event labels; the locale layer may translate the rendered text.
 const VISION_CALL_TONES=Object.freeze({
  'STRIKE':'strike','SWING & MISS':'strike','STRIKEOUT':'strike','BALL':'ball','WALK':'ball',
  'INTENTIONAL WALK':'ball','HIT BY PITCH':'ball','FOUL':'neutral','TAKE':'neutral',
  'ERROR':'error','MISPLAY':'error','WILD THROW':'error','WILD PITCH':'error','PASSED BALL':'error',
  'STEAL':'hit','HOME RUN':'homer'
 });
 // v224: display a single verdict, preserving the full engine event for
 // the history, speech, online relay and duplicate-result detection.
 function visionLabel(data){
  if(data.en==='HOME RUN'){
   // Older saved messages have the scored runs in the detail string.
   // The new event explicitly carries the number, even before the guest's
   // next state snapshot arrives. Derby/practice has no scored runs.
   const runs=data.homeRunRuns??Number((data.sub||'').match(/(?:^| · )([1-4])点(?:$| · )/)?.[1]||0);
   return ['HOME RUN','SOLO HOME RUN','2-RUN HOME RUN','3-RUN HOME RUN','GRAND SLAM'][runs]||'HOME RUN';
  }
  return ({'SWING & MISS':'STRIKE','SINGLE':'HIT','MISPLAY':'ERROR','WILD THROW':'ERROR'})[data.en]||data.en;
 }
 function visionCallTone(en,kind){
  return Object.hasOwn(VISION_CALL_TONES,en)?VISION_CALL_TONES[en]:
   kind==='hit'?'hit':kind==='out'?'out':kind==='homer'?'homer':'';
 }
 let stageResultKey='',stageResultShown=new Set();
 function resultSignature(data){
   if(!game||game.derby||!data?.en||RESULT_NON_RESULTS.includes(data.en))return '';
   const isResult=['hit','out','homer'].includes(data.kind)||
     /^(SINGLE|DOUBLE|TRIPLE|GROUND-RULE DOUBLE|HOME RUN|FLY OUT|LINE OUT|OUT|OUT AT FIRST|DOUBLE PLAY|FORCE OUT|BUNT HIT|SACRIFICE FLY|SACRIFICE BUNT|BUNT OUT|HIT BY PITCH|INTENTIONAL WALK|WALK|STEAL OUT|GAME SET|WALK-OFF)/.test(data.en);
   if(!isResult)return '';
   return [game.inning,game.half,game.batter?.name||'',data.en,data.ja||'',data.sub||'',game.outs,game.homeScore,game.awayScore].join('|');
 }
 // Keep the current tone and layout until opacity finishes fading out.
 // Resetting every class immediately briefly repaints the legacy banner.
 var impactRemaining=0;
 var lastFX=null,lastFXSeen=new Set();
 const LAST_DURATION=1250;
 function hideLastCount(){lastFX=null;const el=$('last-count-fx');if(el)el.hidden=true;}
 function showLastCount(info,duration=LAST_DURATION,source='result'){
  const el=$('last-count-fx');if(!el||!info||!Number.isInteger(info.remaining)||info.remaining<1||info.remaining>4)return false;
  hideImpact();hideStageBanner();el.hidden=true;
  el.querySelectorAll('[data-last-number]').forEach(n=>n.textContent=String(info.remaining));
  el.setAttribute('aria-label','LAST '+info.remaining);
  el.dataset.side=info.side||'';el.style.setProperty('--last-duration',Math.max(120,duration)+'ms');
  void el.offsetWidth;el.hidden=false;lastFX={info,remaining:duration,delay:0,source};return true;
 }
 function queueLastCount(info,kDelay){
  if(lastFXSeen.has(info.key))return;
  lastFXSeen.add(info.key);
  if(kDelay)lastFX={info,delay:kDelay,remaining:LAST_DURATION,source:'result'};
  else showLastCount(info);
  playFeedback.resultTime=kDelay+LAST_DURATION;
 }
 function tickLastCount(dt){
  if(!lastFX||lastFX.source==='cut')return;
  if(lastFX.delay>0){lastFX.delay-=dt;if(lastFX.delay<=0)showLastCount(lastFX.info);return;}
  lastFX.remaining-=dt;if(lastFX.remaining<=0)hideLastCount();
 }
 function hideImpact(){impactRemaining=0;const el=$('impact-fx');if(el){el.hidden=true;delete el.dataset.source;delete el.dataset.settled;}}
 function showGreatPlay(cut){
  const el=$('impact-fx');if(!el)return;
  el.hidden=true;el.dataset.kind='great';el.dataset.source='cut';el.dataset.level=cut.type==='robbery'?'3':'2';el.dataset.settled='false';
  el.style.setProperty('--impact-duration',cut.duration+'ms');
  const glyph=el.querySelector('.impact-glyph');glyph.textContent='';glyph.dataset.glyph='';
  const title=el.querySelector('.impact-title');title.replaceChildren();
  for(const word of (cut.label||'GREAT PLAY').split(' ')){const part=document.createElement('span');part.className='impact-word';part.textContent=word;title.append(part);}
  el.querySelector('.impact-meta').textContent='GREAT PLAY';void el.offsetWidth;el.hidden=false;impactRemaining=cut.duration;
 }
 function showImpact(data,options={}){
  const el=$('impact-fx'), k=data.en==='STRIKEOUT',c=data.celebration||{};
  if(!el||game?.fastForward||(!options.derby&&game?.spectate)||game?.replayView||review.playback)return false;
  if(!options.cut&&el.dataset.source==='cut'&&!el.hidden&&el.dataset.kind===(k?'k':'hr'))return true;
  const short=!!(game?.derby||game?.timeAttack),duration=options.duration??(short?650:k?1370:1950);
  const settled=k&&!options.pending&&!el.hidden&&el.dataset.kind==='k'&&(el.dataset.source==='abs'||el.dataset.settled==='true');
  el.hidden=true;el.dataset.kind=k?'k':'hr';el.dataset.level=String(c.level||1);el.dataset.source=options.pending?'abs':options.cut?'cut':'result';el.dataset.settled=String(settled);
  el.style.setProperty('--impact-duration',duration+'ms');
  const glyph=el.querySelector('.impact-glyph');glyph.dataset.glyph=k?'K':'HR';glyph.textContent=k?'K':'';
  const title=el.querySelector('.impact-title');title.replaceChildren();
  const words=k?['STRIKEOUT']:['HOME','RUN'];
  for(const word of words){const part=document.createElement('span');part.className='impact-word';part.dataset.word=word;part.textContent=word;title.append(part);}
  const meta=el.querySelector('.impact-meta');
  const tag=({'WALK-OFF HOME RUN':'WALK-OFF','GO-AHEAD HOME RUN':'GO-AHEAD','GAME-TYING HOME RUN':'GAME-TYING','GRAND SLAM':'GRAND SLAM'})[c.tag]||(options.derby&&c.tag!=='HOME RUN'?c.tag:'');
  const distance=c.distance||Number((data.sub||'').match(/(\d+)\s*m/)?.[1]||0);
  meta.textContent=k?[c.ks?c.ks+' K':'',c.speed?c.speed+' km/h':''].filter(Boolean).join('  ·  '):[tag,distance?distance+' m':'',options.derby&&c.exitKmh?c.exitKmh+' km/h':''].filter(Boolean).join('  ·  ');
  void el.offsetWidth;el.hidden=false;impactRemaining=duration;return true;
 }
 function hideStageBanner(){ $('stage-message').classList.remove('show'); }
 function hideStaleResultBanner(){
   if(!stageResultKey||!game)return;
   if(!['aim','windup','pitch','miss','field','intro'].includes(game.phase))return;
   hideStageBanner();stageResultKey='';playFeedback.resultTime=0;
 }
 function onEvent(type,data,wire){
   if(type==='career-skill'){
    if(game&&!review.playback&&!game.fastForward)globalThis.NightCard26?.note(game,data);
    return;
   }
   if(game&&(type==='hit'||type==='scoring-walk'))globalThis.NightParkEvents?.onEvent(game,type,data);
   jpDesk.event(game,type,data,review.playback);
   if(type==='end'&&data?.onlineGame&&!data.onlineDerby&&online?.role==='host'){
    online.lastEnd=buildOnlineMatchEnd(data,online.conditionSeed);online.endSent=!!online.session?.send(online.lastEnd);
    refreshCommunityRoom();if(online.session?.spectators?.size)online.session.broadcastSpectators(globalThis.NightCommunity?.fieldFrame(game),true);
   }
   if(!stadiumTrialTransition&&!game?.stadiumTry&&!game?.onlineDerby&&online?.role==='host'&&online.session?.open){if(type==='message')online.session.send({t:'msg',d:data});else if(type==='play-call'||type==='challenge-result')online.session.send({t:type,d:data});else if(type==='clear')online.session.send({t:'clear'});else if(type==='sound')online.session.send({t:'snd',d:data,fx:NightPlayFeel.detail(game,data)});else if(type==='cue')online.session.send({t:'cue',d:data});else if(type==='music-result')online.session.send({t:'music',d:data});else if(type==='character-voice')online.session.send({t:'character-voice',d:data});else if(type==='scoring-walk')online.session.send({t:'walk-replay'});}
   if(type==='message'){
     if(game?.derby?.enhanced&&data?.en==='HOME RUN')return;
     // The live catch panel already announced this out. Keep the final log
     // and score, but don't announce it again. A restored game that missed
     // the live event still gets its normal final banner.
     if(data.catchPresented&&playFeedback.catchLabel===data.en)return;
     // ABS already presented this exact pitch verdict in the review layer.
     if(game?.phase==='abs-review'&&absShownResult&&['STRIKE','BALL'].includes(data.en))return;
     if(data.en==='CHANGE')hideImpact();
     if(data.en==='STRIKE'&&game?.phase==='abs-call'&&game.absCall?.umpireStrike&&game.inMatch&&game.strikes>=2)return;
     // The base ruling has already shown OUT. Suppress only the redundant
     // single-out result; preserve fly outs, strikeouts, sacrifices, hits,
     // double plays and both the initial and reviewed challenge decisions.
     if(duplicateOutResult(playFeedback.baseVerdicts,data.en)&&!data.lastCount)return;
     if(data.en==='DOUBLE PLAY'&&$('umpire-call').dataset.review!=='true'){
      $('umpire-call').hidden=true;playFeedback.callTime=0;
     }
     const resultSig=resultSignature(data);
     if(resultSig&&stageResultShown.has(resultSig))return;
     if(resultSig){stageResultShown.add(resultSig);stageResultKey=resultSig;}
     if(!djAllowed(game)||!djResult(game,data))speakPlay(data);
     // A catch may have displayed LAST already. A subsequent sacrifice
     // fly is still a new scoring result, not another remaining-out graphic.
     const catchSacrifice=data.en==='SACRIFICE FLY'&&playFeedback.catchLabel&&data.lastCount&&lastFXSeen.has(data.lastCount.key);
     if(data.lastCount&&!catchSacrifice&&!game?.fastForward&&!game?.replayView&&!review.playback){
      if(lastFXSeen.has(data.lastCount.key))return;
      // Keep ABS/review decisions intact; replace only the confirmed out's banner.
      $('umpire-call').hidden=true;playFeedback.callTime=0;hideStageBanner();
      const k=data.en==='STRIKEOUT',kDelay=k?Math.round(1370/2):0;
      if(k)showImpact(data,{duration:kDelay});
      queueLastCount(data.lastCount,kDelay);return;
     }
     if(game?.derby?.enhanced&&data.en==='HOME RUN'){hideStageBanner();hideImpact();return;}
     const previousCall=$('stage-message').dataset.visionLabel;
     if(game?.challenge&&data.en==='STRIKEOUT')updateChallenge(true);
     const stage=$('stage-message');
     const kind=data.kind||(/^(SINGLE|DOUBLE|TRIPLE|GROUND-RULE DOUBLE|BUNT HIT)$/.test(data.en)?'hit':
      data.en==='HOME RUN'?'homer':/OUT|DOUBLE PLAY/.test(data.en)?'out':'neutral');
     const pitchCall=['BALL','WALK'].includes(data.en)?'ball':
      ['STRIKE','STRIKEOUT','SWING & MISS'].includes(data.en)?'strike':'';
     const displayEn=visionLabel(data);
      const celebration=data.celebration, special=data.en==='STRIKEOUT'||data.en==='HOME RUN';stage.dataset.celebration=special?(data.en==='STRIKEOUT'?'k':'hr'):'';stage.dataset.celebrationLevel=String(celebration?.level||1);
     const samePitchCall=pitchCall&&previousCall===displayEn&&stage.classList.contains('show')&&stage.classList.contains('pitch-call');
     // v162: batted-ball result banners (kind hit/out that are not pitch
     // calls) get the .result-compact one-row layout from style.css, at
     // the same ~50px height as the v145 pitch-call banner instead of
     // the old two-row 103px design. HOME RUN uses its own larger
     // Stadium Vision style, not the old separate celebration overlay.
     const resultCompact=!pitchCall&&['hit','out'].includes(kind)&&data.en!=='HOME RUN';
     const visionTone=visionCallTone(data.en,kind);
     // The engine's field result phase can end in only 620 simulated ms
     // (even faster with auto-defence). Hold the actual result for 1.5s
     // of readable wall-clock time, without altering pitch/ABS rules.
     const finalOut=kind==='out'&&!['JUMPING CATCH','DIVING CATCH'].includes(data.en);
     playFeedback.resultTime=NightMatchPolish.resultHold({...data,kind},game)+(catchSacrifice?Math.max(0,lastFX?.remaining||0):0);
     stage.className='stage-message show '+kind+(pitchCall?' pitch-call pitch-call--'+pitchCall:'')+(resultCompact?' result-compact':'')+(visionTone?' vision-call':'');
     stage.classList.toggle('bbg-verified-verdict',Desk.matchPresentationActive(game)&&!!visionTone&&!special);
     if(special&&showImpact(data))stage.classList.add('impact-replaced');else if($('impact-fx')?.dataset.source!=='cut')hideImpact();
     stage.dataset.visionTone=visionTone;
     stage.dataset.visionLabel=displayEn;
     stage.dataset.visionLong=String(displayEn.length>12);
     stage.dataset.visionImpact=String(['STRIKEOUT','DOUBLE PLAY','JUMPING CATCH','DIVING CATCH'].includes(data.en)||visionTone==='error'||visionTone==='homer');
     $('message-en').textContent=displayEn;
     $('message-ja').textContent=visionTone?'':data.ja;
     $('message-sub').textContent=special?(data.en==='STRIKEOUT'?(celebration?.ks?`${celebration.ks} K`:''):(celebration?.distance?`${celebration.distance} m`:'')):visionTone?'':data.sub||'';
     $('message-ja').hidden=!!visionTone;
     const detailEl=stage.querySelector('.stage-call-detail');
     if(detailEl)detailEl.hidden=!!visionTone&&!special;
     const banner=stage.querySelector('.stage-call');
     if(!stage.classList.contains('impact-replaced')&&!samePitchCall&&typeof banner.animate==='function'&&!reduceAbsMotion.matches){
      banner.getAnimations().forEach(animation=>animation.cancel());
      const impact=['out','hit','homer'].includes(kind);
      banner.animate([
       {opacity:0,transform:visionTone?(impact?'scale(.94)':'translateY(4px)'):(impact?'translateX(-14px) scale(.94)':'translateY(8px)')},
       {opacity:1,transform:'none'}
      ],{duration:special?350:pitchCall?245:impact?230:170,easing:'cubic-bezier(.16,1,.3,1)'});
     }
   }else if(type==='clear'){hideLastCount();hideImpact();playFeedback.baseVerdicts=[];playFeedback.catchLabel=null;playFeedback.callTime=0;$('umpire-call').hidden=true;stageResultKey='';playFeedback.resultTime=0;hideStageBanner();$('distance').textContent='';$('timing-result').textContent='';$('play-tools').hidden=true;const hrEl=$('hr-celebration');if(hrEl)hrEl.hidden=true;}
   else if(type==='sound')sound(data,wire);
   else if(type==='cue'){syncAudio();stadiumAudio.cue(data);}
   else if(type==='music-result'){syncAudio();if(game)ballparkMusic.result(game,data.kind,data.player,data.side,data.thirdOut);}
   else if(type==='character-voice')playCharacterVoice(game,data);
   else if(type==='field'){playFeedback.baseVerdicts=[];if(game?.field?.foul&&!game.mirror&&!game.replayView&&!review.playback)game.armFoulWarning?.(audienceProbe(renderer,game.park));if(!game?.derby)review.capture(game);updatePlayTools();}
   else if(type==='update')updateUI();
   else if(type==='timing'){
     // Contact feedback is sound/vibration only; no text over the field.
   }else if(type==='hit'){
     if(game?.derby?.enhanced){if(data?.derbyResult&&(!data.derbyResult.hr||!game.derby.clinched))derbySpark(data.derbyResult,game.derby.streak);if(game.onlineDerby)onlineDerbyOnHit(data);}
     if(game?.walkoffWin&&game.next==='finish'&&data.kind!=='hr')showCelebration('サヨナラ！','WALK-OFF WIN');
     if(!game?.derby&&review.capture(game,true))playFeedback.pendingReplay=true;
     updatePlayTools();closeChallengeResult();
     $('distance').textContent=!game?.derby?.enhanced&&data.distance?data.distance+' m':'';
   }else if(type==='play-call'||type==='challenge-result'){NightMatchPolish.noteCall(game,data);showPlayCall(data);}
   else if(type==='scoring-walk'){
     review.captureWalk(game);playFeedback.pendingReplay=true;
   }else if(type==='career-ready')careerAppearance(data);
   else if(type==='derby-ball'){if(game?.onlineDerby)onlineDerbyRecord(data);}
   else if(type==='derby-walkoff')derbySpark({...game.hit?.derbyResult,hr:true},game.derby.streak,true);
   else if(type==='derby-online-turn')onlineDerbyEndTurn();
   else if(type==='derby-turn')derbyTurnResult(data);
   else if(type==='end')finish(data);
 }
 function inningDetails(g,h){
  const lineup=g.lineups[g.side],first=g.battingIndex[g.side]%lineup.length;
  const next=[0,1,2].map(n=>{
   const slot=(first+n)%lineup.length,b=lineup[slot],stats=g.box?.[b.id];
   const stat=stats?.pa?`${stats.ab}打数${stats.h}安打${stats.hr?' · '+stats.hr+'本':''}`:'初打席';
   const hand=({L:'左',R:'右',S:'両'})[b.hand]||'—';
   return `<div class="due-player"><div class="due-model"><b>${slot+1}</b><small>${hand}打</small></div>
    <strong data-no-localize>${uiEscape(b.name)}</strong><span>${stat}</span></div>`;
  }).join('');
  const summary=h.pa?`<div class="half-stats"><b>${h.runs}得点</b><span>${h.hits}安打</span><span>${h.walks}四死球</span><span>${h.k}三振</span></div>`:'';
  return `${summary}<div class="half-duel"><b>DUE UP</b><span>vs <strong data-no-localize>${uiEscape(g.pitcher.name)}</strong>　${g.pitcher.hand==='L'?'左':'右'}投${g.regularPlay?' · '+(g.pitchingLine(g.pitcher)?.pitches||0)+'球':''}</span></div><div id="half-portraits">${next}</div>`;
 }
 function updateHalfBreak(g){
  const panel=$('half-break'),waiting=g.phase==='change'&&g.isFixture;panel.hidden=!waiting;
  if(waiting){hideImpact();hideStageBanner();}
  if(!waiting){panel.dataset.key='';return;}
  const h=g.halfBreak||{inning:g.half==='bottom'?g.inning:g.inning-1,half:g.half==='bottom'?'top':'bottom'};
  const turn=g.umpireMode?'umpire':g.defending?'defense':'attack';
  const key=[g.inning,g.half,h.inning,h.half,g.homeScore,g.awayScore,g.homeHits,g.awayHits,g.autoDefense,turn,!!g.mirror,g.pitcher.id,g.battingIndex[g.side],h.pa,g.lineups[g.side].map(b=>b.id).join(',')].join('/');
  if(panel.dataset.key!==key){
   panel.dataset.key=key;panel.dataset.turn=turn;
   for(const side of ['home','away']){
    const color=g.teams[side]?.color;
    panel.style?.setProperty('--'+side,/^#[0-9a-f]{6}$/i.test(color)?color:side==='home'?'#1aaea8':'#4268d0');
   }
   panel.style?.setProperty('--bat',g.side==='home'?'var(--home)':'var(--away)');
   $('half-break-title').textContent=`${h.inning}回${h.half==='top'?'表':'裏'} 終了`;
   const report=buildMatchReport(g);report.highlight=h.inning;
   $('half-break-score').innerHTML=halfBreakScoreHTML(report,g.teams);
   $('half-details').innerHTML=inningDetails(g,h);
   summaryPanel($('half-portraits'),renderer,g,'next');
   $('half-break-next-inning').textContent=`NEXT · ${g.inning}回${g.half==='top'?'表':'裏'}`;
   $('half-break-next').textContent=g.umpireMode?'UMPIRE':g.defending?'DEFENSE':'ATTACK';
   const next=$('half-continue');next.disabled=!!g.mirror;
   next.textContent=g.mirror?'WAITING':'PLAY';
   $('half-auto-note').textContent=g.autoDefense?'AUTO DEFENSE ON':'';
  }
 }
 function continueHalf(){
  if(!game||game.mirror||onlineInputBlocked()||screen!=='game'||!$('modal').hidden||game.phase!=='change')return;
  unlockAudio();if(game.acknowledgeHalf()){sound('tap');updateUI();}
 }
 let halfTap=null;
 $('half-break').addEventListener('pointerdown',e=>{halfTap={x:e.clientX,y:e.clientY,id:e.pointerId};});
 $('half-break').addEventListener('pointerup',e=>{const t=halfTap;halfTap=null;if(t&&t.id===e.pointerId&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<12)continueHalf();});
 $('half-break').addEventListener('pointercancel',()=>{halfTap=null;});
 $('half-continue').addEventListener('click',e=>{if(e.detail===0)continueHalf();});
 const ATBAT_RESULT_FILL={ball:'#6ab0ff',miss:'#ffd34d',foul:'#aebba4',hbp:'#edac84'};
 function updateAtBatChart(g,field){
   const box=$('atbat-chart');if(!box)return;
   const pitches=g&&g.inMatch&&!g.umpireMode&&!g.hardcore&&!field?(g.atBatPitches||[]):[];
   box.hidden=!pitches.length;
   if(!pitches.length)return;
   const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
   const svg=$('atbat-chart-svg'),key=JSON.stringify(pitches.map(p=>[p.id,p.x,p.y,p.result]));if(svg.dataset.renderKey===key)return;svg.dataset.renderKey=key;
   svg.innerHTML=`<rect x="24" y="8" width="36" height="48" rx="2" fill="#304a2b" stroke="#b8cc9a66"/><path d="M36 8v48m12-48v48M24 24h36M24 40h36" stroke="#b8cc9a22"/>${pitches.map((p,i)=>{const cx=clamp(42+(Number.isFinite(p.x)?p.x:0)*18,7,77),cy=clamp(32+(Number.isFinite(p.y)?p.y:0)*24,7,57),fill=ATBAT_RESULT_FILL[p.result]||'#d5f36a',last=i===pitches.length-1;return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6.2" fill="${fill}"${last?' stroke="#fff" stroke-width="1.5"':''}/><text x="${cx.toFixed(1)}" y="${(cy+2.4).toFixed(1)}" fill="#182b15" text-anchor="middle" font-size="7" font-weight="bold">${i+1}</text>`;}).join('')}`;
 }
 function updateBoardExtension(g){
  const panel=$('board-extension-overlay'),e=g?.phase==='board-extension'?g.boardExtension:null;
  panel.hidden=!e;$('game').classList.toggle('rb-extension-active',!!e);
  panel.classList.toggle('rb-final-only',!!e&&['offer','final'].includes(e.stage));
  const end=e?.finale&&['offer','final'].includes(e.stage)?e.finale:null;
  panel.classList.toggle('nb-finish',!!end);
  $('game').classList.toggle('nb-final-active',!!end);
  if(!e){panel.dataset.key='';return;}
  const owns=side=>g.boardLocal||side===g.userSide;
  const key=[e.id,e.round,e.stage,end?.kind,g.userSide,+!!g.boardLocal,e.reason].join('/');
  if(panel.dataset.key!==key){
   panel.dataset.key=key;panel.dataset.sent='';hideStageBanner();hideImpact();
   const loser=g.teams[e.loser],winner=g.teams[e.winner];
   const btn=(action,accept,label,primary)=>`<button class="${primary?'rb-extra-primary':'rb-extra-secondary'}" data-extra="${action}" data-accept="${accept}">${label}</button>`;
   const score=`<div class="rb-extra-score">${clubBadge(g.teams.away.id)}<b>${g.awayScore} — ${g.homeScore}</b>${clubBadge(g.teams.home.id)}</div>`;
   let title,desc,actions='';const encore=e.round===2;
   if(end){
    const caption={
     perfect:['完全試合','完全比賽','퍼펙트 게임'],nohit:['ノーヒットノーラン','無安打比賽','노히트 노런'],
     walkoff:['サヨナラ勝利','再見勝利','끝내기 승리'],shutout:['完封勝利','完封勝','완봉승'],
     complete:['完投勝利','完投勝','완투승'],save:['1点差で勝利','一分險勝','한 점 차 승리'],
     rout:['大勝','大勝','대승'],win:['勝利','勝利','승리'],draw:['引き分け','和局','무승부']
    }[end.kind]||['試合終了','比賽結束','경기 종료'];
    const lang=globalThis.NightI18n?.language||settings.language;
    const label=caption[/^ko/.test(lang)?2:/^zh/.test(lang)?1:0];
    const tint=e.draw?'#b7ceec':/^#[0-9a-f]{6}$/i.test(winner.color)?winner.color:'#78cfff';
    panel.style.setProperty('--finish-club',tint);
    panel.innerHTML='<div class="nb-final-band"><div class="nb-final-info"><small>FINAL &nbsp; / &nbsp; '+g.inning+' INN</small><strong data-no-localize>'+uiEscape(e.draw?label:winner.name)+'</strong>'+
     (e.draw?'':'<span>'+label+'</span>')+'</div>'+score+'</div>';
    return;
   }
   if(['offer','final'].includes(e.stage)){title='GAME SET';desc=e.draw?'引き分け':uiEscape(winner.name)+' WIN';}
   else if(e.stage==='request'){title=encore?'もう1イニングだけお願いします！':'延長1イニングお願いします！';desc=uiEscape(loser.name)+'から '+uiEscape(winner.name)+' へ';if(owns(e.winner))actions=btn('respond',true,encore?'再延長を受け入れる':'延長を受け入れる',true)+btn('respond',false,'受け入れない',false);else desc+=' · 返事を待っています…';}
   else if(e.stage==='accepted'){title=encore?'再延長決定！':'延長決定！';desc='もう1イニング、勝負！';}
   else{title='試合終了';desc=e.reason==='timeout'?'返答時間を過ぎました。':e.reason==='no-request'?'試合結果を確定します。':'延長は認められませんでした。';}
   panel.innerHTML=`<div class="rb-extra-card"><span class="rb-extra-kicker">${g.variety?'VARIETY BASEBALL':g.realBoard?'REAL BOARD':'NIGHTBALL'} · ${e.stage==='accepted'?'EXTRA INNING':'FINAL DECISION'}</span>${score}<h2>${title}</h2><p>${desc}</p><div class="rb-extra-actions">${actions}</div>${e.stage==='request'?'<div class="rb-extra-clock"><span>残り</span> <b id="rb-extra-seconds">30</b> 秒</div>':''}</div>`;
  }
  if(e.stage==='request'&&panel.dataset.sent!=='1')panel.querySelectorAll('button').forEach(b=>b.disabled=g.phaseTime<1100||!!e.response);
  const clock=$('rb-extra-seconds');if(clock)clock.textContent=Math.max(0,Math.ceil((30000-g.phaseTime)/1000));
 }
 $('board-extension-overlay').addEventListener('pointerup',ev=>{
  const g=game,e=g?.boardExtension;if(e?.stage!=='offer'||!e.round||g.startBlocked||g.paused||onlineInputBlocked()||(!g.boardLocal&&e.loser!==g.userSide))return;
  ev.preventDefault();if(g.mirror)onlineSendGameInput({t:'board-extra',id:e.id,action:'tap'});else g.boardTap(e.loser);
 });
 $('board-extension-overlay').addEventListener('click',ev=>{
  const button=ev.target.closest('[data-extra]'),g=game,e=g?.boardExtension,panel=$('board-extension-overlay');if(!button||!e||panel.dataset.sent||g.startBlocked||onlineInputBlocked())return;
  const action=button.dataset.extra,accept=button.dataset.accept==='true',side=action==='request'?e.loser:e.winner;
  if(!g.boardLocal&&side!==g.userSide)return;
  if(g.mirror){
   if(onlineSendGameInput({t:'board-extra',id:e.id,action,accept})){panel.dataset.sent='1';panel.querySelectorAll('button').forEach(b=>b.disabled=true);}
  }else if(action==='request')g.boardRequest(side,accept);else g.boardRespond(side,accept);
 });
 function updateUI(){
   Desk.applyDesk($('stage'),game,settings.gameLighting);
   if(!game)return;const g=game;varietyRender(g);updateBoardExtension(g);const halfDone=g.startBlocked||g.inMatch&&g.outs>=g.outsNeeded||['change','ended','board-extension','variety-window'].includes(g.phase);$('stage').dataset.halfDone=String(halfDone);if(halfDone)g.touch=null;hideStaleResultBanner();stadiumAudio.setAtmosphere(NightGame.stadiumAtmosphere(g));stadiumAudio.setExcitement(g.crowdExcitement());updateHalfBreak(g);releaseIndicator(g);const def=g.defending,field=!!g.field&&['field','result'].includes(g.phase);updateCenterPitchHUD(g);$('game').classList.toggle('real-board-active',!!g.realBoard);$('bench-button').hidden=!!g.realBoard||!g.isFixture||!!g.umpireMode||(g.mirror&&!g.onlineGame);$('bench-button').disabled=g.phase==='ended';$('bench-button').textContent=queuedBench?'交代待ち':'ベンチ';$('bench-button').classList.toggle('pending',queuedBench);const subBtn=$('sub');subBtn.hidden=$('bench-button').hidden;subBtn.disabled=g.phase==='ended';subBtn.textContent=queuedBench?'交代待ち':'交代';subBtn.classList.toggle('pending',queuedBench);
   if(g.timeAttack){
     const ta=g.timeAttack,live=ta.kind==='pitch'?ta.outs+(g.defending?g.outs:0):(g.userHome?g.homeScore:g.awayScore),opp=g.userHome?g.awayScore:g.homeScore;
     $('scoreboard').innerHTML=`<div class="derby-score"><div class="derby-round"><span>タイムアタック · ${ta.kind==='bat'?'攻撃編':'守備編'} · ${ta.halves+1}セット目</span><strong id="ta-clock"></strong></div><div class="derby-names"><span>${ta.kind==='bat'?'得点':'アウト'}<b>${live}</b></span><span>${ta.kind==='bat'?`安打 ${g.session.hits} · 本塁打 ${g.session.hr}`:`失点 ${opp} · 奪三振 ${g.session.ks}`}</span></div></div>`;
     updateTimeAttackClock(g);
   }else if(g.isFixture||g.career||g.challenge){
     updateScoreCube($('scoreboard'),g);
   }else if(g.derby){
     derbyHud(g);
   }else{
     const pitching=g.mode==='pitching';
     $('scoreboard').innerHTML=`<div class="team-mark">${pitching?'P':'N'}</div><div class="mode-score"><div class="left">${pitching?'PITCHING LAB':'CURSOR BATTING'}</div><div class="big">${pitching?g.session.ks:g.session.hr}<span>${pitching?'K':'HR'}</span></div><div class="big">${pitching?g.session.thrown:g.session.pitches}<span>球</span></div></div>`;
   }
   $('inning-label').textContent=g.isFixture?`${(g.realBoard&&g.inning>(g.boardScheduledInnings??g.totalInnings)||g.inning>g.totalInnings&&(g.loadedStart||g.apbcFixtureId||g.npbPostseason))?'延長 ':''}${g.inning}回${g.half==='top'?'表':'裏'} · ${def?'投球':'打撃'}`:g.mode==='pitching'?'ピッチング練習':g.mode==='derby'?'ホームランダービー':g.career?`${g.inning}回${def?'表 · 登板':'裏 · 自分の打席'}`:'打撃練習';
   if(g.inMatch){const countKey=[g.balls,g.strikes,g.outs,g.outsNeeded].join('/');if($('count').dataset.state!==countKey){$('count').dataset.state=countKey;$('count').innerHTML=[['B',g.balls,3,'b'],['S',g.strikes,2,'s'],['O',g.outs,g.outsNeeded||3,'o']].map(([l,n,max,cl])=>`<div class="count-group ${cl}"><span>${l}</span>${Array.from({length:max},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div>`).join('');$('count').setAttribute('aria-label',`${g.balls}ボール ${g.strikes}ストライク ${g.outs}アウト`);}}else{$('count').dataset.state='';$('count').innerHTML=`<span>${g.session.hits} HITS</span>`;}
   $('bases').hidden=!g.inMatch;[...$('bases').children].forEach((e,i)=>e.classList.toggle('on',g.bases[i]));$('bases').setAttribute('aria-label',g.bases.some(Boolean)?g.bases.map((b,i)=>b?`${i+1}塁`:null).filter(Boolean).join('・')+'に走者':'走者なし');
   $('role-tag').textContent=g.realBoard?(field?'REAL BOARD':def?'PITCHING MACHINE':'BATTING / YOU'):g.umpireMode?'UMPIRE / YOU':field?'LIVE FIELD':def?'PITCHING / YOU':'BATTING / YOU';$('role-tag').classList.toggle('pitching',def);
   const chipPitch=field||g.phase==='result'?(g.lastPitch||g.pitch):g.pitch;
   const pitchVisible=!!chipPitch&&(def?['pitch','miss','field','result','abs-call']:['miss','field','result','abs-call']).includes(g.phase)&&!(g.hardcore&&!def);
   $('pitch-label').textContent=pitchVisible?chipPitch.name:'';
   $('pitch-speed').textContent=pitchVisible?chipPitch.speed:'';
   const pitchDetail=$('pitch-detail');if(pitchDetail){if(pitchVisible&&chipPitch){const brk=chipPitch.breakCm??(chipPitch.bx!=null?Math.round(Math.hypot(chipPitch.bx,chipPitch.by||0)*20.4):null);pitchDetail.textContent=brk!=null?'変化'+brk+'cm'+(chipPitch.spinRpm?' · '+chipPitch.spinRpm.toLocaleString('ja-JP')+'rpm':''):'';}else pitchDetail.textContent='';}
   $('pitch-label').parentElement.hidden=!pitchVisible;
   updateAtBatChart(g,field);
   const absCount=$('abs-count');
   absCount.hidden=g.absRemaining===undefined;
   if(!absCount.hidden){
    $('abs-remaining').textContent=g.absRemaining;
    absCount.dataset.empty=String(g.absRemaining===0);
    absCount.setAttribute('aria-label','ABS 残り'+g.absRemaining+'回');
   }
   const wind=g.wind??g.park.wind??0,windHUD=$('wind-hud');
   $('wind-speed').textContent=Math.abs(wind).toLocaleString('ja-JP',{maximumFractionDigits:1});
   const fixedWind=g.park.customSpec?.windMode==='fixed'&&g.park.theme!=='dome',windAngle=fixedWind?g.park.customSpec.windDirection:null;
   windHUD.dataset.direction=wind?(fixedWind&&Math.cos(windAngle*Math.PI/180)<0||wind<0?'in':'out'):'calm';
   windHUD.setAttribute('aria-label',fixedWind?`風速 ${wind} m/s・風向 ${windAngle}°`:wind?(wind<0?'向かい風 ':'追い風 ')+Math.abs(wind)+' m':'無風');
   $('rain-overlay').hidden=!NightGame.rainLevel(g);
   $('batter-label').innerHTML=`${g.park.name}${wind?' · '+(fixedWind?`風 ${windAngle}°`:wind>0?'追い風':'向かい風'):''}${g.inMatch?' · '+(uiEscape(NightI18n.text(g.umpireName.startsWith('球審')?g.umpireName:'球審'))+(g.umpireName.startsWith('球審')?'':'：'+uiEscape(NightI18n.text(g.umpireName)))+' · '+uiEscape(NightI18n.text(g.umpireLabel||'ゾーン標準'))):''}${g.weather&&g.weather!=='clear'?' · '+g.weatherLabel:''}　${def?g.pitcher.name+' <span class="stamina"><i style="width:'+(g.regularPlay?g.remainingFor(g.pitcher):g.stamina)+'%"></i></span> '+(g.regularPlay?g.pitchingLine(g.pitcher)?.pitches||0:g.session.thrown)+'球':(g.isFixture?g.pitcher.name+' '+(g.pitchingStats?.[g.pitcher.id]?.pitches||0)+'球':'')}`;
   $('difficulty-label').textContent=g.cpuLevel?('CPU '+(CPU_LEVEL_CHOICES.find(([v])=>v===g.cpuLevel)?.[1]||'')):g.difficulty.toUpperCase();
   $('control-hint').textContent=g.umpireMode?'判定（ボール／ストライク、セーフ／アウト）だけ操作できます':def?'画面で狙い、離して投げる':'押したまま狙い、離して打つ';
   $('swing').disabled=halfDone||g.paused||!!g.umpireMode||!!g.spectate||(def?g.phase!=='aim':g.phase!=='pitch');
   $('action-label').textContent=def?'PITCH':'SWING';$('action-hint').textContent=def?'離して投球':'離してスイング';$('swing-icon').innerHTML=svg(def?'ball':'bat');
   $('pitch-status').textContent=field?(g.realBoard?'ボールの行方で判定':NightMatchQuality.fieldStatus(g)||'プレー中'):g.phase==='aim'?(def?'球種を選び、コースを指定':'打撃位置を狙う'):g.phase==='pitch'?(def?'投球中 · 打者との勝負':'カーソルをボールのコースへ！'):g.phase==='windup'?'投球モーション…':'次の1球へ';
   g.battingAssist=(g.onlineDerby?online?.derbyConfig?.battingAssist:settings.battingAssist)&&g.career?.difficulty!=='expert';$('game').classList.toggle('batting-touch',!def);$('game').classList.toggle('pitching-touch',def);$('game').classList.toggle('in-play',field);$('thumb-hint').hidden=field||halfDone;$('release-label').textContent=def?'離して投げる':'離して打つ';$('game-canvas').setAttribute('aria-label',def?'球場を押したままコースを狙い、指を離して投球':'球場を押したまま狙い、指を離してスイング');
   // Do not build or expose the opponent's repertoire in ordinary offline matches.
   const readOnly=!def,hideOpponentDeck=readOnly&&g.qualityMatch&&!g.onlineGame&&!g.mirror;
   const showPitchDeck=!hideOpponentDeck&&!field&&!g.broadcastIntro&&!g.umpireMode&&!g.spectate&&!g.derby&&(def?g.phase==='aim'&&!g.autoDefense:['aim','windup','pitch','miss'].includes(g.phase)&&!g.autoBatting);
   $('pitch-deck').classList.toggle('opponent-repertoire',readOnly);$('pitch-deck').hidden=!showPitchDeck||halfDone;renderPitchDirections(g,!$('pitch-deck').hidden);$('bat-options').hidden=!!g.derby||halfDone||def||!!g.umpireMode||!!g.spectate||!!g.autoBatting;$('ibb').hidden=!g.canIntentionalWalk||onlineInputBlocked();$('bat-options').dataset.batterHand=g.battingHand;document.querySelector('.controls').classList.toggle('defending',def);
   if(g.derby){g.power=true;g.bunt=false;}
   const power=!!g.power,bunt=!!g.bunt,styleLocked=def||g.phase!=='aim';$('contact').hidden=styleLocked;$('power').hidden=styleLocked;$('bunt').hidden=styleLocked||g.mode==='derby'||g.realBoard;for(const id of ['contact','power','bunt'])$(id).disabled=styleLocked;const stealable=!def&&g.stealAvailable;$('steal').hidden=!stealable;$('steal').classList.toggle('selected',!!g.steal);$('steal').setAttribute('aria-pressed',String(!!g.steal));$('bunt').classList.toggle('selected',bunt);$('bunt').setAttribute('aria-pressed',String(bunt));$('contact').classList.toggle('selected',!power&&!bunt);$('power').classList.toggle('selected',power);$('power').classList.toggle('power-mode',power);$('contact').setAttribute('aria-pressed',String(!power&&!bunt));$('power').setAttribute('aria-pressed',String(power));$('swing').classList.toggle('power-active',power&&!def);updatePad();
   updateRunningUI(g);updateDefenseShifts(g);
   const auto=g.autoDefense&&def,speed=auto?g.defenseSpeed:g.fieldSpeed;$('field-speed').hidden=!!g.realBoard||!!g.derby||!!g.umpireMode;$('field-speed').textContent=`${auto?'自動守備':'打球後'} ×${speed}`;$('field-speed').classList.toggle('active',speed===2);$('field-speed').setAttribute('aria-pressed',String(speed===2));$('field-speed').setAttribute('aria-label',auto?'自動守備の速度を切り替え':'打球後の速度を切り替え');$('auto-defense').hidden=!!g.realBoard||!!g.onlineGame||!g.isFixture||!def||g.phase==='ended'||!!g.umpireMode;$('auto-defense').textContent=auto?'手動に戻す':'守備を自動で進行';$('auto-defense').setAttribute('aria-pressed',String(!!auto));$('game').classList.toggle('auto-defense',!!auto);document.querySelector('.controls').classList.toggle('left-handed',settings.leftHanded);
   $('game').classList.toggle('career-running-match',g.mode==='career-bat');
   updatePlayerHUD($('player-card'),$('pitcher-card'),derbyWatch?.game||g.onlineDerby&&online?.derbySpectator||g);
   globalThis.NightCard26?.hud(g,$('player-card'),$('pitcher-card'));
   if(g.centerFieldView&&g.phase==='aim')renderPitchDirections.controller?.refreshLayout();
   $('game').classList.toggle('derby-active',!!g.derby);$('game').classList.toggle('derby-viewing',!!derbyWatch||!!(g.onlineDerby&&online?.derbyContest&&!onlineDerbyMyTurn()));
   $('practice-tool').hidden=!['practice','pitching'].includes(g.mode);$('practice-tool').disabled=g.phase==='field';$('tactics-tool').hidden=!!g.realBoard||!g.inMatch||!!g.umpireMode;updateAbsUI(g);checkpoint();
 }
 // A second tap clears the current shift. Send the resulting absolute
 // alignment, not a toggle command, so delayed/repeated packets are safe.
 function defenseSituation(g){
  const alignment=g.situationalDefenseAlignment;
  return alignment==='double'?['double','ゲッツー','二塁を素早くカバー']:alignment==='outfield-in'?['outfield-in','外野前進','外野手を浅く配置']:['speed','俊足警戒','内野手を前に配置'];
 }
 function nextDefenseAlignment(g,alignment){return g.defense===alignment?'normal':alignment;}
 function updateDefenseShifts(g){
  const el=$('defense-shifts');
  el.hidden=!g.canChangeDefense||review.playback||onlineInputBlocked();
  const [alignment,label]=defenseSituation(g),button=el.querySelector('[data-situational-alignment]');
  if(button&&(button.dataset.alignment!==alignment||button.dataset.label!==label)){
   button.dataset.alignment=alignment;button.dataset.label=label;button.textContent=window.NightI18n?.text(label)??label;
  }
  for(const b of el.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.alignment===g.resolveDefenseAlignment(g.defense)));
 }
 $('defense-shifts').addEventListener('click',e=>{
  const b=e.target.closest('[data-alignment]');if(!b||!game||review.playback||onlineInputBlocked())return;
  if(game.setDefenseAlignment(nextDefenseAlignment(game,b.dataset.alignment))){sound('tap');updateDefenseShifts(game);if(onlineMatchActive()&&online.role==='host')onlineTick(game,true);}
 });
 function updateRunningUI(g){
  const available=!g.realBoard&&(g.isFixture||g.mode==='career-bat')&&!g.umpireMode,playing=!!g.field&&['field','result'].includes(g.phase);
  const mode=$('running-mode'),label=NightI18n.text(`走塁：${g.manualRunning?'手動':'自動'}`);if(mode.hidden!==!available)mode.hidden=!available;if(mode.textContent!==label)mode.textContent=label;
  const pressed=String(!!g.manualRunning),disabled=!!(playing||g.paused);if(mode.getAttribute('aria-pressed')!==pressed)mode.setAttribute('aria-pressed',pressed);if(mode.disabled!==disabled)mode.disabled=disabled;
  const active=g.manualPlay&&!review.playback;
  const selected=new Set(g.selectedRunnerIds()),actionsHidden=!active||!selected.size;if($('run-actions').hidden!==actionsHidden)$('run-actions').hidden=actionsHidden;
  for(const [id,dir] of [['run-advance',1],['run-return',-1]])$(id).classList.toggle('run-boost',active&&g.field.runners.some(r=>selected.has(r.id)&&r.runBoost>0&&Math.sign((r.command??r.progress)-r.progress)===dir));
  renderRunnerMap($('runner-map'),g,!review.playback&&!onlineInputBlocked());$('game').classList.toggle('manual-running',active);
 }
 function chooseRunningMode(manual){
  if(game&&screen==='game'){
   if(game.realBoard)return;
   // Settings pause the game; changing mode still waits until the current play ends.
   if(game.field&&['field','result'].includes(game.phase)){toast('走塁モードは次の投球前に変更できます');return;}
   game.manualRunning=manual;
  }
  if(career&&!worldActive&&(game?.career||screen==='career')){career.manualRunning=manual;saveCareer();}
  else{settings.manualRunning=manual;settings.runningModeChosen=true;}
  save();if(game?.mirror)game.mirrorSend?.({t:'running-mode',manual});
  if(game)updateUI();
 }
 $('running-mode').onclick=()=>{if(game)chooseRunningMode(!game.manualRunning);};
 bindRunnerMap($('runner-map'),()=>game,()=>{sound('tap');if(onlineMatchActive()&&online.role==='host')onlineTick(game,true);},()=>!review.playback&&!onlineInputBlocked());
 const runButton=action=>{if(!game||review.playback||onlineInputBlocked())return;if(game.tapRunningButton(action))sound('tap');};
 $('run-advance').onclick=()=>runButton('advance');
 $('run-return').onclick=()=>runButton('return');
 function updatePad(){if(!game)return;$('pad-label').textContent=game.defending?'スライドでコースを指定':'スライドで微調整';}
 function updateStyle(){if(game)updateUI();}
 function commit(g,abandoned=false){if(saved||g.challenge||g.stadiumTry)return;if(g.variety){saved=true;if(!g.onlineGame&&!g.ctFixture)try{localStorage.removeItem(varietySaveKey);}catch{}return;}if(g.realBoard){saved=true;if(!g.onlineGame&&!g.ctFixture)try{localStorage.removeItem(boardSaveKey);}catch{}return;}if(g.derby?.festival){saved=true;return;}saved=true;if(g.mode==='match'&&!g.apbcFixtureId)clearCheckpoint();const s=g.session;records.hits+=s.hits;records.hr+=s.hr;records.perfect+=s.perfect;records.maxDistance=Math.max(records.maxDistance,s.maxDistance);records.grandSlam ||= !!s.grandSlam;records.ks+=s.ks;records.thrown+=s.thrown;if(g.mode==='practice'){records.practicePitches+=s.pitches;records.practiceHits+=s.hits;records.practiceHr+=s.hr;records.practiceMaxDistance=Math.max(records.practiceMaxDistance,s.maxDistance);}if(g.mode==='pitching'){records.practiceThrown+=s.thrown;records.practiceKs+=s.ks;}
   if(g.isFixture&&!abandoned){records.games++;if(g.userScore>g.opponentScore){records.wins++;records.winStreak=(records.winStreak||0)+1;records.bestStreak=Math.max(records.bestStreak||0,records.winStreak);}else if(g.userScore<g.opponentScore)records.winStreak=0;if(g.homeScore===g.awayScore)records.draws++;}
   if(g.mode==='derby'&&!abandoned){records.bestTimedDerby=Math.max(records.bestTimedDerby,...g.derby.rounds.flat().map(m=>m.normal[m.entrants.findIndex(e=>e.user)]??0));records.bestTimedDerbyDistance=Math.max(records.bestTimedDerbyDistance,s.maxDistance);}recordRoomCommit(g,abandoned);save();
 }
 let careerTotals=null;
 function loadTotals(){if(careerTotals)return careerTotals;try{careerTotals=JSON.parse(localStorage.getItem('nightball.careerTotals')||'{"rows":{}}');}catch{careerTotals={rows:{}};}careerTotals.rows??={};return careerTotals;}
 function foldCareerTotals(g){
   if(g._totalsFolded)return;g._totalsFolded=true;
   const store=loadTotals();
   for(const side of ['home','away']){
    const club=g.teams[side];if(!club)continue;
    const find=id=>[...club.batters,...club.pitchers].find(p=>p.id===id);
    const row=id=>{const p=find(id);if(!p)return null;const r=store.rows[id]||(store.rows[id]={name:p.name,clubId:club.id,pa:0,ab:0,h:0,doubles:0,triples:0,hr:0,rbi:0,bb:0,k:0,outs:0,pk:0,runs:0,earned:0,games:0});r.name=p.name;r.clubId=club.id;return r;};
    for(const [id,b] of Object.entries(g.box||{})){const r=row(id);if(!r)continue;r.games++;for(const k of ['pa','ab','h','doubles','triples','hr','rbi','bb','k'])r[k]+=b[k]||0;if(g.totalInnings>=3){r.rispAb=(r.rispAb||0)+(b.rispAb||0);r.rispH=(r.rispH||0)+(b.rispH||0);}}
    for(const [id,s] of Object.entries(g.pitchingStats||{})){const r=row(id);if(!r)continue;r.outs+=s.outs||0;r.pk+=s.k||0;r.runs+=s.runs||0;r.earned+=s.earned??s.runs??0;}
    if(g.totalInnings===9){const used=side===g.userSide?g.usedPitchers:g.usedCpuPitchers;const sp=club.pitchers[used?.[0]];if(sp){const r=row(sp.id);if(r){const s=g.pitchingStats[sp.id]||{};r.gs=(r.gs||0)+1;if((s.outs||0)>=18&&(s.earned??s.runs??99)<=3)r.qs=(r.qs||0)+1;}}}
   }
   try{localStorage.setItem('nightball.careerTotals',JSON.stringify(store));}catch{}
 }
 function totalsModal(){
   const rows=Object.values(loadTotals().rows);
   const bat=rows.filter(r=>r.ab>=10).sort((a,b)=>b.h/Math.max(1,b.ab)-a.h/Math.max(1,a.ab)).slice(0,15);
   const pow=rows.filter(r=>r.pa>0).sort((a,b)=>b.hr-a.hr||b.rbi-a.rbi).slice(0,10);
   const pit=rows.filter(r=>r.outs>=9).sort((a,b)=>a.earned*27/Math.max(1,a.outs)-b.earned*27/Math.max(1,b.outs)).slice(0,15);
   const row=(r,main)=>`<div class="career-list-row"><div><b>${r.name}</b><small>${matchClub(r.clubId)?.short||''} · ${r.games}試合</small></div><strong>${main}</strong></div>`;
   const saber=NightGame.saberMetrics(rows);
   const opsRows=rows.filter(r=>r.ab>=10).sort((a,b)=>saber.calc(b).ops-saber.calc(a).ops).slice(0,10);
   const rispRows=rows.filter(r=>(r.rispAb||0)>=5).sort((a,b)=>saber.calc(b).risp-saber.calc(a).risp).slice(0,10);
   const warRows=rows.filter(r=>r.pa>0).sort((a,b)=>saber.calc(b).batWar-saber.calc(a).batWar).slice(0,10);
   const qsRows=rows.filter(r=>(r.gs||0)>=3).sort((a,b)=>saber.calc(b).qsRate-saber.calc(a).qsRate).slice(0,10);
   modal(`${modalTitle('','選手通算成績（全モード）')}<p class="modal-note">対戦・ペナント・APBC・トーナメントなど、全モードの試合を通算した個人成績です。</p><h3 class="arcade-section-title">打率（10打数以上）</h3>${bat.map(r=>row(r,(r.h/r.ab).toFixed(3).replace(/^0/,'')+' · '+r.hr+'本塁打 · '+r.rbi+'打点')).join('')||'<p class="modal-note">まだ記録がありません</p>'}<h3 class="arcade-section-title">本塁打</h3>${pow.map(r=>row(r,r.hr+'本 · '+r.rbi+'打点')).join('')||'<p class="modal-note">まだ記録がありません</p>'}<h3 class="arcade-section-title">OPS（10打数以上）</h3>${opsRows.map(r=>row(r,saber.calc(r).ops.toFixed(3)+' · 出塁率 '+saber.calc(r).obp.toFixed(3).replace(/^0/,''))).join('')||'<p class="modal-note">まだ記録がありません</p>'}<h3 class="arcade-section-title">得点圏打率（得点圏5打数以上）</h3>${rispRows.map(r=>row(r,saber.calc(r).risp.toFixed(3).replace(/^0/,'')+' · '+r.rispH+'/'+r.rispAb)).join('')||'<p class="modal-note">まだ記録がありません</p>'}<h3 class="arcade-section-title">WAR相当（打者）</h3>${warRows.map(r=>row(r,saber.calc(r).batWar.toFixed(1))).join('')||'<p class="modal-note">まだ記録がありません</p>'}<h3 class="arcade-section-title">防御率（3投球回以上）</h3>${pit.map(r=>row(r,(r.earned*27/r.outs).toFixed(2)+' · '+r.pk+'奪三振')).join('')||'<p class="modal-note">まだ記録がありません</p>'}<h3 class="arcade-section-title">QS率（9回制・先発3試合以上）</h3>${qsRows.map(r=>row(r,Math.round(saber.calc(r).qsRate*100)+' % · '+r.qs+'/'+r.gs+' QS')).join('')||'<p class="modal-note">まだ記録がありません</p>'}<p class="modal-note">WAR相当はゲーム独自の換算です（打者はwOBA、投手は防御率と投球回をもとに算出）。得点圏は3回制以上の試合、QSは9回制の試合の先発のみ集計します。</p><button class="primary-button" data-action="close">閉じる</button>`,'totals');
 }
 let customTourney=null,ctPicks=[],ctBoard=false,ctVariety=false;
 function loadCustomTourney(){if(customTourney)return customTourney;try{customTourney=JSON.parse(localStorage.getItem(ctVariety?'nightball.varietyCup':ctBoard?'nightball.realBoardCup':'nightball.customTournament')||'null');}catch{customTourney=null;}return customTourney;}
 function saveCustomTourney(){try{localStorage.setItem(ctVariety?'nightball.varietyCup':ctBoard?'nightball.realBoardCup':'nightball.customTournament',JSON.stringify(customTourney));}catch{}}
 function customTourneyHub(board=false,variety=false){if(ctBoard!==board||ctVariety!==variety){ctBoard=board;ctVariety=variety;customTourney=null;}if(loadCustomTourney())customTourneyModal();else{ctPicks=[];ctSetupModal();}}
 function ctSetupModal(){
   modal(`${modalTitle('',ctVariety?'バラエティ野球 大会':ctBoard?'リアル野球盤 大会':'勝ち抜きトーナメント')}<p class="modal-note">8球団を選んでください（選んだ順がシード順、5イニング制）。選択中 ${ctPicks.length}/8${ctPicks.length?'：'+ctPicks.map(id=>NightTeams.get(id)?.short||'').join('、'):''}</p>${[['CPBL',NightTeams.all],['NPB',NightTeams.npb],['KBO',NightTeams.kbo],...((ctBoard||ctVariety)&&NightTeams.custom?.length?[['カスタム',NightTeams.custom]]:[])].map(([label,list])=>`<h3 class="arcade-section-title">${label}</h3><div class="team-select-grid">${list.map(c=>`<button data-ct-club="${c.id}" class="${ctPicks.includes(c.id)?'selected':''}">${clubBadge(c.id)}<strong>${c.short}</strong></button>`).join('')}</div>`).join('')}<button class="primary-button" data-action="ct-start" ${ctPicks.length===8?'':'disabled'}>トーナメント開始</button><button class="secondary-button" data-action="close">閉じる</button>`,'ct-setup');
 }
 function ctCurrent(){const t=loadCustomTourney();if(!t||t.champion)return null;const round=t.rounds[t.rounds.length-1],m=round.find(x=>!x.winner);return m?{round:t.rounds.length-1,match:m}:null;}
 function ctAdvance(){const t=customTourney,round=t.rounds[t.rounds.length-1];if(!round.every(m=>m.winner))return;if(round.length===1){t.champion=round[0].winner;return;}const next=[];for(let i=0;i<round.length;i+=2)next.push({home:round[i].winner,away:round[i+1].winner,winner:null,hs:null,as:null});t.rounds.push(next);}
 function customTourneyModal(){
   const t=loadCustomTourney();if(!t){ctPicks=[];ctSetupModal();return;}
   const names={4:'準々決勝',2:'準決勝',1:'決勝'},cur=ctCurrent();
   modal(`${modalTitle('',ctVariety?'バラエティ野球 大会':ctBoard?'リアル野球盤 大会':'勝ち抜きトーナメント')}${t.champion?`<p class="career-status-line">優勝: ${NightTeams.get(t.champion).name}</p>`:''}${t.rounds.map(round=>`<h3 class="arcade-section-title">${names[round.length]||'ラウンド'}</h3>${round.map(m=>`<div class="career-list-row"><div><b>${NightTeams.get(m.away)?.short||''} ${m.as??'–'} - ${m.hs??'–'} ${NightTeams.get(m.home)?.short||''}</b><small>${m.winner?'勝者: '+NightTeams.get(m.winner).name+(m.drawn?'（引き分けのためシード順で進出）':''):'未実施'}</small></div></div>`).join('')}`).join('')}${cur?`<button class="primary-button" data-action="ct-play">次の試合をプレイ: ${NightTeams.get(cur.match.away).short} vs ${NightTeams.get(cur.match.home).short}（あなたは${NightTeams.get(cur.match.home).short}）</button>`:''}<button class="secondary-button" data-action="ct-reset">トーナメントを破棄</button><button class="secondary-button" data-action="close">閉じる</button>`,'ct-bracket');
 }
 function playCustomTourney(){
   const cur=ctCurrent();if(!cur)return;
   const m=cur.match,home=NightTeams.get(m.home),away=NightTeams.get(m.away);
   closeModal(false);unlockAudio();lastMode=ctVariety?'variety':ctBoard?'board':'match';saved=false;if(!ctBoard&&!ctVariety)clearCheckpoint();
   game=new NightGame('match',settings.difficulty,onEvent,{realBoard:ctBoard,variety:ctVariety?(customTourney.variety||varietyPrefs.config):null,clubs:{home,away},homeTeamId:m.home,awayTeamId:m.away,userHome:true,innings:5,park:home.park,pitcher:0,opponentPitcher:0,order:home.startingOrder,fielding:home.startingFielding,defenseSpeed:settings.defenseSpeed,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,battingAssist:settings.battingAssist,tiebreak:true});
   game.ctFixture={round:cur.round};
   activateGame();updateStyle();updateUI();
 }
 function finishCustomTourney(g){
   const t=loadCustomTourney();if(!t)return;
   const m=t.rounds[g.ctFixture.round]?.find(x=>!x.winner);
   if(m){m.hs=g.homeScore;m.as=g.awayScore;m.drawn=g.homeScore===g.awayScore;m.winner=g.homeScore>g.awayScore?m.home:g.awayScore>g.homeScore?m.away:m.home;ctAdvance();saveCustomTourney();}
   home();customTourneyModal();
 }
 // ---------- Online play: host runs the game, guest sends decisions (PeerJS/WebRTC) ----------
 let online=null;
 // v218: the host owns all transitions; a lock carries a monotonic
 // epoch so late inputs and delayed host controls cannot cross a stop.
 const APP_BUILD_VERSION=428;
 // Both peers must share the same registered players, attributes and pitch velocities.
 // The transport codec remains v272; this is gameplay compatibility only.
 const ONLINE_SYNC_VERSION=422,ONLINE_CHALLENGE_MS=3000;
 const onlineMatchActive=()=>!!(online?.started&&online.sync&&game?.onlineGame&&!game.onlineDerby&&game.phase!=='ended');
 const onlineOwnsMenu=()=>onlineMatchActive()&&!online.sync.disconnected&&!online.sync.recovering&&online.sync.lock?.kind==='menu'&&online.sync.lock.owner===online.role&&!online.sync.lock.done?.[online.role]&&!online.sync.lock.releasing;
 const onlineInputBlocked=()=>!!game?.startBlocked||onlineMatchActive()&&(!!online.sync.lock||!!online.sync.disconnected||!!online.sync.recovering);
 function onlineInitSync(o){o.stateCache=null;o.remoteState=null;o.stateSeq=0;o.lastRemoteSeq=0;o.lastFullAt=0;o.lastStateAt=0;o.lastStatePhase='';o.fieldBase=null;o.fieldBaseSeq=0;o.remoteFieldBase=null;o.remoteFieldBaseSeq=0;o.lastPoseAt=0;o.poseSeq=0;o.lastPoseStamp=-Infinity;o.lastPoseKey='';o.lastStateKey='';o.sync={epoch:0,serial:0,lock:null,request:null,localIntent:null,decision:null,localDecision:null,subPending:null,subSerial:0,lastRx:performance.now()};game.onlineDecisionManaged=true;}
 let fieldBreak=null;
 let glideVoice=null;
 function playGlideVoice(){
  if(!settings.sound||!settings.characterVoice||!settings.characterVoiceVolume||document.hidden)return;
  try{
   glideVoice??=new Audio('./assets/audio/momonga-run.mp3');
   glideVoice.volume=settings.characterVoiceVolume/100;
   glideVoice.currentTime=0;
   glideVoice.play().catch(()=>{});
  }catch{} // Audio may be unavailable on this device.
 }
 function endFieldBreak(){
  glideVoice?.pause();glideVoice=null;
  fieldBreak?.close();fieldBreak=null;
 }
 let solo=null,reserved=null,liveBall=null;
 function canVisit(){
  return screen==='game'&&game?.mode==='match'&&!game.realBoard&&!game.variety&&!game.career&&!game.spectate&&!game.umpireMode&&!game.stadiumTry&&!game.challenge&&!game.fastForward&&!game.startBlocked&&renderer.animatePlayer&&!renderer._lossView;
 }
 function soloStart(menu){
  solo={game,role:'host',solo:true,sync:{epoch:0,lock:{kind:'break',menu,id:-1}},session:{canSendState:()=>false,send:()=>false}};
  game.paused=true;
 }
 function book(side){
  if(!liveBall||reserved)return;
  reserved={game,side,ball:liveBall};
 }
 function trackBall(now){
  if(!canVisit()){liveBall=reserved=null;return;}
  const g=game;
  if(liveBall?.game!==g||['aim','windup','pitch','ended','change','intro'].includes(g.phase))liveBall=reserved=null;
  if(g.phase==='field'&&g.hit&&g.hit.exitKmh>0&&!g.field?.pitchLoose&&g.hit.kind!=='foul'&&!g.field?.foul){
   liveBall??={game:g,key:now};
  }
  if(!liveBall)return;
  if(g.field?.foul||g.hit?.kind==='foul'){liveBall=reserved=null;return;}
  if(g.baseCall)liveBall.base=g.baseCall.base;
  if(!liveBall.base&&playFeedback.baseVerdicts?.length)liveBall.base=playFeedback.baseVerdicts.at(-1)?.base;
  if(g.phase==='result')liveBall.result??=now;
  if(!reserved||g.paused||!ready(g)||review.playback||playFeedback.pendingReplay||!$('modal').hidden||
     playFeedback.scoreTime>0||playFeedback.callTime>0||playFeedback.resultTime>0)return;
  if(onlineMatchActive()&&(online.role!=='host'||onlineInputBlocked()||online.sync.decision))return;
  const menu=setup(g,reserved.side,liveBall.base);
  reserved=null;liveBall.used=true;
  if(onlineMatchActive())onlineAcquire('break','host',menu);else soloStart(menu);
 }
 function bookable(){
  return canVisit()&&liveBall?.game===game&&!liveBall.used&&!game.paused&&!review.playback&&
   !game.field?.foul&&(game.phase==='field'||game.phase==='result'&&performance.now()-liveBall.result<2000);
 }
 function breakTurn(){
  if(canVisit()&&!document.hidden&&$('modal').hidden&&!game.paused&&!review.playback&&!game.broadcastIntro){
   if(bookable()&&!reserved&&
      (!onlineMatchActive()||(online.role==='host'?online.guestBreak:online.remoteState?.canBreak)))
    return {card:$('pitcher-card'),delay:1000,key:'live'+liveBall.key};
   if(!onlineMatchActive()&&!game.mirror&&['aim','windup'].includes(game.phase)&&!game.pitch?.delivered)
    return {card:$(game.defending?'pitcher-card':'player-card'),delay:game.defending?850:450,key:'solo'+game.plateAppearanceKey};
  }
  if(screen!=='game'||!onlineMatchActive()||!online.session?.open||onlineInputBlocked()||
     !renderer.animatePlayer||renderer._lossView||game.paused||game.realBoard||game.spectate||
     game.phase!=='aim'||game.pitch||game._mirrorThrew||game._mirrorIbbPending||game.broadcastIntro||game.variety?.window||
     !$('modal').hidden||document.hidden||review.playback||playFeedback.pendingReplay||
     online.sync.localIntent||online.sync.request||online.sync.decision)return;
  const o=online,host=o.role==='host';
  if(!(host?o.guestBreak:o.remoteState?.canBreak))return;
  const seq=host?o.pitchSeq:o.remotePitchSeq;
  return {card:$(game.defending?'pitcher-card':'player-card'),
   key:[o.sync.epoch,seq,game.plateAppearanceKey,game.pitcher.id,game.balls,game.strikes].join('|')};
 }
 bindNameHold(breakTurn,()=>{
  if(bookable()){
   if(onlineMatchActive()&&online.role==='guest')onlineSendGameInput({t:'reserve-field'});
   else book(game.userSide);
   return;
  }
  if(!onlineMatchActive()){soloStart(null);return;}
  if(online.role==='host')onlineAcquire('break','host');
  else onlineSendGameInput({t:'break-request',turn:breakTurn().key});
 });
 function renderFieldBreak(now){
  if(solo&&(solo.game!==game||screen!=='game'||onlineMatchActive())){solo.game.paused=false;solo=null;endFieldBreak();}
  trackBall(now);
  const o=solo||online,l=o?.sync?.lock;
  if(solo&&l.releasing){endFieldBreak();game.paused=false;solo=null;updateUI();return false;}
  if(fieldBreak&&(fieldBreak.game!==game||fieldBreak.id!==l?.id||screen!=='game'||l?.releasing||
     o.sync.disconnected||o.sync.recovering||!solo&&!onlineMatchActive()))endFieldBreak();
  if(!solo&&!onlineMatchActive()||l?.kind!=='break'||l.releasing||o.sync.disconnected||o.sync.recovering)return false;
  const finish=id=>{
   if(o.solo){o.sync.lock.releasing=true;return;}
   if(o.role==='host')onlineMarkDone('host',id);
   else o.session.send({t:'sync-done',epoch:o.sync.epoch,id});
  };
  try{
  if(!fieldBreak){
   globalThis.NightInputTiming?.reset(game,'pause');
   renderPitchDirections.controller?.dismiss();
   game.touch=null;
   fieldBreak=l.menu?.players?arena(game,o,finish,sound,settings.sound&&settings.tts,playGlideVoice):createBreak(game,o,finish,playGlideVoice);
  }
   if(renderer._lossView)throw Error('3D context lost');
   fieldBreak.step(now);
   renderer.render(game,now,fieldBreak);
  }catch(error){
   console.warn('Interrupted field view',error);
   endFieldBreak();finish(l.id);
  }
  if(o.solo){
   if(l.releasing){endFieldBreak();game.paused=false;solo=null;updateUI();}
  }else onlineTick(game);
  return true;
 }
 function onlineWait(label){
  if(modalKind==='online-hold'&&$('modal-content').querySelector('[role=status]')?.textContent===label)return;
  modal(`${modalTitle('','試合一時停止',false)}<p class="career-status-line" role="status">${label}</p><p class="modal-note">試合は停止中です。</p>`,'online-hold');
 }
 function onlineOpenMenu(intent){
  if(!onlineOwnsMenu())return;
  const k=intent?.kind||'pause';
  if(k==='box')boxModal(...(intent.args||[]));else if(k==='bench')benchModal();else if(k==='settings')settingsModal();else if(k==='roster')rosterModal(...(intent.args||[]));else if(k==='history')historyModal();else if(k==='tactics')tacticsModal();else if(k==='howto')howto();else pause();
 }
 function onlineRequestMenu(kind,args=[]){
  const o=online;if(!onlineMatchActive()||o.sync.disconnected||o.sync.recovering||o.sync.lock||o.sync.request||o.sync.localIntent)return;
  o.sync.localIntent={kind,args};const request={kind,owner:o.role};
  if(o.role==='host'){o.sync.request=request;onlineSyncTick();}else o.session?.send({t:'sync-menu',kind,epoch:o.sync.epoch});
  if(!o.sync.lock)toast('プレー終了後にタイムを取ります');
 }
 function onlineSafeMenu(g,kind){
  if(g.broadcastIntro)return false;
  return ['aim','intro','change'].includes(g.phase)&&!review.playback&&!playFeedback.pendingReplay&&(kind!=='bench'||g.substitutionWindow);
 }
 function onlineAcquire(kind,owner,menu=null){
  const o=online,g=game;if(!onlineMatchActive()||o.role!=='host'||o.sync.lock)return false;
  const lock={id:++o.sync.serial,kind,owner,menu,done:{host:false,guest:false},releasing:false};
  o.sync.lock=lock;o.sync.epoch++;o.delayQueue?.clear();g.paused=true;g.touch=null;
  onlineTick(g,true);
  if(kind==='menu'){if(owner==='host')onlineOpenMenu(o.sync.localIntent);else onlineWait(menu==='bench'?'相手が選手交代中です…':'相手がタイム中です…');}
  return true;
 }
 function onlineMarkDone(role,id){
  const o=online,l=o?.sync?.lock;if(!l||l.id!==id||l.releasing||l.kind==='menu'&&l.owner!==role)return;
  l.done[role]=true;
  if(l.kind==='break'||l.kind==='menu'||l.done.host&&l.done.guest)l.releasing=true;
  onlineTick(game,true);
 }
 function onlineFinishLocalLock(){
  const o=online,l=o?.sync?.lock;if(!l||l.done[o.role]||l.releasing)return;
  if(o.role==='host')onlineMarkDone('host',l.id);
  else{l.done.guest=true;o.session?.send({t:'sync-done',id:l.id,epoch:o.sync.epoch});}
  game.paused=true;onlineWait(l.kind==='replay'?'相手のリプレイ終了を待っています…':'同期を確認しています…');
 }
 function onlineRelease(id){
  const o=online,l=o?.sync?.lock;if(!l?.releasing||l.id!==id)return;
  o.sync.lock=null;o.sync.replayStart=null;o.sync.localIntent=null;o.sync.epoch++;
  game.paused=false;if(modalKind==='online-hold')closeModal(false);
  if(l.kind==='replay'&&game.phase==='play-review')game.phaseTime=Math.max(game.phaseTime,1400);
  onlineTick(game,true);updateUI();
 }
 function onlineApplyRemoteLock(s){
  const o=online,sync=o.sync;if(!sync||!Number.isInteger(s.epoch)||s.epoch<sync.epoch)return;
  const prev=sync.lock,l=s.lock||null,changed=prev?.id!==l?.id;
  if(l&&prev?.id===l.id&&prev.done.guest)l.done.guest=true;
  sync.epoch=s.epoch;sync.lock=l;sync.recovering=!!s.recovering||!!sync.awaitResume;game.paused=!!l||!!sync.disconnected||sync.recovering;
  if(!l){
   if(!sync.recovering&&modalKind==='online-reconnecting')closeModal(false);
   if(prev){sync.replayStart=null;sync.localIntent=null;sync.subPending=null;if(prev.kind==='replay'){stopReplay(false);review.clip=null;game.paused=!!sync.disconnected||sync.recovering;}if(modalKind==='online-hold')closeModal(false);}
   return;
  }
  if(changed&&l.kind!=='break'){
   if(l.kind==='menu'){
    if(l.owner==='guest')onlineOpenMenu(sync.localIntent||{kind:l.menu});
    else{sync.localIntent=null;onlineWait(l.menu==='bench'?'相手が選手交代中です…':'相手がタイム中です…');}
   }else{playFeedback.pendingReplay=false;onlineWait('リプレイを準備しています…');}
  }
  if(l.releasing){if(l.kind==='replay'){sync.replayStart=null;stopReplay(false);review.clip=null;}if(!review.playback)onlineWait('同期を確認しています…');o.session?.send({t:'sync-release-ack',id:l.id,epoch:sync.epoch});}
 }
 function onlineStartReplay(){
  const o=online;if(o.role!=='host'||o.sync.lock||!review.clip||!$('modal').hidden)return false;
  const clip=review.clip,frames=clip.frames,step=frames?Math.max(1,Math.ceil(frames.length/72)):1;
  const sampled=frames?frames.filter((_,i)=>i%step===0||i===frames.length-1).map(f=>({...f,trail:f.trail?.slice(-4)||[]})):undefined;
  // Both devices use exactly the same sampled recording and camera.
  const wire={pitch:clip.pitch,frames:sampled,hit:clip.hit,closeMoment:clip.closeMoment,highlight:clip.highlight,challenge:clip.challenge,view:NightMatchPolish.replayView(clip)};
  if(!onlineAcquire('replay','both'))return false;
  review.clip={...clip,...wire};
  o.sync.replayPreparedAt=performance.now();
  playFeedback.pendingReplay=false;
  onlineWait('リプレイを準備しています…');
  const id=o.sync.lock.id,epoch=o.sync.epoch;
  NightOnlineCodec.replayAsync('pack',wire).then(packed=>{
   if(online!==o||o.sync.lock?.id!==id||o.sync.lock.releasing||o.sync.recovering||o.sync.disconnected)return;
   const payload=JSON.stringify(packed),parts=payload.match(/[\s\S]{1,10000}/gu)||[];
   if(parts.length>100){onlineSkipReplay();return;}
   let index=0;
   const send=()=>{
    if(online!==o||o.sync.lock?.id!==id||o.sync.lock.releasing||o.sync.recovering||o.sync.disconnected)return;
    if(!o.session?.canSendState()){setTimeout(send,45);return;}
    if(o.session.send({t:'sync-replay-part',id,epoch,i:index,n:parts.length,data:parts[index]}))index++;
    if(index<parts.length)setTimeout(send,12);
   };send();
  }).catch(()=>{if(online===o&&o.sync.lock?.id===id)onlineSkipReplay();});
  return true;
 }
 function onlineBeginReplay(id){
  const o=online,l=o.sync.lock;if(!l||l.kind!=='replay'||l.id!==id||l.releasing||o.sync.replayStart)return;
  const lead=Math.max(120,Math.min(1200,(o.latency?.ewma||100)/2+100));
  const at=performance.now()+lead,offset=o.latency?.offset;
  o.sync.replayStart={id,at};
  o.session?.send({t:'sync-replay-start',id,epoch:o.sync.epoch,at:Number.isFinite(offset)?at+offset:null,lead:100});
 }
 function onlineReplayTick(now){
  const o=online,s=o.sync,l=s.lock;
  if(!l||l.kind!=='replay'||l.releasing||s.disconnected||s.recovering)return;
  const start=s.replayStart;
  if(!start){
   if(o.role==='host'&&now-s.replayPreparedAt>12000)onlineSkipReplay();
   return;
  }
  if(start.id!==l.id||start.started||now<start.at||l.done[o.role])return;
  start.started=true;
  if(modalKind==='online-hold')closeModal(false);
  if(launchReplayLocal()){review.playback.syncStart=start.at;}
  else onlineFinishLocalLock();
 }
 function onlineSkipReplay(){
  const o=online,l=o?.sync?.lock;
  if(!l||l.kind!=='replay'||l.releasing)return;
  if(o.role==='guest'){
   o.session?.send({t:'sync-replay-skip',id:l.id,epoch:o.sync.epoch});
   o.sync.replayStart=null;o.sync.replaySkippedId=l.id;o.sync.replayParts=null;stopReplay(false);review.clip=null;
   onlineWait('同期を確認しています…');return;
  }
  o.sync.replayStart=null;stopReplay(false);review.clip=null;
  l.done.host=l.done.guest=true;l.releasing=true;
  o.session?.send({t:'sync-replay-skip',id:l.id,epoch:o.sync.epoch});
  onlineWait('同期を確認しています…');onlineTick(game,true);
 }

 // Live home-run trot is separate from the synchronized replay lock. The
 // host moves the already-scored runners; the guest never simulates runs.
 function onlineSkipHomeRun(){
  const o=online,g=game;
  if(!onlineMatchActive()||onlineInputBlocked()||g.paused||!g.homeRunRunning)return false;
  if(o.role==='guest')return onlineSendGameInput({t:'home-run-skip',fsq:o.remoteState?.fsq});
  if(!g.skipHomeRunRun())return false;
  playFeedback.scoreTime=0;playFeedback.resultTime=0;$('scoring-chip').hidden=true;hideImpact();hideStageBanner();
  onlineTick(g,true);updatePlaySkip();
  return true;
 }

 function onlineDecisionVisible(kind){
  if(!onlineMatchActive())return true;
  const o=online,d=o.sync.decision;
  if(!d||d.kind!==kind||d.owner!==o.role||o.sync.lock||o.sync.disconnected||o.sync.recovering||game.paused||game.phase!==(kind==='abs'?'abs-call':'play-call')||document.hidden)return false;
  const now=performance.now();let local=o.sync.localDecision;
  if(!local||local.id!==d.id){local=o.sync.localDecision={id:d.id,shown:now,sent:false};if(o.role==='guest')o.session?.send({t:'sync-call-seen',id:d.id,epoch:o.sync.epoch});else d.seenAt=now;}
  if(local.sent)return false;
  if(now-local.shown<=ONLINE_CHALLENGE_MS)return true;
  // Reliable ordered delivery: the host must not resolve a guest's call
  // before either the challenge or the explicitly expired local window arrives.
  if(o.role==='guest'){local.sent=true;o.session?.send({t:'sync-call-pass',id:d.id,epoch:o.sync.epoch});}
  return false;
 }
 function onlineDecisionTick(){
  const o=online,g=game;if(!onlineMatchActive()||o.role!=='host')return;
  const sync=o.sync,kind=g.phase==='abs-call'?'abs':g.phase==='play-call'?'play':null;
  if(!kind){sync.decision=null;sync.localDecision=null;return;}
  const call=kind==='abs'?g.absCall:g.baseCall;if(!call)return;
  if(!sync.decision||sync.decision.call!==call){
   sync.decision={id:++sync.serial,kind,owner:call.cpu?'guest':'host',call,openedAt:performance.now(),seenAt:null};
   sync.localDecision=null;
  }
  const d=sync.decision,now=performance.now();
  // Uncapped measured RTT (the gameplay equalizer itself is capped at
  // 150 ms); the guest gets 3 seconds after it actually sees the call,
  // plus transport grace for the decision packet.
  const grace=d.owner==='guest'?Math.min(2500,Math.max(500,Math.ceil((o.latency?.ewma||350)*1.5))):0;
  if(sync.lock||sync.recovering||g.paused)return;
  if(d.owner==='host'&&d.seenAt!=null&&now-d.seenAt>=ONLINE_CHALLENGE_MS){
   onlinePassDecision(d);
  }else if(d.seenAt==null&&now-d.openedAt>15000||d.owner==='guest'&&d.seenAt!=null&&now-d.seenAt>ONLINE_CHALLENGE_MS+grace+12000){
   onlineSyncLost(); // never commit a decision the remote player did not see
  }
 }
 function onlinePassDecision(d){
  if(!d||online.sync.decision!==d||game.phase!==(d.kind==='abs'?'abs-call':'play-call'))return;
  if(d.kind==='abs')game.resolveAbsCall(false);else game.resolvePlayCall(false);
  online.sync.decision=null;online.sync.localDecision=null;
 }
 function onlineSyncLost(){if(!onlineMatchActive()||online.sync.disconnected)return;online.session?.send({t:'sync-lost'});onlinePeerGone();}
 let netMeterAt=0,netFrameMs=16.7,netStatsAt=0,netStatsBusy=false;
 function hideNetDetail(){const el=$('online-net-meter'),detail=$('online-net-detail');if(detail)detail.hidden=true;el?.setAttribute('aria-expanded','false');}
 function netDiagnosticsActive(){return !!(online?.started&&online.session&&game?.onlineGame&&!online.ended&&game.phase!=='ended'&&screen==='game');}
 function updateNetMeter(now,dt){
  const el=$('online-net-meter');if(!el)return;
  el.hidden=!netDiagnosticsActive();
  if(el.hidden){hideNetDetail();netFrameMs=16.7;return;}
  if(dt>0&&dt<1000)netFrameMs=netFrameMs*.92+dt*.08;
  if(now-netMeterAt<500)return;netMeterAt=now;
  const o=online,rtt=o.role==='host'?Math.round(o.latency?.ewma??0):o.lastRtt||0,stats=o.netStats||{};
  const ping=rtt||stats.rtt||0,jitter=Math.max(stats.jitter||0,o.peerJitter||0);
  el.dataset.quality=!o.session.open||ping>220||jitter>70?'poor':ping>110||jitter>30?'fair':ping?'good':'unknown';
  if(!$('online-net-detail').hidden){
   $('net-rtt').textContent=ping?ping+' ms':'—';
   $('net-fps').textContent=Math.round(1000/Math.max(1,netFrameMs));
   $('net-path').textContent=stats.path==='unknown'||!stats.path?'—':stats.path+(stats.fast?' · Fast':'');
   $('net-jitter').textContent=Math.round(jitter)+' ms';
   const kb=v=>Number.isFinite(v)?(v/1024).toFixed(1):'—';
   $('net-rate').textContent=kb(stats.txRate)+' / '+kb(stats.rxRate)+' KB/s';
   $('net-queue').textContent=kb(stats.queue)+' KB';
  }
  // Query browser ICE statistics only when the user opens the small panel.
  if(!$('online-net-detail').hidden&&!netStatsBusy&&now-netStatsAt>900&&o.session.sampleStats){
   netStatsAt=now;netStatsBusy=true;
   o.session.sampleStats().then(v=>{if(online===o)o.netStats=v;}).catch(()=>{}).finally(()=>{netStatsBusy=false;});
  }
 }
 $('online-net-meter').onclick=e=>{e.stopPropagation();const detail=$('online-net-detail');detail.hidden=!detail.hidden;$('online-net-meter').setAttribute('aria-expanded',String(!detail.hidden));netStatsAt=-Infinity;netMeterAt=0;};
 $('online-net-close').onclick=hideNetDetail;
 document.addEventListener('pointerdown',e=>{if(!$('online-net-detail').hidden&&!$('online-net-detail').contains(e.target)&&!$('online-net-meter').contains(e.target))hideNetDetail();});
 function onlineConnectionInterrupted(){
  const o=online;if(!o)return;
  if(game?.startBlocked){onlinePeerGone();return;}
  if(!onlineMatchActive()){if(game?.onlineDerby)onlinePeerGone();else{o.status='再接続しています…';onlineLobbyRefresh();}return;}
  const sync=o.sync;if(sync.disconnected||sync.recovering)return;
  sync.recovering=true;sync.awaitResume=o.role==='guest';sync.lastRx=performance.now();sync.recoveryAt=performance.now();
  o.delayQueue?.clear();game.paused=true;game.touch=null;if(game.mirror)game._sentSteal=undefined;
  if(review.playback)stopReplay(false);
  modal(`${modalTitle('','再接続中',false)}<p class="career-status-line">通信が一時的に切断されました。試合を停止して再接続しています。</p><button class="secondary-button" data-action="online-exit">ホームへ戻る</button>`,'online-reconnecting');
 }
 function onlineConnectionResumed(){
  const o=online;if(!o)return;
  if(!onlineMatchActive()){if(o.role==='host'&&game?.phase==='ended'&&o.lastEnd&&o.session?.open){o.endSent=o.session.send(o.lastEnd);return;}if(!o.started){o.status='再接続しました';if(o.role==='host')onlineSendLobbyConfig();else if(o.myClub)onlineSendClub();onlineLobbyRefresh();}return;}
  const sync=o.sync;if(sync.disconnected)return;
  if(!sync.recovering)onlineConnectionInterrupted();
  sync.lastRx=performance.now();sync.recoveryAt=performance.now();
  if(o.role!=='host'){o.session?.send({t:'sync-resume-request',epoch:sync.epoch});return;}
  // Discard transient menus/replays, not the game state. No play or
  // decision can continue until the guest has applied the new epoch.
  const replay=sync.lock?.kind==='replay';
  if(replay&&game.phase==='play-review')game.phaseTime=Math.max(game.phaseTime,1400);
  sync.lock=null;sync.request=null;sync.localIntent=null;sync.subPending=null;sync.replayStart=null;sync.replayParts=null;sync.decision=null;sync.localDecision=null;
  sync.epoch++;sync.resumeEpoch=sync.epoch;review.clip=null;playFeedback.pendingReplay=false;game.paused=true;
  o.stateCache=null;o.fieldBase=null;o.lastStateKey='';o.lastPoseAt=0;
  onlineTick(game,true);
  o.session?.send({t:'sync-resume',epoch:sync.epoch});
 }
 function onlineHeartbeat(){
  if(!onlineMatchActive()||online.sync.disconnected)return;
  const o=online,sync=o.sync,now=performance.now();
  if(sync.recovering){if(now-(sync.recoveryAt||now)>21000)onlinePeerGone();return;}
  if(now-sync.lastRx>6500){if(o.session?.interrupt)o.session.interrupt();else onlineSyncLost();}
 }
 function onlineSyncTick(){
  if(!onlineMatchActive()||online.role!=='host'||online.sync.recovering)return;
  const o=online,g=game;onlineDecisionTick();
  if(o.sync.lock||o.sync.disconnected)return;
  if(g.phase==='play-review'&&review.clip&&!review.playback&&$('modal').hidden){onlineStartReplay();return;}
  if(playFeedback.pendingReplay&&g.phase==='result'&&!playFeedback.scoreTime&&!playFeedback.callTime&&!playFeedback.resultTime&&$('modal').hidden&&review.clip){onlineStartReplay();return;}
  const r=o.sync.request;if(r&&onlineSafeMenu(g,r.kind)){o.sync.request=null;onlineAcquire('menu',r.owner,r.kind);}
 }
 function onlineSendGameInput(msg){
  const o=online,sync=o?.sync;if(!o?.session?.open||!sync||sync.recovering)return false;
  if(msg.t==='abs-challenge'||msg.t==='play-challenge'){
   const kind=msg.t==='abs-challenge'?'abs':'play';
   if(!onlineDecisionVisible(kind))return false;
   sync.localDecision.sent=true;msg={...msg,decision:sync.decision.id};
  }
  // Mode changes inside an owned menu are allowed; live input never is.
  if(onlineInputBlocked()&&!(msg.t==='running-mode'&&onlineOwnsMenu()))return false;
  return o.session.send({...msg,epoch:sync.epoch,pitchSeq:o.remotePitchSeq||0,ct:Math.round(performance.now())});
 }
 function onlineRequestSub(msg){
  const o=online;if(!onlineOwnsMenu()||o.role!=='guest'||o.sync.subPending!=null)return;
  const seq=++o.sync.subSerial;o.sync.subPending=seq;
  o.session?.send({t:'sub',...msg,seq,idLock:o.sync.lock.id,epoch:o.sync.epoch});
  toast('交代内容を同期しています…');
 }
 function onlineCleanup(){endFieldBreak();globalThis.NightCommunity?.setRoom(null);hideNetDetail();if($('online-net-meter'))$('online-net-meter').hidden=true;if(online?.pingTimer)clearInterval(online.pingTimer);if(online?.delayQueue)online.delayQueue.clear();if(online?.session)online.session.destroy();online=null;globalThis.NightCustomTeams?.clearRemote();globalThis.NightOnlineDraft?.reset();}
 // v107 latency equalization: while hosting, hold the host's own timing
 // inputs for the estimated one-way delay (see online.js LatencyEstimator)
 // so they take effect as late as the guest's network-delayed inputs.
 // Offline and guest play are untouched: the delay is 0 unless this client
 // is the started online host with a measured estimate.
 function hostDelayMs(){const o=online;if(!o||o.role!=='host'||!o.started||!game?.onlineGame||game.mirror||!o.latency)return 0;return o.latency.oneWayMs();}
 function hostDelay(fn){const o=online,g=game,d=hostDelayMs(),epoch=o?.sync?.epoch;if(onlineInputBlocked())return 0;if(d<5||!o?.delayQueue){fn();return 0;}return o.delayQueue.push(d,()=>{if(game===g&&online===o&&(!o?.sync||o.sync.epoch===epoch&&!onlineInputBlocked()))fn();});}
 function startHostPing(){const o=online;if(!o||o.role!=='host'||o.pingTimer)return;const ping=()=>{if(online!==o||!o.session?.open)return;o.session.send({t:'ping',ts:Math.round(performance.now())});};ping();o.pingTimer=setInterval(ping,NightOnline.PING_INTERVAL_MS);}
 function onlineClubs(){return[...NightTeams.all,...(NightTeams.npb||[]),...(NightTeams.kbo||[]),...(NightTeams.custom||[])];}
 function onlineSelectionClubs(){return [...onlineClubs(),...NightDream.ids().map(id=>NightDream.get(id)).filter(Boolean)];}
 function onlineDraftMode(o,enabled){
   if(!!o.draftEnabled===enabled)return false;
   const D=NightOnlineDraft;
   o.draftEnabled=enabled;o.draft=null;o.draftSecrets={};o.draftPending=null;o.draftChoice=null;o.draftRosterOpen=false;o.myLineup=null;o.myPitcher=0;o.myReady=false;o.guestReady=false;
   if(enabled){
     o.normalClub=o.myClub;
     D.reset();o.myClub=D.team(o.role,NightCommunity?.profile()?.name).id;
   }else{
     D.reset();o.myClub=o.normalClub||(o.role==='host'?onlineSelectionClubs()[0].id:null);
   }
   if(o.role==='host'){o.guestClub=null;o.guestLineup=null;}
   o.remoteClub=null;return true;
 }
 function onlineOwnClub(o=online){
   if(!o?.myClub)return null;
   return o.draftEnabled&&NightOnlineDraft.complete(o.draft)?NightOnlineDraft.build(o.draft,o.role):NightTeams.get(o.myClub);
 }
 function onlineOtherClub(o=online){
   if(o?.draftEnabled&&NightOnlineDraft.complete(o.draft))return NightOnlineDraft.build(o.draft,o.role==='host'?'guest':'host');
   return o?.remoteClub||null;
 }
 function onlineDraftStart(){
   const o=online;if(!o||o.role!=='host'||!o.draftEnabled||o.draft||!o.session?.open||o.guestClub!==NightOnlineDraft.teamId('guest')||o.guestSyncVersion!==ONLINE_SYNC_VERSION)return;
   o.draft=NightOnlineDraft.create(onlineSeed(),Math.random,{host:NightCommunity?.profile()?.name,guest:o.guestProfile?.name});
   if(!o.draft){toast('ドラフト候補を抽選できませんでした');return;}
   o.draftSecrets={};o.draftChoice=null;o.draftRosterOpen=false;o.guestReady=false;o.myReady=false;onlineSendLobbyConfig();onlineModal();
 }
 function onlineDraftChoiceKey(s){return s.id+'/'+NightOnlineDraft.roundIndex(s)+'/'+(s.retry?'retry':'nominate');}
 function onlineDraftSelect(id){
   const o=online,D=NightOnlineDraft,s=o?.draft;if(!s||!o.session?.open||o.draftPending||!D.canPick(s,o.role,id))return;
   o.draftChoice={key:onlineDraftChoiceKey(s),id};onlineModal();
 }
 function onlineDraftConfirm(){
   const o=online,s=o?.draft,choice=o?.draftChoice;
   if(!s||choice?.key!==onlineDraftChoiceKey(s))return;
   onlineDraftPick(choice.id,NightOnlineDraft.roundIndex(s));
 }
 function onlineDraftPick(id,index,side=online?.role,draftId=online?.draft?.id){
   const o=online,D=NightOnlineDraft;if(!o||!o.draftEnabled||!o.draft||o.started||!o.session?.open||draftId!==o.draft.id||index!==D.roundIndex(o.draft)||!D.canPick(o.draft,side,id))return;
   if(o.role==='guest'){
     if(side!=='guest'||o.draftPending)return;
     if(o.session.send({t:'draft-pick',id,index,draftId})){o.draftPending={kind:'pick',id,index};onlineModal();}return;
   }
   const s=o.draft;
   if(!D.submit(s,o.draftSecrets,side,id,index))return;
   if(D.roundIndex(s)!==index||s.lottery)o.draftRosterOpen=false;
   if(D.complete(s)){
     o.draftRosterOpen=false;o.myLineup=onlineNormalizeLineup(onlineOwnClub(o));o.myPitcher=o.myLineup.pitcher;
     o.guestLineup=onlineNormalizeLineup(onlineOtherClub(o));o.guestReady=false;
   }
   onlineSendLobbyConfig();onlineModal();
 }
 function onlineDraftLotteryAction(kind,value,index,side=online?.role,draftId=online?.draft?.id){
   const o=online,D=NightOnlineDraft,s=o?.draft,l=s?.lottery;
   if(!o?.draftEnabled||!l||o.started||!o.session?.open||draftId!==s.id||index!==D.roundIndex(s))return;
   if(kind==='draw'?!D.canDraw(s,side,value,index):kind==='ack'?!l.winner||l.ack[side]:true)return;
   if(o.role==='guest'){
     if(side!=='guest'||o.draftPending)return;
     if(o.session.send({t:'draft-lottery',kind,value,index,draftId})){o.draftPending={kind,index};onlineModal();}return;
   }
   const changed=kind==='draw'?D.draw(s,o.draftSecrets,side,value,index):D.acknowledge(s,o.draftSecrets,side,index);
   if(!changed)return;
   onlineSendLobbyConfig();onlineModal();
 }
 function onlineDraftScreen(o){
   const D=NightOnlineDraft,s=o.draft,r=D.round(s),index=D.roundIndex(s),other=o.role==='host'?'guest':'host',locked=s.locked[o.role]||!!o.draftPending,connected=!!o.session?.open;
   const slot=x=>x==='BENCH'?'控え野手':x==='P'?'投手':NightSquad.label(x);
   const mine=D.roster(s,o.role),theirs=D.roster(s,other);
   const counts='<div class="od-score"><div><small>自チーム</small><b>'+uiEscape(s.names[o.role])+'</b><strong>'+mine.length+'<small> / 15人</small></strong></div><span>VS</span><div><small>相手チーム</small><b>'+uiEscape(s.names[other])+'</b><strong>'+theirs.length+'<small> / 15人</small></strong></div></div>';
   const head=(status)=>'<div class="od-round"><div><b>第'+(index+1)+'巡　'+slot(r.slot)+'</b><small>'+status+'</small></div><span>'+(index+1)+' / 15</span></div>';
   const roster=(rows,side)=>'<section class="od-roster"><h3>'+uiEscape(s.names[side])+'　'+rows.length+'/15</h3>'+rows.map(({slot:x,p,club})=>'<div><small>'+slot(x)+'</small><b>'+uiEscape(p.name)+' <small>#'+uiEscape(p.no??'')+'</small></b><small>'+uiEscape(club.short||club.name)+'</small></div>').join('')+(rows.length?'':'<p>まだ獲得していません</p>')+'</section>';
   const rosterButton='<button type="button" class="od-roster-toggle" data-online-draft-roster="open">獲得選手一覧　'+mine.length+'人 ／ '+theirs.length+'人　›</button>';
   const exit='<button type="button" class="od-exit" data-action="online-draft-exit">退出</button>';
   const primary=(attrs,label,disabled=false)=>'<button type="button" class="pf-primary od-primary" '+attrs+(disabled?' disabled':'')+'>'+label+'</button>';
   const footer=(button)=>'<div class="od-footer">'+exit+button+'</div>';
   const screen=(html,foot)=>pfScreen('ドラフト対戦','<section class="od-stage">'+html+'</section>','online',foot,'online-draft-exit');
   if(o.draftRosterOpen){
     screen(counts+head('獲得選手一覧')+'<div class="od-rosters">'+roster(mine,o.role)+roster(theirs,other)+'</div>',footer(primary('data-online-draft-roster="close"','指名画面へ戻る')));return;
   }
   const l=s.lottery;
   if(l){
     const candidate=D.candidates(s).find(c=>c.id===l.id),p=candidate?.p,club=candidate?.club;
     const player='<div class="od-conflict-player"><small>'+uiEscape(club?.name||'')+'</small><b>'+uiEscape(p?.name||'')+'</b></div>';
     const turn=D.drawTurn(s),first=l.first===o.role?'あなた':'相手';
     const conflict='<div class="od-conflict"><strong>指名競合</strong>'+player+'<div class="od-duel"><span>'+uiEscape(s.names[o.role])+'</span><b>VS</b><span>'+uiEscape(s.names[other])+'</span></div></div>';
     if(!l.winner){
       const cards=[0,1].map(ticket=>{
         const owner=['host','guest'].find(side=>l.choices[side]===ticket),available=connected&&!o.draftPending&&D.canDraw(s,o.role,ticket,index);
         return '<button type="button" class="od-ticket'+(owner?' od-ticket-picked':'')+'" data-online-draft-ticket="'+ticket+'" '+(!available?'disabled':'')+'><span class="od-ticket-paper"><small>NIGHTBALL</small><b>くじ '+(ticket===0?'A':'B')+'</b><small>DRAFT</small></span><span class="od-ticket-owner">'+(owner?(owner===o.role?'あなたが選択':'相手が選択'):'未選択')+'</span></button>';
       }).join('');
       const instruction=!connected?'再接続を待っています':o.draftPending?'くじを確定しています…':turn===o.role?(l.choices[other]===null?'あなたからくじを引いてください':'残ったくじを引いてください'):'相手がくじを引くのを待っています';
       screen(counts+head('くじ引き · '+first+'から')+conflict+'<p class="od-instruction" role="status">'+instruction+'</p><div class="od-tickets">'+cards+'</div><p class="od-hint">当たりは2枚のうち1枚。両者が選んでから開封します。</p>',footer(primary('disabled','くじ引き中',true)));return;
     }
     const won=l.winner===o.role,waiting=l.ack[o.role]||!!o.draftPending;
     const resultCards=[o.role,other].map(side=>'<div class="od-result-ticket '+(l.winner===side?'won':'lost')+'"><small>'+uiEscape(s.names[side])+' · くじ '+(l.choices[side]===0?'A':'B')+'</small><span>交渉権</span><b>'+ (l.winner===side?'当選':'落選')+'</b><small>NIGHTBALL DRAFT</small></div>').join('');
     screen(counts+head('抽選結果')+player+'<div class="od-result-cards">'+resultCards+'</div><h3 class="od-result-title '+(won?'won':'lost')+'">'+(won?'交渉権獲得！':'抽選に外れました')+'</h3><p class="od-instruction">'+(waiting?'相手の結果確認を待っています':won?'相手が残りの候補から再指名します。':'残った候補から再指名してください。')+'</p>',footer(primary('data-online-draft-ack="yes"',waiting?'確認済み · 待機中':won?'確認する':'再指名へ',waiting||!connected)));return;
   }
   const choice=o.draftChoice?.key===onlineDraftChoiceKey(s)?o.draftChoice.id:null;
   const status=!connected?'再接続を待っています':s.retry?(s.retry.winner===o.role?'獲得確定 · 相手の再指名待ち':'残った候補から再指名'):locked?'指名確定 · 相手を待っています':s.locked[other]?'相手は指名済み · 選手を選択':'両者同時に指名';
   const cards=D.candidates(s).map(c=>{
     const p=c.p,club=c.club,selected=choice===c.id,disabled=locked||!D.canPick(s,o.role,c.id)||!connected;
     const attrs='data-online-draft-select="'+uiEscape(c.id)+'" aria-pressed="'+String(selected)+'" '+(disabled?'disabled':'');
     const metrics='<div class="od-abilities">'+D.metrics(p).map(m=>'<span><small>'+m.label+'</small><b class="od-grade'+(m.grade?' od-grade-'+m.grade:' od-speed')+'">'+uiEscape(m.value)+'</b></span>').join('')+'</div>';
     const pitch=p.pos==='P'?'<span class="od-repertoire">'+(p.pitches||[]).map(id=>uiEscape(NightGame.pitchSpec(p,id).short)).join(' / ')+'</span>':'';
     return '<button type="button" class="od-candidate'+(selected?' selected':'')+(c.taken?' taken':'')+'" '+attrs+'><div class="od-candidate-head"><span class="od-clubmark" style="--club:'+pregameColor(club)+'">'+(club.logo?'<img src="'+uiEscape(club.logo)+'" alt="">':uiEscape(club.scoreMark||club.mark||'●'))+'</span><span class="od-player-info"><small>'+D.LABELS[c.league]+'｜'+uiEscape(club.short||club.name)+'</small><b>'+uiEscape(p.name)+' <small>#'+uiEscape(p.no??'')+'</small></b></span><span class="od-position">'+uiEscape(p.hand==='L'?'左':p.hand==='S'?'両':'右')+(p.pos==='P'?'投':'打')+' · '+slot(p.pos)+'</span><span class="od-select-mark">'+(c.taken?'獲得済':selected?'✓':'○')+'</span></div>'+metrics+pitch+'</button>';
   }).join('');
   const info=s.retry?'<p class="od-notice">抽選で'+uiEscape(s.names[s.retry.winner])+'が獲得しました。</p>':'';
   const allow=!!choice&&!locked&&connected&&D.canPick(s,o.role,choice);
   screen(counts+head(status)+info+'<div class="od-options">'+cards+'</div>'+rosterButton,footer(primary('data-online-draft-confirm="yes"',locked?'指名済み · 待機中':'指名確定',!allow)));
 }
 function refreshCommunityRoom(){
  const o=online,C=globalThis.NightCommunity;if(!C)return;
  if(!o||o.role!=='host'||!o.communityPublic||!o.communityReady||o.endSent||o.started&&game?.phase==='ended'||o.communityTournament&&!o.started){C.setRoom(null);return;}
  C.setRoom({code:o.code,status:o.started?'playing':o.session?.open?'full':'waiting',mode:o.draftEnabled?'draft':o.realBoard?'board':o.variety?'variety':o.mode==='derby'?'derby':'match',club:NightTeams.get(o.myClub)?.name||'',guest:o.guestProfile?.name||'',innings:o.realBoard||o.variety?o.innings:settings.innings,watch:!o.variety&&!o.realBoard&&o.mode!=='derby'&&!!o.session?.peer&&!o.draftEnabled,rated:onlineRated(NightTeams.get(o.myClub),o.remoteClub)});
 }
 function onlineLobbyRefresh(){refreshCommunityRoom();if(modalKind==='online')onlineModal();}
 // v156 record room (checker item "personal-record-room"): cross-mode
 // personal W/L/D dashboard. commit() is the once-guarded result path
 // shared by every fixture finish (versus / pennant / online host /
 // survival / conquest / draft / APBC・大会), so recording there can
 // never double-count: result-modal re-renders, snapshot restores and
 // rematches either re-enter through a fresh game or not at all, and
 // fixture-id entries are deduplicated again inside NightRecordRoom.
 // The online guest has no local commit, so its end-message handler
 // records through the same module (guarded by o.ended). Excluded:
 // abandoned games, practice / pitching practice, HR derby, time
 // attack (no W/L), umpire & spectate (not the player's own team),
 // farm & all-star exhibitions, scrimmage practice games, and the career modes (their results
 // belong to the career saves, not to a versus record).
 function recordRoomMode(g){
  if(g.onlineGame)return 'online';
  if(g.survival)return 'survival';
  if(g.conquest)return 'conquest';
  if(g.draftBattle)return 'draft';
  if(g.apbcFixtureId||g.ctFixture)return 'apbc';
  if(g.mode==='pennant')return 'pennant';
  return 'match';
 }
 function recordRoomCommit(g,abandoned){
  if(abandoned||!g.isFixture||g.umpireMode||g.spectate||g.timeAttack||g.farmGame||g.allstarEvent||g.scrimmageGame)return;
  NightRecordRoom.recordResult({mode:recordRoomMode(g),result:g.userScore>g.opponentScore?'win':g.userScore<g.opponentScore?'loss':'draw',rs:g.userScore,ra:g.opponentScore,opp:g.teams[g.opponentSide]?.name||'',at:new Date().toISOString(),id:g.leagueFixtureId||g.apbcFixtureId||null});
 }
 function recordRoomModal(){
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const R=NightRecordRoom,sum=R.summarize(R.load()),t=sum.total;
  const rate=R.formatRate(t);
  const modeRows=sum.byMode.filter(m=>m.games>0).map(m=>`<div class="career-list-row"><div><b>${esc(m.label)}</b><small>勝率 ${R.formatRate(m)} · 得点 ${m.rs} / 失点 ${m.ra}</small></div><strong>${m.games}試合 ${m.w}勝 ${m.l}敗 ${m.d}分</strong></div>`).join('');
  const hist=sum.history.slice(0,10).map(h=>`<div class="career-list-row"><div><b>${esc(R.MODE_LABELS[h.mode]||h.mode)}${h.opp?' · '+esc(h.opp):''}</b><small>${h.at?new Date(h.at).toLocaleDateString('ja-JP'):''}</small></div><strong>${h.result==='win'?'勝':h.result==='loss'?'敗':'分'} ${h.rs} - ${h.ra}</strong></div>`).join('');
  const onlineRec=loadOnlineRecord(),onlineTotal=Object.values(onlineRec.byOpponent||{}).reduce((a,o)=>({w:a.w+(o.w||0),l:a.l+(o.l||0),d:a.d+(o.d||0)}),{w:0,l:0,d:0});
  const survivalBest=(()=>{try{return NightSurvival.loadBest();}catch{return 0;}})();
  modal(`${modalTitle('RECORD ROOM','通算戦績')}<p class="modal-note">モードを横断した、あなた自身の通算戦績です。この記録は v156 以降に終了した試合から蓄積されます（過去の試合は遡って集計できません）。</p>${t.games?`<div class="stats-grid">${[[t.games,'試合','総試合数'],[t.w,'勝','勝利'],[t.l,'敗','敗戦'],[rate,'','勝率（引き分け除く）']].map(([n,u,l])=>`<div class="stat-box"><strong>${n}<small>${u}</small></strong><span>${l}</span></div>`).join('')}</div><p class="modal-note">引き分け ${t.d} · 得点 ${t.rs} / 失点 ${t.ra}</p>`:'<p class="career-status-line">まだ記録された試合がありません。対戦・ペナント・オンラインなどの試合を終えると、ここに通算戦績が蓄積されます。</p>'}${modeRows?`<h3 class="arcade-section-title">モード別</h3>${modeRows}`:''}${hist?`<h3 class="arcade-section-title">最近の試合</h3>${hist}`:''}<h3 class="arcade-section-title">参考（v156より前の記録）</h3><div class="career-list-row"><div><b>従来の対戦記録</b><small>これまでの対戦モードの累計（上の通算には合算していません）</small></div><strong>${records.games}試合 ${records.wins}勝 ${records.draws}分</strong></div><div class="career-list-row"><div><b>オンライン通算（相手球団別）</b><small>オンライン対戦の従来記録</small></div><strong>${onlineTotal.w}勝 ${onlineTotal.l}敗 ${onlineTotal.d}分</strong></div><div class="career-list-row"><div><b>サバイバル ベスト</b><small>勝ち抜きサバイバルの最長連勝</small></div><strong>${survivalBest} 連勝</strong></div><p class="modal-note">対象モード: 通常対戦 / ペナント / オンライン対戦 / サバイバル / 全球団制覇 / ドラフト対決 / APBC・大会。練習・HRダービー・タイムアタック・審判/観戦・二軍戦・オールスター・キャリア系は対象外です。</p><button class="secondary-button" data-action="records-back">プレイ記録へ戻る</button><button class="primary-button" data-action="close">閉じる</button>`,'record-room');
 }
 let bullpenSel=null;
 function setupBullpen(){
  const club=arcadeClub(settings.bullpenClub||settings.pitchingClub);
  bullpenSel={club:club.id,player:settings.bullpenPlayer||club.pitchers[0]?.id,type:'fast',aim:{x:.7,y:.7},session:NightBullpen.createSession(settings.bullpenPlayer||club.pitchers[0]?.id)};
  bullpenModal();
 }
 function bullpenPitcher(){const club=arcadeClub(bullpenSel.club);return club.pitchers.find(p=>p.id===bullpenSel.player)||club.pitchers[0];}
 function bullpenModal(){
  if(!bullpenSel)return;
  const club=arcadeClub(bullpenSel.club),pitcher=bullpenPitcher();
  bullpenSel.player=pitcher.id;
  if(!(pitcher.pitches||['fast']).includes(bullpenSel.type))bullpenSel.type=(pitcher.pitches||['fast'])[0];
  const s=bullpenSel.session,sum=NightBullpen.summarize(s),last=s.pitches[s.pitches.length-1];
  const cx=v=>110+v*56,cy=v=>95+v*56;
  const dots=s.pitches.map((p,i)=>`<circle cx="${cx(p.x)}" cy="${cy(p.y)}" r="${i===s.pitches.length-1?7:5}" fill="${p.strike?'#d5f36a':'#ff9d5c'}" stroke="#14281c" stroke-width="1.5"/>`).join('');
  const aim=bullpenSel.aim;
  const zone=`<svg id="bullpen-zone" class="pitch-map bullpen-zone" viewBox="0 0 220 190" role="button" aria-label="ストライクゾーン図。タップで狙うコースを変更"><rect x="6" y="6" width="208" height="178" rx="7" fill="#1d3a24"/><rect x="${cx(-1.06)}" y="${cy(-1.06)}" width="${2.12*56}" height="${2.12*56}" fill="#304a2b" stroke="#b8cc9a" stroke-width="1.5"/><path d="M${cx(-.353)} ${cy(-1.06)}v${2.12*56}M${cx(.353)} ${cy(-1.06)}v${2.12*56}M${cx(-1.06)} ${cy(-.353)}h${2.12*56}M${cx(-1.06)} ${cy(.353)}h${2.12*56}" stroke="#b8cc9a33"/>${dots}<g stroke="#ffffff" stroke-width="2"><circle cx="${cx(aim.x)}" cy="${cy(aim.y)}" r="8" fill="none"/><path d="M${cx(aim.x)-12} ${cy(aim.y)}h24M${cx(aim.x)} ${cy(aim.y)-12}v24"/></g></svg>`;
  modal(`${modalTitle('BULLPEN','ブルペン投球練習')}
   <p class="modal-note">打者なしで、投手視点で同じ球を繰り返し投げる練習です。既存の「投球練習」は打者との対戦（カウント・奪三振）ですが、ブルペンは狙いと実際の到達点のずれ（散らばり）と変化量だけを確認します。試合の記録（記録室）には数えません。</p>
   <div class="setup-section"><label for="bullpen-club">投手の所属</label><select class="field-select" id="bullpen-club">${arcadeClubOptions(club.id)}</select></div>
   <div class="setup-section"><label for="bullpen-player">投手</label><select class="field-select" id="bullpen-player">${club.pitchers.map(p=>`<option value="${p.id}" ${p.id===pitcher.id?'selected':''}>${p.name} · ${p.velocity} km/h · 制球 ${p.control}</option>`).join('')}</select></div>
   <div class="setup-section"><label>球種</label><div class="segmented bullpen-types">${(pitcher.pitches||['fast']).map(id=>{const t=NightGame.TYPES.find(x=>x.id===id);return `<button data-action="bullpen-type" data-type="${id}" class="${bullpenSel.type===id?'active':''}">${t?t.name:id}</button>`;}).join('')}</div></div>
   <p class="modal-note">ゾーン図をタップして狙うコースを変えられます（白い照準）。点が蓄積表示：黄緑＝ストライク、橙＝ボール、大きい点が直近の投球です。</p>
   ${zone}
   ${last?`<div class="stats-grid">${[[last.speed,'km/h','直近の球速'],[last.breakCm,'cm','変化量（横'+last.breakXCm+' / 縦'+last.breakYCm+'）'],[last.devCm,'cm','狙いとのずれ'],[last.strike?'ストライク':'ボール','','直近の判定']].map(([n,u,l])=>`<div class="stat-box"><strong>${n}<small>${u}</small></strong><span>${l}</span></div>`).join('')}</div>
   <p class="modal-note">直近: ${last.n}球目 ${last.name} · 狙い (${last.aimX.toFixed(2)}, ${last.aimY.toFixed(2)}) → 到達 (${last.x.toFixed(2)}, ${last.y.toFixed(2)})${last.spinRpm!=null?` · 回転数 ${last.spinRpm} rpm`:''}</p>`:'<p class="career-status-line">まだ投げていません。球種と狙うコースを選んで「投げる」を押してください。</p>'}
   ${sum.count?`<h3 class="arcade-section-title">セッション集計（${pitcher.name}）</h3><div class="stats-grid">${[[sum.count,'球','投球数'],[sum.strikeRate,'%','ストライク率'],[sum.avgDevCm,'cm','平均のずれ'],[sum.avgSpeed,'km/h','平均球速']].map(([n,u,l])=>`<div class="stat-box"><strong>${n}<small>${u}</small></strong><span>${l}</span></div>`).join('')}</div>
   ${s.pitches.slice(-5).reverse().map(p=>`<div class="career-list-row"><div><b>${p.n}球目 ${p.name}</b><small>変化 ${p.breakCm}cm · ずれ ${p.devCm}cm</small></div><strong>${p.speed} km/h · ${p.strike?'ストライク':'ボール'}</strong></div>`).join('')}`:''}
   <button class="primary-button" data-action="bullpen-throw">投げる（${(NightGame.TYPES.find(x=>x.id===bullpenSel.type)||{}).name||bullpenSel.type}）</button>
   ${sum.count?'<button class="secondary-button" data-action="bullpen-reset">散らばりをリセット</button>':''}
   <button class="secondary-button" data-action="close">閉じる</button>`,'bullpen');
 }
 function bullpenThrow(){
  if(!bullpenSel)return;
  const pitcher=bullpenPitcher();
  settings.bullpenClub=bullpenSel.club;settings.bullpenPlayer=pitcher.id;save();
  NightBullpen.throwPitch(bullpenSel.session,pitcher,bullpenSel.type,bullpenSel.aim);
  bullpenModal();
 }
 function loadOnlineRecord(){try{const r=JSON.parse(localStorage.getItem('nightball.online')||'null');if(r&&typeof r==='object'&&r.byOpponent&&Array.isArray(r.history))return r;}catch{}return {byOpponent:{},history:[]};}
 function saveOnlineRecord(r){try{localStorage.setItem('nightball.online',JSON.stringify(r));}catch{}}
 function recordOnlineResult(oppClubId,won,draw,hs,as,report=null){
  if(!oppClubId)return;
  if(online?.communityMatch&&online.mode!=='derby'){
   online.ratingResult=globalThis.NightCommunity?.finishMatch(online.communityMatch,hs,as,{report,homeClub:game?.teams.home.name,awayClub:game?.teams.away.name,innings:game?.totalInnings})||null;
   if(online.role==='guest')online.session?.send({t:'community-profile',profile:globalThis.NightCommunity?.profile()});
   else{refreshCommunityRoom();if(online.session?.spectators?.size)online.session.broadcastSpectators(globalThis.NightCommunity?.fieldFrame(game),true);}
  }
  const r=loadOnlineRecord(),o=r.byOpponent[oppClubId]||(r.byOpponent[oppClubId]={w:0,l:0,d:0,streak:0});
  if(draw)o.d++;else if(won){o.w++;o.streak=o.streak>0?o.streak+1:1;}else{o.l++;o.streak=o.streak<0?o.streak-1:-1;}
  r.history.unshift({at:new Date().toISOString(),opp:oppClubId,...(online?.draftEnabled?{oppName:game?.teams?.[game.opponentSide]?.name||'ドラフトチーム'}:{}),hs,as,result:draw?'draw':won?'win':'loss'});
  r.history=r.history.slice(0,20);saveOnlineRecord(r);
  if(won)unlockAchievement('onlineWin');
 }
 function onlineHistoryHTML(){
  const r=loadOnlineRecord();if(!r.history.length)return '';
  return `<h3 class="arcade-section-title">オンライン対戦の履歴</h3>${r.history.slice(0,10).map(h=>`<div class="career-list-row"><div><b>${uiEscape(h.oppName||(String(h.opp).startsWith('online-draft-')?'ドラフトチーム':NightTeams.get(h.opp)?.name||h.opp))}</b><small>${new Date(h.at).toLocaleDateString('ja-JP')} · 通算は相手球団ごとに保存</small></div><strong>${h.result==='win'?'勝':h.result==='loss'?'敗':'分'} ${h.as} - ${h.hs}</strong></div>`).join('')}`;
 }
 // Recent rooms (v112): one tap reconnects as the same role. Host entries
 // reopen the room under the same code; guest entries join that code
 // (and now wait for the host if it is not open yet).
 function recentRoomsHTML(){
  const rooms=NightOnline.loadRooms();if(!rooms.length)return '';
  const name=id=>id?(String(id).startsWith('online-draft-')?'ドラフトチーム':NightTeams.get(id)?.name||id):'';
  const rows=rooms.map(r=>{
   const clubs=[name(r.club),name(r.opp)].filter(Boolean).join(' vs ');
   return `<div class="career-list-row"><div><b>${r.code}</b><small>${r.role==='host'?'ホスト':'ゲスト'}${clubs?' · '+clubs:''} · ${new Date(r.at).toLocaleDateString('ja-JP')}</small></div><span><button class="secondary-button" data-room-join="${r.code}" data-room-role="${r.role}">再接続</button> <button class="secondary-button" data-room-delete="${r.code}" data-room-role="${r.role}">削除</button></span></div>`;
  }).join('');
  return `<h3 class="arcade-section-title">最近の部屋</h3>${rows}`;
 }
 function onlineRematchButtons(){
  const o=online;if(!o||o.role!=='host')return '';
  if(o.communityTournament)return '<p class="modal-note">大会の結果は両者の終了報告が一致すると確定します。大会画面で次の試合を確認してください。</p>';
  const rec=o.draftEnabled?null:loadOnlineRecord().byOpponent[o.guestClub];
  const line=rec?`<p class="modal-note">対 ${NightTeams.get(o.guestClub)?.name||''} 通算 ${rec.w}勝 ${rec.l}敗 ${rec.d}分${rec.streak>1?' · '+rec.streak+'連勝中':rec.streak<-1?' · '+(-rec.streak)+'連敗中':''}</p>`:'';
  if(o.rematchState==='offered')return line+'<p class="modal-note">再戦を申し込みました。相手の返答を待っています…</p>';
  if(o.rematchState==='declined')return line+'<p class="modal-note">再戦は見送られました。</p>';
  return line+'<button class="secondary-button" data-action="rematch-same">再戦を申し込む（サイドそのまま）</button><button class="secondary-button" data-action="rematch-swap">再戦を申し込む（サイド入替）</button>';
 }
 function guestResultActions(o){
  const oppId=o.mySide==='home'?o.awayClub:o.homeClub,rec=o.realBoard||o.variety||o.draftEnabled?null:loadOnlineRecord().byOpponent[oppId];
  const offer=o.communityMatch?.tournament?null:o.rematchOffer;
  const record=rec?`<p class="modal-note">対戦球団との通算 ${rec.w}勝 ${rec.l}敗 ${rec.d}分</p>`:'';
  return record+(offer?`<p class="career-status-line">ホストから再戦の申し込みが届きました${offer.swap?'（サイド入替）':''}</p><div class="ui-action-dock"><button class="secondary-button" data-action="rematch-decline">見送る</button><button class="primary-button" data-action="rematch-accept">再戦する</button></div>`:'<div class="ui-action-dock"><button class="primary-button" style="grid-column:1/-1" data-action="online-exit">ホームへ戻る</button></div>');
 }
 function guestResultModal(){
  const o=online,m=o?.lastEnd,g=game;if(!o||!m||!g?.mirror)return;
  if(finalResultState?.g!==g||finalResultState.onlineEnd!==m){
   const received=readOnlineMatchReport(g,m);
   if(received){g.inning=received.innings;for(const side of ['home','away']){g[side]=received.teams[side].line.slice();g[side+'Hits']=received.teams[side].hits;}}
   // The score alone is still trustworthy if a damaged report cannot be
   // decoded; never invent inning/player totals from stale mirror state.
   const report=received||{teams:Object.fromEntries(['away','home'].map(side=>[side,{name:g.teams[side].name,logo:g.teams[side].logo,score:side==='home'?m.hs:m.as,hits:null}]))};
   finalResultState={g,report,onlineEnd:m,variety:m.variety||g.variety,incomplete:!received,newDistance:false,tab:'summary'};
  }
  showFinalResult();
 }
 // Online pregame shares the normal match screen, player editor and picker.
 function onlineNormalizeLineup(club,wire){
   const config={order:Array.isArray(wire?.order)?wire.order:[],fielding:wire?.fielding&&typeof wire.fielding==='object'?wire.fielding:{},pitcher:Number.isInteger(wire?.pitcher)&&club.pitchers[wire.pitcher]?wire.pitcher:(NightPlayers.defaultPitcherIndex?.(club)??0)};
   if(Array.isArray(wire?.reliefPitchers))config.reliefPitchers=[...new Set(wire.reliefPitchers.filter(id=>typeof id==='string'&&club.pitchers.some(p=>p.id===id)))].slice(0,6);
   NightSquad.normalize(club,config);return config;
 }
 function onlineSeed(){return 'online/'+Date.now()+'/'+Math.random().toString(36).slice(2);}
 function onlineParkId(){
   const o=online;
   if(o.realBoard)return 'tokyo-dome';
   if(o.draftEnabled)return o.role==='host'?o.park||'tokyo-dome':o.config?.park||'tokyo-dome';
   return o.role==='host'?(o.park||NightTeams.get(o.mode==='derby'||o.hostHome?o.myClub:o.guestClub||o.myClub).park):o.config?.park||NightTeams.get(o.config?.club||o.myClub).park;
 }
 // Never resolve a remote custom ID in this device's park table. Only the
 // agreed playing manifest crosses the wire; private media/edit data stay local.
 function onlineParkDefinition(id,spec){
   if(!String(id).startsWith('custom-')||!spec)return null;
   try{return NightStadium.makePark(NightStadiumData.fromOnline(spec),id);}catch{return null;}
 }
 function onlineParkSpec(id){
   const spec=NightPlayers.parks.find(p=>p.id===id&&p.custom)?.customSpec;
   return spec?NightStadiumData.online(spec):null;
 }
 function validRemoteStadium(o,m,starting){
   if(!String(m.park).startsWith('custom-')){
     if(!m.parkSpec&&!(starting&&String(o.config?.park).startsWith('custom-')))return true;
   }else if(onlineParkDefinition(m.park,m.parkSpec)&&(!starting||
     o.config?.park===m.park&&o.config.parkSpec?.parkCheck===m.parkSpec.parkCheck))return true;
   o.myReady=false;o.config=null;o.status='球場の競技条件が一致しません。双方を最新版に更新し、球場を選び直してください。';
   toast(o.status);onlineLobbyRefresh();return false;
 }
 function stadiumAgreed(o,id){
   if(!String(id).startsWith('custom-'))return true;
   const spec=onlineParkSpec(id);
   return !!spec&&o.guestParkId===id&&o.guestParkCheck===spec.parkCheck;
 }
 function onlineSendClub(){
   const o=online;if(!o?.myClub)return;
   if(o.role==='host'){onlineSendLobbyConfig();return;}
   if(!o.session?.open)return;
   if(o.draftEnabled&&!NightOnlineDraft.complete(o.draft)){o.session.send({t:'draft-hello',syncVersion:ONLINE_SYNC_VERSION,community:NightCommunity?.profile()});return;}
   const {config}=lineupConfig('online');
   o.session.send({t:'club',fieldBreak:!!renderer.animatePlayer&&!renderer._lossView,parkAck:o.config?.park,parkCheck:o.config?.parkSpec?.parkCheck,draftId:NightOnlineDraft.complete(o.draft)?o.draft.id:null,dreamDefs:NightOnlineDraft.dreamWire(NightTeams.get(o.myClub)),club:o.myClub,customTeam:globalThis.NightCustomTeams?.wire(NightTeams.get(o.myClub)),pitcher:config.pitcher,order:config.order,fielding:config.fielding,reliefPitchers:config.reliefPitchers,ready:!!o.myReady,varietyDeck:o.guestVarietyDeck||[],derbyBatter:o.myDerbyBatter,derbyVersion:NightOnlineDerby.VERSION,uniforms:{home:NightUniforms.snapshot(NightTeams.get(o.myClub),'home'),away:NightUniforms.snapshot(NightTeams.get(o.myClub),'away')},syncVersion:ONLINE_SYNC_VERSION,community:globalThis.NightCommunity?.profile()});
 }
 function onlineBeginEdit(){
   if(online?.role==='guest'&&online.myReady){online.myReady=false;onlineSendClub();}
 }
 let onlineClubGroup='cpbl';
 function onlineTeams(opening=false){
   const o=online;if(!o)return;
   if(o.draftEnabled)return;if(opening){onlineBeginEdit();onlineClubGroup=matchPickerGroup(o.myClub||settings.matchTeam);}
   const current=onlineSelectionClubs().find(c=>c.id===o.myClub);
   const clubs=onlineSelectionClubs().filter(c=>matchPickerGroup(c.id)===onlineClubGroup&&(!o.communityTournament||(!c.custom&&c.id!=='dream-custom')));
   pfScreen('球団選択',`<div class="pf-current">${current?clubBadge(current.id,true)+'<b>'+uiEscape(current.name)+'</b>':'自チームを選択'}</div><div class="pf-sticky-filter">${pfChoice([['cpbl','CPBL'],['npb','NPB'],['kbo','KBO'],...(NightTeams.custom?.length?[['custom','カスタム']]:[])],onlineClubGroup,'data-online-group')}</div><div class="pf-team-grid">${clubs.map(c=>`<button type="button" class="pf-team-tile ${current?.id===c.id?'selected':''}" style="--team-color:${pregameColor(c)}" data-online-club="${uiEscape(c.id)}" aria-pressed="${current?.id===c.id}">${clubBadge(c.id)}<b>${uiEscape(c.short)}</b>${current?.id===c.id?`<span class="pf-check">${pfIcon('check')}</span>`:''}</button>`).join('')}</div>`,'online-teams','','online-lobby-back');
 }
 function onlineTiebreak(o){
   return !o.realBoard&&!o.variety&&o.mode!=='derby'&&!o.festival&&settings.onlineTiebreak;
 }
 function onlineOptions(){
   if(online?.role!=='host')return;
   pfScreen('詳細設定',`<div class="pf-advanced"><h3 class="arcade-section-title">変則ルール（通常対戦と同じ）</h3>
     ${[['variantFullCount','フルカウント開始','全打席が2ボール2ストライクから始まる'],['variantMetalBat','金属バット','打球の初速が上がり、長打が出やすくなる（低反発バットとは同時使用不可）'],['variantLowReboundBat','低反発バット','打球の初速が下がり、長打が出にくくなる（金属バットとは同時使用不可）'],['variantNoBreaking','変化球禁止','両投手ともストレートのみ（球種ボタンも無効化）'],['variantTwoOuts','2アウト制','2アウトで攻守交代']].map(([v,l,d])=>`<div class="setting-row"><div><strong>${l}</strong><small>${d}</small></div><button class="toggle ${settings[v]?'on':''}" data-toggle="${v}" role="switch" aria-checked="${!!settings[v]}" aria-label="${l}"></button></div>`).join('')}
     <div class="setting-row"><div><strong>ハードコアモード</strong><small>自分の打席の球種・球速表示などを消します（自分の画面だけの設定で、相手には伝わりません）</small></div><button class="toggle ${settings.hardcore?'on':''}" data-toggle="hardcore" role="switch" aria-checked="${!!settings.hardcore}" aria-label="ハードコアモード"></button></div>
     <div class="setting-row"><div><strong>同点時の延長戦</strong><small>同点なら無死二塁から最大3回延長。オフの場合は規定回で引き分け。</small></div><button class="toggle ${settings.onlineTiebreak?'on':''}" data-toggle="onlineTiebreak" role="switch" aria-checked="${!!settings.onlineTiebreak}" aria-label="同点時の延長戦"></button></div>
     <h3 class="arcade-section-title">ハンデ（通常対戦と同じ）</h3>
     <div class="setting-label">自分の先行点</div>
     <div class="segmented online-seg" role="group" aria-label="自分の先行点">${[0,1,2,3].map(n=>`<button data-online-handicap="userRuns:${n}" class="${settings.handicapUserRuns===n?'active':''}" aria-pressed="${settings.handicapUserRuns===n}">${n}点</button>`).join('')}</div>
     <div class="setting-label">相手の先行点</div>
     <div class="segmented online-seg" role="group" aria-label="相手の先行点">${[0,1,2,3].map(n=>`<button data-online-handicap="cpuRuns:${n}" class="${settings.handicapCpuRuns===n?'active':''}" aria-pressed="${settings.handicapCpuRuns===n}">${n}点</button>`).join('')}</div>
     <div class="setting-label">自分の攻撃のアウト数</div>
     <div class="segmented online-seg" role="group" aria-label="自分の攻撃のアウト数">${[[3,'3アウト（通常）'],[4,'4アウト（優遇）']].map(([n,l])=>`<button data-online-handicap="userOuts:${n}" class="${settings.handicapUserOuts===n?'active':''}" aria-pressed="${settings.handicapUserOuts===n}">${l}</button>`).join('')}</div>
     <div class="setting-label">相手の攻撃のアウト数</div>
     <div class="segmented online-seg" role="group" aria-label="相手の攻撃のアウト数">${[[3,'3アウト（通常）'],[2,'2アウト（優遇）']].map(([n,l])=>`<button data-online-handicap="cpuOuts:${n}" class="${settings.handicapCpuOuts===n?'active':''}" aria-pressed="${settings.handicapCpuOuts===n}">${l}</button>`).join('')}</div></div>`,'online-options','<button class="pf-primary pf-wide" data-action="online-lobby-back">決定</button>','online-lobby-back');
 }
 function onlinePregame(){
   const o=online,host=o.role==='host',derby=o.mode==='derby',board=!!o.realBoard,connected=!!o.session?.open;
   const own=onlineOwnClub(o),opp=onlineOtherClub(o)||onlineSelectionClubs().find(c=>c.id===(host?o.guestClub:o.config?.club));
   const home=host?o.hostHome:!o.config?.hostHome;
   const card=(club,label,side,editable)=>`<button type="button" class="pf-team" ${editable?'data-action="online-teams-open"':'disabled'} style="--team-color:${pregameColor(club)}"><span class="pf-team-label">${label}</span><span class="pf-team-logo">${club?clubBadge(club.id):'<span class="pf-online-unknown">?</span>'}</span><b>${club?uiEscape(club.short):editable?'球団を選択':'選択待ち'}</b><span class="pf-team-side">${derby?'HRダービー':!host&&typeof o.config?.hostHome!=='boolean'?'—':side}</span>${editable?`<i class="pf-team-edit">${pfIcon('swap')}</i>`:''}</button>`;
   const matchup=`<div class="pf-matchup">${card(own,'自チーム',home?'後攻':'先攻',!o.draftEnabled)}<span class="pf-vs" aria-hidden="true">VS</span>${card(opp,'相手チーム',home?'先攻':'後攻',false)}</div>`;
   const park=board?NightRealBoard.park():(!host&&onlineParkDefinition(onlineParkId(),o.config?.parkSpec))||NightPlayers.parks.find(p=>p.id===onlineParkId())||NightPlayers.parks[0],innings=host?(board||o.variety?o.innings:settings.innings):o.config?.innings;
   const room=`<section class="pf-online-room"><div><small>${host?'ホスト':'ゲスト'} / 合言葉${host?(o.communityPublic?' · 公開':' · 非公開'):''}</small><b class="online-code">${uiEscape(o.code)}</b></div><div class="pf-online-share"><button class="pf-secondary" data-action="online-copy-code">コピー</button>${host?'<button class="pf-secondary" data-action="online-copy-link">招待リンク</button>':''}${host&&typeof navigator.share==='function'?'<button class="pf-secondary" data-action="online-share-link">共有</button>':''}</div><p class="pf-online-status" role="status">${uiEscape(o.status||'')}</p></section>`;
   const festival=host?o.festival:o.config?.festival;
   const mode=o.draftEnabled&&o.draft?'':host?(o.communityTournament?'<p class="pf-online-mode">大会対戦（通常対戦）</p>':pfChoice([['match','通常対戦'],['draft','ドラフト対戦'],['derby','HRダービー'],['festival','FESTIVAL'],['board','リアル野球盤'],['variety','バラエティ野球']],o.draftEnabled?'draft':board?'board':o.variety?'variety':o.festival?'festival':o.mode,'data-online-mode')):`<p class="pf-online-mode">${o.draftEnabled?'ドラフト対戦':board?'リアル野球盤':o.variety?'バラエティ野球':festival?'FESTIVAL':derby?'HRダービー':'通常対戦'}（ホスト設定）</p>`;
   if(o.draftEnabled&&!o.draft){
     const launch=host?`<button class="pf-primary pf-wide" data-action="online-draft-start" ${connected&&o.guestClub===NightOnlineDraft.teamId('guest')&&o.guestSyncVersion===ONLINE_SYNC_VERSION?'':'disabled'}>ドラフト開始</button>`:'<p class="modal-note">ホストのドラフト開始を待っています。</p>';
     pfScreen('オンラインドラフト対戦',room+mode+matchup+'<p class="modal-note">球団選択は不要です。各リーグの候補を同時に指名し、競合時は抽選。外れた側は残りから再指名します。</p>','online',`<div class="pf-launch"><button class="pf-secondary" data-action="online-cancel">退出</button>${launch}</div>`,'online-cancel');return;
   }
   if(o.draftEnabled&&o.draft&&!NightOnlineDraft.complete(o.draft)){
     onlineDraftScreen(o);return;
   }
   const conditions=derby?'':host?`<div class="pf-conditions"><div><label>先攻・後攻</label>${pfChoice([['away','先攻'],['home','後攻']],home?'home':'away','data-online-side')}</div><div><label>イニング</label>${pfChoice(MATCH_INNINGS.map(n=>[n,n+'回']),innings,'data-online-innings')}</div></div>`:`<div class="pf-conditions"><div><label>先攻・後攻</label><b>${typeof o.config?.hostHome==='boolean'?(home?'後攻':'先攻'):'—'}</b></div><div><label>イニング</label><b>${innings?innings+'回':'—'}</b></div></div>`;
   const venue=board?`<section class="pf-venue rb-online-venue"><div class="rb-preview">${boardMiniSVG()}</div><b>リアル野球盤スタジアム</b><small>守備なし · 満員 · 無風</small></section>`:`<section class="pf-venue"><button type="button" class="pf-venue-main" ${host?'data-action="online-park-open"':'disabled'}>${parkMiniSVG(park)}<span><b>${uiEscape(park.name)}</b><small>${host?'球場選択':'ホスト設定'}</small></span><span class="pf-chevron">${host?pfIcon('chevron'):''}</span></button>${derby?'':host?crowdChoice(true)+weatherChoice(park,true):'<div class="pf-light"><label>観客数</label><b>'+uiEscape(CROWD_CHOICES.find(([v])=>v===(o.config?.crowdAttendance||'full'))?.[1]||'満員')+'</b></div>'+weatherChoice(park,true,true,o.config?.matchWeather||'auto')}</section>`;
   let roster='';
   if(!derby&&own&&(host||o.conditionSeed)&&(!o.draftEnabled||NightOnlineDraft.complete(o.draft))){
     const {config,players}=lineupConfig('online'),pitcher=own.pitchers[config.pitcher];
     const preview=`<span class="pf-order-preview">${players.map((p,i)=>`<span><i>${i+1}</i><b>${uiEscape(p.name)}</b><small>${NightSquad.label(p.fieldPos||p.pos)}</small></span>`).join('')}</span>`;
     roster=`<div class="pf-roster">${board?'':pfLink('ball','先発投手',uiEscape(pitcher.name)+` <small class="pf-inline-stat">${pitcher.velocity} km/h</small>`,'online-pitchers-open')}<button type="button" class="pf-link pf-order-link" data-action="online-lineup-open"><span class="pf-link-icon">${pfIcon('lineup')}</span><span class="pf-link-copy"><small>オーダー編成</small><b>${players.length}人</b></span><span class="pf-chevron">${pfIcon('chevron')}</span>${preview}</button></div>`;
   }
   const festSetup=festival?host?`<section class="dr-section"><h3>FESTIVAL 設定</h3><div class="fest-form">${[['online','1種目'],['cup','3種目大会']].map(([v,l])=>`<button data-online-fest-form="${v}" class="${festival.form===v?'chosen':''}">${l}</button>`).join('')}</div><div class="fest-form">${NightFestival.modes.map(([v,l])=>`<button data-online-fest-kind="${v}" class="${festival.kind===v?'chosen':''}" ${festival.form==='cup'?'disabled':''}>${l}</button>`).join('')}</div><div class="fest-form">${NightFestival.themes.map(([v,l])=>`<button data-online-fest-theme="${v}" class="${festival.theme===v?'chosen':''}">${l}</button>`).join('')}</div></section>`:`<p class="modal-note">テーマ：${NightFestival.themes.find(t=>t[0]===festival.theme)?.[1]||''}</p>`:'';
   const options=o.variety?varietyConfigHTML(o.variety,!host):board?'<p class="modal-note">ピッチングマシンを交互に操作。停止位置とパネル衝突で判定し、走者は自動進塁します。</p>':derby?`<p class="modal-note">${festival?'FESTIVAL · '+(festival.form==='cup'?'3種目 / 15球':NightFestival.name(festival.kind)+' / 10球')+' · ポイント勝負 / 相手の打席を観戦':'先攻・後攻を抽選。各2分間、同点の場合は1分延長。相手の打席はリアルタイム観戦できます。'}</p>${own?`<section class="dr-section"><h3>出場打者</h3><button class="dr-selected-player" data-action="online-derby-player-open">${derbySelectedPlayer(own,own.batters.find(b=>b.id===o.myDerbyBatter)||NightOnlineDerby.pickBatter(own))}<i>›</i></button></section>`:''}`:host?`<div class="pf-aux"><button data-action="online-options-open">${pfIcon('gear')}<span>詳細設定</span>${pfIcon('chevron')}</button></div>`:(o.config?`<p class="modal-note">対戦条件（ホスト設定）：${uiEscape(onlineConfigSummary(o.config.rules,o.config.handicap))}${o.config.tiebreak?' / 延長最大3回（無死二塁）':' / 延長なし'}</p>`:'');
   const canStart=connected&&!!o.guestClub&&o.guestReady===true&&stadiumAgreed(o,onlineParkId())&&(!o.communityTournament||o.guestProfile?.id===o.communityTournament.b)&&(derby?o.guestDerbyVersion===NightOnlineDerby.VERSION&&o.guestSyncVersion===ONLINE_SYNC_VERSION:o.guestSyncVersion===ONLINE_SYNC_VERSION);
   const launch=host?`<button class="pf-primary" data-action="online-start" ${canStart?'':'disabled'}>${pfIcon('play')}${canStart?(festival?'FESTIVAL 開始':derby?'HRダービー開始':'対戦開始'):o.guestClub?'相手の準備を待っています':'相手の参加を待っています'}</button>`:`<button class="pf-primary" data-action="online-ready" ${own&&connected&&(derby?o.config?.derbyVersion===NightOnlineDerby.VERSION&&o.config?.syncVersion===ONLINE_SYNC_VERSION:o.conditionSeed&&o.config?.syncVersion===ONLINE_SYNC_VERSION)?'':'disabled'}>${o.myReady?'準備完了（変更する）':'準備完了'}</button>`;
   pfScreen('オンライン対戦',room+mode+matchup+(o.draftEnabled?'<p class="modal-note">'+(NightOnlineDraft.complete(o.draft)?'ドラフト完了：投手3人・スタメン9人・控え3人':'各リーグ1人ずつの候補から同時に指名します。')+'</p>':'')+conditions+venue+roster+festSetup+options+(o.waitFailed?'<button class="pf-secondary pf-wide" data-action="online-rejoin">もう一度接続する</button>':''),'online',`<div class="pf-launch"><button class="pf-secondary" data-action="online-cancel">${host?'部屋を閉じる':'退出'}</button>${launch}</div>`,'online-cancel');
 }
 let derbyOnlineIntent=false;
 function onlineModal(){
   const o=online;let inner='';
   if(!o&&globalThis.NightCommunity&&!globalThis.NightCommunity.hasName()){onlineNameSetup();return;}
   if(!o){
     inner=`<p class="career-status-line">離れた相手と1対1で対戦できます。ホストが部屋を作って合言葉（6文字）を相手に伝え、ゲストがその合言葉で入ります。招待リンクを送れば、開くだけで合言葉が入力された状態になります。接続の仲介にはPeerJSの無料サービスを使います（サーバー代・アカウント不要、要インターネット接続）。</p>
     ${onlineHistoryHTML()}
     ${recentRoomsHTML()}
     <button class="primary-button" data-action="online-host">部屋を作る（ホスト）</button>
     <label class="online-join-label" for="online-code-input">合言葉で参加</label>
     <input id="online-code-input" class="online-code-input" type="text" maxlength="8" placeholder="合言葉を入力" autocomplete="off">
     <button class="primary-button" data-action="online-join">部屋に入る（ゲスト）</button>
     <button class="secondary-button" data-action="close">閉じる</button>`;
   }else{
     globalThis.NightCommunity?.unmount();onlinePregame();return;
   }
   if(globalThis.NightCommunity){inner='<div id="online-community"></div><details data-ui-section="online-history"><summary>最近の部屋・対戦履歴</summary>'+onlineHistoryHTML()+recentRoomsHTML()+'</details><button class="secondary-button" data-action="close">閉じる</button>';}
   modal(`${modalTitle('','オンライン対戦')}${inner}`,'online');
   if(!o&&globalThis.NightCommunity)globalThis.NightCommunity.mount($('online-community'),{invite:pendingInviteCode,host:(isPublic,cup)=>onlineCreateRoom(cup?.code,{publicRoom:isPublic,tournament:cup}),join:(code,cup)=>onlineJoinRoom(code,cup),copy:id=>copyText(id).then(ok=>toast(ok?'フレンドコードをコピーしました':'コピーできませんでした')),restored:()=>{const history=document.querySelector('[data-ui-section="online-history"]');if(history)history.innerHTML='<summary>最近の部屋・対戦履歴</summary>'+onlineHistoryHTML()+recentRoomsHTML();}});
   if(!o&&pendingInviteCode){const input=$('online-code-input');if(input&&!input.value)input.value=pendingInviteCode;}
 }
 let pendingInviteCode='';
 function onlineInviteUrl(code){return location.origin+location.pathname+'?room='+encodeURIComponent(code);}
 async function copyText(text){
   try{await navigator.clipboard.writeText(text);return true;}catch{}
   try{const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return !!ok;}catch{return false;}
 }
 // v143: the host lobby's innings ARE settings.innings (the normal-match
 // value). The room object only mirrors it for the guest-start record;
 // changing it in the lobby writes settings.innings and saves, so the
 // normal match setup shows the same value, and vice versa.
 async function onlineCreateRoom(codeOverride,communityOptions={}){
   if(globalThis.NightCommunity&&!globalThis.NightCommunity.hasName()){onlineNameSetup();return;}
   onlineCleanup();
   const code=codeOverride||NightOnline.makeCode(),board=derbyOnlineIntent==='board'&&!communityOptions.tournament,variety=derbyOnlineIntent==='variety'&&!communityOptions.tournament,derby=!!derbyOnlineIntent&&!board&&!variety&&!communityOptions.tournament,festival=derbyOnlineIntent==='festival'&&derby?festivalConfig(settings.festivalForm==='cup'?'cup':'online'):null;derbyOnlineIntent=false;
   online={role:'host',code,session:null,myClub:onlineSelectionClubs().some(c=>c.id===(derby?settings.derbyClub:variety?varietyPrefs.own:board?boardPrefs.own:settings.matchTeam))?(derby?settings.derbyClub:variety?varietyPrefs.own:board?boardPrefs.own:settings.matchTeam):onlineClubs()[0].id,myDerbyBatter:derby?settings.derbyBatter:undefined,guestClub:null,myPitcher:0,guestPitcher:0,guestReady:false,conditionSeed:onlineSeed(),mode:derby?'derby':'match',realBoard:board,variety:variety?NightVariety.config(varietyPrefs.config):null,festival,innings:variety?varietyPrefs.innings:board?boardPrefs.innings:settings.innings,hostHome:variety?varietyPrefs.home:board?boardPrefs.home:true,park:derby?settings.derbyPark:variety?varietyPrefs.park:null,started:false,endSent:false,status:'接続を準備中…',pitchSeq:0,lastPitchObj:null,lastStateAt:0,lastStatePhase:'',latency:new NightOnline.LatencyEstimator(),delayQueue:new NightOnline.InputDelayQueue(),pingTimer:null,lastGuestAgeMs:null,communityPublic:communityOptions.publicRoom===true,communityTournament:communityOptions.tournament||null,communityReady:false};
   if(online.communityTournament&&(NightTeams.get(online.myClub)?.custom||online.myClub==='dream-custom'))online.myClub=NightTeams.all[0].id;
   const created=online;globalThis.NightCommunity?.start();
   onlineModal();
   try{
     created.session=await NightOnline.host(code,{
       onReady:()=>{if(online===created){online.communityReady=true;NightOnline.rememberRoom({code,role:'host',club:online.myClub});online.status='合言葉を相手に伝えてください。接続を待っています…';onlineLobbyRefresh();}},
       allowSpectator:()=>online===created&&created.communityPublic&&!created.variety&&!created.draftEnabled&&created.mode==='match'&&created.started&&!created.endSent,
       allowGuest:meta=>!created.communityTournament||meta?.communityId===created.communityTournament.b,
       onOpen:()=>{if(online===created){online.status='ゲストが接続しました。相手の準備を待っています…';online.session?.send({t:'lobby-mode',mode:online.mode,realBoard:!!online.realBoard});onlineSendLobbyConfig();onlineLobbyRefresh();startHostPing();}},
       onData:m=>{if(online===created)onlineHostData(m);},
       onInterrupt:()=>{if(online===created)onlineConnectionInterrupted();},onResume:()=>{if(online===created)onlineConnectionResumed();},onClose:()=>{if(online===created)onlinePeerGone();},
       onError:kind=>{if(online===created&&!online.started){online.communityReady=false;online.status=kind==='taken'?'合言葉が重複しました。部屋を作り直してください。':'接続エラーが発生しました。';onlineLobbyRefresh();}}
     });
     if(online!==created)created.session?.destroy();else refreshCommunityRoom();
   }catch{if(online===created){online.communityReady=false;online.status='通信ライブラリを読み込めませんでした。ネット接続を確認してください。';onlineLobbyRefresh();}}
 }
 async function onlineJoinRoom(codeOverride,cup=null){
   const code=(codeOverride||($('online-code-input')?.value||'')).trim().toUpperCase();
   if(code.length<4){toast('合言葉を入力してください');return;}
   if(globalThis.NightCommunity&&!globalThis.NightCommunity.hasName()){pendingInviteCode=code;onlineNameSetup();return;}
   pendingInviteCode='';
   onlineCleanup();
   online={role:'guest',code,session:null,myClub:null,myPitcher:0,myReady:false,conditionSeed:null,config:null,mode:'match',started:false,status:'接続中…',ended:false,lastUiKey:'',lastLat:0,waiting:false,waitAttempts:0,waitFailed:false,communityTournament:cup||globalThis.NightCommunity?.findAssignmentFor(code)||null};
   const joined=online;globalThis.NightCommunity?.start();
   onlineModal();
   try{
     // Guests wait for the host (v112): if the room is not open yet, the
     // join retries in the background instead of failing, and connects
     // on its own once the host opens the room. 退出する cancels the wait.
     joined.session=await NightOnline.join(code,{
       onOpen:()=>{if(online===joined){online.waiting=false;online.status='接続しました。自分の球団を選んでください。';if(online.myClub||online.draftEnabled)onlineSendClub();onlineLobbyRefresh();}},
       onData:m=>{if(online===joined)onlineGuestData(m);},
       onInterrupt:()=>{if(online===joined)onlineConnectionInterrupted();},onResume:()=>{if(online===joined)onlineConnectionResumed();},onClose:()=>{if(online===joined)onlinePeerGone();},
       onWaiting:n=>{if(online===joined&&!online.started){online.waiting=true;online.waitAttempts=n;online.status='ホストを待っています…（自動で再接続を試みています · '+n+'回目）';onlineLobbyRefresh();}},
       onError:kind=>{if(online===joined&&!online.started){online.waiting=false;if(kind==='notfound'){online.waitFailed=true;online.status='ホストが見つかりませんでした。ホストが部屋を開いてから、もう一度接続してください。';}else online.status='接続エラーが発生しました。';onlineLobbyRefresh();}}
     },{wait:true,retryMs:3000,maxWaitMs:120000,communityId:globalThis.NightCommunity?.profile().id});
     if(online!==joined)joined.session?.destroy();
   }catch{if(online===joined){online.status='通信ライブラリを読み込めませんでした。ネット接続を確認してください。';onlineLobbyRefresh();}}
 }
 function onlinePeerGone(){
   if(!online)return;if(matchReady&&!matchReady.started){matchReady=null;loadingState.prep=false;loadingState.asset=null;renderLoading();}globalThis.NightCommunity?.setRoom(null);online.communityReady=false;online.session?.destroy?.();
   if(game?.onlineDerby){online.ended=true;game.paused=true;online.derbySpectator=null;modal(`${modalTitle('','接続が切れました')}<button class="primary-button" data-action="online-exit">ホームへ戻る</button>`,'online-gone');return;}
   if(online.sync){if(online.sync.disconnected)return;online.sync.disconnected=true;online.delayQueue?.clear();if(review.playback){review.close();$('game').classList.remove('replay-active');$('replay-label').hidden=true;}if(game)game.paused=true;}

   if(online.role==='guest'){
     if(online.started&&!online.ended&&(game?.mirror||game?.onlineDerby)&&game.phase!=='ended'){online.ended=true;game.paused=true;modal(`${modalTitle('','接続が切れました')}<p class="career-status-line">相手との接続が切断されました。</p><button class="primary-button" data-action="online-exit">ホームへ戻る</button>`,'online-gone');}
     else if(!online.started){online.myReady=false;online.status='相手との接続が切れました。';onlineModal();}
     return;
   }
   if(online.started&&game&&game.phase!=='ended'){game.paused=true;modal(`${modalTitle('','接続が切れました')}<p class="career-status-line">相手との接続が切断されました。試合は一時停止しています。</p><button class="primary-button" data-action="online-exit">ホームへ戻る</button>`,'online-gone');}
   else if(!online.started){online.draft=null;online.draftSecrets={};online.draftPending=null;online.draftChoice=null;online.draftRosterOpen=false;online.guestClub=null;online.guestLineup=null;online.guestReady=false;online.status='ゲストが退出しました。接続を待っています…';onlineLobbyRefresh();}
 }
 const REACTIONS=['👏','🔥','😂','👍','😱','😤','❤️','🎉','😢','😡','👎','💪'];
 let reactionTimer=0;
 function showReaction(e){
   const stamp=Object.hasOwn(NightOnlineDraft.STAMPS,e)?NightOnlineDraft.STAMPS[e]:null;
   if(!REACTIONS.includes(e)&&!stamp)return;
   const el=$('react-pop');if(!el)return;
   el.textContent='';if(stamp){const img=document.createElement('img');img.src=stamp[0];img.alt=stamp[1];const label=document.createElement('span');label.textContent=stamp[1];el.append(img,label);}else el.textContent=e;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
   clearTimeout(reactionTimer);reactionTimer=setTimeout(()=>el.classList.remove('show'),1950);
 }
 function sendReaction(e){
   if(!online?.started||!online.session?.open||(!REACTIONS.includes(e)&&!Object.hasOwn(NightOnlineDraft.STAMPS,e)))return;
   const now=performance.now();if(online.lastReactionAt!=null&&now-online.lastReactionAt<500)return;online.lastReactionAt=now;
   online.session.send({t:'react',e});showReaction(e);$('react-panel').hidden=true;
 }
 let chatTimer=0;
 function showQuickChat(text,mine){
   const el=$('chat-pop');if(!el||!text)return;
   el.textContent=(mine?'':'相手： ')+text;el.hidden=false;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');
   clearTimeout(chatTimer);chatTimer=setTimeout(()=>{el.classList.remove('show');el.hidden=true;},2600);
 }
 function sendQuickChat(index){
   const text=NightOnline.quickChatText(index);
   if(!text||!online?.started||!online.session?.open)return;
   online.session.send({t:'chat',i:index});showQuickChat(text,true);$('react-panel').hidden=true;
 }
 function onlineHostData(m){
   const o=online;if(!o||o.role!=='host')return;
   if(o.sync)o.sync.lastRx=performance.now();if(m.t==='match-load'){receivePreparation(m);return;}if(m.t==='sync-lost'){onlinePeerGone();return;}
   if(m.t==='pong'){if(o.latency){o.latency.add(performance.now()-Number(m.ts),Number(m.gt),Number(m.ts));o.peerJitter=Math.max(0,Math.min(150,Number(m.jitter)||0));if(game?.onlineGame&&!game.mirror)game.onlineRttMs=o.latency.ewma;const v=o.latency.oneWayMs();if(!o.started&&o._latShown!==v){o._latShown=v;o.session?.send({t:'latency',ms:v});}}return;}
   if(m.t==='community-profile'){const p=globalThis.NightCommunity?.safeProfile(m.profile);if(p&&p.id===o.guestProfile?.id)o.guestProfile=p;return;}
   if(m.t==='draft-hello'){
     if(o.started||!o.draftEnabled||m.syncVersion!==ONLINE_SYNC_VERSION)return;
     const p=NightCommunity?.safeProfile(m.community);if(!p)return;
     o.guestProfile=p;o.guestSyncVersion=m.syncVersion;o.guestClub=NightOnlineDraft.teamId('guest');
     o.remoteClub=NightOnlineDraft.complete(o.draft)?NightOnlineDraft.build(o.draft,'guest'):NightOnlineDraft.team('guest',p.name);
     o.status='ゲスト：'+p.name+' · ドラフト準備完了';onlineSendLobbyConfig();onlineLobbyRefresh();return;
   }
   if(m.t==='club'){
     if(o.started||o.draftEnabled&&(!NightOnlineDraft.complete(o.draft)||m.club!==NightOnlineDraft.teamId('guest')||m.draftId!==o.draft.id)||!o.draftEnabled&&String(m.club).startsWith('online-draft-'))return;
     o.guestProfile=globalThis.NightCommunity?.safeProfile(m.community)||null;
     if(o.communityTournament&&o.guestProfile?.id!==o.communityTournament.b){o.status='大会の対戦相手が異なります。';onlineLobbyRefresh();return;}
     const club=o.draftEnabled?NightOnlineDraft.build(o.draft,'guest'):NightOnlineDraft.receiveClub(m.club,m.customTeam,m.dreamDefs);if(!club||o.communityTournament&&(club.custom||club.id==='dream-custom')||o.draft&&o.guestClub&&club.id!==o.guestClub)return;
     o.guestBreak=m.fieldBreak===true;o.remoteClub=club;if(o.variety)o.guestVarietyDeck=NightVariety.config({...o.variety,deck:m.varietyDeck}).deck;
     o.guestClub=club.id;o.guestUniforms={home:NightUniforms.cleanKit(m.uniforms?.home),away:NightUniforms.cleanKit(m.uniforms?.away)};o.guestLineup=onlineNormalizeLineup(onlineOtherClub(o)||club,m);o.guestPitcher=o.guestLineup.pitcher;o.guestReady=m.ready===true&&(!o.draftEnabled||NightOnlineDraft.complete(o.draft)&&m.draftId===o.draft.id);o.guestSyncVersion=m.syncVersion;o.guestDerbyBatter=m.derbyBatter;o.guestDerbyVersion=m.derbyVersion;
     o.guestParkId=m.parkAck;o.guestParkCheck=m.parkCheck;
     const parkMismatch=o.guestReady&&!stadiumAgreed(o,onlineParkId());if(parkMismatch)o.guestReady=false;
     o.session?.send({t:'lobby-mode',mode:o.mode||'match',realBoard:!!o.realBoard});onlineSendLobbyConfig();
     o.status=parkMismatch?'球場設定を再確認してください。旧版の場合は更新が必要です。':`ゲスト：${club.name} · ${(o.mode==='derby'?o.guestDerbyVersion!==NightOnlineDerby.VERSION:o.guestSyncVersion!==ONLINE_SYNC_VERSION)?'最新版に更新してください':o.guestReady?'準備完了':'編成中'}`;
     onlineLobbyRefresh();return;
   }
   if(m.t==='draft-pick'){onlineDraftPick(m.id,m.index,'guest',m.draftId);return;}
   if(m.t==='draft-lottery'){onlineDraftLotteryAction(m.kind,m.value,m.index,'guest',m.draftId);return;}
   if(m.t==='guest-left'){onlinePeerGone();return;}
   if(m.t==='rematch-yes'&&o.rematchState==='offered'){o.rematchState='';if(o.rematchSwap)o.hostHome=!o.hostHome;startOnlineMatch();return;}
   if(m.t==='rematch-no'&&o.rematchState==='offered'){o.rematchState='declined';if(game&&modalKind==='result')showFinalResult();else if(modalKind==='online-derby-result')onlineDerbyResultModal();return;}
   if(m.t==='derby-view-v2'||m.t==='derby-pose'){onlineDerbyApplyFrame(m);return;}
   if(m.t==='derby-ball-v2'){onlineDerbyPeerBall(m);return;}
   if(m.t==='derby-turn-v2'){onlineDerbyPeerTurn(m);return;}
   const g=game;if(!g||!o.started)return;
   if(m.t==='react'){showReaction(m.e);return;}
   if(m.t==='chat'){const t=NightOnline.quickChatText(m.i);if(t)showQuickChat(t,false);return;}
   if(Number.isFinite(m.ct)&&o.latency)o.lastGuestAgeMs=o.latency.ageMs(m.ct,performance.now());
   const sync=o.sync;if(!sync||sync.disconnected)return;
   if(m.t==='sync-resume-request'){if(Number.isInteger(m.epoch)&&m.epoch<=sync.epoch&&(!sync.recovering||sync.resumeEpoch==null))onlineConnectionResumed();return;}
   if(m.epoch!==sync.epoch)return;
    if(m.t==='sync-resume-ack'&&sync.recovering&&sync.resumeEpoch===m.epoch){
     sync.recovering=false;sync.resumeEpoch=null;sync.lastRx=performance.now();game.paused=false;
     if(modalKind==='online-reconnecting')closeModal(false);onlineTick(g,true);updateUI();return;
    }
    if(sync.recovering)return;
    if(m.t==='variety-inspect'){
     if(g.variety&&!sync.lock&&!g.startBlocked&&!g.paused&&m.pitchSeq===o.pitchSeq&&m.phase===g.phase&&m.atBat===g.plateAppearanceKey){g.varietyInspect(g.opponentSide);onlineTick(g,true);}return;
    }
    if(['variety-card','variety-ready','variety-hold','variety-arm'].includes(m.t)){
     const w=g.variety?.window,side=g.opponentSide;
     if(w&&w.id===m.window&&!sync.lock&&!g.startBlocked&&!g.paused){
      if(['variety-card','variety-arm'].includes(m.t)&&typeof m.id==='string'&&Number.isSafeInteger(m.request)&&m.request>0){
       w.remoteCommands??=[];if(w.remoteCommands.includes(m.request)||w.remoteCommands.length>=64)return;w.remoteCommands.push(m.request);
       const ok=!!w.holding?.[side]&&(m.t==='variety-arm'?g.varietyArm(side,m.id):g.varietyUse(side,m.id,m.params&&typeof m.params==='object'?m.params:{}));
       w.ack[side]={request:m.request,ok};
      }else if(m.t==='variety-ready')g.varietyReady(side,w.id);else if(m.t==='variety-hold')g.varietyHold(side,w.id);
      onlineTick(g,true);
     }return;
    }
    if(m.t==='board-extra'){
     const e=g.boardExtension,side=g.opponentSide;
     if(!g.startBlocked&&!g.paused&&!sync.lock&&e?.id===m.id){
      if(m.action==='tap')g.boardTap(side);
      else if(m.action==='respond'&&typeof m.accept==='boolean')g.boardRespond(side,m.accept);
     }return;
    }

    if(m.t==='cut-skip'){if(g.phase==='cinematic'&&g.broadcastCut?.id===m.id&&!sync.lock&&g.endBroadcastCut())onlineTick(g,true);return;}
   if(m.t==='intro-skip'){if(g.broadcastIntro&&m.halfKey===NightIntro.halfKey(g)&&!sync.lock&&g.skipIntro())onlineTick(g,true);return;}
   if(m.t==='reserve-field'){
    if(o.guestBreak&&m.pitchSeq===o.pitchSeq&&bookable())book(g.opponentSide);
    return;
   }
   if(m.t==='break-request'){
    const turn=breakTurn();
    if(turn&&m.turn===turn.key&&m.pitchSeq===o.pitchSeq)onlineAcquire('break','guest');
    return;
   }
   if(m.t==='break-pose'){fieldBreak?.receive(m);return;}
   if(m.t==='sync-menu'){
     if(!sync.lock&&!sync.request&&['pause','bench','settings','roster','history','box','tactics','howto'].includes(m.kind)){sync.request={kind:m.kind,owner:'guest'};onlineSyncTick();}
     else o.session?.send({t:'sync-menu-denied',epoch:sync.epoch});
     return;
   }
   if(m.t==='sync-replay-ready'){onlineBeginReplay(m.id);return;}
   if(m.t==='sync-replay-skip'){if(sync.lock?.id===m.id&&sync.lock.kind==='replay')onlineSkipReplay();return;}
   if(m.t==='sync-done'){onlineMarkDone('guest',m.id);return;}
   if(m.t==='sync-release-ack'){onlineRelease(m.id);return;}
   if(m.t==='sync-call-seen'){const d=sync.decision;if(d?.id===m.id&&d.owner==='guest'&&d.seenAt==null)d.seenAt=performance.now();return;}
   if(m.t==='sync-call-pass'){const d=sync.decision;if(!sync.lock&&!g.paused&&d?.id===m.id&&d.owner==='guest'&&d.seenAt!=null)onlinePassDecision(d);return;}
   if(m.t==='sub'){
     const l=sync.lock;if(!l||l.kind!=='menu'||l.owner!=='guest'||l.done.guest||l.releasing||l.id!==m.idLock)return;
     const ok=applyRemoteSub(g,m);onlineTick(g,true);o.session?.send({t:'sync-sub-result',seq:m.seq,ok});return;
   }
   if(m.t==='running-mode'&&(!sync.lock||sync.lock.kind==='menu'&&sync.lock.owner==='guest'&&!sync.lock.releasing)){if(!g.realBoard)g.remoteRunning=!!m.manual;return;}
   if(sync.lock||g.paused)return;
   if(m.t==='abs-challenge'||m.t==='play-challenge'){
     const d=sync.decision,kind=m.t==='abs-challenge'?'abs':'play';
     if(d?.id!==m.decision||d.owner!=='guest'||d.kind!==kind||d.seenAt==null)return;
     if(kind==='abs')g.requestAbsChallenge(true);else if(g.baseCall?.cpu)g.requestPlayChallenge(true);return;
   }
   if(m.t==='home-run-skip'){
    if(m.pitchSeq===o.pitchSeq&&m.fsq===o.fieldBaseSeq)onlineSkipHomeRun();
    return;
   }
   if(m.t==='steal'){
    // A guest can tap while the host has just started the next windup.
    // Accept that one aim->windup race only for the same plate appearance.
    const current=m.pitchSeq===o.pitchSeq||m.phase==='aim'&&g.phase==='windup'&&m.pitchSeq+1===o.pitchSeq;
    if(current&&g.remoteBatter&&m.atBat===g.plateAppearanceKey&&typeof m.on==='boolean'&&g.setStealIntent(m.on,true)){
     onlineTick(g,true);updateUI();
    }
    return;
   }
   if(m.pitchSeq!==o.pitchSeq)return;
   if(m.t==='defense-alignment'){
    if(m.atBat===g.plateAppearanceKey&&g.setDefenseAlignment(m.alignment,true)){onlineTick(g,true);updateUI();}return;
   }
   if(m.t==='defense-catch'){
    if(m.fsq===o.fieldBaseSeq&&m.atBat===g.plateAppearanceKey&&g.commandCatch(m.kind,true)){onlineTick(g,true);updateUI();}return;
   }
   if(m.t==='defense-relay'){
    if(m.atBat===g.plateAppearanceKey&&g.commandDefenseRelay(true,m.power===true)){onlineTick(g,true);updateUI();}return;
   }
   if(m.t==='runner-button'){
    if(m.atBat===g.plateAppearanceKey&&g.remoteRunningButton(m.action,m.ids)){onlineTick(g,true);updateUI();}return;
   }
   if(m.t==='defense-base'){
    if(m.atBat===g.plateAppearanceKey&&g.commandDefenseBase(m.base,true,m.power===true)){onlineTick(g,true);updateUI();}return;
   }
   if(m.t==='pitch-decision'&&g.phase==='aim'&&g.remotePitching){
     if(m.ibb){if(m.atBat===g.plateAppearanceKey&&g.intentionalWalk(false,true))onlineTick(g,true);return;}
     const kx=g.cursor.x,ky=g.cursor.y;g.pitchType=m.pitchType;g.setCursor(m.aim?.x||0,m.aim?.y||0);g.remoteShift=m.shift?'pull':'none';g.remoteDefense=g.resolveDefenseAlignment(m.alignment);g.remoteThrowPitch(m.maxEffort===true,m.heldMs);g.cursor.x=kx;g.cursor.y=ky;
   }else if(m.t==='swing'&&g.phase==='pitch'&&g.remoteBatter&&g.pitch&&!g.pitch.swung){
     if(!Number.isFinite(m.delta)||Math.abs(m.delta)>1.2||!Number.isFinite(m.aim?.x)||!Number.isFinite(m.aim?.y)||Math.abs(m.aim.x)>1.55||Math.abs(m.aim.y)>1.55||m.atBat!=null&&m.atBat!==g.plateAppearanceKey)return;
     if(g.qualityMatch){g.pitch.progress=1+m.delta;g.pitch.inputEvaluation={time:g.pitch.duration*(1+m.delta),source:'remote'};}
     if(m.bunt){g.bunt=true;if(g.qualityMatch)g.buntBall(m.aim,m.delta);else g.buntBall();}
     else g.attempt({x:m.aim?.x||0,y:m.aim?.y||0},!!m.power,Math.max(-1.2,Math.min(1.2,Number(m.delta)||0)),false);
   }else if(m.t==='runner-command'&&g.remoteBatter){g.remoteCommandRunner(m.id,m.base);}
   else if(m.t==='runner-commands'&&g.remoteBatter){g.remoteCommandRunners(m.commands);}

 }
 // Apply a substitution for the guest's team on the authoritative game:
 // briefly treat the guest as the game's user so the standard substitution
 // methods validate and apply against the guest's lineup, then swap back.
 function applyRemoteSub(g,m){
   const flip=()=>{g.userHome=!g.userHome;[g.homePitcherIndex,g.awayPitcherIndex]=[g.awayPitcherIndex,g.homePitcherIndex];[g.usedPitchers,g.usedCpuPitchers]=[g.usedCpuPitchers,g.usedPitchers];};
   let ok=false;const emit=g.emit;flip();g.emit=(type,data)=>{if(type!=='update')emit(type,data);};
   try{
     if(m.kind==='hit'||m.kind==='run')ok=g.substitute(m.id,{type:m.kind,base:m.base});
     else if(m.kind==='pitch')ok=g.changePitcher(Number(m.index));
     else if(m.kind==='fielder')ok=g.changeFielder(m.outId,m.id);
     else if(m.kind==='defense')ok=g.swapFieldPosition(m.id,m.pos);
   }catch{}finally{flip();g.emit=emit;}updateUI();return !!ok;
 }
 // v182: online matches share the normal match setup. The host picks
 // the variant rules, handicap and tiebreak in the lobby — the values
 // live in settings, exactly like the lobby innings since v143 — and
 // the start message carries them to the guest so both engines run the
 // same match. The variant rules apply to both teams symmetrically and
 // travel as-is; the handicap crosses the wire in ABSOLUTE home/away
 // terms (onlineHandicapWire) so its meaning can never flip with the
 // sides, and each side converts it back to its own perspective
 // (onlineHandicapLocal) when building its NightGame. The engine gates
 // accept these only via the explicit onlineMatch opt-in both starters
 // pass. The starting pitcher is each player's own pick: the guest's
 // rides the club message, the host's the start message. Hardcore is a
 // per-device display choice and is deliberately NOT synced — each
 // side applies its own settings.hardcore locally.
 function onlineRulesConfig(){
   if(online?.realBoard||online?.variety)return {};
   return {fullCount:!!settings.variantFullCount,metalBat:!!settings.variantMetalBat,lowReboundBat:!!settings.variantLowReboundBat,noBreaking:!!settings.variantNoBreaking,twoOuts:!!settings.variantTwoOuts};
 }
 function onlineHandicapWire(){
   if(online?.realBoard||online?.variety)return {homeRuns:0,awayRuns:0,homeOuts:3,awayOuts:3};
   if(online?.communityTournament)return {homeRuns:0,awayRuns:0,homeOuts:0,awayOuts:0};
   return online?.hostHome
     ?{homeRuns:settings.handicapUserRuns,awayRuns:settings.handicapCpuRuns,homeOuts:settings.handicapUserOuts,awayOuts:settings.handicapCpuOuts}
     :{homeRuns:settings.handicapCpuRuns,awayRuns:settings.handicapUserRuns,homeOuts:settings.handicapCpuOuts,awayOuts:settings.handicapUserOuts};
 }
 function onlineRated(home,away){
   const o=online,h=onlineHandicapWire();
   return !!o&&!o.draftEnabled&&![home,away].some(c=>c?.id==='dream-custom')&&!o.realBoard&&!o.variety&&o.mode!=='derby'&&!Object.values(onlineRulesConfig()).some(Boolean)&&
     !h.homeRuns&&!h.awayRuns&&(!h.homeOuts||h.homeOuts===3)&&(!h.awayOuts||h.awayOuts===3)&&
     [home,away].every(c=>!c?.custom||!Object.values(c.customDefinition?.edits||{}).some(e=>Object.keys(e).some(k=>k!=='name'&&k!=='mascot'&&k!=='momongaForm'&&k!=='ugCharacter')));
 }
 function onlineHandicapLocal(wire,home){
   if(!wire||typeof wire!=='object')return undefined;
   return home?{userRuns:wire.homeRuns,cpuRuns:wire.awayRuns,userOuts:wire.homeOuts,cpuOuts:wire.awayOuts}
              :{userRuns:wire.awayRuns,cpuRuns:wire.homeRuns,userOuts:wire.awayOuts,cpuOuts:wire.homeOuts};
 }
 function onlineConfigSummary(rules,handicap){
   const names={fullCount:'フルカウント開始',metalBat:'金属バット',lowReboundBat:'低反発バット',noBreaking:'変化球禁止',twoOuts:'2アウト制'};
   const parts=Object.keys(names).filter(k=>rules?.[k]).map(k=>names[k]);
   if(handicap&&(handicap.homeRuns||handicap.awayRuns||handicap.homeOuts!==3||handicap.awayOuts!==3)){
     const h=[];
     if(handicap.homeRuns)h.push(`ホーム先行${handicap.homeRuns}点`);
     if(handicap.awayRuns)h.push(`アウェイ先行${handicap.awayRuns}点`);
     if(handicap.homeOuts!==3)h.push(`ホーム${handicap.homeOuts}アウト`);
     if(handicap.awayOuts!==3)h.push(`アウェイ${handicap.awayOuts}アウト`);
     if(h.length)parts.push('ハンデ（'+h.join('・')+'）');
   }
   return parts.length?parts.join(' / '):'変則ルール・ハンデなし';
 }
 function onlineSendLobbyConfig(){
   const o=online;if(!o||o.role!=='host')return;
   refreshCommunityRoom();o.session?.send({t:'lobby-config',draftEnabled:!!o.draftEnabled,draftHostName:o.draftEnabled?NightCommunity?.profile()?.name:null,draft:o.draftEnabled?o.draft||null:null,dreamDefs:NightOnlineDraft.dreamWire(NightTeams.get(o.myClub)),crowdAttendance:settings.crowdAttendance,realBoard:!!o.realBoard,variety:o.variety?{...o.variety,deck:[]}:null,customTeam:globalThis.NightCustomTeams?.wire(NightTeams.get(o.myClub)),matchWeather:settings.matchWeather,rules:onlineRulesConfig(),handicap:onlineHandicapWire(),innings:o.realBoard||o.variety?o.innings:settings.innings,club:o.myClub,hostHome:o.hostHome,park:onlineParkId(),parkSpec:onlineParkSpec(onlineParkId()),conditionSeed:o.conditionSeed,tiebreak:onlineTiebreak(o),festival:o.festival||null,derbyVersion:NightOnlineDerby.VERSION,syncVersion:ONLINE_SYNC_VERSION});
 }
 function startOnlineMatch(){
   const o=online;if(!o||o.role!=='host'||!o.guestClub||!o.session?.open)return;
   if(o.communityTournament&&o.started)return;
   if(o.mode==='derby'){startOnlineDerby();return;}
   if(o.draftEnabled&&!NightOnlineDraft.complete(o.draft))return;
   const homeId=o.hostHome?o.myClub:o.guestClub,awayId=o.hostHome?o.guestClub:o.myClub;
   const mine=onlineOwnClub(o),guest=onlineOtherClub(o)||NightTeams.get(o.guestClub),home=o.hostHome?mine:guest,away=o.hostHome?guest:mine;
   if(!home||!away||!mine||o.communityTournament&&(home.custom||away.custom))return;
   if(o.guestSyncVersion!==ONLINE_SYNC_VERSION||!o.guestReady&&!o.started||o.communityTournament&&o.guestProfile?.id!==o.communityTournament.b)return;
   const park=o.realBoard?'tokyo-dome':o.draftEnabled?onlineParkId():o.park||home.park;
   if(!stadiumAgreed(o,park)){toast('球場設定が更新されました。相手の確認を待ってください。');onlineSendLobbyConfig();return;}
   const {config:hostLineup}=lineupConfig('online'),guestLineup=onlineNormalizeLineup(guest,o.guestLineup);
   if(o.started)o.conditionSeed=onlineSeed();
   const umpireId=NightGame.pickUmpire().id;
   const rules=onlineRulesConfig(),forecast=o.realBoard?{weather:'clear',wind:0}:matchWeatherForecast(NightPlayers.parks.find(p=>p.id===park)||NightPlayers.parks[0]);
   const uniforms={home:o.hostHome?NightUniforms.snapshot(home,'home'):NightUniforms.resolvedKit(home,'home',o.guestUniforms?.home||{}),away:o.hostHome?NightUniforms.resolvedKit(away,'away',o.guestUniforms?.away||{}):NightUniforms.snapshot(away,'away')};
   o.communityMatch=globalThis.NightCommunity?.beginMatch(o.code,o.guestProfile,o.hostHome,{rated:onlineRated(home,away),mode:o.draftEnabled?'draft':o.realBoard?'board':o.variety?'variety':'match',tournament:o.communityTournament})||null;o.ratingResult=null;
   o.session?.send({t:'start',draft:o.draftEnabled?o.draft:null,dreamDefs:{home:NightOnlineDraft.dreamWire(home),away:NightOnlineDraft.dreamWire(away)},realBoard:!!o.realBoard,variety:o.variety?{...o.variety,deck:[]}:null,community:o.communityMatch,crowdAttendance:o.realBoard?'full':settings.crowdAttendance,home:homeId,away:awayId,customTeams:{home:globalThis.NightCustomTeams?.wire(home),away:globalThis.NightCustomTeams?.wire(away)},uniforms,umpireId,innings:o.realBoard||o.variety?o.innings:settings.innings,difficulty:settings.difficulty,park,parkSpec:onlineParkSpec(park),weather:forecast.weather,wind:forecast.wind,rules,handicap:onlineHandicapWire(),tiebreak:onlineTiebreak(o),hostPitcher:hostLineup.pitcher,hostHome:o.hostHome,hostLineup,guestLineup,conditionSeed:o.conditionSeed,syncVersion:ONLINE_SYNC_VERSION});
   NightOnline.rememberRoom({code:o.code,role:'host',club:o.myClub,opp:o.guestClub});
   closeModal(false);unlockAudio();lastMode=o.variety?'variety':o.realBoard?'board':'match';saved=false;if(!o.realBoard&&!o.variety)clearCheckpoint();
   game=new NightGame('match',settings.difficulty,onEvent,{qualityMatch:!o.realBoard&&!o.variety,reliefRosterEnabled:!o.realBoard&&!o.variety&&!o.draftEnabled,reliefPitchers:hostLineup.reliefPitchers,opponentReliefPitchers:guestLineup.reliefPitchers,realBoard:!!o.realBoard,variety:o.variety,clubs:{home,away},homeTeamId:homeId,awayTeamId:awayId,userHome:o.hostHome,innings:o.realBoard||o.variety?o.innings:settings.innings,crowdAttendance:o.realBoard?'full':settings.crowdAttendance,park,umpireId,weather:forecast.weather,wind:forecast.wind,pitcher:hostLineup.pitcher,opponentPitcher:guestLineup.pitcher,order:hostLineup.order,fielding:hostLineup.fielding,opponentOrder:guestLineup.order,opponentFielding:guestLineup.fielding,conditionSeed:o.conditionSeed,defenseSpeed:settings.defenseSpeed,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,battingAssist:settings.battingAssist,remoteSide:o.hostHome?'away':'home',variantRules:rules,handicap:onlineHandicapLocal(onlineHandicapWire(),o.hostHome),onlineMatch:true,tiebreak:onlineTiebreak(o),hardcore:!!settings.hardcore});
   if(game.variety&&o.variety.mode==='select'){
    const temp=NightVariety.create({...o.variety,deck:o.guestVarietyDeck||[]});game.variety.hands[game.opponentSide]=temp.hands[game.opponentSide];game.variety.deal[game.opponentSide]=game.variety.hands[game.opponentSide].length;
   }
   game.uniformKits=uniforms;game.onlineGame=true;game.onlineRttMs=o.latency?.ewma??180;o.started=true;o.pitchSeq=0;o.lastPitchObj=null;o.lastStateAt=0;o.lastStatePhase='';o.endSent=false;o.lastEnd=null;o.rematchState='';o.resultRecorded=false;onlineInitSync(o);refreshCommunityRoom();
   activateGame();updateStyle();updateUI();
 }
 // Full render state for the guest's mirror game (see NightGame.applyMirror).
 function onlineState(g,o){
   const fieldPhase=(['field','result','play-call','play-review'].includes(g.phase)||g.phase==='cinematic'&&g.broadcastCut?.resume==='result')&&g.field;
   let field=null;
   if(fieldPhase)field=NightOnlineCodec.fieldWire(g.field);
   let fsq=0;if(field){if(o._ofield!==g.field){o._ofield=g.field;o._fseq=(o._fseq||0)+1;}fsq=o._fseq;}
   return {
     incidents:g.incidents||null,canBreak:!!o.guestBreak&&!!renderer.animatePlayer&&!renderer._lossView,epoch:o.sync?.epoch??0,recovering:!!o.sync?.recovering,lock:o.sync?.lock||null,decision:o.sync?.decision?{id:o.sync.decision.id,kind:o.sync.decision.kind,owner:o.sync.decision.owner}:null,removed:g.removedPlayers,substitutions:g.substitutions,phase:g.phase,defenseAlignment:g.activeDefenseAlignment,variety:g.variety?{...NightVariety.wire(g.variety,g.opponentSide),canRewind:!!g._varietyUndo,undoPreview:g._varietyUndo?.state?Object.fromEntries(['outs','balls','strikes','awayScore','homeScore','bases'].map(k=>[k,g._varietyUndo.state[k]])):null,lastAtBat:g._varietyLastAtBat,repeat:g._varietyRepeat,lastBet:g.variety.lastBet}:null,boardExtension:g.boardExtension||null,boardExtensionUsed:!!g.boardExtensionUsed,boardEncorePending:!!g.boardEncorePending,boardScheduledInnings:g.boardScheduledInnings??g.totalInnings,totalInnings:g.totalInnings,cut:g.broadcastCut||null,pt:g.phaseTime,inning:g.inning,half:g.half,outs:g.outs,balls:g.balls,strikes:g.strikes,
     hs:g.homeScore,as:g.awayScore,home:g.home.slice(),away:g.away.slice(),hh:g.homeHits,ah:g.awayHits,he:g.homeErrors,ae:g.awayErrors,
     bases:g.bases.map(b=>b?1:0),baseIds:g.baseIds.slice(),steal:!!g.steal,bi:{...g.battingIndex},batFin:g.batFinished?1:0,
     lu:{home:g.lineups.home.map(p=>[p.id,p.fieldPos||p.pos]),away:g.lineups.away.map(p=>[p.id,p.fieldPos||p.pos])},
     pi:{u:g.homePitcherIndex,c:g.awayPitcherIndex},usedU:g.usedPitchers.slice(),usedC:g.usedCpuPitchers.slice(),
     ps:g.pitchingStats,box:g.box,pitch:g.pitch||null,pitchSeq:o.pitchSeq,
     lastPitch:g.lastPitch?{name:g.lastPitch.name,speed:g.lastPitch.speed,id:g.lastPitch.id,breakCm:g.lastPitch.breakCm,spinRpm:g.lastPitch.spinRpm??null}:null,
    abp:(g.atBatPitches||[]).map(p=>({i:p.id,n:p.name,x:p.x,y:p.y,r:p.result})),
     field,fs:g.fieldSpeed,fsq,hit:g.hit?{kind:g.hit.kind,distance:g.hit.distance,perfect:!!g.hit.perfect,exitKmh:g.hit.exitKmh,launchAngle:g.hit.launchAngle,sprayAngle:g.hit.sprayAngle,spinBack:g.hit.spinBack,spinSide:g.hit.spinSide,contactQuality:g.hit.contactQuality,contactCore:g.hit.contactCore,contactOffset:g.hit.contactOffset,contact3D:g.hit.contact3D||null,swingStyle:g.hit.swingStyle,powerContact:!!g.hit.powerContact,buntContact:!!g.hit.buntContact,jammed:g.hit.jammed||0,brokenBat:!!g.hit.brokenBat}:null,swingAge:g.swingAge,
     absCall:g.absCall||null,absU:g.absRemaining,absCpu:g.absCpuRemaining,halfBreak:g.halfBreak||null,
     baseCall:g.baseCall?{base:g.baseCall.base,type:g.baseCall.type,batSide:g.baseCall.batSide,challenger:g.baseCall.challenger,called:g.baseCall.called,time:g.baseCall.time,runnerId:g.baseCall.runnerId}:null,playU:g.playChallenges,playCpu:g.playCpuChallenges,
     weather:g.weather,weatherLabel:g.weatherLabel,wind:g.wind,next:g.next,umpireId:g.umpireId,umpireLabel:g.umpireLabel,
     batId:g.batter?.id||'',pitId:g.pitcher?.id||'',lat:o.latency?o.latency.oneWayMs():0,rtt:Math.round(o.latency?.ewma??0)
   };
 }
 function onlineTick(g,force=false){
  const o=online;
  if(o?.role==='host'&&g?.onlineGame&&!g.onlineDerby&&o.session?.spectators?.size&&performance.now()-o.session.lastSpectatorAt>=250&&(!o.session.open||o.session.canSendState()))o.session.broadcastSpectators(globalThis.NightCommunity?.fieldFrame(g));
  if(!o||o.role!=='host'||!o.session?.open||!g||!g.onlineGame||g.onlineDerby||g.startBlocked)return;
  if(g.phase==='ended'&&o.lastEnd&&!o.endSent)o.endSent=o.session.send(o.lastEnd);
  if(g.pitch&&g.pitch!==o.lastPitchObj){o.lastPitchObj=g.pitch;o.pitchSeq=(o.pitchSeq||0)+1;}
  const now=performance.now(),sync=o.sync;
  const stateKey=[sync?.epoch,!!sync?.recovering,sync?.lock?.id,sync?.lock?.releasing,sync?.decision?.id,g.phase,g.variety?.serial,g.variety?.window?.ready.home,g.variety?.window?.ready.away,g.variety?.window?.holding?.home,g.variety?.window?.holding?.away,g.boardExtension?.stage,+!!g.boardExtension?.response,o.pitchSeq,g.inning,g.half,g.outs,g.balls,g.strikes,g.homeScore,g.awayScore,g.baseIds.join(','),+!!g.steal,g.activeDefenseAlignment,g.field?.manual?.defenseTarget,g.field?.manual?.defenseRun?.base,g.field?.throw?.base,g.field?.throw?.fromIndex,g.field?.throw?.receiver,!!g.field?.throw?.pendingPrepare,!!(g.field?.throw&&g.field.throw.t>=g.field.throw.release),g.field?.resolved,g.field?.runners?.map(r=>[r.id,+!!r.out,+!!r.scored,r.base,r.command].join(':')).join(',')].join('|');
  const changed=stateKey!==o.lastStateKey||g.phase==='field'&&g.field&&o._ofield!==g.field;
  const playing=g.phase==='field',fast=o.session.poseOpen&&!sync?.lock&&!sync?.recovering;
  const congestion=Math.max(o.peerJitter||0,o.session.metrics?.jitter||0);
  const interval=sync?.lock||sync?.recovering?250:playing?(fast?150:Math.min(100,50+congestion)):g.phase==='pitch'||g.phase==='windup'?100:150;
  const reliable=force||changed||now-(o.lastStateAt||0)>=interval&&o.session.canSendState();
  const poseInterval=Math.max(40,Math.min(85,40+congestion*.5));
  const poseDue=playing&&fast&&now-(o.lastPoseAt||0)>=poseInterval;
  if(!reliable&&!poseDue)return;
  try{
   const state=reliable?{...onlineState(g,o),stamp:now,seq:o.stateSeq+1}:{phase:g.phase,fs:g.fieldSpeed,fsq:o.fieldBaseSeq,field:NightOnlineCodec.fieldWire(g.field)},field=state.field;
   let base=o.fieldBase,newBase=!!field&&(!base||o.fieldBaseSeq!==state.fsq);
   if(newBase)base=NightOnlineCodec.clone(field);
   if(reliable){
    const full=force||!o.stateCache||now-o.lastFullAt>5000||newBase;
    if(field){state.field=NightOnlineCodec.encode(base,field);if(full)state.fbase=base;}
    const {patch,next}=NightOnline.stateDelta(state,o.stateCache,full);
    if(o.session.send({t:'state',s:patch,full})){
     o.stateSeq=state.seq;o.stateCache=next;o.lastStateAt=now;o.lastStatePhase=g.phase;o.lastStateKey=stateKey;if(full)o.lastFullAt=now;
     o.fieldBase=field?base:null;o.fieldBaseSeq=state.fsq;
    }
   }
   if(poseDue&&field&&o.fieldBase&&o.fieldBaseSeq===state.fsq&&o.lastStateKey===stateKey){
    const m={t:'pose',n:(o.poseSeq||0)+1,epoch:sync?.epoch??0,phase:state.phase,fsq:state.fsq,stamp:now,fs:state.fs,d:NightOnlineCodec.encode(o.fieldBase,field)};
    if(o.session.sendPose(m)){o.poseSeq=m.n;o.lastPoseAt=now;}
   }
  }catch{}
 }
 function onlineReceivePose(o,g,m){
  const s=o.remoteState;
  if(!g?.mirror||!s||o.sync?.disconnected||o.sync?.recovering||o.sync?.lock||m.epoch!==s.epoch||m.fsq!==s.fsq||m.phase!==s.phase||m.phase!=='field'||!o.remoteFieldBase||!Number.isFinite(m.stamp)||m.stamp<=o.lastPoseStamp)return false;
  try{
   const field=NightOnlineCodec.decode(o.remoteFieldBase,m.d);
   if(!field?.ball||!Array.isArray(field.fielders)||!Array.isArray(field.runners))return false;
   o.lastPoseStamp=m.stamp;
   g.applyMirrorField({field,stamp:m.stamp,fs:m.fs,fsq:m.fsq},true);
   return true;
  }catch{return false;}
 }
 // ----- guest side: a mirror NightGame renders the real game screen -----
 function onlineGuestData(m){
   const o=online;if(!o||o.role!=='guest')return;
   if(o.sync)o.sync.lastRx=performance.now();if(m.t==='match-load'){receivePreparation(m);return;}if(m.t==='sync-lost'){onlinePeerGone();return;}
   if(m.t==='start'){if(validRemoteStadium(o,m,true))startOnlineGuestMatch(m);return;}
   if(m.t==='start-derby'){if(validRemoteStadium(o,m,true))startOnlineGuestDerby(m);return;}
   if(m.t==='lobby-mode'){const mode=m.mode==='derby'?'derby':'match',board=m.realBoard===true,changed=o.mode!==mode||!!o.realBoard!==board;o.mode=mode;o.realBoard=board;if(changed&&!o.started){o.myReady=false;onlineSendClub();if((mode==='derby'&&(modalKind==='online-pitchers'||(modalKind==='lineup'&&lineupContext==='online'))))onlineModal();else onlineLobbyRefresh();}return;}
   if(m.t==='lobby-config'){
     if(o.started||!validRemoteStadium(o,m,false))return;
     const parkChanged=o.myReady&&(o.config?.parkSpec?.parkCheck!==m.parkSpec?.parkCheck||
       (m.parkSpec&&o.config?.park!==m.park));
     const D=NightOnlineDraft,oldDraft=o.draft,wasDraft=!!o.draftEnabled,enabled=m.draftEnabled===true;
     if(enabled&&m.syncVersion!==ONLINE_SYNC_VERSION){o.status='ホストとゲストを最新版に更新してください';onlineLobbyRefresh();return;}
     const nextDraft=enabled&&m.draft?D.validate(m.draft):null;if(enabled&&m.draft&&!nextDraft)return;
     if(wasDraft!==enabled)onlineDraftMode(o,enabled);
     o.draft=nextDraft;o.draftPending=null;
     if(oldDraft?.id!==nextDraft?.id||oldDraft&&nextDraft&&D.roundIndex(oldDraft)!==D.roundIndex(nextDraft)||!!oldDraft?.lottery!==!!nextDraft?.lottery||!!oldDraft?.retry!==!!nextDraft?.retry){o.draftRosterOpen=false;if(!nextDraft||o.draftChoice?.key!==onlineDraftChoiceKey(nextDraft))o.draftChoice=null;}
     const draftChanged=wasDraft!==enabled||oldDraft?.id!==nextDraft?.id||D.complete(oldDraft)!==D.complete(nextDraft);
     if(enabled){
       o.remoteClub=D.complete(nextDraft)?D.build(nextDraft,'host'):D.team('host',m.draftHostName);
       if(D.complete(nextDraft))D.build(nextDraft,'guest');
       o.status=D.complete(nextDraft)?'ドラフト完了。編成を確認してください。':'球団選択不要。ドラフト対戦';
     }else o.remoteClub=D.receiveClub(m.club,m.customTeam,m.dreamDefs);
     const priorFestival=JSON.stringify(o.config?.festival||null),oldVar=JSON.stringify(o.variety||null);
     o.realBoard=m.realBoard===true;o.variety=m.variety?NightVariety.config(m.variety):null;
     o.config={realBoard:o.realBoard,variety:o.variety,matchWeather:m.matchWeather,crowdAttendance:m.crowdAttendance,rules:m.rules,handicap:m.handicap,innings:m.innings,club:m.club,hostHome:m.hostHome,park:m.park,parkSpec:m.parkSpec,tiebreak:m.tiebreak,derbyVersion:m.derbyVersion,syncVersion:m.syncVersion,festival:m.festival?NightFestival.config(m.festival):null};
     if(typeof m.conditionSeed==='string')o.conditionSeed=m.conditionSeed;
     if(parkChanged||draftChanged||priorFestival!==JSON.stringify(o.config.festival)||oldVar!==JSON.stringify(o.variety)){
       o.myReady=false;
       if(o.myClub&&(!enabled||D.complete(nextDraft))){o.myLineup=onlineNormalizeLineup(onlineOwnClub(o));o.myPitcher=o.myLineup.pitcher;}
       onlineSendClub();
     }
     if(o.mode!=='derby'&&m.syncVersion!==ONLINE_SYNC_VERSION)o.status='ホストとゲストを最新版に更新してください';
     if(draftChanged)onlineModal();else onlineLobbyRefresh();return;
   }
   if(m.t==='host-left'){onlinePeerGone();return;}
   if(m.t==='ping'){o.session?.send({t:'pong',ts:m.ts,gt:Math.round(performance.now()),jitter:o.session?.metrics?.jitter||0});return;}
   if(m.t==='latency'){o.lastLat=Number(m.ms)||0;return;}
   if(!o.started)return;
   if(m.t==='derby-view-v2'||m.t==='derby-pose'){onlineDerbyApplyFrame(m);return;}
   if(m.t==='derby-ball-v2'){onlineDerbyPeerBall(m);return;}
   if(m.t==='derby-turn-v2'){onlineDerbyPeerTurn(m);return;}
   if(m.t==='break-pose'){fieldBreak?.receive(m);return;}
   if(m.t==='sync-menu-denied'){o.sync.localIntent=null;return;}
    if(m.t==='pose'){onlineReceivePose(o,game,m);return;}
    if(m.t==='sync-resume'){
     if(o.sync?.recovering&&o.sync.epoch===m.epoch){o.sync.awaitResume=false;o.session?.send({t:'sync-resume-ack',epoch:m.epoch});}
     return;
    }
    if(m.t==='sync-replay-part'){
     const l=o.sync?.lock,sync=o.sync;if(sync.disconnected||sync.recovering||!l||l.kind!=='replay'||l.id!==m.id||m.epoch!==sync.epoch||l.releasing||sync.replaySkippedId===m.id||!Number.isInteger(m.i)||!Number.isInteger(m.n)||m.n<1||m.n>100||m.i<0||m.i>=m.n||typeof m.data!=='string'||m.data.length>20000)return;
     let packet=sync.replayParts;
     if(!packet||packet.id!==m.id){if(m.i!==0)return;packet=sync.replayParts={id:m.id,n:m.n,parts:[]};}
     if(packet.n!==m.n||m.i!==packet.parts.length)return;
     packet.parts.push(m.data);if(packet.parts.length!==packet.n)return;
     sync.replayParts=null;
     const fail=()=>{if(online===o&&sync.lock?.id===m.id&&!sync.lock.releasing)o.session?.send({t:'sync-replay-skip',id:l.id,epoch:sync.epoch});};
     try{NightOnlineCodec.replayAsync('unpack',JSON.parse(packet.parts.join(''))).then(clip=>{
      if(online!==o||sync.lock?.id!==m.id||sync.lock.releasing||sync.recovering||sync.replaySkippedId===m.id)return;
      playFeedback.pendingReplay=false;
      if(clip?.pitch||clip?.frames?.length>1){review.save(game,clip);o.session?.send({t:'sync-replay-ready',id:l.id,epoch:sync.epoch});}else fail();
     }).catch(fail);}catch{fail();}
     return;
    }
   if(m.t==='sync-replay-start'){
    const l=o.sync?.lock;if(l?.id!==m.id||l.kind!=='replay'||l.releasing||m.epoch!==o.sync.epoch||!review.clip)return;
    o.sync.replayStart={id:l.id,at:Number.isFinite(m.at)?m.at:performance.now()+(m.lead||100)};return;
   }
   if(m.t==='sync-replay-skip'){
    const l=o.sync?.lock;if(l?.id!==m.id||l.kind!=='replay'||m.epoch!==o.sync.epoch)return;
    o.sync.replayStart=null;stopReplay(false);review.clip=null;onlineWait('同期を確認しています…');return;
   }
   if(m.t==='sync-sub-result'){
     if(o.sync?.subPending!==m.seq)return;o.sync.subPending=null;
     if(modalKind==='bench')benchModal(benchTab);
     toast(m.ok?'選手交代を反映しました':'交代できませんでした');return;
   }
   if(m.t==='state'){
     const g=game;if(o.ended||!g||!g.mirror||!m.s||m.s.seq<=o.lastRemoteSeq)return;
      const wire=NightOnline.mergeState(o.remoteState,m.s,m.full);if(!wire)return;
      if(o.sync&&(o.sync.disconnected||wire.epoch<o.sync.epoch||o.sync.awaitResume&&!wire.recovering&&wire.epoch===o.sync.epoch))return;
      if(m.s.fbase){o.remoteFieldBase=m.s.fbase;o.remoteFieldBaseSeq=wire.fsq;}
      if(wire.field!==null&&(!o.remoteFieldBase||o.remoteFieldBaseSeq!==wire.fsq))return;
      let field;try{field=wire.field===null?null:NightOnlineCodec.decode(o.remoteFieldBase,wire.field);}catch{return;}
      const s={...wire,field};
      const keyPose=[s.epoch,s.fsq,s.phase,!!s.lock,!!s.recovering].join('|'),samePose=keyPose===o.lastPoseKey;
      const skipField=!!field&&samePose&&!s.lock&&!s.recovering&&s.stamp<=o.lastPoseStamp;
      if(!samePose||!skipField){o.lastPoseKey=keyPose;o.lastPoseStamp=s.stamp;}
      o.lastRemoteSeq=s.seq;o.remoteState=wire;o.lastLat=s.lat||0;o.lastRtt=s.rtt||0;
      g.networkJitter=Math.max(0,Math.min(150,o.session?.metrics?.jitter||0));g.networkRtt=s.rtt;
      if(s.incidents)profiles(g,s.incidents);
      const newRelease=g._pendingReleaseFeedback&&s.pitch&&s.pitchSeq!==g._mirrorPitchSeq;
      g.applyMirror(s,skipField);
      if(newRelease){
       g._pendingReleaseFeedback=false;
       if(g.defending&&s.pitch.releaseGrade==='nice'&&!g.spectate&&!g.replayView)vibrate(12);
      }
     o.remotePitchSeq=s.pitchSeq;o.sync.decision=s.decision;
     onlineApplyRemoteLock(s);
     const key=[s.epoch,s.lock?.id,s.lock?.releasing,s.decision?.id,s.phase,s.variety?.serial,s.variety?.window?.ready.home,s.variety?.window?.ready.away,s.variety?.window?.holding?.home,s.variety?.window?.holding?.away,s.boardExtension?.stage,s.inning,s.half,s.outs,s.balls,s.strikes,s.bases.join(''),+!!s.steal,s.hs,s.as,s.batId,s.pitId,s.absU,s.absCpu,s.playU,s.playCpu,s.baseCall?s.baseCall.base+'/'+s.baseCall.batSide:'',s.lu.home.map(x=>x[0]).join(','),s.lu.away.map(x=>x[0]).join(',')].join('|');
     if(key!==o.lastUiKey){o.lastUiKey=key;updateUI();}
     $('distance').textContent=s.hit?.distance?s.hit.distance+' m':'';
   }
   else if(m.t==='react')showReaction(m.e);
   else if(m.t==='chat'){const t=NightOnline.quickChatText(m.i);if(t)showQuickChat(t,false);}
   else if(m.t==='walk-replay'){/* host sends the canonical replay clip under a lock */}
   else if(m.t==='msg')onEvent('message',m.d);
   else if(m.t==='play-call'||m.t==='challenge-result')onEvent(m.t,m.d);
   else if(m.t==='clear')onEvent('clear');
   else if(m.t==='snd')onEvent('sound',m.d,m.fx);
   else if(m.t==='cue')onEvent('cue',m.d);
   else if(m.t==='music')onEvent('music-result',m.d);
   else if(m.t==='character-voice')onEvent('character-voice',m.d);
   else if(m.t==='rematch'){o.rematchOffer={swap:!!m.swap};if(modalKind==='result'&&o.ended&&o.lastEnd)guestResultModal();else if(modalKind==='online-derby-result')onlineDerbyResultModal();}
   else if(m.t==='end'){
     if(o.ended||!game?.mirror||m.matchId!==o.conditionSeed||!Number.isSafeInteger(m.hs)||m.hs<0||!Number.isSafeInteger(m.as)||m.as<0)return;
     o.ended=true;o.endSent=true;
     // End can precede the final streamed state. Freeze the mirror at the
     // authoritative final score now, so no control or modal can resume play.
     game.homeScore=m.hs;game.awayScore=m.as;game.setPhase('ended');game.paused=true;game.touch=null;
     if(review.playback)stopReplay(false);playFeedback.pendingReplay=false;saved=true;$('swing').disabled=true;
     const mine=(o.mySide==='home'?m.hs>m.as:m.as>m.hs),draw=m.as===m.hs;
     recordOnlineResult(o.mySide==='home'?o.awayClub:o.homeClub,mine,draw,m.hs,m.as,readOnlineMatchReport(game,m));
    if(!o.variety&&!o.realBoard)NightRecordRoom.recordResult({mode:'online',result:draw?'draw':mine?'win':'loss',rs:o.mySide==='home'?m.hs:m.as,ra:o.mySide==='home'?m.as:m.hs,opp:NightTeams.get(o.mySide==='home'?o.awayClub:o.homeClub)?.name||'',at:new Date().toISOString()});
     o.lastEnd=m;o.rematchOffer=null;
     djFinal(game);guestResultModal();updateUI();
   }
 }
 // The guest's innings come from the host's start message and are kept
 // only as this match's record (o.innings): a guest never writes the
 // host's choice into their own settings.innings.
 function startOnlineGuestMatch(m){
   const o=online;if(!o)return;if(m.syncVersion!==ONLINE_SYNC_VERSION){toast('双方を最新版に更新してください');return;}
   let home,away;
   if(m.draft){const D=NightOnlineDraft,s=D.validate(m.draft);if(!D.complete(s)||m.home!==D.teamId(m.hostHome?'host':'guest')||m.away!==D.teamId(m.hostHome?'guest':'host'))return;home=D.build(s,m.hostHome?'host':'guest');away=D.build(s,m.hostHome?'guest':'host');o.draft=s;o.draftEnabled=true;o.myClub=D.teamId('guest');}
   else{home=NightOnlineDraft.receiveClub(m.home,m.customTeams?.home,m.dreamDefs?.home);away=NightOnlineDraft.receiveClub(m.away,m.customTeams?.away,m.dreamDefs?.away);}
   if(!home||!away)return;
   const guestHome=typeof m.hostHome==='boolean'?!m.hostHome:m.home===o.myClub,mine=guestHome?home:away,other=guestHome?away:home;
   const guestLineup=onlineNormalizeLineup(mine,m.guestLineup||{pitcher:o.myPitcher}),hostLineup=onlineNormalizeLineup(other,m.hostLineup||{pitcher:Number(m.hostPitcher)||0});
   o.conditionSeed=m.conditionSeed;o.realBoard=m.realBoard===true;o.variety=m.variety?NightVariety.config(m.variety):null;o.communityMatch=globalThis.NightCommunity?.acceptMatch(m.community,o.code)||null;o.ratingResult=null;
   o.started=true;o.ended=false;o.endSent=false;o.lastUiKey='';o.homeClub=m.home;o.awayClub=m.away;o.innings=m.innings;o.mySide=guestHome?'home':'away';o.rematchOffer=null;o.lastEnd=null;
   NightOnline.rememberRoom({code:o.code,role:'guest',club:o.myClub,opp:guestHome?m.away:m.home});
   closeModal(false);unlockAudio();lastMode=o.variety?'variety':o.realBoard?'board':'match';saved=false;if(!o.realBoard&&!o.variety)clearCheckpoint();
   game=new NightGame('match',m.difficulty||settings.difficulty,onEvent,{qualityMatch:!o.realBoard&&!o.variety,reliefRosterEnabled:!o.realBoard&&!o.variety&&!o.draftEnabled,reliefPitchers:guestLineup.reliefPitchers,opponentReliefPitchers:hostLineup.reliefPitchers,realBoard:!!o.realBoard,variety:o.variety,clubs:{home,away},homeTeamId:m.home,awayTeamId:m.away,userHome:guestHome,innings:m.innings,crowdAttendance:m.crowdAttendance||'full',park:m.park||home.park,parkDefinition:onlineParkDefinition(m.park,m.parkSpec),weather:m.weather,wind:m.wind,umpireId:m.umpireId,pitcher:guestLineup.pitcher,opponentPitcher:hostLineup.pitcher,order:guestLineup.order,fielding:guestLineup.fielding,opponentOrder:hostLineup.order,opponentFielding:hostLineup.fielding,conditionSeed:m.conditionSeed,defenseSpeed:settings.defenseSpeed,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,battingAssist:settings.battingAssist,remoteSide:guestHome?'away':'home',variantRules:(m.rules&&typeof m.rules==='object')?m.rules:undefined,handicap:onlineHandicapLocal(m.handicap,guestHome),onlineMatch:true,tiebreak:!!m.tiebreak,hardcore:!!settings.hardcore});
   game.uniformKits={home:NightUniforms.resolvedKit(home,'home',m.uniforms?.home||{}),away:NightUniforms.resolvedKit(away,'away',m.uniforms?.away||{})};game.onlineGame=true;game.mirror=true;onlineInitSync(o);game.mirrorSend=onlineSendGameInput;
   // Tell the host this player's baserunning choice so the host engine
   // hands over (or keeps) control of this side's runners accordingly.
   if(!game.realBoard)game.mirrorSend({t:'running-mode',manual:!!settings.manualRunning});
   activateGame();updateStyle();updateUI();
 }
 // v262: two-minute full turns; the active device streams its actual pitch,
 // swing and ball positions. The observer never re-simulates the opponent.
 function startOnlineDerby(){
  const o=online;if(!o||!o.myClub||!o.guestClub||!o.session?.open)return;
  if(o.guestDerbyVersion!==NightOnlineDerby.VERSION||o.guestSyncVersion!==ONLINE_SYNC_VERSION){toast('双方を最新版に更新してください');return;}
  if(!o.guestReady&&!o.started)return;
  const hc=NightTeams.get(o.myClub),gc=o.remoteClub||NightTeams.get(o.guestClub);
  const hb=hc.batters.find(p=>p.id===o.myDerbyBatter)||NightOnlineDerby.pickBatter(hc),gb=gc.batters.find(p=>p.id===o.guestDerbyBatter)||NightOnlineDerby.pickBatter(gc);
  if(!hb||!gb)return;
  const park=o.park||hc.park;
  if(!stadiumAgreed(o,park)){toast('球場を選び直してください');onlineSendLobbyConfig();return;}
  const m={t:'start-derby',syncVersion:ONLINE_SYNC_VERSION,dreamDefs:{host:NightOnlineDraft.dreamWire(hc),guest:NightOnlineDraft.dreamWire(gc)},derbyVersion:NightOnlineDerby.VERSION,contestId:onlineSeed(),festival:o.festival||null,first:Math.random()<.5?0:1,hostClub:hc.id,guestClub:gc.id,customTeams:{host:globalThis.NightCustomTeams?.wire(hc),guest:globalThis.NightCustomTeams?.wire(gc)},hostBatter:hb.id,guestBatter:gb.id,park,parkSpec:onlineParkSpec(park),difficulty:settings.difficulty,battingAssist:settings.battingAssist,uniforms:{host:{home:NightUniforms.snapshot(hc,'home')},guest:{home:NightUniforms.resolvedKit(gc,'home',o.guestUniforms?.home||{})}}};
  if(!o.session.send(m))return;
  NightOnline.rememberRoom({code:o.code,role:'host',club:hc.id,opp:gc.id});
  setupOnlineDerby(m,true);o.communityMatch=null;refreshCommunityRoom();
 }
 function startOnlineGuestDerby(m){
  if(online?.role!=='guest')return;
  if(m.derbyVersion!==NightOnlineDerby.VERSION||m.syncVersion!==ONLINE_SYNC_VERSION){toast('双方を最新版に更新してください');return;}
  online.mode='derby';NightOnline.rememberRoom({code:online.code,role:'guest',club:online.myClub,opp:m.hostClub});setupOnlineDerby(m,false);
 }
 function setupOnlineDerby(m,amHost){
  const o=online;if(!o)return;
  const hc=NightOnlineDraft.receiveClub(m.hostClub,m.customTeams?.host,m.dreamDefs?.host),gc=NightOnlineDraft.receiveClub(m.guestClub,m.customTeams?.guest,m.dreamDefs?.guest);
  if(!hc||!gc)return;const hb=hc.batters.find(p=>p.id===m.hostBatter),gb=gc.batters.find(p=>p.id===m.guestBatter);
  if(!hb||!gb)return;
  const data=(c,p)=>({clubId:c.id,batterId:p.id,name:p.name,clubName:c.name});
  o.derbyContest=NightOnlineDerby.createTimed({host:data(hc,hb),guest:data(gc,gb),first:m.first,festival:m.festival});o.derbyConfig=m;
  o.derbyMyIndex=amHost?0:1;o.derbyOver=false;o.started=true;o.ended=false;o.endSent=false;o.rematchState='';o.rematchOffer=null;o.derbySpectator=null;o.derbyRemoteClock=120000;
  closeModal(false);unlockAudio();lastMode='derby';saved=false;
  o.derbyGames=[hc,gc].map((club,i)=>{
   const other=i?hc:gc,player=i?gb:hb;
   const g=new NightGame('derby',m.difficulty||settings.difficulty,i===o.derbyMyIndex?onEvent:()=>{},{clubs:{home:club,away:other},homeTeamId:club.id,awayTeamId:other.id,park:m.park||club.park,parkDefinition:onlineParkDefinition(m.park,m.parkSpec),practiceBatter:player.id,fieldSpeed:1,battingAssist:m.battingAssist,weather:'clear',wind:0,crowdAttendance:'full',derby:{enhanced:true,mode:'online',festival:m.festival}});
   g.uniformKits={home:NightUniforms.resolvedKit(club,'home',m.uniforms?.[i?'guest':'host']?.home||{}),away:NightUniforms.resolvedKit(other,'away',{})};g.onlineGame=true;g.onlineDerby=true;g.paused=true;return g;
  });
  game=o.derbyGames[o.derbyMyIndex];
  activateGame();updateStyle();onlineDerbySyncTurn();
 }
 function onlineDerbyMyTurn(){const o=online,c=o?.derbyContest;return !!c&&!c.done&&!o.derbyOver&&!o.ended&&c.active===o.derbyMyIndex;}
 function onlineDerbyScoreHTML(){
  const o=online,c=o?.derbyContest;if(!c)return '';
  if(c.festival)return '<div class="derby-record">'+c.players.map((p,i)=>'<span>'+uiEscape(p.name)+' <b>'+c.festival[i].score.toLocaleString()+' PT</b></span>').join('')+'</div>';
  return '<div class="derby-record">'+c.players.map((p,i)=>'<span>'+uiEscape(p.name)+'（'+uiEscape(p.clubName)+'） <b>'+p.hr+' 本</b> / 最長 <b>'+p.maxDistance+' m</b></span>').join('')+'</div>';
 }
 function onlineDerbySyncTurn(){
  const o=online,c=o?.derbyContest;if(!c||!game?.onlineDerby)return;
  if(c.done){onlineDerbyFinish();return;}
  const local=onlineDerbyMyTurn();o.derbySpectator=local?null:o.derbyGames[1-o.derbyMyIndex];o.derbyRemoteClock=NightOnlineDerby.duration(c);o.derbyFrameAt=0;o.derbyFrameSeq=0;o.derbyRxSeq=-1;o.derbyLastFrame=null;o.derbyLastPhase=null;o.derbyViewBase=null;o.derbyViewKey=null;o.derbyRemoteBase=null;o.derbyRemoteKey=null;o.derbyReliableAt=0;o.derbyLastFullAt=0;derbyCountdown=-1;
  if(modalKind==='online-derby-wait'||modalKind==='online-derby-turn')closeModal(false);
  if(local){
   game.paused=false;game.power=true;game.derby.remaining=NightOnlineDerby.duration(c);game.derby.turnHR=0;game.derby.turnHistory=[];game.derby.streak=0;game.derby.extra=!!c.round;game.derby.round=c.round;game.derby.target=NightOnlineDerby.target(c);game.derby.pendingFinish=false;game.pitch=null;game.hit=null;game.field=null;game.cursor={x:0,y:0};game.swingAge=9999;game.setPhase('intro');game.next='pitch';
   onEvent('clear');
  }else{
   game.paused=true;const view=o.derbySpectator;view.phase='intro';view.phaseTime=0;view.pitch=null;view.hit=null;view.field=null;view.derby.remaining=NightOnlineDerby.duration(c);view.derby.turnHR=0;view.derby.streak=0;view.derby.pendingFinish=false;
  }
  $('derby-watch-bar').hidden=local;$('derby-watch-bar').classList.toggle('online',!local);updateUI();
 }
 function onlineDerbyRecord(result){
  const o=online,c=o?.derbyContest;if(!onlineDerbyMyTurn()||!result)return;
  const seq=c.players[o.derbyMyIndex].results.length,turn=c.turn;
  if(!NightOnlineDerby.recordTimed(c,o.derbyMyIndex,result,turn,seq))return;
  o.session?.send({t:'derby-ball-v2',id:o.derbyConfig.contestId,turn,seq,result});derbyHud(game);
 }
 function onlineDerbyOnHit(data){onlineDerbyRecord(data?.derbyResult);}
 function onlineDerbyFrame(now){
  const o=online,c=o?.derbyContest,g=game;if(!onlineDerbyMyTurn()||!o?.session?.open)return;
  const interval=g.phase==='field'||g.phase==='pitch'?40:65,changed=o.derbyLastPhase!==g.phase;
  if(!changed&&now-(o.derbyFrameAt||0)<interval)return;
  const fast=o.session.poseOpen&&['field','pitch'].includes(g.phase);
  const full=changed||!o.derbyViewBase||now-(o.derbyLastFullAt||0)>5000;
  const reliable=full||!fast||now-(o.derbyReliableAt||0)>150;
  if(reliable&&!full&&o.session.canSendState&&!o.session.canSendState())return;
  const f=g.field,field=f?{ball:f.ball,landing:f.landing,fielders:[],runners:[],trail:f.trail?.slice(-8)||[],elapsed:f.elapsed,landingTime:f.landingTime,trajectory:f.trajectory,perfect:f.perfect,foul:f.foul,resolved:f.resolved,outcome:f.outcome,overFence:f.overFence,maxTravel:f.maxTravel,batterName:f.batterName,impact:f.impact,homerCelebration:f.homerCelebration,wallHit:f.wallHit,wallAt:f.wallAt,...(g.derby.festival?{festivalTargets:f.festivalTargets,festivalContacts:f.festivalContacts,festivalGhosts:f.festivalGhosts||[]}: {})}:null;
  const view={phase:g.phase,phaseTime:g.phaseTime,time:g.time,swingAge:g.swingAge,power:g.power,cursor:g.cursor,pitch:g.pitch,field,hit:g.hit,remaining:g.derby.remaining,hr:g.derby.turnHR,walkoff:!!g.derby.pendingFinish};
  const seq=o.derbyFrameSeq++,k=full?seq:o.derbyViewKey,base=full?NightOnlineCodec.clone(view):o.derbyViewBase;
  const packet={id:o.derbyConfig.contestId,turn:c.turn,seq,k,stamp:now,d:NightOnlineCodec.encode(base,view)};
  if(reliable){
   if(!o.session.send({t:'derby-view-v2',...packet,...(full?{base}:{})}))return;
   o.derbyReliableAt=now;if(full){o.derbyViewKey=k;o.derbyViewBase=base;o.derbyLastFullAt=now;}
  }else if(!o.session.sendPose({t:'derby-pose',...packet,n:(o.derbyPoseSerial=(o.derbyPoseSerial||0)+1)}))return;
  o.derbyFrameAt=now;o.derbyLastPhase=g.phase;
 }
 function onlineDerbyApplyFrame(m){
  const o=online,c=o?.derbyContest,v=o?.derbySpectator;if(!c||c.done||!v||onlineDerbyMyTurn()||m.id!==o.derbyConfig.contestId||m.turn!==c.turn||!Number.isInteger(m.seq)||m.seq<=o.derbyRxSeq)return;
  if(m.base&&m.t==='derby-view-v2'){o.derbyRemoteBase=m.base;o.derbyRemoteKey=m.k;}
  if(!o.derbyRemoteBase||o.derbyRemoteKey!==m.k)return;
  try{m={...m,...NightOnlineCodec.clone(NightOnlineCodec.decode(o.derbyRemoteBase,m.d))};}catch{return;}
  if(!['intro','windup','pitch','field','miss','result','derby-break'].includes(m.phase))return;
  const old=v.phase;o.derbyRxSeq=m.seq;v.phase=m.phase;v.phaseTime=Math.max(0,Number(m.phaseTime)||0);v.time=Number(m.time)||0;v.swingAge=Number(m.swingAge)||0;v.power=true;v.cursor=m.cursor||{x:0,y:0};
  v.pitch=m.pitch||null;
  v.field=m.field?(['field','result'].includes(old)&&['field','result'].includes(m.phase)&&v.field?Object.assign(v.field,m.field):m.field):null;v.hit=m.hit||null;
  o.derbyRemoteClock=Math.max(0,Math.min(NightOnlineDerby.duration(c),Number(m.remaining)||0));v.derby.remaining=o.derbyRemoteClock;v.derby.turnHR=Number(m.hr)||0;v.derby.pendingFinish=!!m.walkoff;
  if(old!==v.phase){if(v.phase==='pitch')sound('pitch');if(v.phase==='field')sound('hit');if(v.phase==='miss')sound('swing');if(c.festival)derbyHud(game);}
  updateDerbyClock(game);
 }
 function onlineDerbyPeerBall(m){
  const o=online,c=o?.derbyContest;if(!c||m.id!==o.derbyConfig.contestId||!NightOnlineDerby.recordTimed(c,1-o.derbyMyIndex,m.result,m.turn,m.seq))return;
  const r=c.players[1-o.derbyMyIndex].results.at(-1),hr=NightOnlineDerby.roundHR(c,c.active),t=NightOnlineDerby.target(c),win=Number.isFinite(t)&&hr>t;
  const a=c.players[c.active].results;let streak=0;for(let i=a.length-1;i>=0&&a[i].round===c.round&&a[i].hr;i--)streak++;if(o.derbySpectator){if(c.festival)o.derbySpectator.derby.festival=c.festival[1-o.derbyMyIndex];o.derbySpectator.derby.streak=streak;o.derbySpectator.derby.turnHR=hr;}if(r.hr){derbySpark(r,streak,win);sound('homer');const view=o.derbySpectator;if(view)playCharacterVoice(view,{side:view.side,clubId:view.teams[view.side]?.id,kinds:['success']});}else derbySpark(r);
  derbyHud(game);
 }
 function onlineDerbyEndTurn(){
  const o=online,c=o?.derbyContest;if(!onlineDerbyMyTurn())return;
  const turn=c.turn;onlineDerbyFrame(performance.now()+100);
  if(!NightOnlineDerby.finishTimed(c,o.derbyMyIndex,turn))return;
  o.session?.send({t:'derby-turn-v2',id:o.derbyConfig.contestId,turn});onlineDerbySyncTurn();
 }
 function onlineDerbyPeerTurn(m){
  const o=online,c=o?.derbyContest;if(!c||m.id!==o.derbyConfig.contestId||!NightOnlineDerby.finishTimed(c,1-o.derbyMyIndex,m.turn))return;onlineDerbySyncTurn();
 }
 function onlineDerbyFinish(){
  const o=online,c=o?.derbyContest;if(!c?.done||o.derbyOver)return;
  o.derbyOver=true;o.ended=true;o.endSent=true;refreshCommunityRoom();o.derbySpectator=null;$('derby-watch-bar').hidden=true;
  game.paused=true;game.setPhase('ended');
  if(c.festival){saved=true;updateUI();if(c.winner===o.derbyMyIndex)derbyVictory(game,c.festival[0].config.form==='cup',onlineDerbyResultModal);else onlineDerbyResultModal();return;}
  const me=c.players[o.derbyMyIndex],op=c.players[1-o.derbyMyIndex],w=c.winner;
  records.hr+=me.hr;records.hits+=me.hr;records.maxDistance=Math.max(records.maxDistance,me.maxDistance);derbyRecord(game,me.results,'online');saved=true;recordOnlineResult(op.clubId,w===o.derbyMyIndex,w==='draw',me.hr,op.hr);updateUI();
  if(w===o.derbyMyIndex)derbyVictory(game,false,onlineDerbyResultModal);else onlineDerbyResultModal();
 }
 function onlineDerbyResultModal(){
  const o=online,c=o?.derbyContest;if(!c)return;
  if(c.festival){const me=o.derbyMyIndex,draw=c.winner==='draw',title=draw?'DRAW':c.winner===me?'VICTORY':'DEFEAT';const offer=o.role==='guest'&&o.rematchOffer,buttons=offer?'<button class="primary-button" data-action="rematch-accept">再戦する</button><button class="secondary-button" data-action="rematch-decline">見送る</button>':o.role==='host'&&o.rematchState!=='offered'?'<button class="primary-button" data-action="derby-rematch">再戦を申し込む</button>':o.rematchState==='offered'?'<p>相手の返答を待っています…</p>':'';
   modal('<div class="fest-result"><small>ONLINE FESTIVAL</small><h2>'+title+'</h2><b>'+c.festival[me].score.toLocaleString()+' <em>PT</em></b><p>相手 '+c.festival[1-me].score.toLocaleString()+' PT</p></div>'+buttons+'<button class="secondary-button" data-action="online-exit">ホームへ戻る</button>'+onlineDerbyScoreHTML(),'online-derby-result');return;}

  const w=c.winner,draw=w==='draw',mine=w===o.derbyMyIndex,me=c.players[o.derbyMyIndex],op=c.players[1-o.derbyMyIndex];
  const offer=o.role==='guest'?o.rematchOffer:null;
  const hostButtons=o.role==='host'?(o.rematchState==='offered'?'<p class="modal-note">再戦を申し込みました。相手の返答を待っています…</p>':o.rematchState==='declined'?'<p class="modal-note">再戦は見送られました。</p>':'<button class="primary-button" data-action="derby-rematch">再戦を申し込む</button>'):'';
  const hero=derbyResultHero({title:draw?'引き分け':mine?'あなたの勝利！':'あなたの敗戦',call:draw?'DRAW':mine?'VICTORY':'DEFEAT',round:'オンライン対戦',player:me.name,club:NightTeams.get(me.clubId),score:c.rounds.map(r=>r[o.derbyMyIndex]??0).join('+'),opponent:op.name,opClub:NightTeams.get(op.clubId),opScore:c.rounds.map(r=>r[1-o.derbyMyIndex]??0).join('+'),won:mine,note:c.walkOff&&mine?'サヨナラ勝利！':''});
  modal(hero+`<div class="dr-result-actions">${offer?`<p class="modal-note">ホストから再戦の申し込みが届きました</p><button class="primary-button" data-action="rematch-accept">再戦する</button><button class="secondary-button" data-action="rematch-decline">見送る</button>`:hostButtons+'<button class="secondary-button" data-action="online-exit">ホームへ戻る</button>'}</div>${onlineDerbyScoreHTML()}${derbyStats(me.results,game.park)}<details class="dr-op-record" data-ui-section="op-derby"><summary>相手の打球記録</summary>${derbyStats(op.results,game.park)}</details>`,'online-derby-result');
 }
 function hideOnlineGuest(){const v=$('online-view');if(v)v.hidden=true;}
 let finalResultState=null;
 function varietySummaryHTML(v,teams){
  if(!v)return '';const log=v.log||[],tally=v.tally||{},score=x=>x>0?'+'+x:String(x||0),counts={};
  for(const event of log)counts[event.id]=(counts[event.id]||0)+1;
  const star=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
  return `<section class="var-result"><div class="var-result-heading"><small>VARIETY REPORT</small><h3>カードバトルの記録</h3></div><div class="var-result-stats">${['away','home'].map(side=>`<div><b>${uiEscape(teams[side].short)}</b><strong>${log.filter(l=>l.side===side).length}<small> 枚発動</small></strong><span>BET ${score(tally[side]?.bet)}点 · スーパー代走 ${score(tally[side]?.super)}点</span><span>巻き戻し ${tally[side]?.rewind||0}回 · 土下座 ${tally[side]?.bow||0}回</span></div>`).join('')}</div>${star?`<div class="var-result-mvp">${NightVarietyArt.art(star[0])}<span><small>MOST PLAYED CARD</small><b>${varCard(star[0]).name}</b><em>${star[1]}回発動</em></span></div>`:''}<details><summary>カード発動履歴（${log.length}）</summary>${log.slice().reverse().map(l=>`<div class="var-history-row">${NightVarietyArt.art(l.id)}<span><b>${varCard(l.id)?.name||''}${l.clash?' · 相殺':l.combo?' · '+uiEscape(l.combo):''}</b><small>${l.inning}回${l.half==='top'?'表':'裏'}　${uiEscape(teams[l.side].short)}</small></span></div>`).join('')||'<p>発動なし</p>'}</details></section>`;
 }
 function onlineRatingHTML(){
  const r=online?.ratingResult;if(!r)return '';
  return `<div class="cl-rating"><div><small>${r.rated?'レート':'レート対象外'}</small><strong>${r.after}</strong><small>${r.rated?`${r.before} → ${r.after} (${r.delta>=0?'+':''}${r.delta})`:''}</small></div><div><small>対戦相手との通算</small><b>${r.w}勝 ${r.l}敗 ${r.d}分</b></div></div>`;
 }
 function showFinalResult(){
  const s=finalResultState;if(!s||s.g!==game)return;
  const {g,report,newDistance,tab,incomplete}=s,guest=!!(s.onlineEnd&&online?.role==='guest');
  const tabs=[['summary','試合結果'],['away',g.teams.away.short],['home',g.teams.home.short]];
  const navigation=incomplete?'':`<div class="segmented ui-result-tabs" role="group">${tabs.map(([key,label])=>`<button data-final-tab="${key}" aria-pressed="${tab===key}" class="${tab===key?'active':''}">${uiEscape(label)}</button>`).join('')}</div>`;
  const body=incomplete?'<p class="modal-note">詳細な成績データを受信できませんでした。</p>':tab==='summary'?varietySummaryHTML(guest?s.variety:g.variety,g.teams)+resultHighlightsHTML(Desk.summary(g,report)):playerBoxHTML(report,tab);
  const actions=guest?guestResultActions(online):`${g.onlineGame&&online?.role==='host'?onlineRematchButtons():''}<div class="ui-action-dock"><button class="secondary-button" data-action="home">ホームへ戻る</button><button class="primary-button" data-action="${g.umpireMode?'umpire-restart':'restart'}">${g.umpireMode?'もう一度審判する':'もう一度プレイ'}</button></div>`;
  modal(`${modalTitle('',g.variety?'バラエティ野球 試合終了':g.realBoard?'リアル野球盤 試合終了':'試合終了',false)}${finalScoreCard(report,g.userSide)}${g.incidents?'<p>'+uiEscape(summary(g.incidents))+'</p>':''}${Desk.recap(g,report,review.highlights(g),settings.language,tab)}${g.onlineGame?onlineRatingHTML():''}${navigation}${replayHighlightsHTML(review.highlights(g))}<div class="ui-result-body">${body}</div>${g.umpireMode?umpireResultHTML(g):''}${newDistance?'<div class="new-best">最長飛距離を更新</div>':''}${actions}`,'result');
  $('modal').toggleAttribute('data-bbg-presentation',Desk.matchPresentationActive(g)&&!incomplete);
  if(tab==='summary'&&!guest&&!incomplete)summaryPanel($('modal-content').querySelector('.ui-result-body'),renderer,g,'final',report.heroes?.[0]?.player);
  // 06: wait for the existing gallery to finalize; never hold the result screen on a download.
  if(g.qualityMatch&&!g.onlineGame&&!g.mirror&&tab==='summary'&&!incomplete&&!guest&&g.phase==='ended'){
   const anchor=$('modal-content').querySelector('.replay-gallery, .ui-result-body');
   const current=()=>anchor?.isConnected&&modalKind==='result'&&game===g&&finalResultState===s&&!review.playback;
   import('./7p-digest.js?v=394').then(({mountDigest})=>{
    if(current())mountDigest({anchor,current,g,report,renderer,review,settings});
   }).catch(()=>{}); // A missing optional module leaves the normal highlights usable.
  }
 }
 function finish(g){
   if(g?.stadiumTry){stadiumTrialResult(g);return;}
   djFinal(g);
   if(g.campaign){
    try{campaigns.finish(g,foldLeagueStats);saved=true;}
    catch{modal(modalTitle('','保存できません。端末の空き容量を確認してください。',false)+'<button class="primary-button" data-action="campaign-retry">再試行</button>','result');return;}
    modal(modalTitle('','試合結果',false)+finalScoreCard(buildMatchReport(g),g.userSide)+'<button class="primary-button" data-action="campaign-return">'+localize(g.campaign.mode==='franchise'?'球団事務所':'攻略マップ')+'</button>','result');return;
   }
   if(!g.variety&&!g.realBoard&&(g.mode==='match'||g.mode==='pennant'||g.apbcFixtureId))foldCareerTotals(g);
   if(g.timeAttack){finishTimeAttackResult(g);return;}
   if(g.survival){finishSurvivalResult(g);return;}
   if(g.conquest){finishConquestResult(g);return;}
   if(g.ctFixture){finishCustomTourney(g);return;}
   if(g.worldFixture){finishWorld(g);return;}
   if(g.career){finishCareer(g);return;}
   if(g.apbcFixtureId){finishTournament(g);return;}
   if(g.mode==='pennant'){finishLeague(g);return;}
   if(g.derby&&g.derbyTransition){derbyTurnResult(g);return;}
   if(g.scrimmageGame){commit(g);checkAchievements(g);$('swing').disabled=true;modal(`${modalTitle('','紅白戦 結果',false)}<div class="result-hero"><div class="league-versus final-versus"><div><b>${g.teams.away.name}</b></div><strong class="final-score"><b>${g.awayScore}</b><span>−</span><b>${g.homeScore}</b></strong><div><b>${g.teams.home.name}</b></div></div></div><p class="modal-note">練習試合のため、ペナントの順位・シーズン成績・二軍育成には影響せず、記録室にも記録されません。</p><button class="primary-button" data-action="scrimmage-back">${g.scrimmageSource==='pennant'?'ペナントへ戻る':'ホームへ戻る'}</button>`,'result');return;}
   if(g.farmGame){const credited=league?league.farmGameCredit(g):[];if(league)saveLeague();commit(g);checkAchievements(g);$('swing').disabled=true;modal(`${modalTitle('','二軍戦 結果',false)}<div class="result-hero"><div class="league-versus final-versus"><div><b>${g.teams.away.name}</b></div><strong class="final-score"><b>${g.awayScore}</b><span>−</span><b>${g.homeScore}</b></strong><div><b>${g.teams.home.name}</b></div></div></div><p class="modal-note">${credited.length?`出場した二軍選手 ${credited.length} 名に育成クレジット（通常の2節分）が入りました。`:'出場した二軍選手はいませんでした。'}</p><button class="primary-button" data-action="farm-back">ペナントへ戻る</button>`,'result');return;}
   if(g.allstarEvent){if(league){league.completeAllstar();saveLeague();}commit(g);checkAchievements(g);$('swing').disabled=true;modal(`${modalTitle('','オールスター結果',false)}<div class="result-hero"><div class="league-versus final-versus"><div><b>${g.teams.away.name}</b></div><strong class="final-score"><b>${g.awayScore}</b><span>−</span><b>${g.homeScore}</b></strong><div><b>${g.teams.home.name}</b></div></div></div><button class="primary-button" data-action="allstar-back">ペナントへ戻る</button>`,'result');return;}
   if(g.onlineGame&&online?.role==='host'&&online.started&&!online.resultRecorded){online.resultRecorded=true;recordOnlineResult(online.guestClub,g.userScore>g.opponentScore,g.homeScore===g.awayScore,g.homeScore,g.awayScore,buildMatchReport(g));}
   const newDistance=!g.variety&&!g.realBoard&&g.session.maxDistance>records.maxDistance;commit(g);if(!g.variety&&!g.realBoard)checkAchievements(g);$('swing').disabled=true;
   const win=g.userScore>g.opponentScore,draw=g.homeScore===g.awayScore,match=g.mode==='match',pitching=g.mode==='pitching';
   const title=match?(win?'勝利':draw?'引き分け':'敗戦'):pitching?'投球練習結果':'打撃練習結果';
   if(match&&win)sound('win');
   const stats=pitching?[[g.session.ks,'奪三振'],[g.session.thrown,'投球数'],[g.session.allowed,'失点']]:[[g.session.hits,'安打'],[g.session.hr,'本塁打'],[g.session.maxDistance+' m','最長飛距離']];
   const report=match?buildMatchReport(g):null;
   if(match){finalResultState={g,report,title,newDistance,tab:'summary'};showFinalResult();return;}
   modal(`${modalTitle('',title,false)}<div class="result-stats">${stats.map(([n,label])=>`<div><strong>${n}</strong><span>${label}</span></div>`).join('')}</div>${g.umpireMode?umpireResultHTML(g):''}${newDistance?'<div class="new-best">最長飛距離を更新</div>':''}<button class="primary-button" data-action="${g.umpireMode?'umpire-restart':'restart'}">${g.umpireMode?'もう一度審判する':'もう一度プレイ'}</button><button class="secondary-button" data-action="home">ホームへ戻る</button>`,'result');

 }
 function home(){
  closeHomeModeDrawer();
  if(stadiumTrial?.game&&game===stadiumTrial.game){leaveStadiumTrial();return;}
  derbyWatch=null;$('derby-watch-bar').hidden=true;const fx=$('derby-spectacle');if(fx)fx.hidden=true;
  editHubChild='';leagueEditorFromHub=false;
  try{speechSynthesis.cancel();}catch{}
  stopReplay();
  if(online?.started){
   if(!online.endSent)online.session?.send({t:online.role==='guest'?'guest-left':'host-left'});
   onlineCleanup();globalThis.NightCommunity?.leaveIfIdle();hideOnlineGuest();
  }
  review.reset();resetPlayFeedback();updatePlayTools();updateChallenge();resetCareerOverlay();queuedBench=false;stadiumAudio.stopEffects();
  if(game&&!saved){if(game.isFixture||game.career||game.worldFixture)checkpoint();else commit(game,true);}
  closeModal(false);game=null;finalResultState=null;onEvent('clear');trackHome();
  const y=changeScreen('home');matchContext='match';
  for(const id of ['career','apbc-cup','pennant','game','pause','sub','react','react-panel'])$(id).hidden=true;
  $('home').hidden=false;$('settings').hidden=false;$('online-net-meter').hidden=true;hideNetDetail();
  history.replaceState({nightball:'home'},'',location.href);
  renderMenuClubs();restorePageScroll(y);
 }
 function swing(event,heldMs=null){if(renderPitchDirections.controller?.isOpen()){renderPitchDirections.controller.dismiss();return;}if(game?.broadcastIntro||game?.phase==='cinematic'||game?.inMatch&&game.outs>=game.outsNeeded)return;if(!game||game.paused||!$('modal').hidden||onlineInputBlocked()||game.umpireMode||game.spectate)return;
   const g=game;
   // Both sides are judged on the swing timing at the actual button press.
   // Guest input still travels to the authoritative host; no artificial host delay.
   const input=g.defending?undefined:globalThis.NightInputTiming?.input(g,event,{blocked:document.hidden||!$('modal').hidden,epoch:online?.sync?.epoch});
   const done=g.defending?g.throwPitch(null,heldMs):g.swing(input);if(done){
    $('swing').disabled=true;
    if(g.defending&&g.regularPlay&&Number.isFinite(heldMs)){
     if(g.mirror)g._pendingReleaseFeedback=true;
     else if(g.pitch?.releaseGrade==='nice')vibrate(12);
    }
   }
 }
 const types=NightGame.TYPES;
 function updateCenterPitchHUD(g){const stage=$('stage'),active=!!g?.centerFieldView&&!g.field&&['aim','windup','pitch','miss','result','abs-call'].includes(g.phase)&&!g.broadcastIntro&&!g.pitch?.strikeCelebration&&!g.absCalledStrikeout&&!review.playback;stage.classList.toggle('center-pitch-stage',active);if(active){const phase=g.phase==='aim'?'aim':g.phase==='result'||g.phase==='abs-call'?'result':'flight';if(stage.dataset.centerPitchPhase!==phase)stage.dataset.centerPitchPhase=phase;}else if(stage.dataset.centerPitchPhase!==undefined)delete stage.dataset.centerPitchPhase;}
 function renderPitchDirections(g,show){
  // Lazy initialization: the controller owns its pointer gesture and menu,
  // and the game remains the only source of the selected pitch.
  const controller=renderPitchDirections.controller??=NightPitchPicker.create({
   deck:$('pitch-deck'),types:$('pitch-types'),stage:$('stage'),spec:NightGame.pitchSpec,getAimBounds:g=>renderer.pitchLayoutBounds?.(g),
   isLive:(owner,readOnly)=>game===owner&&screen==='game'&&$('modal').hidden&&!owner.paused&&!owner.broadcastIntro&&!owner.startBlocked&&!owner.umpireMode&&!owner.spectate&&!onlineInputBlocked()&&(readOnly?!owner.defending&&['aim','windup','pitch','miss'].includes(owner.phase):owner.defending&&owner.phase==='aim'&&!owner.autoDefense),
   onSelect:(owner,id,toggle)=>{
    if(game!==owner||onlineInputBlocked()||owner._mirrorThrew||owner._mirrorIbbPending)return;
    if(owner.pitchType!==id)owner.maxEffort=false;
    owner.pitchType=id;
    if(toggle){
     if(owner.toggleEffort())vibrate(owner.maxEffort?16:8);
     else if(owner.remainingFor(owner.pitcher)===0)toast(resultReplayWord('スタミナ不足で全力投球できません','體力不足，無法全力投球','체력이 부족해 전력 투구를 할 수 없습니다'));
    }
    sound('tap');updateUI();
   },
   onLongPress:()=>vibrate(12),onConfirm:()=>vibrate(8),translate:localize
  });
  controller.update(g,{show,readOnly:!g.defending,enabled:g.defending&&g.phase==='aim'&&!onlineInputBlocked()});
 }

 function releaseIndicator(g,ms=null){
  const el=$('release-timing');
  const visible=g.regularPlay&&g.defending&&!g.autoDefense&&!g.paused&&!g.startBlocked&&!g.broadcastIntro&&!g.spectate;
  const holding=visible&&g.phase==='aim'&&ms!==null;
  const frozen=visible&&g.phase==='windup'&&g.pitch?.releaseGrade&&g.phaseTime<420;
  el.hidden=!holding&&!frozen;
  if(el.hidden)return;
  const timing=holding?g.releaseTiming(ms):{grade:g.pitch.releaseGrade,position:g.pitch.releasePosition,halfWidth:g.pitch.releaseWidth,gold:g.pitch.releaseGold};
  el.dataset.grade=holding?'aim':timing.grade;
  el.style.setProperty('--gold',timing.gold*200+'%');
  el.style.setProperty('--band',timing.halfWidth*100+'%');
  el.style.setProperty('--mark',timing.position*100+'%');
 }
 function bindFieldAim(el){
  let gesture=null;
  const clear=()=>{if(gesture){gesture.game.touch=null;if(gesture.frame!=null){cancelAnimationFrame(gesture.frame);$('release-timing').hidden=true;}}gesture=null;};
  const valid=()=>gesture&&gesture.game===game&&gesture.generation===(globalThis.NightInputTiming?.generation(game)||0)&&gesture.epoch===online?.sync?.epoch&&$('modal').hidden&&!onlineInputBlocked()&&gesture.plate===game.plateAppearanceKey&&gesture.balls===game.balls&&gesture.strikes===game.strikes&&(!gesture.pitch||gesture.pitch===game.pitch)&&gesture.pitcher===game.pitcher?.id&&!game.startBlocked&&!game.broadcastIntro&&!game.paused&&!game.umpireMode&&!game.spectate&&!(game.autoDefense&&game.defending)&&screen==='game'&&gesture.half===game.half&&gesture.inning===game.inning&&gesture.defending===game.defending;
  const move=e=>{if(!gesture||gesture.pointer!==e.pointerId||!valid()||!['aim','windup','pitch'].includes(game.phase)&&!game.derbyCountdownActive)return;let samples=null;try{samples=e.type==='pointermove'?e.getCoalescedEvents?.():null;}catch{}const latest=samples?.at(-1);if(latest&&Number.isFinite(latest.clientX+latest.clientY)&&latest.timeStamp<=e.timeStamp&&latest.timeStamp>=e.timeStamp-50)e=latest;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
   if(!gesture.pitch&&game.pitch&&['windup','pitch'].includes(game.phase))gesture.pitch=game.pitch;
   const thumb=e.pointerType!=='mouse'&&e.pointerType!=='pen';
   const shift=gesture.defending?settings.pitchCursorShift:settings.cursorShift,lift=gesture.defending?settings.pitchCursorLift:settings.cursorLift;
   const x=e.clientX-r.left+(thumb?(settings.leftHanded?shift:-shift):0),y=e.clientY-r.top-(thumb?lift:0);
   const aim=renderer.screenToAim?renderer.screenToAim(x,y,game):{x:(x/r.width*480-265)/75,y:(y/r.height*540-400)/64};game.setCursor(aim.x,aim.y);game.touch={x:(e.clientX-r.left)/r.width*480,y:(e.clientY-r.top)/r.height*540};
  };
  el.addEventListener('pointerdown',e=>{
   if(gesture&&gesture.pointer!==e.pointerId){clear();return;}
   if(gesture||!game||game.startBlocked||!$('modal').hidden||onlineInputBlocked()||game.broadcastIntro||(game.derby&&game.phase==='intro'&&!game.derbyCountdownActive)||game.paused||game.umpireMode||game.spectate||game.autoDefense&&game.defending||screen!=='game'||e.button!==0||(game.defending?game.phase!=='aim':!['aim','intro','windup','pitch'].includes(game.phase)))return;
   e.preventDefault();unlockAudio();gesture={start:e.timeStamp,pointer:e.pointerId,generation:globalThis.NightInputTiming?.generation(game)||0,pitcher:game.pitcher?.id,epoch:online?.sync?.epoch,game,half:game.half,inning:game.inning,defending:game.defending,plate:game.plateAppearanceKey,balls:game.balls,strikes:game.strikes,pitch:['windup','pitch'].includes(game.phase)?game.pitch||null:null};try{el.setPointerCapture(e.pointerId);}catch{}move(e);
   if(gesture.defending&&game.regularPlay){
    const tick=()=>{
     if(!valid()||game.phase!=='aim'){clear();return;}
     releaseIndicator(game,Math.max(0,performance.now()-gesture.start));
     gesture.frame=requestAnimationFrame(tick);
    };
    tick();
   }
  });
  el.addEventListener('pointermove',move);
  el.addEventListener('pointerup',e=>{if(!gesture||gesture.pointer!==e.pointerId)return;e.preventDefault();move(e);const fire=valid()&&(game.defending?game.phase==='aim':game.phase==='pitch');const heldMs=e.timeStamp-gesture.start;clear();if(fire)swing(e,heldMs);});
  const cancel=e=>{if(gesture?.pointer===e.pointerId)clear();};el.addEventListener('pointercancel',cancel);el.addEventListener('lostpointercapture',cancel);const invalidate=()=>{clear();globalThis.NightInputTiming?.reset(game,'input-cancel');};window.addEventListener('blur',invalidate);window.addEventListener('resize',invalidate);document.addEventListener('visibilitychange',()=>{if(document.hidden)invalidate();});
 }
 bindFieldAim($('game-canvas'));
 // Stop native long-press selection without intercepting gameplay input.
 const gameSurface=$('game');
 const blockGameSelection=e=>{if(screen==='game'&&!e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))e.preventDefault();};
 for(const type of ['selectstart','contextmenu','dragstart'])gameSurface.addEventListener(type,blockGameSelection);
 $('game-canvas').addEventListener('touchstart',e=>{if(screen==='game'&&e.cancelable)e.preventDefault();},{passive:false});
 $('swing').addEventListener('pointerdown',e=>{if(e.button!==0||e.isPrimary===false)return;e.preventDefault();unlockAudio();swing(e);});
 // Keyboard support also makes the game playable on a computer.
 $('swing').addEventListener('click',e=>{if(e.detail===0)swing(e);});
 document.addEventListener('keydown',e=>{
   // The nested ability dialog owns focus. Do not close its parent or trap Tab behind it.
   const ability=$('lineup-ability');
   if(ability?.open){
    if(e.key==='Escape'){e.preventDefault();ability.close();}
    return;
   }
   if(utilityTab&&e.key==='Escape'){e.preventDefault();utilityBack();return;}
   if(!$('modal').hidden){if(e.key==='Escape'&&!['result','derby-result','career-result'].includes(modalKind)){e.preventDefault();closeModal();}if(e.key==='Tab'){const b=[...$('modal-content').querySelectorAll('button:not([disabled]):not([hidden]),select,input,summary')].filter(el=>el.getClientRects().length);if(e.shiftKey&&document.activeElement===b[0]){e.preventDefault();b.at(-1)?.focus();}else if(!e.shiftKey&&document.activeElement===b.at(-1)){e.preventDefault();b[0]?.focus();}}return;}
   if(screen==='game'&&game?.phase==='change'){if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat)continueHalf();}else if(e.key==='Escape')pause();return;}
   if(screen==='game'&&(e.code==='Space'||e.code==='Enter')&&(e.target===document.body||e.target===$('aim-pad')||e.target===$('game-canvas'))){e.preventDefault();if(!e.repeat)swing(e);}
   if(screen==='game'&&e.key==='Escape')pause();
   if(screen==='game'&&game&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();game.setCursor(game.cursor.x+(game.centerFieldView?-1:1)*(e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0),game.cursor.y+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0));updatePad();}
 });
 const releases=(globalThis.NightballReleases||[]).slice().sort((a,b)=>b.version-a.version);
 const latestRelease=releases[0],recentReleases=releases.slice(0,3),olderReleases=releases.slice(3);
 const releaseTitle=r=>'v'+r.version+' '+r.title;
 const releaseReadKey='nightball.releaseSeen';
 function markReleaseRead(){
  if(!latestRelease)return;
  try{localStorage.setItem(releaseReadKey,String(latestRelease.version));}catch{}
  delete $('menu-notices').dataset.unread;
 }
 const releaseSection=r=>`<section class="release-note"><h3>${releaseTitle(r)}</h3><p>${r.detail}</p>${r.items?.length?`<ul>${r.items.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}</section>`;
 const archiveButton=()=>olderReleases.length||globalThis.NightReleaseHistory?.count?`<button class="secondary-button" data-action="release-archive">過去のアップデート</button>`:'';
 let releaseHistoryGeneration=0;
 async function releaseHistory(){
  const generation=++releaseHistoryGeneration;
  modal(`${modalTitle('','過去のアップデート')}<p role="status">読み込み中…</p><button class="secondary-button" data-action="home-notices">お知らせ</button>`,'release-history');
  try{
   const history=olderReleases.length?olderReleases:await globalThis.NightReleaseHistory.load();
   if(generation!==releaseHistoryGeneration||modalKind!=='release-history')return;
   modal(`${modalTitle('','過去のアップデート')}${history.map(releaseSection).join('')}<button class="secondary-button" data-action="home-notices">お知らせ</button>`,'release-history');
  }catch{
   if(generation!==releaseHistoryGeneration||modalKind!=='release-history')return;
   modal(`${modalTitle('','過去のアップデート')}<p role="status">読み込めませんでした。もう一度お試しください。</p><button class="primary-button" data-action="release-archive">再試行</button><button class="secondary-button" data-action="home-notices">お知らせ</button>`,'release-history');
  }
 }
 function releaseDetail(r){
  if(r===latestRelease)markReleaseRead();
  modal(`${modalTitle('','更新内容')}${releaseSection(r)}${archiveButton()}<button class="secondary-button" data-action="home-notices">お知らせ</button>`,'release-detail');
 }
 const homeNotices=recentReleases.map(r=>({title:releaseTitle(r),detail:r.detail,open:()=>releaseDetail(r)}));
 const noticeRegion=document.querySelector('.menu-notices'),noticeCard=$('notice-card');
 const noticeCopy=noticeCard.querySelector('.notice-card-copy');
 noticeRegion.querySelector('.notice-pages').innerHTML=homeNotices.map((_,i)=>`<button type="button" data-notice-index="${i}" aria-label="お知らせ ${i+1}" aria-current="${i===0}"></button>`).join('');
 noticeRegion.hidden=!homeNotices.length;
 $('notice-title').textContent=homeNotices[0]?.title||'';
 $('notice-detail').textContent=homeNotices[0]?.detail||'';
 try{if(latestRelease&&Number(localStorage.getItem(releaseReadKey)||0)>=latestRelease.version)delete $('menu-notices').dataset.unread;else if(latestRelease)$('menu-notices').dataset.unread='true';}catch{}
 const hoverNotices=matchMedia('(hover: hover)');
 const noticeInterval=6000;
 let homeNoticeIndex=0,noticeAnimation,noticeGesture=null,noticeClickUntil=0;
 let nextNoticeAt=0;
 function showHomeNotice(index,manual=true){
  if(homeNotices.length<2)return;
  const direction=Math.sign(index-homeNoticeIndex);
  const next=(index+homeNotices.length)%homeNotices.length;
  if(manual)nextNoticeAt=performance.now()+noticeInterval;
  if(next===homeNoticeIndex)return;
  homeNoticeIndex=next;
  const {title,detail}=homeNotices[homeNoticeIndex];
  $('notice-title').textContent=title;
  $('notice-detail').textContent=detail;
  noticeRegion.querySelectorAll('[data-notice-index]').forEach((button,i)=>button.setAttribute('aria-current',String(i===homeNoticeIndex)));
  noticeAnimation?.cancel();
  if(!settings.reduceMotion&&!reduceAbsMotion.matches)noticeAnimation=noticeCopy.animate?.(
   [{transform:'translateX('+(direction*18)+'px)',opacity:.35},{transform:'translateX(0)',opacity:1}],
   {duration:300,easing:'cubic-bezier(.2,.65,.3,1)'}
  );
 }
 window.setInterval(()=>{
  if(screen!=='home'||utilityTab||document.hidden||modalKind||modeDrawer?.open||settings.reduceMotion||reduceAbsMotion.matches||performance.now()<nextNoticeAt||noticeGesture)return;
  if(noticeRegion.matches(':focus-within')||(hoverNotices.matches&&noticeRegion.matches(':hover')))return;
  const bounds=noticeCard.getBoundingClientRect();
  const visibleHeight=Math.min(window.innerHeight,bounds.bottom)-Math.max(0,bounds.top);
  if(bounds.height&&visibleHeight>=bounds.height*.5)showHomeNotice(homeNoticeIndex+1,false);
 },noticeInterval);
 function openHomeNotice(index){
  const notice=homeNotices[index];
  if(!notice)return;
  if(index===0&&latestRelease)markReleaseRead();
  notice.open();
 }
 function homeNoticesModal(){
  modal(`${modalTitle('','お知らせ')}${homeNotices.map(({title},i)=>`<button class="secondary-button" data-open-notice="${i}">${title}</button>`).join('')}${archiveButton()}`,'home-notices');
 }
 $('bench-button').onclick=requestBench;$('sub').onclick=requestBench;
 $('bunt').onclick=()=>{if(game?.phase==='aim'&&!game.defending&&!game.realBoard&&!game.umpireMode&&!game.spectate&&game.mode!=='derby'){game.bunt=true;game.power=false;updateStyle();sound('tap');}};
 $('steal').onclick=()=>{if(game&&!onlineInputBlocked()&&game.setStealIntent(!game.steal)){updateStyle();sound('tap');if(onlineMatchActive()&&online.role==='host')onlineTick(game,true);}};
 $('ibb').onclick=()=>{if(game&&!onlineInputBlocked()&&game.intentionalWalk()){sound('tap');updateUI();if(onlineMatchActive()&&online.role==='host')onlineTick(game,true);}};
 $('contact').onclick=()=>{if(game?.phase==='aim'&&!game.defending&&!game.derby&&!game.umpireMode&&!game.spectate){game.power=false;game.bunt=false;updateStyle();sound('tap');}};$('power').onclick=()=>{if(game?.phase==='aim'&&!game.defending&&!game.derby&&!game.umpireMode&&!game.spectate){game.power=true;game.bunt=false;updateStyle();sound('tap');}};
 $('sound').onclick=()=>{unlockAudio();settings.sound=!settings.sound;save();if(settings.sound)sound('tap');};
 $('settings').onclick=settingsModal;$('pause').onclick=pause;$('react').onclick=()=>{const p=$('react-panel');p.hidden=!p.hidden;};$('react-panel').innerHTML=REACTIONS.map(e=>`<button type="button" data-react="${e}" aria-label="リアクション ${e}">${e}</button>`).join('')+`<div class="od-stamps">${Object.entries(NightOnlineDraft.STAMPS).map(([id,[src,label]])=>`<button type="button" data-react="${id}" aria-label="${label}"><img src="${src}" alt=""><small>${label}</small></button>`).join('')}</div><div class="chat-list">${NightOnline.QUICK_CHATS.map((t,i)=>`<button type="button" data-chat="${i}">${t}</button>`).join('')}</div>`;$('react-panel').addEventListener('click',ev=>{const b=ev.target.closest('[data-react]');if(b){sendReaction(b.dataset.react);return;}const c=ev.target.closest('[data-chat]');if(c)sendQuickChat(Number(c.dataset.chat));});$('brand').onclick=()=>utilityTab?leaveUtilityPage():screen==='game'?(game?.domeScene?home():pause()):['pennant','apbc-cup','career'].includes(screen)?home():window.scrollTo({top:0,behavior:'smooth'});$('records').onclick=()=>recordModal();$('menu-settings').onclick=settingsModal;
 const campaigns=campaignHub({modal,title:modalTitle,notice:toast,isOpen:kind=>modalKind===kind,
  play(context,snapshot,clubs,options){
   const restored=snapshot&&NightGame.restore(snapshot,onEvent,{clubs});
   if(snapshot&&!restored){toast('保存データを読み込めませんでした');return;}
   closeModal(false);unlockAudio();saved=false;lastMode='match';
   game=restored||new NightGame(context.mode==='franchise'?'pennant':'match',options.difficulty||settings.difficulty,onEvent,{
    ...options,clubs,manualRunning:settings.manualRunning,fieldSpeed:settings.fieldSpeed,battingAssist:settings.battingAssist,
    tiebreak:true,defenseSpeed:settings.defenseSpeed
   });
   game.campaign=context;
   $('distance').textContent='';$('timing-result').textContent='';
   activateGame();updateStyle();updateUI();
  }});
 document.querySelectorAll('[data-campaign-open]').forEach(b=>b.onclick=()=>campaigns.open(b.dataset.campaignOpen));
 $('modal-content').addEventListener('click',e=>{const b=e.target.closest('button[data-campaign]');if(b&&!b.disabled)campaigns.act(b.dataset.campaign);});
 $('modal-content').addEventListener('change',e=>{if(e.target.id.startsWith('nbx-'))campaigns.change(e.target.id.slice(4),e.target.value);});
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>b.dataset.mode==='variety'?varietySetup():b.dataset.mode==='board'?boardSetup():b.dataset.mode==='apbc'?apbcHub():b.dataset.mode==='match'?setupMatch():b.dataset.mode==='tournament'?customTourneyHub():b.dataset.mode==='online'?(derbyOnlineIntent=false,onlineModal()):b.dataset.mode==='derby'?setupDerby():b.dataset.mode==='career'?worldDashboard():b.dataset.mode==='umpire'?umpireSetup():b.dataset.mode==='timeattack'?setupTimeAttack():b.dataset.mode==='survival'?survivalSetup():b.dataset.mode==='draft'?draftSetup():b.dataset.mode==='conquest'?conquestSetup():b.dataset.mode==='bullpen'?setupBullpen():b.dataset.mode==='scrimmage'?scrimmageModal('match'):setupTraining(b.dataset.mode));
 $('clubhouse').onclick=directoryTeams;
 $('menu-team-edit').onclick=editHubModal;
 $('menu-home').onclick=()=>{if(utilityTab)leaveUtilityPage();else if(screen!=='home')home();};
 $('menu-trophies').onclick=()=>recordModal('trophies');
 const homeChange=()=>{refreshDugout();syncAudio()};
 const homeObserver=new MutationObserver(homeChange);
 for(const node of [$('home'),$('modal')])homeObserver.observe(node,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',homeChange);
 window.addEventListener('nightball-display-policy',refreshDugout);
 window.addEventListener('online',refreshDugout);
 window.addEventListener('offline',refreshDugout);
 $('menu-notices').onclick=homeNoticesModal;
 const modeDrawer=$('home-mode-drawer'),modePicker=$('menu-mode-picker');
 function closeHomeModeDrawer(){if(modeDrawer?.open)modeDrawer.close();}
 modePicker.onclick=()=>{if(!modeDrawer.open){modeDrawer.showModal();modePicker.setAttribute('aria-expanded','true');}};
 $('home-mode-close').onclick=closeHomeModeDrawer;
 modeDrawer.addEventListener('close',()=>modePicker.setAttribute('aria-expanded','false'));
 modeDrawer.addEventListener('click',event=>{
  if(event.target===modeDrawer||event.target.closest('button[data-mode],button[data-campaign-open],button[data-mode-help]'))closeHomeModeDrawer();
 },true);
 modeDrawer.querySelector('[data-mode-help]').onclick=howto;
 noticeCard.onclick=()=>{if(performance.now()>=noticeClickUntil)openHomeNotice(homeNoticeIndex);};
 noticeRegion.addEventListener('click',event=>{
  const button=event.target.closest('button[data-notice-step],button[data-notice-index]');
  if(button)showHomeNotice(button.dataset.noticeIndex===undefined?homeNoticeIndex+Number(button.dataset.noticeStep):Number(button.dataset.noticeIndex));
 });
 noticeCard.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch'&&event.isPrimary)noticeGesture={id:event.pointerId,x:event.clientX,y:event.clientY};
 });
 noticeCard.addEventListener('pointercancel',event=>{if(noticeGesture?.id===event.pointerId)noticeGesture=null;});
 noticeCard.addEventListener('pointerup',event=>{
  if(noticeGesture?.id!==event.pointerId)return;
  const dx=event.clientX-noticeGesture.x,dy=event.clientY-noticeGesture.y;
  noticeGesture=null;
  if(Math.abs(dx)<34||Math.abs(dx)<Math.abs(dy)*1.5)return;
  noticeClickUntil=performance.now()+350;
  showHomeNotice(homeNoticeIndex+(dx<0?1:-1));
 });
 $('players-tool').onclick=()=>rosterModal(game?.defending?game.pitcher.id:game?.batter.id,game?.userSide||'home');$('player-card').onclick=()=>{if(game)rosterModal(game.batter.id,game.side);};$('pitcher-card').onclick=()=>{if(game)rosterModal(game.pitcher.id,game.side==='home'?'away':'home');};$('tactics-tool').onclick=tacticsModal;$('history-tool').onclick=historyModal;$('practice-tool').onclick=practiceModal;
 $('auto-defense').onclick=()=>{if(game&&!game.onlineGame&&!game.umpireMode&&game.setAutoDefense(!game.autoDefense)){unlockAudio();updateUI();}};
 $('field-speed').onclick=()=>{if(game?.autoDefense&&game.defending){settings.defenseSpeed=game.defenseSpeed===1?2:1;game.defenseSpeed=settings.defenseSpeed;}else{settings.fieldSpeed=settings.fieldSpeed===1?2:1;if(game)game.fieldSpeed=settings.fieldSpeed;}save();updateUI();};
 $('modal-content').addEventListener('click',async e=>{
   const b=e.target.closest('button');if(!b)return;unlockAudio();
   if(b.dataset.openNotice!==undefined){openHomeNotice(Number(b.dataset.openNotice));return;}
   if(b.dataset.settingsSection){toggleSettingsSection(b);return;}
   if(b.dataset.finalTab&&finalResultState&&['summary','away','home'].includes(b.dataset.finalTab)){finalResultState.tab=b.dataset.finalTab;showFinalResult();return;}
   if(b.dataset.boxSide){boxModal(b.dataset.boxSide);return;}
   if(b.dataset.apbcDraftTeam){apbcDraftTeam=b.dataset.apbcDraftTeam;apbcDraft();return;}
   if(b.dataset.apbcDraftInnings){apbcDraftInnings=Number(b.dataset.apbcDraftInnings);apbcDraft();return;}
   if(b.dataset.apbcSelectionKind){apbcSelection.kind=b.dataset.apbcSelectionKind;apbcSelectionModal();return;}
   if(b.dataset.apbcRegister){
    const id=b.dataset.apbcRegister,ids=apbcSelection.ids,index=ids.indexOf(id),scroll=$('modal-content').scrollTop;
    if(index>=0)ids.splice(index,1);else if(ids.length<28)ids.push(id);else{toast('登録済みの選手を先に外してください');return;}
    apbcSelectionModal(scroll);return;
   }
   if(b.dataset.apbcSide){apbcPickSide=b.dataset.apbcSide;setupAPBC();return;}
   if(b.dataset.apbcClub){const id=b.dataset.apbcClub;if(apbcPickSide==='own'){if(settings.apbcOpponent===id)settings.apbcOpponent=settings.apbcTeam;settings.apbcTeam=id;}else{if(settings.apbcTeam===id)settings.apbcTeam=settings.apbcOpponent;settings.apbcOpponent=id;}save();setupAPBC();return;}
   if(b.dataset.apbcHome!==undefined){settings.apbcUserHome=b.dataset.apbcHome==='true';save();setupAPBC();return;}
   if(b.dataset.apbcInnings){settings.apbcInnings=Number(b.dataset.apbcInnings);save();setupAPBC();return;}
   if(b.dataset.action==='apbc-lineup'){lineupModal('apbc');return;}
   if(b.dataset.action==='apbc-roster'){rosterModal(null,'home');return;}
   if(b.hasAttribute('data-lineup-ability')){showLineupAbility();return}
   if(b.dataset.editorPlayer){editorPick(b.dataset.editorPlayer);return;}
   if(b.dataset.reliefId){reliefPick(b.dataset.reliefKind,b.dataset.reliefId);return;}
   if(b.dataset.reliefAuto){const kind=b.dataset.reliefAuto,{config}=lineupConfig(kind);delete config.reliefPitchers;reliefSelection=null;if(kind==='online')onlineBeginEdit();saveLineup(kind);refreshReliefPregame(kind);return;}
   if(b.hasAttribute('data-editor-auto')||b.hasAttribute('data-editor-reset')){const {club,config}=lineupConfig(lineupContext);NightSquad[b.hasAttribute('data-editor-auto')?'auto':'reset'](club,config);delete config.reliefPitchers;reliefSelection=null;editorSelection=null;editorInspection=null;saveLineup(lineupContext);lineupModal(lineupContext,null,$('modal-content').scrollTop);return;}
   if(Object.hasOwn(CHALLENGES,b.dataset.challenge||'')){start('practice',b.dataset.challenge);return;}
   if(b.dataset.matchPreset){applyMatchPreset(b.dataset.matchPreset);return;}
   if(b.dataset.uiPitcher!==undefined){const {club,config}=lineupConfig('match'),n=Number(b.dataset.uiPitcher);if(Number.isInteger(n)&&club.pitchers[n]){config.pitcher=n;saveLineup('match');matchPitchers('match');}return;}
   if(b.dataset.stadiumSection){stadiumSetSection(b.dataset.stadiumSection);return;}
   if(b.dataset.matchWeather){if(MATCH_WEATHER_CHOICES.some(([id])=>id===b.dataset.matchWeather)){const park=NightPlayers.parks.find(p=>p.id===settings.park);if(!NightGame.isIndoorPark(park)){settings.matchWeather=b.dataset.matchWeather;matchForecast=null;save();setupMatch();}}return;}
   if(b.dataset.onlineWeather){if(online?.role==='host'&&MATCH_WEATHER_CHOICES.some(([id])=>id===b.dataset.onlineWeather)){const park=NightPlayers.parks.find(p=>p.id===onlineParkId());if(!NightGame.isIndoorPark(park)){settings.matchWeather=b.dataset.onlineWeather;matchForecast=null;save();onlineSendLobbyConfig();onlinePregame();}}return;}
   if(b.dataset.matchCrowd){if(NightGame.crowdOptions.includes(b.dataset.matchCrowd)){settings.crowdAttendance=b.dataset.matchCrowd;save();setupMatch();}return;}
   if(b.dataset.onlineCrowd){if(online?.role==='host'&&NightGame.crowdOptions.includes(b.dataset.onlineCrowd)){settings.crowdAttendance=b.dataset.onlineCrowd;save();onlineSendLobbyConfig();onlinePregame();}return;}
   if(b.dataset.uiLight){settings.gameLighting=gameLightingMode(b.dataset.uiLight);save();setupMatch();return;}
   if(b.dataset.uiTeamSide){matchPickSide=b.dataset.uiTeamSide;matchClubGroup=matchPickerGroup(matchPickSide==='home'?settings.matchTeam:settings.matchOpponent);setupMatchTeams(true);return;}
   if(b.dataset.matchHome!==undefined){const autoPark=settings.park===matchDefaultPark();settings.matchUserHome=b.dataset.matchHome==='true';if(autoPark)settings.park=matchDefaultPark();save();setupMatch();return;}
   if(b.dataset.uiParkGroup){parkPickerGroup=b.dataset.uiParkGroup;parkPicker();return;}
   if(b.dataset.uiPark){if(NightPlayers.parks.some(p=>p.id===b.dataset.uiPark)){settings.park=b.dataset.uiPark;save();setupMatch();}return;}
   if(b.dataset.scoutKit){previewKit=b.dataset.scoutKit;setupMatchTeams();return;}
   if(b.hasAttribute('data-scout-mode')){scoutMode=!scoutMode;scoutClub=null;setupMatchTeams();return;}
   if(b.dataset.matchClub&&scoutMode){
    scoutClub=b.dataset.matchClub;setupMatchTeams();
    const body=$('modal-content').querySelector('.pf-body');if(body)body.scrollTop=0;
    return;
   }
   if(b.dataset.matchGroup){matchClubGroup=b.dataset.matchGroup;setupMatchTeams();return;}
   if(b.dataset.uniformSide){uniformSide=b.dataset.uniformSide;uniformModal();return;}
   if(b.dataset.uniformRole){uniformRole=b.dataset.uniformRole;document.querySelectorAll('[data-uniform-role]').forEach(el=>{const selected=el.dataset.uniformRole===uniformRole;el.classList.toggle('active',selected);el.setAttribute('aria-pressed',String(selected));});refreshUniformPreview();return;}
   if(b.dataset.matchSide){matchPickSide=b.dataset.matchSide;matchClubGroup=matchPickerGroup(matchPickSide==='home'?settings.matchTeam:settings.matchOpponent);setupMatchTeams(true);return;}
   if(b.dataset.conquestUser){conquestUser=b.dataset.conquestUser;conquestSetup();return;}
   if(b.dataset.conquestOpp){startConquestMatch(b.dataset.conquestOpp);return;}
   if(b.dataset.draftFilter){draftFilter=b.dataset.draftFilter;draftRender();return;}
   if(b.dataset.draftPick){if(draftState&&NightDraftBattle.applyPick(draftState,'user',b.dataset.draftPick)){sound('tap');draftRender();}else toast('その選手は指名できません（不足ポジションが埋まらなくなる指名は不可）');return;}
   if(b.dataset.matchClub||b.dataset.scoutChoose){const chosen=b.dataset.matchClub||b.dataset.scoutChoose,autoPark=settings.park===matchDefaultPark();if(matchPickSide==='home'){if(settings.matchOpponent===chosen)settings.matchOpponent=settings.matchTeam;settings.matchTeam=chosen;}else{if(settings.matchTeam===chosen)settings.matchTeam=settings.matchOpponent;settings.matchOpponent=chosen;}if(autoPark)settings.park=matchDefaultPark();lineupConfig('match');save();setupMatch();return;}
   if(b.dataset.musicPreview){
    const slot=b.dataset.musicPreview,{keys}=musicTarget();
    const id=musicTrack(slot,keys);
    if(!settings.sound){settings.sound=true;save();}
    if(id&&!await ballparkMusic.preview(id,slot,b.hasAttribute('data-music-quiet')))toast('音源を再生できませんでした');
    return;
   }
   if(b.dataset.musicDelete){await removeSong(b.dataset.musicDelete);return;}
   if(b.dataset.audioTest){if(!settings.sound){settings.sound=true;save();const toggle=$('modal-content').querySelector('[data-toggle="sound"]');toggle?.classList.add('on');toggle?.setAttribute('aria-checked','true');}await stadiumAudio.ready;sound(b.dataset.audioTest);return;}
   if(b.dataset.defPick){defensePick(b);return;}
   if(b.hasAttribute('data-def-confirm')){
    const {outId,inId}=b.dataset;
    if(game.mirror)onlineRequestSub({kind:'fielder',outId,id:inId});
    else if(game.changeFielder(outId,inId)){checkpoint();benchModal('defense');}
    else toast('現在は交代できません');
    return;
   }
   if(b.dataset.benchTab){benchModal(b.dataset.benchTab);return;}
   if(b.dataset.runnerBase!==undefined){runnerBase=Number(b.dataset.runnerBase);benchModal('run');return;}
   if(b.dataset.benchPlayer){if(game.mirror){onlineRequestSub({kind:b.dataset.subKind,id:b.dataset.benchPlayer,base:runnerBase});}else if(game.substitute(b.dataset.benchPlayer,{type:b.dataset.subKind,base:runnerBase})){checkpoint();toast(b.dataset.subKind==='run'?'代走を起用しました':'代打を起用しました');benchModal(benchTab);}return;}
   if(b.dataset.benchPitch!==undefined){if(game.mirror){onlineRequestSub({kind:'pitch',index:Number(b.dataset.benchPitch)});}else if(game.changePitcher(Number(b.dataset.benchPitch))){checkpoint();toast('投手を交代しました');benchModal('pitch');}return;}
   if(b.dataset.lineupReserve){const {config}=lineupConfig(lineupContext),slot=config.order.indexOf(pregameTarget);if(slot>=0&&!config.order.includes(b.dataset.lineupReserve)){const old=config.order[slot];config.order[slot]=b.dataset.lineupReserve;for(const pos of positionOptions)if(config.fielding[pos]===old)config.fielding[pos]=b.dataset.lineupReserve;pregameTarget=b.dataset.lineupReserve;lineupModal(lineupContext,b.dataset.lineupReserve,$('modal-content').scrollTop);}return;}
   if(b.dataset.lineupMove){const {config}=lineupConfig(lineupContext),i=config.order.indexOf(b.dataset.lineupMove),j=i+Number(b.dataset.dir),scroll=$('modal-content').scrollTop;if(j>=0&&j<9)[config.order[i],config.order[j]]=[config.order[j],config.order[i]];lineupModal(lineupContext,b.dataset.lineupMove,scroll);return;}
   if(b.dataset.lineupPreset){const {club,config,players}=lineupConfig(lineupContext),key=b.dataset.lineupPreset;config.order=(key==='default'?NightGame.arrangeLineup(club):players.slice().sort((a,c)=>c[key]-a[key])).map(p=>p.id);if(key==='default'){config.fielding={...(club.startingFielding||{})};config.pitcher=NightPlayers.defaultPitcherIndex?.(club)??0;}lineupModal(lineupContext,null,$('modal-content').scrollTop);return;}
   if(b.dataset.lineupPitcher!==undefined){const {club,config}=lineupConfig(lineupContext),n=Number(b.dataset.lineupPitcher);if(!club.pitchers[n])return;config.pitcher=n;editorSelection=null;editorInspection=null;reliefSelection=null;saveLineup(lineupContext);lineupModal(lineupContext,club.pitchers[n].id,$('modal-content').scrollTop);return;}
   if(b.dataset.lineupPlayer){lineupModal(lineupContext,b.dataset.lineupPlayer);$('modal-content').querySelector('.lineup-ability').open=true;return;}
   if(b.dataset.festKind){settings.festivalKind=b.dataset.festKind;save();setupFestival();return;}
   if(b.dataset.festForm){settings.festivalForm=b.dataset.festForm;save();setupFestival();return;}
   if(b.dataset.festTheme){settings.festivalTheme=b.dataset.festTheme;save();setupFestival();return;}
   if(b.dataset.derbyMode){if(settings.derbyMode!==b.dataset.derbyMode){settings.derbyMode=b.dataset.derbyMode;settings.derbyEntrants=[];}save();setupDerby();return;}
   if(b.dataset.derbyLight){settings.gameLighting=gameLightingMode(b.dataset.derbyLight);save();setupDerby();return;}
   if(b.dataset.derbyRemove!==undefined){settings.derbyEntrants=derbyPicks().filter((_,i)=>i!==Number(b.dataset.derbyRemove));save();setupDerby();return;}
   if(b.dataset.onlineDerbyPlayer&&online?.mode==='derby'){online.myDerbyBatter=b.dataset.onlineDerbyPlayer;online.myReady=false;onlineSendClub();onlineDerbyPlayerSelect();return;}
   if(b.dataset.derbyBatter){settings.derbyBatter=b.dataset.derbyBatter;settings.derbyEntrants=derbyPicks().filter(e=>e.clubId!==settings.derbyClub||e.playerId!==settings.derbyBatter);save();derbyPlayerSelect();return;}
   if(b.dataset.taKind){settings.taKind=b.dataset.taKind;save();setupTimeAttack();return;}
   if(b.dataset.taSeconds){settings.taSeconds=Number(b.dataset.taSeconds);save();setupTimeAttack();return;}
   if(b.dataset.displaySetting){
    const key=b.dataset.displaySetting,options=key==='graphicsQuality'?GRAPHICS_CHOICES:key==='presentationMode'?PRESENTATION_CHOICES:null;
    if(!options?.some(([v])=>v===b.dataset.displayValue)||key==='presentationMode'&&settingsScope()==='online')return;
    settings[key]=b.dataset.displayValue;save();applyLocalDisplay();
    $('modal-content').querySelectorAll('[data-display-setting]').forEach(el=>{if(el.dataset.displaySetting!==key)return;const active=el.dataset.displayValue===settings[key];el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});return;
   }
   if(b.dataset.toggle){const k=b.dataset.toggle;if(modalKind==='settings'&&!settingsToggleAllowed(k,settingsScope()))return;settings[k]=!settings[k];b.classList.toggle('on',settings[k]);b.setAttribute('aria-checked',String(settings[k]));if(settings[k]&&(k==='variantMetalBat'||k==='variantLowReboundBat')){const off=k==='variantMetalBat'?'variantLowReboundBat':'variantMetalBat';settings[off]=false;const ob=$('modal-content')?.querySelector(`[data-toggle="${off}"]`);ob?.classList.remove('on');ob?.setAttribute('aria-checked','false');}save();if(k==='reduceMotion')applyLocalDisplay();if(k==='randomRoster')randomMatch=null;if(modalKind==='setup'){setupMatch();return;}if(modalKind==='match-options'){matchOptions();return;}if(online?.role==='host'&&['online','online-options'].includes(modalKind))onlineSendLobbyConfig();if(game)updateUI();if(k==='leftHanded'){if($('thumb-preview-wrap'))$('thumb-preview-wrap').innerHTML=thumbPreview();if($('pitch-thumb-preview-wrap'))$('pitch-thumb-preview-wrap').innerHTML=thumbPreview(true);}return;}
   if(b.dataset.ctClub){const id=b.dataset.ctClub,i=ctPicks.indexOf(id);if(i>=0)ctPicks.splice(i,1);else if(ctPicks.length<8)ctPicks.push(id);ctSetupModal();return;}
   if(b.dataset.roomJoin){if(b.dataset.roomRole==='host')onlineCreateRoom(b.dataset.roomJoin);else onlineJoinRoom(b.dataset.roomJoin);return;}
   if(b.dataset.roomDelete){NightOnline.forgetRoom(b.dataset.roomDelete,b.dataset.roomRole);onlineModal();return;}
   if(b.dataset.onlineFestForm||b.dataset.onlineFestKind||b.dataset.onlineFestTheme){if(online?.role==='host'&&online.festival&&!online.started){online.festival=NightFestival.config({...online.festival,form:b.dataset.onlineFestForm||online.festival.form,kind:b.dataset.onlineFestKind||online.festival.kind,theme:b.dataset.onlineFestTheme||online.festival.theme});online.guestReady=false;onlineSendLobbyConfig();onlineModal();}return;}
   if(b.dataset.boardTeam){boardPickSide=b.dataset.boardTeam;boardPickGroup=matchPickerGroup(boardPrefs[boardPickSide]);boardTeamPicker();return;}
   if(b.dataset.boardGroup){boardPickGroup=b.dataset.boardGroup;boardTeamPicker();return;}
   if(b.dataset.boardClub){const next=b.dataset.boardClub,other=boardPickSide==='own'?'opp':'own';if(next===boardPrefs[other])boardPrefs[other]=boardPrefs[boardPickSide];boardPrefs[boardPickSide]=next;boardSetup();return;}
   if(b.dataset.boardMode||b.dataset.boardInnings||b.dataset.boardSide){if(b.dataset.boardMode)boardPrefs.local=b.dataset.boardMode==='local';if(b.dataset.boardInnings)boardPrefs.innings=Number(b.dataset.boardInnings);if(b.dataset.boardSide)boardPrefs.home=b.dataset.boardSide==='home';boardSetup();return;}
   if(b.dataset.onlineMode){if(online?.role==='host'&&!online.draft&&!online.communityTournament&&(online.draftEnabled?'draft':online.realBoard?'board':online.variety?'variety':online.festival?'festival':online.mode)!==b.dataset.onlineMode){onlineDraftMode(online,b.dataset.onlineMode==='draft');online.realBoard=b.dataset.onlineMode==='board';online.variety=b.dataset.onlineMode==='variety'?NightVariety.config(varietyPrefs.config):null;if(online.variety)online.innings=varietyPrefs.innings;if(online.realBoard)online.innings=boardPrefs.innings;online.festival=b.dataset.onlineMode==='festival'?festivalConfig(settings.festivalForm==='cup'?'cup':'online'):null;online.mode=['match','draft','board','variety'].includes(b.dataset.onlineMode)?'match':'derby';online.guestReady=false;online.session?.send({t:'lobby-mode',mode:online.mode,realBoard:!!online.realBoard});onlineSendLobbyConfig();onlineModal();}return;}
   if(b.dataset.onlineDraftSelect){onlineDraftSelect(b.dataset.onlineDraftSelect);return;}
   if(b.dataset.onlineDraftConfirm){onlineDraftConfirm();return;}
   if(b.dataset.onlineDraftTicket!==undefined){onlineDraftLotteryAction('draw',Number(b.dataset.onlineDraftTicket),NightOnlineDraft.roundIndex(online.draft));return;}
   if(b.dataset.onlineDraftAck){onlineDraftLotteryAction('ack',null,NightOnlineDraft.roundIndex(online.draft));return;}
   if(b.dataset.onlineDraftRoster){if(online?.draft){online.draftRosterOpen=b.dataset.onlineDraftRoster==='open';onlineModal();}return;}
   if(b.dataset.onlineGroup){onlineClubGroup=b.dataset.onlineGroup;onlineTeams();return;}
   if(b.dataset.onlineClub){if(online)online.myDerbyBatter=null;
     const club=onlineSelectionClubs().find(c=>c.id===b.dataset.onlineClub);
     if(online&&!online.draftEnabled&&club&&(!online.communityTournament||(!club.custom&&club.id!=='dream-custom'))){
       if(online.myClub!==club.id){online.myClub=club.id;online.myLineup=onlineNormalizeLineup(club);online.myPitcher=online.myLineup.pitcher;online.myReady=false;}
       onlineSendClub();if(online.role==='guest')online.status='編成を確認して準備完了を押してください。';onlineModal();
     }return;
   }
   if(b.dataset.onlinePitcher!==undefined&&online?.myClub){const {club,config}=lineupConfig('online'),i=Number(b.dataset.onlinePitcher);if(club.pitchers[i]){config.pitcher=i;saveLineup('online');matchPitchers('online');}return;}
   if(b.dataset.onlineParkGroup){parkPickerGroup=b.dataset.onlineParkGroup;parkPicker(false,'online');return;}
   if(b.dataset.onlineInnings){if(online?.role==='host'){if(online.realBoard||online.variety){online.innings=Number(b.dataset.onlineInnings);}else{settings.innings=Number(b.dataset.onlineInnings);online.innings=settings.innings;save();}onlineSendLobbyConfig();onlineModal();}return;}
   if(b.dataset.onlineSide){if(online?.role==='host'){online.hostHome=b.dataset.onlineSide==='home';onlineSendLobbyConfig();onlineModal();}return;}
   if(b.dataset.onlinePark){if(online?.role==='host'){online.park=b.dataset.onlinePark;onlineSendLobbyConfig();onlineModal();}return;}
   if(b.dataset.onlineHandicap){if(online?.role==='host'){const [k,v]=b.dataset.onlineHandicap.split(':');settings['handicap'+k[0].toUpperCase()+k.slice(1)]=Number(v);save();onlineSendLobbyConfig();if(modalKind==='online-options')onlineOptions();else onlineModal();}return;}
   if(b.dataset.draftPick){if(league?.draftUserPick(b.dataset.draftPick)){saveLeague();draftModal();}return;}
   if(b.dataset.faSign){if(league?.faSign(b.dataset.faSign)){saveLeague();draftModal();}return;}
   if(b.dataset.faNeg){const r=league?.faNegotiate(b.dataset.faNeg,Number(b.dataset.faAmount));if(r){saveLeague();toast(r.response==='accepted'?`交渉成立！ ${r.cost}ptで獲得しました`:r.response==='counter'?`断られました。相手の要求は ${r.counter}pt です`:r.response==='broken'?'交渉が決裂しました':r.response==='blocked'?'同じ条件では再提示できません。条件を上げてください':'交渉できませんでした');draftModal();}return;}
   if(b.dataset.tradeCounter){const r=league?.tradeNegotiate(b.dataset.tradeCounter);if(r){saveLeague();if(r.response==='accepted'){closeModal(false);leagueDashboard();toast('トレード交渉が成立しました');}else{toast(r.response==='counter'?`断られました。相手は ${r.counterTakeName||''} を要求しています`:r.response==='broken'?'トレード交渉が決裂しました':r.response==='blocked'?'その選手は提示済みです':'交渉できませんでした');if(league?.tradeOffer)tradeNegotiationModal();else{closeModal(false);leagueDashboard();}}}return;}
   if(b.dataset.tradeAccept!==undefined){if(league?.acceptTrade()){saveLeague();closeModal(false);leagueDashboard();}return;}
   if(b.dataset.tradeDecline!==undefined){league?.declineTrade();saveLeague();closeModal(false);leagueDashboard();return;}
   if(b.dataset.farmPlayer){if(league){const id=b.dataset.farmPlayer;league.setFarm(id,!league.farmIds(league.clubId).includes(id));saveLeague();farmModal();}return;}
   if(b.dataset.learnPitch){if(league){const r=league.trainNewPitch(b.dataset.learnPitch,b.dataset.learnType);saveLeague();toast(r?(r.learned?'新球種を習得しました！':'まだ習得できませんでした。次の節も挑戦できます'):'今節はトレーニング済みです');rosterModal(b.dataset.learnPitch,'home');}return;}
   if(b.dataset.leadersMetric){leadersMetric=b.dataset.leadersMetric;leadersModal();return;}
   if(b.dataset.leadersScope){leadersScope=b.dataset.leadersScope;leadersModal();return;}
   if(b.dataset.cpuLevel){if(screen==='game'||!Object.hasOwn(NightGame.CPU_LEVELS,b.dataset.cpuLevel))return;settings.cpuLevel=b.dataset.cpuLevel;save();$('modal-content').querySelectorAll('[data-cpu-level]').forEach(el=>{const active=el.dataset.cpuLevel===settings.cpuLevel;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});return;}
   if(b.dataset.injuryRate){if(screen==='game')return;settings.injuries=b.dataset.injuryRate;save();NightPennant.injuryRate=settings.injuries;$('modal-content').querySelectorAll('[data-injury-rate]').forEach(el=>el.classList.toggle('active',el.dataset.injuryRate===settings.injuries));return;}
   if(b.dataset.handicap){const [k,v]=b.dataset.handicap.split(':');settings['handicap'+k[0].toUpperCase()+k.slice(1)]=Number(v);save();if(modalKind==='match-options')matchOptions();else setupMatch();return;}
   if(b.dataset.innings){settings.innings=Number(b.dataset.innings);save();setupMatch();return;}
   if(b.dataset.runningMode){if(modalKind==='settings'&&settingsScope()==='online')return;chooseRunningMode(b.dataset.runningMode==='manual');settingsModal();return;}
   if(b.dataset.fieldSpeed){if(modalKind==='settings'&&settingsScope()==='online')return;settings.fieldSpeed=Number(b.dataset.fieldSpeed);if(screen==='game'&&game)game.fieldSpeed=settings.fieldSpeed;save();settingsModal();return;}
   if(b.dataset.directoryGroup){directoryGroup=b.dataset.directoryGroup;directoryTeams();return;}
   if(b.dataset.directoryTab){directoryTab=b.dataset.directoryTab;directoryRoster(directoryClub);return;}
   if(b.dataset.directoryClub){directoryRosterScroll=0;directoryQuery='';directoryTab='all';directorySort='order';directoryRoster(b.dataset.directoryClub);return;}
   if(b.dataset.directoryPlayer){directoryPlayer(b.dataset.directoryPlayer);return;}
   if(b.dataset.action==='directory-teams'){directoryTeams();return;}
   if(b.dataset.action==='directory-roster'){directoryRoster(directoryClub,directoryRosterScroll);return;}
   if(b.dataset.rosterTeam){rosterModal(null,b.dataset.rosterTeam);return;}
   if(b.dataset.player){rosterModal(b.dataset.player,b.dataset.team);return;}
   if(b.dataset.scrimmagePlayer){const id=b.dataset.scrimmagePlayer;if(!scrimmageSelection){scrimmageSelection=id;renderScrimmageModal();}else if(scrimmageSelection===id){scrimmageSelection=null;renderScrimmageModal();}else{const next=NightScrimmage.swapBatters(scrimmageState.split,scrimmageSelection,id);if(next){scrimmageState.split=next;scrimmageSelection=null;renderScrimmageModal();}else{scrimmageSelection=id;renderScrimmageModal();}}return;}
   if(b.dataset.movePlayer){const {config}=lineupConfig('match'),i=config.order.indexOf(b.dataset.movePlayer),j=i+Number(b.dataset.dir);if(j>=0&&j<9)[config.order[i],config.order[j]]=[config.order[j],config.order[i]];saveLineup('match');rosterModal(b.dataset.movePlayer);return;}
   if(b.dataset.orderPreset){const {club,config}=lineupConfig('match');config.order=(b.dataset.orderPreset==='default'?NightGame.arrangeLineup(club):lineupConfig('match').players.slice().sort((a,c)=>c[b.dataset.orderPreset]-a[b.dataset.orderPreset])).map(p=>p.id);if(b.dataset.orderPreset==='default'){config.fielding={...(club.startingFielding||{})};config.pitcher=NightPlayers.defaultPitcherIndex?.(club)??0;}saveLineup('match');rosterModal();return;}
   if(b.dataset.starter!==undefined){const kind=screen==='pennant'?'league':'match',{club,config}=lineupConfig(kind);config.pitcher=Number(b.dataset.starter);saveLineup(kind);rosterModal(club.pitchers[config.pitcher].id);return;}
   if(b.dataset.relief!==undefined){if(game?.changePitcher(Number(b.dataset.relief))){toast('投手を交代しました');rosterModal(game.pitcher.id,game.userSide);}return;}
   if(b.dataset.defense){if(game&&!game.umpireMode&&game.validDefenseAlignment(b.dataset.defense)){game.defense=nextDefenseAlignment(game,b.dataset.defense);checkpoint();tacticsModal();}return;}
   if(b.dataset.shift){if(game&&!game.umpireMode){game.shift=b.dataset.shift;checkpoint();tacticsModal();}return;}
   switch(b.dataset.action){
     case'stadium-trial-retry':if(stadiumTrial){const t=stadiumTrial;t.done=true;startStadiumTrial(t.spec,t.role,t.snapshot);}break;
     case'stadium-trial-back':leaveStadiumTrial();break;
     case'stadium-editor':if(screen!=='game')stadiumEditorModal();break;
     case'stadium-edit':stadiumEditorModal(b.dataset.parkId);break;
     case'stadium-delete':stadiumDeleteConfirmModal(b.dataset.parkId);break;
     case'stadium-delete-confirm':{NightStadium.remove(b.dataset.parkId);if(settings.park===b.dataset.parkId){settings.park='night';save();}stadiumEditorModal();toast('カスタム球場を削除しました');break;}
     case'stadium-new':stadiumEditorModal();break;
     case'stadium-camera-reset':if(stadiumPreview){stadiumPreview.angle=NightStadium.mochi(stadiumPreview.park)?0:.12;stadiumPreview.elev=NightStadium.mochi(stadiumPreview.park)?1.35:.83;stadiumPreview.zoom=1;stadiumPreview.render();}break;
     case'stadium-reset':{const section=stadiumSections.find(s=>s[0]===stadiumSection),defaults=NightStadium.templateSpec(stadiumEditId);for(const [k] of section[2])stadiumDraft[k]=defaults[k];if(stadiumSection==='shape')stadiumDraft.detailShape=defaults.detailShape;stadiumSetSection(stadiumSection);refreshStadiumPreview();break;}
     case'stadium-template':{const p=NightPlayers.parks.find(p=>p.id===$('stadium-template')?.value);if(p)stadiumEditorModal(null,{...NightStadium.fromPark(p),name:p.name.slice(0,20)+' 改'});break;}
     case'stadium-duplicate':{const p=NightPlayers.parks.find(p=>p.id===b.dataset.parkId&&p.custom);if(p)stadiumEditorModal(null,{...p.customSpec,name:p.name.slice(0,20)+' コピー'});break;}
     case'stadium-save':{const park=NightStadium.upsert({id:stadiumEditId||undefined,...stadiumDraft,name:$('stadium-name').value});if(!park){toast('球場を保存できませんでした');break;}matchForecast=null;stadiumEditorModal(park.id,null,stadiumSection);toast(`球場「${park.name}」を保存しました`);break;}
     case'stadium-share':{const code=NightShare.exportPark(b.dataset.parkId);if(!code){toast('共有コードを発行できませんでした');break;}const box=$('share-park-code');if(box)box.value=code;copyText(code).then(ok=>toast(ok?'共有コードをコピーしました':'コードを発行しました（欄からコピーしてください）'));break;}
    case'stadium-share-import':{const result=NightShare.importCode($('share-park-code')?.value,undefined,'park');if(!result.ok){toast(result.error);break;}stadiumEditorModal(result.item.id);toast(`球場「${result.item.name}」を追加しました${result.renamed?'（名前が重なったため別名で追加）':''}`);break;}
    case'stadium-back':if(!returnFromEditModal())setupMatch();break;
     case'league-editor-open':if(screen!=='game')leagueEditor();break;
     case'edit-hub-open':openEditHubChild(b.dataset.editor);break;
     case'ct-save':{const c=saveCustomTeam();if(c)customTeamEditor(c.id);break;}
     case'ct-copy':{customTeamCapture();const c=NightCustomTeams.create(customTeamDraft);if(c){refreshCustomArcade();customTeamEditor(c.id);toast('新しいチームを作成しました');}else toast('これ以上作成できません');break;}
     case'ct-stadium':if(screen==='home'&&customTeamDraft){customTeamCapture();stadiumSourceTeam={id:customTeamDraft.id,player:$('ct-player')?.value};stadiumEditorModal();}break;
     case'ct-uniform':{const c=saveCustomTeam();if(c){uniformClub=c.id;uniformDraft=null;editHubChild='uniform';uniformModal();}break;}
     case'ct-export':{customTeamCapture();const code=NightShare.encodeTeam(customTeamDraft,uniformOverrides[customTeamDraft.id]);if(code){$('ct-share').value=code;copyText(code).then(()=>toast('共有コードを発行しました'));}else toast('入力内容を確認してください');break;}
     case'ct-import':{const result=NightShare.importCode($('ct-share').value,undefined,'team');if(result.ok){if(result.uniforms){uniformOverrides[result.item.id]=result.uniforms;NightUniforms.save(uniformOverrides);}refreshCustomArcade();customTeamEditor(result.item.id);toast('チームを追加しました');}else toast(result.error);break;}
     case'edit-league-new':if(screen==='home'&&modalKind==='edit-leagues')leagueEditor(null,true);break;
     case'edit-league-existing':{const def=NightLeague.get(b.dataset.leagueId);if(screen==='home'&&modalKind==='edit-leagues'&&def)leagueEditor(def,true);break;}
     case'edit-league-remove':{if(screen!=='home'||modalKind!=='edit-leagues')break;const id=b.dataset.leagueId,def=NightLeague.get(id);if(!def)break;let hasSeason=league?.leagueId===id;try{hasSeason=hasSeason||NightPennantSlots.anyExists(localStorage,id);}catch{hasSeason=true;}if(hasSeason){toast('進行中のペナントがあるため削除できません');break;}if(!confirm(localize('このリーグを削除しますか？')))break;NightLeague.remove(id);delete pennantLeagues[id];if(selectedLeague===id){selectedLeague=settings.pennantLeague='cpbl';loadLeague('cpbl');save();}editLeagueList();break;}
     case'match-preset-save':{const preset=NightMatchPresets.add($('match-preset-name')?.value,NightMatchPresets.snapshot(settings,lineupConfig('match').config.pitcher));matchPresetsScreen();toast(`プリセット「${preset.name}」を保存しました`);break;}
     case'match-preset-delete':NightMatchPresets.remove(b.dataset.presetId);matchPresetsScreen();toast('プリセットを削除しました');break;
     case'close':closeModal();break;
     case'home-umpire':umpireSetup();break;
     case'variety-hub':varietySetup();break;
     case'variety-cpu':varietyPrefs.local=false;saveVarietyPrefs();varietySetup('match');break;
     case'variety-local':varietyPrefs.local=true;saveVarietyPrefs();varietySetup('match');break;
     case'variety-rules':varietySetup('rules');break;
     case'variety-deck':varietyDeckSide=1;varietySetup('deck');break;
     case'variety-catalog':varietySetup('catalog');break;
     case'variety-select-mode':varietyPrefs.config.mode='select';varietyPrefs.preset='custom';saveVarietyPrefs();varietySetup('deck');break;
     case'variety-start':startVariety();break;
     case'variety-resume':resumeVariety();break;
     case'variety-online':saveVarietyPrefs();derbyOnlineIntent='variety';onlineModal();break;
     case'variety-cup':saveVarietyPrefs();customTourneyHub(false,true);break;
     case'board-setup':boardSetup();break;
     case'board-start':startBoard();break;
     case'board-resume':resumeBoard();break;
     case'board-online':derbyOnlineIntent='board';onlineModal();break;
     case'board-cup':customTourneyHub(true);break;
     case'campaign-retry':if(game?.campaign)finish(game);break;
     case'campaign-return':if(game?.campaign){const m=game.campaign.mode;home();campaigns.open(m);}break;
     case'record-room':recordRoomModal();break;
    case'bullpen-type':if(bullpenSel){bullpenSel.type=b.dataset.type;bullpenModal();}break;
    case'bullpen-throw':bullpenThrow();break;
    case'bullpen-reset':if(bullpenSel){bullpenSel.session=NightBullpen.createSession(bullpenSel.player);bullpenModal();}break;
     case'records-back':recordModal();break;
     case'totals':totalsModal();break;
   case'ct-start':customTourney={clubs:ctPicks.slice(),variety:ctVariety?NightVariety.config(varietyPrefs.config):null,rounds:[[[0,7],[3,4],[2,5],[1,6]].map(([a,b])=>({home:ctPicks[a],away:ctPicks[b],winner:null,hs:null,as:null}))],champion:null};saveCustomTourney();customTourneyModal();break;
   case'ct-play':playCustomTourney();break;
   case'ct-reset':customTourney=null;saveCustomTourney();closeModal(false);toast('トーナメントを破棄しました');break;
   case'online-host':onlineCreateRoom();break;
   case'online-join':onlineJoinRoom();break;
   case'online-rejoin':if(online?.role==='guest')onlineJoinRoom(online.code);break;
   case'online-copy-code':if(online?.code)copyText(online.code).then(ok=>toast(ok?'合言葉をコピーしました':'コピーできませんでした'));break;
   case'online-copy-link':if(online?.code)copyText(onlineInviteUrl(online.code)).then(ok=>toast(ok?'招待リンクをコピーしました':'コピーできませんでした'));break;
   case'online-share-link':if(online?.code&&typeof navigator.share==='function')navigator.share({title:'NIGHTBALL オンライン対戦',text:'オンライン対戦の招待です。合言葉: '+online.code,url:onlineInviteUrl(online.code)}).catch(()=>{});break;
   case'online-teams-open':onlineTeams(true);break;
   case'online-derby-player-open':onlineDerbyPlayerSelect();break;
   case'online-park-open':if(online?.role==='host')parkPicker(true,'online');break;
   case'online-pitchers-open':if(online?.myClub&&online.mode!=='derby'){onlineBeginEdit();matchPitchers('online');}break;
   case'online-lineup-open':if(online?.myClub&&online.mode!=='derby'){onlineBeginEdit();lineupModal('online');}break;
   case'online-lineup-done':saveLineup('online');onlineModal();break;
   case'online-options-open':onlineOptions();break;
   case'online-lobby-back':onlineModal();break;
   case'online-ready':if(online?.role==='guest'&&online.myClub&&online.session?.open&&(!online.draftEnabled||NightOnlineDraft.complete(online.draft))){online.myReady=!online.myReady;online.status=online.myReady?'準備完了。ホストの開始を待っています…':'編成を変更できます。';onlineSendClub();onlineModal();}break;
   case'online-draft-start':onlineDraftStart();break;
   case'online-start':startOnlineMatch();break;
   case'online-draft-exit':if(!confirm('ドラフト対戦を退出しますか？'))break;
   case'online-cancel':onlineCleanup();globalThis.NightCommunity?.leaveIfIdle();closeModal();break;
   case'online-exit':onlineCleanup();globalThis.NightCommunity?.leaveIfIdle();hideOnlineGuest();home();break;
   case'pen-front':if(league){NightPennantHub.open('front');leagueDashboard();}break;
   case'pen-defense':if(game?.pennantPlan?.awaiting){
    const slot=Number($('pen-field-slot')?.value),id=$('pen-field-sub')?.value;
    if(!game.replacePennantFielder(slot,id)){toast('交代できません。捕手は捕手適性のある選手を選んでください');break;}
    closeModal(false);game.paused=false;checkpoint();updateUI();
   }break;
   case'pen-command':if(game?.pennantPlan?.awaiting){closeModal(false);game.paused=false;if(!game.pennantCommand(b.dataset.call))toast('この場面では指示できません');updateUI();}break;
   case'pen-delegate':if(game?.pennantPlan?.live){closeModal(false);game.paused=false;game.delegatePennantPA();updateUI();}break;
   case'draft-step':if(league?.draftCpuPick()){saveLeague();draftModal();}break;
   case'draft-skip':if(league){league.runCpuPicks();saveLeague();draftModal();}break;
   case'draft-finish':if(league?.startNextSeason()){saveLeague();closeModal(false);leagueDashboard();toast((league.season)+'年目のシーズンが始まりました');}break;
   case'fa-finish':if(league){league.ensureFaMarket();league.faFinish();saveLeague();if(league.startNextSeason()){saveLeague();closeModal(false);leagueDashboard();toast((league.season)+'年目のシーズンが始まりました');}else draftModal();}break;
   case'allstar-play':playAllstar();break;
   case'allstar-sim':if(league?.allstarDue){const s=league.simAllstar();league.completeAllstar();saveLeague();closeModal(false);leagueDashboard();toast('オールスター: '+s.awayScore+' - '+s.homeScore);}break;
   case'allstar-back':closeModal(false);game=null;leagueDashboard();break;
   case'farm-back':closeModal(false);game=null;leagueDashboard();break;
   case'scrimmage-play':startScrimmage();break;
   case'scrimmage-back':{const src=game?.scrimmageSource||scrimmageState?.source;closeModal(false);game=null;if(src==='pennant')leagueDashboard();else home();break;}
   case'rematch-same':case'rematch-swap':if(online?.role==='host'&&online.session?.open){online.rematchSwap=b.dataset.action==='rematch-swap';online.rematchState='offered';online.session.send({t:'rematch',swap:online.rematchSwap});if(game)showFinalResult();}break;
   case'rematch-accept':if(online?.role==='guest'&&online.rematchOffer){online.session?.send({t:'rematch-yes'});online.rematchOffer=null;closeModal(false);toast('再戦を開始します…');}break;
   case'derby-rematch':if(online?.role==='host'&&online.session?.open&&online.derbyContest){online.rematchSwap=false;online.rematchState='offered';online.session.send({t:'rematch',swap:false});onlineDerbyResultModal();}break;
   case'rematch-decline':if(online?.role==='guest'){online.session?.send({t:'rematch-no'});online.rematchOffer=null;if(online.mode==='derby'&&online.derbyContest)onlineDerbyResultModal();else guestResultModal();}break;
   case'backup-export':{if(screen==='game')break;const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('nightball.'))data[k]=localStorage.getItem(k);}const blob=new Blob([JSON.stringify({app:'nightball',version:1,exportedAt:new Date().toISOString(),data})],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='nightball-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('セーブデータを書き出しました');break;}
     case'backup-import':{if(screen==='game')break;const input=document.createElement('input');input.type='file';input.accept='application/json';input.onchange=()=>{const file=input.files[0];if(!file)return;file.text().then(text=>{try{const parsed=JSON.parse(text);if(parsed?.app!=='nightball'||!parsed.data||typeof parsed.data!=='object')throw new Error('bad file');NightStadiumData.restoreBackup(parsed);toast('データを読み込みました。再読み込みします');setTimeout(()=>location.reload(),700);}catch{toast('読み込めないファイルです');}});};input.click();break;}
     case'career-dashboard':careerTab='next';careerDashboard();break;
     case'career-contract':
      if(career?.acceptOffer(Number(b.dataset.offer)))showCareerChoice('来季の契約が成立',
       NightTeams.get(career.clubId).name+' · 年俸 '+NightCareer.money(career.pay)+' · '+NightCareer.levels[career.level]);
      break;
     case'career-retire':
      if(career?.retire()){saveCareer();archiveCareer();careerTab='next';careerDashboard();}
      break;
     case'career-reset':career=null;careerLifeTab='leisure';careerDrillAim=null;careerTab='next';try{localStorage.removeItem(NightCareer.key);}catch{}careerDashboard();break;
     case'restart':if(game?.stadiumTry){pause();break;}if(game&&!saved)commit(game,true);history.replaceState({nightball:'home'},'',location.href);if(lastMode==='variety'){const wasOnline=game?.onlineGame;home();if(wasOnline){derbyOnlineIntent='variety';onlineModal();}else varietySetup();}else if(lastMode==='board'){if(game?.onlineGame){home();derbyOnlineIntent='board';onlineModal();}else{home();boardSetup();}}else if(lastMode==='derby'){home();setupDerby();}else start(lastMode);break;
     case'home':home();break;
     case'apbc-hub':apbcHub();break;
     case'apbc-single':setupAPBC();break;
     case'apbc-dashboard':apbcDashboard();break;
     case'apbc-new':apbcDraft();break;
     case'apbc-draft':apbcDraft();break;
     case'apbc-official':apbcSelection.ids=Tournament.official(apbcSelection.team);apbcSelectionModal();break;
     case'apbc-selection':apbcSelection={team:apbcDraftTeam,ids:apbcDraftRosters[apbcDraftTeam].slice(),kind:'bats',clubFilter:'all'};apbcSelectionModal();break;
     case'apbc-selection-done':if(Tournament.rosterStatus(apbcSelection.team,apbcSelection.ids).valid){apbcDraftRosters[apbcSelection.team]=apbcSelection.ids;apbcDraft();}break;
     case'apbc-create':if(Tournament.rosterStatus(apbcDraftTeam,apbcDraftRosters[apbcDraftTeam]).valid){game=null;tournament=new Tournament(apbcDraftTeam,apbcDraftInnings,apbcDraftRosters[apbcDraftTeam]);saveTournament();apbcDashboard();}break;
     case'world-batting-only':
      if(canSwitchWorldBatting(game)){
       const activity=world.liveOptions('self')?.career;
       if(!activity)break;
       closeModal(false);queuedBench=false;game.paused=false;
       if(game.switchWorldBatting(activity)){
        if(game?.pendingWorldBatting)toast('現在のプレー後に自分の打席だけに切り替えます');
        if(game)updateUI();
       }
      }
      break;
     case'world-finish-auto':
      if(canSimulateWorldRemainder(game)){
       closeModal(false);resetCareerOverlay();game.paused=false;game.advanceCareer(true);
      }
      break;
     case'fast-forward':
      if(game&&game.isFixture&&!game.onlineGame){closeModal(false);game.paused=false;
       const waiting=game.pennantPlan?.awaiting;game.stopPennantPlan?.();game.fastForward=true;game.autoBatting=true;game.autoDefense=true;if(waiting&&!game.defending)game.prepareCpuPitch();toast('自動で高速進行中。ポーズから操作に戻れます');updateUI();}
      break;
     case'auto-off':
      if(game&&!game.onlineGame&&!game.umpireMode){game.stopPennantPlan?.();game.fastForward=false;game.spectate=false;game.autoBatting=false;game.autoDefense=false;closeModal(false);game.paused=false;toast('手動操作に戻りました');updateUI();}
      break;
     case'spectate-start':
      if(screen!=='home'||modalKind!=='setup')break;
      pendingSpectate=true;saveLineup('match');start('match');
      break;
     case'umpire-start':
     case'umpire-restart':
      pendingUmpire=true;start('match');
      break;
     case'leave':if(game?.stadiumTry){leaveStadiumTrial();break;}if(game?.campaign){const m=game.campaign.mode;home();campaigns.open(m);}else if(game?.worldFixture){checkpoint();worldDashboard();}else if(game?.career){checkpoint();careerDashboard();}else if(game?.apbcFixtureId){checkpoint();game.paused=true;apbcDashboard();}else if(game?.mode==='pennant'){checkpoint();game.paused=true;leagueDashboard();}else if(['practice','pitching'].includes(game?.mode)){closeModal(false);game.paused=false;game.finish();}else home();break;
     case'home-notices':homeNoticesModal();break;
     case'release-archive':releaseHistory();break;
     case'howto':howto();break;
     case'start-match':start('match');break;
     case'match-teams':setupMatchTeams();break;
     case'match-team-next':setupMatch();break;
     case'ui-park-open':parkPicker(true);break;
     case'ui-pitcher-open':matchPitchers();break;
     case'ui-options-open':matchOptions();break;
     case'match-presentation':matchPresentationSettings();break;
     case'ui-presets-open':matchPresetsScreen();break;
     case'ui-resume-match':if(modalKind==='setup'&&screen==='home')resumeGame();break;
     case'ui-match-roster':pregameRoster=true;rosterModal(null,'home');break;
     case'ui-park-back':setupMatch();break;
     case'ui-match-start':if(screen!=='home'||modalKind!=='setup')break;saveLineup('match');start('match');break;
     case'match-scout':scoutingModal(settings.matchOpponent,true);break;
     case'uniform-editor':if(screen!=='game')uniformModal();break;
     case'uniform-save':{if(!uniformDraft)break;const old=uniformOverrides[uniformClub]||{};uniformOverrides[uniformClub]={...old,home:NightUniforms.cleanKit(uniformDraft.home),away:NightUniforms.cleanKit(uniformDraft.away)};NightUniforms.save(uniformOverrides);applyUniforms();toast('ユニフォームを反映しました');uniformModal();break;}
     case'uniform-reset-side':{const club=allClubs().find(c=>c.id===uniformClub);if(club&&uniformDraft)uniformDraft[uniformSide]=NightUniforms.defaultKit(club,uniformSide);uniformModal();break;}
     case'uniform-reset':{delete uniformOverrides[uniformClub];NightUniforms.save(uniformOverrides);applyUniforms();uniformDraft=null;toast('初期ユニフォームに戻しました');uniformModal();break;}
     case'match-lineup':lineupModal('match');break;
     case'ui-lineup-done':saveLineup('match');setupMatch();break;
     case'lineup-play':saveLineup(lineupContext);if(lineupContext==='league')playLeague(true);else start(lineupContext.startsWith('apbc')?lineupContext:'match');break;
     case'lineup-back':saveLineup(lineupContext);if(returnFromEditModal())break;if(lineupContext==='league'||lineupContext==='edit')closeModal(false);else if(lineupContext==='apbc-cup')apbcDashboard();else if(lineupContext==='apbc')setupAPBC();else setupMatch();break;
     case'edit-lineup':lineupModal(matchContext==='apbc'?'apbc':'edit');break;
     case'editor-done':saveLineup(lineupContext);closeModal();break;
     case'derby-add-entrant':{const clubId=$('derby-pick-club')?.value,playerId=$('derby-pick-player')?.value;if(clubId&&playerId&&derbyPicks().length<7&&!derbyPicks().some(e=>e.clubId===clubId&&e.playerId===playerId)){settings.derbyEntrants=[...derbyPicks(),{clubId,playerId}];save();setupDerby();}break;}
     case'derby-player-open':derbyPlayerSelect();break;
     case'derby-menu-back':setupDerby();break;
     case'festival-open':settings.derbyMode='festival';save();setupFestival();break;
     case'festival-back':settings.derbyMode='tournament';save();setupDerby();break;
     case'festival-online':derbyOnlineIntent='festival';onlineModal();break;
     case'derby-online':derbyOnlineIntent=true;onlineModal();break;
     case'derby-watch':startDerbyWatch();break;
     case'start-derby':save();start('derby');break;
     case'derby-draw-skip':if(game?.derby&&modalKind==='derby-draw')derbyRoundPreview(game);break;
     case'ta-start':save();pendingTimeAttack=true;start('match');break;
     case'ta-restart':save();pendingTimeAttack=true;start('match');break;
     case'timeattack':setupTimeAttack();break;
     case'survival':survivalSetup();break;
     case'survival-new':startSurvivalRun();break;
     case'survival-next':save();pendingSurvival=true;start('match');break;
     case'draft':draftSetup();break;
     case'conquest':conquestSetup();break;
     case'conquest-reset':if(conquestUser&&window.confirm(localize('この球団の全球団制覇の進行をリセットしますか？'))){NightConquest.clearProgress(conquestUser);toast('進行をリセットしました');conquestSetup();}break;
     case'draft-start':startDraftBattle();break;
     case'draft-auto':if(draftState){NightDraftBattle.autoComplete(draftState);draftRender();}break;
     case'draft-finish':if(draftState&&NightDraftBattle.isComplete(draftState)){pendingDraft=true;save();start('match');}break;
     case'draft-quit':draftState=null;pendingDraft=false;closeModal(false);break;
     case'derby-next':if(game?.continueDerby()){derbyRoundPreview(game);sound('tap');}break;
     case'roster':rosterModal(null,game?.userSide||'home');break;
     case'bench':requestBench();break;
     case'settings':settingsModal();break;
     case'music-settings':
      musicMenu(world&&(game?.worldFixture||screen==='career'&&worldActive)?'world-career':
       career&&(game?.career||screen==='career')?'career':null);
      break;
     case'music-stop':ballparkMusic.stop('preview');break;
     case'music-back':if(returnFromEditModal())break;if(musicSelection.fromCareer&&screen==='career')closeModal(false);else if(screen==='home')editHubModal();else closeModal(false);break;
     case'history':historyModal();break;
     case'tactics':tacticsModal();break;
     case'practice-options':practiceModal();break;
     case'box-score':boxModal();break;
     case'apply-practice':applyTraining();break;
     case'running-demo':applyTraining(true);break;
     case'field-challenges':challengeMenu();break;
     case'dome-scenes':domeSceneMenu();break;
     case'dome-shot':startDomeScene(b.dataset.domeScene);break;
     case'back-batting':setupTraining('practice');break;
     case'fullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('この端末ではホーム画面への追加をお試しください');}catch{toast('全画面表示を利用できません');}break;
     case'install':toast(/iPhone|iPad/.test(navigator.userAgent)?'Safariの共有 → ホーム画面に追加':'ブラウザのメニュー → ホーム画面に追加');break;
   }
 });
 $('modal-content').addEventListener('input',e=>{if(e.target.dataset?.customDiff){if(screen==='game')return;const k=e.target.dataset.customDiff;if(!['bat','pitch','field','run'].includes(k))return;settings.customDifficulty[k]=Math.max(-10,Math.min(10,Number(e.target.value)||0));globalThis.NightGameCustomDifficulty=settings.customDifficulty;const o=$('cd-'+k+'-output');if(o)o.textContent=(settings.customDifficulty[k]>0?'+':'')+settings.customDifficulty[k];save();}
  const scale=e.target.dataset.uiScale;
  if(scale){
   settings[scale]=Number(e.target.value);
   $(scale+'-output').textContent=settings[scale]+'%';
   applyHUDSizes();save();return;
  }
  const id=e.target.dataset.musicVolume;
  if(!id)return;
  settings.music[id]=Number(e.target.value);$('music-'+id+'-value').textContent=e.target.value+'%';save();
 });
 $('modal-content').addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='game-language'){
   settings.language=setLanguage(t.value);
   save();
  }
  else if(t.id==='pack-supporters-enabled'){settings.music.supporters=t.value==='on';ballparkMusic.stop('preview');save();drawMusicMenu(t.id);}
  else if(t.id==='music-club'){musicSelection.club=t.value;musicSelection.person='';ballparkMusic.stop('preview');drawMusicMenu(t.id);}
  else if(t.id==='music-person'){musicSelection.person=t.value;ballparkMusic.stop('preview');drawMusicMenu(t.id);}
  else if(t.dataset.songSlot){setSongChoice(musicTarget().key,t.dataset.songSlot,t.value);ballparkMusic.stop('preview');drawMusicMenu(t.id);}
  else if(t.dataset.musicUpload&&t.files[0])importSong(t.dataset.musicUpload,t.files[0]);
 });
 $('modal-content').addEventListener('input',e=>{if(e.target.dataset.kitField&&uniformDraft){const f=e.target.dataset.kitField;const v=e.target.type==='checkbox'?e.target.checked:e.target.value;const clean=NightUniforms.cleanKit({[f]:v});if(Object.hasOwn(clean,f)){uniformDraft[uniformSide]={...uniformDraft[uniformSide],[f]:clean[f]};refreshUniformPreview();}return;}if(e.target.id==='uniform-angle'){uniformAngle=Number(e.target.value);refreshUniformPreview();return;}if(e.target.id==='dj-volume'){settings.stadiumDJVolume=Number(e.target.value);$('dj-volume-output').textContent=e.target.value+'%';save();}if(e.target.id==='character-volume'){settings.characterVoiceVolume=Number(e.target.value);$('character-volume-output').textContent=e.target.value+'%';save();}if(e.target.id==='sound-volume'||e.target.id==='crowd-volume'){const master=e.target.id==='sound-volume';settings[master?'soundVolume':'crowdVolume']=Number(e.target.value);$(master?'sound-volume-output':'crowd-volume-output').textContent=e.target.value+'%';save();}if(e.target.id==='pitch-cursor-lift'){settings.pitchCursorLift=Number(e.target.value);$('pitch-lift-output').textContent=settings.pitchCursorLift+'px';save();$('pitch-thumb-preview-wrap').innerHTML=thumbPreview(true);}if(e.target.id==='pitch-cursor-shift'){settings.pitchCursorShift=Number(e.target.value);$('pitch-shift-output').textContent=settings.pitchCursorShift+'px';save();$('pitch-thumb-preview-wrap').innerHTML=thumbPreview(true);}if(e.target.id==='cursor-lift'){settings.cursorLift=Number(e.target.value);$('lift-output').textContent=settings.cursorLift+'px';save();$('thumb-preview-wrap').innerHTML=thumbPreview();}if(e.target.id==='cursor-shift'){settings.cursorShift=Number(e.target.value);$('shift-output').textContent=settings.cursorShift+'px';save();$('thumb-preview-wrap').innerHTML=thumbPreview();}});
 $('modal-content').addEventListener('change',e=>{
  if(e.target.id==='training-club'){
   trainingSelection.club=e.target.value;
   trainingSelection.player=null;
   trainingSelection.pitch=$('practice-pitch')?.value;
   trainingModal();
   $('training-club').focus({preventScroll:true});
  }
  if(e.target.id==='training-player')trainingSelection.player=e.target.value;
 });
 $('modal-content').addEventListener('change',e=>{
  if(!bullpenSel)return;
  if(e.target.id==='bullpen-club'){bullpenSel.club=e.target.value;bullpenSel.player=null;bullpenSel.session=NightBullpen.createSession(null);bullpenModal();$('bullpen-club')?.focus({preventScroll:true});}
  if(e.target.id==='bullpen-player'){bullpenSel.player=e.target.value;bullpenSel.session=NightBullpen.createSession(e.target.value);settings.bullpenClub=bullpenSel.club;settings.bullpenPlayer=e.target.value;save();bullpenModal();}
 });
 $('modal-content').addEventListener('click',e=>{
  const svg=e.target.closest('#bullpen-zone');if(!svg||!bullpenSel)return;
  const r=svg.getBoundingClientRect();if(!r.width||!r.height)return;
  const clampAim=v=>Math.max(-1.6,Math.min(1.6,v));
  bullpenSel.aim={x:clampAim(((e.clientX-r.left)/r.width*220-110)/56),y:clampAim(((e.clientY-r.top)/r.height*190-95)/56)};
  bullpenModal();
 });
 $('modal-content').addEventListener('change',e=>{
  if(e.target.id==='uniform-club-select'){uniformClub=e.target.value;uniformDraft=null;uniformModal();return;}
  if(e.target.id==='game-lighting'){
   if(screen==='game')return;
   settings.gameLighting=gameLightingMode(e.target.value);
   save();
  }
 });
 $('modal-content').addEventListener('change',e=>{if(e.target.id==='apbc-club-filter'){apbcSelection.clubFilter=e.target.value;apbcSelectionModal();$('apbc-club-filter').focus({preventScroll:true});return;}if(e.target.id==='editor-club'){settings.matchTeam=e.target.value;if(settings.matchOpponent===settings.matchTeam)settings.matchOpponent=NightTeams.matchTeams.find(c=>c.id!==settings.matchTeam).id;editorSelection=null;editorDetail=null;editorInspection=null;save();lineupModal('edit');return;}if(e.target.dataset.editorPosition){editorSelection=null;editorInspection=null;const {club,config}=lineupConfig(lineupContext);NightSquad.position(club,config,e.target.dataset.editorPosition,e.target.value);saveLineup(lineupContext);lineupModal(lineupContext,e.target.dataset.editorPosition,$('modal-content').scrollTop);return;}if(e.target.id==='lineup-replace-target'){pregameTarget=e.target.value;}if(e.target.dataset.lineupPosition){const {config}=lineupConfig(lineupContext),id=e.target.dataset.lineupPosition,previous=positionOptions.find(pos=>config.fielding[pos]===id),other=config.fielding[e.target.value];config.fielding[previous]=other;config.fielding[e.target.value]=id;lineupModal(lineupContext,id,$('modal-content').scrollTop);}if(e.target.dataset.benchPosition){if(game.mirror){onlineRequestSub({kind:'defense',id:e.target.dataset.benchPosition,pos:e.target.value});}else{game.swapFieldPosition(e.target.dataset.benchPosition,e.target.value);checkpoint();benchModal('defense');}}if(e.target.id==='derby-pick-club'){settings.derbyPickClub=e.target.value;setupDerby();return;}if(e.target.id==='online-derby-batter'){if(online){online.myDerbyBatter=e.target.value;online.myReady=false;onlineSendClub();onlineModal();}return;}if(e.target.id==='derby-park'){settings.derbyPark=e.target.value;save();setupDerby();return;}if(e.target.id==='derby-club'){settings.derbyClub=e.target.value;settings.derbyBatter=null;settings.derbyEntrants=[];save();derbyPlayerSelect();return;}if(e.target.id==='park-select'){settings.park=e.target.value;save();$('match-park-dimensions').innerHTML=parkDimensions(NightPlayers.parks.find(p=>p.id===settings.park));const wf=document.querySelector('[data-weather-forecast]');if(wf)wf.outerHTML=weatherForecastHTML(ensureMatchForecast());}if(e.target.id==='starter-select'){lineupConfig('match').config.pitcher=Number(e.target.value);saveLineup('match');}if(e.target.id==='match-team'){settings.matchTeam=e.target.value;if(settings.matchOpponent===settings.matchTeam)settings.matchOpponent=NightTeams.all.find(c=>c.id!==settings.matchTeam).id;settings.park=NightTeams.get(settings.matchUserHome?settings.matchTeam:settings.matchOpponent).park;lineupConfig('match');save();setupMatchTeams();}if(e.target.id==='match-opponent'){settings.matchOpponent=e.target.value;save();setupMatchTeams();}});
 $('modal-content').addEventListener('input',e=>{if(e.target.id==='ui-directory-search'){directoryQuery=e.target.value;refreshDirectoryRows();}});
 $('modal-content').addEventListener('change',e=>{if(e.target.id==='ui-directory-sort'){directorySort=e.target.value;refreshDirectoryRows();}if(e.target.id==='nb26-filter'){scoutFilter=e.target.value;refreshDirectoryRows();}});
 // One pointer-based drag system for mouse, pen and touch. Handles capture
 // the pointer; the rest of each card remains available for tap and scrolling.
 let editorDrag=null;
 const editorContent=$('modal-content');
 function clearEditorTouch(){
  const d=editorDrag;if(!d)return;editorDrag=null;
  cancelAnimationFrame(d.raf);
  d.ghost?.remove();d.target?.classList.remove('ui-drop-target');
  d.row.classList.remove('ui-drag-source');
 }
 function editorDropAt(x,y,d){
  if(d.kind){
   const el=document.elementFromPoint(x,y),row=el?.closest('.relief-row'),target=row?.querySelector('[data-relief-id]');
   const {club,config}=lineupConfig(d.kind),valid=target&&pitcherExchangeAllowed(reliefPregameState(d.kind,club,config),d.player,target.dataset.reliefId)?row:null;
   if(d.target!==valid){d.target?.classList.remove('ui-drop-target');d.target=valid;valid?.classList.add('ui-drop-target');}
   return el?.closest('[data-relief-column]');
  }
  const el=document.elementFromPoint(x,y);
  const list=el?.closest('.squad-list')||[...editorContent.querySelectorAll('.squad-list')].find(l=>{const r=l.getBoundingClientRect();return x>=r.left-8&&x<=r.right+8&&y>=r.top-20&&y<=r.bottom+20;});
  let row=el?.closest('.squad-starter-row,.ui-bench-row');
  if(!row&&list){
   const rows=[...list.querySelectorAll('.squad-starter-row,.ui-bench-row')];
   row=rows.find(row=>{const r=row.getBoundingClientRect();return y>=r.top-3&&y<=r.bottom+3;});
  }
  const target=row?.querySelector('[data-editor-player]');
  const valid=target&&target!==d.source&&(row.classList.contains('squad-starter-row')||d.row.classList.contains('squad-starter-row'))?row:null;
  if(d.target!==valid){d.target?.classList.remove('ui-drop-target');d.target=valid;valid?.classList.add('ui-drop-target');}
  return list;
 }
 function editorDragFrame(){
  const d=editorDrag;if(!d)return;
  if((d.kind?!['lineup','match-pitchers','online-pitchers'].includes(modalKind):modalKind!=='lineup')||!d.row.isConnected){clearEditorTouch();return;}
  if(d.active){
   d.ghost.style.transform='translate3d('+Math.max(4,Math.min(innerWidth-d.width-4,d.x-d.width*.5))+'px,'+Math.max(4,d.y-d.height-13)+'px,0)';
   const list=editorDropAt(d.x,d.y,d),outer=editorContent.querySelector('.pf-body')||editorContent;
   const scrollNear=(el)=>{if(!el)return false;const r=el.getBoundingClientRect(),edge=42,top=d.y-r.top,bottom=r.bottom-d.y;
    if(d.x<r.left-20||d.x>r.right+20)return false;
    const delta=top<edge?-Math.min(17,(edge-top)*.32):bottom<edge?Math.min(17,(edge-bottom)*.32):0;
    const before=el.scrollTop;if(delta)el.scrollTop+=delta;return before!==el.scrollTop;};
   if(!scrollNear(list))scrollNear(outer);
   editorDropAt(d.x,d.y,d);
  }
  d.raf=requestAnimationFrame(editorDragFrame);
 }
 editorContent.addEventListener('pointerdown',e=>{
  const handle=e.target.closest('[data-editor-handle],[data-relief-handle]');
  const card=e.pointerType==='mouse'?e.target.closest('[data-editor-player],[data-relief-id]'):null;
  if((!handle&&!card)||!['lineup','match-pitchers','online-pitchers'].includes(modalKind)||!e.isPrimary||e.button!==0)return;
  const row=(handle||card).closest('.squad-starter-row,.ui-bench-row,.relief-row'),source=row?.querySelector('[data-editor-player],[data-relief-id]');
  if(!source)return;
  clearEditorTouch();
  // Keep ordinary mouse clicks intact; touch handles own their gesture.
  if(handle)e.preventDefault();
  const capture=handle||source;capture.setPointerCapture(e.pointerId);
  const rect=source.getBoundingClientRect();
  editorDrag={id:e.pointerId,player:source.dataset.editorPlayer||source.dataset.reliefId,kind:source.dataset.reliefKind||null,source,row,capture,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,width:Math.min(190,Math.max(110,rect.width)),height:rect.height,active:false,target:null,raf:0};
 });
 editorContent.addEventListener('pointermove',e=>{
  const d=editorDrag;if(!d||d.id!==e.pointerId)return;
  d.x=e.clientX;d.y=e.clientY;
  if(!d.active&&Math.hypot(d.x-d.startX,d.y-d.startY)>=5){
   d.active=true;const ghost=d.source.cloneNode(true);ghost.removeAttribute('id');ghost.removeAttribute('data-editor-player');ghost.removeAttribute('data-relief-id');ghost.classList.add('ui-editor-ghost');ghost.style.width=d.width+'px';ghost.style.height=d.height+'px';ghost.setAttribute('aria-hidden','true');document.body.append(ghost);d.ghost=ghost;d.row.classList.add('ui-drag-source');editorDragFrame();
  }
  if(d.active)e.preventDefault();
 },{passive:false});
 let editorSuppressClickUntil=0;
 editorContent.addEventListener('click',e=>{if(performance.now()<editorSuppressClickUntil&&e.target.closest('[data-editor-player],[data-editor-handle],[data-relief-id],[data-relief-handle]')){e.stopImmediatePropagation();e.preventDefault();}},true);
 editorContent.addEventListener('pointerup',e=>{
  const d=editorDrag;if(!d||d.id!==e.pointerId)return;
  if(d.active){editorDropAt(e.clientX,e.clientY,d);editorSuppressClickUntil=performance.now()+300;}
  const hit=d.target?.querySelector('[data-editor-player],[data-relief-id]'),target=hit?.dataset.editorPlayer||hit?.dataset.reliefId,from=d.player,active=d.active,kind=d.kind;
  clearEditorTouch();
  if(!active||!target||target===from)return;
  if(kind){pitcherExchange(kind,from,target);return;}
  if(modalKind!=='lineup')return;
  const {club,config}=lineupConfig(lineupContext);
  if(NightSquad.swap(club,config,from,target)){editorSelection=null;editorInspection=null;reliefSelection=null;saveLineup(lineupContext);sound('tap');lineupModal(lineupContext,target,editorContent.scrollTop);}
 });
 editorContent.addEventListener('pointercancel',clearEditorTouch);
 editorContent.addEventListener('lostpointercapture',clearEditorTouch);
 window.addEventListener('blur',clearEditorTouch);

 window.addEventListener('pagehide',checkpoint);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){prevFrame=windowMs=windowFrames=0;meter.hidden=true;}if(document.hidden&&screen==='game'&&game&&!['ended','career-pregame'].includes(game.phase)&&$('modal').hidden)pause();});
 // v174: one sacrificial home entry, pushed once at startup, so the first
// Back at the root — or with a modal open over home — is absorbed by the
// app's popstate handling instead of leaving it; a further Back still
// exits, as the platform expects.
try{history.pushState({nightball:'home'},'',location.href);}catch{}
window.addEventListener('popstate',()=>{if($('home-mode-drawer').open){closeHomeModeDrawer();return;}if(screen==='game'&&game?.phase!=='ended'){try{history.pushState({nightball:'game'},'',location.href);}catch{}if(game?.phase==='career-pregame'){navPop=true;careerDashboard();navPop=false;return;}try{pause();}catch{if(game){try{game.paused=true;modal(`${modalTitle('TIME OUT','ひと休み。',false)}<p class="modal-note">戻る操作がありました。試合を中断してホームに戻りますか？</p><button class="primary-button" data-action="close">試合に戻る</button><button class="secondary-button danger-button" data-action="leave">${game.campaign?'保存してホームへ':game.career||game.worldFixture?'保存してキャリアへ':game.apbcFixtureId?'保存して大会へ':game.mode==='pennant'?'保存してペナントへ':['practice','pitching'].includes(game.mode)?'練習を終えて結果を見る':'中断してホームへ'}</button>`,'pause');}catch{}}}}else if(screen==='game'&&game?.worldFixture){navPop=true;worldDashboard();navPop=false;}else if(screen==='game'&&game?.career){navPop=true;careerDashboard();navPop=false;}else if(screen==='game')home();else backToPreviousScreen();});
 document.addEventListener('pointerdown',unlockAudio,{once:true});
 $('settings').innerHTML=svg('settings');$('pause').innerHTML=svg('pause');$('swing-icon').innerHTML=svg('bat');
 save();history.replaceState({nightball:'home'},'',location.href);
 function updateCoach(g){
  const p=g.pitch,u=p?.progress||0;
  if(!g.defending&&g.phase==='pitch'&&u>=.92&&u<=1.09&&!p.timingCue){p.timingCue=true;if(settings.timingSound){sound('timing');vibrate(12);}}
 }
 let last=performance.now();
 // v126: a throwing update() used to abort every frame before render,
 // leaving the previous match frozen on the canvas with dead input.
 // Route back to the owning dashboard instead, with the error visible.
 function handleGameError(g,error){
  console.error('Game update failed',error);
  if(g?.stadiumTry&&game===g){leaveStadiumTrial('試遊を中断しました');return;}
  if(game!==g)return;
  game=null;onEvent('clear');
  if(g.worldFixture)worldDashboard();
  else if(g.career)careerDashboard();
  else home();
  toast('試合の処理でエラーが発生しました');
 }
 // Lightweight independent rain depths, wind and ground splashes.
 var rainState,rainAudio,rainSeed=0x3411beef;
 const rainRandom=()=>{rainSeed=(Math.imul(rainSeed,1664525)+1013904223)>>>0;return rainSeed/4294967296;};
 function rainFrame(g,now){
  const el=$('rain-overlay'),level=g?.park?.roofProfile?0:NightGame.rainLevel(g),sprite=renderer.matchRainSprite;
  if(!level||screen!=='game'||document.hidden){if(el)el.hidden=true;rainState=null;return;}
  el.hidden=false;const ctx=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight;if(!ctx||!w||!h)return;
  const dpr=Math.min(1.5,devicePixelRatio||1),rw=Math.round(w*dpr),rh=Math.round(h*dpr);
  if(!rainState||rainState.w!==w||rainState.h!==h){el.width=rw;el.height=rh;rainState={w,h,last:now,drops:Array.from({length:130},()=>({x:rainRandom()*w,y:rainRandom()*h,z:.2+rainRandom()*.8,phase:rainRandom()}))};}
  const rs=rainState,dt=Math.min(.055,Math.max(0,(now-rs.last)/1000));rs.last=now;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  ctx.fillStyle='rgba(22,33,48,'+(.018+level*.018)+')';ctx.fillRect(0,0,w,h);
  const wind=g.windVector?.()??0,dx=typeof wind==='number'?wind:wind.x;
  const slant=.08+Math.max(-.4,Math.min(.4,(dx||0)*.045)),count=Math.min(rs.drops.length,Math.round((22+level*35)*((renderer.frameAvg||netFrameMs||0)>31?.58:1)));
  for(let i=0;i<count;i++){const p=rs.drops[i],speed=(350+570*p.z)*(1+level*.14);p.y+=speed*dt;p.x+=speed*slant*dt;if(p.y>h+30||p.x<-35||p.x>w+35){p.y=-rainRandom()*h*.5;p.x=rainRandom()*w;}
   const len=5+21*p.z;
   if(sprite&&!settings.reduceMotion){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-Math.atan(slant));ctx.globalAlpha=.12+p.z*.26;ctx.drawImage(sprite,0,128,128,128,-3,-len,6,len);
    const t=(now*.0012+p.phase)%1;ctx.restore();
    if(i<level*8&&t<.23){const x=((i*91.7)%w),y=h*(.66+((i*.137)% .30));ctx.globalAlpha=.28*(1-t/.23);ctx.drawImage(sprite,128,128,128,128,x-3-t*10,y-3,6+t*20,5);ctx.globalAlpha=1;}
    continue;
   }
   ctx.strokeStyle='rgba(200,225,245,'+(.07+p.z*.22)+')';ctx.lineWidth=.45+p.z*.8;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-len*slant,p.y-len);ctx.stroke();
   const t=(now*.0012+p.phase)%1;if(i<level*8&&t<.23){const x=((i*91.7)%w),y=h*(.66+((i*.137)% .30));ctx.strokeStyle='rgba(205,230,246,'+(.19*(1-t/.23))+')';ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(x,y,1+t*10,.55+t*3,0,0,Math.PI*2);ctx.stroke();}
  }
 }
 function syncRainAudio(g,enabled){
  const level=enabled?NightGame.rainLevel(g):0,c=stadiumAudio.context;
  if(!level||!c||c.state!=='running'){if(rainAudio){try{rainAudio.source.stop();rainAudio.source.disconnect();rainAudio.filter.disconnect();rainAudio.gain.disconnect();}catch{}rainAudio=null;}return;}
  if(!rainAudio){try{const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate),data=buffer.getChannelData(0);let n=0;for(let i=0;i<data.length;i++){n=.65*n+.35*(rainRandom()*2-1);data[i]=n;}const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=buffer;source.loop=true;filter.type='highpass';filter.frequency.value=750;source.connect(filter);filter.connect(gain);gain.connect(stadiumAudio.master);gain.gain.value=0;source.start();rainAudio={source,filter,gain,level:0};}catch{return;}}
  if(rainAudio.level!==level){rainAudio.level=level;rainAudio.gain.gain.setTargetAtTime(.09+level*.055,c.currentTime,.18);}
 }
 $('derby-watch-exit').onclick=()=>{if(derbyWatch)endDerbyWatch();};

 // Only count rendered play frames. Pauses, the lineup and hidden tabs
 // invalidate the interval without biasing the average for the match.
 const meter=$('fps-monitor');
 let meteredGame=null,prevFrame=0,elapsedMs=0,frames=0,windowMs=0,windowFrames=0;
 function updateMeter(now){
  if(meteredGame!==game){
   meteredGame=game;prevFrame=elapsedMs=frames=windowMs=windowFrames=0;
  }
  if(!prevFrame){prevFrame=now;return;}
  const ms=now-prevFrame;prevFrame=now;
  if(ms<=0)return;
  frames++;windowFrames++;elapsedMs+=ms;windowMs+=ms;
  if(windowMs<500)return;
  const stats=renderer.getRenderStats?.(),quality={low:'L',standard:'S',high:'H',ultra:'U'};
  const fps=Math.round(windowFrames*1000/windowMs),avg=Math.round(frames*1000/elapsedMs);
  const tris=stats?Math.round(stats.triangles/1000)+'k':'—';
  meter.textContent=fps+' FPS  AVG '+avg+'  '+(quality[stats?.quality]||'–')+' ×'+(stats?.ratio||1).toFixed(2)+'\n△ '+tris+'   観客 '+(stats?.audience??'—');
  meter.hidden=false;windowFrames=windowMs=0;
 }
 function frame(now){
  if(prevFrame&&(!settings.fpsMonitor||screen!=='game'||!game||game.startBlocked||game.paused||document.hidden||!$('modal').hidden||!['aim','windup','pitch','miss','field','result'].includes(game.phase))){
   prevFrame=windowFrames=windowMs=0;meter.hidden=true;
  }
  if(screen!=='game')globalThis.NightPerformance?.frame(now,modalKind||screen);
  requestAnimationFrame(frame);
  rainFrame(screen==='game'?game:null,now);
  if(screen==='game'&&game&&!game.startBlocked)djTick(game);else stopDJ();
  syncAudio();
  const dt=now-last;last=now;
  if(lineupPreviewState){tickLineupPreview(now);return;}
  if(screen==='game'&&game){
   if(game.startBlocked){tickPreparation(now);globalThis.NightPerformance?.frame(now,'match-preparation');return;}
   if(['ended','change','abs-review'].includes(game.phase))globalThis.NightPerformance?.frame(now,globalThis.NightPerformance.phase(game),renderer.getRenderStats?.());
   if(game.derbyVictory){
    const v=game.derbyVictory;if(!document.hidden)v.elapsed+=Math.min(100,dt);
    if(v.elapsed>=v.duration){finishDerbyVictory(game);return;}
    renderer.render(game,game.time+v.elapsed);return;
   }
   if(derbyWatch){const cpu=derbyWatchFrame(document.hidden?0:dt);if(cpu){renderDerbyIntro(cpu);renderer.render(cpu,cpu.time);}return;}
   if(game.onlineDerby)updateNetMeter(now,dt);
    if(game.onlineDerby&&!onlineDerbyMyTurn()&&online?.derbySpectator&&!online.ended){const view=online.derbySpectator;if(!document.hidden)renderer.adaptOnlineQuality?.(dt,true);renderDerbyIntro(view);renderer.render(view,view.time);updateDerbyClock(game);return;}
   updatePlaySkip();
   if(onlineMatchActive()){onlineHeartbeat();if(online.role==='host')onlineSyncTick();if(online.sync.lock||online.sync.disconnected||online.sync.recovering)game.paused=true;onlineReplayTick(now);}
   updateNetMeter(now,dt);
   if(renderFieldBreak(now))return;
   if(review.playback){
    if(onlineMatchActive())onlineTick(game);
    const state=review.frame(document.hidden?0:dt,now);
    if(state){renderer.render(state.game,state.time);globalThis.NightPerformance?.frame(now,'replay',renderer.getRenderStats?.());const ro=hitReadout(state.game.hit);if(ro){$('hit-readout').textContent=ro+(state.game.hit?.distance?' · '+Math.round(state.game.hit.distance)+'m':'');$('play-tools').hidden=false;}}
    else stopReplay(true,true);
   }else{
    const activeDt=document.hidden?0:dt;
    if(!game.paused)tickPlayFeedback(activeDt);
    const hold=!!reserved||playFeedback.scoreTime>0||playFeedback.callTime>0||playFeedback.resultTime>0;
    const current=game;
    const inputFrame=globalThis.NightInputTiming?.begin(current,now-activeDt,now,{blocked:document.hidden||!$('modal').hidden||onlineInputBlocked(),epoch:online?.sync?.epoch});
    review.capturePitch?.(current);
    try{
     if(!current.mirror&&!current.paused&&$('modal').hidden&&!onlineInputBlocked()&&
      !(current.phase==='result'&&playFeedback.callTime>0&&$('umpire-call').dataset.catch==='true'))current.maybeBroadcastCut();
     if(current.mirror)current.mirrorTick(activeDt);
     else if(current.pennantPlan&&current.fastForward&&!hold&&!playFeedback.pendingReplay&&!current.paused&&!current.startBlocked&&$('modal').hidden){
      // Use the live engine, not simulate(f). Budget a short burst per frame
      // and stop before taking even one CPU input on the selected PA.
      const until=performance.now()+4;
      for(let i=0;i<96&&current.fastForward&&screen==='game'&&current===game&&!current.paused&&
       !current.startBlocked&&!['ended','change'].includes(current.phase)&&!playFeedback.pendingReplay&&$('modal').hidden;i++){
       current.update(1000/240,false);
       if(performance.now()>=until)break;
      }
     }else current.update(activeDt,hold||(!current.stadiumTry&&playFeedback.pendingReplay));
     if(current.pennantPlan?.awaiting&&current===game&&screen==='game'&&$('modal').hidden&&!current.startBlocked){
      modal(modalTitle('','監督の采配',false)+NightPennantHub.coach(current),'pen-coach');
     }
    }catch(error){globalThis.NightInputTiming?.reset(current,'update-error');handleGameError(current,error);return;}
    globalThis.NightInputTiming?.end(current,inputFrame);
    review.capturePitch?.(current);review.captureOutcome?.(current);
    if(screen!=='game'||game!==current)return;
    if(game.stadiumTry&&stadiumTrial&&!stadiumTrial.done){
     const complete=(game.box[stadiumTrial.batter]?.pa||0)>stadiumTrial.startPA;
     if(complete&&game.phase!=='field'&&game.phase!=='cinematic'){
      stadiumTrialResult(game);
     }
    }
    renderMatchIntro(game);renderLiveCut(game);renderDerbyIntro(game);
    if(onlineMatchActive()&&online.role==='host')onlineSyncTick();
    if(game.variety)varietyRender(game);
    const rb=$('react');if(rb)rb.hidden=!game?.onlineGame;onlineTick(game);updateScoringChip(game);
    try{updatePlayCallUI(game);}catch{}
    try{updateUmpireUI(game);}catch{}
    if(game.phase==='field'&&!review.playback){updatePlayTools();if(!game.realBoard){const status=NightMatchQuality.fieldStatus(game);if(status&&$('pitch-status').textContent!==status)$('pitch-status').textContent=status;}}
    if((game.fastForward||game.spectate)&&game.phase==='change'&&$('modal').hidden)continueHalf();
    if(game.phase==='field'&&(game.isFixture||game.career||game.challenge))updateScoreCube($('scoreboard'),game);
    if(!game.stadiumTry&&!onlineMatchActive()&&playFeedback.pendingReplay&&!game.fastForward&&!game.spectate&&!game.paused&&(game.phase==='result'||(game.mirror&&['intro','change'].includes(game.phase)))&&
     !playFeedback.scoreTime&&!playFeedback.callTime&&!playFeedback.resultTime&&$('modal').hidden){
     playFeedback.pendingReplay=false;launchReplay();
    }
    if(game.phase==='field'&&!game.derby)review.capture(game);
    if(game.mirror&&!onlineMatchActive()&&(game.phase==='field'||game.phase==='result')){try{review.capture(game);if(game.phase==='result'&&game.field?.resolved&&!game.field._rf){game.field._rf=1;if(review.capture(game,true))playFeedback.pendingReplay=true;}}catch{}}
    if(game.derby){updateDerbyClock(game);if(game.onlineDerby)onlineDerbyFrame(now);}
    if(game.timeAttack)updateTimeAttackClock(game);
    if(!review.playback&&!playFeedback.pendingReplay&&!playFeedback.scoreTime&&!playFeedback.callTime&&!playFeedback.resultTime&&queuedBench&&game.substitutionWindow&&!(game.defending&&game.phase==='windup')){queuedBench=false;benchModal();updateUI();}
    if(game.phase==='ended')queuedBench=false;
    const sampleRender=!document.hidden&&!game.paused&&$('modal').hidden&&['aim','windup','pitch','miss','field','result'].includes(game.phase);
    if(game.onlineGame){if(sampleRender){renderer.adaptOnlineQuality?.(dt,true);if(!renderer.adaptOnlineQuality)renderer.adaptResolution?.(dt);}}else{renderer.adaptOnlineQuality?.(dt,false);if(sampleRender)renderer.adaptResolution?.(dt);}
    if(!['abs-review','change','ended'].includes(game.phase)&&(game.phase!=='abs-call'||absFrozenCall!==game.absCall||game.absCalledStrikeout)){
     absFrozenCall=game.absCall;
     if(game.phase==='windup'&&game.phaseTime>=420)$('release-timing').hidden=true;
     updateCenterPitchHUD(game);if(!exteriorShot||!drawExteriorIfReady(game))renderer.render(game,game.time);
     if(settings.fpsMonitor&&sampleRender)updateMeter(now);
     globalThis.NightPerformance?.frame(now,globalThis.NightPerformance.phase(game),renderer.getRenderStats?.());
     if(game.broadcastIntro&&$('match-intro').dataset.kind==='lineup')globalThis.NightStartingLineup?.syncModels($('match-intro').querySelector('.mi-content'),renderer.canvas?.dataset.lineupReadyKey);
     if(game.centerFieldView&&game.phase==='aim')renderPitchDirections.controller?.refreshLayout();
    }
    if(settings.sound&&!document.hidden&&!review.playback&&$('modal').hidden){const step=NightMatchPolish.foley(game,renderer.foleyContacts,renderer.camera);if(step)stadiumAudio.footstep(step);}
    updateAbsUI(game,true);updateRunningUI(game);updateCoach(game);updateBoardExtension(game);
   }
  }
 }
 requestAnimationFrame(frame);
 // Invite link (?room=CODE): open the online modal with the code prefilled.
 // Joining still takes the guest's own tap and club pick; nothing connects
 // automatically.
 try{
   const room=new URLSearchParams(location.search).get('room');
   if(room){
     const code=room.trim().toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
     if(code.length>=4){pendingInviteCode=code;onlineModal();}
   }
 }catch{}
 // Report the version of the app that actually initialized (not just a downloaded release note).
 globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.NightPerformance?.mark('home-interactive');
 // PWA registration and safe update prompts are handled by pwa-update.js.
})();
