# NIGHTBALL 2.0 — Android (Godot)

独立した Godot 4.6 / GDScript プロジェクト。WebView、JavaScript、ブラウザ版ランタイムに依存しません。既存の source/NIGHTBALL-v56 は変更しません。Android専用ブランチ android-godot で開発します。

## 0.2.0-dev / MATCH CORE

- メニューから対CPU戦（3・5・9回、延長最大3回）と打撃練習を選択。
- 対CPU戦はプレイヤーが先攻、裏は投球を担当。CPUはカウントを考慮して投球し、飛来した球を推定して打つ／見逃す。
- 6球種（直球、スライダー、フォーク、カーブ、チェンジアップ、カット）、120 Hz独自物理、打球速度・角度・飛距離、着地、反射、転がり。
- 自動守備は球の落下を予測して追球し、捕球・地上回収・送球・走者到達時間からアウトと安打を判定。走者は塁を進み、得点とスコアに反映。
- ボール、ストライク、ファウル、三振、四球、押し出し、安打、本塁打、打順、3アウト交代、サヨナラ、延長・引き分け。
- 試合中は1球の処理が確定するたびに user:// に自動保存。メニューから再開できる。書き込み中断対策のバックアップあり。途中の投球は再開時にやり直し。
- 画面下のタッチパッドとスイングボタン、打撃／投球視点切り替え、守備・走塁モデル、追尾カメラ、振動。

## 起動・操作

Godot 4.6で project.godot をインポートし、F5で起動。PCはマウスで狙い、Enterで投球、Spaceでスイング。Androidは画面下で狙い、NEXT PITCH / PITCH / SWING をタップ。守備時は球種と投球コースを選ぶ。

## 設計

- engine/ball_sim.gd: SI単位の球・打球物理。描画から独立。
- engine/match_state.gd: 試合ルール、スコア、打順、スナップショット。
- engine/field_play.gd: 野手の追球、捕球、送球と走者時間の比較。
- engine/match_save.gd: バージョン付き保存と破損時復旧。
- scenes/: Godotネイティブのメニュー、3D練習、対CPU試合。
- ui/: タッチ入力用ミート／コースパッド。

## テスト（APKビルドとは独立）

    godot --headless --path android-godot --editor --import --quit
    godot --headless --path android-godot --script res://tests/ball_sim_test.gd
    godot --headless --path android-godot --script res://tests/match_state_test.gd
    godot --headless --path android-godot --script res://tests/scene_smoke_test.gd

これらのテストはGodotを使って別途実行する必要がある。APKビルドはGPT Work等の環境で実施する方針。

## 制約と次の実装

球場、ユニフォーム、選手は手続き生成の仮モデル。ルールと物理はプロトタイプで、打撃接触はカーソルとタイミングによる近似。守備は自動、走塁は安打に応じた自動進塁。タッチアップ、盗塁、牽制、併殺、挟殺、失策の実プレー発生、捕手、投手交代、疲労、骨格・IK、正式なチーム・能力・音声はまだ未実装。物理係数の較正、スマホ実機での描画・操作・発熱の確認は今後必要。

次に優先するのは、バットとボールの接触・骨格モーション、捕球と送球の詳細化、走塁指示、球団・選手データ移行。試合基盤が安定してから、キャリア・ペナント・球団経営・ローグライク・LAB・オンライン等を移植する。現行Web版のセーブは直接読めないため、将来バージョン付きの交換形式を定義する。
