# v383 premium graphics CIの契約修正

## 元の新規失敗

main `22797bb` の [Verify graphics run 48984615161 / job 150665109215](https://github.com/tacurry0/bbg/actions/runs/48984615161/job/150665109215) は `tests/premium-graphics.mjs:40` から `decorateChibiPlayer` を呼び、`stadium-premium.js:229` の `p.feet[0]` 参照でTypeErrorになった。これは今回初めて失敗したfixtureであり、基点と同じ失敗には分類しない。

旧fixtureはroot/body/headと材質だけの仮モデルを渡し、足を作っていなかった。また、装飾4個がroot直下に増えることを期待していた。R2の実装では、靴の装飾が走り・スライディングで取り残されないよう、左右の実shoeを親にしている。

## 本番契約の確認

`decorateChibiPlayer` の実callsiteはstadium3dの初期選手、追加Variety選手、lineup用選手の3経路。いずれも実 `makePlayer` から返るactorを渡す。`makePlayer` は全roleで左右2個のfeetを生成して返すため、本番callsiteでfeetが欠ける経路は見つからなかった。

本番にundefinedを無視するguardやno-opを追加せず、fixtureを実actorの契約へ合わせる。本番runtimeは変更しない。

## 変更と検証

変更したテストは `source/NIGHTBALL-v56/tests/premium-graphics.mjs` のみ。既存の `loadEngine` / `mathRenderer` とバンドル済みThree.jsを使って実 `makePlayer` を呼ぶ。テクスチャのラスタだけ既存math fixtureの代用で、モデル・階層・アニメーションは実装を使用する。

- 実actorの左右shoeを確認し、各shoeへtongue/stripeの2meshずつが追加されることを検査。
- head/body/rootの子数が変わらず、顔・帽子・服の重複やrootに固定された靴装飾がないことを検査。
- 実 `animatePlayer` の0 / 80 / 160 / 240 msを使い、装飾のworld位置がshoe変換と一致し、rootに対する位置が実際に変わることを検査。
- 既存の球場・大量instancing・software fallback検査を維持。

`node tests/premium-graphics.mjs` は **PASS**（約0.31秒）。構文チェックと `git diff --check` もPASS。GPUは使用していない。

## 後続の既存失敗との区別

基点の [run 48965184292 / job 150603236344](https://github.com/tacurry0/bbg/actions/runs/48965184292/job/150603236344) ではpremium検査がPASSした後、別の `graphics-v56.mjs:96` で角度 `+π/2` と期待 `−π/2` の不一致が発生していた。

今回も修正後に `node tests/graphics-v56.mjs` を実行し、先行の全球場・6club等がPASSした後、同じ96行・同じ数値でFAILすることを確認した。この後続失敗は残しており、premium修正によってVerify graphics全体がPASSしたとは報告しない。

変更範囲はこの記録と上記テストの2ファイル。native入力の凍結済みfixture/記録、本番runtime、その他の判定は変更していない。

## PR #108のCIで修正版を確認

既存の統合engine jobへ同じ `node tests/premium-graphics.mjs` を追加した。[run 48986491828 / job 150671062823](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062823) は **SUCCESS**。候補 `5f4749ee7744f615e100df7734fcfddf4a8cb105` のtest merge `dbe07dd49688b8b0112aced5aa7aea79a6c13eb7` で、premiumのPASS行とengineの正常終了を確認した。

元mainの新しいfixture失敗は解消した。後続の既存 `graphics-v56.mjs:96` の不一致は別のままであり、旧Verify graphics workflow全体が成功したとは扱わない。
