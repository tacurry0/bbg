# Q-B03・Q-B04・Q-B05 — 打撃入力と判定の比較記録

更新: 2026-12-06 JST。対象は通常試合。Web参照は v323 / `496de56e013247e0a0bbe33febdc9d37eab91d0f`。参照 `app.js`、`game.js`、`stadium3d.js` は変更していない。

## 先行Q-B05のCI結果

対象コミット: [`7db56a84605078ea816fe5cdddcac8e22b21c32c`](https://github.com/tacurry0/bbg/commit/7db56a84605078ea816fe5cdddcac8e22b21c32c)

| CI | 結果 | 確認した内容 |
|---|---|---|
| [engine #47656932877](https://github.com/tacurry0/bbg/actions/runs/47656932877) | failure | form motion、ball sim、match state、scene smokeは成功。engine_input_quickの打球生成・リプレイ準備・開始の3検証が失敗。後続の比較はskipped。 |
| [roster #47656932904](https://github.com/tacurry0/bbg/actions/runs/47656932904) | success | 台帳、登録球団、専用保存、生成素材、imported match sceneまで成功。 |

`prepare_hit()` が球の座標だけをホーム近くへ移し、投球経過時間を0のままにしていた。進行度判定では正しく早すぎる空振りになるため、`sim.step(sim.pitch_duration)` で時間・座標・ホーム通過を一緒に進め、実際の `pitch_target` に打つfixtureへ修正した。打球生成、1倍/2倍速の同結果、記録、リプレイの検証は維持する。

## Q-B03 — 照準の数値と処理

| 項目 | Web v323 | 修正前Android | 今回 |
|---|---|---|---|
| 初期照準 | 論理 `(0,0)` | 物理 `(0,1.02)` | 物理 `(0,0.94)`、ストライクゾーン中央 |
| 可動範囲 | 論理x/yとも `±1.55` | x `±0.55 m`、y `0.43..1.63 m` | x `±0.3348 m`、y `0.258..1.622 m`。フィールド入力、設定関数、補助パッドで共通化 |
| 矢印1回 | 論理 `.1` | 物理x/yとも `.055 m` | 水平 `.0216 m`、垂直 `.044 m`。既存カメラに対する画面方向を維持 |
| 矢印の長押し | 反復する | echoを無視 | 反復する。Space/Enterのechoは引き続き無視 |
| 表示半径 | 下記 `batSize` | ミート値を反映しない固定係数 | 判定と共通の `web_bat_radii()` に有効ミート値・得点圏補正を渡す |
| 接触判定 | 論理座標の楕円 | 通常 `.30 m`、強振 `.20 m` の円に能力倍率 | 下記の楕円・ボール余白・閾値へ変更 |
| 指からのずらし設定上限 | 横140・上160 | 横120・上140 | 読込・設定画面を横140・上160へ拡大。保存キーは維持 |

Web `game.js` の `batSize`、`setCursor`、`attempt` と、`app.js` の `bindFieldAim`・keydownを参照した。物理座標との換算は `x = logical_x * .216`、`y = .94 - logical_y * .44`。

```text
scale = .62 + effective_contact / 150 + (clutch_cursor ? .08 : 0)
rx = (power ? .19 : .44) * scale
ry = (power ? .19 : .31) * scale
error = hypot((aim_x - target_x)/(rx + .07),
              (aim_y - target_y)/(ry + .07))
空振り: error > 1.07
```

ここでaim/targetはWeb論理座標。通常試合では投球の現在位置ではなくホーム到達目標を使う。判定後の芯の精度・打球速度・角度・方向にも同じ正規化誤差を渡す。既存のcmフィードバック用 `contact_error` は物理距離を保持する。

有効ミート65・得点圏補正なしの例:

| | 通常 | 強振 |
|---|---:|---:|
| 表示rx | 0.4634666667 | 0.2001333333 |
| 表示ry | 0.3265333333 | 0.2001333333 |
| 接触可能な水平端（物理m、余白・閾値込み） | 0.123294816 | 0.062433216 |
| 接触可能な垂直端（同） | 0.1866878933 | 0.1271787733 |

指の補正は右親指 `(-64,-80)`、左親指 `(+64,-80)` を既定値とする。WebのCSS pxとGodotの仮想viewportは単位が異なるため、既存の `viewport_width/390` 換算は残す。390幅基準の換算であり、各端末のCSS px/表示密度まで一致したという意味ではない。マウスは補正しない。

## Q-B04 — 発火時点と一回性

ボタン入力の発火時点に「Androidはrelease、Webはpress」という差はなかった。両者とも押した時に発火する。これを変更せず、実イベントの回帰を追加した。

| 経路 | Web | Androidで確認した動作 |
|---|---|---|
| スイングボタン | pointerdownで即時 | touch down / GUI mouse downで即時。physics tick前の投球時計を使用 |
| フィールド | down/moveで照準、upの最終座標を適用して発火 | 同じ順序。ボタン専用設定ではup発火を抑制 |
| キャンセル | pointercancel/lostcaptureは解除のみ | canceled touch、古いrelease、第二指で発火しない |
| 照準＋別指のボタン | attemptは1回 | ボタン押下で照準ジェスチャーを解除し、両指のupでも再発火しない |
| Space/Enter | keydown、repeat除外 | 最初のdownで発火し、echo/upは無効 |

Native側は `root.push_input(event, true)` を通し、通常Matchの入力・GUI・実際のスイング処理を実行する。ボタンにフォーカスがある場合もキーがゲームへ届くよう経路を整理した。現在のテーマではボタンはFOCUS_NONEであり、フォーカスありのケースはテスト内で明示的に有効化する追加保証である。

Webのテストは実 `bindFieldAim`、appのswingラッパー、ボタン/キーのハンドラー、`NightGame.swing/setCursor` を抽出する。DOMの合成pointer入力を使用し、投影とattempt境界は隔離する。NativeとWebそれぞれの期待動作の検証であり、ハードウェア遅延や全面的な実機比較ではない。

## Q-B05 — 判定とガイドの残差修正

通常打撃は `delta = flight_time / pitch_duration - 1`、`abs(delta) > window` で空振り。7dbの微小猶予 `+1e-7` を除去した。

| 難易度 | 人間のwindow | 早い側の進行度 | 遅い側の進行度 |
|---|---:|---:|---:|
| casual相当 | `.22 * .93 = .2046` | .7954 | 1.2046 |
| standard相当 | `.185 * .93 = .17205` | .82795 | 1.17205 |
| pro相当 | `.16 * .93 = .1488` | .8512 | 1.1488 |

7dbで振動だけが進行度判定となり、表示リング・球の接触可能色は旧z判定だった。今回、通常打撃は振動・リング・接触可能表示を同じwindowへ統一した。45%/65%/100%は時計の進み方だけを変え、判定窓を広げない。バントは未移行なので表示・振動とも既存z判定へ揃える。

## 検証と状態

- ローカルGodot 4.7.2: form motion / ball sim / match state / scene smoke / engine input / menu UI成功。
- `batting_input_test.gd`: 実イベント・照準・表示・時計を182チェック。3難易度 × 45%/65%/100%、リリース距離14/16.7/19mを含む。
- `ball_sim_test.gd`: 実v323のbatSize/attemptから得た数値参照8ケース、楕円境界72ケース、精密タイミング境界4ケースを追加。従来の進行度90ケースと練習モード検証を維持。
- 既存Web/Native物理比較: 投球参照252、実投球252、打球出力36、捕球48、診断14件が成功。補助パッド診断は新範囲へ換算し、Web期待値 `(+.5,-.5)` を維持。
- Web DOM入力: 26スナップショットを追加。ローカルは構文確認のみ（ブラウザ本体なし）、GitHub軽量CI内のChromiumで実行成功。ボタンdownのdelta=-.06、フィールドupの最終照準、二本指のattempt一回性をログで確認。
- 実装コミット: [`4f51d59ea0a208cf9316f8f32a1eb3e8e9f97506`](https://github.com/tacurry0/bbg/commit/4f51d59ea0a208cf9316f8f32a1eb3e8e9f97506)。ローカル検証ツリーとGitHubに作成したツリーのSHAが一致することを確認して反映。
- GitHub [engine #47657871826](https://github.com/tacurry0/bbg/actions/runs/47657871826): **success**。Godot 4.6で軽量7スクリプト、ルール比較6件、上記物理比較、Web DOM入力26件が成功。入力テストは182チェック。
- GitHub [roster #47657871808](https://github.com/tacurry0/bbg/actions/runs/47657871808): **success**。台帳・登録球団・生成素材・通常/派生実戦・既存保存保護を含む全ステップ成功。APK生成・端末評価は未実施。

## 残す課題・対象外

- Q-B01/Q-B02: カメラ・球視認性。Nativeはz軸を反転した捕手側カメラのため、論理xと画面左右の関係がWebと異なる。今回、投球物理のx符号は変えていない。キーは画面上の方向を維持する。
- 端末のタッチ補正距離、入力から表示までの実測遅延、画面比ごとの視認性、実機の遊びやすさは未確認。
- CPUの意思決定・zによるスイング実行時刻、Web `cpuSkill` 等の動的時間補正は未移行。Q-B05のCPU窓は `.24/.21/.18` のフォールバックのみであり、全CPU設定の一致ではない。
- Practiceの補助付き接触判定、バント、career/derbyの専用補正は今回の通常試合移行対象外。
- 工程6-05以降の凍結、既存球団ID/保存形式/実測・推定データの区分、公開APK v0.24.1を維持。実機受入を代理で完了にしない。
