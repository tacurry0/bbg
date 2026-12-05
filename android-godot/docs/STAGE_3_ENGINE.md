# 工程3 — 操作性・試合エンジン

開始: v0.22.0 / Android v0.21.1、Web v323 496de56e013247e0a0bbe33febdc9d37eab91d0f。
ユーザー指定で工程2完了。実機未確認リストはPORTING_PLANに保持。スピードモード、節目APK/Release継続。

## v0.22.0 — 3-01/02/03 初回一括

Web app.js の bindFieldAim() / settingsControlRows() / field-speed / timing cue と game.js の update() を照合。従来のNative 45/65/100%の打撃補助は実機確認済みなので維持。

- 3-01: 直接照準と微調整パッドの入力所有を排他化、非表示/無効球種ボタンがフィールド入力を塞がないよう修正。独立スイングボタンのタッチupも消費、フォーカス喪失で解除。既存のキャンセル・pause・攻守交代・リプレイ・左右補正を維持。
- 3-02: 実際の打撃可能範囲に縮むリング、到達予測の切替、前球位置（未通過は予測と明記）、振動と一度だけのタイミング振動。100%では新たな到達予測を強制しない。CPU打撃の振動を抑制。音の新規移植は工程7。選手別球種制限は維持。
- 3-03: 打球後/自動守備の独立した1x/2x設定。試合中の既存微調整パネルから切替可能。倍速は通常の物理刻みを2回実行し、プレー確定時に即停止。CPU投球・守備の速度は自動守備時だけ変わる。記録の球速・物理式・ルール・セーブ形式は変更しない。
- 軽量CI: Godot import、操作/速度の限定回帰、設定ページ回帰。全回帰にも新テストを追加。engine-onlyではAPK、生成素材、UIキャプチャ、描画比較を省略。新CIと実機は未確認。

残件: 3-01/02/03の実機操作比較、Webの厳密な補助曲線/投球選択の全種・音の合図、3-04〜11の独立走者・守備・判定・ルール・CPU等。物理全面変更は工程4。v0.21.0を最新配布版として維持。

## v0.22.31 — 3-11 比較台帳（開始）
基準 Web v323 496de56e013247e0a0bbe33febdc9d37eab91d0f。既存 tests/parity は描画比較であり、ルール比較の代用にしない。

3-10: CI #47534561870 success。難度0/1/2/3/4各4試合完走、投球数404/297/270/229/277、計1477。簡易モデルの結果で、物理付き勝率ではない。CPU帰塁を非強制走者に接続、CI待ち。

| 分野 | 共通ケース・観測値 | 状態 |
|---|---|---|
| 投球 | 同一球種・初期座標・球速、到達点/時間 | 未計測 |
| 打撃 | 同一タイミング/照準、速度/角度/飛距離 | 未計測 |
| 守備 | 同一ゴロ/飛球、捕球・送球・中継アウト | 未計測 |
| 走塁 | 同一走力・塁状況、進塁・帰塁・盗塁 | 未計測 |
| ルール | 四球→2ラン→三振3個、得点2、投球14、攻守交代 | Androidテスト追加、Web未実行 |
| 成績 | 継投後得点、失策/捕逸、タイブレーク | 未比較 |
| CPU | 5難度、固定seed、照準/選球/配球/走塁 | Android簡易20試合完走、Web未比較 |
| 操作 | 照準・手動走塁・ABS・塁上リクエスト | UI/実機未比較 |

節目公開ゲート: 3-08仮想イニング・複合フォース責任・累積成績画面、3-09複合判定、同一ケース比較を整理し、フル回帰・APK署名検証・Releases公開。未確認の実機項目はPORTING_PLANに保持。未実行を成功扱いしない。

## v0.22.32
Web実エンジンの共通ケースをNodeで実行し、Androidテストの実測JSONとCI比較する。結果はCI確認待ち。複合フォース時の責任継承と得点時点の仮想アウト数を改善。完全な仮想進塁再構成は未完。

