# BBG Web 7弾統合 進捗

- BASE: 34eb1bce704ebc2aa8061bf808d1417c5d71635b (v382)
- BRANCH: 主改修 feat/web-seven-rounds-v383（PR #107マージ済み）。検証追補 test/v383-native-input-diagnostics。
- TARGET: v383。mainへの統合SHAは22797bb069ee9fd9f7dd024bd5a46e3658a14cde。
- PUBLICATION: ユーザーがPR・マージ・GitHub Pages公開・公開版確認まで承認済み。途中確認不要。
- 対象: R1/R2/R3/R4/R6/R7/R9。Android・新モード・守備走塁判断の変更は対象外。
- BASELINE: ../bbg-baseline (同一基点の独立worktree)
- 環境: Node v24.24.0、ffprobe、Chromium 140 /tmp/chromium (FONTCONFIG_PATH=/tmp/nbfc)、ソフトウェアWebGL。実機ではない。CI Node22で再検証。

## 最新の到達点（公開確認・最終追補CIを完了）

- [PR #107](https://github.com/tacurry0/bbg/pull/107) はmainへマージ済み。[Pages run 48984615269](https://github.com/tacurry0/bbg/actions/runs/48984615269) は成功。公開URLは https://tacurry0.github.io/bbg/ 、公開アプリはv383。
- 公開先を新規ブラウザーで実操作し、初期化後のv383、お知らせ、版付きscript、1回制の通常対戦、明示skip、球種変更、4つのHUD、3D描画、ホーム復帰を確認。JavaScript・shader・主要配信エラー0。最終snapshotにはactive/controller=activatedとv383のHTMLキャッシュを実記録した。
- 旧382で実保存したprofileは、準備用fixtureのasync待機がinstall完了前に成功扱いとなり、旧workerを有効化する前に終了していた。公開後のoffline初回起動はFAILとして保持。原本の複製から旧382のHTMLと5設定を読み取り、公開383への通常online移行・実対戦UI・設定保持・完全に閉じた別ブラウザープロセスでのoffline383起動まで39項目PASS。保存snapshotで待機workerなし・旧版cacheなしも独立2項目PASS。旧382のインストール済みworkerから公開更新bannerを経由する実証とは区別する。
- local PWAの同型の非同期待機2箇所も修正して全15項目PASS。旧workerを動かした実382から新workerのinstalled待機、手動反映、保存移行、中断試合再開、全宣言276資産のcache充足（欠落0）、実383のoffline起動を確認。過去の279件という記録と最新の宣言276件を混同しない。
- candidate99bのquality CIは47項目後に入力を拒否しFAIL、元ログに拒否理由がなく原因未確定。PR #108の追加診断・listener cleanup込みの最終fixtureは54項目PASS（job150671062807）。実native touchは生成から判定12.4ms、受理1回/拒否0、評価295.7ms/tail。元FAILを今回の成功へ置き換えない。
- main統合CIは13件中12件SUCCESS。WebGL2画面の全試合は未完走。Canvasの28項目とpregame4群はPASS。Node CIは232本中150PASS/82FAILで、過去の基点失敗81本＋旧Node-only jobのPlaywright未導入1本と同じ失敗ファイル集合。各失敗の原因を一括同一と断定しない。
- PR #108の最終統合CI（run48986491828）も全13jobを完了し12 SUCCESS、WebGL onlineは投球前の再接続でFAIL。画面・モデル・球場77項目、PWA15項目、Canvas全試合28項目＋pregame4群、engine/premiumはPASS。Nodeは同じ150PASS/82FAIL。`ci-followup-v383.json`に実測・job URL・未確認範囲を保存した。
- main専用graphics CIで新たに見つかったpremium fixtureのfeet欠落は、実makePlayer・靴への追従を検査する形へ修正しlocal PASS。PR #108のengine CI（job150671062823）でもPASS。後続graphics-v56の既存FAILとは分けて記録する。実配信distは変更していない。
- 最新の同条件性能比較（PR #108 / job150671062961）は初期decoded bytes 12,719,880→10,245,122（19.46%減）。描画呼出は493→238 / 467→259 / 400→251。CPU中央値は9.0→11.5 / 8.1→8.1 / 7.1→9.6msで、投球・外野では増加している。CPUや実機FPSが改善したとは報告しない。
- 公開後の細目・CI結果は `BBG-public-release-v383.md`、`BBG-native-input-CI.md`、`BBG-CI-release-v383.md` に確定記録した。PR #108の最終マージSHAと再配信は主PR #107/追補PR #108を正本とする。最終記録追記はwork内だけで、検証済みsource/workflow treeを変えない。以下の過去checkpoint・当時の未公開記録は時系列の証拠として保持する。

## 2026-12-12 続きのチャットから再開

- 作業ツリーを復旧: `/workspace/scratch/9b0a689469a0/bbg`。前回統合コミット `f3b5d4b` と未コミット修正を保持。remote mainは再確認して `34eb1bc` のまま。作業ブランチをGitHubにも作成済み。変更内容の反映/PRは最終検証後。
- 添付仕様のコピー: `/workspace/scratch/798f55ff15f9/upload/BBG_Web_7Rounds_Implementation_Prompt_JA.md`。
- 下表は継続作業の証拠で更新。実装と検証を別管理し、部分検証は一括PASSにしない。原寸画像/測定JSONの詳細は担当別記録を参照。
- 再確認PASS: 入力2,256比較、投打10,000組/241軌道/48解決プレー、通常32試合/16再開、contact-rules（ポール/バウンド/屋根/ファウルチップ）、4件の前回新規CJS失敗修正、更新/オフライン単体、音源39バンク/1,951人。
- 実UI54項目、online Canvas28項目とpregame、432接触、履歴照明/最終決着/足音、T14/T17の自然動作と実接触近景を確認。最終細目レビューで検出したR2の握り/表情/胴/シワ/再生接地、R3の滑走跡/砂ぼこり/ベンチ、R9の飛球定位を補完し対象試験PASS。R2最終12姿勢/表情・録画2系列/16画像もPASS。最終runtimeの全CJS231本は150PASS/81baseline FAIL/新規FAIL0。最終headのCI・マージ・公開確認へ進む。WebGL onlineの未完走は別の制限として記録。
- ブラウザ試験はsoftware WebGLの競合で擬似的な通信切断を起こすため直列実行する。Nodeのみの試験は並行可。
- 実Android/iOS、実パネルHz、音の実機試聴は未確認。仮想サイズ・ソフトウェア描画の結果を実機結果と書かない。

## 再開方法

このファイル、BBG-R1-R4.md、BBG-R2-R3.md、BBG-R6-R9.mdとgit diffを照合する。添付指示書は `BBG_Web_7Rounds_Implementation_Prompt_JA.md`（現セッション: `/workspace/scratch/798f55ff15f9/upload/`）。未検証をPASSにしない。

## 分担

- input_and_ballplay: R1-01〜03/R4、game/play-feel/field-visuals、app入力・時刻部分
- players_and_venues: R2/R3、stadium3d/モデル/球場、R1 renderer品質
- broadcast_and_audio: R6/R9、replay/results/intro/lineup/camera/audio/music
- root: R1読込・計測・統合、R7ホーム/設定/HUD/翻訳、baseline/ブラウザ/回帰/CI/公開

## 作業項目

|ID|内容|状態|証拠・残件|
|---|---|---|---|
|R1-01|最初に再現テストを書く|実装済み|旧281ケース再現、新2,256比較 PASS（BBG-R1-R4）|
|R1-02|イベントを入口から最後まで通す|実装済み|本番入力入口・取消・別指・epoch・1操作1回。実タッチもPASS|
|R1-03|時間軸の計算|実装済み|同一離指30/60/90/120Hz、補助境界・不規則更新・guest/host時刻 PASS|
|R1-04|基準計測と描画負荷|実装済み|ローカルopt-in計測、全renderパス集計。終盤の接地補正前の同条件比較で初期bytes20.35%減（performance-v383.json）、最終headはCIで再測定|
|R1-05|初回アクセスを軽くする|実装済み|画像/音/履歴/SW分割。旧版→新版更新、厳密な待機へ修正後の最新宣言276資産/欠落0 PASS|
|R1-06|描画品質の4段階|実装済み|4品質・旧設定既定値・DPR・失効復旧 PASS。実機FPS未確認|
|R1-07|CPU負荷、メモリ、ライフサイクル|実装済み|HUD同状態100回でDOM更新0。最終quality CIで試合開始→home5周のGPU資源上限・replay/blob解放を検査PASS|
|R2-01|役割別のリグを確認する|実装済み|役割/6モデル系統/全フォームの識別・混成交代 PASS|
|R2-02|体格と材質|実装済み|眉/口の状態追従とreset、胸郭/骨盤の独立、圧縮側の短いシワを接続。専用Node418項目PASS。最終12姿勢/表情＋録画2系列/16画像、眉と実GLBのシワの遮蔽・可視性もPASS|
|R2-03|人型の二関節IKと接地|実装済み|2,000 IKケース・支持足・432実表面接触。最大表面差1.011mm/両手gap0、自然動作の腰支点と実頂点接地PASS|
|R2-04|投手と捕手の動作譜|実装済み|連続投球/リリース接続、72実render接触、捕手配置検証|
|R2-05|打者の動作譜|実装済み|バントの別握りと力を逃がす短い動作を接続。6系統/左右の握りと通常復帰、432実接触の表面差/両手gapを再確認PASS。最終左右バント・モモンガ・詰まり/表情resetの画像も確認|
|R2-06|守備・走塁は動作を改善する|実装済み|自然slide/帰塁/tag/dive/jump 10系列、90数値時刻・60実描画/30PNG。全モデル×全天候の直積ではない|
|R2-07|既存キャラクターの扱い|実装済み|人型/もちにゃみ/みーちゃん/モモンガ/ヨッシー/UGの63項目PASS|
|R3-01|球場の種類を先に分類する|実装済み|6球場ID、custom/special、屋外↔ドーム5周 PASS|
|R3-02|芝生の3段階表現|実装済み|共有芝材質/遠中近LOD、4品質・球場画像確認|
|R3-03|土、白線、ベース、痕跡|実装済み|接地時間で同一32枠の跡を伸長/濃化。地表/雨/方向/重力に応じた砂ぼこり。ballpark-contact/mark-resources PASS、自然6系列36実描画/18PNG、dust36条件/6予算/30・60・120Hz PASS。公式状態/乱数不変|
|R3-04|スタンド・壁・背景の奥行き|実装済み|既存球場階層・設備/スタンド全区画・6会場比較。ベンチ反応の点差入力、未確定結果の抑制、待機捕手を含む守備中選手との重複除外を追加検証PASS|
|R3-05|時刻と照明|実装済み|5照明/天候、薄暮補間、履歴照明復元とlive状態不変 PASS|
|R3-06|観客を生きた集団に見せる|実装済み|東京ドーム満員25601/75%19203/50%12799/25%6400/無観客0 PASS|
|R4-01|投球の座標と球質|実装済み|21球種、速度/回転/曲率区分、旧descriptor fallback PASS|
|R4-02|ピッチトンネル|実装済み|同経過時刻の軌道、端点/接線/左右/延長の241軌道 PASS|
|R4-03|打撃判定とバットの立体接触|実装済み|共通論理バット/17+14+2探索、1万組の接触数維持、実接点接続 PASS|
|R4-04|打球の出方と感覚を揃える|実装済み|接触descriptor→物理→描画→音、48解決プレーとルール回帰 PASS|
|R4-05|接触時の短い演出|実装済み|85ms描画反応・音/振動設定、時計停止なし。実振動未確認|
|R4-06|調整の検証|実装済み|10,000比較/241軌道/48プレー/32通常試合/16再開（記録あり）|
|R6-01|演出の優先順位とテンポ|実装済み|3演出・入力優先・旧保存既定・online full。T20同seed9試合の公式記録同値PASS|
|R6-02|入場と選手紹介|実装済み|表裏9人×6系統=108到着点。DH無し、明示skipのみ PASS|
|R6-03|プレー中のカメラ|実装済み|live追尾/遮蔽/球と野手構図、official review分離 PASS|
|R6-04|状況ごとの中継演出|実装済み|実打順/成績/状況、HR12種と既存走者進行。回帰PASS|
|R6-05|投球開始からの記録|実装済み|投球先行記録/重要境界/役者と時刻・照明の不変スナップショット|
|R6-06|見返せる試合ハイライト|実装済み|6clip/4.5MB/1152sample上限、決着/押出/5追加視点、4画質×DPR1/2×接触0/40msの16画面PASS|
|R7-01|基準寸法と設計ルール|実装済み|320〜タブレット/横/3言語、既存デザイン寸法の整理|
|R7-02|ホーム画面|実装済み|13モード+7導線の実handler、14サイズ×3言語×再開2条件 PASS|
|R7-03|対戦設定|実装済み|1〜9回/CPU6択/先発/打順/プリセット/末尾スクロール実操作 PASS|
|R7-04|試合HUDを状態別に設計する|実装済み|投打2側×5条件、文字全表示/メタ配置/ボタン倍率75〜120%の54項目PASS|
|R7-05|設定、翻訳、入力と読み上げ|実装済み|旧設定保持、4品質/3演出/軽減、3言語結果文脈翻訳、入力経路 PASS|
|R7-06|見た目の合否を測る|実装済み|原寸15画像とDOM/タップ5点検査、before画像と比較|
|R9-01|現行の音の経路を保つ|実装済み|既存バス/同時再生/個別音量/世代/失敗再試行/登録曲保存を維持|
|R9-02|打球、捕球、足元|実装済み|6接触種、材質別足音/壁/捕球、実支持接点の重複抑制 PASS|
|R9-03|空間音響と観客の盛り上がり|実装済み|5球場音響/観客数/カメラ方向pan。実打球と飛距離に応じた到達区画の歓声定位、応援側の位置、保留/replay/無観客の抑制を接続。実flight→StereoPanner、16音あり/なし対の32プレーで公式結果/RNG不変PASS|
|R9-04|キャラクター音声の固定試験|実装済み|みーちゃん/モモンガ/混成/保留/再開/予測ファウル固定回帰 PASS|
|R9-05|音の試験方法|実装済み|22個別回帰、実gesture/OfflineAudio peak0.616 clipping0/mute0。実機試聴未確認|

## 検収 T01〜T38

|ID|状態|証拠・制限|
|---|---|---|
|T01|PASS|input-timing-v383 2,256比較。物理Hz試験であり実パネル測定ではない|
|T02|PASS|補助開始/終了・windup余り・不規則更新・長い停止を本番関数で検証|
|T03|PASS|cancel/別指/lostcapture/blur/resize/modal/pause/epochの本番入口検証|
|T04|PASS|mouse/pen/touch/keyboard/ATと左右補正、実touch1回=1swing|
|T05|PASS|連続ファウル/前球のpointer/球種選択・長押しのstale guard|
|T06|PASS|球のu=0/1/1.24接続、全フォーム/左右/セット位置、手と球の数値検証|
|T07|PASS|同経過時刻と正規化時刻を分離した21球種軌道比較（ballplay-v383.json）|
|T08|PASS|モデル/カメラ/品質が公式snapshotを変えない。6系統の実描画確認|
|T09|PASS|432論理接点/72実render、接触6分類・音・miss/bunt/破損回帰|
|T10|PASS|contact-rules/catch-sound/live-loose/ABS群、判定とone-shot音の回帰|
|T11|PASS|6系統×表裏×9人=108到着点誤差0、DH混入なし|
|T12|PASS|背景tap無効・明示skip、重複/境界入力guard、pause/resume実操作|
|T13|PASS|全フォーム画像、混成5系統、投手交代9件、保存復元・音プロフィール|
|T14|PASS|IK/投球接触と人型・mochiの自然動作10系列、90数値時刻・60実描画/30PNG。保持球誤差<1e-6m。全系統×天候×速度の直積は未網羅（BBG-T14-T17）|
|T15|PASS|6球場ID、custom/special、5回場面往復、非同期保護を実WebGLで確認|
|T16|PASS|照明/天候5条件、4品質、東京ドーム観客全段階、物理snapshot不変|
|T17|PASS|芝/土/濡れ土・32枠・event重複/交代/reset、自然slide連続画像、result初回描画と芝→土の汚れを確認。新資源UUIDによる試合乱数消費0（BBG-T14-T17）|
|T18|PASS|共通追尾/遮蔽と実場面、pole/roof/bounceの公式ルール、replay安全fallback|
|T19|PASS|実両側relay→2B→1B、既存帰塁/連打/2倍速系回帰。判断ロジック不変更|
|T20|PASS|演出別完走はPASS。同seedの1/3/5回×3演出=9試合、全79打席/51アウト・乱数消費まで一致|
|T21|PASS|12HR profile/6camera・実HR runner/skip、公式記録不変の回帰|
|T22|PASS|投球→接触→捕球、再選択と反復、公式状態/save/voice抽選の副作用0|
|T23|PASS|ABS/steal-challenge/touch-review、遅延ABSの両者確定/解放、音保留|
|T24|PASS|結果→all/next/end→元tab/scroll→再戦→homeを実UIで往復|
|T25|PASS|32完走の接戦/完封/引分・16再開、0clip/古い履歴なし・最終決着保持|
|T26|PASS|home全13+7導線、video/fallback/reducedmotion、未読/再開2条件|
|T27|PASS|pregame-v212/quality、実1〜9回・CPU・先発・打順・プリセット・末尾|
|T28|PASS|3言語/320〜横/投打両側/HUDと操作倍率、球種ラベル・カード干渉の検査|
|T29|PASS|v381/v376とv383回帰、準備済み同時発音/遅延音独立/確定結果一度|
|T30|PASS|4源OfflineAudio/各音量/遅延失敗/実pause-mute-replay、登録曲blob移行|
|T31|PASS|実予測、catch-before-seats/届かず/fair/bounce/replay/東京座標/無観客|
|T32|PASS|16復元（pitch/field/result/change）、実v382→383SW更新と全synthetic保存比較|
|T33|PASS（Canvas）|2つの実appページ・別JS realmで役割交換、品質/縦横/30/120Hz相当の入力周期、28項目。WebGL2画面の全試合は環境内で未完走、native ICEは未確認|
|T34|PASS|同2ページで短い切断/再接続/epoch/lock/両側skip/旧入力棄却。実通信網では未確認|
|T35|PASS|4品質/DPR1,1.25,2/強制WebGL失効復旧/試合開始→home5周と5会場周回。実機熱/FPS未確認|
|T36|PASS|実旧SW待機→手動適用、更新中reload無し、全cache後offline、他保存保全|
|T37|PASS|全入口/previewに加えpractice/pitching/derby実UI開始でquality=false/full/archive0、通常対戦はtrue/fast/archive1（BBG-T20-T37）|
|T38|PASS|通常32試合（1/3/5/9回、簡易fastForward無し）/16復元/最終end一回/実UI開始→home5周|

## 検証・公開状況

- 最終安定ソースの全CJS再実行: Node24.24、既存CIと同じ旧3本のみ除外。最終細目補完後の231本を実行し、150 PASS / 81 FAIL、baseline比newFailures=[]。開始/終了時に全dist JSのgit blob SHAが不変であることも検査。補完前の226本/145PASS記録はnode-regression-before-final-details-v383.jsonへ保存。careerの球コースfixture不整合は同seedのv382でも再現し、修正して再実行済み。online-pregameは共有skipのrelease ACKを2秒遅らせ、両者停止→ACK後の共通epoch解除を実経路で確認してPASS。修正前の失敗ログも保持。個別結果は `work/node-regression-v383.json`。
- quality-integrationのローカル54実UI項目/15原寸画像 PASS。native touch1回がsegment評価264.8msで一度だけ受理。試合開始→home5周で181geometry/39texture、旧replay0、home動画blob0、未処理例外0。checkpoint CIは全レイアウト項目を通過後、CPU投球待ち30秒でFAIL。試験だけを起動待ちと同じ90秒の有限予算にし、失敗時のphase/metricsも保存する。最終headで再実行する。
- 実PWA: local old382→383待機/手動適用/保存保全/全cache後offline PASS。ページ+worker通信は31,023,965→17,778,615 bytes（終盤の微小修正前）。実公開v382の初期化・お知らせ・版付きscript・SW/cacheと実UI保存の19項目PASS。専用old profileを保持し、公開後に新規起動と旧cacheからの通常更新を検証する（`work/public-prepare-v383.json`）。
- checkpointのCI: engine / home導線 / PWA更新 / HUD更新抑制 / broadcast音声 / visual-scenes / 性能比較がPASS。Lineup run48977879456は6系統すべて成功。いずれも最終ground/surface補正前のheadであり、最終headのCIとは区別する。集計は `work/ci-checkpoint-v383.json`。
- 公開状態: PR #107はdraft、マージ未実施、Pagesはv382。中間checkpointはGitHubへ保存済み。最終変更のblobを保存し、ローカル/remote tree SHAの完全一致を確認してbranch更新→最終CI→merge→deploy→実公開検証へ進む。最終SHA/CI/公開結果はPR #107の記録を正とする。
- 実Android/iOS、物理120Hz、実イヤホン/スピーカー、実ネットワークICEは未確認。エミュレーション/制御transportを実機/実網と記載しない。

## 最終検収で解消した事項と残る確認

- 接触近景の短縮投影（約16px）を、実記録バット軸を横から見る近景（130–131px）へ修正。球中心をバット軸へ合わせて内部へ埋めていた姿勢を、記録法線と実meshの表面接触へ修正。0msで公式球位置差0/表面差−0.976mm、40msで離球1.261m。4品質×DPR1/2×0/40ms、16条件の実ブラウザーPASS。公式snapshot不変。
- T14/T17の自然slide/帰塁/jump/tag/diveを実エンジンから採取し、90数値時刻・60実描画/30PNGを検証。旧diveの上半身消失を修正。非数値番号`—`の勝利ジャンプ、最終接地後の保持球、天然芝の跡、結果中の初回採取・芝→土の汚れを補正。追加した跡用THREE資源生成だけ私有乱数に分離し、試合乱数消費0。最終の詳細は `work/BBG-T14-T17.md`。
- 旧campaign browserが不完全なダミーactorを使っていたため、実renderer/実actorの6動作へ更新。元のscale例外と修正後の有限性をNodeで再現。旧broadcast browserの8!==0は基点CIでも同じ失敗であり、通常planとpreviewの経路不一致を独立VMで確認（`work/broadcast-baseline-v383.json`）。
- 最終Canvasオンラインは両役割28項目PASS、最終得点0–1 / 0–2で各ホスト・ゲスト同値。各2スイング、4実IBB、両守備変更、切断復旧を確認。旧driverの裏aim停止は、hostの紹介中に届き正当に棄却された投球を送信済みで固定したことが原因で、未受理時の有限UI再操作で補正。pregameの両側skipは2秒遅延ACK中の停止と、epoch5→6 / 7→8での解放を確認。いずれもfixtureのみ変更し、本番の権限/phase/epoch条件を維持（`work/BBG-online-verification.md`）。
- WebGL既定low/highは最初の投球前に約38秒のイベント処理停止で既存再接続が作動。低/標準でも初期描画longtaskと低frame cadenceにより、30秒時点でまだ1球目windup、未完走。heartbeatと権限状態を記録し、通信不具合と断定しない。WebGLの元CI jobを無効化せず残し、Canvasの全試合jobを独立追加。実網/実機WebGL完走は未確認。
- real-boardの既存8tap browserが期限までに3tapのみ受理した件は、6 engine methodsと6 UI/protocolブロックが基点と一致。停滞した同phaseTime列では両版同じ期限切れ。同じdriverのv382実ブラウザーでも8回中3回受理/5回は同phaseTimeで45ms未満として拒否、4.5秒期限で終了する同型失敗を再現。旧版にもある試験環境条件として記録（`work/BBG-board-CI.md`）。
- GitHub checkpoint commit `a5c896c0ace51fd161628428d37ea00e41454597`。109ファイルのローカル/remote tree `b990f7c6e3b80a6614600f466ecc38c4c2ec6372` 完全一致。これは最終接触/接地修正前の中間保存であり、公開版ではない。
- 元の添付指示書そのものは公開成果物へ複製しない。コードと今回作成した検証記録を反映する。
- PR: https://github.com/tacurry0/bbg/pull/107 。最終マージSHA・deployment・公開383の観測結果はこのPRの記録にも残す。

## 公開直前の細目補完を確定

R2のバント別握り・眉/口reset・胸郭/骨盤・圧縮側シワ・ヘルメット前縁・実記録の静的接地、R3の滑走時間/方向・砂ぼこりの地表/雨/重力・点差bench/待機捕手重複、R9の実飛球区画の歓声定位を追加した。418項目、432接触、6系列29録画時刻、砂ぼこり36条件、音有無16対32プレーがPASS。最終16画像と滑走36frame/18画像を確認。実機聴取/物理端末/2画面WebGL全試合の未確認範囲は変わらない。

コードは凍結済み。最後の全CJSは231本、150 PASS / 81既存FAIL / 新規FAIL0。報告JSONに対象runtimeのblob SHAを記録した。全ての過去試験や異なるsource時点の画像を最終headの検証とみなさず、最終CI/公開確認はPR #107で追跡する。

## 最終候補 738f80e のCI検収（継続中）

- GitHub candidate: `738f80e461d234e92429c60fe70a6d3c0067c292`。153ファイルのtree `c0cfe9ab0651631bc78e174406f4962e5dbac8ef` はローカルと一致。PR #107はdraftで、公開はまだv382。
- 統合 run `48982444821`: engine、PWA更新、player-presentation、broadcast-audio、mode-scope、home-entries、HUD、performance、action-scenes、visual-scenes、quality-integrationはSUCCESS。quality-integrationは54項目と実native touchの1回受理。Lineup run `48982444770` は6系統すべてSUCCESS（98レイアウト行×6、両向き・10スタイル、clipped/outside/modelTagOverlap=0）。
- 新たに調査した失敗: Variety browserは25人演出の `group.visible` assertion（checkpointではPASS）。Canvas onlineはhost-home 14/14、host-away 11/14、両試合終了/得点同期済みだが後攻側の送球先変更 assertion に失敗。元のCI失敗は保持し、下記の修正・再検証とは区別する。
- WebGL onlineは最初の投球で約50.9秒のイベント処理停止があり、入力/得点試験前に既存再接続が作動。全試合未完走。元のjobを残し、Canvasとの検証範囲の差を明示する。
- Node CIは82本FAIL。ローカル基点でも失敗した81本に加えて、従来Node-only jobでPlaywrightをインストールしないonline-pregame 1本。これはcheckpointでも同じ依存不足。Playwright導入済みの独立online-canvas jobではpregame全4群PASS。失敗ファイル数の比較を、全81本の原因一致の証明とは扱わない。
- 旧Yosistamp/Match feel/Match polish/Broadcast/Real boardの失敗は基点またはcheckpointで同じ箇所・同型状態を確認済み。Real boardのtap数等は同一ではなく、完全同一traceとは報告しない。
- 最終runtimeの同条件性能比較: 初期decoded bytes `12,719,880→10,245,122`（19.46%減）、描画呼出は投球aim `493→238`、打撃aim `467→259`、外野飛球 `400→251`。CPU描画中央値はそれぞれ `7.1→8.0 / 5.6→6.6 / 6.1→6.6 ms`。ソフトウェアWebGLであり実機FPS改善とは報告しない。

### 2件のfixture修正と再検証

- Canvasはバント＋ファウルの2回で入力を止め、合法な送球先変更の機会を作れていなかった。実通常打球の機会が得られるまで最大8回の実pointer操作を許し、両側の送球前変更と全入力の時刻評価を引き続き要求する。修正後のローカル両役割28/28 PASS、両試合の両者score `[0,2]`、例外0。今回は2スイングで機会が得られたため追加retry枝は実ブラウザーでは未発火。実fixture driverの分離実行で `bunt→foul→fair` の3回目と8回上限を別検証した（BBG-online-verification.md）。
- Varietyは2400msのreveal中、2200msで正常消灯した観測値に上書きされ得るfixtureだった。同一window/serialの有効期限内で実描画された最初の可視観測を保持し、期限後の消灯も追加確認する。既存フォント設定で実browser PASS、実観測99.9/1099.9/2116.6msは可視、3466.4msは消灯、25人/通常scale2/例外0。新規CJS1本で実rendererの境界・旧失敗・未表示/期限外/別eventの負例もPASS。従来231本の一括走査とこの追加1本は別の実行記録（BBG-variety-CI.md）。
- この追補は試験と記録のみ。配信 `dist` tree `fdd9727fd965b8743d99e6dc1ca9c48a2ca17946` を維持し、既に成功した最終runtimeのCI/全CJS/画像/性能と同じ本体を公開する。新headのCI結果とマージ・公開確認はPR #107で確定する。
