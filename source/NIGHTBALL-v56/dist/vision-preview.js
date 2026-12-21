import { portrait } from './venue-vision.js?v=390';
import * as T from './vendor/three.module.min.js';
import { panels, venues } from './vision-panels.js?v=390';
import { drawPanel, scenes, visionState } from './vision-display.js?v=412';

const roles = {
  main: 'メイン',
  home: '右側・打者',
  away: '左側・投手',
  lineup: '打順・スコア',
  aux: 'サブ',
  ribbon: '帯状LED',
  portrait: '縦型',
};
function aim(r, p, view) {
  const camera = r.camera;
  camera.clearViewOffset();
  const origin = { bat: [1.3, 2.3, 5], pitch: [-1.6, 2.7, -21], field: [44, 7, -88] }[view];
  camera.position.set(...origin);
  camera.near = 5;
  const center = p.center.clone();
  // A curved ring's bounding box can be centred in mid-air above the infield.
  // Aim at the actual centre segment, not the box centre.
  if (p.repeat > 1) {
    const attr = p.mesh.geometry.attributes;
    let nearest = Infinity;
    for (let i = 0; i < attr.uv.count; i++) {
      const delta = Math.abs(attr.uv.getX(i) - 0.5);
      if (delta < nearest) {
        nearest = delta;
        center.fromBufferAttribute(attr.position, i).applyMatrix4(p.mesh.matrixWorld);
        center.y = p.center.y;
      }
    }
  }
  const span = p.height * Math.max(1, p.aspect / camera.aspect);
  const fov = (2 * Math.atan((span * 0.75) / Math.max(1, camera.position.distanceTo(center))) * 180) / Math.PI;
  camera.fov = Math.max(10, Math.min(76, fov));
  camera.lookAt(center);
  camera.updateProjectionMatrix();
}