## v0.22.33
v0.22.32 #47536373976 実測一致 (runs=2,pitches=14,half=1,outs=0)。満塁HR、併殺、犠打、サヨナラの共通比較追加。失策進塁の自責点不明区分と通算ERA表示（不明または0アウトは—）。全仮想進塁再構成は残件。

## v0.22.34
v0.22.33 #47537297131: 5/5ルール比較一致。物理診断は同じ指定球速と打球初速/角度の実エンジン出力を比較し、差異を表示する（合否閾値なし、Web投球時間は演出時間なので直接比較しない）。得点済みの捕逸/失策依存走者を後続安打で再評価する基礎、複数フォース責任割当を追加。完全な公式記録再構成、3-09全複合経路、実機は未完。

## v0.22.35 — 工程3完了ゲート
- v0.22.34 #47538497687 success、5/5ルール一致、球速148/129/108一致（指定値）、Android到達時間0.433/0.492/0.592秒。32度158.4km/hの飛距離Web109.186m/Android123.863m (+14.677m)。Webは角度別flightLift/flightRate、AndroidはSI積分。単一角度による一律補正はしない。
- 追加診断: 12/22/32/42度、同一初速/無風。守備走塁は連続単打→二塁打の結果比較を追加。操作入力・捕球/送球軌道の実測比較は未実装。
- 3-08: 3投手の失点/自責点、仮想回終了時の不明記録保持を回帰追加。公式記録の全再構成と複数フォース詳細は残件。
- 3-09: ABS訂正→盗塁リクエスト→保存復元→一回確定を回帰追加。複合タッグ/連続送球、UI実機は残件。
- 完了条件: ルール比較全件合格、物理許容誤差を明文化して検証、守備/走塁/入力の代表ケース比較、3-08/09の残件を修正または明示的に延期合意、フル回帰/画面比較、APK署名v2/v3確認・Releases公開。未実施は合格扱いしない。

## v0.22.36
v0.22.35 #47539094002 success、6/6ルール一致。12/22/32/42度のWeb飛距離64.573/93.454/109.186/113.449m、Android88.665/115.129/123.863/119.105m。v323空中打球係数を座標変換して移植、初速の鉛直成分・flightRate・重力/抗力/スピンを変更。地上ロール、投球は従来。ゲートは飛距離max(2m,3%)、球速0.5km/h。診断と実プレーは同じ空中加速度を使用。実測結果はCI待ち。守備時間・タッチ実機/Web入力比較は未完、Android照準逆変換のみ回帰追加。3-08/09完了保留。

## v0.22.37
v0.22.36 #47540012795 failed: engine_input_quick.gd target重複宣言。物理測定未到達。変数名修正、乾燥標準面のWeb反発・転がりモデルと診断追加。球場別/雨天、捕球送球走塁時間、Webタッチ比較、3-08/09詳細は未完。節目公開ゲートは維持、CI成功前に完了扱いしない。

## v0.22.38
v0.22.37 #47541260883 success: 6/6 rules, 9/9 physics. Web/native carry 12deg 64.573491/64.573982, 22deg 93.453963/93.453987, 32deg 109.186078/109.185997, 42deg 113.449204/113.449196. Bounce horizontal 15.419971/15.421657, vertical 2.960726/2.960000, roll 19.873333/19.873333. All within gates. New timing diagnostics compare native actual field methods vs Web runner formula and simplified no-cover throw reference, not full live play; no timing pass threshold yet. Native touch event lifecycle regression added. Web renderer/pointer and capture timing remain untested. 3-08 full virtual reconstruction/multiple force attribution and 3-09 compound tag/relay review paths remain open. Milestone release not yet eligible: these items and full regression/render/APK/signature/release remain. No APK this increment.

## v0.22.39
v0.22.38 CI success. Timing diagnostic web/native seconds: batter 3.678284/3.898284, existing 3.678284/3.404397, throw 0.805/0.855. No timing correction without matched lead/release/cover. Add stationary catch approach predicate and normalized logical cursor comparison, not actual browser pointer/3D chase. Dropped third strike wild pitch vs passed ball attribution; compound force then tag alternative snapshot test. Full virtual inning and actual scene review integration, full regression/render/APK remain open. No milestone release yet.

