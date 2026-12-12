# v383 最終統合CIのnative入力追跡

## 現在の判定

元CIの失敗は未確定のまま保持する。本番runtime・入力の判定条件・timeoutは変更しない。直前候補の54項目PASS、今回CIのFAIL、追加計測したローカル54項目PASSを別の結果として記録する。

- 直前候補 `738f80e` の統合 [run 48982444821](https://github.com/tacurry0/bbg/actions/runs/48982444821) は、同じ本番runtimeで quality-integration 54項目PASS。
- 新候補 `99b7cbc` の [run 48983933332 / job 150662937543](https://github.com/tacurry0/bbg/actions/runs/48983933332/job/150662937543) は47項目PASS後、`quality-integration-v383.mjs:112` のnative入力検査でFAIL。記録は `result:false, phase:'pitch', rejected:true`、pitch progress約0.347、paused/startBlockedともfalse。
- 旧fixtureは `input.reason` を記録していなかった。`stale-event`、履歴の不連続など、どの拒否条件だったかは元ログから確定できない。同runtimeであることだけを理由に無視しない。

## 時間指標の注意

元ログの `input: 11.2 ms` は `performance-probe.js` の「イベント受信から次frameまで」。イベント配送の遅延ではない。`eventToNextFrame` は255 msで、差は約243.8 msとなり、`input-timing.js` の250 msイベント鮮度判定に近い配送遅延の候補を示す。同モジュールの50 msは長いframeの区間切詰めとtail補間の上限で、履歴全体は最大24 segment。元CIで50 ms超のframeに伴う履歴切断に該当したかも、元ログでは不明である。

ただし両値は2イベントの集計値であり、同一pointerupの差だとは断定できない。これを拒否理由確定の根拠や、閾値を緩める理由には使用しない。

## 追加した診断と実行結果

変更したのは `source/NIGHTBALL-v56/tests/quality-integration-v383.mjs` の観測だけ。実native pointerdown/upの `isTrusted`・pointer種別・event timestamp・受信時刻・正規化結果・入力履歴と、実 `g.swing` の返値・拒否理由・判定直前時刻を採取する。タッチ操作、既存assert、ゲーム進行、待機上限を維持した。

```sh
CHROMIUM_PATH=/tmp/chromium FONTCONFIG_PATH=/tmp/nbfc FONTCONFIG_FILE=/tmp/nbfc/fonts.conf QUALITY_OUT=work/quality-native-investigation-v383 node tests/quality-integration-v383.mjs
```

追加計測の初版による全フローは **exit 0 / 54項目PASS**。同じHUDの投打2側・サイズ・言語のマトリクス後に、1回のnative touchを受理した。

| 観測 | 実値 |
|---|---|
| native event | isTrusted=true、pointerType=touch |
| pointerupのstamp / 受信 | 133900.9 / 133930.9 ms（配送30.0 ms） |
| swing直前 | 133931.2 ms（stampから30.3 ms） |
| 実打撃評価 | segment、244.6 ms、受理1回 |
| 受理後phase | miss（空振りも正規の入力受理として検査） |
| 例外 | 0 |
| 5回開始の後半3回 | 183 geometry / 39 textureで安定、replay / blob URLとも0 |

最終実測は `source/NIGHTBALL-v56/work/quality-native-investigation-v383/report.json`（status=passed、54 checks）、ログは同project内 `work/quality-native-investigation-v383.log`。

実行後レビューで、追加したcapture listenerが旧gameを後続の5周まで保持する点を指摘された。採取直後と例外経路で両listenerを解除し、cleanup用参照も破棄する限定修正を行った。入力処理・判定・待機は変えず、この解除を含む最終fixtureは追補CIで再確認する。上記の54PASSは解除追加前の実行結果である。

この成功は元CIの失敗理由を確定したものではない。元FAILをPASSへ上書きせず、テストのみの追補PRで診断をCIへ載せて確認を継続する。ローカルブラウザーは終了し、GPUは親の公開確認へ返却済み。担当fixtureと本記録を凍結する。

## PR #108の最終fixtureでのCI結果

[run 48986491828 / job 150671062807](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062807) は **SUCCESS / 54項目PASS**。候補 `5f4749ee7744f615e100df7734fcfddf4a8cb105` をmain `22797bb`へ統合した `dbe07dd49688b8b0112aced5aa7aea79a6c13eb7` をcheckoutし、listener cleanupを含む最終fixtureを実行した。判定条件・入力操作・待機上限・runtimeは変えていない。

実touchのdown/upはともに `isTrusted=true`。down配送10.8ms、up配送12.0ms、up生成から判定まで12.4ms。upのstampは159827.9、受信159839.9、判定159840.3ms。正規化fallbackなし、受理1回・拒否0回、評価295.7ms/source=tailであった。イベント時刻は直近区間の末尾から12.5ms後で、既存の50ms tail範囲内にある。受信時刻へ置き換えてはいない。

保存・再開、5回開始後の資源上限、動画blobの解放、未捕捉例外0もPASS。[artifact 16621423385](https://github.com/tacurry0/bbg/actions/runs/48986491828/artifacts/16621423385) に最終結果を保存した。**この54PASSから元99bの拒否理由を推定しない。元FAILの原因は理由ログがなく未確定のまま。**
