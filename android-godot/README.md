# NIGHTBALL 2.0 — Android (Godot)

独立した Godot 4.6 / GDScript プロジェクト。WebView、JavaScript、ブラウザ版ランタイムに依存しません。既存の source/NIGHTBALL-v56 は変更しません。

## 開発ビルド 0.1.0-dev

縦画面の3D打撃練習。3球種、重力・抗力・回転由来の変化、120 Hzの物理演算、ミートカーソル、強振、飛距離、フェンス・着地・転がり、追尾カメラ、振動、練習統計を実装。球場と選手は仮の手続き生成モデルです。物理係数は今後実測に合わせて調整します。守備・走塁・正式な試合判定・既存選手データ・音声は未実装です。

## 起動

Godot 4.6で project.godot をインポートし、F6ではなくF5で起動します。PCではマウスで狙い、Enterで投球、Spaceでスイング。Androidでは画面下のパッドをドラッグし、NEXT PITCH / SWINGをタップします。

## Android書き出し

Godotの同一バージョンのExport Templates、OpenJDK 17、Android SDKを導入し、Editor Settings > Export > Android でパスを指定します。Project > ExportでAndroidプリセットを追加し、arm64-v8aを選択、パッケージ名は com.nightball.android.dev、画面は縦向き。デバッグAPKを出力して端末で確認します。公開署名鍵はリポジトリに入れないこと。

## 検証

    godot --headless --path android-godot --editor --import --quit
    godot --headless --path android-godot --script res://tests/ball_sim_test.gd
    godot --headless --path android-godot --quit-after 120

初期段階ではエンジンテストと起動確認を必須とします。APKや実機での描画・タッチ操作・発熱は別途検証が必要です。

## 次の開発段階

1. Android実機への初回インストール、操作・描画・物理係数の調整。
2. 独立した試合状態、カウント、守備・走塁、得点、9回制、判定とリプレイ。
3. 選手骨格、IK、投球リリース、バット接触判定、グラブ捕球、モーション同期。
4. 既存の球団・選手・GLB・音声を権利と形式を確認して移行。
5. ペナント、キャリア、球団経営、ローグライク、LAB、オンラインの順に移植。

現行Web版のセーブは直接読めないため、将来バージョン付きの交換形式を定義します。