## v0.22.40
v0.22.39 CI failed before measurements: duplicate relay_safe. Rename fixture locals. Match travel-only diagnostic conditions (remove native start delay/lead and both throw release delays); 0.02s tolerance for timing probes. This does not change real gameplay timing. Compound original-call snapshot regression added. No browser pointer execution or complete virtual inning implementation yet. Stage 3 release gate remains open; no APK or release until verified.

## v0.22.41
v0.22.40 #47544296892 success: all 20 cases, travel 3.678284/3.678284/0.625 seconds, catch 1.5 seconds, aim (0.5,-0.5). Add headless Chromium synthetic DOM pointer lifecycle with original Web handler and isolated renderer/capture fixture; not full browser game or physical touchscreen. Add virtual reclassification across relief test. Complete virtual inning and actual compound scene verification remain open; no milestone release until acceptance. No APK this increment.

## v0.22.42
v0.22.41 #47545492161 failed: attempted relief mid-PA (two balls), Chromium not reached. Correct fixture at legal PA boundary. Clean hits recompute active-runner virtual advancement debt from original base and actual destination; tracked unresolved runs at reconstructed third out are finalized unearned, legacy unknowns unchanged. Compound request scene constructs safe candidate by allowing reviewed runner to reach contested bag, then restores measured progress. Complete official virtual replay (force/sacrifice/individual relief innings) and full live scene verification remain open. Release gate not satisfied; no APK this increment.

## v0.22.43
v0.22.42 #47546724135 success, Chromium WEB_POINTER_PASS center (0,0), drag (.5,-.5), secondary ignored, cancel true, swings 1. Implement conservative virtual sacrifice/force awards, save per-reliever virtual error offsets, separate team vs individual scoring. Ambiguous virtual diamond conflicts remain unknown, individual pending-run reconstruction is not complete. Full compound live scene verification not performed. Stage 3 release remains blocked pending CI and remaining verification.

## v0.22.44
v0.22.43 #47547664503 success, starter 0/reliever 1 assertion passed. Pending virtual scores now advance on clean hits/sacrifices according to responsible pitcher's virtual outs, not team virtual outs. Add actual Match scene request handler fixture with controlled final field timeline, panel and accept path. Not a full physics-driven play. Independent virtual diamonds for all pitchers and ambiguous advancement remain incomplete. Release gate pending CI and remaining coverage; no APK yet.

## v0.22.45
v0.22.44 #47548567164 success including controlled Match scene compound request. Derive per-pitcher virtual diamond views from saved responsibility/debt/pending data; use pitcher-specific force conditions for pending scores, preserve ambiguous conflicts. This is not independent historical replay or full official scoring. Physics-driven compound play remains unverified. Stage 3 gate not satisfied; no APK.

## v0.22.46
v0.22.45 #47549489471 success. Add persisted clean hit/sacrifice event stream with pitcher-specific virtual outs and independent runner replay function. Existing scoring remains authoritative; force awards, errors, full historical replay and physics-driven compound request integration remain incomplete. Stage 3 release gate not met; no APK.

## v0.22.47
v0.22.46 #47550408305 success. Replay now drives provisional earned-run settlement, including per-pitcher force-award masks and error markers; old pending rows get an anchor on next replay event. This does not fully replay all active runners, outs, loose balls, or every ambiguous force path. Full physics-driven compound request not yet verified. Stage 3 release gate remains open.

## v0.22.48
v0.22.47 #47551235364 success. Record wild pitch and passed ball events, conservative pitcher-specific virtual advancement on wild pitches, compound retirement markers. Existing real-runner debt scorer remains in place. Full all-runner replay and physics-driven compound review remain unverified. Release gate open.

## v0.22.49
Expose all pitcher virtual diamond views; add live throw update regression. Not full independent runner replay or end-to-end compound review. Release gate remains open.

## v0.22.50
v0.22.49 #47552193835 success. Connect active runner clean-hit advancement debt to replay; use pitcher-specific outs at closure. Add actual field update loop for two force throws (not injected retirement timeline); diagnostic margin. Full tag/review correction path and full independent all-event replay remain open; release gate not met.

