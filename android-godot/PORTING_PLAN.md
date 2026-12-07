# NIGHTBALL 2.0 — 従来版移植計画・進捗台帳

最終更新: 2026-12-07 (JST)

## 目的・進め方

従来のブラウザ版 NIGHTBALL v323 を、見た目・操作感・野球の挙動・コンテンツを損なわず、Godot / GDScript による独立した Android ネイティブアプリとして再構築する。WebView 化はしない。

ユーザー指定の順番は **1. グラフィック・デザイン → 2. UI・画面構成 → 3. 操作性・試合エンジン → 4. 物理演算 → 5. アニメーション・試合演出 → 6. 選手・球団データ → 7. サウンド → 8. ゲームモード**。バージョン番号に工程を割り振らない。1つの工程を複数の小さなリリースに分けてもよいが、異なる工程を同時に進めない。

- 各工程は従来版の現行コード・仕様・画像・既存素材を基準にする。過去のリリースノートと現行仕様が違う場合は現行コードを優先する。
- 作業は下記の ID で管理する。既存実装を壊さず、必要な部分を再構築する。新機能を独自に追加することは目的にしない。
- 先の工程への依存がある場合は、最小限の接続インターフェース・暫定データだけ用意し、依存と未完成部分を記録する。先の工程の本実装に勝手に移らない。
- 既存の通常戦・大会・ペナント・履歴・セーブを維持し、互換性を確認する。従来版 main は変更しない。
- 既存素材を再利用する際は出典、利用条件、実際に確認できたデータと推定値の区別を保持する。
- 各工程の完了判定は「実装した」ではなく、比較・テストで確認できたことを根拠にする。実機未検証は未検証と記録する。画面確認が必要な場合はユーザーの比較画像・指摘も反映する。
- 各リリースに、対象 ID・変更内容・未完了項目・コミット・Actions・APK・比較画像・実機確認状況を記録する。テストが失敗した場合は修正を優先し、次工程へ進まない。

## 最優先トラック Q — 試合品質の集中改善（2026-12-06 ユーザー指示）

**通常の1試合がWeb版 v323と同じゲームとして遊べる品質を最優先とする。** v0.24.1・開発版の実機評価は「試合のクオリティが低すぎる」「正直まだ遊べるレベルじゃない」「別ゲー」。自動検証成功を実機の合格に置き換えない。工程1〜4の正式完了履歴、6-01〜04完了、6-05途中の実装と成功CI #47654142399 / #47654142346 は維持するが、品質の合格証明ではない。

### v0.25.0 実機確認候補（2026-12-07）

