# Stage 4 physics / 工程4

開始 2026-12-06 JST、配布基準 v0.22.58。Web v323 pinned 496de56e013247e0a0bbe33febdc9d37eab91d0f。

## 順序
4-01/02 投球基準 → 4-03/04 打撃/打球 → 4-05/06 球場/地面/天候 → 4-07 捕球 → 4-08 総合回帰・節目公開。

## 4-01/02 初回
Web field x/y horizontal, z height; native x/z horizontal, y height. Web pitchAt uses logical x/y (down-positive) and normalized progress u, not SI projectile position. PlateView maps native zone half width .216 m and half height .44 m to visual .68/.62; preserve invertible aiming. Both field integration steps 1/120 s; Web pitch duration is ms, physical km/h separate from pace. Standard base 900 ms; casual 1150/pro 760; stretch pivot 124, multiplier 1.22, pace above 135. Pitch break scale 1.3, hand sign, knuckle flutter. Native current six-pitch SI integrator has different path and time; do not change blindly, preserve actual release/plate/ABS/swing timing.

Implement isolated reference model for all 21 Web types, neutral velocity 148 movement 82, R/L, six progress samples 0/.25/.5/.75/1/1.24 = 252 cases. Compare actual Web pitchSpec/pitchAt and duration formula against native reference (kmh .001, rpm exact, bend/position .0001 logical, duration .001 ms). Existing 14 physics comparisons and all stage3 quick gates retained; ball_sim_test added to quick. CI pending. Reference not yet live, no added selectable pitches or roster change; next integrate using actual native release and consistent predicted/observed paths, measure gameplay timing and preserve stage3 rules. No version bump/APK for reference-only work. Full 4-01/02 remain open; no physical-device claim.
