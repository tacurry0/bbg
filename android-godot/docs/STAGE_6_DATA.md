# Stage 6 data migration / 6-01
Baseline Web 496de56e013247e0a0bbe33febdc9d37eab91d0f; Android published v0.24.0. User authorized handoff with stage 5 acceptance deferred; 4/8 (50%) unchanged.

## Static source inventory
| League | Clubs | Base batters/pitchers | Added batters/pitchers | Input subtotal |
|---|---:|---:|---:|---:|
| CPBL | 6 | 96/84 | 96/101 | 377 |
| NPB incl. 2 farm clubs | 14 | 224/196 | 147/230 | 797 |
| KBO | 10 | 160/140 | 40/60 | 400 |
| APBC | 4 | 59/58 | 8/2 reserves | 117 active + 10 reserve |
Raw input subtotal 1691 active + 10 reserves, not final runtime count. opening-lineups-2026.js adds/proxies players and overrides starters; custom-teams.js creates four default derived clubs; dream-teams.js derives four league groups referencing existing identities. No double counting derived players as distinct real people. Runtime registry/duplicate audit pending.

## Sources and loading order
Read index.html pinned scripts: ratings-data.js (2026 CPBL Joybomb records and tracking), pitching-expansion-2026.js, batting-expansion-2026.js, players.js, pro-parks.js, apbc-data.js (individual sourced records), npb-data.js + npb-rosters.js (NPB official first/farm results), kbo-data.js + kbo-rosters.js (KBO official results), opening-lineups-2026.js (official opening order and DH adaptation), custom-teams.js, matchup-data.js (measured splits; missing null), dream-teams.js. Also audit stadium-editor, uniform-editor, league-editor, share-codes, match-presets and squad in later items. Source file hashes and runtime registry export still pending. Source declarations are not independent verification of real-world stats.

## Compatibility contract
rosters.gd players() clamps club to 0..5; profile_id returns array index; batting/pitching orders expect 9/3 indices. MatchSave uses existing user:// JSON and snapshot/restore with backup; do not mutate current save schema or existing roster_data.gd in 6-01. legacy_roster_map.json matches every existing player by exact frozen CPBL source name, number, role and index; web IDs differ (o/f prefix, 1-based elsewhere). Preserve original slots and legacy IDs; never resolve numeric old ID as new list index. Append new clubs/players only after validating all consumers (match, archives, records, season, cup, presets). Separate stable source ID and membership key; derived rosters may reference same player. Keep original data and backup; no destructive migration. Do not collapse two-way roles, namesakes or national team copies by name.

## Proposed schema v1
Club: source_id, league, name, short, logo, park, colors, source, roster role arrays, opening lineup IDs, source metadata. Player: source_id, club_id, role, membership_key, legacy slot/ID if verified, name/nativeName, number, hand/throwHand, positions, form, traits, abilities, pitches, raw source evidence. Preserve raw stats, period, level, URL, confidence, estimates, provisional flags, velocityEvidence, pitchDetails, matchupEvidence, positionEvidence and pitchEvidence; unknown null stays null, actual 0 stays 0, game estimates separately labeled. Numeric ability is derived/game rating, not measured statistic. Unknown pitch speed or handedness fallback must remain flagged. Do not overwrite existing roster or records with raw Web IDs. Export deterministic JSON from pinned runtime registry; validate unique club and per-role membership keys, source IDs, lineup references and source fields; compare 180 legacy aliases and snapshot regression before enabling live registry.

## Status
6-01 initial static inventory and all 180 identity matches verified during creation of map. Runtime registration count, final source manifest/hash, complete duplicate/evidence audit and lightweight regression pending; 6-01 not checked complete. No game code/version/APK change.

## 6-01 runtime inventory pipeline
Added isolated Node VM executing pinned roster registration scripts in source order with empty in-memory storage. Export raw player evidence, club metadata and role-qualified membership keys, SHA-256 input manifest, counts, missing evidence diagnostics and opening lineup checks. Validate all 180 legacy identity aliases. Expected 34 base clubs + four default custom + four dream; derived memberships are not unique persons. Fail on duplicate membership or broken lineup reference; retain audit artifact. CI pending; no live registry/save/version changes.

