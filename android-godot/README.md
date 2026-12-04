# NIGHTBALL 2.0 — Android (Godot)

独立した Godot 4.6 / GDScript プロジェクト。WebView、JavaScript、ブラウザ版ランタイムに依存しません。既存の source/NIGHTBALL-v56 は変更しません。Android専用ブランチ android-godot で開発します。

## 開発再開・移植計画

**[従来版移植計画・進捗台帳 (PORTING_PLAN.md)](PORTING_PLAN.md)** が v0.17.0 以降の正式な作業順・再開位置・完了条件の参照先です。グラフィックからゲームモードまでの8工程を順番に進め、作業ごとに台帳を更新します。過去のバージョン履歴にある次期予定よりこの計画を優先します。

## 0.7.0 / CLASSIC GRAPHICS

- Web版 uniform-render.js のキャップ・つば形状を共有メッシュとして移植。帽子とヘルメットの区別、顔の比率、曲線の口、襟・袖・胸番号・影を再設計。既存の純正 jersey.glb を継続使用。
- 投球動作を集合・足上げ・捻り・踏み込み・リリース・フォロースルーに分け、リリース時の既存の手座標を維持。打撃の軸足、走行の膝・足先・腕、野手の構えも改善。
- 既存 Web の intercontinental.glb / tokyo-dome.glb の建築モデルを移植。NIGHT PARK / 洲際球場スタイル / 東京ドームスタイルを選択可能。GLB は部分建築モデルであり、実在球場の完全再現ではない。ドーム屋根はネイティブ生成。フェンス・塁・判定寸法はすべて従来通り。
- 芝・土のノイズ、ホームベース形状、観客の頭部、昼夜照明を改善。省電力・標準・高画質の3段階、30/60 FPS制限、球場・照明設定を独立したファイルに保存。試合セーブは変更しない。
- 投打・キャラクター・球場・投球フォーム・スイングの描画プレビューとリリース連続性のテストを追加。Android実機のFPS、全実在球団のユニフォーム、完全な実在球場移植は未検証・未完成。

## 0.6.0 / CLASSIC UI

- Web v323のgame-hud.css、stadium3d.js、球種デッキを基準に、青い中継風トップバー、左上スコア・BSO・塁表示、右上投手情報、左下打者情報、右下球速表示に変更。全画面フィールドを中心とし、補助パッドは「パッド」から任意に表示。
- 打撃／投球とも従来の捕手側カメラ（WebのZ座標を反転）。白いゾーン枠と黄色・橙色のカーソル。物理エンジンの実際の判定座標は維持し、Web版の正規化座標と寸法は同一ではない。
- 青い球種ピルをボールの周囲に配置し、矢印は現行ボールエンジンのスピンによる変化方向を表す。攻撃中は相手の球種を参照表示、守備中は直接選択。現在は6球種固定。
- 実在選手名や能力等はまだ未移植のため、選手情報は現行の打順・背番号・実測成績・疲労を表示。未実装のバントや守備指示ボタンは見せない。
- WebViewなし。v0.5の試合ルール、セーブ、LABを維持。画面キャプチャに打撃・投球を追加。次段階でモデル・球場・アニメーション、走塁・守備、ホーム・球団データを移植する。

## 0.5.1 / CLASSIC CONTROLS

- Web版の bindFieldAim / thumb-controls に合わせ、3D画面を押したまま狙い、指を離すと打撃／投球。カメラからプレート平面へ逆投影し、カーソルと狙いを一致させる。マウスは補正なし。タッチは初期値横64・上80（幅390基準）で利き手・補正・離す操作を設定できる。
- 下部パッドによる微調整と独立したスイング／投球ボタンも保持。ミート・強振の切替と6球種の直接ボタン。左利き設定では下部パッド・操作ボタンを反転。
- 打撃は既定で自動投球。攻守交代時は開始ボタンを押すまで停止。守備は自動守備を任意でONにでき、次の攻撃で解除。設定で自動投球をOFFにできる。
- 一時停止、フォーカス喪失、リプレイ、投球結果確定、攻守交代で入力を破棄。キャンセルや二重リリースによる意図しない打撃・投球を防止。Space/Enterと矢印キーも使用可能。
- Web版との完全一致ではなく、手動走塁、送球先選択、バント、円形球種デッキ等は未移植。

