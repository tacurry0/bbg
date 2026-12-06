# 工程5 アニメーション・試合演出

開始 2026-12-06 JST。基準 v0.23.0、工程4正式完了。Web v323 game.js PITCH_FORMS/BAT_FORMS/battingMotion と stadium3d.js を照合。5-01/02 投打 → 5-03/04 走守（特殊捕球専用動作含む） → 5-05/06/07 演出 → 5-08/09 リプレイ・競合回帰 → 節目フル回帰・core9・UI quick・比較画像/動画・APK署名/Release。実機未確認とv0.19.0遡及保留は維持。

## 5-01/02 初回
Web 4投球・6打撃プリセット、明示フォームと安定ID選択、セット490ms/通常700ms、足上げ・構え・グリップ・利き手を既存 native rig に適応。実際の手からのリリースを維持し、投球終了姿勢とリリース姿勢の連続性を検証。投打判定式は変更しない。新規フォーム回帰を軽量CIへ追加。Webとの厳密な関節位置・動画比較、全フォームの実投球/バント操作同期、セット開始姿勢の詳細は未検証。CI結果待ち、バージョン変更・APKなし。

## 5-03/04 initial running and field motion
#47565836740 passed. Port Web stable movementStyle cadence/stride/arm/lean/phase and slide choice; use profiles for fielders and runners. Add head-first slide, jump/dive/wall/robbery/stop/bobble pose envelopes and connect actual FieldPlay catch_action/recovery state. No physics or scoring changes. Add pose finite and slide distinction tests. Existing runner roots and throw clocks unchanged. Full catch celebration duration after play resolution, existing-runner slides, exact source throw/pickup variants and motion capture comparisons remain open. CI pending; no APK/version bump.

## 5-05/06/07 initial presentation
#47566434097 passed. Add nonblocking opening matchup/starting-player banner, substitution banner, strikeout banner and result motion for pitcher/batter, walkoff final label, team-relative final expressions. Celebration pose now reachable by batter and mascot-specific arm extension. Presentation reads committed results only; no score or save changes. Existing crowd/board celebration retained. Full stadium camera intro, complete lineup, firework/flame, LAST, character-specific reactions, replay persistence and special-catch follow-through remain open. Quick regression pending; no version bump/APK.

## 5-08/09 first replay integration and residual presentation
#47566649915 passed. Replay snapshots retain pitch/bat form, set position, pitch progress and gait, including restoration on skip; block replay during live pitch/play and pending ABS/base review. Add pose roundtrip test, committed special-catch follow-through, opening batting order text and final-inning two-out banner. No score/save changes. Opening camera, fireworks/flames, review-specific footage and exact source motion/visual comparisons remain open; no milestone yet. Quick CI pending.

## 5-05/06/07/08 residual presentation pass
#47567366772 passed. Add reversible opening/HR/review camera moves, bounded decorative HR spark/flame meshes, skip on new delivery or replay, and mascot-specific celebration adjustments. No rule/save calls from camera or effects. ABS/base camera shows actual recorded plate or bag, not reconstructed review footage; current panel remains authoritative. Effects are stylized native approximations, not yet source screenshot/video parity. Existing replay roundtrip regression retained. Quick CI pending. No version bump/APK. Remaining: actual review footage, source motion comparison and integrated score-invariance tests before milestone.

## 5-08/09 review excerpt integration
#47567682573 succeeded. Independent bounded excerpt from actual render tape (last 0.75 s), half-speed alternate camera during pending ABS/base review, restore before acceptance or correction. If no recorded footage (including restored saves), retain measured-position cinematic fallback. No scoring calls in excerpt; existing review commit path unchanged. Added excerpt isolation/skip regression. Actual review-frame alignment, integrated score snapshot comparison and Web motion visual comparison remain unverified; no version bump or milestone yet.

### Review excerpt fixture correction
#47567991136 stopped in form_motion_test.gd: Godot cannot infer saved from dynamically typed tape.frames. Explicit Array annotation, no gameplay or assertion changes. Retry quick before integrated verification and milestone.

## 5-09 integrated regression
#47568525456 passed after explicit fixture type. Force capture of actual visible boundary even between sample intervals, without ending recording. Extend real match scene quick test: cinematic camera/FOV restoration and full state snapshot equality, completed-play replay skip, pending compound review clip isolation, normal replay blocked during review, acceptance clears clip and repeated acceptance unchanged. CI pending. No version bump; Web motion visual/video comparison remains open.

## 5-09 focused real-renderer form comparison
#47568895943 passed integrated match snapshot, replay and review acceptance regression. Add motion scope to existing pinned v323 WebGL/native GL capture pipeline: 4 pitch forms x 2 hands at release and 6 batting forms x 2 hands at preparation progress 0.75 (20 still-image pairs). Same park, kits and existing image validity checks. This is diagnostic static pose comparison, not video or automatic joint equivalence. Run focused motion comparison before v0.24.0 milestone. No gameplay/version change.

## v0.24.0 milestone candidate
Integrated quick #47568895943 success; motion scope #47569286333 success (20 actual renderer still pairs produced, automated capture/kit/image checks only). Bump version 0.24.0 / code 100; include form_motion_test in full suite. Run full assets, full regressions, core9, UI quick, signed APK and gated release. Do not declare full motion parity or formal stage completion: human visual review, multi-frame/video comparisons and device acceptance remain outstanding. Release candidate may be distributed if automated gates pass; stage completion separately assessed. Retain previous device acceptance and v0.19.0 backfill deferral.

## 2026-12-06 user-directed handoff
v0.24.0 published; all four milestone runs succeeded, signature v2/v3 true. Video comparison, visual inspection and device animation acceptance deferred by explicit user direction. Stage 5 published, not counted as formally complete: roadmap 4/8 (50%). Proceed to Stage 6. Keep all previous deferred device items and v0.19.0 HTTP403 backfill.