## 6-01 runtime result / 6-02 start
#47602078512 PASS. CPBL 192 B/186 P; NPB 379/430; KBO 210/201; APBC 59/58 +10 reserve; custom 106/120; dream 96/40. Total 42 clubs, 2077 active memberships plus 10 reserves (2087 total); derived memberships not distinct people. All 180 aliases matched, no duplicate membership/unknown lineup issue, no missing stats object/source field. All memberships flagged with some estimated fields; source presence is not independent evidence verification. Artifact 15966824735. 6-01 complete at inventory scope. 6-02 begins with separate registry generator and native reader, without enabling new clubs in gameplay or altering old saves. Next connect league UI and stable club slots after validation.

## 6-02 native reader verification
Catalog generator #47602262944 passed (34 clubs, 1725 memberships); engine quick skipped. Add read-only league, slot, presentation metadata and role lookup to native reader; test actual generated JSON in Godot 4.6 including all 180 legacy IDs/names/numbers and all club park/color fields. Export filter permits catalog when generated; milestone generation and logo/kit assets, UI/live gameplay wiring remain pending. No changes to legacy save paths or gameplay registry. Native CI pending.

## 6-02 native reader retry
#47602650742 failed: 179 legacy number comparisons, no other reported test errors. Likely Godot JSON numeric float vs GDScript integer string formatting; compare validated integral numeric keys rather than raw str() while retaining source data and original number display. Reject fractional, malformed and missing numbers; log IDs and values on mismatch. No gameplay or save changes. Re-run roster quick; do not advance before success.

## 6-02 league selector preview
#47602947038 PASS after JSON integral number comparison fix. Add league browse to existing team picker (legacy six playable; CPBL/NPB/KBO/APBC read-only until gameplay and save migration). Cards show Web club names/marks/colors and park ID in tooltip; no real logo image or kit mesh yet. Add menu quick assertions for 6/14/10/4 counts, disabled unmigrated entries, unchanged legacy draft, legacy fallback. Generate catalog in UI quick and full milestone build, include native catalog test in full suite. No version bump or APK trigger. CI pending.

## 6-02 source logos and home venue lookup
#47603242333 UI quick passed including generated catalog, navigation, match panels and capture/pair artifact. Copy original 34 club logo files from pinned Web assets, hash each, store native resource path; reject missing/unsafe paths. Use actual logo TextureRect on read-only imported cards with text fallback, map home park ID to exact existing native index and show venue name in tooltip (unknown explicitly unmapped). UI quick asserts logo node and mapping metadata; full and inventory generators include assets. No live roster or kit changes. CI pending.

## 6-02 Web uniform presets
#47603548860 roster/logo and #47603548906 UI quick both passed. Add pinned uniform-editor.js to inventory execution and source hashes; export exact default home/away kits for 34 base clubs (68 presets), validate eleven colors, five pattern types and wordmark/font/number metadata. Native adapter converts color strings to Color, retains raw metadata, maps capMark to mark and supplies short for existing JerseyArt/Athlete interface. Native test generates all 68 jersey and pants textures and checks dimensions and source shirt/capMark; does not prove rendered visual equivalence or connect live matches. Existing legacy kits and saves unchanged. CI pending.

## 6-02 isolated engine profile adapter
#47603951770 PASS (68 uniform presets, native raster checks). Introduce isolated engine-facing profiles for 1715 active base memberships; preserve legacy ID aliases, raw evidence and source pitch repertoire, convert supported pitch keys/details, report unsupported pitch types separately, map source starting lineup/starting pitcher to preserved indices with deterministic bench fill. Native catalog test checks all active profiles and lineup bounds. No live roster/Clubs change, save or archive mutation. Unsupported pitch physics and actual match integration remain pending. CI pending.

## 6-02 isolated MatchState integration
#47604245532 PASS. Explicit in-memory preview registry assigns imported clubs IDs 6..39 (separate CPBL from legacy fictional slots 0..5); Clubs.kit and Rosters.players access imported source only while preview enabled. MatchState.configure_imported_preview validates orders and resolves actual batter/pitcher/defense. All 34 clubs exercised via native catalog test; persistent restore intentionally rejects preview IDs, existing UI/save/records unchanged. This is engine-only integration, not user-playable. CI pending. Next audit all direct CLUBS indexing and save/archive/progression consumers before enabling actual selection.

