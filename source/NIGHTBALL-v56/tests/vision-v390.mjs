// Runs the real renderer and models; private fixture exists only in this test server.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const root = resolve(fileURLToPath(new URL('../dist/', import.meta.url))),
  out = process.env.VISUAL_OUT;
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary',
};
const server = createServer(async (req, res) => {
  const f = resolve(
    root,
    '.' +
      (new URL(req.url, 'http://local').pathname === '/'
        ? '/index.html'
        : decodeURIComponent(new URL(req.url, 'http://local').pathname)),
  );
  if (!f.startsWith(root + sep)) return res.writeHead(403).end();
  try {
    let data = await readFile(f);
    if (f === resolve(root, 'app.js'))
      data = Buffer.from(
        data
          .toString()
          .replace(
            'globalThis.NightballAppVersion=APP_BUILD_VERSION;',
            'globalThis.NightballAppVersion=APP_BUILD_VERSION;globalThis.__rv={renderer,closeModal,updateHalfBreak};',
          ),
      );
    res.writeHead(200, {
      'Content-Type': mime[extname(f)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 412, height: 873 }, serviceWorkers: 'block' });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && /shader|WebGL|THREE|GL_INVALID/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() =>
    localStorage.setItem(
      'nightball.settings',
      JSON.stringify({
        sound: false,
        stadiumDJ: false,
        tts: false,
        graphicsQuality: 'standard',
        gameLighting: 'auto',
        matchWeather: 'clear',
        reduceMotion: false,
      }),
    ),
  );
  const loads = [];
  page.on('request', (q) => {
    if (q.url().includes('-real.glb')) loads.push(q.url().split('/').pop());
  });
  page.on('pageerror', (e) => console.log('ERROR', e.stack));
  await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => globalThis.__rv?.renderer);
  await page.waitForTimeout(700);
  console.log(
    'home',
    loads,
    await page.evaluate(() => [
      __rv.renderer.parkKey,
      __rv.renderer.canvas.dataset.graphics,
      !!__rv.renderer.gl?.readRenderTargetPixelsAsync,
    ]),
  );
  assert.equal(loads.length, 0);
  await page.evaluate(() => document.querySelector('#menu-team-edit').click());
  await page.locator('[data-editor="vision-preview"]').click({ timeout: 15000 });
  const snap = async (name) => {
    await page.waitForTimeout(550);
    if (out) await page.screenshot({ path: resolve(out, 'vis-' + name + '.png') });
  };
  await snap('main');
  await page.selectOption('#vp-scene', 'pitch');
  await snap('speed');
  const pick = (k, v) => page.selectOption('#vp-' + k, v, { timeout: 4500 });
  await pick('scene', 'score');
  await pick('panel', '1');
  await snap('player');
  const status = () =>
    page.evaluate(() => {
      let r = __rv.renderer;
      return [
        r.photos?.size,
        r.photoFailed,
        r.visionRevision,
        r.parkKey,
        r.realBoards?.length,
        document.querySelector('#vp-status').textContent,
      ];
    });
  await page.waitForFunction(() => __rv.renderer.photos?.size > 0);
  await pick('panel', 'all');
  await pick('view', 'zoom');
  await snap('wings');
  assert(
    await page.evaluate(
      () => document.querySelector('#vp-stage').scrollWidth <= document.querySelector('#vp-stage').clientWidth * 5,
    ),
  );
  await page.locator('#vp-play').click();
  await page.waitForFunction(() => document.querySelector('#vp-scene').value === 'pitch');
  await page.locator('#vp-play').click();
  await pick('view', 'front');
  await pick('park', 'es-con');
  await pick('scene', 'hr');
  await snap('hr');
  await pick('park', 'koshien');
  await pick('scene', 'score');
  await snap('classic');
  await pick('park', 'night');
  await pick('scene', 'batter');
  await snap('batter');
  const checked = await page.evaluate(async () => {
    const { panels, venues } = await import('./vision-panels.js?v=390'),
      { drawPanel, visionState, scenes } = await import('./vision-display.js?v=412');
    const c = document.createElement('canvas'),
      r = { clubImages: __rv.renderer.clubImages };
    let count = 0;
    const g = new NightGame('match', 'standard', () => {}, {
      clubs: { home: NightTeams.get('owls'), away: NightTeams.get('foxes') },
      userHome: true,
      park: 'night',
    });
    for (const id in venues) {
      const select = document.querySelector('#vp-park');
      select.value = id;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      for (const p of panels(id)) {
        c.height = 74;
        c.width = Math.round(74 * p.aspect);
        for (const mode of Object.keys(scenes)) {
          drawPanel(c, p, visionState(g, { mode, sample: true }), r);
          count++;
        }
      }
    }
    return count;
  });
  console.log('flat frames', checked, loads);
  assert.equal(checked, 125 * 29);
  assert.equal(loads.length, 0);
  await pick('park', 'night');
  await pick('scene', 'score');
  await pick('view', 'bat');
  await page.waitForFunction(() => document.querySelector('#vp-status')?.textContent !== '球場を準備中…', null, {
    timeout: 60000,
  });
  assert.deepEqual(loads, ['night-real.glb?v=396']);
  assert.equal((await status())[4], 3);
  await page.waitForTimeout(1700);
  await snap('night');
  await pick('park', 'tokyo-dome');
  await pick('panel', '0');
  await pick('scene', 'hr');
  await pick('view', 'pitch');
  await page.waitForFunction(() => document.querySelector('#vp-status')?.textContent !== '球場を準備中…', null, {
    timeout: 60000,
  });
  assert.deepEqual(loads, ['night-real.glb?v=396', 'tokyo-dome-real.glb?v=396']);
  assert.equal((await status())[4], 7);
  await page.waitForTimeout(1800);
  await snap('tokyo');
  await pick('view', 'field');
  await snap('field');
  await page.evaluate(() => __rv.closeModal(false));
  assert.equal(await page.evaluate(() => document.querySelector('#game-canvas')?.parentElement?.id), 'stage');
  await page.addStyleTag({
    content:
      '#home,#modal,.stadium-hud,#live-cut,body>header{display:none!important} #game{display:block!important} #stage{position:fixed!important;inset:0!important;width:412px!important;height:873px!important;max-height:none!important;margin:0!important;border:0!important} #stage>:not(#game-canvas):not(#half-break){visibility:hidden!important}',
  });
  const checks = await page.evaluate(async () => {
    const r = __rv.renderer,
      g = new NightGame('match', 'standard', () => {}, {
        clubs: { home: NightTeams.get('owls'), away: NightTeams.get('foxes') },
        userHome: true,
        qualityMatch: true,
        park: 'night',
        parkDefinition: NightPlayers.parks.find((p) => p.id === 'night'),
      });
    document.querySelector('#game').hidden = false;
    g.phase = 'aim';
    g.time = g.phaseTime = 0;
    await r.prepareMatch(g);
    r.render(g, 0);
    await r.photoPending;
    r.render(g, 0);
    const v = await import('./vision-display.js?v=412');
    const situations=[
      {phase:'result',field:{outcome:'hr',homerCelebration:{runs:4}}},
      {phase:'result',walkoffWin:true},{phase:'result',field:{outcome:'flyout',greatPlay:{confirmed:true}}},
      {phase:'result',pitch:{paResult:'walk'}},{phase:'result',hit:{kind:'sacrificefly'}},
      {phase:'result',pitch:{speed:141,targetX:.3,targetY:.1}},
      ...['relief','pinch-hit','final-inning'].map(kind=>({phase:'cinematic',broadcastCut:{kind}})),
      {phase:'aim',inning:2,balls:0,strikes:0},{phase:'aim',balls:3,strikes:2},
      {phase:'aim',bases:[false,true,false]}, {phase:'field',replayView:true,field:{ball:{}}}
    ];
    const selected=situations.map(g=>v.sceneFor({regularPlay:true,...g}));
    const privatePitch=v.visionState({regularPlay:true,phase:'pitch',balls:3,strikes:2,side:'home',pitcher:g.pitcher,batter:g.batter,pitch:{name:'secret',speed:140}});
    const main = r.realBoards.find((p) => p.role === 'main');
    r.camera.clearViewOffset();
    r.camera.position.set(0, 2, 5);
    r.camera.lookAt(main.center);
    r.renderScene(g);
    await r.photoPending;
    v.paintVisible(r, g);
    const rev = () => r.realBoards.map((p) => p.map.version).join();
    const scenes = [],
      mode = () => {
        v.paintVisible(r, g);
        scenes.push(r.realBoards.state.mode);
      };
    const start = rev();
    for (let i = 0; i < 120; i++) {
      g.phaseTime += 16;
      v.paintVisible(r, g);
    }
    const idle = rev();
    g.pitch = { name: 'スライダー', speed: 134 };
    g.phase = 'windup';
    mode();
    g.phase = 'pitch';
    mode();
    const flight = rev();
    g.phase = 'result';
    mode();
    const speed = r.realBoards.state.title;
    g.pitch.strikeCelebration = { level: 2 };
    mode();
    g.pitch = null;
    g.phase = 'aim';
    g.bases = [true, true, true];
    mode();
    g.phase = 'result';
    g.hit = { kind: 'hr', distance: 137, exitKmh: 179 };
    mode();
    g.phase = 'change';
    g.half = 'bottom';
    g.halfBreak = { inning: 1, half: 'top' };
    mode();
    __rv.updateHalfBreak(g);
    g.phase = 'ended';
    g.box[g.batter.id] = { h: 2, hr: 1, rbi: 2 };
    mode();
    return {
      start,
      idle,
      flight,
      scenes,
      speed, selected, privatePitch:privatePitch.pitch,
      detail: r.realBoards.state.mvp?.name,
      panels: r.realBoards.map((p) => [p.name, p.mesh.visible, p.canvas.width]),
      summary: !!document.querySelector('.vision-summary'),
      ready: r.photos?.size,
    };
  });
  console.log('GAME', checks);
  await snap('break');
  assert.deepEqual(checks.selected,['slam','walkoff','defense','walk','sacfly','zone','relief','pinch-hit','last','duel','full','chance','replay']);
  assert.equal(checks.privatePitch,null);
  assert.equal(checks.start, checks.idle);
  assert.equal(checks.start, checks.flight);
  assert.equal(checks.speed, '134 km/h');
  assert.deepEqual(checks.scenes, ['score', 'score', 'pitch', 'strikeout', 'loaded', 'hr', 'next', 'final']);
  assert(checks.summary && checks.detail);
  assert(checks.panels.some(([name, visible, width]) => name === 'Live' && visible && width > 1));
  assert.deepEqual(errors, []);
  console.log('PASS startup, 125 displays x 29 scenes, 3D views, pitch privacy and texture reuse');
} finally {
  await browser.close();
  server.close();
}
