// Regression tests for automatic and explicit PWA updates, using the real controller.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('dist/pwa-update.js', 'utf8');
const swSource = fs.readFileSync('dist/sw.js', 'utf8');
const index = fs.readFileSync('dist/index.html', 'utf8');
const app = fs.readFileSync('dist/app.js', 'utf8');
const version = Number(fs.readFileSync('VERSION', 'utf8'));
const tick = () => new Promise(resolve => setImmediate(resolve));

function item() {
  return {hidden: false, disabled: false, textContent: '', listeners: {},
    addEventListener(type, fn) {this.listeners[type] = fn;},
    click() {this.listeners.click?.();}};
}
async function scenario({controlled = true, playing = false, hasWorker = true,
  loaded = version, actual = loaded, remote = loaded, deferredBoot = false, href = 'https://example.test/bbg/', fail = false} = {}) {
  const docHandlers = {}, workerHandlers = {}, winHandlers = {}, timers = new Map();
  let mutation = () => {}, nextTimer = 0, reloads = 0, replacement = null, historyUrl = '', fetches = 0;
  let published = remote, networkFailure = fail, deferred = null, now = 100000;
  const nodes = new Map();
  const makeBanner = () => ({
    hidden: true, innerHTML: '', setAttribute() {},
    querySelector(selector) {if (!this[selector]) this[selector] = item();return this[selector];}
  });
  const game = {hidden: !playing};
  const manual = item(), current = item(), status = item();
  const settings = {'[data-pwa-check]': [manual], '[data-pwa-current]': [current], '[data-pwa-status]': [status]};
  const registration = {
    waiting: null, installing: null, listeners: {}, updates: 0, updatesHook: null,
    addEventListener(type, fn) {this.listeners[type] = fn;},
    async update() {this.updates++;this.updatesHook?.();}
  };
  const sw = hasWorker ? {
    controller: controlled ? {} : null,
    addEventListener(type, fn) {workerHandlers[type] = fn;},
    async register(url, options) {assert.equal(url, './sw.js');assert.equal(options.updateViaCache, 'none');return registration;}
  } : undefined;
  const doc = {
    readyState: deferredBoot ? 'interactive' : 'complete', hidden: false,
    body: {appendChild(el) {nodes.set(el.id, el);}},
    createElement: makeBanner,
    querySelectorAll(sel) {return settings[sel] || [];},
    getElementById(id) {return id === 'game' ? game : nodes.get(id);},
    addEventListener(type, fn) {docHandlers[type] = fn;}
  };
  const nav = {serviceWorker: sw, onLine: true};
  const location = {protocol: 'https:', href,
    reload() {reloads++;},
    replace(url) {replacement = url;reloads++;}
  };
  const timer = (fn, delay) => {timers.set(++nextTimer, {fn, delay});return nextTimer;};
  const context = {
    window: {addEventListener(type, fn) {winHandlers[type] = fn;}, setInterval() {}},
    document: doc, navigator: nav, location, URL, AbortController,
    history: {state: {kept: 1}, replaceState(state, unused, url) {assert.equal(state.kept, 1);historyUrl = url;location.href = url;}},
    MutationObserver: class {constructor(fn) {mutation = fn;} observe() {}},
    NightballReleases: [{version: loaded}], NightballAppVersion: deferredBoot ? undefined : actual,
    Date: {now: () => ++now},
    setTimeout: timer, clearTimeout: id => timers.delete(id),
    async fetch(url, options) {
      fetches++;assert.equal(options.cache, 'no-store');
      assert(new URL(url).searchParams.has('nb-update-check'));
      assert.equal(new URL(url).pathname, '/bbg/index.html');
      if (networkFailure) throw Error('offline');
      if (deferred) await deferred;
      return {ok: true, async text() {return '<script defer src="./release-notes.js?v='+published+'"></script>';}};
    }
  };
  vm.runInNewContext(source, context);
  if (deferredBoot) {
    assert.equal(nodes.size,0,'deferred updater waits until app module initializes');
    context.NightballAppVersion=actual;docHandlers.DOMContentLoaded();
  }
  await tick();await tick();
  const banner = nodes.get('nightball-update-banner'), result = nodes.get('nightball-update-result');
  return {
    registration, banner, result, manual, current, status, nav, sw,
    button: banner.querySelector('[data-pwa-apply]'), later: banner.querySelector('[data-pwa-later]'),
    get reloads() {return reloads;}, get replacement() {return replacement;}, get historyUrl() {return historyUrl;},
    get fetches() {return fetches;}, setRemote(v) {published = v;}, failNetwork() {networkFailure = true;},
    async poll() {now += 61000;docHandlers.visibilitychange();await tick();await tick();},
    menu() {game.hidden = true;mutation();}, match() {game.hidden = false;mutation();},
    controlChanged() {if(sw) sw.controller = {};workerHandlers.controllerchange?.();},
    async check() {docHandlers.click({target: {closest: () => manual}});await tick();await tick();},
    deferFetch(p) {deferred=p;}, fireTimeout(delay) {
      for (const [id, t] of [...timers]) if (t.delay === delay) {timers.delete(id);t.fn();}
    }
  };
}

