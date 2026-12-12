# BBG v383 公開版の受け入れ記録

更新日: 2026-12-12。実公開 URL は https://tacurry0.github.io/bbg/ 。

## 公開済みコミット

PR #107 の squash merge は `22797bb069ee9fd9f7dd024bd5a46e3658a14cde`。Deploy run `48984615269` / job `150665109584` は全 step 成功。実 checkout SHA、公開通知の v383、DJ 1,951 選手 / 39 banks、Pages artifact `16621136946` と成功した Pages 配信を実ログで確認した。

## 既存の実公開検証と初回失敗

`source/NIGHTBALL-v56/work/public-release-v383-verified/verify-report.json` の fresh-v383 は **20 項目 PASS**。実公開 HTML/JS の v383、最新のお知らせ、通常試合の1回制・ホーム側・フル紹介の明示スキップ・球種ボタン・4 HUD・3D 描画・ポーズ・ホーム帰還・例外0件を確認している。最終 snapshot の controller と active worker はともに `activated`、v383 cache は184件で index.html を含む。この実状態は後述する古い待機 helper の問題から独立して保存されている。

同じ初回 verify の updated-old-profile は **0 項目、FAIL**。オフライン最初の `goto` が `ERR_INTERNET_DISCONNECTED` で失敗した。元のレポート、失敗した `profiles/old-v382`、閉鎖済み `profiles/old-v382-preverify-backup` は保持する。

実際の旧版 prepare は v382 のアプリ・お知らせ・設定を公開サイト上で操作し、v382 cache に187件と旧 index.html を保存していた。しかし prepared snapshot は **controller=null / active=null / installing** のままだった。worker 待機 action は6 msで成功扱いとなり、約200 ms後にブラウザーを閉じていた。閉鎖済み backup の ScriptCache は index のみ72 bytes。別コピーで CDP の登録一覧が空であることを確認した。

原因は検証 fixture の `waitForFunction(async ...)` である。この環境の Playwright は返された Promise 自体を truthy と判定し、解決値が false でも再 poll しない。旧 worker の install 完了を立証しないまま prepare が成功扱いになった。旧公開版のオフライン機能が壊れた証拠として扱わない。

他の prepare 2件は、最初のネットワーク接続または証明書検証で失敗しており、代用できる有効な旧 worker プロフィールはなかった。

## 限定した fixture 修正

- `tests/public-release-v383.mjs`: Node 側で毎回 `await page.evaluate(async ...)` の実 boolean を確認し、同じ180秒の上限内で再 poll。controller/active の activated と v383 cached HTML を明示的に assert する。最終修正では installing/waiting がなく、他版の `nightball-v数字-` アプリキャッシュがないことも要求する。独立したモデルキャッシュの再生成はアプリ版の条件に含めない。
- `verify-retained` を追加。原本を複製し、実公開 origin の静的 icon.svg から旧 cache HTML と設定を読み取った後、通常オンライン navigation で公開 v383 を起動する。試合 UI と設定維持を確認し、worker の実 activation 後にプロセスを完全に閉じ、同じ作業コピーをオフラインで新規起動する。
- 実公開経路では応答置換・アプリ版注入・storage/game state 書き込みを行わない。証明書は通常の CA 検証済み公開接続から得た SPKI pin を使用し、origin は実公開 URL のまま。
- `tests/pwa-upgrade-browser-v383.mjs`: 同型の waiting worker / 全 FILES cache の2箇所を実 boolean pollへ修正。120秒上限を維持し、waiting の実 `installed` 状態、宣言数・存在数・欠落一覧をレポートへ保存する。以前の保存移行・実オフライン reload の別 assert は維持した。

元の公開初回 FAIL と local PWA の旧証拠を保持し、新しい結果は別の report/log へ出力する。

## 実公開の再確認結果

`verify-retained` は **exit 0、オンライン25項目＋別プロセスのオフライン14項目＝39項目 PASS**。通常オンライン navigation 前に、実公開 origin から保存された v382 index.html（38,564 bytes、旧 app.js / release-notes.js 参照）を読み取り、5設定の実保持を確認した。続く公開383の通常試合は実 `webgl-3d` で1回制・ホーム側・フル紹介の明示スキップ・球種ボタン・4 HUD・ポーズ・ホーム帰還を通過した。

