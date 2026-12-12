// Live GitHub Pages release acceptance. No response overrides, app hooks,
// storage injection, game-state writes, or local replacement server.
//
// Before publication:
//   CHROMIUM_PATH=/tmp/chromium node tests/public-release-v383.mjs prepare
// After publication:
//   CHROMIUM_PATH=/tmp/chromium node tests/public-release-v383.mjs verify
// Syntax-only, without launching Chromium:
//   node --check tests/public-release-v383.mjs
//
// Outputs and isolated persistent profiles are retained in
// work/public-release-v383 (override with PUBLIC_RELEASE_OUT).
// The old profile opens offline during verify, then returns online. This is
// necessary because the real worker deliberately prefers network HTML; an
// online navigation after publication could otherwise load v383 immediately.
import assert from 'node:assert/strict';
import {cp, mkdir, readFile, readdir, stat, writeFile} from 'node:fs/promises';
import {resolve, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const modes = new Set(['prepare', 'verify', 'verify-retained']);
const mode = process.argv[2];
if (mode === '--help' || mode === '-h') {
  console.log('Usage: node tests/public-release-v383.mjs prepare|verify|verify-retained\n'
    + 'Run prepare while GitHub Pages serves v382; keep its profile until verify.\n'
    + 'verify-retained preserves the old profile and checks normal online migration plus a cold v383 offline launch.\n'
    + 'Environment: CHROMIUM_PATH, PUBLIC_RELEASE_OUT. No browser starts for --help.');
  process.exit(0);
}
assert(modes.has(mode) && process.argv.length === 3,
  'Specify prepare or verify explicitly; use node --check for syntax only.');

const PUBLIC_URL = 'https://tacurry0.github.io/bbg/';
const OLD_VERSION = 382, VERSION = 383;
// Chromium does not automatically inherit the executor's approved HTTP proxy
// as Python/Node clients do. Keep the provided route without logging secrets.
const proxyAddress = process.env.HTTPS_PROXY || process.env.https_proxy;
const proxyURL = proxyAddress ? new URL(proxyAddress) : null;
const proxy = proxyURL ? {server: proxyURL.origin,
  ...(proxyURL.username ? {username: decodeURIComponent(proxyURL.username)} : {}),
  ...(proxyURL.password ? {password: decodeURIComponent(proxyURL.password)} : {})} : undefined;
// Optional pin obtained through a separately CA-verified connection to this
// public origin. This is narrower than disabling HTTPS verification globally.
const trustedProxyPin = process.env.PUBLIC_RELEASE_SPKI_PIN;
const project = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(process.env.PUBLIC_RELEASE_OUT || resolve(project, 'work/public-release-v383'));
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const runDir = resolve(out, `${mode}-${stamp}-${process.pid}`);
const oldProfile = resolve(out, 'profiles/old-v382');
const preparePath = resolve(out, 'prepare-report.json');
const reportPath = resolve(out, `${mode}-report.json`);
let replaceLatestReport = mode !== 'prepare';
const report = {
  mode, url: PUBLIC_URL, oldVersion: OLD_VERSION, expectedVersion: VERSION,
  startedAt: new Date().toISOString(), result: 'RUNNING', runDir,
  scope: 'Real public delivery; UI actions only; read-only page observations.',
  network: proxy ? 'provided executor HTTP proxy' : 'direct',
  certificate: trustedProxyPin ? 'public-origin key pinned after CA-verified fetch' : 'browser trust store',
  viewport: {width: 390, height: 844, deviceScaleFactor: 1}, runs: [],
};
await mkdir(runDir, {recursive: true});

async function persist() {
  const json = JSON.stringify(report, null, 2) + '\n';
  await writeFile(resolve(runDir, 'report.json'), json);
  // An accidental second prepare must not destroy the successful manifest
  // which identifies the already retained old profile.
  if (replaceLatestReport) await writeFile(reportPath, json);
}
function artifact(path) { return relative(out, path); }
async function check(run, name, value, detail) {
  run.checks.push({name, pass: Boolean(value), ...(detail === undefined ? {} : {detail})});
  await persist();
  assert(value, name);
  console.log('PASS', run.name, name);
}
async function step(run, name, fn) {
  const entry = {name, startedAt: new Date().toISOString()};
  run.actions.push(entry); await persist();
  try {
    const result = await fn();
    entry.result = 'PASS'; entry.endedAt = new Date().toISOString();
    await persist(); return result;
  } catch (error) {
    entry.result = 'FAIL'; entry.error = error.stack || String(error);
    await persist(); throw error;
  }
}
async function tap(run, page, selector) {
  await step(run, `tap ${selector}`, () => page.locator(selector).first().tap());
}
async function screenshot(run, page, name) {
  const path = resolve(runDir, `${run.name}-${name}.png`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.screenshot({path, fullPage: false, scale: 'device'});
  run.screenshots.push({name, path: artifact(path), width: 390, height: 844, dpr: 1});
  await persist();
}
async function state(page) {
  return page.evaluate(async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    const worker = value => value && {scriptURL: value.scriptURL, state: value.state};
    const names = await caches.keys();
    const cacheEntries = await Promise.all(names.map(async name => {
      const cache = await caches.open(name), requests = await cache.keys();
      return {name, count: requests.length, urls: requests.map(request => request.url)};
    }));
    let settings;
    try { settings = JSON.parse(localStorage.getItem('nightball.settings') || 'null'); }
    catch { settings = {invalidJSON: true}; }
    return {
      url: location.href, initializedVersion: globalThis.NightballAppVersion || null,
      latestRelease: globalThis.NightballReleases?.[0] || null,
      scripts: [...document.scripts].filter(script => script.src).map(script => script.src),
      stylesheetURLs: [...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.href),
      resources: performance.getEntriesByType('resource').map(entry => ({
        url: entry.name, type: entry.initiatorType, transferSize: entry.transferSize,
        decodedBodySize: entry.decodedBodySize,
      })),
      serviceWorker: {controller: worker(navigator.serviceWorker?.controller), registration: reg && {
        scope: reg.scope, active: worker(reg.active), waiting: worker(reg.waiting), installing: worker(reg.installing),
      }}, caches: cacheEntries, settings,
      localStorage: Object.fromEntries(Object.keys(localStorage).filter(key => key.startsWith('nightball.'))
        .map(key => [key, localStorage.getItem(key)])),
      homeVisible: Boolean(document.querySelector('#home') && !document.querySelector('#home').hidden),
      gameVisible: Boolean(document.querySelector('#game') && !document.querySelector('#game').hidden),
      graphics: {...document.querySelector('#game-canvas')?.dataset},
      updateBanner: document.querySelector('#nightball-update-banner')?.innerText || '',
      updateResult: document.querySelector('#nightball-update-result')?.innerText || '',
      online: navigator.onLine, devicePixelRatio,
    };
  });
}
async function snapshot(run, page, label) {
  const data = await state(page), htmlPath = resolve(runDir, `${run.name}-${label}.html`);
  await writeFile(htmlPath, await page.content());
  run.snapshots[label] = {...data, initializedHTML: artifact(htmlPath)};
  await persist(); return data;
}
async function initialized(run, page, expected, label) {
  await step(run, `wait for initialized app v${expected}`, () => page.waitForFunction(
    version => globalThis.NightballAppVersion === version && document.querySelector('[data-mode="match"]'),
    expected, {timeout: 180000}));
  const data = await snapshot(run, page, label);
  await check(run, `${label}: initialized app and latest metadata are v${expected}`,
    data.initializedVersion === expected && data.latestRelease?.version === expected);
  for (const file of ['app.js', 'release-notes.js', 'pwa-update.js']) {
    await check(run, `${label}: public ${file} references v${expected}`, data.scripts.some(url => {
      const parsed = new URL(url);
      return parsed.origin === new URL(PUBLIC_URL).origin && parsed.pathname === `/bbg/${file}`
        && parsed.searchParams.get('v') === String(expected);
    }));
  }
  return data;
}
async function navigate(run, page, label) {
  const response = await step(run, `navigate ${PUBLIC_URL}`, () => page.goto(PUBLIC_URL,
    {waitUntil: 'domcontentloaded', timeout: 120000}));
  const htmlPath = resolve(runDir, `${run.name}-${label}-response.html`);
  const html = await response.text(); await writeFile(htmlPath, html);
  run.navigations.push({label, url: response.url(), status: response.status(),
    fromServiceWorker: response.fromServiceWorker(), bytes: Buffer.byteLength(html),
    html: artifact(htmlPath), headers: await response.allHeaders()});
  await check(run, `${label}: public HTML returns HTTP 200`, response.status() === 200);
}
async function waitForWorker(run, page, version) {
  let observed;
  await step(run, `wait for active worker and v${version} cached HTML`, async () => {
    const deadline = Date.now() + 180000;
    // Await the predicate's boolean before deciding to repeat it. An async
    // waitForFunction predicate is itself a truthy Promise on this runner.
    while (Date.now() < deadline) {
      observed = await page.evaluate(async v => {
        const reg = await navigator.serviceWorker?.getRegistration();
        const worker = value => value && {scriptURL: value.scriptURL, state: value.state};
        const allNames = await caches.keys(), names = allNames.filter(name => name.startsWith(`nightball-v${v}-`));
        const obsoleteAppCaches = allNames.filter(name => /^nightball-v\d+-/.test(name) && !name.startsWith(`nightball-v${v}-`));
        const matchingHTML = [];
        for (const name of names) {
          const cache = await caches.open(name), response = await cache.match('./index.html');
          if (response && (await response.text()).includes(`app.js?v=${v}`)) matchingHTML.push(name);
        }
        return {controller: worker(navigator.serviceWorker?.controller), active: worker(reg?.active),
          installing: worker(reg?.installing), waiting: worker(reg?.waiting), matchingHTML, obsoleteAppCaches,
          ready: Boolean(navigator.serviceWorker?.controller?.state === 'activated' && reg?.active?.state === 'activated'
            && !reg.waiting && !reg.installing && matchingHTML.length && obsoleteAppCaches.length === 0)};
      }, version);
      if (observed.ready) return;
      await new Promise(done => setTimeout(done, 500));
    }
    assert(observed?.ready, `Worker/cache not ready after 180 s: ${JSON.stringify(observed)}`);
  });
  await check(run, `active public worker and v${version} cached HTML are available`, observed?.ready, observed);
}
async function latestNotice(run, page, version) {
  await tap(run, page, '#menu-notices');
  const title = await page.locator('[data-open-notice="0"]').innerText();
  await check(run, `latest notice list identifies v${version}`, title.includes(`v${version}`), title);
  await tap(run, page, '[data-open-notice="0"]');
  const heading = await page.locator('.release-note h3').innerText();
  const text = await page.locator('#modal-content').innerText();
  run.notices.push({version, title, heading, text});
  await check(run, `opened latest notice identifies v${version}`, heading.includes(`v${version}`));
  await screenshot(run, page, `notice-v${version}`);
  await tap(run, page, '#modal-content .modal-top [data-action="close"]');
  await page.locator('#modal').waitFor({state: 'hidden'});
}
async function openSettingsSection(run, page, name) {
  const selector = `[data-settings-section="${name}"]`;
  if (await page.locator(selector).getAttribute('aria-expanded') !== 'true') await tap(run, page, selector);
  await page.locator(`[data-settings-body="${name}"]`).waitFor({state: 'visible'});
}
async function toggleSetting(run, page, key, value) {
  const selector = `[data-toggle="${key}"]`;
  if (await page.locator(selector).getAttribute('aria-checked') !== String(value)) await tap(run, page, selector);
  await check(run, `UI ${key}=${value}`, await page.locator(selector).getAttribute('aria-checked') === String(value));
}
async function rangeByKeyboard(run, page, selector, stepsLeft, expected) {
  await tap(run, page, selector);
  await step(run, `${selector}: End and ${stepsLeft} ArrowLeft key presses`, async () => {
    await page.locator(selector).press('End');
    for (let i = 0; i < stepsLeft; i++) await page.locator(selector).press('ArrowLeft');
  });
  await check(run, `${selector}=${expected} through its native input`, await page.locator(selector).inputValue() === String(expected));
}
const markerKeys = ['hudScale', 'controlsScale', 'sound', 'stadiumDJ', 'tts'];
async function settingsMarker(run, page) {
  await tap(run, page, '#menu-settings');
  await openSettingsSection(run, page, 'display');
  await rangeByKeyboard(run, page, '#hudScale', 2, 110);
  await rangeByKeyboard(run, page, '#controlsScale', 5, 95);
  await screenshot(run, page, 'saved-display-settings');
  await openSettingsSection(run, page, 'sound');
  for (const key of ['sound', 'stadiumDJ', 'tts']) await toggleSetting(run, page, key, false);
  await tap(run, page, '#menu-home');
  await page.locator('#home').waitFor({state: 'visible'});
  const saved = (await state(page)).settings;
  const marker = Object.fromEntries(markerKeys.map(key => [key, saved[key]]));
  await check(run, 'settings changed through UI are persisted', marker.hudScale === 110
    && marker.controlsScale === 95 && marker.sound === false && marker.stadiumDJ === false && marker.tts === false, marker);
  return marker;
}
async function assertMarker(run, page, expected, label) {
  const saved = (await state(page)).settings;
  const actual = Object.fromEntries(markerKeys.map(key => [key, saved?.[key]]));
  await check(run, `${label}: all prepared settings are preserved`,
    markerKeys.every(key => actual[key] === expected[key]), {expected, actual});
}
async function publicMatch(run, page) {
  // Select full introduction through the shipped UI, making the explicit skip
  // visible long enough to capture it even on a software WebGL renderer.
  await tap(run, page, '#menu-settings');
  await openSettingsSection(run, page, 'display');
  await tap(run, page, '[data-display-setting="presentationMode"][data-display-value="full"]');
  await check(run, 'full introduction selected in actual settings UI',
    await page.locator('[data-display-setting="presentationMode"][data-display-value="full"]').getAttribute('aria-pressed') === 'true');
  await tap(run, page, '#menu-home');
  await tap(run, page, '[data-mode="match"]');
  await tap(run, page, '[data-innings="1"]');
  await tap(run, page, '[data-match-home="true"]');
  const selected = await page.evaluate(() => ({
    innings: document.querySelector('[data-innings="1"]')?.getAttribute('aria-pressed'),
    home: document.querySelector('[data-match-home="true"]')?.getAttribute('aria-pressed'),
    saved: JSON.parse(localStorage.getItem('nightball.settings') || 'null'),
  }));
  await check(run, 'normal match setup selects one inning and home side',
    selected.innings === 'true' && selected.home === 'true'
    && selected.saved?.innings === 1 && selected.saved?.matchUserHome === true);
  await screenshot(run, page, 'match-setup-one-inning-home');
  await tap(run, page, '[data-action="ui-match-start"]');
  await step(run, 'wait for public match preparation and introduction', async () => {
    await page.locator('#game').waitFor({state: 'visible', timeout: 180000});
    await page.locator('#loading-overlay').waitFor({state: 'hidden', timeout: 180000});
    await page.locator('#match-intro .mi-top button').waitFor({state: 'visible', timeout: 180000});
  });
  await screenshot(run, page, 'match-introduction');
  await tap(run, page, '#match-intro .mi-top button');
  await page.locator('#match-intro').waitFor({state: 'hidden', timeout: 30000});
  await page.locator('#pitch-deck').waitFor({state: 'visible', timeout: 90000});
  const pitchButtons = page.locator('#pitch-types [data-pitch]');
  await check(run, 'pitch selection buttons exist after explicit intro skip', await pitchButtons.count() > 0);
  const choice = page.locator('#pitch-types [data-pitch]:not([aria-pressed="true"])').first();
  const button = await choice.count() ? choice : pitchButtons.first();
  const pitch = await button.getAttribute('data-pitch');
  await tap(run, page, `#pitch-types [data-pitch="${pitch}"]`);
  await check(run, 'actual pitch button tap selects that pitch',
    await page.locator(`#pitch-types [data-pitch="${pitch}"]`).getAttribute('aria-pressed') === 'true', pitch);
  run.hud = await page.evaluate(() => {
    const box = selector => {
      const el = document.querySelector(selector), rect = el?.getBoundingClientRect();
      return el && {selector, text: el.innerText, hidden: el.hidden,
        x: rect.x, y: rect.y, width: rect.width, height: rect.height,
        right: rect.right, bottom: rect.bottom};
    };
    return {pitching: document.querySelector('#game').classList.contains('pitching-touch'),
      graphics: document.querySelector('#game-canvas').dataset.graphics,
      items: ['#scoreboard', '#player-card', '#pitcher-card', '#pitch-deck'].map(box),
      pitchButtons: [...document.querySelectorAll('#pitch-types [data-pitch]')].map(el => ({
        id: el.dataset.pitch, label: el.innerText, selected: el.getAttribute('aria-pressed'), disabled: el.disabled,
      }))};
  });
  await check(run, 'home side is pitching and all four HUD sections are visible', run.hud.pitching
    && run.hud.items.every(item => item && !item.hidden && item.width > 0 && item.height > 0 && item.text.trim()));
  await check(run, 'published match uses a 3D renderer', ['webgl-3d', 'canvas-3d'].includes(run.hud.graphics), run.hud.graphics);
  await screenshot(run, page, 'pitch-selection-and-hud');
  await tap(run, page, '#pause');
  await page.locator('[data-action="leave"]').waitFor({state: 'visible'});
  const pauseText = await page.locator('#modal-content').innerText();
  await check(run, 'pause panel offers a home return and identifies the one-inning match',
    pauseText.includes('1回制') && pauseText.includes('ホーム'), pauseText);
  await screenshot(run, page, 'pause');
  await tap(run, page, '[data-action="leave"]');
  await page.locator('#home').waitFor({state: 'visible'});
  await check(run, 'leave action returns to visible home and hides the game', await page.locator('#game').isHidden());
  await screenshot(run, page, 'returned-home');
  await snapshot(run, page, 'after-match');
}
async function assertHealthy(run) {
  // Aborted media and the deliberate offline opening stay in the raw evidence.
  // They are not silently dropped or confused with online JS/CSS/HTML failures.
  const criticalTypes = new Set(['document', 'script', 'stylesheet']);
  const criticalFailures = run.failedURLs.filter(entry => !entry.offline && criticalTypes.has(entry.type)
    && !/ERR_ABORTED|NS_BINDING_ABORTED/.test(entry.error || ''));
  const badHTTP = run.httpErrors.filter(entry => !entry.offline && criticalTypes.has(entry.type));
  run.criticalFailures = criticalFailures; run.criticalHTTPErrors = badHTTP;
  await check(run, 'no uncaught JavaScript errors', run.jsErrors.length === 0, run.jsErrors);
  const rendererErrors = run.consoleErrors.filter(entry => /shader error|shader.*failed|THREE\.WebGLProgram|3D stadium initialization failed|GL_INVALID/i.test(entry.text));
  await check(run, 'no renderer initialization or shader errors', rendererErrors.length === 0, rendererErrors);
  await check(run, 'no online critical HTML/JS/CSS delivery failures', criticalFailures.length === 0 && badHTTP.length === 0,
    {criticalFailures, badHTTP});
}

let activeContext, activePage, activeRun;
const heartbeat = setInterval(() => console.log('PROGRESS', mode,
  activeRun?.name || 'initializing', activeRun?.actions.at(-1)?.name || ''), 30000);
heartbeat.unref();

async function session(name, profile, offline, task) {
  const run = {name, profile, result: 'RUNNING', offline, startedAt: new Date().toISOString(),
    actions: [], checks: [], screenshots: [], snapshots: {}, notices: [], navigations: [],
    jsErrors: [], consoleErrors: [], failedURLs: [], httpErrors: [], responses: []};
  report.runs.push(run); activeRun = run; await persist();
  let context, page;
  try {
    context = activeContext = await chromium.launchPersistentContext(profile, {
      headless: true, executablePath: process.env.CHROMIUM_PATH || undefined,
      viewport: {width: 390, height: 844}, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
      locale: 'ja-JP', timezoneId: 'Asia/Tokyo', offline, serviceWorkers: 'allow',
      ...(proxy ? {proxy} : {}),
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-webgl', '--use-gl=angle',
        '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        ...(trustedProxyPin ? [`--ignore-certificate-errors-spki-list=${trustedProxyPin}`] : [])],
    });
    run.browser = context.browser()?.version() || 'persistent Chromium';
    const observe = observed => {
      observed.on('pageerror', error => run.jsErrors.push({at: new Date().toISOString(), message: error.stack || error.message}));
      observed.on('console', message => { if (message.type() === 'error') run.consoleErrors.push({text: message.text(), location: message.location()}); });
    };
    context.pages().forEach(observe); context.on('page', observe);
    context.on('requestfailed', request => run.failedURLs.push({at: new Date().toISOString(),
      url: request.url(), type: request.resourceType(), error: request.failure()?.errorText,
      offline: run.offline, action: run.actions.at(-1)?.name}));
    context.on('response', response => {
      const entry = {url: response.url(), status: response.status(), type: response.request().resourceType(),
        fromServiceWorker: response.fromServiceWorker(), offline: run.offline};
      run.responses.push(entry); if (entry.status >= 400) run.httpErrors.push(entry);
    });
    page = activePage = context.pages()[0] || await context.newPage();
    page.setDefaultTimeout(45000);
    page.on('dialog', async dialog => {
      run.unexpectedDialog = {type: dialog.type(), message: dialog.message()};
      await dialog.dismiss();
    });
    await task(run, page, context);
    await assertHealthy(run);
    await check(run, 'no unexpected confirm or alert dialog', !run.unexpectedDialog, run.unexpectedDialog);
    run.result = 'PASS';
  } catch (error) {
    run.result = 'FAIL'; run.error = error.stack || String(error);
    if (page && !page.isClosed()) {
      try { await snapshot(run, page, 'failure'); } catch (failure) { run.failureSnapshotError = String(failure); }
      try { await screenshot(run, page, 'failure'); } catch (failure) { run.failureScreenshotError = String(failure); }
    }
    console.error('FAIL', name, run.error);
  } finally {
    if (context) await context.close();
    activeContext = null; activePage = null; activeRun = null;
    run.endedAt = new Date().toISOString(); await persist();
  }
  return run;
}

async function verifyRetainedProfile(prepared) {
  const backup = resolve(out, 'profiles/old-v382-preverify-backup');
  let source = oldProfile;
  try { if ((await stat(backup)).isDirectory()) source = backup; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const profile = resolve(out, `profiles/retained-v382-to-v383-${stamp}-${process.pid}`);
  await cp(source, profile, {recursive: true, errorOnExist: true, force: false});
  report.retainedProfile = {source, workingCopy: profile, originalPreserved: true};
  report.notVerified = ['An installed v382 worker opening offline and offering the public v383 update banner. The original prepare snapshot was still installing with no controller.'];
  report.preparationWorker = prepared.runs[0]?.snapshots?.prepared?.serviceWorker;
  // Reuse the already completed fresh session as separate evidence. Its final
  // snapshot independently records actual activation, even though the old
  // helper's asynchronous polling assertion was insufficient on its own.
  const previous = JSON.parse(await readFile(resolve(out, 'verify-report.json'), 'utf8'));
  const fresh = previous.runs.find(run => run.name === 'fresh-v383');
  assert(fresh?.result === 'PASS', 'Preserve the already completed fresh public session.');
  const final = fresh.snapshots.final;
  assert(final.initializedVersion === VERSION && final.serviceWorker.controller?.state === 'activated'
    && final.serviceWorker.registration?.active?.state === 'activated'
    && final.caches.some(cache => cache.name.startsWith(`nightball-v${VERSION}-`)
      && cache.urls.includes(new URL('index.html', PUBLIC_URL).href)), 'Fresh public final snapshot must independently show the active worker and current cache.');
  report.priorFreshPublic = {report: 'verify-report.json', runDir: previous.runDir,
    checks: fresh.checks.length, result: fresh.result, finalWorker: final.serviceWorker,
    currentCaches: final.caches.filter(cache => cache.name.startsWith(`nightball-v${VERSION}-`)).map(cache => ({name: cache.name, count: cache.count}))};

  const online = await session('retained-online-v383', profile, false, async (run, page) => {
    // A real same-origin static SVG does not execute the application or its
    // updater. It permits read-only inspection of the retained public cache
    // and settings before the normal online application navigation.
    const anchor = new URL('icon.svg', PUBLIC_URL).href;
    const response = await step(run, `open same-origin storage inspection document ${anchor}`,
      () => page.goto(anchor, {waitUntil: 'domcontentloaded', timeout: 120000}));
    await check(run, 'storage inspection uses the real public origin without initializing an app',
      response.status() === 200 && new URL(page.url()).origin === new URL(PUBLIC_URL).origin
      && await page.evaluate(() => !globalThis.NightballAppVersion));
    const retained = await page.evaluate(async version => {
      const names = (await caches.keys()).filter(name => name.startsWith(`nightball-v${version}-`)), entries = [];
      for (const name of names) {
        const cache = await caches.open(name), response = await cache.match('./index.html');
        const text = response ? await response.text() : '';
        entries.push({name, bytes: new TextEncoder().encode(text).length,
          actualOldHTML: text.includes(`app.js?v=${version}`) && text.includes(`release-notes.js?v=${version}`)});
      }
      const reg = await navigator.serviceWorker.getRegistration();
      return {entries, controller: navigator.serviceWorker.controller?.state || null,
        active: reg?.active?.state || null, installing: reg?.installing?.state || null};
    }, OLD_VERSION);
    run.retainedBeforeNavigation = retained;
    await check(run, 'real retained cache still contains public v382 application HTML before opening v383', retained.entries.some(entry => entry.actualOldHTML), retained);
    await assertMarker(run, page, prepared.settingsMarker, 'retained profile before online navigation');
    await snapshot(run, page, 'retained-before-online-app');
    await navigate(run, page, 'normal-online-update');
    await initialized(run, page, VERSION, 'updated-online');
    await assertMarker(run, page, prepared.settingsMarker, 'after normal public online update');
    await screenshot(run, page, 'updated-v383');
    await latestNotice(run, page, VERSION);
    await publicMatch(run, page);
    await assertMarker(run, page, prepared.settingsMarker, 'after actual public match UI');
    await waitForWorker(run, page, VERSION);
    await snapshot(run, page, 'final-online');
  });
  assert.equal(online.result, 'PASS', 'Retained online public migration failed; preserve its evidence.');
  // session() closes the entire persistent Chromium process before this
  // second launch, so this proves a persisted worker, not a warm-page reload.
  await session('retained-v383-cold-offline', profile, true, async (run, page) => {
    await navigate(run, page, 'cold-offline');
    const data = await initialized(run, page, VERSION, 'cold-offline');
    await check(run, 'fresh browser process opens actual public v383 from its persisted worker while offline',
      data.online === false && data.homeVisible && run.navigations[0].fromServiceWorker
      && data.serviceWorker.controller?.state === 'activated', data.serviceWorker);
    await assertMarker(run, page, prepared.settingsMarker, 'after cold offline restart');
    await latestNotice(run, page, VERSION);
    await waitForWorker(run, page, VERSION);
    await screenshot(run, page, 'cold-offline-home');
    const final = await snapshot(run, page, 'final-offline');
    const appCaches = final.caches.filter(cache => /^nightball-v\d+-/.test(cache.name));
    await check(run, 'cold offline final state has only current app caches and no waiting or installing worker',
      final.serviceWorker.controller?.state === 'activated' && final.serviceWorker.registration?.active?.state === 'activated'
      && !final.serviceWorker.registration?.waiting && !final.serviceWorker.registration?.installing
      && appCaches.length > 0 && appCaches.every(cache => cache.name.startsWith(`nightball-v${VERSION}-`)),
      {worker: final.serviceWorker, appCaches: appCaches.map(cache => ({name: cache.name, count: cache.count}))});
  });
}

try {
  if (mode === 'prepare') {
    let existing = [];
    try { existing = await readdir(oldProfile); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    assert.equal(existing.length, 0, 'Old profile already exists; preserve it. Choose a new PUBLIC_RELEASE_OUT to prepare another dedicated profile.');
    replaceLatestReport = true;
    await mkdir(oldProfile, {recursive: true});
    const run = await session('prepare-old-v382', oldProfile, false, async (run, page) => {
      await navigate(run, page, 'initial');
      await initialized(run, page, OLD_VERSION, 'initial');
      await screenshot(run, page, 'home-v382');
      await latestNotice(run, page, OLD_VERSION);
      report.settingsMarker = await settingsMarker(run, page);
      await waitForWorker(run, page, OLD_VERSION);
      await snapshot(run, page, 'prepared');
      await check(run, 'v382 initialized app remains loaded before closing the retained profile',
        await page.evaluate(() => globalThis.NightballAppVersion) === OLD_VERSION);
      report.oldProfile = oldProfile;
    });
    assert.equal(run.result, 'PASS', 'Preparation failed; inspect its report before using this profile.');
  } else {
    const prepared = JSON.parse(await readFile(preparePath, 'utf8'));
    assert.equal(prepared.result, 'PASS', 'A successful v382 prepare report is required.');
    assert.equal(prepared.url, PUBLIC_URL);
    assert.equal(prepared.oldProfile, oldProfile, 'Use the same PUBLIC_RELEASE_OUT as prepare.');
    assert(prepared.settingsMarker && (await stat(oldProfile)).isDirectory());
    report.preparation = {report: artifact(preparePath), startedAt: prepared.startedAt,
      oldProfile, settingsMarker: prepared.settingsMarker};
    if (mode === 'verify-retained') {
      await verifyRetainedProfile(prepared);
    } else {
    const freshProfile = resolve(out, `profiles/fresh-v383-${stamp}-${process.pid}`);
    await session('fresh-v383', freshProfile, false, async (run, page) => {
      await navigate(run, page, 'initial');
      await initialized(run, page, VERSION, 'initial');
      await screenshot(run, page, 'home-v383');
      await latestNotice(run, page, VERSION);
      await publicMatch(run, page);
      await waitForWorker(run, page, VERSION);
      await snapshot(run, page, 'final');
    });
    await session('updated-old-profile', oldProfile, true, async (run, page, context) => {
      await navigate(run, page, 'cached-old-offline');
      const before = await initialized(run, page, OLD_VERSION, 'old-offline');
      await check(run, 'old app reopens from its real retained cache while offline',
        before.online === false && run.navigations[0].fromServiceWorker && Boolean(before.serviceWorker.controller));
      await assertMarker(run, page, prepared.settingsMarker, 'before update');
      await screenshot(run, page, 'old-v382-offline');
      await step(run, 'return the browser online; allow the normal PWA updater to run', async () => {
        run.offline = false; await context.setOffline(false);
      });
      await step(run, 'wait for real public PWA update banner', () => page.locator('#nightball-update-banner [data-pwa-apply]')
        .waitFor({state: 'visible', timeout: 180000}));
      const ready = await snapshot(run, page, 'update-offered');
      await check(run, 'update is offered while the initialized app is still v382', ready.initializedVersion === OLD_VERSION);
      await screenshot(run, page, 'update-offered');
      await tap(run, page, '#nightball-update-banner [data-pwa-apply]');
      await initialized(run, page, VERSION, 'updated');
      await assertMarker(run, page, prepared.settingsMarker, 'after public update');
      await screenshot(run, page, 'updated-v383');
      if (await page.locator('#nightball-update-result [data-pwa-result-close]').isVisible()) {
        run.updateConfirmation = await page.locator('#nightball-update-result').innerText();
        await tap(run, page, '#nightball-update-result [data-pwa-result-close]');
      }
      await latestNotice(run, page, VERSION);
      await publicMatch(run, page);
      await assertMarker(run, page, prepared.settingsMarker, 'after actual match UI');
      await waitForWorker(run, page, VERSION);
      await snapshot(run, page, 'final');
    });
    }
    assert(report.runs.every(run => run.result === 'PASS'), 'One or more public release sessions failed; inspect the report.');
  }
  report.result = 'PASS';
} catch (error) {
  report.result = 'FAIL'; report.error = error.stack || String(error); process.exitCode = 1;
  console.error(report.error);
} finally {
  clearInterval(heartbeat);
  if (activeContext) await activeContext.close();
  report.endedAt = new Date().toISOString();
  await persist();
  console.log(report.result, mode, replaceLatestReport ? reportPath : resolve(runDir, 'report.json'));
}