(async () => {
  const active = await scenario();
  active.registration.waiting = {postMessage(message) {
    assert.equal(message.type, 'SKIP_WAITING');active.controlChanged();
  }};
  await active.poll();
  assert.equal(active.banner.hidden, false);
  active.match();assert.equal(active.banner.hidden, true);assert.equal(active.reloads, 0);
  active.menu();assert.equal(active.banner.hidden, false);
  active.button.click();assert.equal(active.reloads, 1);

  const postponed = await scenario();
  postponed.registration.waiting = {postMessage() {}};
  await postponed.poll();postponed.later.click();assert(postponed.banner.hidden);
  const first = await scenario({controlled: false});
  first.registration.waiting = {postMessage() {}};
  await first.poll();assert(first.banner.hidden);

  // Status accurately reports the deployed version, even without a worker.
  const latest = await scenario({hasWorker: false});
  assert.equal(latest.current.textContent,'v'+version);
  await latest.check();assert.equal(latest.status.textContent,'最新版です');
  assert.equal(latest.reloads,0);assert(!latest.manual.disabled);
  latest.nav.onLine=false;await latest.check();assert.match(latest.status.textContent,/通信接続/);
  const failure = await scenario();failure.failNetwork();await failure.check();
  assert.match(failure.status.textContent,/通信接続/);assert.equal(failure.reloads,0);
  const older = await scenario({remote:version-1});await older.check();
  assert.match(older.status.textContent,/維持/);assert.equal(older.reloads,0);

  const manual = await scenario({href:'https://example.test/bbg/?room=keep#anchor'});
  manual.setRemote(version+1);
  manual.registration.waiting = {postMessage(msg) {
    assert.equal(msg.type,'SKIP_WAITING');manual.controlChanged();
  }};
  await manual.check();assert.equal(manual.reloads,1);
  const url = new URL(manual.replacement);
  assert.equal(url.searchParams.get('nb-update-from'),String(version));
  assert.equal(url.searchParams.get('nb-update-target'),String(version+1));
  assert.equal(url.searchParams.get('room'),'keep');assert.equal(url.hash,'#anchor');
  manual.controlChanged();assert.equal(manual.reloads,1);
  // Confirm only the actual loaded release, not the advertised target.
  const updated = await scenario({loaded:version+2,href:manual.replacement,deferredBoot:true});
  assert.equal(updated.result.hidden,false);
  assert.equal(updated.result.querySelector('[data-pwa-result-text]').textContent,'v'+version+' → v'+(version+2)+' に更新しました');
  assert.equal(updated.current.textContent,'v'+(version+2));
  assert.equal(updated.historyUrl,'https://example.test/bbg/?room=keep#anchor');
  updated.result.querySelector('[data-pwa-result-close]').click();assert(updated.result.hidden);
  const notUpdated = await scenario({loaded:version+1,actual:version,href:manual.replacement});
  assert.match(notUpdated.result.querySelector('[data-pwa-result-text]').textContent,/更新できませんでした/);
  assert(!notUpdated.result.hidden);

  // v336-v339 shipped release notes newer than the initialized app.
  // A reload only counts as success when the intended build really boots.
  const obsolete = await scenario({loaded:version-1,actual:336,remote:version});
  await obsolete.check();assert.equal(new URL(obsolete.replacement).searchParams.get('nb-update-target'),String(version));
  const repaired = await scenario({loaded:version,actual:version,href:obsolete.replacement});
  assert.match(repaired.result.querySelector('[data-pwa-result-text]').textContent,/更新しました/);
  const partial = await scenario({loaded:version,actual:version-1,href:obsolete.replacement});
  assert.match(partial.result.querySelector('[data-pwa-result-text]').textContent,/更新できませんでした/);
  const uninitialized = await scenario({loaded:version+1,actual:0,href:manual.replacement});
  assert.match(uninitialized.result.querySelector('[data-pwa-result-text]').textContent,/確認できませんでした/);
  const fallback = await scenario({hasWorker:false});
  fallback.setRemote(version+1);await fallback.check();
  assert.equal(fallback.reloads,1);assert(fallback.replacement);
  const delayed = await scenario();
  delayed.setRemote(version+1);
  let installListener;
  const worker={state:'installing',addEventListener(_,fn){installListener=fn;},removeEventListener(){}};
  delayed.registration.installing=worker;
  await delayed.check();assert(delayed.manual.disabled);assert.equal(delayed.reloads,0);
  delayed.registration.waiting={postMessage(){delayed.controlChanged();}};
  worker.state='installed';installListener();await tick();await tick();
  assert.equal(delayed.reloads,1);
  const stalled = await scenario();stalled.setRemote(version+1);
  stalled.registration.waiting={postMessage(){}};
  await stalled.check();assert.equal(stalled.reloads,0);stalled.fireTimeout(12000);assert.equal(stalled.reloads,1);

  const during = await scenario({hasWorker:false});
  during.setRemote(version+1);
  let resolveFetch;during.deferFetch(new Promise(resolve=>{resolveFetch=resolve;}));
  await during.check();during.match();resolveFetch();await tick();await tick();
  assert.equal(during.reloads,0);assert.match(during.status.textContent,/試合終了後/);
  during.menu();assert.equal(during.reloads,1);
  const duringActivation = await scenario();duringActivation.setRemote(version+1);
  duringActivation.registration.waiting={postMessage(){}};
  await duringActivation.check();duringActivation.match();duringActivation.controlChanged();
  assert.equal(duringActivation.reloads,0);duringActivation.menu();assert.equal(duringActivation.reloads,1);
  const noWorkerAuto = await scenario({hasWorker:false,remote:version+1});
  assert.equal(noWorkerAuto.banner.hidden,false);
  const match = await scenario({playing:true,remote:version+1});
  await match.check();assert.equal(match.reloads,0);assert(match.manual.disabled);

  assert.equal(Number(app.match(/\bAPP_BUILD_VERSION\s*=\s*(\d+)/)?.[1]),version,'executed build matches deployed version');
  assert(app.includes('globalThis.NightballAppVersion=APP_BUILD_VERSION;'));
  for (const file of ['pwa-update.js','pwa-update.css','app.js','release-notes.js']) {
    assert(index.includes('./'+file+'?v='+version));assert(swSource.includes('./'+file+'?v='+version));
  }
  const start=app.indexOf(' function settingsScope(){'),end=app.indexOf(' // The edit hub owns',start);
  const ui={screen:'home',game:null,career:null,worldActive:false,modalKind:'',settings:{music:{cheer:70,results:60,overlap:20},customDifficulty:{bat:0,pitch:0,field:0,run:0},difficulty:'standard',language:'ja'},
    $:()=>null,modalTitle:(_,title)=>title,modal:markup=>{ui.markup=markup;},thumbPreview:()=>'',lightingField:()=>'',onlineMatchActive:()=>false,NightballReleases:[{version}],NightballUpdater:{refresh(){ui.refreshed=true;}}};
  vm.createContext(ui);vm.runInContext(app.slice(start,end)+';globalThis.openSettings=settingsModal;',ui);
  ui.openSettings();assert(ui.markup.includes('data-pwa-check')&&ui.markup.includes('v'+version)&&ui.refreshed);
  ui.screen='game';ui.game={phase:'aim',manualRunning:true,fieldSpeed:1};ui.openSettings();
  assert(!ui.markup.includes('data-pwa-check')&&ui.game.paused);
  assert(app.includes("const updateCard=inGame?'':")&&app.includes('data-pwa-check')&&app.includes('NightballUpdater?.refresh()'));
  assert(swSource.includes("'SKIP_WAITING'")&&!/self.addEventListener\('install',[^\n]*skipWaiting/.test(swSource));
  // Version checks are network-only and cannot return an old cached answer.
  const events={};let network=0,cacheMatches=0;
  const ctx={self:{addEventListener:(name,fn)=>events[name]=fn},URL,location:{origin:'https://example.test'},
    Request:class{constructor(req,opts){this.req=req;this.cache=opts.cache;}},
    fetch:async req=>{network++;assert.equal(req.cache,'no-store');throw Error('offline');},
    caches:{match:async()=>{cacheMatches++;return 'stale';}}};
  vm.runInNewContext(swSource,ctx);
  let response;events.fetch({request:{method:'GET',url:'https://example.test/bbg/index.html?nb-update-check=1'},respondWith:p=>response=p});
  await assert.rejects(response);assert.equal(network,1);assert.equal(cacheMatches,0);
  console.log('PASS: manual PWA version probe, latest/offline, waiting/failed worker, actual post-reload result, in-match deferral, first install and automatic detection');
})().catch(error=>{console.error(error);process.exitCode=1;});