## 0.5.0 / MATCH INTELLIGENCE

- 対CPU戦に3段階の難易度（ルーキー、スタンダード、エキスパート）。カウントに合わせて直球・変化球・ボール球・コーナーを選択し、CPU打者の選球眼・ミート精度・タイミングを調整。練習には影響しない。
- 各チームに先発と救援2人。投球数による疲労で球速が最大12%低下、投球コントロールも変化。自軍は打席の間に「継投」、CPUは疲労に応じ自動交代。投手の背番号と体力をHUDに表示。投球数・継投・難易度は自動保存される。
- NIGHTBALL LAB：確定した対CPU戦の投球をスナップショットに保存。自分の打撃／投球、球種の絞り込み、打率・被打率、四球・三振・コンタクト率、打球速度・飛距離・方向、9分割コース、直近12球を表示。打席終了球の球種で集計し、プレート到達前の接触・空振り等は推定位置と明示。直近最大4096球の保存中1試合のみ。
- v0.4以前のセーブはそのまま再開できる。難易度はスタンダード、投手は先発・新規計測から開始。過去の投球履歴は捏造せず、v0.5以降の実測データのみ蓄積。リプレイは投球・成績を追加しない。
- 既存のデフォルメ3D選手、夜球場、練習・リプレイ・基本操作を保持。難易度選択とLABへの導線をメニューに追加。

## 0.4.1-dev / VISUAL QA

- GL実描画のスクリーンショットを見て、芝と土の白飛びを抑える照明・マテリアル、打者を収めるカメラ、ホームの選手サイズ、ヘルメットの光沢を修正。

## 0.4.0-dev / CHIBI BASEBALL

- Web版のデフォルメ設計に寄せた頭身、丸い顔、瞳の光、頬、丸い手足、帽子・ヘルメット。既存 jersey.glb をGodotに直接移植。投手・打者・捕手・野手・走者の装備を分離。背番号・肌色の差、まばたき、表情。
- 腕・足の関節目標から手足をつなぎ、両手をバットのグリップに追従。投手のリリース時点の手の座標を物理演算の始点に使用。これは手続き生成モーションで、モーションキャプチャ／完全な骨格リグではない。
- メニューに動く3D選手。投打のカメラ、実際のストライクゾーンに投影するカーソル、BSOと塁のHUD、縦画面向けのコンパクト操作デッキ。守備時の左右操作を修正。
- 打球速度、タイミング差(ms)、ミートのずれ(cm)、球種・球速表示。練習限定の等速・80%・60%切り替え。ホームラン飛距離はフェンス到達後の推定着地まで計算。
- 直前の1球を30Hzで記録したスローリプレイ。球・カメラ・選手を再生し、試合の成績やセーブには影響しない。
- 球場の構造物を材質と区域でインスタンス化し描画負荷を削減。球場照明・広告・距離表示とボール縫い目を追加。正式球団・実在球場・キャラクター個別モデルは今後。
- CIはテスト、APK署名検証、GL描画のプレビューを実行（プレビューは環境依存）。リプレイは直近1球のみで、アプリ終了後には保存しない。

## 0.3.0-dev / VISUAL OVERHAUL

- NIGHT PARK: 夜空、照明塔、スコアボード、段状の観客席、2,760人分のインスタンス描画、芝の刈り目、土、ダッグアウト、白線。ゲーム上の寸法と整合する架空球場。
- 選手: オリジナルの丸みのある関節付きモデル、帽子、ユニフォーム、背番号、グラブ、バット。投球、スイング、走行、捕球のポーズを試合進行に同期。骨格リグ・IK・実在選手の再現は次段階。
- 日本語メニュー・HUD・投球選択、独自テーマ、アプリ用アイコン、ストライクゾーン、打球トレイル、イベント演出。
- Web版で使用していたCC0の打球音・捕球音・スイング音・歓声をローカル資産として再利用。クレジットは assets/audio/credits.json。音のON/OFF。
- Android専用GitHub Actionsでテスト後にAPKを出力。パッケージ名は前版と同じ。毎回のデバッグ署名が異なる場合は上書きできないため、セーブの消失に注意。

## 0.2.0-dev / MATCH CORE