## 6-02 match presentation / persistence guard
#47604439647 engine and #47604439630 catalog both PASS. Replace direct legacy club array indexing in match intro/HUD/inning break and clubhouse bench/result with unified display_row for imported preview. Reject imported preview IDs at MatchSave.save before ID assignment or disk/archive writes; tests cover all 34 preview identities and display names. Actual user match launch remains disabled until a separate safe session path and scene regression are added. CI pending.

## 6-02 isolated scene session bridge
#47604911095 catalog PASS; #47604911088 engine pending at start. Match scene consumes a one-shot in-memory MatchState from tree metadata, validates preview IDs, selects mapped home venue without saving graphics settings, and routes all match checkpoint calls to a no-op success for preview only. Exit clears preview and returns to menu without archive or disk writes. Menu provides separate one-inning session constructor, but no public launch button yet: next add scene smoke (play/bench/result/exit) and only then enable UI. Existing normal match save path untouched. CI pending.

## 6-02 imported scene regression
#47605278794 job completed success. Add dedicated isolated user-data scene test using NPB slots 12/13, legacy saved fixture, one-shot session metadata, actual actors/kit/venue selection, pitch/contact/result callbacks, relief, result panel and exit. Compare legacy saved snapshot at play/result/exit; final panel is forced for test coverage rather than full inning simulation. User launch still disabled pending this test. CI pending.

## 6-02 scoreboard regression correction
#47605634542 failed only in scene test: two SCRIPT ERRORs at inning_board.gd:21 (legacy array index 12) during final board and clubhouse result. Live play, relief and save-isolation assertions reached PASS but log gate correctly rejected errors. Replace direct indexing with display_row and fit long team short labels to the score column. Add all 34 imported ID scoreboard checks (live and final) and explicit final scene row checks; trigger inventory CI on board edits. User launch stays disabled until clean scene CI. No persistent save changes.

## 6-02 user-accessible isolated exhibition
#47605978966 PASS including clean scene log and scoreboard. Enable imported league cards to open a separate preview confirmation with all 33 other imported opponents, 1–9 innings, clear no-save warning. Launch one-shot session through existing loading screen, no legacy selector/draft writes. Clear pending session and registry if load fails. UI test checks selectable cards, preview page/footer, opponent count, innings and legacy draft preservation. Full menu-to-scene launch and whole-game regression remain pending; persistent save still disabled. CI pending.

## 6-02 menu launch regression correction
#47606372688 catalog/session PASS; #47606372639 UI failed at menu_ui_test.gd:92 because the new local `card` collided with a subsequent loop variable. Rename to preview_card. Expand isolated scene test to exercise actual menu league filter, NPB card, opponent selection, innings and footer start, threaded scene transition, then existing pitch/contact/relief/result/exit and save checks. Full natural game completion remains pending. CI pending.

## 6-02 natural game-state completion
#47606576351 menu-to-match scene test passed; UI #47606576343 still in progress at start. Replace forced finished flag in imported session integration with bounded deterministic OUT/HR events sent through actual finish_pitch callback, verify half transition, natural finish, automatic final scoreboard, one pitch record per callback, and unchanged legacy save after every result. The initial live physics hit is retained; subsequent outcomes are injected for deterministic adjudication rather than manually simulated swings. CI pending. Persistent imported save/record migration remains separate.

## 6-02 persistence integration candidate
#47606859637 and #47606576343 success. Separate imported current/history filenames, stable ordered identity fingerprint, full MatchState validation, dedicated resume, archive idempotence and totals using existing BoxScore aggregation. Legacy writer still rejects imported IDs. Imported records are local simulated game results, not source real statistics. CI pending; do not mark 6-02 complete before tests. Source estimates and raw fields retained; 6-03 follows verified storage.