export function openVisionPreview({ renderer: r, clubs, settings, modal, modalTitle }) {
  const labels = { park: '球場', panel: '画面', scene: '演出', view: '視点', away: '先攻', home: '後攻' };
  modal(
    modalTitle('', '球場ビジョン') +
      '<div id="vp-controls">' +
      Object.entries(labels)
        .map(([id, label]) => '<label>' + label + '<select id="vp-' + id + '"></select></label>')
        .join('') +
      '</div>' +
      '<div id="vp-stage"><div id="vp-flat"></div><span id="vp-status" role="status"></span></div>' +
      '<div id="vp-footer"><small id="vp-info"></small><button id="vp-play" type="button">再生</button></div>',
    'vision-preview',
  );
  const el = (id) => document.getElementById('vp-' + id);
  const options = (id, items, value) => {
    const select = el(id);
    select.replaceChildren();
    for (const [key, label] of items) select.add(new Option(label, key));
    if (value != null && [...select.options].some((o) => o.value === value)) select.value = value;
  };
  const teams = clubs.map((c) => [c.id, c.name]);
  options('away', teams, settings.matchOpponent);
  options('home', teams, settings.matchTeam || teams.find(([id]) => id !== el('away').value)?.[0]);
  options(
    'park',
    Object.entries(venues).map(([id, [label]]) => [id, label]),
    'tokyo-dome',
  );
  options('scene', Object.entries(scenes), 'score');
  options('view', [
    ['front', '正面'],
    ['zoom', '正面拡大'],
    ['bat', '打席から'],
    ['pitch', 'マウンドから'],
    ['field', '外野から'],
  ]);
  const stage = el('stage'),
    flat = el('flat'),
    status = el('status');
  const anchor = document.createComment('vision preview');
  const original = r.camera?.clone();
  const initialHidden = r.canvas.hidden;
  let g,
    faces,
    selected,
    canvases,
    serial = 0,
    ready = false,
    closed = false,
    timer,
    started = 0,
    active = false,
    lastTick = -1,
    seenRevision;
  function pick() {
    faces = panels(el('park').value);
    const list = faces.map((p) => [
      p.index,
      roles[p.role] + (p.name.startsWith('Aux') ? ' ' + p.name.slice(-2) : ''),
    ]);
    if (faces[0].id === 'tokyo-dome') list.unshift(['all', '左右＋中央']);
    options('panel', list, '0');
  }
  function sample(tick) {
    return { mode: el('scene').value, sample: true, tick, slot: Math.floor(tick / 15) % 9 };
  }
  function render(tick) {
    const state = sample(tick);
    if (ready) {
      r.resize();
      r.visionPreview = state;
      const p = r.realBoards?.find((p) => p.index === (selected.length === 1 ? selected[0].index : 0));
      if (!p) return;
      aim(r, p, el('view').value);
      if (selected.length === 3) {
        r.camera.fov = Math.min(85, r.camera.fov * 3.8);
        r.camera.updateProjectionMatrix();
      }
      r.renderScene(g);
    } else if (canvases) {
      const s = visionState(g, state);
      canvases.forEach((canvas, i) => drawPanel(canvas, selected[i], s, r));
    }
    seenRevision = r.visionRevision;
  }
  // Playing from the normal scoreboard walks through a short sequence of sample events.
  const sequence = ['score','pitch','duel','full','zone','walk','steal','steal-out','strikeout','relief','single','replay','defense','pinch-hit','double','triple','chance','sacfly','loaded','slam','next','last','walkoff','final'];
  let demo = false;
  function step() {
    if (closed) return;
    if (!document.hidden) {
      const tick = active ? Math.floor((performance.now() - started) * 0.015) : 0;
      if (active && tick >= (el('scene').value === 'lineup' ? 135 : 32)) {
        const next = demo && sequence[sequence.indexOf(el('scene').value) + 1];
        if (next) {
          started = performance.now();
          el('scene').value = next;
          lastTick = 0;
          render(0);
        } else {
          if (demo) el('scene').value = 'score';
          play(false);
          render(0);
        }
      } else if ((active && tick !== lastTick) || seenRevision !== r.visionRevision) {
        lastTick = tick;
        render(tick);
      }
    }
    timer = setTimeout(step, active ? 55 : 180);
  }
  function play(value) {
    active = value;
    demo = value && el('scene').value === 'score';
    started = performance.now();
    lastTick = -1;
    el('play').textContent = value ? '停止' : el('scene').value === 'score' ? '連続再生' : '再生';
  }
  function restore() {
    if (anchor.parentNode) anchor.replaceWith(r.canvas);
    if (original) {
      r.camera.copy(original);
      r.width = r.height = 0;
    }
    r.canvas.hidden = initialHidden;
    delete r.visionPreview;
    ready = false;
  }
  async function update(id) {
    const version = ++serial;
    play(false);
    el('play').disabled = true;
    status.textContent = '';
    if (id === 'park') pick();
    if (['park', 'away', 'home'].includes(id)) {
      const team = (key) => clubs.find((c) => c.id === el(key).value);
      const park = NightPlayers.parks.find((p) => p.id === el('park').value);
      const away = team('away'),
        home = team('home');
      const order = (c) => settings.matchLineups?.[c.id] || {};
      g = new NightGame('match', 'standard', () => {}, {
        clubs: { home, away },
        userHome: true,
        park: park.id,
        parkDefinition: park,
        weather: 'clear',
        wind: 0,
        crowdAttendance: 'full',
        order: order(home).order,
        fielding: order(home).fielding,
        pitcher: order(home).pitcher,
        opponentPitcher: order(away).pitcher,
      });
      g.lineups.away = NightGame.arrangeLineup(away, order(away).order, order(away).fielding);
      g.phase = 'aim';
      g.conditionSeed = 'vision-preview';
      for (const club of [away, home]) r.loadClubLogo?.(club);
      ready = false;
    }
    const panel = el('panel').value,
      view = el('view').value;
    selected = panel === 'all' ? [faces[1], faces[0], faces[2]] : [faces[Number(panel)]];
    const ratio = selected.reduce((sum, p) => sum + p.aspect, 0);
    const flatView = view === 'front' || view === 'zoom';
    const repeat = selected[0].repeat;
    el('info').textContent = 'サンプル表示　' + (repeat > 1 ? '帯の1区間 × ' + repeat : ratio.toFixed(2) + ' : 1');
    stage.dataset.view = view;
    flat.hidden = !flatView;
    stage.style.setProperty('--flat-height', Math.min(390, Math.ceil(stage.clientWidth / ratio) + 28) + 'px');
    if (flatView) {
      restore();
      flat.style.setProperty('--ratio', ratio);
      flat.style.setProperty('--scale', selected.length === 3 ? ratio / selected[1].aspect : 1.7);
      if (view === 'zoom') el('info').textContent = '拡大表示　スクロールで移動';
      canvases = selected.map((p) => {
        const c = document.createElement('canvas');
        const h = Math.min(800, 2048 / p.aspect);
        c.height = Math.round(h);
        c.width = Math.round(h * p.aspect);
        c.style.width = (p.aspect / ratio) * 100 + '%';
        return c;
      });
      flat.replaceChildren(...canvases);
      render(0);
      stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
      stage.scrollTop = 0;
    } else {
      canvases = null;
      if (!r.prepareMatch || !r.camera) {
        status.textContent = 'この端末では正面表示をご利用ください';
        return;
      }
      if (!ready) {
        status.textContent = '球場を準備中…';
        if (!anchor.parentNode) {
          r.canvas.before(anchor);
          stage.prepend(r.canvas);
        }
        r.canvas.hidden = true;
        try {
          await r.prepareMatch(g);
          if (version !== serial) return;
          if (!r.realBoards?.length) throw new Error('3D unavailable');
          r.canvas.hidden = false;
          r.visionPreview = sample(0);
          r.render(g, 0);
          ready = true;
          status.textContent = '';
        } catch {
          if (version === serial) {
            restore();
            status.textContent = '3D表示を読み込めませんでした。正面表示をご利用ください';
          }
          return;
        }
      }
      render(0);
    }
    el('play').disabled = !!settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (el('play').disabled) el('play').textContent = '静止表示';
  }
  el('controls').addEventListener('change', (e) => update(e.target.id.slice(3)));
  el('play').addEventListener('click', () => play(!active));
  const resize = new ResizeObserver(() => {
    if (closed) return;
    if (ready) render(Math.max(lastTick, 0));
    else if (selected)
      stage.style.setProperty(
        '--flat-height',
        Math.min(390, Math.ceil(stage.clientWidth / selected.reduce((sum, p) => sum + p.aspect, 0)) + 28) + 'px',
      );
  });
  resize.observe(stage);
  update('park');
  step();
  return () => {
    closed = true;
    serial++;
    clearTimeout(timer);
    resize.disconnect();
    restore();
  };
}

