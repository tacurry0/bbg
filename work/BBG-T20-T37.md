# T20 / T37 の追加検収

2026-12-12。本番ファイルの変更はなし。新規テストと記録のみ追加。

## T20: 同一試合を 3 演出で進めた公式記録

**PASS** — `source/NIGHTBALL-v56/tests/presentation-equivalence-v383.cjs`。
既存 `match-completion-v383.cjs` と同じ実 `NightGame.update` の完走ループを使い、1 / 3 / 5 回制の 3 対戦を、それぞれ同一 seed・球団・先後・天候・投球/打撃方針で full / standard / fast にして計 9 試合を完走した。

自動進行・自動守備・自動打撃・観戦のフラグはすべて false。毎フレーム実際の `maybeBroadcastCut` を通し、投球前 480 ms 後に決定的な球種/コース周期を `throwPitch` へ渡す。打撃は同じ進行度 0.98 で同じ照準差を `swing` へ渡す。攻守交代は直ちに確認し、演出自体はスキップしない。

得点、イニング別得点、安打/失策、全個人打撃成績（打点含む）、投手成績、全打席結果、全アウト発生、投球順、打順、入力選択、試合乱数の消費数を比較し、3 演出で完全一致した。比較対象は延べ 79 打席 / 51 アウト。最初の 2 対戦は 0–0、5 回制は 0–4 で打点合計 4。各試合の終了通知は 1 回、終了後の追加更新でも重複なし。

| 対戦 | 演出 | 総シミュレーション時間 | 冒頭/1 回裏の紹介 | 任意カット待ち | カット数 |
|---|---|---:|---:|---:|---:|
| 1 回 / seed 383101 | full | 133.10 s | 63.20 s | 6.38 s | 6 |
| 同上 | standard | 100.02 s | 33.63 s | 2.87 s | 4 |
| 同上 | fast | 65.40 s | 1.88 s | 0 s | 0 |
| 3 回 / seed 383303 | full | 239.93 s | 63.20 s | 24.52 s | 21 |
| 同上 | standard | 196.85 s | 33.63 s | 11.00 s | 15 |
| 同上 | fast | 154.10 s | 1.88 s | 0 s | 0 |
| 5 回 / seed 383505 | full | 406.18 s | 63.20 s | 30.18 s | 32 |
| 同上 | standard | 355.03 s | 33.63 s | 8.60 s | 12 |
| 同上 | fast | 314.68 s | 1.88 s | 0 s | 0 |

実行: `cd source/NIGHTBALL-v56 && node tests/presentation-equivalence-v383.cjs`。
完全な公式記録と位相別時間は `source/NIGHTBALL-v56/work/presentation-equivalence-v383/report.json`。

時間は 60 Hz の実エンジン更新を積算したもの。端末読込、音声長、ブラウザー UI の結果表示 hold、任意リプレイ再生の実時間を含めない。9 試合からあらゆるプレーの同値を断定しない。

初版 driver は `autoPitch` を自動守備フラグ false のまま呼んで aim に留まった。これはその API の適用条件を誤ったテスト実装で、通常 `throwPitch` / `swing` を使う同じ入力方針に直して再実行した。本番仕様は変更していない。

## T37: 他モードの実 UI 開始と対象範囲

**PASS（代表開始と対象ゲート）** — `source/NIGHTBALL-v56/tests/mode-scope-browser-v383.mjs`。
Chromium 140、390×844、実タップ、WebGL を無効化した Canvas 互換描画、Service Worker 無効の新規 context。practice / pitching は実ホーム → 設定 → 「練習を開始」から準備解除後の aim に到達。derby は実ホーム → 設定 → 「記録に挑戦」→ 既存プレビューの「開始」から windup に到達した。

| 実開始先 | 準備解除後の位相 | qualityMatch / 明示フラグ | 保存設定 → ゲーム演出 | 新しい紹介 | archive probe |
|---|---|---|---|---|---:|
| 打撃練習 | aim | false / false | fast → full | 無効 | 0 |
| 投球練習 | aim | false / false | fast → full | 無効 | 0 |
| HR 競争（記録挑戦） | windup | false / false | fast → full | 無効 | 0 |
| 通常対戦（対照） | aim | true / true | fast → fast | fast の既存通常紹介を完了 | 1 |

ライブラリ検査は実 UI で作成された各ゲームを使い、独立したテスト用 `PlayReview` に同一の有効な 2 フレーム素材を渡した。対象外で保存数 0、通常対戦の対照で 1 を確認したため、すべて空の recorder を見ただけではない。ライブの recorder や公式状態は変更せず、各 probe 前後の公式 snapshot は一致。実開始時の未処理例外 0、描画は 4 モードすべて `canvas-3d`。完全な状態は `source/NIGHTBALL-v56/work/mode-scope-browser-v383/report.json`。

実行: `cd source/NIGHTBALL-v56 && CHROMIUM_PATH=/tmp/chromium node tests/mode-scope-browser-v383.mjs`。
全モードの終局・エディター・音声実機試聴をこのテストの結果には含めない。archive probe の素材は対象ゲート専用の人工素材で、実プレーの記録/再生の画質を証明するものではない。画面画像は開始状態の参考で、GPU の画質検収には使わない。

初期試験の derby 45 秒待ちは既存 `derby-bracket` プレビューを確認せず `paused=true` のまま待ったテスト側の手順不足。状態記録で原因を確定し、既存の実 UI「開始」をタップして解消した。本番の開始・時間処理・演出設定は変更していない。
