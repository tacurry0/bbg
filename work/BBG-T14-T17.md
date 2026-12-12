# T14 / T17 最低検収の追加実装・検証

対象: 第2弾の自然動作、共通の接触、足跡・汚れ。第1弾の描画による試合乱数への非干渉も、追加した跡生成経路について検証した。以下は代表ケースの記録であり、全モデル×全動作×全天候×全再生速度の直積を実行したという意味ではない。

## 1. 自然動作で見つかった問題と修正

`tests/helpers/action-fixtures-v383.cjs` は実 `NightGame.startField()` と `update()` に合法な初期走者・打球条件を渡す。slide / returning / action / tagPose をテストから設定しない。固定 seed の探索で得た human と mochinyami 各5例を、時刻を連続進行させて確認した。

初回の `tests/action-scenes-v383.mjs` は不合格。human の dive +200 ms では頭・胴・手が地中へ消え、靴と脚だけが見えた。slide、帰塁、tag も胴の埋まりを再現した。

- before 画像: `source/NIGHTBALL-v56/work/action-scenes-v383-before/`。`human-dive-200.png`、`human-slide-200.png`、`human-return-200.png`、`human-tag-200.png` と `report.json` を保存した。
- v382 比較: `work/dive-baseline-v383.json` と `work/compare-dive-v382-v383.cjs`。同じ自然生成された状態に各版の実 rig を適用する数値比較。旧動作ブロックは両版共通で、腰でなく原点を中心に大きく回転し、胴をさらに下へ下げていた。human の保守的 bounding box による最低地表差は v382 raw −3.576 m、v383 raw −2.253 m、旧接地後 −2.419 m。mochi は raw −3.638 m、旧接地後 −3.820 m。主因は既存の動作座標、旧接地処理も約0.17–0.18 m悪化させた。これは静止位置の数値比較であり、v382 の動画を撮影したとはしていない。

`dist/stadium3d.js` の修正:

1. slide / dive / tag の胴を腰の位置で回す。頭から戻る動作と足から滑る動作の向きは維持し、手の到達先を胴の傾きで地中へ回り込ませず、選手 root 座標から腕へ変換する。
2. slide / dive の足は地面に固定しない。後ろへ流れる足と、通常立位の支持足を分ける。脚は表示用の腰位置と足先を結ぶ。
3. 可視 mesh の実頂点、InstancedMesh の実インスタンス行列、地形高から必要な胴の接地補正を計算する。選手 root 全体を一律に持ち上げる処理にはしない。
4. jump はマウンド等の地形高から上昇し、跳躍量がなくなった後は airborne を解除する。足底は実 geometry の bounds を使う。
5. 保持中の球は最終接地後の手に再同期する。公式球・捕球時刻・送球時刻・選手公式位置は変更しない。
6. 実もちにゃみ roster の背番号 `—` が姿勢の三角関数へ入り NaN になったため、数字でない番号の姿勢位相に既存の profile hash を使う。背番号の表示値は保持する。`animatePlayer` と終了時勝利ジャンプを同じ `posePhaseNumber` に統一した。
7. mochi の待機姿勢に人型用の深い腰下げを使うと胴下端が埋まったため、特殊モデルの待機時はその腰下げを省いた。

## 2. 接触を「球中心と軸の一致」から実表面へ修正

旧 `alignBatContact` は球中心をバット軸へ一致させていた。接触の近景で球が木のバレル内部へ隠れ、軸距離0という旧テストだけではこの欠陥を検出できなかった。

公式 `contact3D.point / normal / grip / tip` と公式球は固定したまま、表示上のバットを記録された法線に沿って離す。現在のバット軸に垂直な法線成分と実 visible bat triangle の ray 交点からバレル半径を取り、実球スケール×球 geometry 半径を加える。法線が退化する場合は投球方向を基に補う。カメラ方向を使わない。両手はグリップへ追従し、必要な胸の到達補正にも上限を持つ。

