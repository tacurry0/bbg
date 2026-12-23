const CACHE='nightball-v428-friend-recovery';
const FILES=['./assets/clubs/all-star.svg','./defense-picks.css?v=428','./player-values-2026.js?v=417','./player-bios-2026.js?v=417','./player-traits-2026.js?v=417','./player-records-2026.js?v=417','./player-splits-2026.js?v=418','./player-career-2026.js?v=418','./position-ratings-2026.js?v=421','./position-credits.txt','./player-roster-2026.js?v=421','./player-effects-2026.js?v=418','./player-card-2026.js?v=419','./player-card-2026.css?v=419','./live-vision.js?v=412','./park-play.js?v=405.6','./home-dugout.js?v=398','./pack-exterior-view.js?v=394','./pennant-frontoffice.css?v=398','./pennant-frontoffice.js?v=398','./pennant-hub.css?v=398','./pennant-hub.js?v=398','./assets/stadium-studio/asymmetric-batter.webp','./assets/stadium-studio/asymmetric-overview.webp','./assets/stadium-studio/classic-batter.webp','./assets/stadium-studio/classic-overview.webp','./assets/stadium-studio/dome-batter.webp','./assets/stadium-studio/dome-overview.webp','./assets/stadium-studio/harbor-batter.webp','./assets/stadium-studio/harbor-overview.webp','./assets/stadium-studio/local-batter.webp','./assets/stadium-studio/local-overview.webp','./stadium-data-ultra.js?v=401','./stadium-layout-ultra.js?v=401','./stadium-branding-ultra.js?v=428','./stadium-events-ultra.js?v=419','./stadium-editor-ultra.css?v=402','./stadium-branding-ultra.css?v=397','./stadium-data-ultra.css?v=401','./stadium-editor-ultra.js?v=402','./stadium-render-ultra.js?v=401','./bbg-backstop-jp.js?v=396','./bbg-backstop-tw.js?v=396','./bbg-backstop-kr.js?v=396','./bbg-backstop-anchors.js?v=395','./bbg-backstop-layout.js?v=396','./bbg-real-ads.js?v=396','./bbg-backstop-3d.js?v=396','./bbg-plate-life.js?v=395','./bbg-plate-umpire.js?v=401','./bbg-match-presentation.css?v=395','./pitch-camera.js?v=395','./pack-supporters.js?v=400','./pack-player-styles.js?v=417','./pack-player-cards.js?v=394','./pack-commentary-ja.js?v=394','./7p-homer-sequence.js?v=420','./7p-digest.js?v=394','./7p-broadcast-desk.js?v=395','./close-play-state.js?v=393','./close-ball.js?v=393','./close-home.js?v=393','./close-infield.js?v=393','./human-portraits.js?v=398','./match-atmosphere.js?v=398','./match-clips.js?v=391','./match-equipment.js?v=398','./match-frames.js?v=391','./match-motion.js?v=391','./match-sound.js?v=391','./match-stands.js?v=391','./motion-library.js?v=391','./vision-display.js?v=412','./vision-preview.js?v=412','./vision-preview.css?v=412','./vision-panels.js?v=390','./input-timing.js?v=383','./performance-probe.js?v=383','./visual-foundation.js?v=383','./release-history-v383.json','./assets/clubs/monkeys-thumb-v383.webp','./assets/menu/nightball-logo-v383.webp','./assets/audio/miichan-hit-allowed.mp3','./assets/audio/miichan-hit.mp3','./assets/audio/miichan-inning-clean.mp3','./assets/audio/miichan-inning-fire.mp3','./assets/audio/miichan-pinch-alt.mp3','./assets/audio/miichan-pinch.mp3','./assets/audio/miichan-retired-batter.mp3','./studio-ug-reference.js?v=380','./studio-ug-model.js?v=405','./assets/clubs/studio-ug.svg','./foul-warning.js?v=389','./assets/audio/foul-ball-warning.mp3','./assets/audio/momonga-chance.mp3','./assets/audio/momonga-chance-out.mp3','./crowd-layout.js?v=375','./match-intro.js?v=420','./starting-lineup.js?v=420','./starting-lineup.css?v=420','./cinematic-render.js?v=398','./broadcast-visuals.js?v=420','./franchise.js?v=323','./expedition.js?v=323','./nightball-lab.js?v=323','./campaign-view.js?v=323','./campaign-strings.js?v=323','./campaign.css?v=323','./dream-teams.js?v=428','./online-draft.js?v=326','./online-draft.css?v=326','./assets/audio/strike-call.mp3','./assets/audio/strikeout-music.mp3','./assets/audio/momonga-enboo.mp3','./assets/audio/momonga-sparkle1.mp3','./assets/audio/momonga-sparkle2.mp3','./assets/audio/momonga-pinch.mp3','./assets/audio/momonga-inning-end.mp3','./assets/audio/momonga-conceded.mp3','./assets/menu/momonga-turntable-v314.webp','./yosi-reference.js?v=303','./yosi-face.js?v=300','./yosi-model.js?v=303','./assets/clubs/yosistamp.svg','./assets/parks/yosistamp-face-turf.svg','./assets/audio/momonga-cheer.mp3','./assets/audio/momonga-run.mp3','./assets/audio/momonga-success.mp3','./assets/audio/momonga-out.mp3','./assets/audio/momonga-ground.mp3','./assets/audio/momonga-fly.mp3','./assets/audio/momonga-praise.mp3','./assets/audio/momonga-score.mp3','./assets/audio/momonga-oi1.mp3','./assets/audio/momonga-oi2.mp3','./assets/audio/momonga-gee.mp3','./assets/audio/momonga-gue.mp3','./momonga-model.js?v=405','./assets/clubs/momonga.png','./assets/parks/momonga-face-turf.svg','./variety-art.js?v=290','./variety-stage.js?v=290','./variety.js?v=290','./variety.css?v=290','./match-ready.js?v=285','./real-board.js?v=317','./real-board-stage.js?v=420','./real-board.css?v=420','./custom-teams.js?v=386','./mochi-face.js?v=381','./mochi-model.js?v=405','./mascot-finish.js?v=405','./custom-team.css?v=280','./assets/clubs/miichan.svg','./assets/parks/miichan-face-turf.svg','./assets/clubs/mochi-lions.svg','./assets/parks/mochi-face-turf.svg','./festival.css?v=279','./festival.js?v=279','./festival-stage.js?v=279','./home-motion.js?v=399','./assets/menu/motion-v277/hero.mp4','./assets/menu/motion-v277/hero.webp','./assets/menu/motion-v277/hero-animated.webp','./assets/menu/motion-v277/match.mp4','./assets/menu/motion-v277/match.webp','./assets/menu/motion-v277/match-animated.webp','./assets/menu/motion-v277/season.mp4','./assets/menu/motion-v277/season.webp','./assets/menu/motion-v277/season-animated.webp','./assets/menu/motion-v277/online.mp4','./assets/menu/motion-v277/online.webp','./assets/menu/motion-v277/online-animated.webp','./assets/menu/motion-v277/career.mp4','./assets/menu/motion-v277/career.webp','./assets/menu/motion-v277/career-animated.webp','./home-motion.css?v=398','./assets/menu/momonga-v297.webp','./assets/menu/momonga-v309-peace.webp','./assets/menu/momonga-v309-smile.webp','./assets/menu/momonga-v309-cry.webp','./online-community.css?v=428','./online-community.js?v=428','./online-config.js?v=272','./online-relay.js?v=272','./online-codec.js?v=428','./online-codec-worker.js?v=272','./online-net.css?v=272','./utility-pages.css?v=234','./uniform-render.js?v=419','./uniform-editor.css?v=228','./settings-mode.css?v=383','./nightball-brand.css?v=236','./assets/menu/nightball-logo-v226.png','./custom-park3d.js?v=401','./stadium-editor.css?v=219','./i18n-catalog.js?v=428','./match-ui.css?v=395','./pregame.css?v=398','./release-notes.js?v=428','./i18n.js?v=1','./opening-lineups-2026.js?v=322','./batting-expansion-2026.js?v=197','./pitching-expansion-2026.js?v=196','./abs-review.js?v=3','./abs.css?v=9','./verdict-vision.css?v=317','./half-break.css?v=411','./pwa-update.js?v=428','./pwa-update.css?v=428','./crowd-stands.js?v=400','./tokyo-nightball.js?v=412','./tokyo-model.js','./career-world.css?v=251','./career-world-data.js?v=79','./career-world-identities.js?v=80','./career-world-leagues.js?v=80','./career-world-international.js?v=80','./career-world-school.js?v=250','./career-world-match.js?v=250','./career-world-save.js?v=78','./career-world-success.js?v=251','./career-world.js?v=251','./career-world-slots.js?v=398','./career-world-view.js?v=251','./pro-parks.js?v=74','./league-editor.js?v=1','./share-codes.js?v=397','./stadium-editor.js?v=397','./uniform-editor.js?v=391','./match-presets.js?v=322','./random-roster.js?v=1','./scrimmage.js?v=1','./time-attack.js?v=1','./survival.js?v=1','./record-room.js?v=1','./bullpen.js?v=1','./draft-battle.js?v=1','./conquest.js?v=1','./pro-stadiums.js?v=390','./game-lighting.js?v=398','./stadium-fx.js?v=391','./game-hud.js?v=419','./game-hud.css?v=416','./menu-polish.css?v=58','./home-menu.css?v=399','./assets/menu/home-card-art-v1.webp','./music.js?v=419','./broadcast-dome.js?v=390','./open-air-parks.js?v=390','./venue-vision.js?v=390','./play-review.js?v=408','./match-models.js?v=56','./assets/3d/jersey.glb','./assets/career/album-scenes.webp','./career-extras.js?v=56','./career-extras-view.js?v=56','./assets/fonts/noto-display-bold-italic.woff','./assets/fonts/noto-jp-display-bold.woff','./career-life.js?v=56','./career-leagues.js?v=56','./career-development.js?v=57','./career.js?v=58','./career-view.js?v=383','./career.css?v=56','./apbc-tournament.js?v=56','./apbc-candidates.js?v=56','./assets/nations/australia.svg','./derby.js?v=280','./playoff-view.js?v=77','./results.js?v=383','./matchup-data.js?v=56','./apbc-data.js?v=56','./npb-data.js?v=76','./npb-rosters.js?v=197','./kbo-data.js?v=76','./kbo-rosters.js?v=197','./assets/nations/taipei.svg','./assets/nations/korea.svg','./assets/nations/japan.svg','./runner-map.js?v=428','./','./index.html','./style.css?v=260','./arcade.css?v=383','./player-directory.css?v=1','./squad.js?v=56','./assets/menu/clubhouse-v18.webp','./assets/menu/trophy.svg','./vendor/three.module.min.js','./field-camera.js?v=393','./stadium3d.js?v=428','./stadium-premium.js?v=396','./canvas3d.js?v=401','./ratings-data.js?v=56','./players.js?v=282','./pennant.js?v=398','./npb-postseason.js?v=77','./match-quality.js?v=417','./pitch-picker.js?v=407','./game.js?v=428','./field-visuals.js?v=348','./renderer.js?v=396','./online.js?v=274','./online-derby.js?v=317','./app.js?v=428','./field-break.js?v=412','./field-brawl.js?v=412','./field-games.js?v=412','./field-controls.js?v=412','./field-stage.js?v=412','./match-polish.js?v=383','./ballpark-life.js?v=409','./play-feel.js?v=408','./audio.js?v=408','./assets/audio/credits.json','./assets/audio/npb-taiko.mp3','./assets/audio/ctbc-brothers-hit.mp3','./assets/audio/bat-1.mp3','./assets/audio/bat-2.mp3','./assets/audio/mitt-1.mp3','./assets/audio/mitt-2.mp3','./assets/audio/crowd-bed.mp3','./assets/audio/crowd-cheer.mp3','./assets/audio/swish.mp3','./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest','./assets/clubs/brothers.png','./assets/clubs/dragons.png','./assets/clubs/lions.png','./assets/clubs/guardians.png','./assets/clubs/monkeys.png','./assets/clubs/hawks.png','./assets/kbo/kbo-ht.png','./assets/kbo/kbo-ss.png','./assets/kbo/kbo-lg.png','./assets/kbo/kbo-ob.png','./assets/kbo/kbo-kt.png','./assets/kbo/kbo-sk.png','./assets/kbo/kbo-lt.png','./assets/kbo/kbo-hh.png','./assets/kbo/kbo-nc.png','./assets/kbo/kbo-wo.png','./assets/npb/npb-g.png','./assets/npb/npb-db.png','./assets/npb/npb-t.png','./assets/npb/npb-c.png','./assets/npb/npb-d.png','./assets/npb/npb-s.png','./assets/npb/npb-h.png','./assets/npb/npb-f.png','./assets/npb/npb-e.png','./assets/npb/npb-m.png','./assets/npb/npb-b.png','./assets/npb/npb-l.png','./assets/npb/npb-a.png','./assets/npb/npb-v.png'];
// Critical shell first. Optional media are completed during home-screen idle,
// and their downloads are paused when a match starts. Every listed entry is
// still cached before the complete offline set is considered ready.
const CORE_MEDIA=new Set(['./assets/menu/nightball-logo-v383.webp','./assets/menu/motion-v277/hero.webp','./assets/menu/motion-v277/match.webp','./assets/menu/motion-v277/season.webp','./assets/menu/motion-v277/online.webp','./assets/menu/motion-v277/career.webp']);
const OPTIONAL=FILES.filter(url=>url.startsWith('./assets/')&&!CORE_MEDIA.has(url)||/release-history-/.test(url)).concat(['./assets/audio/dj-pa-v2/index.json','./assets/audio/dj-pa-v2/common.json','./assets/audio/dj-pa-v2/common.mp3']);
let warmTask=null,warmController=null;
function warmOffline(){
  if(warmTask)return warmTask;
  const controller=new AbortController();warmController=controller;
  warmTask=(async()=>{
    const cache=await caches.open(CACHE);
    for(let i=0;i<OPTIONAL.length&&!controller.signal.aborted;i+=3){
      await Promise.allSettled(OPTIONAL.slice(i,i+3).map(async url=>{
        const request=new Request(url),saved=await cache.match(request);
        if(saved?.ok||controller.signal.aborted)return;
        const timeout=new AbortController(),abort=()=>timeout.abort();
        controller.signal.addEventListener('abort',abort,{once:true});
        const timer=setTimeout(abort,6000);
        try{const response=await fetch(request,{signal:timeout.signal});if(response.ok&&!controller.signal.aborted)await cache.put(request,response);}
        finally{clearTimeout(timer);controller.signal.removeEventListener('abort',abort);}
      }));
    }
  })().finally(()=>{warmTask=null;if(warmController===controller)warmController=null;});
  return warmTask;
}
// Install the next version without interrupting existing game sessions.
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    const essential=FILES.filter(url=>!url.startsWith('./assets/')&&!/release-history-/.test(url));
    // A failed optional image/audio download must not block a new app.
    await cache.addAll(essential.map(url=>new Request(url,{cache:'reload'})));
    // Reuse existing media before the old cache is retired. First-time users
    // download only the six small static home images at this stage.
    const media=[...new Set([...CORE_MEDIA,...OPTIONAL])];
    for(let i=0;i<media.length;i+=16)await Promise.allSettled(media.slice(i,i+16).map(async url=>{
      const request=new Request(url,{cache:'reload'}),prior=await caches.match(request);
      if(prior&&prior.ok){await cache.put(request,prior);return;}
      if(!CORE_MEDIA.has(url))return;
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
      try{const response=await fetch(request,{signal:controller.signal});if(response.ok)await cache.put(request,response);}finally{clearTimeout(timer);}
    }));
  }));
});