## 6-02 persistence regression correction
#47617112240 UI PASS; #47617112284 failed at native reader: historical test expected imported restore rejection even though matching identity is now intentionally restorable. Replace with positive matching-key and negative missing/wrong-key tests for all 34 clubs; retain legacy writer rejection. Explicitly reject imported identity in legacy slot reader even while catalog is active; require imported club identities at dedicated current/history read and record boundaries. Inventory CI now triggers on save/state changes. Scene persistence test was skipped in failed run; no completion claim until rerun.

## 6-02 dedicated records viewer
#47618928042 passed matching-key restore, isolated scene persistence and cumulative batting totals; #47617112240 UI passed. Add dedicated imported cumulative records viewer reachable from home; uses existing saved game totals, explicitly labels simulated results, lists all 34 clubs, releases temporary registry after reading. Extend scene regression to open viewer after match and check populated records. UI presentation and new regression pending. No legacy record merges. 6-02 remains open until viewer tests pass; 6-03 is next.

## 6-02 closure / 6-03 evidence boundary
#47619953096 and #47619953192 PASS. Close 6-02 automatic gates: 34 imported base clubs plus retained six legacy clubs, kit/logo/venue, isolated saved exhibition, cumulative records viewer. Device acceptance remains open; broader ID migration and custom/dream teams remain 6-07/6-04. Start 6-03 by exposing a separate evidence view: original source stats, explicitly non-estimated source splits (null stays null), sampled pitch measurements only with source/count, original position/pitch evidence, game ratings and estimation flags. All 1715 active memberships tested for classification and exact split preservation; synthetic null/zero and estimated-split fixtures. No live ability rebalance yet. CI pending.

## 6-03 individual pitch adapter
#47620601725 PASS. Source pitchDetails uses camelCase breakScale but native Match.begin_delivery consumes break_scale; add explicit alias while keeping original source details, measured/estimated flags and speed intact. Catalog regression now drives BallSim.start_pitch for every supported imported repertoire entry, checks source speed and break scale equality and finite pitch trajectories. No legacy roster changes, no unsupported pitch substitution or claim of full repertoire parity. Next audit Web extra pitch identifiers, exact motion and traits. CI pending.

## 6-03 full repertoire candidate
#47621687007 PASS. Enable 21 pinned Web pitch IDs in native catalog, BallSim registry and pitch log; retain legacy neutral six repertoire and CPU default selection. Imported CPU selection uses existing allowed repertoire guard. Pitch wheel retains six-slot display for legacy, switches to compact grid when imported repertoire has extra IDs. Extra spin vectors are placeholders for ancillary spin display; actual pitch trajectory uses WebPitch model. Practice remains legacy six visible buttons by default. Regression pending; audit other pitch validators and visual layout before completion.

## 6-03 21-pitch integration follow-up
#47623283250 roster, #47623283196 UI and #47623283243 visual parity PASS; dedicated engine quick skipped. Replace 15 temporary visual spin axes with deterministic game-derived directions from pinned Web bx/by and nominal RPM (not measured axes); preserve original six. Guard hidden/disabled pitch wheel picks. Add all-21 registry, handedness, speed, spin magnitude, single-pitch CPU repertoire and snapshot tests. CI pending. No claim of actual measured spin axis or device visual acceptance.

## 6-03 pitch ledger fixture correction
#47624899589 failed on all 21 pitch ledger assertions, including original six; PitchLog.normalize requires boolean projected and swing, and the new fixture omitted projected. Supply projected=false for the synthetic plate crossing, assert actual one-entry ledger and restored pitch identity rather than accepting an empty snapshot. Do not relax production validation. Engine quick skipped. CI pending; next ability/form/trait integration after green.

## 6-03 matchup and motion identity
#47626580272 PASS all 21 pitch ledger/restore cases. Connect imported batter matchup ratings to live swing/bunt and CPU swing decisions: pinned Web observed split shrinkage (sample/(sample+120)), null SLG no power adjustment, late RISP RBI/PA-derived clutch, missing/insufficient splits use explicitly game-estimated platoon, never fabricate observed stats. Legacy profiles bypass new calculation. Form/gait fallback now uses Web source ID rather than legacy alias; explicit forms still take precedence. Tests cover numeric split, null, fallback, immutability and motion identity. Career/condition/adaptation and trait-specific launch/exit effects not yet ported; no full parity claim. CI pending.