- `tests/player-rig-v383.cjs`: 432実接触（左右、内中外、3 timing、6フォーム、通常・強振・弱い当たり・バント）PASS。実 mesh 三角形から測った表面距離の最大絶対差 0.001011 m、両手 grip gap 0。公式 snapshot 不変、繰り返し描画で姿勢が累積しないこと、接触中の足底も確認。
- `tests/replay-contact-pose-v383.cjs`: 実 `attempt()` で生成して録画した2接触、0 / +40 ms を再生。旧軸合わせをテスト内の独立関数で再構成すると、表面距離 −0.179598 / −0.179104 mで旧実装が不合格となる。修正後0 msは −0.000482 / −0.000948 m。+40 msの実描画球はバット表面から1.27 / 1.26 m離れ、接触地点を固定したまま出ていく。公式球と記録点の0 ms差は0、両手gap0、投影バット長121–131 px。
- R6担当の最終実ブラウザーも4品質×DPR1/2×0/+40 msの16条件をPASS。0 msの実表面差は−0.976 mm、公式球と記録点の差0、40 msの離球1.261 m、バット130–131 px・打者223 px。`source/NIGHTBALL-v56/tests/screenshots/v383-broadcast-contact/metrics.json` と16PNGを参照。人型の `alignBatContact` を検証したもので、特殊モデル全ての表面接触を検証したとはしていない。
- 旧 `visual-scenes-v383.mjs` の中心→軸判定も表面距離へ変更した。以前の recovery 23チェックはその時点の旧判定での成功履歴であり、最終表面判定の全72ケースを今回ローカルで再実行したとはしていない。

## 3. 足跡・汚れの実経路と乱数

`dist/ballpark-life.js` に次の狭い修正を加えた。

- THREE の UUID生成が `Math.random` を使うため、冷状態の跡用 texture/material/geometry/mesh 作成だけをモジュール私有の描画用PRNGで囲み、同期の `try/finally` で元の関数参照を即座に戻す。描画全体、非同期処理、公式ゲーム呼出しは囲まない。
- 実地表判定は天然芝を `natural` と返す一方、跡側は `grass` を想定していた。描画側で `natural → grass` に正規化する。音・公式地表判定は変更しない。
- 結果表示に移っても残る dive / slide を、実 action 時刻で採取する。描画が遅れて初めて見るフレームが result でも拾い、同一 event key は重複させない。
- 芝から滑り始めて塁周辺の土へ入る場合、跡自体は1イベント1回のまま、土へ初めて接触した時点でその選手の汚れを1回だけ加える。芝だけの dive に土汚れは加えない。
- 跡は32枠を循環利用。交代先の選手へ前の汚れを渡さず、次の試合で跡と汚れを解除する。特殊モデルの元の表現は維持し、もちにゃみへ人型パンツ用の色変更を適用したとはしていない。

`tests/mark-resources-v383.cjs`: 低・標準・高・最高の各 cold/hot、画質切替、128 distinct mesh UUID、32枠再利用、公式 snapshot と次の試合乱数の一致、texture作成例外・mesh追加例外で元 `Math.random` 参照の復元をPASS。外側の試合用乱数消費は各0。既存 THREE 全経路が乱数を消費しないという広い保証ではない。

## 4. 検証結果と画像の限界

`node tests/action-poses-v383.cjs` は human / mochinyami × slide / tag / dive / jump / 帰塁の10自然系列、90時刻を測る。実 renderer の pose・接地・wear を呼び、可視 mesh の実頂点、足底、有限値、公式 snapshot、試合乱数、再描画重複、交代・次試合の解除を検査する。raster APIだけをテスト用Canvasへ置き換え、モデルの座標・姿勢・公式球は置き換えない。最終ソースで全10系列PASS。human/mochiの自然diveがresultへ移った後に初めてBallparkLifeを描画する追加ケースもPASSし、同イベントを4回描画しても重複しない。結果は `source/NIGHTBALL-v56/work/action-poses-v383/report.json` に保存した。

`CHROMIUM_PATH=/tmp/chromium node tests/action-scenes-v383.mjs` は Chromium SwiftShader WebGL、960×540、DPR1、標準画質、晴天屋外。10系列×6時刻=60実 render、30PNGでPASS。ブラウザー側も元のゲーム更新から動作を作り、描画後に検査用カメラだけを動かす。公式 snapshot 不変、可視足底と胴の地面貫通なし、保持中の球と最終手位置の差は1e-6 m未満、同じフレームの跡/汚れ重複なし、次試合解除を確認した。報告・画像は `source/NIGHTBALL-v56/work/action-scenes-v383/`。

