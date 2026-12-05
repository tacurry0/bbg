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

## 4-05/06 first venue and surface integration
#47560523842 all steps passed including batting comparison. Use generated Web 97-sample radii/heights mirrored into native coordinates, no render-only radial distortion. Actual fence crossing, normal/tangent reflection, pole contact and bounced clearance DOUBLE. Ground factors per surface, custom roll/bounce and rain, park wind and indoor suppression; export metadata extended. Quick synthetic fence/surface/weather regression added. No generated assets rebuilt this increment; absent metadata uses legacy fence and default natural/dirt, so named venue render/physics agreement requires milestone asset generation and verification. Roof, full custom boundary, exact source numeric comparison and 4-07 interception remain open. Fix stale match forecast call to projected_plate and remove premature second-bounce fair lock. CI pending; no version bump/APK.

## 4-07 intercept and catch integration
#47561144166 all steps passed. Replace old 60Hz gravity-only landing forecast with isolated copy of actual BallSim 120Hz flight/roll/wall. Sample at 25ms up to 4 seconds, ordinary catch first, then special, then ground; reaction and chase-speed reach and stadium position constraint. Web catchType reach/glove/jump/dive geometry, 48 direct Web comparisons. Deterministic special reach (no random probability yet), current renderer poses retained, wall catch label recorded internally; robbery before HR gate, full foul territory, animation and exact per-player acceleration remain open. Existing runner/throw logic unchanged. CI pending; no APK/version bump.

### 4-07 catch comparison fixture correction
#47561570930: import, affected regression and Web rules passed; special catch comparison failed because the extracted source catchType closure had no clamp dependency. Inject the same clamp function used by the source. No game behavior, case count or tolerance changes. Retry engine quick before remaining work and 4-08.

## 4-08 initial combined residual work
#47561981321 engine quick success. Add Web-tier special catch odds with deterministic per-fielder/tick seed (neutral run rating and no condition modifier), one attempt per fielder; robbery eligibility before HR adjudication (pole excluded); roof profile reflection and custom foul territory metadata, including mochi boundary samples; graphics full regression checks all 97 physical fence samples for all available generated parks. Extreme 50/165 km/h and grouped 30/60 frame fixed-step regression. This is not a real device FPS test or mesh measurement. Generated assets and all-venue visual verification remain milestone gates; custom full-boundary collision, distinct animation and player-specific probability inputs remain incomplete. No version bump; quick CI first.

### 4-08 roof type correction
#47562386406 failed at import/affected regression: GDScript could not infer `taipei` from Dictionary.get Variant comparison in Park.roof. Explicit bool and String conversion; no physics or test threshold changes. Retry engine quick before milestone.

## 4-08 pre-milestone corrections
#47562777421 passed. Add custom full outline containment for foul-side loose balls, preserve fair fence precedence, use player run and supplied numeric condition in special catch odds, derive deterministic per-match/per-pitch seed, explicitly connect match park/weather (previous practice-only connection). Add boundary and player odds tests. Full generated-venue assets and visual validation remain gated. Quick regression before milestone version bump; no release until gates succeed.

## v0.23.0 milestone gate
Final correction a6e3d94 engine quick #47563444044 succeeded. Set project/export version 0.23.0, versionCode 99. Trigger full source asset regeneration, full regression including generated venue boundary samples, core9 actual GL comparison, UI quick, APK and gated signature/release. Stage 4 stays pending until all gates and release ledger succeed. Fixed-step synthetic checks do not establish actual device FPS or exhaustive mesh-level agreement; outstanding device acceptance and special animation follow-up remain tracked.

## 工程4正式完了 — 2026-12-06 JST / v0.23.0

ユーザー指定の節目ゲートを達成。最終ビルド `2c567ff19d3d61bc91684d4fa0e83310b3626aa3`、versionCode 99。

- 最終軽量回帰 [#47563444044](https://github.com/tacurry0/bbg/actions/runs/47563444044) 成功。投球基準252、実投球252、打撃36、捕球48の比較を含む。
- [フル回帰・APK #47563879611](https://github.com/tacurry0/bbg/actions/runs/47563879611) 成功。生成ジョブ5/5、生成素材統合、全球場の97方向境界データ照合を含む graphics parity、ゲーム回帰、実GLプレビュー、APK生成・アップロード成功。球場メニュー専用プレビューはスキップ。
- [core9 #47563879625](https://github.com/tacurry0/bbg/actions/runs/47563879625) 成功、[UI quick #47563879531](https://github.com/tacurry0/bbg/actions/runs/47563879531) 成功。
- [公開 #47563879622](https://github.com/tacurry0/bbg/actions/runs/47563879622) 成功。APK署名v2/v3 true、[Release v0.23.0](https://github.com/tacurry0/bbg/releases/tag/android-v0.23.0) 公開済み。ZIP SHA-256 `be0b371f73d54fc08a55b10c08c43127647d85a76d04d0214bdc93885995b926`、公開台帳更新コミット 7ccf048。

正式完了は代表ケース自動検証および公開ゲートの達成を指す。全球場のメッシュ頂点・個別画面の全目視、実機FPS・操作感、全条件でのWeb完全一致は未確認。専用捕球アニメーションは工程5への引継ぎ。実機未確認リストとv0.19.0遡及保留は維持。工程5未着手。スピードモード維持。
