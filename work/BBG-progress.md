# BBG Web 7弾統合 進捗

- BASE: 34eb1bce704ebc2aa8061bf808d1417c5d71635b (v382)
- BRANCH: feat/web-seven-rounds-v383
- TARGET: v383 (remote main=34eb1bcを再照合済み)
- PUBLICATION: ユーザーがPR・マージ・GitHub Pages公開・公開版確認まで承認済み。途中確認不要。
- 対象: R1/R2/R3/R4/R6/R7/R9。Android・新モード・守備走塁判断の変更は対象外。
- BASELINE: ../bbg-baseline (同一基点の独立worktree)
- 環境: Node v24.24.0、ffprobe、Chromium 140 /tmp/chromium (FONTCONFIG_PATH=/tmp/nbfc)、ソフトウェアWebGL。実機ではない。CI Node22で再検証。

## 2026-12-12 続きのチャットから再開

- 作業ツリーを復旧: `/workspace/scratch/9b0a689469a0/bbg`。前回統合コミット `f3b5d4b` と未コミット修正を保持。remote mainは再確認して `34eb1bc` のまま。作業ブランチをGitHubにも作成済み。変更内容の反映/PRは最終検証後。
- 添付仕様のコピー: `/workspace/scratch/798f55ff15f9/upload/BBG_Web_7Rounds_Implementation_Prompt_JA.md`。
- 下表は継続作業の証拠で更新。実装と検証を別管理し、部分検証は一括PASSにしない。原寸画像/測定JSONの詳細は担当別記録を参照。
- 再確認PASS: 入力2,256比較、投打10,000組/241軌道/48解決プレー、通常32試合/16再開、contact-rules（ポール/バウンド/屋根/ファウルチップ）、4件の前回新規CJS失敗修正、更新/オフライン単体、音源39バンク/1,951人。
- 実UI54項目、online Canvas28項目とpregame、432接触、履歴照明/最終決着/足音、全CJS比較完了。現在は最終性能計測・追加T20/T37・WebGL online/結果画像・CI/PR/公開。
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
|R1-04|基準計測と描画負荷|実装済み|ローカルopt-in計測、全renderパス集計。最終before/after PASS、初期bytes20.35%減（performance-v383.json）|
|R1-05|初回アクセスを軽くする|実装済み|画像/音/履歴/SW分割。旧版→新版更新、全offline資産279件 PASS|
|R1-06|描画品質の4段階|実装済み|4品質・旧設定既定値・DPR・失効復旧 PASS。実機FPS未確認|
|R1-07|CPU負荷、メモリ、ライフサイクル|実装済み|HUD同状態100回でDOM更新0、5再戦で181geometry/39texture一定|
|R2-01|役割別のリグを確認する|実装済み|役割/6モデル系統/全フォームの識別・混成交代 PASS|
|R2-02|体格と材質|実装済み|体格・装備・材質/品質切替、実モデル画面確認（BBG-R2-R3）|
|R2-03|人型の二関節IKと接地|実装済み|2,000 IKケース・支持足・432接触。手/バット誤差数値PASS|
|R2-04|投手と捕手の動作譜|実装済み|連続投球/リリース接続、72実render接触、捕手配置検証|
|R2-05|打者の動作譜|実装済み|左右/6フォーム/内中外角/早適遅/ミート強振弱打バント432ケース|
|R2-06|守備・走塁は動作を改善する|実装済み|動作/支持足/視線/役割の描画実装。全動作組合せの画面検証は一部のみ|
|R2-07|既存キャラクターの扱い|実装済み|人型/もちにゃみ/みーちゃん/モモンガ/ヨッシー/UGの63項目PASS|
|R3-01|球場の種類を先に分類する|実装済み|6球場ID、custom/special、屋外↔ドーム5周 PASS|
|R3-02|芝生の3段階表現|実装済み|共有芝材質/遠中近LOD、4品質・球場画像確認|
|R3-03|土、白線、ベース、痕跡|実装済み|土/白線/ベース/32枠の跡、event重複/交代/次試合reset PASS|
|R3-04|スタンド・壁・背景の奥行き|実装済み|既存球場階層・設備/スタンド全区画・6会場比較|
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
|R6-06|見返せる試合ハイライト|実装済み|6clip/4.5MB/1152sample上限、決着/押出/5追加視点、最終画像再確認中|
|R7-01|基準寸法と設計ルール|実装済み|320〜タブレット/横/3言語、既存デザイン寸法の整理|
|R7-02|ホーム画面|実装済み|13モード+7導線の実handler、14サイズ×3言語×再開2条件 PASS|
|R7-03|対戦設定|実装済み|1〜9回/CPU6択/先発/打順/プリセット/末尾スクロール実操作 PASS|
|R7-04|試合HUDを状態別に設計する|実装済み|投打2側×5条件、文字全表示/メタ配置/ボタン倍率75〜120%の54項目PASS|
|R7-05|設定、翻訳、入力と読み上げ|実装済み|旧設定保持、4品質/3演出/軽減、3言語結果文脈翻訳、入力経路 PASS|
|R7-06|見た目の合否を測る|実装済み|原寸15画像とDOM/タップ5点検査、before画像と比較|
|R9-01|現行の音の経路を保つ|実装済み|既存バス/同時再生/個別音量/世代/失敗再試行/登録曲保存を維持|
|R9-02|打球、捕球、足元|実装済み|6接触種、材質別足音/壁/捕球、実支持接点の重複抑制 PASS|
|R9-03|空間音響と観客の盛り上がり|実装済み|5球場音響/観客数/カメラ方向pan、無観客のfield音維持 PASS|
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
|T14|未確認|IK/接地/投球接触/代表守備走者はPASS。全dive/slide/tag/jump×速度×系統の画面連続列は未網羅|
|T15|PASS|6球場ID、custom/special、5回場面往復、非同期保護を実WebGLで確認|
|T16|PASS|照明/天候5条件、4品質、東京ドーム観客全段階、物理snapshot不変|
|T17|未確認|32slot/eventkey/材質/交代/resetの実装・実描画pool検査PASS。実slide画面の連続比較未確認|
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
|T33|PASS|2つの実appページ・別JS realmで役割交換、品質/縦横/30-90Hz入力。Canvas28項目。native ICEは未確認|
|T34|PASS|同2ページで短い切断/再接続/epoch/lock/両側skip/旧入力棄却。実通信網では未確認|
|T35|PASS|4品質/DPR1,1.25,2/強制WebGL失効復旧/5UI再戦と5会場周回。実機熱/FPS未確認|
|T36|PASS|実旧SW待機→手動適用、更新中reload無し、全cache後offline、他保存保全|
|T37|未確認|全入口/描画previewはPASS。practice/pitching/derby実開始の品質gateを補足中|
|T38|PASS|通常32試合（1/3/5/9回、簡易fastForward無し）/16復元/最終end一回/実再戦5周|

## 検証・公開状況

- 全CJS最終掃引: Node24.24、既存CIと同じ旧3本を除外。掃引138PASS/81FAIL/1別実行、online-pregame Canvasと新results-localeを合わせ140PASS/81FAIL。81件は全てv382でも失敗しており、新規失敗0。個別一覧/エラーは `work/node-regression-v383.json`。既存失敗を無効化して成功扱いにはしていない。
- quality-integration: 54実UI項目/15原寸画像 PASS。1回のtouchがsegment評価264.8msで一度だけ受理。5再戦の全てで181geometry/39texture、旧replay0、home動画blob0、未処理例外0。
- 実PWA: old382→383待機/手動適用/保存保全/完全cache後offline PASS。ページ+worker通信は31,023,965→17,778,615bytes（後段の微小なJS修正前）。ページのみの最終同条件測定は別記録へ。
- 公開状態: PR未作成、マージ未実施、Pages未公開。GitHubの作業ブランチはbaseに作成済み。検証済みツリーと同じtree SHAを照合して反映し、CI→merge→deploy→実行版数の順に記録を更新する。
- 実Android/iOS、物理120Hz、実イヤホン/スピーカー、実ネットワークICEは未確認。エミュレーション/制御transportを実機/実網と記載しない。