- メニューから対CPU戦（3・5・9回、延長最大3回）と打撃練習を選択。
- 対CPU戦はプレイヤーが先攻、裏は投球を担当。CPUはカウントを考慮して投球し、飛来した球を推定して打つ／見逃す。
- 6球種（直球、スライダー、フォーク、カーブ、チェンジアップ、カット）、120 Hz独自物理、打球速度・角度・飛距離、着地、反射、転がり。
- 自動守備は球の落下を予測して追球し、捕球・地上回収・送球・走者到達時間からアウトと安打を判定。走者は塁を進み、得点とスコアに反映。
- ボール、ストライク、ファウル、三振、四球、押し出し、安打、本塁打、打順、3アウト交代、サヨナラ、延長・引き分け。
- 試合中は1球の処理が確定するたびに user:// に自動保存。メニューから再開できる。書き込み中断対策のバックアップあり。途中の投球は再開時にやり直し。
- 画面下のタッチパッドとスイングボタン、打撃／投球視点切り替え、守備・走塁モデル、追尾カメラ、振動。

## 起動・操作

Godot 4.6で project.godot をインポートし、F5で起動。PCはマウスで狙い、Enterで投球、Spaceでスイング。Androidはフィールド上を押して狙い、離して打つ／投げる。下部パッドと独立した操作ボタンも利用できる。守備時は球種と投球コースを選び、打席の間なら「継投」で救援投手に交代できる。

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

これらのテストはGodotを使って別途実行する必要がある。GitHub Actionsの自動ビルドでも実行する。

## 制約と次の実装

球場、ユニフォーム、選手は新規の手続き生成モデルで、実在球場・選手や既存GLBの移植は未実施。ルールと物理はプロトタイプで、打撃接触はカーソルとタイミングによる近似。守備は自動、走塁は安打に応じた自動進塁。タッチアップ、盗塁、牽制、併殺、挟殺、失策の実プレー発生、捕手、本格的な個人別能力・投手登録、骨格・IK、正式なチーム・能力・実況や応援歌はまだ未実装。物理係数の較正、スマホ実機での描画・操作・発熱の確認は今後必要。

次に優先するのは、バットとボールの接触・骨格モーション、捕球と送球の詳細化、走塁指示、球団・選手データ移行。試合基盤が安定してから、キャリア・ペナント・球団経営・ローグライク・複数試合を蓄積するLAB・オンライン等を移植する。現行Web版のセーブは直接読めないため、将来バージョン付きの交換形式を定義する。

## 0.8.0 / CLUB IDENTITY
Six original fictional clubs, home/away kits, cap marks, chest lettering, pinstripes and team selection. Match saves preserve club IDs; old saves use FOX/OWL. No licensed real-team roster or exact uniform reproduction yet.

## 0.9.0 / PLAYER DNA
- Web版 `dist/ratings-data.js` (stats2026-v2-bench30, frozen 2026-11-05) のCPBL 6球団・野手96人・投手84人を移植。選手ID・氏名・背番号・利き腕・守備位置・能力・球種別球速・推定フラグ・元ソース情報を保持。元Webの基礎データであり、後続補足データや全リーグ、現在の登録状況までは未移植。
- 新規試合は選手能力を使用。両球団の打順9人と投手3人を選択可能。守備位置は適性優先で自動決定。セーブで打順・投手登録を保持。旧セーブは従来の中立能力と匿名選手を維持。
- ミート・パワー・走力・守備・肩・制球・スタミナ・変化をゲームに反映。球速は元データの実測・推定値を利用し疲労で補正。現在対応している6球種のみ投球可能。左投げは回転軸とリリース位置、左打ちは打席と構えを反転。個別投球フォーム3タイプは背番号によるゲーム内の演出差であり、実在フォームの計測再現ではない。
- LABの履歴に投手・打者名を表示。選手選択の保存、能力差、球種制限、左投げのリリース連続性、旧セーブ互換性のテストを追加。

