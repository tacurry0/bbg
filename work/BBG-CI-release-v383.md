# v383リリースCI記録：マージ済み・Pages deploy成功

観測時点：2026年12月12日 23:31 JST。元のFAILと、その後のPASSは別々の結果として保持する。

| リリース情報 | 確認内容 |
|---|---|
| マージ | [PR #107](https://github.com/tacurry0/bbg/pull/107) をsquash merge済み |
| main commit | `22797bb069ee9fd9f7dd024bd5a46e3658a14cde` |
| 最終候補 | `99b7cbc9c0af455a353d2fe3f0dbdd461a0c4f3e` |
| runtime tree | `fdd9727fd965b8743d99e6dc1ca9c48a2ca17946`。候補とmainで不変 |
| Pages deploy | [run 48984615269 / job 150665109584](https://github.com/tacurry0/bbg/actions/runs/48984615269/job/150665109584) **SUCCESS** |

公開実URLと保存profileの操作検証は、担当の[進捗記録](BBG-progress.md)および[公開検証スクリプト](../source/NIGHTBALL-v56/tests/public-release-v383.mjs)を参照する。Deploy成功を、その操作検証の代わりにはしない。

## 統合CIとラインアップ

| 対象 | 確定結果 |
|---|---|
| 候補99bの[統合run 48983933332](https://github.com/tacurry0/bbg/actions/runs/48983933332) | 13job中11 SUCCESS。visual [150662937404](https://github.com/tacurry0/bbg/actions/runs/48983933332/job/150662937404)もSUCCESS。FAILはWebGL onlineとnative入力理由未記録のquality |
| mainの[統合run 48984615045](https://github.com/tacurry0/bbg/actions/runs/48984615045) | 13job中12 SUCCESS。engine、Canvas、PWA、visual、performance、broadcast/audio、player presentation、action、HUD、home、mode scope、qualityが成功。WebGL onlineはFAIL |
| 候補99bの[Lineup run 48983933350](https://github.com/tacurry0/bbg/actions/runs/48983933350) | 6系統すべてSUCCESS |
| mainの[Lineup run 48984615129](https://github.com/tacurry0/bbg/actions/runs/48984615129) | human・mochi・momonga・mie・yosi・studioUGの6系統すべてSUCCESS |

mainのpush workflowは全14件が完了し、6 SUCCESS / 8 FAILURE。各jobのID・URLは[機械可読記録](ci-release-v383.json)に保持した。すべてのCIが成功したという扱いにはしない。

### native入力：元FAILとmainの54PASSを区別

- 候補99bの[quality job 150662937543](https://github.com/tacurry0/bbg/actions/runs/48983933332/job/150662937543)は47検査PASS後、`result:false / phase:pitch / rejected:true`でFAIL。旧fixtureは拒否理由を保存しておらず、原因は未確定。
- mainの[quality job 150665109122](https://github.com/tacurry0/bbg/actions/runs/48984615045/job/150665109122)は**54検査PASS**。実native離指は`segment / 277 ms`で受理1回。[成果物16621795423](https://github.com/tacurry0/bbg/actions/runs/48984615045/artifacts/16621795423)。
- mainの成功は元CIの理由を確定しない。[native追跡記録](BBG-native-input-CI.md)では追加計測のlocal 54PASSと、その後のlistener cleanupを区別した。最終cleanup付きfixtureはテスト専用追補CIの対象。実操作・assert・timeout・runtimeは変更していない。

## Node：mainは150 PASS / 82 FAIL

main [run 48984615066 / job 150665108895](https://github.com/tacurry0/bbg/actions/runs/48984615066/job/150665108895)は232本を実行。失敗集合は、[全CJS比較記録](node-regression-v383.json)の基点でも失敗する81件と、旧Node専用workflowにPlaywrightが未導入の`online-pregame-v217.cjs`の計82件に完全一致する。追加・欠落とも0。新しい`variety-reveal-v383.cjs`はPASS。

候補99b [job 150662937433](https://github.com/tacurry0/bbg/actions/runs/48983933371/job/150662937433)は149 PASS / 83 FAILで、`rules-v16.cjs:17:95`の`double ≠ buntout`が1件増えていた。同じ変更なしのfixtureを基点と現版で比較すると、seed 1〜4は双方PASS、seed 5は双方同じ行・同じ値でFAILする。mainの再実行ではPASSした。これは新たに観測した既存の乱数依存fixtureであり、元CIのseedが保存されていない点を維持する。

各checkoutの`source/NIGHTBALL-v56`での再現コマンド：

```sh
node -e 'let s=5;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};require("./tests/rules-v16.cjs");'
```

比較実行はNode v24.24.0、元CIはv22.23.5。固定rollはswing直後に解除され、その後の送球を通常乱数で進めるfixtureである。

## mainの失敗分類

| workflow / job | 観測と分類 |
|---|---|
| [Smoke / 150665108928](https://github.com/tacurry0/bbg/actions/runs/48984615064/job/150665108928) | `verdict-vision-v220.cjs:12`の古いcallTime文字列assert。[基点job150603236878](https://github.com/tacurry0/bbg/actions/runs/48965184327/job/150603236878)と同じ |
| [Verify graphics / 150665109215](https://github.com/tacurry0/bbg/actions/runs/48984615161/job/150665109215) | **新しいfixture契約不整合**。`premium-graphics.mjs:40`の仮モデルにfeetが無く、実shoeを使うhelperでTypeError。基点の失敗と同一扱いしない |
| [Match feel / 150665109134](https://github.com/tacurry0/bbg/actions/runs/48984615099/job/150665109134) | `fielding-v270.cjs:63`、scenario 0 play 0。[基点job150603236410](https://github.com/tacurry0/bbg/actions/runs/48965184256/job/150603236410)と同じ |
| [Match polish / 150665109165](https://github.com/tacurry0/bbg/actions/runs/48984615142/job/150665109165) | 同じ既知fielding-v270失敗。元のpolish workflowは別の古いsource assertで先に停止していたため、その停止点まで同一とは扱わない |
| [Broadcast / 150665108804](https://github.com/tacurry0/bbg/actions/runs/48984615055/job/150665108804) | `broadcast-visuals-browser-v341.mjs:89`の`8 !== 0`。[基点job150603236261](https://github.com/tacurry0/bbg/actions/runs/48965184272/job/150603236261)と同じ |
| [Pregame WebGL / 150665108936](https://github.com/tacurry0/bbg/actions/runs/48984615102/job/150665108936) | setupはPASS、その後pause表示が30秒timeout。再接続画面と長い処理間隔を記録。[既存ローカルWebGL失敗](BBG-online-verification.md)と同じ停止箇所。基点CIの旧replay assertとは別 |
| [統合WebGL online / 150665109112](https://github.com/tacurry0/bbg/actions/runs/48984615045/job/150665109112) | field待機30秒timeout。両側aimでpause、切断・再接続中。guestで最大7941msのtimer gap。既知の二画面WebGL未完走としてFAILを保持 |

### Premium修正の状態

元mainの新規FAILを保持する。実productionの3呼出経路はすべて左右feetを持つ`makePlayer`のactorを使っており、旧fixtureだけが欠落していた。

R2がfixtureを実actorへ変更し、左右shoe各2mesh・顔/服/rootの子数不増・実アニメーション0/80/160/240msでの靴追従を検査した。`node tests/premium-graphics.mjs`は**local PASS**。本番guardやno-opは追加していない。[詳細記録](BBG-premium-CI.md)。

**追補CIは未完了。** 後続`graphics-v56.mjs:96`の`+π/2 ≠ −π/2`は、[基点job150603236344](https://github.com/tacurry0/bbg/actions/runs/48965184292/job/150603236344)と同じ値で引き続きFAILするため、Verify graphics全体をPASSとは報告しない。

## 引き継ぎ

この時点の新規runtime変更は0。native診断とPremium契約修正はテスト専用追補へ進め、rootがそのcommit・PR・CI結果を本記録に追記する。元のFAIL、local修正版PASS、追補CI結果を混同しない。

## PR #108の最終追補CI

[PR #108](https://github.com/tacurry0/bbg/pull/108) の候補 `5f4749ee7744f615e100df7734fcfddf4a8cb105`、実test merge `dbe07dd49688b8b0112aced5aa7aea79a6c13eb7` で確認した。

| 検証 | 確定結果 |
|---|---|
| [統合run 48986491828](https://github.com/tacurry0/bbg/actions/runs/48986491828) | 全13job完了。12 SUCCESS / 1 FAILURE（WebGL online） |
| [native・HUD・保存再開](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062807) | cleanupを含む最終fixture54項目PASS。実touch生成→判定12.4ms、受理1/拒否0、295.7msのtail評価。元99bの拒否理由は未確定のまま |
| [engine / premium](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062823) | SUCCESS。実actorと実shoeへ修正したpremiumもPASS |
| [厳密PWA更新](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062947) | 15項目PASS。新waiting installed、旧active activated、全276/276資産、欠落0、例外0 |
| [Canvas online](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062597) | pregame4群＋全試合28項目PASS。両役割の得点・入力時刻・送球前変更・切断復旧を確認 |
| [画面・モデル・球場](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062845) | 77項目PASS。モデル/球場/品質/復旧、72の実接触サンプル、描画・shader例外0 |
| [Node全体](https://github.com/tacurry0/bbg/actions/runs/48986491780/job/150671062527) | 232本中150 PASS / 82 FAIL。mainの失敗集合に対し追加0/欠落0。全体SUCCESSとは扱わない |

[WebGL online](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062952) は3/28のsetup後、最初の投球前のaim/epoch0で再接続となり、field待機30秒timeout。実投球要求・swingとも0。hostの最大longtask6601ms/RAF6599.7ms、guest9152ms/RAF9699.7msを保存した。Canvas成功をこの未完走の代わりにはせず、native ICE・物理端末でのWebGL対戦は未確認のままとする。

最新の[性能比較](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062961)も、初期decoded bytes 12,719,880→10,245,122（19.46%減）、描画呼出493→238 / 467→259 / 400→251は同一。CPU中央値は投球9.0→11.5ms、打撃8.1→8.1ms、外野7.1→9.6ms。CPU高速化や実機FPS達成は主張しない。

詳細は [ci-followup-v383.json](ci-followup-v383.json)。検証対象のsource treeは `7f62415fcaa7fd6603c7d3ac0f61abda98435585`、workflow treeは `d433b17491c41765080cb2f35e6162ffb067d678`。この結果を追記する最終コミットはwork内の記録だけを変更し、両treeと配信dist `fdd9727fd965b8743d99e6dc1ca9c48a2ca17946` を維持する。最終マージSHAと再配信結果はPR #108および主PR #107に確定記録する。

