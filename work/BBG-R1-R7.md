# R1 読込・R7 UI 進捗

基点v382、統合候補v383。実機ではなくChromium 140/ソフトウェアWebGLとCanvas fallbackで検証。

## 実装

- graphicsQuality低/標準/高/最高、presentationMode full/standard/fast、reduceMotionを既存設定に追加。旧値検証。画質/揺れは即時、演出は次の通常試合。通信未合意のonlineはfull。
- CPU/観客6択を3×2へ。先発等の子画面から戻るスクロール復元、開始/観戦の連打ガード、正式チーム名2行+title。1〜9回・予報・既存全選択肢を維持。
- HUD能力ラベルを2段にし省略撤去。320pxは「制球」。球種名は実フォント測定→自然な語の分割→公式短称。投手カードの実測下端を共有CSS変数にしABS/風との衝突を解消。
- pitch-pickerの画面領域は数値キー比較で不要な再レイアウト抑制。
- ホームその他13項目と実行先を維持、カテゴリ順/色を整理。バラエティの文字contrast、ニュース背景と文字優先幅、選択/フォーカス表示。
- 原画保持+WebP縮小版: monkeys 1,192,702→171,772、logo631,495→178,848 bytes。球場は全球団ロゴ先読みを撤去し選択2球団のみ準備。
- 更新履歴全182件（v383込み）維持。最新3件を即時、旧179件を共有Promiseで後読込。失敗時の再試行・画面世代チェック、3言語登録を保持。
- ホーム動画退出/非表示でAbortControllerと世代番号により破棄、blob revoke。再表示再読込。ゲーム内reduceMotionも反映。
- Opt-in ?nb-metrics=1 のローカル計測: phase別median/p95/p99、33/50ms超率、入力→次frame、全描画pass集計、読み込み/longtask。個人データ保存/外部送信なし。
- Service Workerはcritical shell+静止home画像をinstall。過去キャッシュ素材を継承し、残りの全offline用資産はhome15秒待機後に3本ずつ共有タスクで取得、試合開始/非表示で中止。失敗は次回再試行。全279宣言資産のoffline保証を検査。
- 変更モジュールの全ライブURLをv383へ統合、release/VERSION/実行build/SW一貫。履歴の旧版数値は保持。

## 測定と確認済み

- Before: ../bbg-baseline/source/NIGHTBALL-v56/work/before/ja/390x844、Node122PASS/87FAIL（同一基点、Node24）。mainの既存CIでもNode/graphics等の失敗をGitHub上で確認済み。
- HomeのみSW無効: before230request /12,271,802bytes → after194request /9,856,709bytes（v383最終微調整前、最終再計測待ち）。
- 本当のService Worker有効・/bbg/・空storage: before504request /31,023,965bytes → after360request /17,778,615bytes、初回mp3/旧履歴取得0。裏のworker通信もサーバーで合算。
- home-fit-v311:14サイズ×3言語×再開あり/なしPASS。home-motion-v277:実動画/代替画像/非表示/軽減/押下経路PASS。
- pregame-v212:320/390/412の実タップ、チーム/9回/球場/先発/打順/プリセット/開始PASS。
- quality-integration:設定4画質/演出/軽減、setup6組、実開始/球種選択、投打2側×5組の能力ラベル/球種名/投手meta配置はPASS。最終54項目/15画像PASS。投打2側でHUD/操作倍率75〜120%、文字/5点tap領域、実touchのevent-time評価一回、保存再開/5周もPASS。スクショ原寸を目視しmeta3.4px衝突を発見→実測配置に修正。
- offline-history-v383:criticalとoptionalの分離、タスク共有、中止、失敗再試行、全offline資産、他cache保全、全履歴/訳PASS。
- pwa-upgrade-browser-v383:旧v382→新v383実worker待機/手動適用、試合中reload無し、旧中断試合/編集球団/人数ID/プリセット/ドリーム/登録曲blob/音量保持、全cache充足後offline起動/setup/latest notice、未処理例外0 PASS。
- Release notes/cache-wiring/PWA controller単体 PASS。

## 未完了・限界

- home-entriesは全13項目+7導線の実handlerとCanvas代替観戦開始/終了までPASS。practice等の実ゲーム開始は補足試験で確認。
- 実Android/iOS、120Hz実パネル、音声の実機試聴、ブラウザバー/仮想keyboard実機操作は未確認。CSSサイズ・DPRのエミュレーションと混同しない。
- Native RTCはlocal ICE timeout。入力担当の2page transport制御テストとGitHub既存RTC CIで切り分け。
- PR #107は作成済み（draft）。最終headのCI、マージ、Pages公開と公開版確認はrootが継続。最新状態はBBG-progress.mdとPRの記録を参照。

## 最終同条件比較（継続作業で再測定）

以下は最終ground/surface補正前の同条件計測。最終headの性能CI結果とは区別し、公開時点のCI記録はPR #107にも残す。

`tests/performance-comparison-v383.mjs` / `work/performance-v383.json`。同じ390×844、DPR1、seed/球団/球場/天候、別の新規context、SW無効。資源量はload完了+800ms時点。各場面30frame準備後の直近24frame、Three.infoの全render passを合計。実機FPSや常に得られる改善率を示す測定ではない。

| 指標 | v382 | v383 |
|---|---:|---:|
| ホーム資源件数 |230|190|
| 展開後bytes |12,271,987|9,774,503（20.35%減）|
| 初期化完了の観測時刻ms |3,537.2|904.5|
| 開始押下→資産準備ms |1,660|1,125|
| 開始押下→skip後の投球可能ms |9,791|5,132|
| 投球待ちdraw calls / triangles |493 / 685,644|234 / 567,652|
| 打撃待ちdraw calls / triangles |467 / 672,946|255 / 576,102|
| 外野飛球draw calls / triangles |400 / 658,038|245 / 585,530|
| 上記3場面CPU描画中央値ms |6.2 / 7.1 / 6.4|8.1 / 7.3 / 6.9|

描画呼び出しと三角形数は減った一方、追加姿勢処理を含むCPU描画の中央値はこの測定では少し増えている。ソフトウェア描画の画面間隔は非常に遅く、端末60fps達成と解釈しない。詳細p95/p99、33/50ms超率、geometry/texture、errorsはJSON参照。両版で未処理例外0。

最終ローカルquality-integrationでは5回の試合開始→home復帰の全てが181geometry/39texture、旧replay0、home動画blob0。54検査/15原寸画像、投打2側・3言語・320〜960幅をPASS。実touchはsegment時刻264.8msで1回だけ評価。投球カード下のmetadataは測定した下端を基準に置く。320px最大倍率でも球種/打撃ボタンの中心と内側4点が実ボタンへ当たる。

結果画面の繁体字・韓国語に残っていた混成文を修正。「試合の流れ」と得点文の表裏テンプレートを明示登録し、成績表の安打列は文脈が曖昧な「安」から「安打」に変更。汎用辞書全体の「安」は変更していない。actual renderer→i18nの3言語テストPASS、最終画面再取得はR6担当。

最終全CJS: R2/R3/R9の最終細目補完後に231本を実行し150PASS/81FAIL。careerの固定球fixtureとonline-pregameの共有skip/遅延ACK確認を修正して対象再実行済み。81失敗は全て基点でも失敗、新規失敗0。修正前の失敗、対象再実行、除外した既存3本を`work/node-regression-v383.json`へ記録。