## 0.9.1 / VISUAL REBUILD
- 旧Web版の純正ロゴPNG、game-hud.jsの立体スコアキューブ、能力ランク・守備位置カード、game-hud.cssのグラデーションとピッチデッキをネイティブUIへ移植。未所持球種は非表示。既存操作と球種選択は維持。コンディションの顔は中立表示であり、調子システムの実装ではない。
- Web版の aimPoint 正規化表示を可逆変換で移植。物理判定・セーブ座標はそのまま、指の逆変換と投球の手前表示が一致。カーソルは従来の芯の目安で、エンジンの全ミート許容範囲とは異なる。打席は±1.65m、打者・投手の見かけのスケール、バット姿勢と形状、ヘルメット比率を調整。球速・打撃判定・打順は既存のまま。投球の発射位置は新しい視覚モデルの手に追従。
- 芝・土・照明の彩度と明るさを抑え、マウンドを斜面形状、ホームベースを旧Webの視認性重視サイズに。球場のルール寸法は不変。従来の球場素材と実在球団ユニフォームの完全再現は別途必要。
- 720x1472の縦長画面で両攻守・ドームを撮影する回帰キャプチャを追加。

- Web版の円筒UV方式をGLBユニフォームへ移植。胸文字・背番号・ピンストライプをネイティブ生成したテクスチャに焼き込み、浮いた文字板を撤廃。文字は簡易ブロック書体で、実在球団の公式ロゴではない。投手の体力・球数表示を保持。

## 0.9.2 / VISUAL POLISH
- Fix foreground framing for both batting hands and tall screens; hide the catcher from the classic pitch camera, leaving the physical engine and input projection unchanged. Reduce batter display scale and align chalk boxes.
- Replace malformed nine-slice pill geometry with aspect-correct cached SVG skins, improve player card gradients and speed plate. Round character shoulders, elbows and knees, cover head intersections with properly fitted cap/helmet shells, smooth shoes and replace blocky jersey numbers with vector numerals.
- Reduce pixelated turf/dirt noise, soften lighting/shadows, add scoreboard trim. Add tall-phone batting/pitching captures and framing/visibility smoke checks. Real stadium/kit parity and Android device performance still need verification.

## 0.10.0 / CLASSIC CLUBHOUSE & BROADCAST

- Native blue broadcast home with original logo and clubhouse-v18 key art, grouped match setup, training/roster/LAB cards and vertical scrolling. The hero is original static artwork rather than a live 3D preview. All previous menu actions remain available.
- Current-appearance pitch chart uses up to 12 contiguous committed pitches; green/yellow/orange markers for ball/strike/foul, hollow circles for projected locations. No fabricated history or rule changes.
- Inning break and final panels display real inning scores, totals, hits/errors, next batter, continue/home actions; replay hides the panel. Existing half_wait, saves and physics are retained.
- Separate status and defense controls, adjust call banner and lower buttons, refine eyes/cheeks/helmet material and batter/pitcher result expressions. Add smoke tests and a break screenshot. Android device performance, touch feel and exact Web v323 parity remain unverified. Debug signing behavior is unchanged.

## 0.11.0 / CLASSIC ATHLETE & LIVE FIELD

- Reviewed the actual 0.10.0 GL previews: the helmet shell visibly intersected the eyes. Rebuilt the crown with a raised front and lower rear/side protection, closed the lower lip and visor edges, softened the facial proportions, added ear-guard, glove and cleat details, and improved shadowed face readability. The batter is slightly inset within the same chalk box.
- Render-only follow-through and recovery for the swing and delivery, field-specific low pickup/high catch/throw poses, and smoother fielder facing. The batting contact call, 120 Hz integrator, pitch release pose, input mapping and match rules remain unchanged. The batter/runner swap now shows only one model once the runner leaves the box.
- New bounded, smoothly oriented field camera with modest throw-destination lead, adaptive framing for portrait aspect ratios, and unchanged pre-pitch camera. Added antialiasing of procedural turf/soil detail, dugout rail/bench accents and fence lighting.
- Added regression checks for the face cutout, right/left pitch release, grip recovery, camera framing and runner visibility; added fielding and follow-through capture views. Field poses are procedural approximations, not an IK-based contact system, and do not add manual fielding, new rules, exact real stadiums or full Web v323 parity. Actual Android visual quality, FPS and touch feel require device testing.

## 0.12.0 / TACTICAL BASEBALL