// The match loop stops during the inning break and the result dialog.
// Each card uses the same model, helmet and kit as the stadium board.
function drawDueUp(parent, r, g) {
  const side = g.side, order = g.lineups[side], first = g.battingIndex[side];
  const cards = [...parent.querySelectorAll('.due-model')].map((cell, i) => {
    const player = order[(first + i) % order.length];
    const canvas = document.createElement('canvas');
    canvas.className = 'vision-summary';
    canvas.width = canvas.height = 224;
    canvas.setAttribute('aria-hidden', 'true');
    cell.appendChild(canvas);
    return { player, canvas };
  });
  function paint(left) {
    if (!parent.isConnected || g.phase !== 'change') return;
    for (const { player, canvas } of cards) {
      const c = canvas.getContext('2d');
      c.clearRect(0, 0, 224, 224);
      const model = r.visionPhoto?.(g, side, player);
      if (model) c.drawImage(model, 0, 0, 224, 224);
      else if (!globalThis.NightDrawRosterCard?.(c, g, side, player, null, 'neutral', 0, 0, 224))
        portrait(c, g.teams[side], player, 0, 0, 224, 224, side, g.uniformKits?.[side], true, g.conditionSeed);
    }
    // The shared studio allows only one pending GPU readback at a time.
    if (left && r.photoPending) r.photoPending.then(() => paint(left - 1));
  }
  paint(4);
}

export function summaryPanel(parent, r, g, mode, hero) {
  if (!parent) return;
  if (mode === 'next') return drawDueUp(parent, r, g);
  if (!venues[g.park?.id] || g.variety || g.realBoard) return;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 300;
  canvas.className = 'vision-summary';
  const state = visionState(g, { mode, hero });
  canvas.setAttribute('aria-label', '試合終了 ' + (state.mvp?.name || ''));
  parent.appendChild(canvas);
  drawPanel(canvas, { role: 'summary', aspect: 3.6, id: g.park.id }, state, r);
}