## 6-03 live trait contact / regression
#47627318222 and #47627318266 PASS; #47626580272 PASS all 21 pitch ledger/restore cases (rechecked, not rerun). Commit 5e1b485 forwards imported long-ball trait to existing Web contact model, preserving legacy defaults; UI #47627725857 and roster #47627725913 were still running at inspection. Add direct BallSim contact fixtures for user/CPU, normal/strong swing, long-ball +3 deg only on strong swing, unchanged exit speed, and clutch model +1.5 m/s (5.4 km/h) with unchanged angle. Clutch is not yet enabled in live play. No save or roster schema changes. Dedicated regression CI pending; defense, condition/adaptation and detail UI remain open.

## 6-03 source trait and defense fit
#47627804813 PASS contact fixtures; #47627725857 still running at inspection. Pinned Web dist/game.js fielder(pos) applies 0.55 field for out-of-position catcher, 0.74 otherwise, 0.85 arm; live exitSpeed adds 1.5 m/s only for trait 勝負強い with RISP. Connect imported-only transient profiles to field configuration, catcher loose pitch skill and catcher arm; keep defense_order identity unmodified for records. Connect trait exit speed to live swing. Add fit, immutability and clutch gates. No save schema changes. Remaining catcher call sites, batSize clutch contact margin, condition/adaptation and details not completed. CI pending.

## 6-03 regression parse repair and clutch aim
#47627933976 failed at imported_roster_catalog_test.gd duplicate local original (line 127); catalog generation passed, scene test skipped. Rename defender fixture copy only, preserve assertions. Apply catcher fit to remaining steal probability call. Web batSize adds .08 for trait or positive RBI/PA proxy with RISP; map this to relative multiplier of native contact scale for swing/CPU decision (native tolerance clamp retained, not exact Web ellipse parity), exclude bunt and legacy. Add gate and sample tests. Condition and adaptation remain open. CI pending; no save changes.

## 6-03 condition and CPU adaptation candidate
#47628030117 PASS repaired fixture and scene; UI #47628030020 pending. Port Web conditionForSeed explicit override and deterministic FNV UTF-16 distribution; normal exhibition has no random seed per Web. Apply explicit condition and last-six committed pitches for CPU batter matchup, cap 6, side and stable batter index isolated; derive from persisted pitch ledger rather than new save fields. No manual batting adaptation, no legacy rating changes. Fixture/career condition seed and pitcher/field condition integration remain open; ledger truncation beyond 4096 may lose very old memory. Tests added; CI pending.

## 6-03 pitcher/field condition and adaptation restore
#47628152876 PASS; UI #47628152908 was running at inspection. Connect transient imported pitcher control (+condition*3, Web clamp 0..99) to native control scale for manual/CPU pitch paths; pass resolved imported condition into existing FieldPlay condition input. Preserve old profiles and existing season modifiers. Add nonzero two-pitch adaptation snapshot/restore test plus all-21 parity checks. Fixture/career seed wiring remains deferred until those mode paths can be identified, ordinary imported exhibition remains neutral unless explicit source condition. No persistent fields added. CI pending.

## 6-03 imported player directory candidate
#47628286947 PASS pitcher/field condition and adaptation restore. Add read-only home directory and selected imported club roster link, list all active batter/pitcher profiles, separate game ratings/traits/forms/pitch settings from sourced stats, observed splits and sampled speeds with missing values shown as unknown. No registry activation or save writes. Initial UI uses existing menu widgets; dedicated navigation assertions and visual review remain pending. CI pending; fixture/career seed and final integration remain open.

## 6-03 directory UI regression candidate
#47628397034 PASS. Add explicit navigation regression from imported setup to roster and both batter/pitcher detail, separated evidence headings and footer checks at three viewport sizes, legacy draft unchanged. Add Japanese labels for common source stat keys, keep unknown keys and null handling. Home directory remains read-only. Actual capture review and source screen comparison pending; fixture/career seed remains open. CI pending.