- CPU-match-only bunt toggle, direct release input retained. Low-energy contact uses the existing ball integrator; two-strike bunt fouls strike out, and a timed ground out with a runner reaching the next base can be a sacrifice. SAC is excluded from batting-average AB. The first version only scores sacrifice advances on bunt ground outs.
- Queue second/third-base steals when the destination is empty; resolve on a taken non-terminal ball/strike using runner speed, catcher arm and pitch duration. Swing, walk, strikeout and ball-in-play cancel the reservation. No home steals, double steals, pickoffs or tag-position simulation yet. The pitch is recorded once; steals/caught stealing have separate optional save counters and appear in LAB. Old saves default to zero.
- Manual batter running sets a destination (first/second/third), advance and stop before possession. Existing runners otherwise remain automatic. It is a destination cap, not a free return-to-base or sliding system. Standard automatic running remains the default.
- Four defensive alignments alter actual interception starts. Select auto/first or a legally forced second/third/home base; selection closes on possession. Selected throws require a covering fielder, with a bounded cover wait and force-out/FC-safe rule paths. No tags, relays, double plays or manual fielder movement yet.
- Bunt pose and softer original contact sound, separate tactical/strikeout cue using already credited native sounds. No new external audio assets copied without provenance. Added engine, save and scene regressions; real-device performance and complete Web parity remain unverified.

## 0.13.0 / BASEBALL REALISM

- A covered second-to-first relay can retire the forced runner and batter on the same pitch. Auto defense chooses the relay only when both estimated races are favorable; explicit second-base throws may attempt the relay. A late relay preserves the first force out. Other runners hold on double plays, and the third out never creates a run.
- Outfield catches with a runner on third and fewer than two outs can start a live tag-up. Automatic conservative, aggressive and hold settings. Throw and coverage timing determine sacrifice fly or home tag double play; no tag-up from first/second yet. No extra pitch record; sacrifice flies excluded from AB.
- Manual batter can return continuously to the last touched base before possession; slide pose near a destination and on the home tag-up. No sliding speed bonus, free movement, individual existing-runner control or full rundown model.
- One first-base pickoff attempt per committed pitch, with rating-dependent out/error/safe result; saved cooldown, count and batting order preserved. This is a between-pitch tactical resolution with a call banner, not a full animated pickoff.
- Tap either player card between pitches to inspect actual stored game ratings, traits, field positions and pitcher repertoire with estimated-data note; modal prevents play and preserves save. Replay speed 0.5/0.72/1.0. Added deterministic rules, live field and scene tests. Original controls remain unchanged; actual Android touch and performance still require device verification.

## 0.14.0 / PRO BASEBALL EXPERIENCE

- Native bench overlay for user-side pinch hitter, pinch runner and defensive replacements, with unused roster players, current batting order and the existing three-pitcher bullpen. Replaced players cannot re-enter. Pinch runners inherit only the base slot, not the previous player's statistics. Defense is reassigned from existing player positions and ratings, not manual position swapping. CPU still uses its prior pitching AI; CPU batter substitutions are not added.
- Persistent per-player box score credited at the actual committed rule event, independent of the 4096-pitch history limit. Batting, running, sacrifices and pitching lines; runs during an appearance are not earned-run attribution. New pitch records carry stable player IDs. Legacy saves retain team scores and logs, but individual totals start at upgrade and are explicitly marked partial.
- Player card detail shows the current game's statistics. Final score opens a scrollable, two-team result with innings, batting and pitching lines; the most recent completed match can be reopened from home until a new match replaces it.
- Non-blocking batter introductions and multi-run homer call text; existing direct touch controls and pitch physics unchanged. New deterministic bench/attribution tests and GL screenshots. No full cinematic intro, new character meshes, manual defensive-position swapping, or real-device validation in this release.

## 0.15.0 / VISUAL QUALITY OVERHAUL

