// NIGHTBALL PWA updater: compare the published build, not just the worker cache.
(() => {
  'use strict';
  const sw = navigator.serviceWorker;
  const supported = /^https?:$/.test(location.protocol);
  const CHECK_INTERVAL = 10 * 60 * 1000;
  let current = 0;
  let registration = null, registerTask = null, workerCheck = null;
  let banner = null, resultBanner = null, result = '', resultDismissed = false;
  let updateAvailable = false, published = 0, dismissed = false;
  let checking = false, applying = false, reloading = false, awaitingControl = false;
  let prepared = false, pendingReload = false, manualTarget = 0, activationTimer;
  let hasController = Boolean(sw?.controller), autoChecking = false, lastProbe = -Infinity;
  let offlineTimer=null;
  let status = '', statusMessage = '', statusParams = [];
  const tr = (message, ...params) => (globalThis.NightI18n?.text(message) || message)
    .replace(/\{(\d+)\}/g, (_, index) => params[Number(index)] ?? '');
  const inGame = () => {
    const game = document.getElementById('game');
    return Boolean(game && !game.hidden);
  };
  const busy = () => checking || applying || prepared || pendingReload || reloading;
  const currentText = () => current ? 'v' + current : '—';
  function scheduleOffline(){
    clearTimeout(offlineTimer);offlineTimer=null;
    if(document.hidden||inGame()){
      sw?.controller?.postMessage?.({type:'PAUSE_OFFLINE'});return;
    }
    offlineTimer=setTimeout(()=>{
      offlineTimer=null;
      if(!document.hidden&&!inGame()&&navigator.onLine!==false)sw?.controller?.postMessage?.({type:'WARM_OFFLINE'});
    },15000);
  }

  function refresh() {
    for (const el of document.querySelectorAll('[data-pwa-current]')) el.textContent = currentText();
    for (const el of document.querySelectorAll('[data-pwa-status]')) el.textContent = statusMessage ? tr(statusMessage, ...statusParams) : status;
    for (const button of document.querySelectorAll('[data-pwa-check]')) {
      button.disabled = busy() || inGame();
      button.textContent = busy() ? tr('更新を確認中…') : tr('手動更新');
    }
  }
  function setStatus(message, ...params) {
    statusMessage = message;statusParams = params;status = tr(message, ...params);
    refresh();
  }
  function showNotice() {
    refresh();
    if (!banner || !resultBanner) return;
    const showResult = Boolean(result && !resultDismissed && !inGame());
    resultBanner.hidden = !showResult;
    resultBanner.querySelector('[data-pwa-result-text]').textContent = result;
    banner.hidden = showResult || !updateAvailable || dismissed || inGame();
    const button = banner.querySelector('[data-pwa-apply]');
    button.disabled = busy();
    button.textContent = busy() ? tr('更新を準備中…') : tr('更新する');
  }
  function updateReady(fromPublished = false) {
    if (!hasController && !fromPublished) return; // First offline install isn't an update.
    if (!updateAvailable) dismissed = false;
    updateAvailable = true;
    showNotice();
  }

  // The version is read from the deployed page, not GitHub's source branch.
  // A unique URL and no-store prevent a stale HTTP or service-worker cache hit.
  async function readPublishedVersion() {
    const url = new URL('./index.html', location.href);
    url.searchParams.set('nb-update-check', String(Date.now()));
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 10000);
    try {
      const response = await fetch(url.href, {cache: 'no-store', credentials: 'same-origin', signal: abort.signal});
      if (!response.ok) throw Error('update HTTP ' + response.status);
      const html = await response.text();
      const version = Number(html.match(/<script\b[^>]*\bsrc=["'](?:\.\/)?release-notes\.js\?v=(\d+)["']/i)?.[1]);
      if (!Number.isSafeInteger(version) || version <= 0) throw Error('invalid release');
      return version;
    } finally {clearTimeout(timer);}
  }
  function withTimeout(promise, ms) {
    let timer;
    return Promise.race([promise, new Promise(resolve => {timer = setTimeout(() => resolve(null), ms);})])
      .finally(() => clearTimeout(timer));
  }
  function watchInstalling(worker) {
    if (!worker) return;
    const check = () => {
      if (worker.state === 'installed' && sw?.controller) updateReady();
    };
    worker.addEventListener('statechange', check);
    check();
  }
  function ensureRegistration() {
    if (!supported || !sw) return Promise.resolve(null);
    if (registration) return Promise.resolve(registration);
    if (!registerTask) registerTask = (async () => {
      try {
        registration = await sw.register('./sw.js', {updateViaCache: 'none'});
        registration.addEventListener('updatefound', () => watchInstalling(registration.installing));
        if (registration.installing) watchInstalling(registration.installing);
        if (registration.waiting) updateReady();
        return registration;
      } catch (_) {return null;}
      finally {registerTask = null;}
    })();
    return registerTask;
  }
  function updateWorker(reg) {
    if (!reg) return Promise.resolve();
    if (!workerCheck) workerCheck = Promise.resolve().then(() => reg.update()).catch(() => {}).finally(() => {workerCheck = null;});
    return workerCheck;
  }
  function waitForInstall(worker) {
    if (!worker || ['installed','activated','redundant'].includes(worker.state)) return Promise.resolve();
    let check;
    return withTimeout(new Promise(resolve => {
      check = () => {if (['installed','activated','redundant'].includes(worker.state)) resolve();};
      worker.addEventListener('statechange', check);
      check();
    }), 20000).finally(() => worker.removeEventListener('statechange', check));
  }

  // Keep the request in the reload URL so even browsers with blocked storage
  // can report the outcome. Remove only our parameters on the next load.
  function reportReload() {
    try {
      const url = new URL(location.href);
      const from = Number(url.searchParams.get('nb-update-from'));
      const target = Number(url.searchParams.get('nb-update-target'));
      if (!from || !target || !url.searchParams.has('nb-update-reload')) return;
      for (const key of ['nb-update-from','nb-update-target','nb-update-reload']) url.searchParams.delete(key);
      try {history.replaceState(history.state, '', url.href);} catch (_) {}
      result = current >= target && current > from
        ? tr('v{0} → v{1} に更新しました', from, current)
        : current ? tr('更新できませんでした。現在は v{0} です。再度お試しください。', current)
        : tr('更新後のバージョンを確認できませんでした。再度お試しください。');
      status = result;
    } catch (_) {}
  }
  function reloadWhenSafe() {
    pendingReload = true;
    if (reloading || inGame()) return;
    reloading = true;
    pendingReload = false;
    clearTimeout(activationTimer);
    // No caches, localStorage, sessionStorage or IndexedDB are deleted.
    if (manualTarget > current && current) {
      const url = new URL(location.href);
      url.searchParams.set('nb-update-from', String(current));
      url.searchParams.set('nb-update-target', String(manualTarget));
      url.searchParams.set('nb-update-reload', String(Date.now()));
      location.replace(url.href);
    } else location.reload();
  }
  function applyPrepared() {
    if (inGame() || reloading) return;
    prepared = false;
    const waiting = registration?.waiting;
    if (!waiting) {reloadWhenSafe();return;} // Fresh network page, even if SW install failed.
    applying = true;
    awaitingControl = true;
    showNotice();
    try {waiting.postMessage({type: 'SKIP_WAITING'});}
    catch (_) {
      awaitingControl = false;
      applying = false;
      if (manualTarget) reloadWhenSafe();
      else showNotice();
      return;
    }
    activationTimer = setTimeout(() => {
      if (reloading || pendingReload) return;
      applying = false;awaitingControl = false;
      // Already verified the published page in a manual check. If worker
      // activation stalled, try the network navigation instead of hanging.
      if (manualTarget) reloadWhenSafe();
      else showNotice();
    }, 12000);
  }

  async function manualCheck() {
    if (busy() || inGame()) return;
    resultDismissed = true;
    if (!supported || navigator.onLine === false || !current) {
      setStatus('更新を確認できませんでした。通信接続をご確認ください。');
      showNotice();return;
    }
    checking = true;
    setStatus('更新を確認中…');
    showNotice();
    try {
      const latest = await readPublishedVersion();
      published = latest;
      if (latest <= current) {
        updateAvailable = false;dismissed = false;
        setStatus(latest === current ? '最新版です' : '公開版は v{0} です。現在のバージョンは維持します。', latest);
        return;
      }
      manualTarget = latest;
      setStatus('v{0} への更新を準備中…', latest);
      const reg = await withTimeout(ensureRegistration(), 5000);
      if (reg) {
        await withTimeout(updateWorker(reg), 8000);
        if (reg.installing) await waitForInstall(reg.installing);
      }
      prepared = true;
    } catch (_) {
      manualTarget = 0;
      setStatus('更新を確認できませんでした。通信接続をご確認ください。');
    } finally {
      checking = false;
      if (prepared) {
        if (inGame()) setStatus('試合終了後に更新します');
        else applyPrepared();
      }
      showNotice();
    }
  }

  function onScreenChanged() {
    scheduleOffline();
    if (!inGame()) {
      if (pendingReload) reloadWhenSafe();
      else if (prepared && !checking) applyPrepared();
    }
    showNotice();
  }
  async function checkForUpdates() {
    if (!supported || document.hidden || navigator.onLine === false || busy() || autoChecking) return;
    autoChecking = true;
    try {
      const reg = await withTimeout(ensureRegistration(), 5000);
      if (reg) {
        await withTimeout(updateWorker(reg), 8000);
        if (reg.waiting) updateReady();
      }
      // Some releases are already published but their worker has not yet
      // installed (or registration failed). Detect that case as well.
      if (current && Date.now() - lastProbe >= 60000) {
        lastProbe = Date.now();
        const latest = await readPublishedVersion();
        if (latest > current) {published = latest;updateReady(true);}
      }
    } catch (_) {
      // Offline/failed check leaves the cached game usable.
    } finally {autoChecking = false;}
  }

  function init() {
    // DOMContentLoaded also waits for app.js's module initialization. Do
    // not claim a successful update from release-note metadata alone.
    current = Number(globalThis.NightballAppVersion) || 0;
    banner = document.createElement('section');
    banner.id = 'nightball-update-banner';banner.hidden = true;
    banner.setAttribute('role', 'status');banner.setAttribute('aria-live', 'polite');
    banner.innerHTML = '<div class="nightball-update-copy"><strong>新しいNIGHTBALLが利用できます</strong><span>セーブデータはそのまま。試合中は更新を保留します。</span></div><div class="nightball-update-actions"><button type="button" data-pwa-apply>更新する</button><button type="button" data-pwa-later aria-label="更新をあとで行う">あとで</button></div>';
    banner.querySelector('[data-pwa-apply]').addEventListener('click', () => {
      if (inGame() || busy()) return;
      if(published>current&&!registration?.waiting)manualCheck();
      else{if(published>current)manualTarget=published;prepared=true;applyPrepared();}
    });
    banner.querySelector('[data-pwa-later]').addEventListener('click', () => {dismissed = true;showNotice();});
    document.body.appendChild(banner);
    resultBanner = document.createElement('section');
    resultBanner.id = 'nightball-update-result';resultBanner.hidden = true;
    resultBanner.setAttribute('role', 'status');resultBanner.setAttribute('aria-live', 'polite');
    resultBanner.innerHTML = '<div class="nightball-update-copy"><strong data-pwa-result-text></strong></div><button type="button" data-pwa-result-close>OK</button>';
    resultBanner.querySelector('[data-pwa-result-close]').addEventListener('click', () => {resultDismissed = true;showNotice();});
    document.body.appendChild(resultBanner);
    reportReload();
    document.addEventListener('click', event => {
      if (event.target.closest('[data-pwa-check]')) manualCheck();
    });
    const game = document.getElementById('game');
    if (game && typeof MutationObserver !== 'undefined') {
      new MutationObserver(onScreenChanged).observe(game, {attributes: true, attributeFilter: ['hidden']});
    }
    sw?.addEventListener('controllerchange', () => {
      scheduleOffline();
      const first = !hasController;hasController = true;
      if (awaitingControl) {awaitingControl = false;reloadWhenSafe();}
      else if (first) return;
      else updateReady();
    });
    document.addEventListener('visibilitychange', () => {
      scheduleOffline();
      if (!document.hidden) {onScreenChanged();checkForUpdates();}
    });
    window.addEventListener('focus', checkForUpdates);
    window.addEventListener('online', checkForUpdates);
    window.setInterval(checkForUpdates, CHECK_INTERVAL);
    showNotice();
    scheduleOffline();
    checkForUpdates();
  }
  globalThis.NightballUpdater = {refresh, check: manualCheck};
  // Defer scripts execute at readyState=interactive BEFORE later modules.
  // Wait for DOMContentLoaded so app.js has reported its actual build.
  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init, {once: true});
})();