## 6-03 directory visual comparison candidate
#47628524072 PASS all roster and isolated scene steps; #47628524083 running at inspection. Extend native portrait capture with directory club list, roster, batter and pitcher evidence detail; extend pinned Web Playwright cases via clubhouse, directory club/player and pitcher tab; pair ten cases in two rows of five pairs. The first CPBL club and representative players are used, not guaranteed identical player ordering. Captures and human visual review pending, no game/save logic change. Fixture/career seed remains open.

## 6-03 directory interaction candidate
#47628524083 navigation, match panels and native capture passed before comparison cancellation; #47628663071 still running at inspection. Add four league selectors with two-column clubs, starter/bench/pitcher filters, name/number/position search and registration/number/name sort; tests cover role, empty result and ascending numbers. No NFKC normalization, rating sort, previous/next or exact Web visual parity yet. No save changes. CI pending.

## 6-03 directory overall and navigation
#47628806552 PASS; UI #47628806541 running at inspection. Port exact pinned squad.js overall weights and JS rounding for each role, display game-only grade and number, sort descending by overall, and navigate previous/next within current filtered order by replacing detail page. Add numeric formula fixtures and UI order/navigation checks. No save changes. Unicode normalization, visual review and fixture seed remain open. CI pending.

## 6-03 directory search normalization
#47628946249 PASS overall and isolated match regression. #47628806541 passed navigation, match UI and native capture before cancellation of Web comparison; #47628946253 running at inspection. Fold full-width ASCII, ideographic space, half-width katakana and common combining kana marks for search only. Preserve source names and IDs; not full NFKC. Add normalization and fullwidth numeric UI fixtures. No gameplay/save changes. Final UI comparison still pending; avoid superseding latest UI run before comparison completes. Fixture seed remains open.

## 6-03 visual improvement candidate
#47629078343 and #47629078340 PASS; artifact 15978802073 contains actual 10-pair capture. Improve directory club cards using source logos and existing team_card, light roster buttons, large colored overall rank, individual ability gauges, two-column sourced stat cards. Keep evidence labels, nulls, source URLs and existing navigation. Add UI assertions. No gameplay or save changes. New visual review and fixture seed remain open. CI pending.

## 6-03 visual follow-up
#47629441870 and #47629441884 PASS including all ten Web/native pairs, artifact 15979575379. Inspect actual batter detail: large overall rating and gauges present, but integer counts show .0, some source keys untranslated and cards lack strong borders. Add card outlines, source stat labels and key-specific number formatting (null remains unknown). No source values, gameplay or save changes. Fixture/career condition seed remains unconnected; do not claim completion. CI pending.

## 6-03 fixture condition seed foundation
#47629929186 and #47629929071 PASS. Add optional bounded fixture seed to imported configuration and menu session factory, restore with neutral default for old saves, reject seeded legacy-only snapshots, suppress random seed per side when existing season form modifiers exist. Forward seed to batter, pitcher and field profiles in live match. Test seeded snapshot roundtrip, legacy defaults, invalid seed and season overlap. No official fixture scheduler caller yet; ordinary exhibition stays unseeded. CI pending, formal 6-03 remains open.

## 6-03 integration gate
#47630484174 roster/seed and #47630484222 UI/Web comparison PASS. Engine quick #47630484194 skipped by workflow selector. Add explicit old legacy snapshot/forged seed/invalid seed coverage to match_state_test; include that test in engine workflow path triggers and run engine-only gate. Ordinary exhibition stays neutral. Actual imported fixture/career scheduler does not belong to 6-03: PORTING_PLAN 8-02 and 8-04 own that integration. Carry explicit requirements to pass stable fixture/career seed to make_imported_session, verify actual schedule/resume and avoid duplicate existing form. No completion until engine gate succeeds. No new gameplay or save changes in this commit.

## 6-03 engine gate follow-up
#47631317404 FAIL at ball_sim_test: SLOWBALL ends; form motion passed, later gates skipped. Fixed test used 240 ticks (2s), but Web slowball 90 km/h reference duration = 900*148/(124+(90-124)*1.22) ms = ~1.612s, and terminal u=1.24 is ~1.999s; actual spec speed can be lower than the raw row because Web spec uses velocity/movement inputs. Use the actual reference duration and terminal u plus two ticks, independently cap default-duration budget at 360 ticks, explicitly assert done and TAKE as well as plate accuracy. Do not change physics. Engine-only rerun required before closure.

