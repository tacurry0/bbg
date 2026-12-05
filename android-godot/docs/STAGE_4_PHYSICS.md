# Stage 4 physics / 工程4

開始 2026-12-06 JST、配布基準 v0.22.58。Web v323 pinned 496de56e013247e0a0bbe33febdc9d37eab91d0f。

## 順序
4-01/02 投球基準 → 4-03/04 打撃/打球 → 4-05/06 球場/地面/天候 → 4-07 捕球 → 4-08 総合回帰・節目公開。

## 4-01/02 初回
Web field x/y horizontal, z height; native x/z horizontal, y height. Web pitchAt uses logical x/y (down-positive) and normalized progress u, not SI projectile position. PlateView maps native zone half width .216 m and half height .44 m to visual .68/.62; preserve invertible aiming. Both field integration steps 1/120 s; Web pitch duration is ms, physical km/h separate from pace. Standard base 900 ms; casual 1150/pro 760; stretch pivot 124, multiplier 1.22, pace above 135. Pitch break scale 1.3, hand sign, knuckle flutter. Native current six-pitch SI integrator has different path and time; do not change blindly, preserve actual release/plate/ABS/swing timing.

Implement isolated reference model for all 21 Web types, neutral velocity 148 movement 82, R/L, six progress samples 0/.25/.5/.75/1/1.24 = 252 cases. Compare actual Web pitchSpec/pitchAt and duration formula against native reference (kmh .001, rpm exact, bend/position .0001 logical, duration .001 ms). Existing 14 physics comparisons and all stage3 quick gates retained; ball_sim_test added to quick. CI pending. Reference not yet live, no added selectable pitches or roster change; next integrate using actual native release and consistent predicted/observed paths, measure gameplay timing and preserve stage3 rules. No version bump/APK for reference-only work. Full 4-01/02 remain open; no physical-device claim.

## 4-01/02 実投球統合
基準比較 #47559032481 全成功（252ケース）。BallSim actual step uses normalized Web pitchAt mapped to SI zone, actual native hand release, linear longitudinal progress; exact analytic plate crossing shared by forecast/CPU/ABS. Radar km/h separate from Web duration (base 900, match difficulty 0=1150, 1=900, >=2=760; native assist/auto speed retained). Roster speed overrides, fatigue and break scale preserved, existing six selectable pitches unchanged; engine supports all 21 for direct regression. Terminate at progress 1.24 or ground. Swing timing feedback uses same duration; existing native distance/contact windows retained until 4-03. Add 252 actual step samples vs Web and plate/termination checks. Existing hit/field and save rules unchanged. No APK/version change this increment. CI pending; live trajectory and feel not yet device-confirmed. Later check player-specific movement/spin/pace and extreme ground paths; stage4 not complete.

## 4-03/04 first live batting integration
Previous live pitch CI #47559657740 all success including 252 reference and 252 live pitch rows. Preserve tested native contact acceptance and assist windows; use Web v323 ordinary contact quality, exit speed, off-center loss, spray, launch and contact spin formula on accepted contact. Left/right batting and CPU direction connected. Deterministic midpoint RNG (no extra random noise) chosen to preserve native fixed-seed replay and 1x/2x regression. Current native contact radius/timing, CPU skill, roster matchup and special career/derby traits are not exact Web equivalence. Ground ball fair decision deferred until base line or stop, fair pickup locks result, first landing beyond bases resolves, fence crossing sampled by bisection and no HR after bounce. Existing park geometry and wet surfaces deferred to 4-05/06; full foul pole/territory and catch checks remain. 36 source attempt/spin comparisons added with controlled normalized input; CI pending. No APK/version bump.

### 4-03/04 comparison fixture correction
#47560086104: import/affected regression and Web rules passed; physics diagnostic stopped on GDScript type inference for `logical` in the new batting fixture (Array iteration yields Variant). Explicit Vector2 annotation; no game behavior or tolerance changes. Retry quick CI before 4-05/06.