- [Engine quick #144](https://github.com/tacurry0/bbg/actions/runs/47711094602) / 3535f1e 合格。Web v323実関数と5シナリオ×2画面比×150フレームを比較し、最大カメラ座標差0.007922mm、注視点差0.007629mm、FOV差0.0000002554°。実試合診断26球・6打球では差のある球0、最大ボール座標差0.672mm、送球到達時刻差8.986μs、効果音28件の種類・順序一致。実機・全場面一致の証明ではない。
- [Roster quick #72](https://github.com/tacurry0/bbg/actions/runs/47708425316) で旧180選手、既存保存・履歴の隔離回帰が成功。候補コミットでも再検証する。
- v0.25.0 (versionCode 103) の節目CIを起動し、同一コミットのフル回帰・core描画・UI・Engine・Rosterおよび署名/内部素材検査の全成功時のみ既存の公開処理で配布する。実機受入・実機保存引継ぎは未確認。デバッグ署名が異なる場合、既存アプリをアンインストールしない。6-05以降凍結継続。

### v0.25.0 実機評価後の最優先方針（2026-12-07）

実機評価：「徐々に近づいてきている」が、対戦設定の分かりにくさ、試合画面の見づらさ、投球・打球の手触りと面白さが未達。数値一致は回帰の土台であって、実機受入ではない。

通常対戦だけを改善する。モード追加・構築は禁止、既存モードと既存保存形式は触らない。優先順は (1)対戦設定 (2)試合画面/HUD (3)投球操作 (4)打球の手触り。通常対戦を一試合通して面白く遊べることをユーザーの実機評価で確認する。関連改善がまとまった時点で実機用APKを節目公開する。

(1) 初回修正候補：基本条件を一画面に集約、詳細設定を折りたたみ、先攻後攻表示を実際の選択と連動、保存先・中断試合上書き警告を明示。新規設定は3イニングを初期選択（1〜9選択可）。UI回帰・実機確認未完了。試合エンジンと追加球団専用対戦の保存経路は変更しない。

(1) UI quick #116 / Roster inventory #74 成功（d7f806d）。実機の受入は未確認。
(2) 初回試合HUD候補：通常対戦の3保存枠のみ、平面スコア/BSO・走者表示、攻守表示、小型選手名カード、画面下の実球種バンクに整理。打撃中の非操作球種ホイールを除き、作戦・能力/打席詳細は任意表示、打球中は主操作と詳細カードを退避。投球/打球物理、入力判定、保存、別モードは変更しない。左右利き・3画面比のUI回帰、実GLキャプチャ、エンジン比較を確認後に次の調整へ進む。実機評価は未確認。

(2) Engine quick #146 / UI quick #117 / Roster inventory #75 成功（487f70d）。実試合26球の差0・カメラ1500フレーム・効果音28件・左右/3画面比・実GLキャプチャ・既存180選手の隔離回帰を維持。
(3) 初回投球操作候補：通常対戦の手動投球に限定し、ゾーン内からのタッチを直接照準に、ゾーン外からは既存の親指補正を維持。ジェスチャ中に切り替えず、離して投球/ボタン投球の既存設定を尊重。開始確定時のみ短い振動（設定OFFを尊重）、選択球種と操作案内、重複する到達予想を除いた高視認性照準、フォームの実時間に連動する準備ゲージ、投球後はゾーンのみ。入力による狙いの変更は投球開始まで。球速、変化、フォーム時間、試合・保存ロジックは維持。左右利き/画面比/キャンセル/二重入力/開始・リリースの回帰を追加。実機の操作感は未確認。

(3) Engine quick #147 / UI quick #118 / Roster inventory #76 成功（4d153d1）。手動投球タッチ・キャンセル・左右3比率、既存物理・動的カメラ・音響イベント・保存の回帰成功。
(4) 初回打球候補：通常対戦のみ、コンタクト成立時に実打球の初期位置を即表示し、スイング演出の開始位相0.36→0.62（命中時のみ）で当たりの瞬間とフォロースルーを近づける。短い接触リングと遠距離の実球座標に限った最小視認マーカー、実打球角度のゴロ/ライナー/フライと実測速度、打撃品質・タイミングの日本語表示を採用。空振り・バント・他モードの運動処理、打球の速度・角度・物理・判定・カメラ計算・保存・結果時間は変更しない。実試合回帰と実GLキャプチャを追加。実機の感触は未確認。

(4) Engine quick #148 / UI quick #119 / Roster inventory #77 / Visual parity #50 成功（d0c6dfb）。実機受入は未確認。
(5) 通常対戦の仕上げ候補：結果待ち中の詳細・球種選択の非表示、実際に次球準備ができた時点で攻守に応じた案内に切替、攻守交代の得点・次の操作、終了時の保存失敗案内。物理・結果時間・保存形式は維持。
v0.26.0 (versionCode 104) 実機確認候補。3イニング（延長なしの固定条件）を本番Matchシーン、実CPU投球/打撃、固定ユーザー側のスクリプト入力で完走し、実際の投球・打球・攻守交代・中断保存からのシーン再生成・最終履歴重複防止・他保存枠保護を確認するテストを追加。人間の操作性や実機9イニング完走の証明ではない。節目フルセット回帰、独立Engine回帰双方でこのテストを必須とし、同一候補コミットのEngine/UI/Roster/Core描画/フル回帰・署名/内部素材が全成功の場合のみ既存公開処理を実施。実機での面白さ・更新互換はユーザー確認。モード追加は凍結。

節目候補 ebd76db / Engine #149 の完走テストは開始前失敗：テスト用ABS残数0、失敗数0が保存の「残数＋失敗数＝2」制約に違反し、3回の保存を読めず初期9回へ戻った（0球、他枠SHA256一致）。本番保存検証は維持し、レビューを除く固定条件の試験データだけを残数0・失敗数2に修正し、初期保存の実読み戻し/ID検査を追加。再検証未完了。

692f8c1 / Engine #150 とフル回帰 #59：初期3回の保存ロード・初球打撃・投球記録1件までは成功。初球後の保存スナップショット一致で停止（0-0、1球、打球1、他枠SHA256一致）。UI #121 / Roster #79 / Visual #52 成功。Releases #18 はビルド失敗で公開せず。原因未確定。一次ファイルの実バイトと既存JSONシリアライズの完全一致、直接restore可否、ロード結果と全フィールドの差分パスを検査。整数・ID・構造・非計測値は従来通り一致必須。pitch_log内のfloat測定値に限りJSON丸めの範囲（1e-12相対、絶対下限1e-12）を区別・集計する。保存コード、ゲームコード、公開ゲートは変更しない。節目の再ビルドを繰り返さずEngine先行で原因を判別する。実機受入・公開は未完了。

4fa771e / [Engine quick #151](https://github.com/tacurry0/bbg/actions/runs/47729260991) 成功。通常対戦完走55球（攻撃30、守備25、打撃成立3）、3回表裏6半イニング、交代ボタン4回（途中再開を含む）、0-0引き分け。全55球の一次保存・復元・ID、途中再開、最終履歴・重複防止・他枠SHA256一致を確認。前回の不一致は保存漏れではなくpitch_log計測値のJSON丸め（延べ7610箇所、最大絶対差2.5579538487363607e-13）。他の値・構造は厳密比較、一次ファイルの既存シリアライズ完全一致と直接restoreも合格。ゲームコード・保存実装・公開ゲート変更なし。従来Engine比較も合格。v0.26.0 (versionCode 104) 節目を再起動し、同一候補コミットの全条件を満たした場合にのみAPKを公開。実機の遊びやすさ・更新互換は未確認。

### 第2ラウンド以降の大バッチ運用（2026-12-07 ユーザー指示）

細切れの修正・APK生成を減らす。1回の「つぎ」は関連項目群を具体的に列挙し、約30分相当の大きな作業量をまとめて進める。項目群の完了を一つの区切りとし、可能な限り一括実装・回帰。実行環境上の作業時間やCI完了は保証せず、未完了を明記する。通常対戦だけを対象とし、他モード追加・構築は禁止。数値一致は回帰条件であって、面白さ・1試合を遊び切れる実機品質の合格ではない。実機の文字化け・バナー重なりはこのラウンドで扱わない。

第2ラウンド v0.26.0 公開基準（74bb3ae / versionCode 104）からの大バッチ：
1. 対戦設定：CPUの強さと投打の難しさを基本条件へ並列表示、実選択の概要、保存枠に応じた新規/再開ボタン、現在の入力・速度設定への導線を追加。正規セーブ・球団・打順経路維持。
2. HUD：攻撃側の点灯・自/相マーク、読みやすい球種バンク、プレー中の不要なパッド・速度カード退避、次の攻守に応じた行動を明確化。
3. 投球：球種と照準ゾーンの表示、タッチ直接/親指補正、投球中のロック維持。自動守備解除を次球境界まで予約し、途中で球速や処理を変えない。
4. 打撃：直接照準を通常対戦の打撃にも適用し、同じジェスチャ中に方式を切替えない。空振り原因表示と実計測のコンタクト情報、実球座標の送球視認補助。判定・物理・カメラ・乱数計算は維持。
5. 守備・走塁：画面下の4送球先、予約/実送球表示、選択可能塁の即時更新、走者選択・進塁帰塁の操作面を拡大。退場走者の選択・タッチを破棄、振り逃げ時の行動をHUD再描画でも保持。
6. テンポ：既存結果ロックを維持し、準備待ち0.65→0.35秒、CPU自動投球待ち1.8→1.2秒（通常対戦のみ）。自動守備速度・投球物理・判定は変更なし。
7. 一括検証：左右・3画面比、設定、打撃直接照準・取消、送球予約、走者選択、振り逃げ、自動守備解除予約、次球テンポ、実GL、既存の55球完走/保存整合性とWeb比較を実行。初回は軽量CIをまとめて実行し、全合格後に次の節目 v0.27.0 候補を作成・フル回帰・署名・公開する。実機受入は未確認。

93f32d6 の大バッチ反映後の一括回帰：Engine quick #153 [成功](https://github.com/tacurry0/bbg/actions/runs/47733976933)（通常対戦3回・55球、攻撃30/守備25、打撃成立3、0-0、全保存・再開・他枠保護成功、JSON計測値丸め最大2.5579538487363607e-13、動的カメラ・Webポインター回帰成功）、Roster inventory quick #81 [成功](https://github.com/tacurry0/bbg/actions/runs/47733976843)、UI quick #123 [失敗](https://github.com/tacurry0/bbg/actions/runs/47733976840)（設定・カスタムUI合格、match_ui_quick.gd:162 の走者マップ試験で動的インスタンス経由に未型付け配列を渡し実行時型エラー。製品APIは Array[float] / Array[int] のまま）。試験側を正しい型に修正し、左右×3画面比6件と左右両手の完了、テンポ試験の終端まで到達したことを追加必須化。製品ゲームコードは変更しない。今回の失敗は試験入力の型に限定されるため、同じ修正済み候補で軽量回帰の再実行と節目フルセットを並列開始する（待ち時間削減のため）。公開ゲートは緩めず、全CI、完走、内部素材・署名・ZIP検証合格時にのみ v0.27.0 (versionCode 105) を公開。実機での操作感・面白さ・9回完走・更新互換は未確認。

### 第3ラウンド v0.28.0 コード比較・軽量回帰候補（2026-12-07）

公開基準 android-v0.27.0 / 4d67b668dcde30d3204a46ed4766d99e1bea7fa6、6CI成功・Latest済み。Web v323固定 496de56e013247e0a0bbe33febdc9d37eab91d0f の dist/app.js、game.js、game-hud.js、runner-map.js、index.html と Android の menu.gd、match.gd、practice.gd、player_card.gd、pitch_wheel.gd、runner_map.gd、web_pitch_model.gd、field_play.gd を比較。実機症状の確認ではなくソース上の差とリスクの特定。

| 優先度 | 柱 | 比較根拠・残課題 | 今回の対応 |
|---|---|---|---|
| P1 | 5 守備・走塁 | Web runner-map.js 55–83 はドラッグガイド・移動履歴・離した時の現走者位置を利用。Android は押下時の進捗で塁を判断、往復ドラッグがタップに化ける。得点済み走者もマップに残り得る。 | 同一走者の現進捗でスワイプ、24px閾値履歴・ガイド、得点済み除外、実移動方向表示、成立した操作だけ短い振動。 |
| P1 | 4 打球・打撃 | Web app.js 5503–5518 と game.js swing は行動フェーズを限定。Android field_aim_allowed は攻撃中の空振り・結果ロックでも照準可能。 | 通常対戦の準備/ワインドアップ/実投球だけ入力、スイング後・判定レビュー・振り逃げ時の古い入力を破棄、モード切替をロック。物理・判定・実打球座標は維持。 |
| P1 | 6 テンポ | Web game.js 1358 は自動守備480ms、app.js 3945–3973 は終了した回と次の攻守を表示。Android は900ms、詳細操作中のCPU自動投球が進む、速度ボタンが任意パッド内のみ。 | 自動守備の準備0.48秒、詳細を開いている間は自動投球保留・閉じてから待機、速度ボタンを通常HUDへ、終了回を明記。結果ロック・実飛行時間・固定ステップは維持。 |
| P1 | 3 投球 | Web app.js 5371–5499 と game.js pitchSpec は実選手の利き腕別変化方向・1–7段階・目安球速を表示。Android の簡素化した球種バンクは名前とゾーン情報のみ。 | 既存 WebPitch.spec から選択球種の基準速度・方向・変化段階を表示（乱数消費なし、実際の球速は従来通りリリース後）。投球中・レビュー時の変更を拒否。 |
| P2 | 1 設定 | Web app.js setupMatch 2244–2259 は先発名・打順を開始前に表示。Android はオーダー確認ボタンのみ。 | 同じ既存ドラフトの両先発名と実選択操作難易度を表示、既存選択・保存経路は変更しない。 |
| P2 | 2 HUD | Web game-hud.js 78–88 は選手能力・疲労を表示。Android compact card は名前のみ、疲労は詳細内。 | 既存計算済みスタミナを小さなゲージに、通常HUDで速度操作可能、ライブ時の同一座標再設定を削減。 |

保留：Web の球種円形レイアウト、全送球先への任意の中継・走者のタグアップ/待機/ブロック表示の完全再現、CPU自動投球の厳密な全時間軸、打球の主観的手応え、球場別・9回通しの実機動画比較、FPS・タッチ遅延。既存の送球/進塁合法判定、スコア・保存形式・乱数・シミュレーションを変えず、実機未確認の項目は保留。文字化け・バナー重なり、v0.19.0遡及公開、他モード追加/構築は対象外。

今回は versionName 0.28.0 / versionCode 106 の**軽量回帰候補**。Engine quick（3イニング実シーン完走、保存・Web比較）、UI quick（左右×3比率、先発表示、照準/結果ロック、球速/変化方向、速度操作・詳細保留、実走者マップの移動中スワイプ/往復/取消、実GL）と既存Roster保護を起動する。節目用マーカーは更新せず、フルセット/APK/公開を起動しない。次の指示で軽量回帰の全結果を照合、必要な修正を一括し、成功後に同一候補の節目マーカーを作成する。

実機申し送り：先発・設定の理解、右左手での球種選択/照準/スイング、投球方向表示の理解、走者が塁をまたぐ時のスワイプ・複数選択、送球予約の振動、詳細を開閉した際のテンポ、3回/9回完走、セーブ・更新互換、実際に面白いかを比較する。署名互換未確認時に旧アプリを削除しない。

第3ラウンド初回軽量CI（3464f4e、反映済み）：[Engine quick #155](https://github.com/tacurry0/bbg/actions/runs/47738624256) 失敗（Import and affected regression）、[UI quick #125](https://github.com/tacurry0/bbg/actions/runs/47738624209) 失敗（Targeted match panels）、[Roster inventory quick #83](https://github.com/tacurry0/bbg/actions/runs/47738624226) 失敗（Exercise imported match scene with isolated legacy save）。3件の共通一次原因は runner_map.gd の matching_drag の型推論エラー。InputEventScreenDrag / InputEventMouseMotion を明示分岐し bool 型で判定。依存する match.gd の読み込み失敗と Nil エラーが連鎖しているため、初回の完走は未合格。再実行で実際に各工程が最後まで実行されたか検証する。同時に Web の直球に変化量段階を付けない表示を修正しテストを追加。物理・保存・他モード・公開条件の変更なし。v0.28.0 / versionCode 106 の軽量CIのみ再検証。APK生成・正式公開は次の指示まで禁止。

### 第3ラウンド 軽量回帰最終結果（2026-12-07）

対象: v0.28.0 / versionCode 106、修正版 7b3d388d37601aff0d9d26283c8ddc6b28bcbe28（android-godot 反映済み）。初回3件失敗後、走者マップの型推論修正と直球表示修正により再検証3件すべて成功。

| CI | 結果・実測根拠 |
|---|---|
| [Engine quick #156](https://github.com/tacurry0/bbg/actions/runs/47741776450) | SUCCESS。job 146374361701。物理・試合ルール・シーン・入力・打撃276チェック・通常対戦完走/再開・Web比較合格。 |
| [UI quick #126](https://github.com/tacurry0/bbg/actions/runs/47741776491) | SUCCESS。job 146374361860。左右×3画面比6/6、左右操作2/2、テンポと走者ジェスチャー両方完了、実GL UI capture PASS。[描画成果物](https://github.com/tacurry0/bbg/actions/runs/47741776491/artifacts/16026333051)。 |
| [Roster inventory quick #84](https://github.com/tacurry0/bbg/actions/runs/47741776542) | SUCCESS。job 146374361201。34球団・1725所属・従来180選手、派生8球団362所属、カスタム・球場・imported session PASS。 |

通常対戦3イニング完走（Engine quick #156 の独立 Normal match start to final and resume）: finished=true、innings=3、halves=6、pitches=55（攻撃30・守備25）、human_contacts=3、breaks=4、scores=[0,0]、resumed=true、other_slot_unchanged=true。NORMAL_MATCH_SAVE_READ は55件（第1球 SINGLE → 第55球 OUT、全投球の記録/再読込を検証）。最終履歴の一重登録、再開、他枠の保護を含む PASS。JSON浮動小数点の累積比較差分7610件、最大絶対差2.5579538487363607e-13（既存の計測値許容内、ゲーム状態・判定・保存データの欠落なし）。テストは固定seed・スクリプト入力・中立ロスター・先攻、実機操作感・9回・すべての編成/レビュー分岐の確認ではない。

Web v323 回帰: 26球/6打球接触、同一0-0、差分球0、球最大座標差0.0006717102397251801m・野手0.0006823505616075505m、送球到達/効果音時刻最大差8.985608941358691e-6秒、音28件不一致0、動的カメラ10ケース1500フレーム合格、Webポインター26ケース合格。数値は回帰条件であり、面白さの合格判定ではない。

判定: 今回の軽量回帰バッチは3/3合格、追加コード修正・再実行不要。台帳のみ追記して完了とする。次のユーザー指示まで節目マーカー・フルセット回帰/APK生成・Releases公開を行わない。次回の公開候補はこの合格済みコードを維持し v0.28.0/versionCode 106 とする。実機評価、9回完走、入力遅延・更新署名互換、Webとの実画面比較は引き続き未確認。通常対戦以外、v0.19.0遡及公開、文字化け・バナー重なりには触れない。

### 第3ラウンド v0.28.0 節目公開ゲート

ユーザーの公開指示により、軽量3/3成功・55球完走済みの 7b3d388（台帳 e73d4c9）を基準に節目マーカーを作成。ゲーム本体・バージョン設定は変更しない。全6 CI（Engine/UI/Roster/Visual core/Full APK/Release）を同一節目コミットで実行し、独立した完走テストとフルセット完走・実GL・内部素材検査の合格を必須とする。versionName 0.28.0 / versionCode 106。

今回の明示指示に従い、従来のAPK入りZIPに加え APK単体 NIGHTBALL-2.0-dev.apk と各SHA256ファイルを新規公開時に添付する。APKのversionName・versionCode・パッケージと署名v2/v3、ZIP内APKと単体APKのSHA256一致、全添付のアップロード後digest、タグの公開元、Latestを検証してから公開結果を記録する。公開日時（UTC/JST）・タグ・両SHA256を自動で台帳の公開記録へ追記する。既存公開版・v0.19.0遡及公開・他モード・既存セーブ形式を変更しない。合格・公開は実行結果確認まで未確定。実機受入・9回完走・上書き更新互換性は未確認。

### 第4ラウンド v0.29.0 通常対戦の一括磨き込み（2026-12-07）

基準: v0.28.0 正式公開（3ea0908、台帳174ce4d）、Web v323 固定 496de56e013247e0a0bbe33febdc9d37eab91d0f。コード比較で確認した差・操作リスク。実機での不満を観察したものではない。

| 優先度 | 柱 | 残課題・比較根拠 | 一括修正 |
|---|---|---|---|
| P1 | (6) テンポ | v323 app.js 5503–5518 は行動フェーズ限定。v0.28.0では詳細展開中も明示投球/フィールドタッチが通る。試合開始時・自動守備切替後の案内が曖昧。 | 詳細を閉じるまで直接照準・通常投球・球種切替を保留し誤操作を防止。既存戦術操作は残す。手動CPU投球の手順を案内。自動守備切替と開始時の案内更新。 |
| P1 | (5) 守備・走塁 | v323 runner-map.js 1–44 は守備時も走者を表示。native は攻撃中のみで送球先判断の情報が不足。塁ID再利用時の古い選択を明示消去していない。 | 既存の送球ボタン4個を維持し相手走者のミニダイヤモンドを追加、左右別配置、操作禁止。攻撃走者は青、相手は橙。新投球で選択・ドラッグ破棄、得点/退場済みをグループ操作から除外。 |
| P1 | (3) 投球 | v323 app.js renderPitchDirections は選択球種情報を保持。native 補助パッドを開くと投球ヒントが消える。 | パッド使用時にも同じ球種変化・投球方法・ゾーンを球種バンク直上へ表示。詳細中の球種変更禁止。 |
| P2 | (4) 打球 | v323 game.js miss は330ms継続し実投球の情報があるが native speed panel はmissを除外し球速消失。打球の角度が上部で分からない。 | 実球種・球速を空振り中も表示、実打球速度・角度と従来のタイミング/品質を表示。投球待ち・判定待ちとスイング可能を区別。 |
| P2 | (1) 設定 | v323 app.js setupMatch 2244–2259 は打順プレビュー。native は先発のみ。中断試合の点数がホーム/ビジター順で自チームと紛らわしい。 | 自チーム上位3打者と全人数、全9人ツールチップ、保存試合の自/相スコア・表裏・対戦情報。既存ドラフトと保存経路そのまま。 |
| P2 | (2) HUD | v323 game-hud.js updatePlayerHUD に打撃能力。native compact card は打者名のみ。 | コンパクト打者カードに既存能力ランクと利き打ち、非ロスター時は利き打ちだけ。守備マップと投球待ちの表示を連携。 |

方針: 通常対戦限定。Webの円形球種パレットは画面の操作領域確保を優先し、今ラウンドでは既存バンク維持。送球ボタンは誤タッチを防ぐため現在の独立4ボタンを維持。力学・判定・乱数・保存形式は変更しない。実機文字化け・バナー重なり、他モード、v0.19.0遡及公開は対象外。全変更は大きな1バッチ。

検証: 従来の中立ロスター先攻3回完走/全55球保存を保持し、追加で既存球団ロスター・後攻・別セーブ枠で3回通しを実行（スクリプト入力、レビューなし、既存保存形式で再開/履歴/他枠保護）。左右×3比率で守備マップ/送球ボタン分離、パッド時球種ヒント、詳細時投球ロック、実際の打順、空振り球速/打球角、走者選択破棄。まず軽量CIに合格してから v0.29.0 / versionCode 107 の節目マーカーを作り同一節目の6 CI、APK署名v2/v3、APK/ZIP双方SHA256と4添付を検証・正式公開。合格・公開結果は実測後に記録。実機の面白さ・9回完走・更新互換は未確認。

### 第4ラウンド v0.29.0 軽量回帰最終結果・節目公開ゲート（2026-12-07）

対象: d235f1551f503746211e014242b4ce0bdb37dbe6、versionName 0.29.0 / versionCode 107。軽量CI 3/3成功、修正不要。

| CI | 結果 |
|---|---|
| [Engine quick #158](https://github.com/tacurry0/bbg/actions/runs/47746878284) | SUCCESS、job 146390588633。通常対戦の先攻・後攻3回完走、保存/再開、Web比較・物理・動的カメラ・入力回帰合格。 |
| [UI quick #128](https://github.com/tacurry0/bbg/actions/runs/47746878279) | SUCCESS、job 146390588856。設定、カスタムUI、試合パネル、実GL UI capture、Web UI比較工程合格。 |
| [Roster inventory quick #86](https://github.com/tacurry0/bbg/actions/runs/47746878265) | SUCCESS、job 146390588341。登録データ・旧保存隔離回帰合格。 |

独立完走ログ: 先攻・中立ロスター55球（攻撃30、守備25）、後攻・既存球団ロスター56球（攻撃30、守備26）。両方 finished=true、innings=3、halves=6、human_contacts=3、breaks=4、scores=[0,0]、resumed=true、other_slot_unchanged=true。全55/56球の保存再読込、最終履歴重複防止、他枠保護を含む NIGHTBALL normal match flow: PASS。JSON計測値丸めは先攻7610件/最大2.5579538487363607e-13、後攻9264件/最大4.831690603168681e-13、既存許容内。

ユーザー公開指示により、合格した同一コードを維持し、節目マーカーと台帳のみ変更する。全6 CI（Engine/UI/Roster/Visual core/Full APK/Release）を同一節目コミットで実行。既存公開処理により5検証CIの成功、独立・フルセット完走、内部素材、APK package/versionName/versionCode、署名v2/v3、ZIP内APKと単体APKのSHA256一致、全4添付のアップロード後digest・タグの公開元・Latestを検証し、正式公開日時UTC/JST・タグ・両SHA256を台帳へ記録する。公開結果は確認後に確定。実機の面白さ、9回完走・更新互換は未確認。通常対戦以外、既存セーブ形式、文字化け・バナー重なり、v0.19.0遡及公開には触れない。

### 第5ラウンド v0.30.0 通常対戦の一括磨き込み（2026-12-07）

基準: v0.29.0 正式公開 37abb56 / 台帳091c4fd、Web v323固定 496de56e013247e0a0bbe33febdc9d37eab91d0f。以下はコード上で確認した差・操作リスクと実機未確認の仮説。実機で観察された症状とはしない。

| 優先度 | 柱 | 残課題・Web比較根拠 | 今回の一括修正 |
|---|---|---|---|
| P1 | 3 投球操作 | Web app.js 5503–5518 はmouse/penとtouchの補正を区別、5371–5499は全球種の変化方向/段階を選択前に表示。native field_moveは通常対戦でmouseにも親指補正をかける分岐、選択済み球種だけ変化表示。 | 非touchに補正を掛けない。全持ち球の個別Web基準変化方向・段階を同じコンパクト選択ボタンに2行表示。左投手も既存pitchSpec利用。投球乱数・球速・変化量そのものは維持。 |
| P1 | 5 守備・走塁 | Web runner-map.js 1–44 は退場走者を除外し帰塁方向を別色、canControlRunnerで操作を制限。native打者走者退場後も独立進塁/停止/帰塁ボタンが操作可能、帰塁矢印の色が同じ。 | 打者走者退場・得点・結果確定/レビュー中は打者専用命令を無効化、実際に残る走者のグループ操作は保持。守備マップは古いinteractiveフラグが残っても走者入力を受け付けない。帰塁矢印を紫にする。 |
| P1 | 6 テンポ | Web game.js 1356,1685–1689 の対人打撃準備窓は900ms、nativeは1200msで自動CPU投球開始。 | 通常対戦の自動CPU投球開始を900ms、実残り時間を準備中表示。自動守備480ms、結果ロック・固定ステップ・他モード・設定は変更しない。実機のテンポ評価は未確認。 |
| P2 | 1 対戦設定 | Web app.js 2244–2259 は全打順の名前を表示。nativeは3人のみ、9人はtooltipに依存。 | 主要試合条件の位置を変えず、その直後から全9人の実ドラフト打順をタップで展開/閉じる。既存のオーダー編集・保存経路は不変。 |
| P2 | 2 試合HUD | Web game-hud.js 78–88 は走力と投手制球・スタミナを表示。native簡易カードはミート/パワーのみ、投手体力は色バーだけ。 | 通常対戦カードに走力ランク、投手利き腕・制球ランク・実スタミナ残率を表示し両打も区別。既存実プロフィールと実疲労のみを使う。Webの動的能力補正の完全表示は未確認。 |
| P2 | 4 打球 | native接触速度/角度はライブ表示するが結果時に消え、方向が判断しづらい。Webの試合表示と測定値の整合性を維持する。 | 実打球方向を左/中/右に分類して接触時表示、実測球速・角度・方向を結果ロックまで保持。打球の物理、入力判定、カメラ、音、既存バナーは変更しない。 |

保留: Webの円形球種パレット、塁に直接置く送球ボタン、走者の読球・待機・ブロック全状態の再現、状況別の能力補正・画面の実機比較、打球手応え・9回完走・FPS/入力遅延・更新互換は実機未確認。既存の通常対戦以外のモード、文字化け・バナー重なり、v0.19.0遡及公開には触れない。versionName 0.30.0 / versionCode 108 の一括軽量候補。左右×3画面比・マウス補正・球種選択・操作ロック・全打順・退場走者の命令防止・帰塁表示・900ms準備窓・先攻後攻の実シーン3回完走・保存/再開/他枠保護・Web比較を軽量CIで確認後、節目マーカーで同一コミットの6CI・署名v2/v3・4添付SHA256・Latest・台帳記録を検証する。合格・公開は未確認。

### 第5ラウンド追加P0：登録球団通常対戦の設定統一（2026-12-07）

実機報告（v0.29.0）: 「オリジナル以外の球団を選ぶと設定が全くできない画面になる」「元の通常対戦と同じ感じに」。コード確認で、登録/追加球団選択が専用簡易ページ（相手と回数のみ）、固定先攻・難易度、1枠専用保存・本拠地強制、従来HUDへ分岐していたと判明。通常対戦のP0として前回の6柱より優先する。

対策: 同一SetupPage/オーダー/球団選択で0–47の安定IDを選び、混合対戦も可。Web既定打順/先発、オーダー変更、優先救援3枠と実登録スタッフ、先後攻・回数・CPU強さ・投打難度・タイブレーク・球審・球場/環境・操作設定を既存共通経路で設定。登録/追加球団も通常HUD使用。既存通常球団、登録球団、追加球団の保存ID・履歴は分離を維持し各3枠、旧専用1枠は同名ファイルのままセーブ1、追加2枠、選択枠記憶、上書き確認/中止、完了履歴保護、同じ再開操作を提供。登録/追加打順ファイルはカタログ識別付きで旧オーダーファイルと分離。新規共通設定の球場・環境はユーザー指定を尊重（従来の特殊本拠地も選択可、旧専用セーブの本拠地挙動を保持）。通常対戦のグローバル環境・操作設定の扱いは既存通り。元のセーブ形式/ID・他モード・文字化け・バナー重なり・v0.19.0遡及公開は保護。

前回軽量3CI（Engine #160、UI #130、Roster #88）は match.gd:579 のインデント崩れで失敗。今回その構文エラーも修正し、同一追加バッチで軽量を再実行する。UI 3比率で同一ページ・両側・全打順・保存先・設定を確認し、実登録球団試合で編集打順/先発、難度、球審、延長、球場/環境、保存枠2への保存・実再開・試合完了・元枠1/既存通常枠保護を検証。旧登録/追加球団の履歴分離・特殊球場・Web比較・先攻後攻3回完走も維持。新しい実機評価は未確認。

軽量再確認 9096510: Engine #161 成功（先攻55球・後攻56球、各3回6半回、保存/再開・他枠保護成功）、UI #131 成功（登録球団共通設定・左右×3比率）、Roster #89 はセーブ2選択と開始遷移で失敗。JSON数値がfloatで復元されるため、選択枠の型付き配列 membership 判定を整数値・範囲の検証へ変更。選択枠・再開ボタン・開始失敗時の診断ログ追加。再試験前は未合格。

03fca88 再検証: Engine #162 成功（先攻55・後攻56、3回完走・保存再開・他枠保護）、Roster #90 成功（REGISTERED_SETUP_SLOT の group=1, selector=1, stored=1, resume=false、登録球団の実試合開始・設定反映・保存再開・完了・旧枠保護）。UIは変更パス対象外だったため、保存/打順関連変更をUI quickの起動対象に追加し、メニューUIテスト変更をEngine quick対象に追加。3枠の実選択・永続化・旧通常枠の分離、第三枠の独立保存・保護、範囲外指定拒否を追加検証する。全3軽量CIを同一候補で再確認する。

### 第5ラウンド v0.30.0 軽量回帰最終結果・節目公開ゲート

対象: 6e0557060acab2bbde314d2a19e8d7d7926212eb、versionName 0.30.0 / versionCode 108。軽量CI 3/3成功。前回の構文エラーおよび登録球団セーブ2のJSON型判定不具合は修正済み。ゲーム本体はこの合格済みコードを維持する。

| CI | 結果 |
|---|---|
| [Engine quick #163](https://github.com/tacurry0/bbg/actions/runs/47769850712) | SUCCESS、job 146463448653。先攻・後攻3回完走、保存再開・他枠保護、Web比較・物理・動的カメラ・入力回帰合格。 |
| [UI quick #132](https://github.com/tacurry0/bbg/actions/runs/47769850827) | SUCCESS、job 146463448707。通常/登録球団共通設定・全3枠選択と永続化、左右×3画面比、走者・テンポ、GL実画面 capture、Web比較合格。 |
| [Roster inventory quick #91](https://github.com/tacurry0/bbg/actions/runs/47769850720) | SUCCESS、job 146463448238。34登録球団・1725所属/既存180選手、追加8球団、設定反映・実登録球団シーン開始/セーブ2保存再開/完了、セーブ1/3のSHA256不変・従来保存保護合格。 |

独立完走ログ: 先攻55球（攻撃30・守備25）、後攻56球（攻撃30・守備26）、両方 finished=true、innings=3、halves=6、human_contacts=3、breaks=4、scores=[0,0]、resumed=true、other_slot_unchanged=true。NIGHTBALL normal match flow: PASS。JSON計測値最大差は先攻2.5579538487363607e-13、後攻4.831690603168681e-13（既存許容内）。登録球団ログ REGISTERED_SETUP_SLOT: group=1, selector=1, stored=1, resume=false、REGISTERED_SETUP_SLOT_ISOLATION: first_unchanged=true, third_unchanged=true, played_slot=2、NIGHTBALL imported session: PASS。

公開指示に従い節目マーカー・台帳のみ更新し、同一節目コミットの全6 CI（Engine/UI/Roster/Visual core/Full APK/Release）を実行する。既存の公開ゲートにより独立/フルセット完走、内部素材、package/versionName/versionCode、署名v2/v3、APKとZIP内APKのSHA256同一性、4添付digest、タグ・Latestを検証する。正式公開後にUTC/JST時刻、タグ、APK/ZIP SHA256、署名検証結果を台帳へ記録する。実機評価・9回通し・更新互換性は未確認。通常対戦以外、文字化け・バナー重なり・v0.19.0遡及公開は対象外。

### 第6ラウンド v0.31.0 通常対戦の一括改善（候補）

基準: v0.30.0 公開 64c3cf7 / 台帳 f8a724b、Web v323固定 496de56e013247e0a0bbe33febdc9d37eab91d0f。実機で観察した差ではなくコード上の差・操作リスク。優先は通常対戦の成立と直感的なプレー、既存判定・乱数・セーブ構造を維持。

| 優先 | 柱 | 改善内容 |
|---|---|---|
| P2 | 1 設定 | v323の両側オーダー確認に近づけ、展開した全打順を自/相の切替で確認できるようにする。主要条件・上位打順の位置は維持。登録球団も同じ画面。 |
| P2 | 2 HUD | Web game-hud.js 78–88 の現在の対戦補正に合わせ、compact card のミート/パワー/制球を実打撃・投球で既存利用している同じ補正式で表示。球種確定前は既知の対戦補正のみ、確定後はCPU適応補正も。守備位置を表示、淡い球団マークのコントラストと幅を改善。 |
| P1 | 3 投球 | Web app.js 5369–5497 の実変化角・段階を、現行の安全な球種配置を維持して各選択肢に矢印で表示。ゾーン内外に加え高め/中央/低めを実照準から表示。物理は変更しない。 |
| P2 | 4 打球 | 結果ロック中に球速・角度・方向に加え自分の実測タイミング・ミートずれを残し、空振り時も同じ測定値で原因を判断できるようにする。判定、演出タイミング、バナーには触れない。 |
| P1 | 5 守備走塁 | Web runner-map.js 送球先の強調に近づけ、現在の独立ボタンと連動して送球先をミニダイヤモンドに強調・文字表示。判定/レビュー/退場後の直接走者命令を共通ガード、成功した進塁/帰塁命令のみ既存振動設定に従う。 |
| P1 | 6 テンポ・安全性 | 保存失敗時に自動進行が次球を消費するリスクを解消。結果確定後は保存再試行を提示し、成功しても投球を開始せず従来の準備境界へ復帰。通常の900ms/480ms、結果ロック、物理時間は維持。 |

登録球団統一の再検証: 前回の実登録球団先攻・1回完走、セーブ2・旧枠1/3保護、各設定と再開、派生データ回帰を維持。追加で登録球団同士の後攻・3回設定・異なる難易度/球場/天候/時間帯・編集した打順/先発・セーブ3上書き確認、実投球1球の確定・保存・共通設定から実再開・セーブ1/2および旧保存保護を検証。登録球団後攻の全3回完走はこの追加テストの範囲外。従来の通常先攻/後攻の実シーン3回完走は毎回確認する。左右×3比率と両球団打順、矢印/照準、表示値、送球/走者命令、保存再試行の回帰を追加。versionName 0.31.0 / versionCode 109 は次の公開候補でありCI・公開は未確認。

Webの円形球種パレット、塁そのものを送球タッチ面にする配置は操作領域と誤タッチ防止のため保留。モード追加/拡張、文字化け・バナー重なり、v0.19.0遡及公開は対象外。9回、操作感、端末性能・更新互換は実機未確認。軽量3CI合格後、まとまった改善として節目公開ゲートで全6CI・APK署名v2/v3・4添付SHA256・Latest・台帳更新を確認する。

58aeac0 軽量CI: Engine #165 成功（先攻55球・後攻56球、各3回6半回・保存再開・他枠保護、Web比較）、UI #134 は白系マークの明度が0.38未満にならず6画面ケースで失敗（他の操作ケースは完走）、Roster #93 は追加後攻テストのprotected変数推論でパース失敗。白系マークをさらに暗くし、テストのprotectedを明示bool型に修正。軽量3CIを再実行し、後攻実登録球団の実行結果は未確認。

33bc6b0 再確認: UI #135 SUCCESS（全6画面、左右2、テンポ・走者ジェスチャ、実画面capture PASS）。Roster #94 は登録球団先攻/後攻のアサーション自体はPASS、REGISTERED_SETUP_HOME_FLOW: user_side=1, slot=3, innings=3, pitches=1, resumed=true, other_slots_unchanged=true。旧枠1/3保護と派生球団試合も成立したが、派生球団の試合終了からメニュー遷移/終了時に解放済みlambda capture 2件でCI FAIL。stadium.gdのhome_run_fx()がSceneTreeTimerで破棄済み演出Nodeを参照し得るため、演出Nodeの子Timerへ変更（1.2秒維持、置換/破棄時は親とともに解放）。演出の置換/取消回帰追加、stadium変更をEngine/UIの起動対象へ追加。3CI再確認前は未合格。

### 第6ラウンド v0.31.0 軽量・重点描画回帰最終結果／節目公開ゲート

対象: 32822723d43e0ab48a5140cea8c293248501a6c4、versionName 0.31.0 / versionCode 109。軽量3CI＋重点Visual parity 4/4成功。白系球団マークのコントラスト、後攻登録球団テストの型推論、ホームラン演出Nodeの破棄済みlambda参照を修正済み。本体はこの合格済みコードを維持。

| CI | 結果 |
|---|---|
| [Engine quick #166](https://github.com/tacurry0/bbg/actions/runs/47791345968) | SUCCESS、job 146534072622。先攻/後攻3回完走、保存再開/他枠保護、Web v323物理・動的カメラ・入力回帰合格。 |
| [UI quick #136](https://github.com/tacurry0/bbg/actions/runs/47791345992) | SUCCESS、job 146534073264。両球団打順・共通設定、左右×3比率、走者ジェスチャ、テンポ・保存再試行、実GL capture/比較合格。 |
| [Roster inventory quick #95](https://github.com/tacurry0/bbg/actions/runs/47791345969) | SUCCESS、job 146534071394。34登録球団・1725所属/180既存選手、登録球団の設定反映・実先攻/後攻開始/保存再開、旧枠保護、派生球団/演出破棄回帰合格。 |
| [Visual parity #58](https://github.com/tacurry0/bbg/actions/runs/47791345967) | SUCCESS、job 146534072639。固定Web v323 WebGL / native GLキャプチャ・比較成功。 |

通常対戦独立完走ログ: 先攻55球（攻撃30・守備25）、後攻56球（攻撃30・守備26）、両方 finished=true、innings=3、halves=6、human_contacts=3、breaks=4、scores=[0,0]、resumed=true、other_slot_unchanged=true。保存復元最大浮動小数点差 2.5579538487363607e-13（7610値）/4.831690603168681e-13（9264値）。NIGHTBALL normal match flow: PASS。
登録球団ログ: REGISTERED_SETUP_SLOT group=1 selector=1 stored=1 resume=false、REGISTERED_SETUP_SLOT_ISOLATION first_unchanged=true played_slot=2 third_unchanged=true、REGISTERED_SETUP_HOME_FLOW innings=3 other_slots_unchanged=true pitches=1 resumed=true slot=3 user_side=1、REGISTERED_FX_LIFETIME PASS、NIGHTBALL imported session: PASS。登録後攻は設定反映・実投球1球・保存再開の検証で、全3回完走とは区別する。

節目マーカー・台帳のみ変更し、同一節目SHAでEngine/UI/Roster/Visual core/Full APK/Releaseの全6CIを実施。既存公開ゲートで独立/フルセット通常完走、APK内部素材、package/versionName/versionCode、署名v2/v3、APK/ZIP内APKの一致、4添付SHA256、タグ・Latestを検証する。公開日時・APK/ZIP SHA256・署名結果を台帳に自動記録し確認する。実機操作感・9回・更新インストールは未確認。通常対戦以外のモード追加/拡張、文字化け・バナー重なり、v0.19.0遡及公開は対象外のまま。

### 第7ラウンド v0.32.0 通常対戦の一括改善（候補）

基準: 公開 v0.31.0 412e093 / 台帳592f01d、Web v323 496de56e013247e0a0bbe33febdc9d37eab91d0f。ユーザー実機確認中。以下はソース比較上の残差で、実機観測ではない。

| 優先 | 柱 | 今回の修正 |
|---|---|---|
| P2 | 1 設定 | Web app.js setupMatch/matchPitchers の先発導線に合わせ、先発を先頭にする既存オーダー編集ショートカットと全打順の実守備位置表示を追加。 |
| P2 | 2 HUD | Web game-hud.js のconditionFor/実fieldPos表示に合わせ、既存条件値の調子アイコン・実守備割当を表示。新たな能力乱数は追加しない。 |
| P1 | 3 投球 | Web app.js renderPitchDirections のリングを参考に、非重複外周8枠・中央球・選択球の真の変化角矢印。狭い投影領域、微調整パッド、8球種超は従来グリッドへ退避。 |
| P1 | 4 打球 | ミート/強振/バント切替と同一入力イベントで既存実カーソルを再描画。物理・判定変更なし。 |
| P1 | 5 守備走塁 | Web runner-map.js の塁直タップを共通送球コールバックに接続。押下と解放の同一塁、合法性、キャンセル、複数指を検証。独立送球ボタン維持。 |
| P1 | 6 テンポ | 結果ロックを消費した時間を次の準備時間へ二重加算しない。登録球団の終了保存失敗でも進行停止。900/480msは維持。 |

通常対戦の先攻・後攻3回完走、登録球団の設定/保存再開・派生素材保護、UI左右×3比率を維持し、新たに9回の実シーン・保存再開・他枠/アーカイブ保護を自動回帰に追加。実機操作感・9回実機・更新互換性は未確認。通常対戦以外のモード追加/拡張、文字化け・バナー重なり、v0.19.0遡及公開は対象外。versionName 0.32.0 / versionCode 110。CI・公開は未確認。

### 第7ラウンド v0.32.0 軽量回帰最終結果／節目公開ゲート

対象: 66a0637236c3fd39d2ef1e580e9ac527b79d23da、versionName 0.32.0 / versionCode 110。軽量3CIすべて初回成功。ゲームコードはこの合格済みコミットを維持し、節目マーカーと台帳だけ更新する。

| CI | 結果 |
|---|---|
| [Engine quick #168](https://github.com/tacurry0/bbg/actions/runs/47799196292) | SUCCESS、job 146560579779。3回先攻/後攻と9回先攻の実シーン完走・保存再開・他枠保護・成績保存。Web v323同条件物理/実試合/動的カメラ/入力比較、打撃入力276チェック成功。 |
| [UI quick #138](https://github.com/tacurry0/bbg/actions/runs/47799196342) | SUCCESS、job 146560580200。先発ショートカット、実守備位置、球種リングの非重複配置・全持ち球維持、塁タップ送球、左右×3比率6ケース、走者ジェスチャ・テンポ、実GL capture/比較合格。 |
| [Roster inventory quick #97](https://github.com/tacurry0/bbg/actions/runs/47799196302) | SUCCESS、job 146560579239。34登録球団・1725所属/180既存選手、登録球団の実先攻/後攻設定反映・実投球・保存再開、他枠/従来データ保護、派生8球団362所属、演出破棄回帰成功。 |

独立完走ログ: NORMAL_MATCH_FLOW 3回先攻55球（攻撃30/守備25）、6半回・打球3・攻守交代操作4・0-0。NORMAL_MATCH_ROSTER_FLOW 3回後攻56球（攻撃30/守備26）、6半回・打球3・攻守交代操作4・0-0。NORMAL_MATCH_NINE_FLOW 9回先攻167球（攻撃90/守備77）、17半回・打球9・攻守交代操作15・0-1（9回裏不要）。3件とも finished=true、resumed=true、other_slot_unchanged=true、最終成績アーカイブ重複防止・保存復元アサーション成功。浮動小数点のJSON復元最大差は順に2.5579538487363607e-13（7610値）、4.831690603168681e-13（9264値）、4.831690603168681e-13（105223値）。NIGHTBALL normal match flow: PASS。
登録球団ログ: REGISTERED_SETUP_SLOT group=1 selector=1 stored=1 resume=false、REGISTERED_SETUP_SLOT_ISOLATION first_unchanged=true played_slot=2 third_unchanged=true、REGISTERED_SETUP_HOME_FLOW innings=3 other_slots_unchanged=true pitches=1 resumed=true slot=3 user_side=1、REGISTERED_FX_LIFETIME PASS、NIGHTBALL imported session: PASS。登録球団後攻は設定反映・実投球1球・保存再開の検証であり、9回完走は既存ロスターによる通常先攻のスクリプト入力テスト。

公開条件: 同一節目SHAでEngine/UI/Roster/Visual core/Full APK/Release全6CI、独立/フルセットの通常3回・9回完走、APK内部素材、package/versionName/versionCode、署名v2/v3、APKとZIP内APKのSHA256一致、4添付digest、タグ・Latest。公開後に日時・署名・APK/ZIP SHA256の台帳記録と更新コミットを確認する。実機での操作感・9回・更新互換性は未確認。リングは原典と同じ変化方向の考え方を採用した非重複8枠の近似で、狭い画面/パッド使用/多数球種時のグリッド維持、独立送球ボタン併用は意図的な設計判断。通常対戦以外、文字化け・バナー重なり、v0.19.0遡及公開は変更しない。

### 第8ラウンド v0.33.0 通常対戦の一括改善（候補）

基準 v0.32.0 (a83725d)、台帳601a8a1、Web v323 496de56e013247e0a0bbe33febdc9d37eab91d0f。以下はコード比較上の差で、実機観測ではない。

| 優先 | 柱 | 修正内容 |
|---|---|---|
| P2 | 1 設定 | Web app.js setupMatch の先発球速・守備位置表示に近づけ、共通設定の先発ショートカットに実プロフィールの球速、展開打順に日本語守備位置を表示。 |
| P2 | 2 HUD | Web game-hud.js の色付きランク表示に合わせ実能力ランクを色分け、残存スタミナ能力ランクと残率を併記。配球詳細の最後の球を強調し前球結果を明記。 |
| P1 | 3 投球 | 照準ジェスチャ所有中は他指の球種変更を拒否しボタン選択も復元。選択リングの再配置を保留。 |
| P2 | 4 打球 | ファウル確定時にも実打球計測値を維持し、HR確定後に実測飛距離を表示。物理・判定・バナーに変更なし。 |
| P1 | 5 守備走塁 | Web runner-map.js の捕球待機/タッチアップの別色リング、実エンジン状態を表示。停止/レビュー/フォーカス喪失時に進塁・送球の古い指を無効化。 |
| P1 | 6 テンポ | 非表示球種パレットのレイアウト・ゾーン投影を省き、投球準備の同一テキスト再代入を抑える。時間定数と固定ステップは維持。 |

登録球団の後攻設定・セーブ3の実投球/再開を9回設定に拡張し、再開した同一試合でCPU/手動投打・固定ステップを使って自然終了まで検証、各球の保存読込、最終履歴の一意性、他枠と既存セーブ保護を確認する。レビュー枝は独立テストが対象で、この9回試験では残回数を0にする。従来の通常3回先攻/後攻・9回先攻の完走、左右×3比率・Web比較、登録球団派生検証を維持。追加回帰は球速/位置、複数指の球種変更拒否、送球/走者取消・状態色。登録球団試験の時間上限は120→240秒（試験範囲拡大のみ）。versionName 0.33.0 / versionCode 111。軽量CI合格後に同一節目SHAの全6CI、APK署名v2/v3、APK/ZIP SHA256と4添付、Latest、公開日時・URL・サイズの台帳追記を確認する。CI結果・公開は未確認。実機の操作感、9回実機、端末FPS・入力遅延、更新互換性は未確認。通常対戦以外の追加/拡張、文字化け・バナー重なり、v0.19.0遡及公開には触れない。

16b2e8f 軽量結果: Engine #170 SUCCESS（先攻55・後攻56・9回先攻167、全件完走/保存再開/他枠保護・Web比較）、UI #140 SUCCESS（左右2×3比率、複数指・走者取消・テンポ、実GL capture）。Roster #99 は追加の登録球団後攻9回実シーン完走自体は成立: REGISTERED_NINE_HOME_FLOW finished=true, innings=9, halves=18, pitches=187 (attack=90/defense=97), contacts=9, breaks=17, scores=[2,0], resumed=true, other_slots_unchanged=true, archive_count=2。しかし最終履歴の生JSON配列と型付き配列の比較、および旧履歴1件固定の後続テストでFAIL。履歴をState.restore経由で復元して実スコア/回数/球数/全オーダー/既存行を検証し、派生側は登録球団の2件の履歴が変更されないことを確認する。実行時間が約170秒になったため、Roster・Fullのimported_session_test個別上限を360秒に調整（その他テストの上限・ゲーム進行時間は変更なし）。修正後のRoster再検証は未確認。

### 第8ラウンド v0.33.0 軽量回帰最終結果／節目公開ゲート

対象: b21fdeb3ea01a36854d0c2ba4064a4109cabf4bf、versionName 0.33.0 / versionCode 111。本体は16b2e8fの合格済みコード。b21fdebはテスト・CI設定・台帳のみ変更。

| CI | 結果 |
|---|---|
| [Engine quick #170](https://github.com/tacurry0/bbg/actions/runs/47814677988) | SUCCESS、job 146613690253、16b2e8f。通常3回先攻55球・後攻56球、9回先攻167球完走、保存再開・他枠保護、Web v323比較、打撃入力276チェック。 |
| [UI quick #140](https://github.com/tacurry0/bbg/actions/runs/47814677776) | SUCCESS、job 146613690161、16b2e8f。左右2×3比率、球種の入力所有、走者取消、テンポ、実GL capture。 |
| [Roster inventory quick #100](https://github.com/tacurry0/bbg/actions/runs/47817677185) | SUCCESS、job 146623883767、b21fdeb。34登録球団・1725所属・既存180選手、設定統一・後攻9回完走、履歴復元・一意性・既存セーブ/履歴保護、派生球団、演出寿命。 |

独立完走: 3回先攻55球（30/25、6半回、打球3、交代4、0-0）、3回後攻56球（30/26、6半回、打球3、交代4、0-0）、9回先攻167球（90/77、17半回、打球9、交代15、0-1）。全件finished/resumed/other_slot_unchanged=true、最終アーカイブ確認済み。浮動小数点復元最大差2.5579538487363607e-13 / 4.831690603168681e-13 / 4.831690603168681e-13。

登録球団: REGISTERED_SETUP_SLOT_ISOLATION first_unchanged=true played_slot=2 third_unchanged=true、REGISTERED_SETUP_HOME_FLOW innings=9 slot=3 user_side=1 pitches=1 resumed=true other_slots_unchanged=true。REGISTERED_NINE_HOME_FLOW finished=true, innings=9, halves=18, pitches=161, attack_pitches=90, defense_pitches=71, contacts=9, breaks=17, scores=[1,0], resumed=true, other_slots_unchanged=true, archive_count=2。REGISTERED_NINE_ARCHIVE before=1 after=2 matching=1 restored_final=true。REGISTERED_FX_LIFETIME PASS、NIGHTBALL imported session: PASS。登録球団の試合IDに由来する条件差により投球数・得点は実行ごとに異なり得る。固定された投球数ではなく自然終了・設定反映・保存/復元/他枠/履歴一意性を判定する。レビューは別回帰。

公開条件: 同一節目SHAのEngine/UI/Roster/Visual core/Full APK/Release全6CI、通常3/9回・登録球団9回の完走、APK内部素材、package/versionName/versionCode、v2/v3署名、APK/ZIP内APK一致、4添付SHA256、タグ・Latestを検証。公開日時・URL・サイズ・SHA256・署名結果を台帳に記録する。実機操作感・9回実機・更新互換は未確認。通常対戦以外のモード追加/拡張は停止。

### 停止・保護範囲
- 6-05の試合接続・球場プレビュー・Web共有互換、6-06以降のエディット・編成・追加モードは凍結。通常対戦に必要な修正のみ行う。ユーザーが明示的に再開を指示するまで先へ進まない。
- Web基準は v323 / 496de56e013247e0a0bbe33febdc9d37eab91d0f。公開Android基準 v0.24.1 / 22df56a、開発基準 8eee934。既存48球団ID・保存形式・実測/推定データの区分を維持。mainは変更しない。
- 進捗%は歴史的な実装・自動検証の消化率。Qの受入は別管理し、実機未確認を合格にしない。

### 優先順・受入項目

| ID | 対象 | 比較・実機での受入条件 | 状態 |
|---|---|---|---|
| Q-00 | 基準・現状比較 | 同一球団/球場/昼夜/左右打席/難易度/速度/画面比でWebとAndroidの通常戦を比較。入力から結果までの動画、画面、再現手順と差分を記録。まず1イニング、次に3/9イニング。 | 未確認 |
| Q-01 | 打撃 | 投球視認、照準追従、タッチ位置、スイング入力から反応、タイミング判定、打球方向・速度・手応え。Webと同条件で早い/遅い/芯/空振りを比較。 | 未確認 |
| Q-02 | 投球 | 球種選択、コース指定、照準移動、投球入力、リリース/球速/変化、CPU打撃の応答、次球への復帰。狙った操作が無理なく通る。 | 未確認 |
| Q-03 | 守備 | 打球視点切替、選手移動/選択、捕球、送球予約、塁指定、連携・アウト確定。タッチ操作で意図したプレーが成立。 | 未確認 |
| Q-04 | 走塁 | 個別走者・進塁/帰塁・盗塁・タッチアップ・フォース/タッチ、複数走者の操作と判定が見て分かる。 | 未確認 |
| Q-05 | 画面・HUD | Web同等のカメラ/縮尺/質感/配色/選手動作、球と走者の視認、カウント・得点・球種・操作ボタン・バナーの優先順位。文字欠け（先攻YOU、NPBファーム）と打者紹介の重なりを修正。 | 未確認 |
| Q-06 | テンポ・演出・音 | 投球間隔、打球追跡、捕球送球、判定、攻守交代、結果表示、必要な音・振動。待ち時間や不要なタップ、入力の阻害を比較。 | 未確認 |
| Q-07 | 端末性能・操作安定 | 実機のFPS/フレーム時間・入力遅延・画面比・発熱・長時間安定を確認。低/標準/高画質で実用性を確認。数値は実測のみ記録。 | 未確認 |
| Q-08 | 一試合の受入 | 通常CPU戦で投打守走、攻守交代、最終結果、再開、記録を通しで確認。基本3イニングと9イニング、通常球団と登録球団、代表的な左右打席・球場で比較。ユーザーがWeb版と同じゲームとして遊べると明示的に認めること。 | 未確認 |
| Q-09 | 版・状態表示 | 実行中APKのバージョンと公開版/開発状態を混同しない。6球団を全体と誤認させない分類、実際の利用可能球団数、専用保存の説明、未接続機能の明示。 | 表示修正・実機未確認 |

Q-01〜06の差分はユーザー報告とWebソース/動画を突き合わせ、重大度（P0=プレー不能、P1=著しい差・誤操作、P2=品質残差）で整理。再現条件、期待/実際、原因、修正コミット、軽量CI、比較資料、実機判定を記録する。未観察の差は仮説として扱う。指定済みのキャラクターの見切れ、センターのバックスクリーン、攻守交代背景のキャラクター配置は仕様どおりであり変更対象外。

### 進め方・終了ゲート
1. Q-00で基準を固定し、既存の自動比較画像だけでなく、同じプレーの時間経過と入力・判定・表示の流れを照合する。実機動画がない項目は未確認。
2. P0/P1を優先し、投打・守走・HUD/テンポの関連修正を一括。通常は軽量回帰と影響画面の比較を実施。プレー品質に関する実機確認用APKは必要なまとまりごとに生成する（単なる機能追加の節目を待たない）。節目公開は従来の署名・回帰・公開ゲートを維持。
3. ユーザー実機の評価を各項目に記録し、再現できる不具合を繰り返し解消。CI合格は回帰の必要条件であり十分条件ではない。実機評価を代理で完了にしない。
4. Q-08のユーザー受入、未解決P0/P1なし、既存セーブ保護、必要な軽量/節目回帰が揃い、ユーザーが通常工程の再開を指示したときだけ凍結を解除する。実機評価の未確認は明示する。

## 推論レベル・引き継ぎ（2026-12-06 ユーザー最重要指示）

- **Pro禁止・超高（Extra High）固定。** Proモデルへの切替・委任・Proによる作業は行わない。通常の作業も超高を使用する。従前のHigh相当という方針より本指示を優先する。
- 新規チャットへの引き継ぎ前にユーザーがモデル選択欄で「超高」を確認すること。新規チャットでも同じ方針を最初に確認し、Proを選ばない。アシスタントには実際のUIの選択状態を取得・変更・固定する権限がないため、未確認の状態を確認済みと記録しない。選択が不明な場合はユーザーへ確認を求める。
- 品質改善のまとまりでは工程完了を待たず実機確認用APKを生成する。署名・回帰・素材・比較の既存公開ゲートを通過したらGitHub Releasesに公開する。CI成功はユーザー実機の受入ではない。

## スピードモード（2026-12-05 ユーザー指定）

- 関連修正をまとめて1バージョンとし、通常は影響範囲のコード確認・軽量回帰・必要最小限の描画確認だけを実施する。細かな修正ごとにAPKと全テストを繰り返さない。
- 推論は超高（Extra High）固定・Pro禁止。関連修正を一括し、軽量検証と配布ゲートは維持する。工程の順番と既存仕様の維持は変えない。
- 節目（工程完了判定、大規模変更、配布が必要な場合）のみAPK/全テストと基本9ケース比較を実行する。手動実行または専用milestoneマーカーを更新したコミット（今後は `[android-milestone]`、工程1/2の既存マーカーも対応）で起動し、通常のpushではフルセットを実行しない。
- `android-godot-tests.yml` は原則手動実行、節目マーカーのみ例外。実機ブロッカー用テストファイル更新時はhotfixの軽量回帰＋APKを自動実行。 `android-visual-parity.yml` は今回の関連ファイル変更で quick（今回の4ケース＋通常/特殊キャラ限定回帰）を自動実行、手動で core（従来の9）/extended（特殊10・専用球場8）を選べる。次工程では影響箇所に合わせて軽量テストを選ぶ。
- 最後に成功したAPKと、最新コードのバージョンを区別して記録する。実機未確認の項目は完了扱いにしない。

## 節目APKの配布（2026-12-05 ユーザー指定）

- 配布の固定URL: [GitHub Releases / latest](https://github.com/tacurry0/bbg/releases/latest)。ActionsのAPKアーティファクトは従来どおり検証・追跡用に残す。
- 今後の節目は `android-godot/tests/milestones/` のマーカーを更新し、コミットメッセージに `[android-milestone]` を付ける（`[stage1-milestone]`、`[stage2-milestone]` も対応）。`[ui-only]` / `[playability-hotfix]` と併用しない。全回帰・基本9描画比較・UI quick・APK生成が同じコミットで成功した場合だけ `.github/workflows/android-release.yml` が公開する。実機受入は別途記録する。
- `android-vX.Y.Z` タグはAPKを生成したコミットを指す。`NIGHTBALL-android-vX.Y.Z.zip`（既存APKを格納）とSHA256を添付。APK署名・パッケージ名・バージョンを確認し、添付検証後にdraftを解除する。公開済みの同一タグのAPKは上書きしない。旧版の遡及公開でlatestを巻き戻さない。
- 既存の成功版を再ビルドせず公開する場合は `android-godot/releases/backfill.json` に正確なコミット・成功run・artifact IDを記載し、`[android-release-backfill]` を付けて更新する。v0.19.0は当時の全回帰とcore/extended成功を条件とし、当時存在しなかったUI quickは対象外。失敗・期限切れ・不一致は公開しない。
- 公開処理が成功したら下記の台帳へ実在するリリースURL・ZIP・SHA256・元のActionsを自動追記する。台帳のpushは `android-godot` のみ、通常のゲームビルドは再起動しない。mainは変更しない。公開APKは従来のdebug署名のまま（上書きインストール互換性は保証しない）。

<!-- android-release-ledger:start -->
| バージョン | GitHub Releases / APK ZIP | APK生成 | 描画比較 | UI quick | コミット | ZIP SHA256 |
|---|---|---|---|---|---|---|
| v0.33.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.33.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.33.0/NIGHTBALL-android-v0.33.0.zip) | [#47820522956](https://github.com/tacurry0/bbg/actions/runs/47820522956) | [#47820522866](https://github.com/tacurry0/bbg/actions/runs/47820522866) | [#47820522963](https://github.com/tacurry0/bbg/actions/runs/47820522963) | `90c9795030e48aa6e012f3bb65ad2975d5efa9e4` | `fae94557c1c6b2416cb32bddd0835cbb4e2c8272d9e5371223c9b57852c2b775` |
| v0.32.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.32.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.32.0/NIGHTBALL-android-v0.32.0.zip) | [#47803096811](https://github.com/tacurry0/bbg/actions/runs/47803096811) | [#47803097140](https://github.com/tacurry0/bbg/actions/runs/47803097140) | [#47803096954](https://github.com/tacurry0/bbg/actions/runs/47803096954) | `a83725d67cba7102f370e15d4cdf66533c2084ab` | `1836c87a3ae3da92738423fbc9086cab246f6bbabd2701bf1fbedec02e5979f9` |
| v0.31.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.31.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.31.0/NIGHTBALL-android-v0.31.0.zip) | [#47793335144](https://github.com/tacurry0/bbg/actions/runs/47793335144) | [#47793336142](https://github.com/tacurry0/bbg/actions/runs/47793336142) | [#47793336164](https://github.com/tacurry0/bbg/actions/runs/47793336164) | `412e0937d90694669446a2f1135d146e49086820` | `f048ccc029fa505a73c0083e5e0aa5a42bde6e240f85d9a03f45e3f49d3be463` |
| v0.30.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.30.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.30.0/NIGHTBALL-android-v0.30.0.zip) | [#47774421829](https://github.com/tacurry0/bbg/actions/runs/47774421829) | [#47774421868](https://github.com/tacurry0/bbg/actions/runs/47774421868) | [#47774421840](https://github.com/tacurry0/bbg/actions/runs/47774421840) | `64c3cf7cc708a87736079b279b5bbee7b6d2f20b` | `43a68609d549f8ee3c2a5bc6fedf5b658e25a4ced8ac49520acef51fe2be5b11` |
| v0.29.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.29.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.29.0/NIGHTBALL-android-v0.29.0.zip) | [#47749563568](https://github.com/tacurry0/bbg/actions/runs/47749563568) | [#47749563408](https://github.com/tacurry0/bbg/actions/runs/47749563408) | [#47749563447](https://github.com/tacurry0/bbg/actions/runs/47749563447) | `37abb56aa79fd1f0e73a5f862f951932dfa100a6` | `9c2db5779a2138cf4da33550186ae5026f3f5507b6e6670410f50c2bb36b3bb8` |
| v0.28.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.28.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.28.0/NIGHTBALL-android-v0.28.0.zip) | [#47744044859](https://github.com/tacurry0/bbg/actions/runs/47744044859) | [#47744044704](https://github.com/tacurry0/bbg/actions/runs/47744044704) | [#47744044666](https://github.com/tacurry0/bbg/actions/runs/47744044666) | `3ea09080ef9d3e0d26c19d7b47672688a1842a6c` | `0a291332115c50cb9e4a8e0e41297d97f78222b3a8248d6f67b55c4123fe3b74` |
| v0.27.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.27.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.27.0/NIGHTBALL-android-v0.27.0.zip) | [#47735180813](https://github.com/tacurry0/bbg/actions/runs/47735180813) | [#47735180845](https://github.com/tacurry0/bbg/actions/runs/47735180845) | [#47735180823](https://github.com/tacurry0/bbg/actions/runs/47735180823) | `4d67b668dcde30d3204a46ed4766d99e1bea7fa6` | `d3f41cf0a8a0cbad79cc4f3d360abc0a411085122acdef3ebf7e3d82a34887a2` |
| v0.26.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.26.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.26.0/NIGHTBALL-android-v0.26.0.zip) | [#47729504753](https://github.com/tacurry0/bbg/actions/runs/47729504753) | [#47729504793](https://github.com/tacurry0/bbg/actions/runs/47729504793) | [#47729504677](https://github.com/tacurry0/bbg/actions/runs/47729504677) | `74bb3ae72c10107009108d72f77e4ab18e0f3483` | `ccdee6e0f3157059808e9964dab2cd6a33362878afaf36ee1c8fa6715cdc428b` |
| v0.25.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.25.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.25.0/NIGHTBALL-android-v0.25.0.zip) | [#47711761057](https://github.com/tacurry0/bbg/actions/runs/47711761057) | [#47711761036](https://github.com/tacurry0/bbg/actions/runs/47711761036) | [#47711761054](https://github.com/tacurry0/bbg/actions/runs/47711761054) | `fc05f6318258a5a70d64bdd604377251aa30fc86` | `8b2b1aced25b3801cbe543c50f94d782af303b54f808f773e0351410d7848721` |
| v0.24.2 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.24.2) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.24.2/NIGHTBALL-android-v0.24.2.zip) | [#47666095126](https://github.com/tacurry0/bbg/actions/runs/47666095126) | [#47666095087](https://github.com/tacurry0/bbg/actions/runs/47666095087) | [#47666095089](https://github.com/tacurry0/bbg/actions/runs/47666095089) | `0b76fd362e002273bd0d726268bbb8b92ecf5372` | `5eb9e5dc42139b2dff58e4eaa4fc22e00e7281f7c185926a8fef9b938d988658` |
| v0.24.1 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.24.1) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.24.1/NIGHTBALL-android-v0.24.1.zip) | [#47650988654](https://github.com/tacurry0/bbg/actions/runs/47650988654) | [#47650988659](https://github.com/tacurry0/bbg/actions/runs/47650988659) | [#47650988648](https://github.com/tacurry0/bbg/actions/runs/47650988648) | `22df56a4275bd22b6ebbc47ee6f954bb11dff8ca` | `6ec1c00b4ab0670032275724d847a12b3e916bc8942b18db874cc272739253c6` |
| v0.24.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.24.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.24.0/NIGHTBALL-android-v0.24.0.zip) | [#47570572678](https://github.com/tacurry0/bbg/actions/runs/47570572678) | [#47570572690](https://github.com/tacurry0/bbg/actions/runs/47570572690) | [#47570572688](https://github.com/tacurry0/bbg/actions/runs/47570572688) | `345c8ec00c8d942acf3173fb5098d36dc77d74e4` | `f94bbc127dbc84bcec4117a520294ee19050d538307b6448312f685cff0cb09e` |
| v0.23.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.23.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.23.0/NIGHTBALL-android-v0.23.0.zip) | [#47563879611](https://github.com/tacurry0/bbg/actions/runs/47563879611) | [#47563879625](https://github.com/tacurry0/bbg/actions/runs/47563879625) | [#47563879531](https://github.com/tacurry0/bbg/actions/runs/47563879531) | `2c567ff19d3d61bc91684d4fa0e83310b3626aa3` | `be0b371f73d54fc08a55b10c08c43127647d85a76d04d0214bdc93885995b926` |
| v0.22.58 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.22.58) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.22.58/NIGHTBALL-android-v0.22.58.zip) | [#47557073302](https://github.com/tacurry0/bbg/actions/runs/47557073302) | [#47557073255](https://github.com/tacurry0/bbg/actions/runs/47557073255) | [#47557073178](https://github.com/tacurry0/bbg/actions/runs/47557073178) | `17e71468e786e890267a415a4791fb5f4fd7bbf1` | `3f65de1991d53bccd04ad53f44936020559d0101b57e1afad68f253b68cbbec0` |
| v0.21.0 | [Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.21.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.21.0/NIGHTBALL-android-v0.21.0.zip) | [#47444794893](https://github.com/tacurry0/bbg/actions/runs/47444794893) | [#47444794898](https://github.com/tacurry0/bbg/actions/runs/47444794898) | [#47444795014](https://github.com/tacurry0/bbg/actions/runs/47444795014) | `13aa5e18b49095e4749177a30944459c1da1c0ee` | `5551292c7310c9da0a8ea56316db313426087ad1f21bf46e89562e58360b7b0a` |
<!-- android-release-ledger:end -->

<!-- android-release-details:android-v0.33.0:start -->
- v0.33.0 正式公開: [android-v0.33.0](https://github.com/tacurry0/bbg/releases/tag/android-v0.33.0) / 2026-12-07T12:37:20Z（2026-12-07 21:37:20 JST） / versionCode 111 / 公開元 `90c9795030e48aa6e012f3bb65ad2975d5efa9e4`
  - [APK](https://github.com/tacurry0/bbg/releases/download/android-v0.33.0/NIGHTBALL-2.0-dev.apk) サイズ: 178,027,178 bytes（178.03 MB） / SHA256: `50c9bdb05875a47eaeba72997f016a4914d51658f97d32f619356f416152a7cc`
  - [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.33.0/NIGHTBALL-android-v0.33.0.zip) サイズ: 178,027,338 bytes（178.03 MB） / SHA256: `fae94557c1c6b2416cb32bddd0835cbb4e2c8272d9e5371223c9b57852c2b775` / APK署名 v2/v3 検証済み / ZIP内APKと単体APKの一致確認済み。
<!-- android-release-details:android-v0.33.0:end -->

<!-- android-release-details:android-v0.32.0:start -->
- v0.32.0 正式公開: [android-v0.32.0](https://github.com/tacurry0/bbg/releases/tag/android-v0.32.0) / 2026-12-07T10:52:34Z（2026-12-07 19:52:34 JST） / versionCode 110 / 公開元 `a83725d67cba7102f370e15d4cdf66533c2084ab`
  - [APK](https://github.com/tacurry0/bbg/releases/download/android-v0.32.0/NIGHTBALL-2.0-dev.apk) サイズ: 178,023,082 bytes（178.02 MB） / SHA256: `82abb64dcb675781c942ae862a5ccb571e98e7a3ac20ccafc452b4583a813600`
  - [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.32.0/NIGHTBALL-android-v0.32.0.zip) サイズ: 178,023,242 bytes（178.02 MB） / SHA256: `1836c87a3ae3da92738423fbc9086cab246f6bbabd2701bf1fbedec02e5979f9` / APK署名 v2/v3 検証済み / ZIP内APKと単体APKの一致確認済み。
<!-- android-release-details:android-v0.32.0:end -->

<!-- android-release-details:android-v0.31.0:start -->
- v0.31.0 正式公開: [android-v0.31.0](https://github.com/tacurry0/bbg/releases/tag/android-v0.31.0) / 2026-12-07T09:53:56Z（2026-12-07 18:53:56 JST） / versionCode 109 / 公開元 `412e0937d90694669446a2f1135d146e49086820`
  - [APK](https://github.com/tacurry0/bbg/releases/download/android-v0.31.0/NIGHTBALL-2.0-dev.apk) SHA256: `a081fe3499b45d3b52289c3a8197200695f1d4a38a48659eb66aec1a6590feae`
  - [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.31.0/NIGHTBALL-android-v0.31.0.zip) SHA256: `f048ccc029fa505a73c0083e5e0aa5a42bde6e240f85d9a03f45e3f49d3be463` / APK署名 v2/v3 検証済み / ZIP内APKと単体APKの一致確認済み。
<!-- android-release-details:android-v0.31.0:end -->

<!-- android-release-details:android-v0.30.0:start -->
- v0.30.0 正式公開: [android-v0.30.0](https://github.com/tacurry0/bbg/releases/tag/android-v0.30.0) / 2026-12-07T07:53:16Z（2026-12-07 16:53:16 JST） / versionCode 108 / 公開元 `64c3cf7cc708a87736079b279b5bbee7b6d2f20b`
  - [APK](https://github.com/tacurry0/bbg/releases/download/android-v0.30.0/NIGHTBALL-2.0-dev.apk) SHA256: `16b11f8b6fdd9b01722a4b410377b9571983db6050a1c978ab4624c5130bd48e`
  - [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.30.0/NIGHTBALL-android-v0.30.0.zip) SHA256: `43a68609d549f8ee3c2a5bc6fedf5b658e25a4ced8ac49520acef51fe2be5b11` / APK署名 v2/v3 検証済み / ZIP内APKと単体APKの一致確認済み。
<!-- android-release-details:android-v0.30.0:end -->

<!-- android-release-details:android-v0.29.0:start -->
- v0.29.0 正式公開: [android-v0.29.0](https://github.com/tacurry0/bbg/releases/tag/android-v0.29.0) / 2026-12-07T04:38:02Z（2026-12-07 13:38:02 JST） / versionCode 107 / 公開元 `37abb56aa79fd1f0e73a5f862f951932dfa100a6`
  - [APK](https://github.com/tacurry0/bbg/releases/download/android-v0.29.0/NIGHTBALL-2.0-dev.apk) SHA256: `2c197d770be8799d494517f81d9c1baa8061ea4eccc1b14f9159ecff4a968a76`
  - [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.29.0/NIGHTBALL-android-v0.29.0.zip) SHA256: `9c2db5779a2138cf4da33550186ae5026f3f5507b6e6670410f50c2bb36b3bb8` / APK署名 v2/v3 検証済み / ZIP内APKと単体APKの一致確認済み。
<!-- android-release-details:android-v0.29.0:end -->

<!-- android-release-details:android-v0.28.0:start -->
- v0.28.0 正式公開: [android-v0.28.0](https://github.com/tacurry0/bbg/releases/tag/android-v0.28.0) / 2026-12-07T03:48:42Z（2026-12-07 12:48:42 JST） / versionCode 106 / 公開元 `3ea09080ef9d3e0d26c19d7b47672688a1842a6c`
  - [APK](https://github.com/tacurry0/bbg/releases/download/android-v0.28.0/NIGHTBALL-2.0-dev.apk) SHA256: `f5a864155df83459e3ee32cfebb4478080c1af50fd9f7cf1c35eae882eb5fe67`
  - [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.28.0/NIGHTBALL-android-v0.28.0.zip) SHA256: `0a291332115c50cb9e4a8e0e41297d97f78222b3a8248d6f67b55c4123fe3b74` / APK署名 v2/v3 検証済み / ZIP内APKと単体APKの一致確認済み。
<!-- android-release-details:android-v0.28.0:end -->

v0.19.0: [遡及公開 #47442735239](https://github.com/tacurry0/bbg/actions/runs/47442735239) は既存artifact 15863691397取得・APK署名/バージョン検証に成功したが、Release作成POSTでHTTP 403（Contents: write指定済み）となり未公開。必要な場合はリポジトリ管理者が対象リポジトリへのContents: write / Actions: read権限を持つ正規の認証情報をActions secret `ANDROID_RELEASE_TOKEN` として設定する。トークンはチャットやソースに記載しない。権限付与は未実施。

v0.21.0: [公開再実行 #47447504835](https://github.com/tacurry0/bbg/actions/runs/47447504835) 成功。[Release](https://github.com/tacurry0/bbg/releases/tag/android-v0.21.0) / [ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.21.0/NIGHTBALL-android-v0.21.0.zip)。draft ID 469827007から添付・公開・台帳pushに成功。タグはAPK生成コミット13aa5e1、latestもv0.21.0と確認。v0.19.0は成功run 47378794144 / 47378794228、期限内artifact 15863691397から初回作成分岐を再試行する。旧版のためmake_latest=false。[遡及再試行 #47449535992](https://github.com/tacurry0/bbg/actions/runs/47449535992) はAPK署名/バージョン確認成功後、Release作成POSTでHTTP 403。ユーザー指定によりv0.19.0は保留、v0.21.0公開作業は完了。

## 実機ブロッカー優先（2026-12-05）

ユーザー実機報告の設定画面から戻れない問題、打撃時の速度・視認性問題を工程1より優先。v0.18.7で画面内スクロール＋固定保存/戻る/閉じる、Android Back、45%/65%/等速の打撃速度、到達予測/軌跡/視認性を修正。実機再確認用として例外的に軽量テスト＋APKのみを自動生成する。守備・打球物理と球速記録は維持。**2026-12-05: ユーザーがv0.18.7実機で設定から戻れること、打撃できることを確認し、2件を完了と指定。工程1再開。** 当該修正は維持する。

## 再開位置（ここを毎回更新する）

| 項目 | 現在 |
|---|---|
| 工程 | **最優先 Q — 試合品質集中改善 / 工程6-05以降凍結（歴史的正式完了4/8維持）** |
| 次の作業 | **v0.24.2 Q実機確認候補の回帰・描画・APK・公開結果確認 → 実機投打比較、CPU選球/照準・バント結果分布・端末密度の残差。6-05以降凍結** |
| 今回の作業 | Q-B01/B02のWeb v323投打カメラ・表示座標・投球球体とガイドを修正。端末DPI換算、CPU進行度・動的時間窓、練習の判定・バント打球初期条件を接続。実機確認候補v0.24.2、CI/APK/公開未確認。[比較と残課題](docs/Q_PLAYABILITY_CAMERA.md) |
| Android基準 | 公開 v0.24.1 / 22df56a、開発基準 8eee934 |
| Web基準 | v323 / 496de56e013247e0a0bbe33febdc9d37eab91d0f |
| 直近成功ビルド | [v0.24.1 #47650988654](https://github.com/tacurry0/bbg/actions/runs/47650988654) / `22df56a4275bd22b6ebbc47ee6f954bb11dff8ca` |
| APK | [最新版 GitHub Releases](https://github.com/tacurry0/bbg/releases/latest) / [v0.33.0 ZIP](https://github.com/tacurry0/bbg/releases/download/android-v0.33.0/NIGHTBALL-android-v0.33.0.zip) |
| 描画比較資料 | [core9](https://github.com/tacurry0/bbg/actions/runs/47444794898/artifacts/15900142490) / [UI比較6](https://github.com/tacurry0/bbg/actions/runs/47444795014/artifacts/15900210743) / [試合15・メニュー15](https://github.com/tacurry0/bbg/actions/runs/47444794893/artifacts/15899586648) / [工程2台帳](docs/STAGE_2_UI.md) |
| 実機確認 | 今回のQ-B03/Q-B04/Q-B05はAPK未生成・端末未確認。既存の工程1の3点、v0.21.0新UI、v0.21.1/v0.22.0新規操作の未確認を維持。v0.18.7の設定/打撃2件のみ確認済み。 |
| 未解決 | v0.19.0遡及は保留（HTTP 403）。v0.22.0軽量CI #47455196504 失敗（等速/2倍速比較の試合IDがランダム生成されるテスト条件）。c2ac9c9 で固定IDに修正、[再検証 #47455732986](https://github.com/tacurry0/bbg/actions/runs/47455732986) success、実機未確認。v0.22.1は打球後の塁直接タップによる捕球前フォース送球予約を追加。[軽量CI #47456505909](https://github.com/tacurry0/bbg/actions/runs/47456505909) success。v0.22.2守備シフト軽量CI #47457761261 success。v0.22.3軽量CI #47459240870 success。v0.22.4軽量CI #47460186968 success。v0.22.5軽量CI #47496771956 success。v0.22.6エンジン #47497330201 success、UI #47497330175 skipped。v0.22.7軽量CI #47498131008 success。v0.22.8軽量CI #47498956027 success、UI skipped。v0.22.9軽量CI #47499513986 success、UI skipped。v0.22.10軽量CI #47500048997 success。v0.22.11軽量CI #47500834849 success。v0.22.12軽量CI #47519529047 success。v0.22.13軽量CI #47520395919 success、UI skipped。v0.22.14軽量CI #47521516036 success。v0.22.15軽量CI #47522358169 success。v0.22.16軽量CI #47522916104 success。v0.22.17軽量CI #47524087730 success。v0.22.18軽量CI #47525232249 success。v0.22.19投手/野手失策ID分離・旧記録保全・申告敬遠状態処理、[軽量CI #47526099517](https://github.com/tacurry0/bbg/actions/runs/47526099517) success、UI #47526099481 skipped。v0.22.19完了。手動守備位置・先攻後攻・走者独立状態・送球予約・判定/CPU等の工程3節目検証はv0.22.58で完了（詳細は工程3作業記録）。実球団は工程6、音声は工程7、未移植モードは工程8。 |
| 次工程への移行 | 工程3正式完了（2026-12-06 JST、v0.22.58）。工程4正式完了（2026-12-06 JST、v0.23.0）。工程5節目公開済み・実機等確認保留（ユーザー指示で工程6へ移行、正式完了数4/8=50%）。工程6の6-01棚卸し開始。実機未確認リストとv0.19.0遡及保留は維持。 |

## 実機未確認リスト（工程移行後も維持）

- [ ] 工程1: 洲際・夜・標準画質で顔/帽子/バットの見切れ、球視認性、操作と設定から戻る導線。
- [ ] 工程1: 東京ドームの省電力/標準/高画質で入力、カクつき、描画破綻。
- [ ] 工程1: 特殊キャラクター（もちにゃみまたはヨッシースタンプ）と専用球場1組の顔・文字・モデル欠落。
- [ ] 工程2: v0.21.0の新しいホーム、対戦設定、球場詳細、オーダー、試合HUD、ベンチ/結果、設定/ロードの表示・タップ・画面比。
- [ ] v0.21.1/v0.22.0の設定プレビューと新しい投打入力・速度・振動の実機確認。

- [ ] v0.24.0 工程5: Web版との動画比較、映像品質の目視評価、実機アニメーション確認。ユーザー指示により保留のまま工程6へ移行。

ユーザーの工程完了指定は実機合格報告ではない。上記は次回配布APKでも確認する。v0.19.0遡及は保留。

再開時は、まずこの表とチェックリスト、直近コミット、最新Actions結果を確認する。ユーザーが「続き」「次」と指示した場合、凍結解除までは最優先Qトラックの未完了項目をまとめて進める。2026-12-04の追加指示により、1-01など個別項目ごとの細切れリリースではなく、原則1〜8の工程単位で作業する。変更のたびに再開位置を更新する。

v0.18.0基準コミット: `85a5cb7207a999c011fcd82c357f09bb4b1eebb8`。資産生成/回帰/APK: [#47300458492](https://github.com/tacurry0/bbg/actions/runs/47300458492)。Web/Native 9ケース実描画・比較: [#47300458517](https://github.com/tacurry0/bbg/actions/runs/47300458517)（比較アーティファクトを取得して全9枚組を確認）。v0.18.1 [APK/回帰 #47301832382](https://github.com/tacurry0/bbg/actions/runs/47301832382)・[比較 #47301831885](https://github.com/tacurry0/bbg/actions/runs/47301831885) は成功。v0.18.2 `5cb304d53302cba3eaf43aeb77e6cd8120280afd` [APK/回帰 #47353339782](https://github.com/tacurry0/bbg/actions/runs/47353339782) は失敗（素材生成は成功）、[比較 #47353339849](https://github.com/tacurry0/bbg/actions/runs/47353339849) はv0.18.3反映前に実行中。v0.18.3 `c0b9a63650941b2a039bb6441d3345d22eb45007` [APK/回帰 #47354008145](https://github.com/tacurry0/bbg/actions/runs/47354008145) は素材生成・Import and test game成功、画像とAPK処理中。[比較 #47354008212](https://github.com/tacurry0/bbg/actions/runs/47354008212) はWeb実描画処理中。v0.18.2比較は後続pushでcancelled。v0.18.3の両Actionsは最終的に成功。比較ZIP artifact 15850594113・プレビューZIP artifact 15850869977・APK ZIP artifact 15851831330。v0.18.4 `38dbf1416dd0265e19d32f1ee0b29d3b719bbfc1` [比較 #47357366338](https://github.com/tacurry0/bbg/actions/runs/47357366338) 成功・artifact 15851533686。[APK/回帰 #47357366838](https://github.com/tacurry0/bbg/actions/runs/47357366838) は素材生成・回帰成功、APK処理中（後続ビルドで中断しない設定）。v0.18.5 APK・全回帰・9ケース比較成功。v0.18.6軽量比較はcapture_native.gd型推論エラーで失敗し、v0.18.7で修正済みだが比較再実行は保留。v0.18.7 `695e2e2b9765c3c7ec9ea65a8f61521ec1fd1556` [軽量回帰・APK #47363962949](https://github.com/tacurry0/bbg/actions/runs/47363962949) 成功、APK artifact 15856377890。描画比較・全回帰はスピードモードにより省略。実機ブロッカー2件は2026-12-05のユーザー確認により完了。v0.18.8 [限定回帰・比較4ケース #47373488390](https://github.com/tacurry0/bbg/actions/runs/47373488390) 成功（artifact 15859877686）。v0.18.9 [軽量回帰・比較4ケース #47375867482](https://github.com/tacurry0/bbg/actions/runs/47375867482) 成功（artifact 15861971416）。実画像確認で右打者の位置補正が従来のAABB判定で適用されず、地面の整地模様も不足。v0.19.0 `fc1eae053415805655c298efee2118989d822758` [APK/全回帰 #47378794144](https://github.com/tacurry0/bbg/actions/runs/47378794144): 全5素材生成・全7回帰成功、描画プレビューとAPKは未完了。[基本9/特殊18 #47378794228](https://github.com/tacurry0/bbg/actions/runs/47378794228): 両ジョブ素材生成成功、Web描画処理中。その後、両Actionsの最終成功を確認。APK artifact 15863691397、preview 15862902384、core 15863098559、extended 15862767312。全27組の比較シートと天候/画質9枚を目視し、[STAGE_1_QA.md](docs/STAGE_1_QA.md) に差分と負荷を記録。新規ビルド不要。実機受入は未完了。

## 全体進捗

| 工程 | 項目 | 状態 |
|---|---|---|
| 1 | グラフィック・デザイン | **完了（ユーザー承認、v0.19.0）** |
| 2 | UI・画面構成 | **完了（ユーザー指定、v0.21.0節目CI・Release成功、v0.21.1軽量CI成功）** |
| 3 | 操作性・試合エンジン | **完了（v0.22.58節目CI・Release成功、実機未確認は別管理）** |
| 4 | 物理演算 | **完了（v0.23.0節目CI・Release成功、実機未確認は別管理）** |
| 5 | アニメーション・試合演出 | **節目公開済み・実機確認は保留（v0.24.0、正式完了数に未算入）** |
| 6 | 選手・球団データ | **凍結（6-04 正式完了 4/8=50%、6-05途中）** |
| 7 | サウンド | 未着手 |
| 8 | ゲームモード | 未着手 |

「未着手」はこの移植計画に沿った再構築・照合が未完了という意味。v0.17.0までの既存実装が存在しないという意味ではない。チェックは検証まで完了した場合だけ付ける。実装済みでも比較・検証が残れば未チェックとする。

## 1. グラフィック・デザイン

**2026-12-05 ユーザーの明示指示により工程1を完了。** v0.19.0のPC節目検証・比較画像・APKを基準とする。下記のチェックは当時の個別検証記録として残し、未計測の端末負荷・軽微な色/画角/姿勢差は合格済みの実機計測とは扱わない。残差の詳細は [STAGE_1_QA.md](docs/STAGE_1_QA.md)。

- [x] 1-01 比較基準（[ソース寸法差・固定条件](docs/STAGE_1_01_VISUAL_BASELINE.md)、v0.19.0の全27組のPC実描画・目視・計測記録を確認済み。実機受入は1-10で判定）: 同一球場、昼夜、左右打席、投打視点、選手、画面比率でWeb/Androidを比較。Webの座標・縮尺・カメラ・モデル形状・質感とAndroidの差分を整理する。
- [ ] 1-02 通常選手のモデル: Webのパワプロ風の可愛い頭身、丸い輪郭、胴体、手足、手、装備を再現。既存のリリース位置と当たり判定は不用意に変えない。
- [ ] 1-03 顔・表情: 目、ハイライト、鼻、口、頬、まばたき、表情の立体造形。
- [ ] 1-04 ユニフォーム・装備: 既存GLB、UV、ホーム/ビジターの色、ロゴ、背番号、帽子・ヘルメット・バット・グローブの形状と質感。チーム素材の表示を整え、完全なデータ登録は工程6で扱う。
- [ ] 1-05 球場: 既存の実在球場GLB・建築・フェンス・屋根・照明・電光掲示板を基準に、球場ごとの外観を再現。球場定義の寸法は記録し、判定連動は工程4で扱う。
- [ ] 1-06 観客・フィールド: 観客席の密度と区画、球団色、芝・土・人工芝、フェンス、自然な影・光沢。
- [ ] 1-07 天候の描画: 晴れ、曇り、雨、屋内外の表現。雨の物理的影響は工程4。
- [ ] 1-08 特殊キャラクター: モモンガ、もちにゃみ、まいにちみーちゃん、ヨッシースタンプの既存モデル・表情・装備。固有モーションは工程5、チーム登録は工程6。
- [ ] 1-09 専用球場: 特殊キャラクター球場を含め、既存の形状、色、ロゴ、観客席の描画を再現。
- [ ] 1-10 品質確認: 代表条件と省電力・標準・高画質の比較画像を保存し、見た目・破綻・画角・視認性・実機負荷を確認する。

基準ソース: Web `stadium3d.js`, `uniform-render.js`, `mochi-model.js`, `mochi-face.js`, `momonga-model.js`, `open-air-parks.js`, `pro-stadiums.js`, `game-lighting.js`, `STADIUM_SOURCES.md`, `UNIFORM_SOURCES.md`, 既存GLB・テクスチャ。Android `visual/athlete.gd`, `classic_shapes.gd`, `jersey_art.gd`, `stadium.gd`, `crowd.gd`, `plate_view.gd`, `graphics_settings.gd`, `tests/visual_capture.gd`。

完了条件: 従来版の基準画像に対し、選手の比率・顔・装備・球場・昼夜・特殊モデルを比較確認でき、目立つ欠落や描画破綻がない。GPU負荷の暫定値と実機での検証状況も残す。

## 2. UI・画面構成

**2026-12-05 ユーザーの明示指示により完了。** v0.21.0節目とv0.21.1軽量CIの成功を根拠とし、実機受入・個別チェックの未確認は残す。

開始: v0.20.0。 [工程2の作業記録](docs/STAGE_2_UI.md)。v0.21.1はユーザー指定により工程2を継続し、2-09/2-10の設定導線・操作プレビューを改善。v0.19.0の試合・保存・設定/打撃補助は維持。通常pushはUI関連の軽量画面遷移テスト＋代表スクリーンショットだけ（APK・全回帰・基本9比較は節目のみ）。

- [ ] 2-01 ホーム: モードカード、ロゴ、既存画像・動画、画面内収まり、下部ナビゲーション、モモンガのメニュー操作。
- [ ] 2-02 球団選択: ロゴ付きカード、ホーム/ビジター、リーグ別選択UI。完全なリーグデータは工程6。
- [ ] 2-03 対戦設定: 専用画面、1〜9回、球場・観客・天候・難易度・ルール・プリセットの設定導線。
- [ ] 2-04 球場選択: プレビューと詳細設定。
- [ ] 2-05 オーダー: スタメン/控えカード、タップ交換、守備位置、先発・投手選択、詳細能力表示。
- [ ] 2-06 試合HUD: スコアキューブ、BSO・塁、選手カード、球速・球種、各操作ボタン、配置と大きさ。
- [ ] 2-07 ベンチ・作戦・履歴: 既存の交代画面と試合中メニューの再現。
- [ ] 2-08 イニング・試合結果: 専用スコアボード、両チームの成績、勝敗投手・活躍選手等の表示枠。未計算の数値は捏造しない。
- [ ] 2-09 お知らせ・更新履歴・ロード画面、設定画面、画面遷移、戻る操作。
- [ ] 2-10 320/390/412px相当、縦長端末、セーフエリア、文字切れ、タップ領域、操作の重なりを確認。

基準: Web `index.html`, `home-menu.css`, `home-motion.js`, `pregame.css`, `game-hud.js`, `game-hud.css`, `match-ui.css`, `results.js`, `app.js`。Android `scenes/menu.gd`, `match.gd`, `ui/`。

完了条件: 主要画面の配置・操作導線が従来版と対応し、主要画面の比較画像と画面遷移テストが揃う。未実装の後続機能は有効なボタンとして偽装しない。

## 3. 操作性・試合エンジン

**2026-12-06 JST 正式完了（ユーザー指定の節目ゲート達成）。** v0.22.58、ビルド元 `17e71468e786e890267a415a4791fb5f4fd7bbf1`。フル回帰・core9・UI quick・署名v2/v3・Releases公開すべて成功。下記の個別チェックは歴史的な検証項目として保持し、未実施の実機確認や全組合せの検証を合格扱いしない。詳細は[工程3作業記録](docs/STAGE_3_ENGINE.md)。

開始: v0.22.0。[工程3作業記録](docs/STAGE_3_ENGINE.md)。`[engine-only]` の通常pushはエンジン軽量回帰のみ。節目の既存Release条件は変更しない。

- [ ] 3-01 投打タッチ: 押す・移動・離す、利き手、照準補正、ミート/強振のカーソル、入力キャンセルと多重入力防止。
- [ ] 3-02 打撃アシスト・タイミング、振動、投球選択、選手の球種選択UI。
- [ ] 3-03 打球後倍速、自動守備/自動投球、攻守交代、操作の継続性とテンポ。
- [ ] 3-04 全走者の独立状態・個別/複数選択・進塁/帰塁と走塁ミニマップ。現行Web v271以降の仕様を優先する。
- [ ] 3-05 守備シフト・ベースタップ送球、捕球前予約、連続送球、ベースカバー、自ら塁を踏む処理。
- [ ] 3-06 フォース、タッチ、タッチアップ、併殺、挟殺、第三アウト前後の得点判定。
- [ ] 3-07 守備失策、後逸、暴投・捕逸、球の追跡と追加進塁、牽制・盗塁。
- [ ] 3-08 申告敬遠、バント、延長・タイブレーク、ホーム/ビジター、途中セーブ再開、記録と投手責任。
- [ ] 3-09 球審、ABS、リクエスト、判定の保留・覆りと記録整合。専用映像は工程5。
- [ ] 3-10 CPUの選球・配球・学習・守備・走塁・継投、超最強難度と各難易度の再現。
- [ ] 3-11 同じプレーケースで両版のルール・状態・操作結果を回帰検証。

基準: Web `game.js`, `app.js`, `runner-map.js`, `play-review.js`, `abs-review.js`, `LIVE_PLAY_V23.md`, 最新リリース履歴・Webテスト。Android `engine/match_state.gd`, `field_play.gd`, `match_intelligence.gd`, `tactics.gd`, `control_settings.gd`, `scenes/match.gd`, `practice.gd`。

完了条件: 従来版で可能な主要操作が再現され、走者・ボール・アウト・得点・記録が同じ状態から一貫して確定する。操作の実機比較とセーブ回帰を行う。

## 4. 物理演算

**2026-12-06 JST 正式完了（節目自動検証・公開ゲート達成）。** v0.23.0 / versionCode 99、ビルド元 `2c567ff19d3d61bc91684d4fa0e83310b3626aa3`。全球場生成素材・境界データ照合・フル回帰・core9・UI quick・署名v2/v3・Release成功。個別項目は歴史的な検証範囲として保持。全球場個別目視、実機FPS、全物理条件の完全一致は未確認。球場メニュー専用プレビューはスキップ。特殊捕球専用アニメーションは工程5へ引継ぎ。詳細は[工程4作業記録](docs/STAGE_4_PHYSICS.md)。

開始: 2026-12-06 JST。基準公開版 v0.22.58。 [工程4作業記録](docs/STAGE_4_PHYSICS.md)。順序: 4-01/02 → 4-03/04 → 4-05/06 → 4-07 → 4-08。通常はengine-only、節目のみフル回帰・core9・UI quick・APK署名/Release。

- [ ] 4-01 Web版の座標系・単位・時間刻み・投球/打球の数式を照合し、同条件の比較用ケースを用意。
- [ ] 4-02 球速、全球種、回転・変化量、リリースとプレート通過位置。
- [ ] 4-03 ミート精度、タイミング、芯、引っ張り/流し打ち、打球初速・角度・回転・空気抵抗。
- [ ] 4-04 フック/スライス、フェア/ファウル、接触・着地・フェンス通過による判定。
- [ ] 4-05 球場別の形状・距離・高さ、フェンス接触、跳ね返り、特殊球場の形状。
- [ ] 4-06 芝・土・人工芝・雨によるバウンド・減速・停止、風の影響。
- [ ] 4-07 到達可能な打球位置の予測、飛球・ゴロ・ライナー、ジャンプ・ダイブ・フェンス際の捕球判定。
- [ ] 4-08 数値比較と極端条件、フレームレート差、決定的な物理回帰。見た目と実際の判定の一致を確認。

基準: Web `game.js`, 球場定義、v302/303/315/316 等の現行仕様。Android `ball_sim.gd`, `field_play.gd`, `tests/ball_sim_test.gd`。

完了条件: 代表球種・スイング・フェンス・地面・天候の比較ケースを保存し、差の理由と許容範囲を明示できる。物理変更で工程3の判定を壊さない。

## 5. アニメーション・試合演出

開始 2026-12-06 JST、基準公開版 v0.23.0。[工程5作業記録](docs/STAGE_5_MOTION.md)。順序 5-01/02 → 5-03/04 → 5-05/06/07 → 5-08/09 → 節目（候補 v0.24.0）。

- [ ] 5-01 投球4フォーム、左右、セットポジション、リリースの連続性。
- [ ] 5-02 打撃6フォーム、構え・足上げ・踏み込み・両手のグリップ、バント。
- [ ] 5-03 選手別の走り方、足/頭からのスライディング、帰塁。
- [ ] 5-04 捕球、送球、ジャンプ、ダイビング、後逸、好守の動作。
- [ ] 5-05 試合開始・球場紹介・スタメン・選手登場・交代。
- [ ] 5-06 ホームランのカメラ・ガッツポーズ・花火・火柱、三振・LAST・サヨナラ・勝敗演出。
- [ ] 5-07 特殊キャラクターの表情・固有リアクション。
- [ ] 5-08 リプレイ、接戦・ファインプレー・ABS・リクエストの映像、スキップ。
- [ ] 5-09 投打操作と演出の競合防止、スキップ・リプレイで成績が重複しないことを検証。

基準: Web `PITCHING_FORMS_V200.md`, `BATTING_FORMS_V202.md`, `PLAYER_MOTION_V203.md`, `stadium3d.js`, `play-review.js`, `abs-review.js`, 現行リリース履歴。

完了条件: 現行Webの主要演出とフォームを比較画像・動画・回帰テストで確認し、動作とボール・判定がずれない。音の実装は工程7。

## 6. 選手・球団データ

2026-12-06 JST 開始。基準公開版 v0.24.0。正式完了数4/8（50%）維持。[6-01 棚卸し・移行スキーマ](docs/STAGE_6_DATA.md)。旧180選手の照合表を作成済み。登録後の全件数・出典・旧180選手照合は #47602078512 success。6-02開始。既存セーブは変更しない。

- [x] 6-01 Web v323 の登録データ・ID・チーム数・選手数・出典を棚卸しし、変換手順とスキーマを定義。
- [x] 6-02 CPBL・NPB・KBO・APBC・架空球団の登録と実在球団のユニフォーム・ロゴ・球場との関連付け（既存架空6球団維持、新規34球団、専用保存・成績、#47619953096 / #47619953192 自動回帰成功。実機未確認）。
- [x] 6-03 球種・球速・能力・左右・フォーム・守備適性・特性、実測対戦成績と推定値の区別（#47630484174 / #47630484222 / #47633642136 自動回帰成功。実機確認保留、公式戦・キャリア呼出元は8-02/8-04）。
- [x] 6-04 ドリームチーム、カスタムチーム、既存特殊キャラクター球団を登録。実戦・保存回帰 #47646207434、UI #47646207429、節目APK内部検査・署名・公開成功。実機品質は別管理。
- [ ] 6-05 選手/チームエディット、球場エディット、共有コード、既存素材・データの整合。
- [ ] 6-06 全投手からの選択、守備位置の手動指定、控え・編成・プリセットの連携。
- [ ] 6-07 旧Androidの6球団/180選手のセーブ・通算成績を維持するID移行。Webセーブの互換性は別途仕様を照合し、未対応なら明示。
- [ ] 6-08 データ件数・全登録ID・能力・出典・選手重複・試合での表示を検証。

基準: Web `players.js`, `ratings-data.js`, `npb-data.js`, `kbo-data.js`, `apbc-data.js`, `matchup-data.js`, `pitching-expansion-2026.js`, `custom-teams.js`, `dream-teams.js`, `data/`, 各RATING_METHODとROSTER_SOURCES。

完了条件: 基準版の登録球団・選手と対応付けができ、能力・守備・投球・編成が実戦に反映される。実データの欠損を創作値で隠さない。

## 7. サウンド

- [ ] 7-01 既存の打球・捕球・歓声・足音などの素材をイベントに対応付ける。
- [ ] 7-02 球団別・選手別・リーグ別応援歌、得点圏・接戦時の応援。
- [ ] 7-03 既存Kokoro収録音声バンクによるアナウンス、選手名・背番号・交代・試合終了。
- [ ] 7-04 球審ストライク音声、三振専用音楽、ABSによる取り消し。
- [ ] 7-05 モモンガ等の固有リアクションボイス・条件・音声優先順位。
- [ ] 7-06 球場音響・ドーム反響、音声種別の音量、ミュート、一時停止、バックグラウンド時の停止。
- [ ] 7-07 既存収録素材の出典と利用条件、オフライン再生、読み込み・メモリ、実機の音量・重複再生を検証。

基準: Web `audio.js`, `music.js`, `AUDIO_SOURCES.md`, `assets/audio/credits.json`, `assets/audio/dj-pa-v2/`。

完了条件: 基準版の主要サウンドが適切なタイミングで再生され、二重再生・意図しない中断・判定の不整合がない。

## 8. ゲームモード

- [ ] 8-01 通常対戦、打撃練習、投球練習、ブルペンをWeb現行仕様に照合・完成。
- [ ] 8-02 ペナント、大会、プレーオフのWeb現行仕様を移植（既存Android独自方式との差分・セーブ互換を管理）。登録球団の公式戦開始時に安定した試合識別子を調子シードとして渡し、再開・旧補正との重複防止を実戦回帰で確認（6-03基盤利用）。
- [ ] 8-03 ホームラン競争・ホームランフェスティバル。
- [ ] 8-04 選手キャリア・サクセス/育成。キャリア試合の調子シードを6-03基盤に接続し、再開時の再現性を確認。
- [ ] 8-05 オンライン対戦・HR競争・フレンド・公開ルーム・大会・戦績/観戦。既存プロトコルの互換性、遅延・切断・再同期を検証。
- [ ] 8-06 APBC・タイムアタック・サバイバル・ドラフト対決・全球団制覇。
- [ ] 8-07 リアル野球盤・バラエティ野球・紅白戦。その他、従来版に登録されたモード・派生ルールを再確認する。
- [ ] 8-08 球団経営・NIGHTBALL LAB・野球ローグライク（Web v323の既存仕様を優先）。
- [ ] 8-09 記録・実績・トロフィー・全モード保存/再開、年度・履歴の整合。
- [ ] 8-10 全モードの回帰・実機・パフォーマンス検証。完成基準をユーザーと照合する。

基準: Web `index.html`, `app.js`, `pennant.js`, `career*.js`, `derby.js`, `festival*.js`, `online*.js`, `franchise.js`, `nightball-lab.js`, `expedition.js` など、各モードの現行コード・テスト。

完了条件: 基準版に存在するモードが実際にプレイでき、各モードのセーブ・記録・ルール・既存機能が整合する。単なるメニュー追加を完了としない。

## 進捗履歴

| 日付 | 工程/ID | 変更 | 検証・残件 |
|---|---|---|---|
| 2026-12-04 | 計画 | ユーザー指定の1〜8順を正式化。v0.17.0以降の独自モード追加を保留 | v0.17.0ビルド成功確認。Web/Android同一条件の比較と実機確認は未実施。次は1-01 |

| 2026-12-04 | 1-01 | [ソース寸法・素材SHA・球場・描画差の比較](docs/STAGE_1_01_VISUAL_BASELINE.md)、固定9ケースと両エンジンの描画CIを追加 | ゲームコード・バージョン変更なし。CI画像と計測値の確認が残る。次は1-01の結果確認 |

| 2026-12-04 | 1-01〜1-10 | v0.18.0として通常選手・顔・装備、43球場、13特殊モデルの生成基盤、観客・天候・専用球場、比較テストを一括実装 | [実装内容・制約](docs/STAGE_1_GRAPHICS.md)。実際の生成・ビルド・比較結果確認が残る。工程2は未着手 |

| 2026-12-04 | 1-01 / 1-05 / 1-06 / 1-10 | v0.18.1: 9組の比較画像を確認。InstancedMeshのinstanceColorを頂点色に焼き込み、実GLBのCOLOR_0を検査。照明・地面・影を調整、比較にRGB測定を追加 | v0.18.0比較・APK成功。v0.18.1の再比較・APK・実機は未検証 |

| 2026-12-05 | 3-05 | v0.22.1: Web runner-map.jsのダイヤ配置に沿った直接塁タップで捕球前送球予約。既存のフォース判定のみ対応 | 軽量CI成功 #47456505909。非フォース送球・連続送球・手動守備位置・個別走者は残件 |

| 2026-12-05 | 3-05 | v0.22.2: Web game.js準拠の併殺・外野前進、状況による選択制限と配置補正 | CI成功 #47457761261。個別位置編集・球場壁制約・連続送球は残件 |

| 2026-12-05 | 3-04 | v0.22.3: 既存走者の速度別固定刻み進捗、3D表示とWeb配置の表示専用ミニマップを共有 | CI成功 #47459240870。個別指示、進塁確定、得点/アウト連携は未実装 |

| 2026-12-05 | 3-04 | v0.22.4: 手動走塁中の打者走者タップ選択と隣接塁スワイプ指示。既存run_limit/帰塁判定に接続 | CI未確認。既存走者への個別/複数指示、本塁指示、得点確定連携は残件 |

| 2026-12-05 | 3-04 | v0.22.5: 既存走者の個別指示、複数選択表示、走者間隔制限、本塁到達と安打時の明示進塁確定 | CI未確認。複数一括指示、打者の本塁到達、アウト/タッチ判定の統合は残件 |

| 2026-12-05 | 3-04/06 | v0.22.6: 選択走者一括進塁/帰塁、先行走者の帰塁時の間隔制御、手動走塁フォース判定の位置比較 | CI未確認。打者本塁・非フォースタッチ・連続送球の拡張は残件 |

| 2026-12-05 | 3-04/06 | v0.22.7: 打者の本塁指示と到達時HR記録、送球中の走塁指示、一塁到達位置によるフォース判定、二塁から一塁への送球予約 | CI未確認。非フォースタッチ・任意連続送球・第三アウト時系列は残件 |

| 2026-12-05 | 3-06 | v0.22.8: 非フォースの進塁先への送球と塁付近のタッチ、第三アウト前の本塁到達時刻を得点へ反映 | CI未確認。任意連続送球、挟殺、詳細記録は残件 |

| 2026-12-05 | 3-05/06 | v0.22.9: 有効な後続フォース塁への予約、短時間の走者追跡タッチ、複数フォースアウトの一括確定 | CI未確認。非フォース連続送球・挟殺の往復操作・詳細記録は残件 |

| 2026-12-05 | 3-05/06 | v0.22.10: 非フォース走者の隣接塁への往復送球予約（最大4回）、走者ID保持と帰塁/進塁、送球経路・アウト情報の投球ログ | CI未確認。任意の別走者への非フォース送球、複数タグアウトと全経路の記録は残件 |

| 2026-12-05 | 3-05/06 | v0.22.11: 投球前の個別野手位置調整、守備シフト切替時リセット、対象別アウト時刻の重複防止とログ保存 | CI未確認。別走者への挟殺送球、複数タグアウトの確定、全アウト/得点時系列統合、球場別壁制約は残件 |

| 2026-12-05 | 3-05/06 | v0.22.12: 非フォース別走者への送球、複数タグ確定、第三アウト時刻で得点締切、球場表示壁の守備位置制限 | CI未確認。混合アウトと全走者の進塁・記録統合、実機確認は残件 |

| 2026-12-05 | 3-06/07 | v0.22.13: タグ→後続フォース送球、順序付きアウトと走者確定・投手アウト記録、暴投捕逸のボール時進塁処理基盤 | CI未確認。混合全経路、発生条件、失策・後逸、詳細成績と実機確認は残件 |

| 2026-12-05 | 3-07 | v0.22.14: 守備能力と打球速度に基づくゴロ後逸、転がるボールの再捕球、既存送球処理への復帰、失策候補と記録 | CI未確認。送球失策・暴投捕逸の実プレー接続、詳細失策判定と実機確認は残件 |

| 2026-12-05 | 3-07 | v0.22.15: 低守備能力の長距離悪送球と再回収、ボール時の暴投捕逸分類・進塁、複数塁失策とログ | CI未確認。四球/盗塁/三振との統合、ファウル領域回収、捕手追跡演出、詳細成績は残件 |

| 2026-12-05 | 3-07 | v0.22.16: ファウル領域の悪送球回収、低守備能力の落球、四球時暴投捕逸・盗塁重複防止、選手別守備ログ集計基盤 | CI未確認。捕手回収演出、振り逃げ、個人成績表示/永続累積、詳細判定は残件 |

| 2026-12-05 | 3-07 | v0.22.17: 捕手回収動作、限定的振り逃げと三振記録維持、守備成績の試合内累積保存と選手詳細表示 | CI未確認。振り逃げ手動操作・全経路、選手ID確認、複数試合累積、実機確認が残るため3-07未完了 |

| 2026-12-05 | 3-07/08 | v0.22.18: 振り逃げの走塁/送球入力、試合アーカイブの守備成績と旧履歴集計、野手プロフィールからID解決 | CI未確認。投手/野手失策ID名前空間、集計表示、全ケースと実機確認は残件。3-07は検証待ち、3-08移行準備 |

| 2026-12-05 | 3-07/08 | v0.22.19: 投手/野手失策分離、曖昧な旧記録の別枠保存、申告敬遠の無投球四球処理基盤 | エンジン軽量CI #47526099517 success、UI skipped。v0.22.19完了。3-07は主要機能実装済み・実機/UI/詳細ケース残件。3-08敬遠UI/保存上限・バント・延長等は残件 |

| 2026-12-05 | 区切り | v0.22.19のエンジン軽量CI成功確認・台帳のみ更新 | 新バージョン未着手。スピードモード、実機未確認リスト、節目APK/Releases運用を維持 |

| 2026-12-05 | 3-08 | v0.22.20: 申告敬遠ボタン・無投球PA保存検証、無死二塁タイブレーク選択、先攻後攻設定と保存、犠打判定ガード | UI軽量CI #47527163382 success、エンジン #47527163431 skipped、同一tree検証コミット1b6e609の起動未確認。投手責任・バント詳細は次版 |

| 2026-12-05 | 3-08 | v0.22.21: 走者別責任投手、失点/暫定自責点と旧記録不明区分、タイブレーク走者非自責、犠打判定ガード・保存 | CI未確認。自責点の仮想イニング再構成・失策/捕逸詳細例外、バント操作、アーカイブ累積と実機検証は残件。3-08未完了 |

| 2026-12-05 | 3-08/09 | v0.22.22: 捕逸進塁の暫定自責点不明区分・後続HRでの解消、単独フォース交代走者の責任継承、自責点アーカイブ累積、手動犠打到達判定・2ストライク表示 | CI未確認。全仮想イニング再構成、複合フォース等、累積画面表示・実機/UIは残件。3-08未完了、3-09移行準備 |

| 2026-12-05 | 3-09 | v0.22.23: ABS幾何判定、境界球審判定、ユーザーチャレンジ2回・成功維持、確定前保留/訂正、結果パネル、確定後保存 | v0.22.22 CI #47527680970 success。v0.22.23 CI #47527848812 success。CPUチャレンジ・盗塁/暴投等複合判定・専用映像・実機/UI残件。3-08未完了維持 |

| 2026-12-05 | 3-09 | v0.22.24: Web v323の5球審傾向を参考にした設定、CPU判定、2Dゾーン/通過球、履歴保存、見逃し判定確定後に盗塁/暴投処理、退出時確定ガード | UI軽量CI #47528481627 success、エンジン #47528481589 skipped。Webの3Dカメラ演出は工程5、判定保留そのもののクラッシュ復元、塁上セーフ/アウトリクエスト、複合プレー詳細テスト・実機は残件。3-09未完了 |

| 2026-12-05 | 3-09/10 | v0.22.25: 見逃しABS保留/訂正の保存復元、盗塁乱数保持、塁上リクエスト回数/履歴・CPU盗塁判定、回帰追加 | エンジン軽量CI #47529183561 success。ユーザー塁上リクエストUI、打球フォース/タッグ、保留中の複合回収・厳密な復元検証は残件。3-09未完了、3-10移行準備 |

| 2026-12-05 | 3-09/10 | v0.22.26: ユーザー塁上リクエストパネル、盗塁/限定単独フォースの代替状態保存・一回確定、乱数の保持、復元テスト | エンジン軽量CI #47529910406 success。複合タッグ/リレー/犠打・詳細画面と実機検証は残件。3-09完了保留、3-10移行準備 |

| 2026-12-05 | 3-09/10 | v0.22.27: 最終タッグ/リレーの合法な代替状態のみレビュー、犠打連携、5段階CPU難易度と選球/照準/タイミング/制球差 | エンジン軽量CI #47531394334 success。全複合経路・UI/実機は残件、3-09完了保留。3-10基本着手 |

| 2026-12-05 | 3-10 | v0.22.28: 直近24球の打者別球種学習・弱点配球、状況別守備、CPU盗塁、走者速度別進塁・送球受け手、疲労/失点/相性継投 | エンジン軽量CI #47532448495 success。コース別学習・中継最適化・全モード/難易度比較・実機は残件。3-09残件維持 |

| 2026-12-05 | 3-10 | v0.22.29: 9分割コース/カウント/球種の学習、弱点コース配球、フォース送球候補、走者速度別追加進塁、終盤CPU代打/代走/守備交代、5段階同一seed打撃比較 | エンジン軽量CI #47533122550 success。全試合対戦シミュレーション・個別帰塁・中継ルート詳細・UI/実機は残件 |

| 2026-12-05 | 3-10/11 | v0.22.30: 走者別合法進塁・帰塁判断関数、追加フォース中継候補、5難度×4試合の簡易ルールシミュレーション、交代/再入場/保存テスト | エンジン軽量CI #47534561870 success、20/20試合完走、1477球。帰塁の実プレー接続、物理付き対戦・Web同一ケース比較・UI/実機は残件。3-10完了保留、3-11準備 |

| 2026-12-05 | 3-10/11 | v0.22.31: CPU非強制走者の帰塁接続、四球→2ラン→三振3個のAndroid基準ケース、Web比較台帳と節目ゲート | CI未確認。Web同一ケース実行、物理比較・3-08/09残件、実機検証は未完。3-10機能実装と簡易試合検証済み、正式完了は比較待ち |

| 2026-12-06 | 3-08/11 | v0.22.32: Web/Android実測JSON比較CI、複合フォース責任継承、得点時点の仮想アウト数 | v0.22.31 CI #47535463465 success。v0.22.32 CI #47536373976 success、初回2点/14球/裏/0アウト一致。仮想進塁全再構成・複数責任入替・累積画面・他比較・実機残件 |

| 2026-12-06 | 3-08/11 | v0.22.33: 満塁HR/併殺/犠打/サヨナラの実エンジン比較追加、失策進塁の不明区分、通算自責点/ERA表示 | CI未確認。仮想イニング完全再構成・複合責任・実機/UIは残件。3-08完了保留 |

| 2026-12-06 | 3-08/11 | v0.22.34: 得点済み不明走者の後続安打再構成/保存、複数フォース責任割当、球速/打球飛距離の診断比較 | v0.22.33 #47537297131 success、5/5一致。新CI未確認。仮想進塁全経路・責任入替詳細、3-09複合判定/UI、物理差調整残件 |

| 2026-12-06 | 3-08/09/11 | v0.22.35: 3投手責任・仮想回終了・ABS/盗塁連続レビュー復元回帰、走者進塁比較、12/22/32/42度物理診断、完了ゲート | v0.22.34 #47538497687 success、5/5一致、球速一致、32度飛距離Web109.19m/Android123.86m。新CI未確認、実操作/守備物理・公式記録詳細残件 |

| 2026-12-06 | 3-08/09/11 | v0.22.36: v323空中打球力学移植、球速0.5km/h・飛距離max(2m,3%)ゲート、照準逆変換・レビュー辞退回帰 | v0.22.35 #47539094002 success、6/6一致。新CI未確認。実操作・守備時間実測・仮想イニング全経路残件 |

| 2026-12-06 | 3-11 | v0.22.37: v0.22.36照準テスト変数重複修正、v323乾燥標準地面の反発・減速・スピン減衰移植、バウンド/ロール比較 | v0.22.36 #47540012795 failure（構文エラー、飛距離未計測）。新CI未確認。捕球/送球/走塁時間・Web入力・3-08/09詳細は残件 |

| 2026-12-06 | 3-11 | v0.22.38: 走者到達/20m送球時間診断、Androidタッチ押下/ドラッグ/複数指/無効化回帰、節目ゲート更新 | v0.22.37 #47541260883 success、6/6ルール・9/9物理、飛距離最大0.000491m。新CI未確認。捕球実測、Web入力、3-08/09詳細残件 |

| 2026-12-06 | 3-08/09/11 | v0.22.39: 振逃げ暴投/捕逸責任差、連続フォース/タグレビュー復元回帰、固定接近捕球・正規化照準診断 | v0.22.38 #47542183340 success、走塁差+0.220/-0.274秒、送球+0.050秒。新CI未確認、実入力/守備全経路・仮想回詳細残件 |

| 2026-12-06 | 3-08/09/11 | v0.22.40: 複合回帰変数重複修正、移動のみの時間比較条件統一・0.02秒ゲート、複合判定辞退/二重確定回帰 | v0.22.39 #47543392903 failure（relay_safe重複宣言、捕球/照準未測定）。新CI未確認。実ブラウザ入力・実プレー複合・完全仮想回残件、節目公開保留 |

| 2026-12-06 | 3-08/09/11 | v0.22.41: Chromium実DOMでWeb版の既存pointer handlerを分離実行、仮想得点の継投後再分類回帰 | v0.22.40 #47544296892 success、20/20比較。新CI未確認。実ブラウザ全画面/実機、仮想回全経路、複合実プレー検証残件。節目公開保留 |

| 2026-12-06 | 3-08/09/11 | v0.22.42: 実走者のクリーン安打時仮想進塁差再計算、仮想三死時の追跡済み不明得点確定、複合レビューのセーフ側到達補正、継投テストの打席境界修正 | v0.22.41 #47545492161 failure（2ボール中の継投禁止、Chromium未到達）。新CI未確認。公式記録全経路・複合実プレー検証・公開ゲート残件 |

| 2026-12-06 | 3-08/09/11 | v0.22.43: 仮想走者の犠打/犠飛・四球強制進塁、救援投手個別の仮想アウト差の保存、回帰追加 | v0.22.42 #47546724135 success、Chromium pointer PASS。新CI未確認。公式記録全例外・複合実プレー検証・節目公開残件 |

| 2026-12-06 | 3-08/09/11 | v0.22.44: 仮想得点の後続安打/犠打進塁を責任投手別仮想アウトで判定、実Matchシーンの複合リクエストパネル/受入回帰 | v0.22.43 #47547664503 success、先発0/救援1回帰合格。新CI未確認。独立仮想塁配置全経路・実物理プレー・節目公開残件 |

| 2026-12-06 | 3-08/09/11 | v0.22.45: 投手別仮想塁ビュー・強制進塁の個別判定・復元回帰 | v0.22.44 #47548567164 success（Matchシーン複合判定合格）。新CI未確認。独立イベント再生・物理付き複合プレー・公開残件 |

| 2026-12-06 | 3-08/09/11 | v0.22.46: 投手別仮想アウト付き安打/犠打イベント履歴、独立再生関数、保存復元回帰 | v0.22.45 #47549489471 success。新CI未確認。全イベント再生の得点確定接続・物理付き複合プレー未完、公開保留 |

| 2026-12-06 | 3-08/09/11 | v0.22.47: 仮想イベント再生を保留得点の自責点確定へ接続、失策イベント・投手別強制進塁マスク、旧保存アンカー互換 | v0.22.46 #47550408305 success。新CI未確認。全走者/全イベント完全再生・物理付き複合プレー残件、公開保留 |

| 2026-12-06 | 3-08/09/11 | v0.22.48: 暴投/捕逸イベント・投手別暴投進塁マスク、複合アウト履歴、保存回帰 | v0.22.47 #47551235364 success。新CI未確認。全走者の独立再生・物理付き複合レビュー未完、公開保留 |

| 2026-12-06 | 3-08/09/11 | v0.22.49: 全登板投手の仮想塁ビュー取得、実送球/走塁更新の回帰追加 | v0.22.48 #47551594289 success。新CI未確認。全走者独立再生・物理から複合訂正までの一貫検証未完、公開保留 |

| 2026-12-06 | 3-08/09 | v0.22.50: 塁上走者の安打時仮想進塁をイベント再生に接続、投手別仮想三死確定、実送球2連続フォース回帰 | v0.22.49 #47552193835 success。新CI未確認。タッチ/判定訂正までの一貫検証・全イベント全走者再生は未完、公開保留 |

今後、各作業の終了時に履歴を追記し、上部の再開位置・全体進捗・チェックリストを更新する。テスト結果やユーザーからの修正指摘は、次の作業で参照できるようIDと関連付けて記録する。


### 6-04 節目候補 v0.24.1
基準 712c8a5、#47646207434 / #47646207429 success。追加球団実戦・旧保存ハッシュ回帰合格。APK内部素材検査を公開ゲートに追加。公開成功時のみ6-04チェックと工程6の4/8進捗を更新する。台帳進捗は実装項目・自動検証の消化率であり、実機の見た目・操作感とは別管理。実機報告の文字欠け・紹介バナー重なり、UI密度・質感・操作感のWeb差分は未修正・要確認（指定のキャラクター配置・バックスクリーンは変更しない）。

6-04 節目再検証: #47647973011 は全回帰・プレビュー・APK生成・署名v2/v3成功、球団ロゴ .remap 検査失敗。#47647973109 公開停止。Godot .import / .remap の両形式から実際の変換先を追跡する検査へ修正。失敗APK未保存のため欠落か形式差かは再生成ログで判定する。v0.24.1 未公開のまま再実行、正式完了は保留。

### Q-B05 first implementation (2026-12-06)
Web v323 game.js 2214–2262: phaseTime/duration−1; human casual/standard/pro .22/.185/.16 × .93 = .2046/.17205/.1488; CPU .24/.21/.18 (ordinary fallback). Native prior ordinary swing z window +1.05 to +2.0 m / −1.05 m and fixed .17205 output window. Normal match now passes difficulty to progress-window swing, uses actual pitch target and signed progress for output/feedback, updates timing cue. Slow speed remains clock scaling, not widened window. CPU scheduling, dynamic CPU skill/form modifiers, exact aim ellipse (Q-B03), practice legacy and bunt remain separate pending. Imported fixture advances clock to plate rather than teleport only. Boundary tests cover all difficulties, CPU/human, early/late and release distances. Initial CI: engine #47656932877 failed on the stale live-pitch fixture; roster #47656932904 succeeded. Follow-up below. Real-device acceptance not claimed; stage6 frozen.

### Q-B03/Q-B04・Q-B05追補 (2026-12-06)

先行7db56a8の [engine #47656932877](https://github.com/tacurry0/bbg/actions/runs/47656932877) はfailure、[roster #47656932904](https://github.com/tacurry0/bbg/actions/runs/47656932904) はsuccessと確認。失敗したengine_input_quickの時計未更新fixtureを実投球進行へ修正。通常打撃の照準範囲、能力別楕円判定、描画半径をWeb v323へ合わせた。スイングボタンは従来からpress発火であり、その仕様を維持してtouch/mouse/keyboard・キャンセル・二本指を実イベントで検証。Q-B05は表示リング/色と振動を進行度窓へ統一し、バントは従来窓へ戻した。

ローカルGodot 4.7.2に加え、実装 `4f51d59` の [engine #47657871826](https://github.com/tacurry0/bbg/actions/runs/47657871826) がsuccess。CIのGodot 4.6でも軽量回帰・入力182チェック・ルール6件・既存Web物理比較・Web DOM 26スナップショットが成功。[roster #47657871808](https://github.com/tacurry0/bbg/actions/runs/47657871808) もsuccess、登録球団実戦と旧保存保護を確認。詳細・限界・実機未確認は [Q_BATTING_INPUT.md](docs/Q_BATTING_INPUT.md) に記録。Q-B01/Q-B02と端末タッチ距離・CPU動的補正は残る。工程6-05以降を再開しない。

### Q-B01/Q-B02・入力補正・CPU・練習/バント（2026-12-06）

実装候補 v0.24.2（versionCode 102）。Web v323のカメラ・投球描画・ガイドと照準逆変換、DPIベースのタッチ補正、CPU予定進行度と時間窓、通常練習の打撃接触・バントの初期条件を修正。既存の保存/球団・指定されたキャラクター見切れとバックスクリーンを維持する。Webの6段階CPU選択/個別難易度とAndroidの5段階を同一仕様とみなさず、暫定対応を明記した。バントのWeb 90/5/5結果割当は未移植、Nativeの実守備判定を維持。実機受入は未確認。今回からPro禁止・超高固定を最重要引き継ぎ条件とする。フル回帰、描画比較、署名、APK内素材検査、追加エンジンCIの成功時のみReleases公開。
