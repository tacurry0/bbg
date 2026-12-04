# 1-01 — グラフィック比較の基準・差分

2026-12-04 JST / ソース比較と再現可能な比較キャプチャの初版

## 目的と現在地

従来版 Web v323 と Android v0.17.0 を同じ条件で比較し、見た目の差を計測した上で工程1の修正箇所を特定する。今回はゲームの描画・操作・物理・ルール・セーブは変更しない。通常選手の造形変更は 1-02、顔は 1-03、装備は 1-04、球場外観は 1-05、物理上の寸法変更は工程4。ここで測った値をいきなりプレイヤールートに掛けない。

- Web固定コミット: `496de56e013247e0a0bbe33febdc9d37eab91d0f`
- Android固定基準: `7e6fb2fe4be5ebfe8761edabaeff5eb7d408d7f9` (v0.17.0)
- [既存Android描画プレビュー](https://github.com/tacurry0/bbg/actions/runs/47288147122) — Android単独の描画は確認済み。通常試合で小さい胴体とバット、大きい頭、選手と背景の単調な陰影が目立つ。まだWebと同条件の画像比較は未確認。

## A. ソースから確定した寸法差

以下は静的な構築時の計算値（モデル座標。見た目専用の拡大を含むため、実測の人体寸法ではない）。Webの SphereGeometry(1) は半径1、Godotの head_sphere / unit_sphere は半径0.5。Web選手のルート倍率2、頭部倍率(.72,.72,.70)。Godot選手のルート倍率は打者1.24（基準アスペクト以上）、投手1.34、頭部倍率(.91,.91,.91)。体を動かすアニメーション・回転・斜めの投影はこの表に含めない。

| 指標 | Web | Android | Androidの差 |
|---|---:|---:|---:|
| 打者の顔の直径X | 1.238 | 1.162 | -6.1% |
| 打者の顔の直径Y | 1.152 | 1.083 | -6.0% |
| 打者の顔の直径Z | 1.134 | 1.083 | -4.5% |
| 頭の中心Y（構築時、打者ルートから） | 2.720 | 1.860 | -31.6% |
| 投手の顔の直径X | 1.238 | 1.256 | 1.4% |
| 投手の頭の中心Y（構築時、ルートから） | 2.720 | 2.010 | -26.1% |
| 打者の同一jersey.glbのX倍率 | 2.000 | 1.215 | -39.2% |
| 打者の同一jersey.glbのY倍率 | 2.000 | 1.153 | -42.3% |
| 打者の同一jersey.glbのZ倍率 | 2.000 | 1.290 | -35.5% |
| 打者の靴幅（主形状） | 0.500 | 0.434 | -13.2% |
| 打者の靴長（主形状） | 0.908 | 0.608 | -33.1% |
| 打者の目の幅（片目、主形状） | 0.210 | 0.173 | -17.9% |
| 打者の目の高さ（片目、主形状） | 0.265 | 0.204 | -22.9% |
| バットの全長（端部含む、ローカルY） | 2.556 | 1.592 | -37.7% |
| 打席の中心からの距離X | 1.650 | 1.160 | -29.7% |

重要: 顔の幅・高さは比較的近いのに、胴体と頭の中心位置が縮んでいる。打者の顔だけを拡大する修正では逆効果。**頭身・胴体・脚の比率とバット全長を従来版の構成に戻すことが優先**。投手の顔幅はむしろほぼ同等で、全モデル一律拡大も不適切。

左右打席の符号は画面の向きに応じて異なる。Webはシーン全体がZ反転、カメラが+Z側。Androidは外野が+Z、カメラが-Z側。対応する画面側と距離で比較する。Webのルートを単に2倍で移植すると、現在の投球のリリース座標やカーソル・走者の接触点を壊す可能性がある。1-02では見た目の寸法・各部の座標とゲーム上のアンカーを分離して検証する。

根拠: [Web stadium3d.js L752-851](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/stadium3d.js#L752-L851) / [Web uniform-render.js L14-31](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/uniform-render.js#L14-L31) / [Web animatePlayer L912-1012](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/stadium3d.js#L912-L1012) / [Android athlete.gd L79-98](https://github.com/tacurry0/bbg/blob/7e6fb2fe4be5ebfe8761edabaeff5eb7d408d7f9/android-godot/visual/athlete.gd#L79-L98), [L180-323](https://github.com/tacurry0/bbg/blob/7e6fb2fe4be5ebfe8761edabaeff5eb7d408d7f9/android-godot/visual/athlete.gd#L180-L323) / [Android practice.gd L145-225](https://github.com/tacurry0/bbg/blob/7e6fb2fe4be5ebfe8761edabaeff5eb7d408d7f9/android-godot/scenes/practice.gd#L145-L225)。

## B. カメラ・球場・質感

| 項目 | Web v323 | Android v0.17.0 | 後続の修正 |
|---|---|---|---|
| カメラ位置 | (.18,3.6,8.8) | (.18,3.6,-8.8) | 方向の符号を考慮すると基本距離・高さは同じ |
| 注視点 | (0,1.05,-18.4) | (0,1.05,18.4) | 基本値を維持。画面構成の差を工程2で扱う |
| 通常の垂直FOV | 49度（旧ID domeのみ54度） | 49度 | 大きな違いなし |
| 投手位置 | (0,0,18.4) シーンローカル | (0,.16,18.44) | 0.04mの奥行き差＋モデルルート高さ差 |
| 捕手 | 通常視点で非表示 | 通常視点で非表示 | 同等 |
| 打者 | ±1.65、奥行き-.25 | ±1.16×fit、奥行き-.25 | 近接度と縮尺を1-02/1-05で照合 |
| 狭幅補正 | アスペクトで投影 | 打者のモデルとX位置にfit 0.76〜1.0 | 720×1600でfit=.92。モデルがさらに小さくなる |
| 可視ボール半径 | .078、投球中に1〜1.34倍 | .0366（物理半径） | 描画と物理の半径は別。描画差を1-02/1-05、判定は工程4で確認 |
| ベースの間隔 | 一/三塁±19.4,19.4、二塁0,38.8 | 同寸法、左右符号の規約差 | 一致 |
| 塁ベース | .56×.11×.56 + .61の縁 | .42×.13×.42 | 1-05で描画を照合 |
| 打席の白線 | 横.86、縦1.72 | 横1.10、縦2.30 | 1-05 |
| フェンス | 球場ごとの距離と高さ、96分割 | 全球場半径110、高さ3.8、40分割 | 1-05の外観と工程4の判定を連動させる |
| 洲際球場 (Web ID night) | 左/左中/中/右中/右 = 99.06/112.7/121.92/112.7/99.06m、高さ2.5m | 110m固定、高さ3.8m | 既存GLBの縮尺を含め1-05 |
| 東京ドーム | 100/110/122/110/100m、高さ4m | 110m固定、高さ3.8m | 1-05/工程4 |
| 露出・トーンマッピング | ACES Filmic、露出1.10、環境マップ、半球光＋キー＋フィル＋リム | Linear、環境色＋2方向光 | 数値を直接転用せず画像で色と陰影を合わせる（1-06） |
| 球場の芝・土 | 球場別色、写真由来色サンプル、ノイズ材質、フェンス形状と連動 | 共通の周期ノイズと色、矩形芝・ダイヤ型土 | 1-05/1-06 |
| 昼夜 | 球場標準、昼、夜。屋内も昼夜の照明切り替え | 夜・昼、東京ドームは夜側の設定固定 | 1-07に残す |
| 天候 | clear / cloudy / rain、屋内はclear | 天候描画なし | 1-07 |
| 背番号・ユニフォーム | 512×256のUVテクスチャ、チーム別文字・パターン、実在チームロゴ | 同一GLBだが縮尺・UV、簡易文字、架空球団キット | 1-04（本データは6） |

参考: [Webカメラ L1270-1279](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/stadium3d.js#L1270-L1279)、[試合描画 L1644-1740](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/stadium3d.js#L1644-L1740)、[フィールド L170-201](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/stadium3d.js#L170-L201)、[球場フェンス L245-329](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/stadium3d.js#L245-L329)、[球場定義 players.js L105-123](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/players.js#L105-L123)、[照明 game-lighting.js](https://github.com/tacurry0/bbg/blob/496de56e013247e0a0bbe33febdc9d37eab91d0f/source/NIGHTBALL-v56/dist/game-lighting.js)、[Android stadium.gd L81-183](https://github.com/tacurry0/bbg/blob/7e6fb2fe4be5ebfe8761edabaeff5eb7d408d7f9/android-godot/visual/stadium.gd#L81-L183)、[Android ball_sim.gd L1-14](https://github.com/tacurry0/bbg/blob/7e6fb2fe4be5ebfe8761edabaeff5eb7d408d7f9/android-godot/engine/ball_sim.gd#L1-L14)。

## C. 既存素材は同一ファイルを確認済み

Git treeのblob SHAとバイト数の照合結果。素材を取り替える必要があるという意味ではない。むしろGLBを読み込む周辺の縮尺・配置・材質が主な差。

| 素材 | 両版で一致するblob SHA | bytes |
|---|---|---:|
| jersey.glb | `95d7431c1dc12eb58be6681d79f9e216a8d4550c` | 14,588 |
| intercontinental.glb | `00c0085fadd2f9003e2112ea5b801e8d7d4202f8` | 52,060 |
| tokyo-dome.glb | `eb0e1dcca2fdaf8508e2a38a69363cbd74661bda` | 73,392 |

Androidの球場GLBは洲際でXZ=.91、東京ドームでXZ=.83、Y=1。Webの現行球場はGLBだけではなく各球場専用の周辺建築・看板・外野形状・照明・観客を構成している。GLBの一致はスタジアム全体の一致を意味しない。

## D. 固定した比較キャプチャ

[共通の9ケース](../tests/parity/cases.json)を、[Web実描画スクリプト](../tests/parity/capture_web.mjs)と[Godot実描画スクリプト](../tests/parity/capture_native.gd)で使用する。[画像ペア化](../tests/parity/compare.py)は両画像の存在・画面サイズ・空白画像チェックを行い、Web/Androidの原寸左右比較とコンタクトシートを生成する。

| ID | 球場 | 昼夜 | 状況 | サイズ |
|---|---|---|---|---|
| 01 | 洲際 | 夜 | 右打者 | 720×1472 |
| 02 | 洲際 | 夜 | 左打者 | 720×1472 |
| 03 | 洲際 | 夜 | 投球側 | 720×1472 |
| 04 | 洲際 | 昼 | 右打者 | 720×1472 |
| 05 | 東京ドーム | 夜 | 右打者 | 720×1472 |
| 06 | 東京ドーム | 昼指定 | 投球側 | 720×1472 |
| 07 | 洲際 | 夜 | 左打者・縦長 | 720×1600 |
| 08 | 洲際 | 昼 | 打者の正面寄りモデル比較 | 720×1472 |
| 09 | 洲際 | 昼 | 投手の正面寄りモデル比較 | 720×1472 |

条件: 3回制、1回、0-0、無走者、静止状態、晴れ・無風（Android側は天候未対応）、既存のFOX/OWL対応ID、打者#9・投手#18、右投げ固定。Webは実データの選手を比較用に番号・左右だけ上書きしたメモリ内状態、Androidは標準選手。試合データやチームデータの保存・変更なし。キットとフォームの既存差は意図的に残す。HUDは両版非表示（UI比較は工程2）。モデル比較は選手正面方向から7.6m、高さ2.1m、注視高さ1.7m、FOV36度の同じカメラ設定。ケース06の東京ドーム昼はAndroidが未対応のため、要求値と有効値の差をメタデータに明記する。

CI: [NIGHTBALL Stage 1-01 visual parity](https://github.com/tacurry0/bbg/actions/workflows/android-visual-parity.yml)。Webは固定SHAの実コードをChromium WebGLで、AndroidはGodot 4.6 GL Compatibilityで描画する。両方ともCIのソフトウェアGPUを利用し、Canvas2DフォールバックをWebGL成功扱いしない。実端末GPUの性能・入力は確認できない。

出力予定: `web/*.png`、`native/*.png`、両エンジンの `metadata.json`（カメラ、画面解像度、モデル中心・寸法・画面内位置など）、`pairs/*.png`、`contactsheet.png`、`comparison.md`。CIの結果と画像を確認してから1-01にチェックする。

## E. 1-02の実装方針（1-01の画像比較完了後）

1. 共通ルートを拡大するのではなく、Web由来のモデル比率を専用の描画リグで再現する。頭部・胴体・脚・靴・手・バットを個別に合わせる。
2. 現在のリリース座標、狙いの逆投影、走者・守備の位置を保存するテストを最初に固定。描画変更によって物理・操作の値を変えない。
3. 固定ケース01〜09で変更前後を比較し、足元・装備の接続・打者の画面内収まり・投手の姿勢を確認。1-03の顔と1-04の装備の本実装はその工程で行う。
4. 未検証のものを「完成」と扱わず、進捗台帳の次の作業を更新する。

状態: ソース比較・数値整理・キャプチャ条件固定済み。CI実描画の結果確認が残っているため **1-01は進行中**。
