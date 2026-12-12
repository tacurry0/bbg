# Variety CI 最終候補の描画観測調査（v383）

## 対象と判定

- 最終候補 `738f80e461d234e92429c60fe70a6d3c0067c292` の [run 48982444778 / job 150658208816](https://github.com/tacurry0/bbg/actions/runs/48982444778/job/150658208816) は `tests/variety-browser-v289.mjs:79:180` の `assert(model.visible)` で失敗。途中候補の [run 48977879532 / job 150643463809](https://github.com/tacurry0/bbg/actions/runs/48977879532/job/150643463809) は同じ旧 fixture で PASS。既知失敗には分類せず、今回調査した。
- 失敗していた `visible` は `vfx.derbyShow.group.visible`。先行する25人・通常サイズ・通常選手モデル・`pyro === 'variety-all'` は通過済み。ログの `screen: false` は `#game.hidden === false`、つまりゲーム画面は表示中である。
- 旧 fixture は `revealUntil` 内の各実 render で観測結果を上書きし、`waitForFunction(n === 25)` の後に別の evaluate で表示状態を読む。既存の全員守備カードは画面演出2400 ms、花火は2200 msで終わるため、正常に表示済みでも末尾200 msの消灯値で上書きされ得る。
- 元CIには reveal age / 個々のrender履歴が無いため、その実行での厳密な割り込み順序までは断定しない。実コードを用いた時点不一致の再現と、修正fixtureによる実ブラウザー確認を根拠に判定する。

## 実装範囲

本番 `dist` は変更しない。表示期限、ゲーム進行、入力条件、待機上限を緩和しない。

- `tests/helpers/variety-reveal-observer-v383.cjs`: 完了した実renderの値を受け取り、同一 window ID ＋ card serial の最初の可視結果を保持する。25人・該当花火・可視・有限の有効reveal内時刻が必要。消灯後は別の `expired` に保存。診断は24フレーム上限。
- `tests/variety-browser-v289.mjs`: 上記の実観測を使用。既存の人数・scale一致・通常モデル・演出種類・可視のassertを維持し、実時間経過後の消灯も確認する。既存の手札/入力検査はそのまま。成功/失敗と時刻履歴を `tests/screenshots/variety-v383-report.json` に保存。
- `tests/variety-reveal-v383.cjs`: 新規の最上位CJSは1本。補助helperは既存の全体231本走査とは別の補助ファイルとして扱う。workflowへの追加は親担当。

## Node 再現と検証

`node tests/variety-reveal-v383.cjs` PASS。

実 `NightGame` の全員守備カードを適用し、実 `DerbyStadiumShow.update` を8時刻で呼ぶ。Three.jsはバンドル済みvendor、canvasテクスチャのラスタだけ既存math fixtureの代用を使用する。

| 経過 | 実group可視 | 意味 |
|---:|:---:|---|
| 0 / 300 / 1200 / 2199 ms | true | 通常の表示区間 |
| 2200 / 2300 ms | false | reveal中だが花火は終了 |
| 2400 / 2500 ms | false | reveal終了後 |

旧採取条件を同じ実結果列に適用すると最後の値は2300 ms / falseとなり、旧assertの失敗を再現する。新観測は実可視結果を保持し、2400 msの消灯を別に保持してPASS。別window・同windowの別serial・一度も可視でない結果・人数不足・別種類・期限外true・不正時刻を誤って合格として採らない。各実update前後の公式snapshotも同一。

`DerbyStadiumShow` の基点v382との差は、アプリ内 `nightSettings.reduceMotion` も既存のOS設定と同様に尊重する条件だけ。2200 / 2400 msの期限と経過時間算出は同じである。通常条件とreduceMotion時の非表示をこのNode試験で確認した。

## ローカル実ブラウザー

最初の2回はローカル起動時に必要な `FONTCONFIG_PATH=/tmp/nbfc FONTCONFIG_FILE=/tmp/nbfc/fonts.conf` を付け忘れ、実画像で全体の文字表示が空白になった。1回目は12枚手札のinnerText検査、2回目は手札終了ボタンの可視性検査で停止。2回目のtextContentには正しい12枚手札がある。初期にUI描画待ち不足と説明したが、画像と追加診断からその説明を訂正し、途中で追加した手札待機変更も撤回した。

この2回は対象の実render観測を取得しておらず、花火修正の成否の根拠にはしない。失敗履歴は `source/NIGHTBALL-v56/work/variety-ci-diagnostic-v383.log`、`variety-ci-diagnostic-before-v383.png`、`variety-ci-font-missing-v383.log` に保存。

既存のフォント設定を指定した再実行は **exit 0 / PASS**。

```sh
CHROMIUM_PATH=/tmp/chromium FONTCONFIG_PATH=/tmp/nbfc FONTCONFIG_FILE=/tmp/nbfc/fonts.conf node tests/variety-browser-v289.mjs
```

実際の1ページWebGL描画で同一 window 1 / serial 2 を採取した結果は次のとおり。モデルとVFXの値は完了した実 `StadiumRenderer.render` の直後に読む。fixtureから可視性・ゲーム時計・カード期限を変更していない。

| 実経過時刻 | group可視 | 人数 | 通常 / 追加scale | 花火種類 | reduceMotion |
|---:|:---:|---:|---|---|:---:|
| 99.9 ms | true | 25 | 2 / 2 | variety-all | false |
| 1099.9 ms | true | 25 | 2 / 2 | variety-all | false |
| 2116.6 ms | true | 25 | 2 / 2 | variety-all | false |
| 3466.4 ms | false | 25 | 2 / 2 | variety-all | false |

99.9 msの可視観測を保持したまま、3466.4 msの期限後消灯も確認した。全ケースで追加選手は通常モデル。320 / 360 / 390 / 430 pxの配置・hit target、予約 / 取消、敬遠、12枚手札、終了ボタンの表示位置、11枚への正しい消費、JS pageerror 0も従来のフローを完走。最新のカード演出PNGを原寸で確認し、文字の空白化は解消している。

最終結果は `source/NIGHTBALL-v56/tests/screenshots/variety-v383-report.json`（`passed: true`）、実行ログは `source/NIGHTBALL-v56/work/variety-ci-final-v383.log`、画面は同screenshots配下の `variety-v289-{320,360,390,430}.png` と `variety-v290-{hand,all-confirm,all-reveal}.png`。

今回確認した問題はテストが正常な表示終了を未表示として扱う観測方法であり、本番runtimeの変更は不要だった。元の失敗CIは履歴として残し、修正fixtureのCI再実行は親担当が新候補で行う。このローカルPASSを元runの成功として書き換えない。
