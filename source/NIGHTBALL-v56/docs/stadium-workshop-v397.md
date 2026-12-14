# 球場エディタ v397

エディット → 球場エディタ → 完成例「港のボールパーク」から、右翼テラス、チーム色の順に選択。外観のみの別案、固定箇所の保持、同じ球での打球比較、通常のセーブに触れない1打席試遊に対応します。保存と対戦球場の選択は別操作です。

旧共有コードは読み込めます。新形式の自作球場でオンライン対戦する場合は双方のアプリを対応版に更新してください。画像・音源本体はオンライン対戦に送られません。別端末へ移す素材は、権利を確認して球場エディタから素材付きファイルを書き出してください。

## ローカル検証

このファイルの親の親、`source/NIGHTBALL-v56/` で実行します。ブラウザ用テストは Playwright と Chromium がある環境で実行します。必要に応じて `CHROMIUM_PATH` に Chromium 実行ファイルを指定します。

```sh
node tests/stadium-layout-ultra.cjs
node tests/stadium-workshop-trials-v397.cjs
node tests/stadium-data-v397.cjs
node tests/stadium-branding-ultra.cjs
node tests/release-notes.cjs
node tests/pwa-update.cjs
node tests/browser/stadium-data-browser-v397.cjs
node tests/browser/stadium-branding-browser-v397.cjs
```

Chromiumのモバイル相当ビューポートで、球場作成、旧設定67項目、共有と再接続（ローカルのテスト用通信）、保存・再読込、1打席、オフラインを検証しました。スマートフォン実機、初見ユーザーでの30秒目標、公開ネットワークの対戦挙動は未検証です。共有クラウド環境では別案の画像生成で待ち時間が生じる場合があり、再入場の中央値は旧版より長い結果でした。
