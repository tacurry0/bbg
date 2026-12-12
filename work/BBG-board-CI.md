# Real-board browser CI 切り分け

対象: checkpoint run `48977879541` / job `150643463811`、`tests/real-board-browser-v285.mjs` の8回pointerup後の延長承諾ボタン待ち。

## ソースで確定したこと

ローカル `origin/main` は `34eb1bce704ebc2aa8061bf808d1417c5d71635b`（v382）。独立worktree `../bbg-baseline` も同じ基点。`work/compare-board-v382-v383.cjs` で各版の実 `NightGame` を別VMに読み込んで比較した。

次の6 engine methodsは本文がbyte単位で同一:

- `boardTap`、`boardRequest`、`boardRespond`
- `updateBoardExtension`、`beginBoardExtraInning`、`finish`

次のUI/onlineブロックも同一:

- `updateBoardExtension(g)` の画面構築
- offerの `pointerup` listener と responseの `click` listener
- `onlineSendGameInput`
- hostの `board-extra` 受信処理
- guestの `end` 受信処理

`boardTap` は入力イベントのwall-clock時刻でなく、その時点の `g.phaseTime` を参照する。前の受理tapから45 ms未満を除外し、2.5秒を越すと連打数をリセットする。offerは4.5秒で失効する。`updateBoardExtension` は通常の投球と違って生のdtを使い、低FPSでも経過時間が進む。どの閾値も今回変更していない。

guestが `ended` のまま古い `boardExtension.stage='offer'` を持つログは、`end` 受信がphaseをendedへ固定し、必ずしも古いboardExtensionを消さない既存処理と整合する。これだけでpacket欠落とは断定できない。

このfixtureのinline FakePeerは、acceptを送信して同一タスク内でopenを通知する。別テストで修正した「accept後にopenを5 msタイマーへ遅らせる」実装とは違い、同じopen-before-data raceを原因とする根拠はない（R1担当とも照合）。

## 実engineの時刻列比較

`node work/compare-board-v382-v383.cjs`: PASS。

| 入力時点のphaseTime列 | v382 / v383共通の結果 |
|---|---|
| 0,100,200,300,400,500,600,700 | 8回受理、requestへ移行 |
| 0,0,0,1400,1400,2233,2233,2233 | 3回受理、最後のtapAt=2233、その後offer期限でended / extension=null |
| 0,700,1400,2100,2800,3500,4200,4900 | 2.5秒窓によるリセットと4.5秒失効 |

結果と各メソッドのhashは `work/board-timing-v382-v383.json`。2番目はCIの状態を説明できる**合成時刻列**であり、CIブラウザーで同じスケジュールが起きた証拠とはしていない。タイマー発火とRAF更新の実測、および描画性能差の切り分けは次の同一fixtureで行う。

## 同一ブラウザー試験の準備

`tests/real-board-browser-v285.mjs` にテスト専用のopt-inを追加。8×100 ms / 8×120 msの元入力、既存render cap、deadline、実ゲーム規則は変更しない。

- `BOARD_TEST_DIST`: 配信するdistを選択。基点と現行を同じdriverで試せる。
- `BOARD_TEST_OUTPUT`: 別々の画像/JSON保存先。
- `BOARD_TRACE=1`: 実 `pointerup`、`boardTap` の受理前後、`updateBoardExtension(dt)`、ceremony描画のwall-clock時間を保存。読み取り計測であり、phaseTimeを進めたり入力を増やしたりしない。通常CIでは無効。

実行コマンド（`source/NIGHTBALL-v56` から、GPU枠を直列利用）:

```sh
CHROMIUM_PATH=/tmp/chromium FONTCONFIG_PATH=/tmp/nbfc FONTCONFIG_FILE=/tmp/nbfc/fonts.conf BOARD_TRACE=1 BOARD_TEST_DIST=/workspace/scratch/9b0a689469a0/bbg-baseline/source/NIGHTBALL-v56/dist BOARD_TEST_OUTPUT=/workspace/scratch/9b0a689469a0/bbg/work/board-browser-baseline node tests/real-board-browser-v285.mjs
CHROMIUM_PATH=/tmp/chromium FONTCONFIG_PATH=/tmp/nbfc FONTCONFIG_FILE=/tmp/nbfc/fonts.conf BOARD_TRACE=1 BOARD_TEST_OUTPUT=/workspace/scratch/9b0a689469a0/bbg/work/board-browser-current node tests/real-board-browser-v285.mjs
```

各保存先の `diagnostics.json` に成功/失敗、配信dist、起動したアプリversion、両ページの実traceを残す。v382が同じ地点で失敗したか、現行だけ失敗したか、別の準備段階で止まったかを分ける。ソースが同一という理由だけでブラウザー失敗を既存扱いにはしない。

v382/mainの同一driver実行は終了した。下記のとおりcheckpoint CIと同型の8tap失敗を再現したため、比較範囲を広げずGPUをrootへ返却した。現行の追加ローカルWebGL実行はしていない。本番runtime・判定閾値への変更はなし。


## 実ブラウザーの確定結果

基点の配信先は `bbg-baseline/source/NIGHTBALL-v56/dist`。両ページから実 `NightballAppVersion=382` を取得した。元fixtureの準備バリアは成功し、guest準備完了まで両端ともintro/time0で停止した。最初の8tap後、元と同じwinner承諾ボタン待ち（20秒）が失敗した。

| 実測項目 | v382/main |
|---|---|
| hostへ届いたpointerup | 8回 |
| 実 `boardTap` 呼出し | 8回 |
| 受理 / 45 ms未満で除外 | 3回 / 5回 |
| 入力のwall-clock間隔 | おおむね100–103 ms |
| 呼出し時のphaseTime | 16.7 → 1166.6（6回）→1799.9 ms |
| 保留・開始ブロック | 全8入力で paused=false / startBlocked=false |
| offerの期限切れ | phaseTime4499.8 + dt16.7 msでendedへ |
| host最終状態 | ended、extension=null |
| guest最終状態 | ended、古いoffer・taps=3・tapAt1799.9 ms |
| 最初のceremony描画時間 | host1119.5 ms、guest1784.8 ms |
| hostの最大engine dt | 1233.3 ms |

タイマー入力が3回しか配達されなかったわけではない。8回とも届き、ゲーム時刻が1166.6 msのままの間に来た5回を既存45 msゲートが除外した。実描画の長いフレームとRAF側の進行不足が、入力タイマーとゲーム時刻の不一致に関与した。packetの未送信やUI listener欠落を原因とする必要はない。

証拠:

- `work/board-browser-baseline/diagnostics.json`: 版番号、配信元、エラー、両ページの元trace。
- `work/board-browser-comparison.json`: 8入力/受理数/除外数/描画時間/期限切れの抽出結果。currentのローカル欄はpendingと明記。
- `work/board-browser-baseline/real-board-v285-error-0.png` / `-1.png`: 失敗時の両画面。
- `node work/summarize-board-traces.cjs`: 元traceから上記の集計を再現。

checkpoint v383 CIのhost ended/extnull、guest ended/旧offer/taps3/tapAt2233 msと同じ失敗段階・状態型を、v382/mainで再現した。したがってこの8timer試験の失敗は、現行のみで初めて生じたものとしては扱わない。現行の描画速度が基点と数値的に同じか、他の新しい失敗がないかまでは、この基点1回だけの実測から断定しない。最終CIが別の場所で失敗する場合は別途区別する。