before/afterを同じ検査カメラで原寸確認し、human diveの上半身消失、slide/帰塁の深い沈み込みが解消した。humanとmochiの代表 dive・slide・帰塁・jump・tagで、胴と手足の向き、地表と影を確認した。塁上では他選手が一部の部位に重なる。Mochi jumpは検査用固定カメラの上端で頭頂が一部切れる。この画像を全身・全角度の読みやすさ証明にはしない。隠れた/scored選手はレンダリング対象ではなく、地面下判定の対象外とする。

撮影後の限定変更は、非数値番号の終了ジャンプ、実インスタンス行列の扱い、natural地表名とresult継続のwear採取。最終Nodeで再確認し、終了ジャンプはR6の新規ブラウザーでPASS。実 `finish()` → `ended` のhome 1–0で、勝者打者の番号`—`を保持し、9可視actorすべて有限値、対象と元のgalleryのsnapshot不変を確認した。前の画像を最終ソースの全経路再撮影と表記しない。

併せて `visual-foundation-v383.cjs`、`material-warm-v383.cjs`、`player-rig-v383.cjs`、`replay-contact-pose-v383.cjs`、`mark-resources-v383.cjs` を実行。全モデル・全天候・全速度の exhaustive matrix、実機FPS/温度/電池はこの追加検証の対象外。

## 5. Campaign既存ブラウザーfixtureの修正

checkpoint CIの `campaign-browser-v323.mjs:37` は、`player={hands,body,root,motionStyle:{}}` と `renderer={poseArm(){...}}` の古いダミーを `prototype.poseFielder` へ直接渡していた。実actorが必ず持つ `glove` がないため `player.glove.scale` で停止した。本番のcampaign規則やrendererを例外回避へ変更せず、テスト用HTTPサーバーのappレスポンスだけにrenderer参照を注入し、実 `fielders[0]` と実 `animatePlayer/poseFielder` を使う検査へ変更した。

`node tests/campaign-pose-fixture-v383.cjs` は旧ダミーの同一scale例外を再現し、実rigでjump/dive/wall/robbery/stop/bobbleの6動作の位置・回転・尺度すべて有限でPASS。ローカルでcampaign全画面フローまで再実行したとはしていない。

## 6. 最終R3-03照合で追加した滑走時間への追従

最終の読み取り監査で、滑走跡は乾燥2.35 m／雨1.72 mの固定長、素材別の固定opacityにとどまり、仕様の接地時間による長さ・濃さの変化が未接続と判明した。この不足を完了扱いせず、`BallparkLife` に実動作時刻の接続を追加した。

- 走者の `slide.time`、野手の `action.time` と実field/resultの経過秒から、表示用の接触区間を求める。走者0.48秒、dive/stop0.55秒、bobble0.43秒で上限化し、同じイベントの1meshを伸ばして濃くする。描画回数や実時間から加算しない。最初の描画がresultでも途中の接触時間を使う。
- 走者は実塁間方向と帰塁フラグ、野手は記録された `action.dx/dy` を使う。公式選手位置は変更せず、その接触点から後方へ跡を伸ばす。最後の接触フレームを飛ばした場合も、既存枠を最後の接触位置で完成させ、その後の走行へ追従させない。
- 長さは0.42 mから乾燥2.35 m／雨1.72 mへ滑らかに変える。濃さも時間と濡れ具合に応じて変え、土・芝・人工芝の差は維持する。これらは表示用の係数であり実測値とはしていない。
- opacityの共有書換えを避けるため、滑走用materialをプールの各枠に最大1個だけ保持する。最大32個で、texture/geometryは既存共有のまま。materialのcloneも描画用私有PRNGの同期 `try/finally` 内で生成する。
- 芝から土へ接触が移ると、同じ枠の素材も現在の地表へ更新する。汚れは土への初回接触だけ。再描画、同じ/古い時刻、リプレイは長さや汚れを加算しない。枠再利用、play/half/match変更で古いevent→mesh参照を無効化する。

`tests/ballpark-contact-v383.cjs` は3素材×乾湿の6組、異なる2選手の材質独立、32枠循環、古い参照からの書換え防止、play/half/match解除、リプレイ非進行、雨の実 `mark` 経路をPASS。自然発生したhuman/mochiのslide/dive/帰塁6系列では、通常描画と最初の描画を0.3秒まで遅らせた場合で、同一経過秒の長さ・濃さが一致する。両diveの遅延初回描画は実result phaseで、公式snapshotと外側の試合乱数消費0も確認した。結果は `source/NIGHTBALL-v56/work/ballpark-contact-v383/report.json`。