// The player chooses when to switch to a waiting version from the main menu.
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
  if (event.data?.type === 'WARM_OFFLINE') event.waitUntil(warmOffline());
  if (event.data?.type === 'PAUSE_OFFLINE') warmController?.abort();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    // Never touch unrelated caches; browser saves/localStorage are unaffected.
    await Promise.all(names.filter(name => name.startsWith('nightball-') && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

// Prefer the network so newly released files are available immediately, but
// keep the complete offline game available when the network cannot be reached.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  // Version probes must never fall back to an old cached response.
  if (new URL(request.url).searchParams.has('nb-update-check')) {
    event.respondWith(fetch(new Request(request, {cache: 'no-store'})));return;
  }
  event.respondWith((async () => {
    try {
      // Immutable versioned voice banks: replay instantly once downloaded.
      if (new URL(request.url).pathname.includes('/assets/audio/dj-pa-v2/')) {
        const cached=await caches.open(CACHE).then(c=>c.match(request));
        if(cached)return cached;
      }
      const url=new URL(request.url),fresh=request.mode==='navigate'||url.searchParams.has('v')&&/\.(js|css)$/.test(url.pathname);
      const networkRequest=fresh?new Request(request,{cache:'no-store'}):request;
      const response = await fetch(networkRequest);
      if (response.ok && response.type !== 'opaque') {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {}));
      }
      return response;
    } catch (_) {
      const saved = await caches.match(request);
      if (saved) return saved;
      if (request.mode === 'navigate') {
        const offlineHome = await caches.match('./index.html');
        if (offlineHome) return offlineHome;
      }
      return Response.error();
    }
  })());
});