## v0.22.51
v0.22.50 #47552415100 success. Record force-award and wild-pitch masks for every entered pitcher, including active-only runner cases; add regression coverage. Full independent runner replay and physical tag/review gate remain open pending further implementation and CI.

## v0.22.52
Record retirement bag and runner progress at contact; use measured evidence for compound review. Add non-force physical tag and request regression, reconcile active runner sacrifice advances. Full independent replay and release gate not yet certified.

## v0.22.53
v0.22.52 #47553265772 success, including physical tag/request regression. Extend active wild-pitch reconciliation, pickoff-error debt and runner-specific steal replay; test scoring reconstruction and snapshot compatibility. Full independent replay remains open; no milestone release yet.

## v0.22.54
Introduce monotonic runner IDs, retain identity across save/restore, separate force responsibility transfer from replacement identity, and target steal replay by runner ID including pending-run reconstruction. Remaining full independent event coverage and release gate not certified.

## v0.22.55
Capture per-identity virtual transitions for active and pending runners, use them in clean advancement and pending earned-run replay, record runner-out and pickoff-error identities. Add transition persistence regression. Debt-based origin reconstruction and compound retirement identity semantics remain incomplete; release gate stays open.

## v0.22.56
Persist direct virtual positions by runner identity; record terminal retirement transitions for runner-out and compound-out, and add persistence/retirement regressions. Legacy debt bootstrap and earned-run classification still require convergence; release gate remains open pending CI and further work.

## v0.22.57
v0.22.56 #47554185110 failed three earned-run reconstruction regressions. Seed virtual positions at entry, preserve passed-ball virtual origin, use direct positions in scoring and pending classification and reconstructed diamonds, record steal before removing actual origin. Add direct passed-ball reconstruction test. Legacy debt still used for compatibility and selected advancement paths; gate remains open pending CI.

## v0.22.58
Remove live passed_ball_debt storage and writes; migrate legacy save debt at restore only. Use direct positions and recorded transitions for clean advancement and live compound scoring. Add legacy conversion regression. Release gate pending CI and remaining edge-case audit.

## 工程3正式完了 — 2026-12-06 JST / v0.22.58

ユーザー指定の節目完了条件を達成。最終ビルド `17e71468e786e890267a415a4791fb5f4fd7bbf1`、versionCode 98。

- 3-08: 独立走者ID・仮想位置・投手責任の境界テスト（継投、複合フォース、保存復元、後続HR、先発R/ER 1・救援R/ER 2） #47555084191 成功。保存復元回帰3件を ee9b7ac で修正、シーン動作回帰5件は ABS 判定を受け入れる実際のコールバックを使うテスト修正 6a0b6f1 で解消。
- 3-09: 物理非フォースタッグとリクエスト経路の回帰 #47553265772 成功。
- 3-10/11: 既存CPU・代表ケース比較、修正後の軽量CI [#47556646211](https://github.com/tacurry0/bbg/actions/runs/47556646211) 全成功。
- [フルセット回帰・APK #47557073302](https://github.com/tacurry0/bbg/actions/runs/47557073302) 成功、[core9 #47557073255](https://github.com/tacurry0/bbg/actions/runs/47557073255) 成功、[UI quick #47557073178](https://github.com/tacurry0/bbg/actions/runs/47557073178) 成功、[公開 #47557073138](https://github.com/tacurry0/bbg/actions/runs/47557073138) 成功。
- APK署名v2/v3 true、[Release v0.22.58](https://github.com/tacurry0/bbg/releases/tag/android-v0.22.58) 公開済み。ZIP SHA256 `3f65de1991d53bccd04ad53f44936020559d0101b57e1afad68f253b68cbbec0`、公開台帳更新済み。

上記は自動検証と公開ゲートの完了判定。実機操作・個別画像目視・全ルール組合せの完全検証を意味しない。PORTING_PLAN の実機未確認リストと v0.19.0 遡及保留を維持。工程4は未着手。スピードモード維持。