ブラウザープロセスを完全に閉じた後、同じ作業コピーを offline=true で新規起動。公開 URL の HTML は HTTP 200 / `fromServiceWorker=true` で返り、実 v383 の初期化・最新お知らせ・5設定維持を確認した。両セッションとも未捕捉例外0件、オンラインでの重要 HTML/JS/CSS 配信失敗0件。

保存された final-online は controller/active とも activated、waiting/installingなし、v383アプリcache207件のみ。final-offline は同じ worker 状態、v383アプリcache226件と再生成されたモデルcache1件で、旧v382アプリcacheは存在しない。5設定は `hudScale=110 / controlsScale=95 / sound=false / stadiumDJ=false / tts=false` のまま。元 backup の全ファイル内容manifestは実行前後で一致した。

公開39項目の実行終了後、レビューにより helper の installing/waiting・他版cache条件と最終assertを追加した。**この追加assertを39項目へ遡及加算していない。** 実際に保存された final-online / final-offline の2 snapshotに対する独立した読み取りassertがPASSし、追加条件を満たすことを確認している。新しいsourceでは次回cold-offline最終時にも直接assertする。完全な実公開フローの再実行はこの後行っていない。

実公開結果は `work/public-release-retained-v383.json`、詳細は `source/NIGHTBALL-v56/work/public-release-v383-verified/verify-retained-report.json` と `retained-final-worker-assertions.json`、実ログは `source/NIGHTBALL-v56/work/public-retained-v383.log` に保存。

## local PWA 再確認結果

修正前の `waitForFunction(async...)` 2箇所は waiting worker と全FILES cacheについて弱い証拠だった。他の実383起動・保存移行・offline reloadの別assertは保持し、実公開検証の終了後に修正済み全フローを直列実行した。

修正後は **exit 0、15項目 PASS**（Chromium 140.0.7339.0）。観測値は新 worker `waiting.state=installed`、旧 worker `active.state=activated`。v383 offline cacheは **宣言276 / 存在276 / 欠落0** だった。保存したチーム・ユニフォーム・プリセット・登録選手・ドリーム構成・IndexedDB楽曲・旧設定を保持し、旧試合のイニング/得点/チームで再開できた。実オフラインv383起動、9つの回数設定、最新のお知らせ、例外0件も確認。新規起動時の音声/archive先読みは0だった。

実レポートは `source/NIGHTBALL-v56/work/pwa-upgrade-observed-v383/report.json`、実ログは同 `work/pwa-upgrade-observed-v383.log`。結果確定後に記録だけ更新し、確認したfixture sourceは変更していない。

## 検証範囲の区別

### 厳密なPWA待機をCIでも再確認

[PR #108 / run 48986491828 / job 150671062947](https://github.com/tacurry0/bbg/actions/runs/48986491828/job/150671062947) は **SUCCESS、15項目PASS**。実test merge `dbe07dd49688b8b0112aced5aa7aea79a6c13eb7`、Chromium141.0.7390.37で実行し、[artifact 16621851999](https://github.com/tacurry0/bbg/actions/runs/48986491828/artifacts/16621851999) の観測値を独立に照合した。新waitingはinstalled、旧activeはactivated、v383の宣言276/存在276/欠落0、errors=[]。新規起動時のaudio=[]、archive=falseも確認した。

### 公開profileとlocal更新経路を混同しない

実公開で **「install 済み v382 worker → オフライン旧版起動 → 更新バナー → v383」** を通したとは報告しない。元 prepare がその条件を満たしておらず、旧アプリや worker を人工的に作り直していない。今回追加する実公開確認は、実 v382 で作成したプロフィールの通常オンライン移行・設定保持・公開試合 UI・実 v383 worker での冷間オフライン起動である。local PWA の明示的な旧 worker 更新試験とは別の証拠として扱う。