## 6-03 engine gate trigger repair
The push aa11005 had no workflow runs: android-engine-quick path filters omitted ball_sim_test.gd. Add that test path and touch workflow with [engine-only] so the corrected slowball test and all existing parity gates execute. No gameplay or save change. Keep 6-03 open until the rerun passes.

## 6-03 scene integration repair
#47632810658 failed after form, physics and match state passed. scene_smoke_test expected six allocated pitch buttons although PitchWheel allocates all 21 and shows active repertoire only. LAB _ready line 69 used a six-key name dictionary against expanded PitchLog.KINDS, followed by nil content access in smoke test. Share PitchWheel.NAMES for selector and history, safe fallback, assert all keys and visible repertoire, exercise every LAB filter and guard missing controls to fail cleanly. No changes to physical simulation or saves. Engine-only gate pending.

## 6-03 closure / 6-04 staging
#47633642136 PASS: import, form, physics, match state, scene smoke, engine input, menu, same-case rules, physics and browser pointer comparisons. Close 6-03 automated scope; retain physical device acceptance and 8-02/8-04 schedule seed caller requirements. Start 6-04 with isolated derived_roster_staging.json from pinned registry: explicit 4 custom + 4 dream IDs, slots 34..41 / proposed engine IDs 40..47, 226+136 memberships, role-qualified unique keys and starter references. Existing schema-1 live catalog remains 34 clubs / 1725 memberships; old IDs/saves untouched. Staging manifest not playable. Need reader/identity/save bounds, derived uniforms, logos, parks, models and UI before enabling. CI pending.

## 6-04 native staging reader
#47634257750 PASS, including separate staged manifest and legacy session. Add read-only Godot staging reader with pinned source, fixed IDs/slots, membership/raw ID, lineup and group count checks. Reuse existing profile and starting-order adapters, test all eight derived clubs and malformed manifest rejection. Keep base fingerprint and live catalog unchanged; no new playable IDs or save-bound expansion yet. Inventory CI copies staging JSON for native tests. Other workflows may not supply the staging manifest; ensure their tests remain compatible before milestone. CI pending.

## 6-04 derived kit and logo staging
#47634683196 generation/separation PASS, native reader still running at start. Export pinned NightUniforms.defaultKit for all eight derived clubs (16 home/away kits); keep base preset checks unchanged. Copy actual four custom logos using existing guarded asset path and SHA-256 handling, retain null logo for dream clubs (source has none). Serialize staging after logo metadata is attached. Native tests validate kit conversion and jersey/pants raster generation and logo metadata. No live gameplay or save changes. Custom venue/model and packaging integration remain pending.

## 6-04 special park extraction
#47635299366 generation and separation succeeded; native step cancelled, not a pass. Export all eight pinned character venue presets with source spec, 97 fair fence radius/height samples, 361 full-boundary samples, source outline and decal placement. Validate positive finite samples and home references. Copy actual source art into separate hash-named park_art directory with path checks and SHA-256, write special_park_staging.json. Native rendering/physics conversion and package inclusion remain pending; existing catalog/save untouched. CI pending.

## 6-04 native special park staging reader
#47637122085 generation/separation succeeded; native step in progress. Add standalone Godot loader with fixed preset IDs, pinned source, finite positive radius/height samples, closed boundary, outline and hash-named asset validation. Provide native angle interpolation and mirrored outline adapter, explicitly sampled approximation rather than analytical parity. Test every sample of eight parks, hash actual copied art, reject corrupted data. Live stadium mesh, collisions and match selection remain unchanged. CI pending.

## 6-04 isolated special park 3D mesh
#47637720790 generation succeeded; native reader pending at start. Add standalone Node3D builder using 361 radial boundary points, 97 fair fence samples with per-point heights, warning track and source-colored materials. Decode hash-verified original SVG/PNG/WebP art, clip decal polygons to native field footprint, preserve source UV orientation. Native regression instantiates all eight meshes, checks sample counts, fence dimensions, texture presence and art counts. Headless structural test only, no screenshot or real-device claim. Live stadium selection, infield/stands/lighting and collision connection remain pending. Add explicit 120s timeout to prior native reader so script errors cannot stall the job. CI pending.