更新した `tests/mark-resources-v383.cjs` は全4品質のcold/hot、接触中の材質更新・再利用、画質切替、128固有mesh UUID、32枠上限、公式snapshot・次の乱数不変をPASS。texture/meshに加え、slide material cloneで例外が起きても元の `Math.random` 参照を復元する。

実ブラウザーは次のコマンドで追加実行した。

```sh
CHROMIUM_PATH=/tmp/chromium FONTCONFIG_PATH=/tmp/nbfc FONTCONFIG_FILE=/tmp/nbfc/fonts.conf ACTION_KIND=slide,dive,return ACTION_OUT=work/action-marks-duration-v383 node tests/action-scenes-v383.mjs
```

human/mochi各3系列、6時刻ずつの**36実rendererフレーム、18PNGでPASS**。同一UUIDの跡が伸びて濃くなること、中心の地表差+0.004 m、32枠以下、同じフレームの形・濃さ・汚れ不変、次試合解除、公式snapshot不変を確認した。既存の足底/胴の地面貫通・保持球/手の差・runtime error検査も失敗0。各系列で滑走用materialは1個、poolは7–13枠だった。

原寸でhumanのslide開始/終了、帰塁、diveとmochiのslide/帰塁を確認した。humanでは伸びた跡が地面に沿い、diveの上半身が見える。帰塁やmochiでは身体・他選手・審判が跡の一部を隠すため、18画像全てが跡の全輪郭を見せるとはしていない。晴天・標準画質・DPR1・960×540の代表確認で、雨と素材の変化は前述の数値検証である。出力は `source/NIGHTBALL-v56/work/action-marks-duration-v383/`。この撮影にはR124の砂ぼこり修正と、R369のこの時点のバント/眉/胸郭等の追加が含まれるが、後続のリプレイ静的接地・実GLB服への皺投影修正を再撮影したものではない。

## 7. ベンチの点差入力と待機捕手の重複防止

同じ最終照合で、ベンチ反応が出来事だけを参照して点差を使わないこと、ウォームアップ捕手に現在の守備捕手を選ぶ経路が残ることを確認した。`ballpark-life.js` の既存経路へ限定して修正した。

- 確定したhit/守備成功/攻撃失敗に対し、応援側から見た点差を使って既存反応の長さと前傾量を変える。接戦と大差が同じ反応にならない。新しい勝敗判定や得点イベントは作らず、判定保留中・未確定field・反対側・動きを減らす設定の既存制約を維持する。
- `supportActor` は主役側の可視選手、および別のsupport枠に同一team/player IDが存在すれば表示しない。打者・投手・走者・捕手を横断して適用する。
- ウォームアップ捕手は先発打順に含まれない捕手適性の控えから選ぶ。候補がなければ表示せず、守備中の捕手を複製しない。

`ballpark-contact-v383.cjs` は実rig/実 `posePlayReaction` で接戦・大差・負けている側の反応差、攻守の側、保留/未確定/動作軽減での抑制、可視主役/別supportとの重複除外をPASS。実 `BallparkLife.update` の待機捕手選定も読み取り専用の観測で確認した。これは条件と実姿勢のNode検証で、全点差・全球場のベンチ画面比較を追加撮影したとはしていない。

## 8. 実録画の自然動作で見つかったリプレイ接地漏れ

R2最終監査で、`finishPlayerPresentation` が `replayView` の場合に足の履歴更新だけでなく静的な足底/胴の接地補正まで省略する経路を確認した。`tests/replay-grounding-v383.cjs` を追加し、自然発生したhuman/mochiのslide/dive/帰塁を実 `PlayReview.capture → saveCurrentPlay → open → frame` へ通した。同時刻の実game snapshotも保存し、同じ条件のライブ姿勢と録画投影を実THREEモデルで比較した。

修正前の記録は `source/NIGHTBALL-v56/work/replay-grounding-v383-before/report.json`。実可視頂点の地表差は、human slide −0.015850 m、mochi slide −0.275708 m、mochi dive −0.167208 m、mochi 帰塁 −0.331620 mで、リプレイ時の貫通を再現した。録画のaction/slide descriptor、公式座標、結果をテストから補正していない。初期診断の浮き判定には、ライブでも一時的に浮くdive移行を含んでいたため、最終検査は「同時刻のライブが25 mm以内で支持される場合に、リプレイだけ50 mmを超えて浮かない」へ限定した。上記の負の地表差はこの診断条件変更と独立した実測である。

