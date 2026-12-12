// Pitch feel contract, updated for measured radar values (v193+) and R4.
// pitchSpec keeps physical km/h. createPitch applies the 1.22 feel map only
// to flight duration; the plate target and measured maximum stay honest.
// Current CPU outcomes are compared against the same engine with only the
// new ordinary-match contact/curve response disabled, using paired seeds.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
global.window = global;
for (const file of ['ratings-data.js', 'players.js', 'pennant.js', 'game.js'])
  vm.runInThisContext(fs.readFileSync(__dirname + '/../dist/' + file, 'utf8'), { filename: file });
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const near = (a, b, tol = .15) => Math.abs(a - b) <= tol;

// ---------- the stretch map itself ----------
{
  const S = NightGame.stretchPitchSpeed;
  assert(near(S(150), 155.72), 'a 150 km/h pitch stretches to ~155.7, got ' + S(150));
  assert(near(S(124), 124), 'the pivot does not move');
  assert(near(S(109), 105.7), 'a 109 km/h pitch drops to ~105.7, got ' + S(109));
  assert(near(S(101), 95.98), 'a 101 km/h slow pitch drops to ~96.0, got ' + S(101));
  assert.equal(S(60), 70, 'the floor guards generated pitchers with very low raw speeds');
  assert(S(155) > S(140) && S(140) > S(124) && S(124) > S(100), 'the map is monotone: individual differences survive');
  assert(near(S(155) - S(140), 15 * 1.22), 'the gap between two pitchers widens by the stretch factor');
}

// ---------- physical radar and independent feel map ----------
{
  const p = { velocity: 150, movement: 82, control: 70, hand: 'R', pitches: ['fast', 'slider', 'curve'] };
  const fast = NightGame.pitchSpec(p, 'fast'), slider = NightGame.pitchSpec(p, 'slider'), curve = NightGame.pitchSpec(p, 'curve');
  assert.equal(fast.speed,150,'physical fastball speed is not inflated by the feel map');
  assert(near(slider.speed,150*129/148),'slider radar uses physical set speed');
  assert(near(curve.speed,150*108/148),'curve radar uses physical set speed');
  assert(NightGame.stretchPitchSpeed(fast.speed)-NightGame.stretchPitchSpeed(curve.speed)>fast.speed-curve.speed+5,'perceived fastball/curve gap widens without changing radar');
  // movement 82 -> break scale 1, spin at baseline -> Magnus factor 1,
  // so the spec break is the type break times exactly the v183 scale.
  assert(near(slider.bx, .85 * 1.3, .01) && near(slider.by, .13 * 1.3, .01), 'slider break is x1.30, got ' + slider.bx + '/' + slider.by);
  assert(near(fast.by, -.10 * 1.3, .01), 'even the fastball\'s small rise scales, got ' + fast.by);
  assert(near(Math.hypot(curve.bx, curve.by), Math.hypot(-.50, .95) * 1.3, .02), 'curve break magnitude is x1.30');
}

// ---------- roster-wide: range widened, chart levels unchanged ----------
{
  let fastMax = 0, slowMin = 1e9;
  for (const club of Object.values(NightPlayers.rosters)) for (const p of club.pitchers || []) {
    for (const id of p.pitches || []) {
      const s = NightGame.pitchSpec(p, id), h = Math.hypot(s.bx, s.by);
      if (id === 'fast') fastMax = Math.max(fastMax, s.speed); else slowMin = Math.min(slowMin, s.speed);
      // The deck level with the v183 divisor (23.4) on the scaled
      // break must equal the pre-v183 level (divisor 18 on the
      // unscaled break) for every pitch in the game.
      const now = Math.max(1, Math.min(7, Math.round(h * 82 / 23.4)));
      const before = Math.max(1, Math.min(7, Math.round(h / 1.3 * 82 / 18)));
      assert.equal(now, before, `chart level preserved for ${p.name}/${id}`);
    }
  }
  assert(fastMax>150&&fastMax<155,'physical roster fastball range remains calibrated, got '+fastMax);
  assert(slowMin>99&&slowMin<103,'physical slow-pitch range remains calibrated, got '+slowMin);
}

// ---------- paired fixed-seed outcome bands (CPU batting) ----------
{
  const FAIR = new Set(['single', 'double', 'triple', 'hr', 'groundout', 'flyout', 'forceout', 'doubleplay', 'sacrifice', 'sacrificefly', 'buntout', 'buntsingle']);
  function sample(quality){const agg = { pitches: 0, swings: 0, whiffs: 0, fouls: 0, fair: 0, pa: 0, k: 0, h: 0 };
  for (let seed = 1; seed <= 200; seed++) {
    const pitcherIdx = seed % 6, restore = Math.random;
    Math.random = mulberry32(seed * 7919 + pitcherIdx * 131);
    try {
      const g = new NightGame('match', 'standard', () => {}, { qualityMatch:quality,userHome: true, innings: 3, pitcher: pitcherIdx, weather: 'clear',wind:0,conditionSeed:'pitch-feel-'+seed });
      g.autoDefense = true;
      const oc = g.completePitch.bind(g);
      g.completePitch = kind => {
        if (g.pitch) {
          agg.pitches++;
          if (g.pitch.swung) agg.swings++;
          if (kind === 'miss' && g.pitch.swung) agg.whiffs++;
          else if (kind === 'foul') agg.fouls++;
          else if (FAIR.has(kind)) agg.fair++;
        }
        return oc(kind);
      };
      const oe = g.endAtBat.bind(g);
      g.endAtBat = (kind, runs = 0, sim = false) => {
        agg.pa++;
        if (kind === 'strikeout') agg.k++;
        if (['single', 'double', 'triple', 'hr'].includes(kind)) agg.h++;
        return oe(kind, runs, sim);
      };
      let steps = 0;
      while (steps++ < 60000) { g.update(50); if (g.half === 'bottom' || g.phase === 'change' || g.inning > 1) break; }
      assert(steps < 60000, 'seed ' + seed + ' finished its half');
    } finally { Math.random = restore; }
  }
  return agg;}
  const before=sample(false),after=sample(true),rates=a=>({whiff:a.whiffs/a.swings,k:a.k/a.pa,hit:a.h/a.pa});
  const a=rates(before),b=rates(after);
  for(const key of ['whiff','k','hit'])assert(Math.abs(a[key]-b[key])<.05,'paired CPU '+key+' rate changes by less than 5 percentage points: '+JSON.stringify({before:a,after:b}));
  assert(after.pa>=600&&after.swings>500&&after.fair>0&&after.h>0,'real CPU plate appearances complete with hits and fair balls');
  console.log('pitch-feel paired CPU rates (H/PA, K/PA, whiff/swing)',JSON.stringify({before,after,ratesBefore:a,ratesAfter:b}));
}

// ---------- version pins ----------
{
  const index = fs.readFileSync(__dirname + '/../dist/index.html', 'utf8');
  const sw = fs.readFileSync(__dirname + '/../dist/sw.js', 'utf8');
  for(const file of ['game','app']){const pin=index.match(new RegExp('\\./'+file+'\\.js\\?v=([0-9]+)'))?.[0];assert(pin&&Number(pin.split('=')[1])>=193,'current '+file+' is versioned');assert(sw.includes(pin),'SW uses the same '+file+' URL');}
  assert(/nightball-v[0-9]+/.test(sw),'SW cache is release scoped');
}
console.log('pitch-feel-v183: all assertions passed');