## 6-04 special venue facilities and physics adapter
#47639622401 failed at imported_roster_catalog.gd:55 (inferred string plus Variant role); explicitly type key and convert role. Extend isolated mesh with source-colored infield cutouts/diamond, mound/bases/foul lines/poles, batched seat terraces, configurable light towers and key light, source board dimensions and score update. Convert native-order staging samples into existing ParkPhysics source order by reversing arrays once, pass same geometry to BallSim.configure_park in regression. All 8 parks test 97 radius/height pairs, 361 boundary points, actual above-wall home run and below-wall rebound, facilities and scoreboard update. Prototype facilities not visual parity, no live scene registration or actual on-device capture. CI pending.

## 6-04 isolated derived live match connection
#47641082361 PASS for roster, facilities and physics. Connect separate derived registry to actual menu and match scene using IDs 40..47, retain base identity and prohibit any derived session writes; legacy and existing imported persistence unchanged. Source customModel/mascot and dream-custom teamId select existing pinned GLB mascot rigs on batter, pitcher, catcher, fielders and runners. Special home park uses staged mesh, same physics and live board text. Missing generated assets remain a packaging/visual verification gap; derived persistence and full directory not enabled. CI pending.

## 6-04 derived persistence and UI integration
Dedicated derived match/history filenames, separate identity derived from base+derived membership keys, restore range 47 guarded by registry and identity. Legacy and imported filenames and base identity retained. Menu adds derived resume, separate simulated totals, directory groups, and fixes UI regression expectation for seven filters. Export includes generated manifests/raw art; roster CI generates original mascot GLBs and copies logos/art before import. Actual APK production workflow not yet verified. CI pending.

## 6-04 final regression fixes
#47643623280 failed because exporter resolves Three.js from tools/node_modules but npm installed at repository root; install under tools and assert exporter file before launch. #47643623272 failed because opponent fixture expected 33 despite 42 imported teams; assert 41 when derived catalog exists and retain 33/legacy fallback. Extend actual imported scene regression with custom 40 vs 43, live contact, mascot and home-park checks, natural match completion, checkpoint/archive/totals/idempotence, menu resume and byte hashes of pre-existing non-derived JSON save files including backups. CI pending; APK inspection and official closure not claimed.

## 6-04 APK sidecar verification retry
#47647973011 full regression, previews, APK export and v2/v3 signature passed; verifier stopped at missing .remap for custom-team-mochinyami.svg. #47647973109 correctly refused publication. Godot imported SVG/GLB normally uses .import sidecars; prior verifier accepted only .remap. Accept both formats, resolve only actual [remap] paths and require every referenced APK payload nonempty. Raw source is accepted only if no sidecar exists and source entry is nonempty. Print resolution evidence for each model/logo and retain inspection log even on failure. Failed APK was not uploaded so actual absence versus sidecar mismatch cannot yet be conclusively determined. No gameplay or save changes. Retry same unpublished v0.24.1 milestone.

## 6-05 isolated editor foundation
Web custom-teams.js validates source roster deltas (b/p fields, velocity 100–165, other ratings 1–99), stadium-editor.js bounds dimensions and options. Native adds independent nb-edit-team/park IDs, pinned source membership fingerprint, strict allowlist, explicit user-game ratings separate from original evidence, bounded NBEDIT1 native-only share envelope with corruption detection, isolated recoverable library, duplicate import rejection, and lightweight tests. No existing IDs, source catalogs or save paths modified. UI editing, actual custom park physics/render integration, match integration and Web share compatibility remain open. CI pending.

6-05 editor UI: #47652809065 failed Japanese round-trip dictionary comparison (JSON numeric type differences suspected); test explicitly checks restored name/ID/rating. Home menu links isolated editor, source club/member picker, user rating and read-only evidence, park fields, save/reopen, native share paste/copy/import with duplicate rejection; UI quick added. Runtime match/park geometry and Web share parity pending. No save schema changes.