- Based on the rendered 0.13.0 GL previews, smooth cap normals and raised/shortened visor profiles, soften skin/shadow balance, refine eyes and cheeks, vector jersey lettering with mipmaps and trim. Original chibi model and delivery/strike-zone coordinates retained. No imported commercial character models.
- Sectioned, deterministic instanced crowd with matching head/body height, side-terrace fans, visible aisles, upper-deck trim, padding seams, night/day lighting and more natural turf colors. Animated supporter flags and scoreboard accent for scoring. Low-quality crowd remains 1200; standard 2616 and high 3888, with simplified distant fielder spheres at economy/standard. Economy scales only 3D resolution to 80%; no physics or HUD resolution changes. Actual FPS/thermal gains not measured.
- Non-blocking pre-delivery player introduction and home-run distance/exit-velocity highlight; original touch release and live camera are unchanged. Replay adds optional alternate dugout/elevated camera, restoring the saved live camera on exit. Original replay angle is default. This is not an automatic cinematic cutscene.
- Crowd bed adapts to game pressure and home-run cheer volume using existing credited tracks. Native bench button moved to header to reduce wheel overlap. Added tests for visual geometry, aisle spacing, jersey art, quality settings and replay restoration; GL captures for standard/high/economy and highlight/alternate framing. Device testing and actual comparison with the complete Web version remain outstanding.

## 0.16.0 / CLASSIC MODE EXPANSION

- Three independent exhibition save slots (legacy file remains slot 1) plus a dedicated six-club round-robin league save. The player plays five actual games as the away side; the ten CPU-only games use a reproducible simplified rating-based score simulation, not the pitch engine. Standings use 3/1/0 points, run difference, runs scored, club ID. Tournament setup snapshots the saved club order; each fixture uses a fresh roster, injuries and fatigue do not carry over. No reset of an unfinished tournament in this version.
- Each completed actual game is archived by stable match ID, with a recoverable index and full snapshot, so repeat saves do not double count. A completed save must archive successfully before it can be overwritten. Legacy saves retain scores; only recorded individual stats are used. Career totals aggregate stored completed real-played games, including league games, excluding CPU-only simulated results. Storage grows with completed matches; no cloud sync or export yet.
- Native club hub: league/schedule/standings, history with detailed scorecards, career totals by club and player, searchable-by-club/sortable existing 180-player database. Per-club persistent batting/pitching order, archive match and count/player filters in LAB. The roster itself remains the existing fixed CPBL-derived data; no NPB/KBO import or fresh player records. Existing field input/physics untouched.
- Added regression checks for schedule uniqueness, deterministic CPU scores, stable IDs, history idempotence, separate slots, legacy migration, lineup persistence, and hub/LAB screens. Device test and performance measurement outstanding.

## 0.17.0 / PENNANT & SEASON SYSTEM

- Fixed 0.16.0 JSON float/int mismatches in tournament config and archive indexes. No save deletion.
- Independent pennant slot: 10/30/60 user fixtures (30/90/180 total league games), 3/5/9 innings, annual standings, paginated schedule and previous-year results. Other clubs use deterministic approximate CPU scores. User plays all own games.
- Previous three rounds' recorded workload affects pitcher starting stamina; deterministic game condition adjusts batting/pitching ratings. CPU opponents select rosters and rotation by condition, ratings and workload. Manual/auto pitcher selection and auto batting selection. Frozen modifiers on match resume. Other modes unchanged.
- Club-only actual-stat title rankings for batting average, HR, RBI, SB, K and innings. Same club carries over to next year with bounded performance-based game progression, not real-player forecasts. No league-wide awards, full CPU simulations, injuries, contracts or age-based growth yet. Added progression regression tests and pennant visual capture; real-device validation remains outstanding.

## 0.18.0 / STAGE 1 — GRAPHICS & DESIGN

[Stage 1 implementation and remaining validation](docs/STAGE_1_GRAPHICS.md). Native GLBs, artwork and source seating metadata are generated from the pinned Web v323 files at build time. Godot runs them offline. To build locally, check out Web commit `496de56e013247e0a0bbe33febdc9d37eab91d0f` separately, then run in `android-godot/tools`: `npm install --no-save --no-package-lock playwright@1.56.1 three@0.170.0`, `npx playwright install chromium`, `node export_web_visuals.mjs /absolute/path/to/dist ../assets/generated all`. Open Godot and import. The previous procedural parks remain a development fallback if assets have not been generated. No WebView, server connection or JS is used in the Android app.


## 0.18.1 / STAGE 1 — COLOR & LIGHTING FIX

v0.18.0のWeb/Android描画比較で確認した球場インスタンス色の欠落を修正。芝・土の色、照明と影を調整し、出力GLBと比較画像の検証を強化。工程1の検証継続中。詳細は [工程1](docs/STAGE_1_GRAPHICS.md) と [移植計画](PORTING_PLAN.md)。