R369担当が `stadium3d.js` の静的なsole/body floorと影の位置だけをリプレイにも適用した。`plantFoot`、足の履歴初期化、`_lastPlantTime`、foot state/serial、foley（足音用接地イベント）はライブのみに残した。意図した空中足を一律に地面へ引き下げる処理は追加していない。

修正後は**6系列・29の実録画時刻でPASS**。可視モデルの各系列での最小支持差はhuman slide +0.01845 m、human dive +0.02269 m、human 帰塁とmochi3系列は+0.008 mだった。全時刻が録画範囲内で、diveは実録画に存在した約133/158 msまでを使う。録画されていないresult継続時間を足していない。

姿勢・外観準備後の `finishPlayerPresentation` を対象に、`footAnchors` と `_footState` の参照と内容、`_lastPlantTime`、serial、play/id、foleyが変化しないこと、公式snapshotと外側の試合乱数が不変であることを確認した。録画時刻の反復と巻戻しでも地表差は一致した。これは足運び履歴を含むアプリ全体のあらゆる状態を保存したという意味ではなく、追加した静的接地処理の非干渉を検査したものである。

結果は `source/NIGHTBALL-v56/work/replay-grounding-v383/report.json`。GPUを使わない実モデルの数値検証であり、R369の後続画面確認は別記録とする。

## 9. R369による最終R2細目と最終画面確認

R369担当は、最終照合で未接続だったバント専用の握り、眉の状態変化、胸郭と骨盤の差、圧縮側の皺を既存モデルへ接続した。

- `batGripOffset` を通常姿勢と `alignBatContact` の両方から使い、バント時だけ前の手をバレル側へ移す。通常握りは保持し、短い特殊モデルの手にも個別の距離を使う。実 `buntBall` → `PlayReview` の左右0/+40/0 msでも両手が追従する。
- 人型の既存bodyを胸として、独立したpelvisの差分回転を最大0.30 radに抑える。投球のhip/chest clockと打撃の腰の先行を実モデルへ適用する。共有geometryの小さい皺2meshを圧縮側に出し、GLB服のロード時に実三角面へ一度だけ沿わせる。人型用の変形を特殊モデルへ広げない。
- `finishHumanExpression` が集中、実contact class、確定結果に応じて眉・口・目線を更新する。`resetActorPresentation` は次の通常姿勢へ戻し、前打者の表情を引き継がない。
- 最初の実画像では、数値が有限でも眉がヘルメットで隠れる問題があった。人型だけ別の共有helmet geometryの前縁を調整し、眉の位置を修正した。特殊モデルの元の帽子、耳、ear guardは保持する。皺も弱い圧縮の近景で読み取れる濃さへ調整した。

最終ソースでR369が `player-presentation-v383.cjs` **418項目**、`player-rig-v383.cjs` **432接触（最大表面差1.011 mm・grip 0）**、`replay-contact-pose-v383.cjs`、本節に先立つ `replay-grounding-v383.cjs` **29録画時刻**を再実行しPASS。こちらも同じ最終ソースで `ballpark-contact-v383.cjs` と `mark-resources-v383.cjs` を再実行しPASSした。

最終ブラウザーの完了根拠は **`source/NIGHTBALL-v56/work/player-presentation-final-v383/report.json`** と16PNG。Chromium140.0.7339.0、software WebGL、960×540、DPR1で、12実pose/faceケースと、実録画human slide/diveの2系列（各2時刻＋巻戻し）、runtime error0、`passed:true`。左右のバント、左右sidearmの腰/胸/皺、実jammed接触から通常への顔reset、Momongaの短い腕、録画接地を実描画で確認した。

R369は原寸画像と実rayで、focus/jammed/resetの眉が見えること、左右の圧縮側に2本の皺が服の表面として現れること、Momongaの腕を不自然に伸ばしていないことを確認した。全系統・全フォームの追加網羅は専用Nodeの範囲であり、この16画像だけで全直積を見たとはしていない。

`work/player-presentation-browser-v383` は初回数値PASSでも眉遮蔽を原寸で差し戻した履歴。`work/player-presentation-final-v383/report-before-face-camera.json` も検査カメラがbodyを基準にしてjammed顔を斜めに見た途中FAILとして残す。これらを最終完了の根拠に置き換えない。今回の近景確認はカメラの検査位置だけを変え、公式球・実姿勢の代替座標を置いていない。
