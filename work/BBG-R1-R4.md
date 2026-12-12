# R1 input / R4 pitching and contact — v383 progress

Base: `34eb1bce704ebc2aa8061bf808d1417c5d71635b` (v382). Shared branch: `feat/web-seven-rounds-v383`.

## Resume point

- All owned runtime implementations are present. Focused input/physics tests and 32 complete ordinary matches passed.
- Latest fixes: `thumb-controls.cjs`, `career-start-v126.cjs`, `defense-control-v304.cjs` pass. The defense fixture also passes when compiled against the untouched v382 engine.
- Continuation status: two real app clients completed both host roles in Canvas mode (28 checks, final scores 0–1 / 0–2; the earlier 0–2 / 0–3 run is retained in online-quality-canvas-original-v383.json); legacy pregame/pause/bench/ABS/replay also PASS in Canvas. Default low/high WebGL failed after an observed ~38 s guest event-loop stall; default WebGL pregame failed waiting for pause UI. These are explicitly failed/unverified WebGL runs, not silently promoted to PASS. Canonical evidence: `work/online-quality-canvas-v383.json`, `work/online-quality-webgl-v383.json`, `work/online-pregame-webgl-v383.json`.
- Latest stage-scoped low/standard WebGL attempt failed the 30 s first-field gate while the authority was still in windup (566.7 ms); guest had a 9.395 s long task and automatic epoch recovery. No first-contact or full-WebGL match PASS is claimed. Further local WebGL retries stopped. See `work/BBG-online-verification.md` for stage budgets and precise verified/unverified scope.
- Final local checks completed: stage-scoped Canvas full flow **PASS, exit 0, 28 checks**, and targeted pregame Canvas **PASS, exit 0**, including both endpoint skip/ACK paths. Reports: `work/online-quality-canvas-v383.json` and `work/online-pregame-canvas-v383.json`. All owned browsers are closed; GPU handed to R2. Root repeated the complete final runtime sweep after all late R2/R3/R9 details: 231 tests, 150 PASS / 81 baseline FAIL / 0 new FAIL. Both final corrections are fixture-only; runtime remains frozen.
- Root owns release, index/SW script references, version pins, overall browser/PWA checks, GitHub merge and Pages publication. No commit, merge or release is claimed in this lane.
- R2/R3 agent owns final contact-point visual handoff and observational gaze. R6/R9 agent owns contact sound, haptics, replay and cut-policy implementation; coordination hooks below are installed.

## Implemented item register

| ID | Implemented production behavior | Validation and limits |
|---|---|---|
| R1-01 | Reproduced v382 before correction, then exercised the new app input path rather than sending precomputed delta to attempt. | Old 281-case sweep: max spray difference 18°, 12 contact/miss differences, 8 perfect differences. New production handlers: 2,256 Hz/assist/windup comparisons pass. Root adds a real browser pointer event inspection. |
| R1-02 | Event data passes through canvas pointer release, swing-button pointerdown, keyboard and detail=0 click. Final release position is applied once. Coalesced samples must be recent and finite. Game/pitch/count/half/at-bat/epoch/pitcher identity, pointer identity, active modal/pause and module generation guard held gestures. | Tests cover mouse/pen/touch/thumb offsets, keyboard/AT, cancellation/lost capture/second finger/blur/resize/visibility, old pitch/count/game/epoch, modal and pause-resume. No input path calls update. |
| R1-03 | A 24-segment WeakMap clock maps event time to local simulation time. Handles epoch timestamps, invalid/future/stale stamps, capped frames, windup remainder, exact assistance boundaries, mirror anchors and flight completion. Input descriptor carries simulation values only. | 30/60/90/120 Hz, irregular updates, retained-segment queued events, tail prediction, long stalls, mirror delta and no-argument API all pass. New g.swing(input) validates descriptor again. Host validates bounded delta/aim and at-bat. |
| R4-01 | Physical radar speed remains separate from feel speed, flight duration, rpm and curve coefficients. One deterministic per-pitch descriptor derives bounded late-break curvature from ID/form/release/movement/spin. No additional target randomization or RNG draw. | All 21 IDs checked; missing new descriptor falls back to old trajectory. Existing pitchSpec and fatigue/command target paths retained. Gaze consumer belongs to renderer lane. |
| R4-02 | Endpoint-preserving smooth curve with zero additive term at u=0/1; plate tangent is continued through catcher range. Knuckle flutter is maintained with smooth envelope. New pitch data travels with existing pitch snapshot. | Sampled u=0,.1,.25,.4,.55,.7,.85,.95,1,1.12,1.24, endpoint equality, plate tangent tolerance .002, handed horizontal symmetry, deterministic repeat, no-bounce height floor. Same-elapsed-time world depth and horizontal velocity at 0/100/250/400/550/700/850ms are included in ballplay-v383.json. |
| R4-03 | Common 1.02m logical bat, sweet position .66, independent of mesh/camera/quality. Bounded sweep uses 17 coarse + 14 refinement + 2 velocity samples. Closest point includes normal/axis/vertical/timing/relative-speed data; old reach/contact/time windows remain outer acceptance. Applies a nonzero smooth adjustment to speed/launch/spray/spin inside accepted contact. | Zero-length segment, edges, handedness, center, root/tip, upper/lower, misses and 10,000 paired trials pass. Baseline contact/perfect count unchanged. CPU uses same attempt path; modes excluded through qualityMatch. Renderer aligns to contact3D; official field origin remains unchanged. |
| R4-04 | hit/field carry one confirmed contact3D descriptor. PlayFeel sweet/solid/jammed/tip/weak/bunt follows contact, not the later out/hit result. Existing flight forces and catch/runner rules are reused. | 241 paired complete trajectories; 48 field plays resolved; foul/catch, batted-ball, curve, ABS, loose-ball regression suites pass. No second per-frame physical force. Continuation contact-rules tests additionally passed both foul poles, bounced fair/foul, ground-rule double, dome roof rebound and two-strike foul-tip under both quality gates. |
| R4-05 | PlayFeel supplies 85ms impact envelope, bend/reach/slice/lift/trail/batFlex/contactPoint. No hitstop or simulation pause introduced. Shared audio event details contain axis/height/timing/speed; catcher catch event remains one-shot. | `catch-sound-v160.cjs` real scenarios pass after source assertion follows extracted updatePitchFlight. Renderer/audio lanes own visual projection/reduced-motion/haptic outcomes. No physical-device vibration claim. |
| R4-06 | Fixed-seed paired distribution, meaningful edge cases, full-flight trials, complete-match runs and old/R1-only/current comparisons. No new visual RNG consumption. | 10,000 paired attempts, 400 sampled attempts/241 contact trajectories, 48 complete field plays, 32 complete ordinary matches, 16 snapshot restores. Detailed denominators below. HR=0 in this match sample; no HR-rate equivalence claim. |

## Production integration / file ownership

- `dist/game.js`: qualityMatch gate, exact assist clock, windup remainder, extracted updatePitchFlight, validated swing(input), pitchCurve383/pitchAt continuity, batContact383/closestBatPoint, attempt/bunt/startField descriptor, optional broadcast cutPolicy.
- `dist/input-timing.js`: new `NightInputTiming` global; must load after game.js and before app.js. Root owns index/SW inclusion.
- `dist/play-feel.js`: sanitize contact geometry and build transient swing descriptor.
- `dist/app.js` edits confined to input/swing listeners, bindFieldAim, optional modal clock reset, host swing validation and frame integration. Frame calls `review.capturePitch(current)` before/after update, `captureOutcome` afterward, keeps guest field captures, invokes foley with renderer contact events/camera, advances result playlist only on natural replay completion.
- `dist/field-visuals.js` did not require physical edits in this lane. Its current changes may belong to other agents.
- Root adds constructor qualityMatch flags and local quality/presentation preferences. Other modes remain outside the new timing/physics gate, including career, farm, allstar, campaign, tournament/special event wrappers and practice/derby.

Contact descriptor contract:

```
hit.contact3D / field.contact3D = {
  worldSpace:'pitch-scene', point, grip, tip, normal,
  axisPosition, vertical, side, timing, relativeSpeed,
  kind, form, sampleCount, closestGap, progress, faceSpray, speedScale
}
```

Coordinates are pitch-scene x=.68*pitchAt(u).x; y=pitchVisualHeight(u); z=17.2*(1-u)+.6. `point` is the actual ball sample used by the closest sweep. Official field-ball origin stays x=0,y=0,z=1. The rendered brief transition is R2/R3-owned. Misses retain `pitch.swingContact3D` for visual follow-through without becoming contacts.

## Timing evidence

Reproduction script: `work/input-baseline.cjs`, baseline command executed from `bbg-baseline/source/NIGHTBALL-v56`. Baseline sweep=281 at -140..140ms, step1. The new test uses the actual `app.js` functions with timestamped UI events, not precomputed attempt delta.

| Input time from pitch start | 30 Hz new | 60 Hz new | 90 Hz new | 120 Hz new |
|---|---|---|---|---|
| 697ms | field, perfect, 6°, 145km/h | same | same | same |
| 818ms | miss | miss | miss | miss |

`tests/input-timing-v383.cjs`: 2,256 comparisons include assistance on/off, update starting in pitch or windup and release offsets -140..140ms, step2. A long stall is tested as a discontinuity rather than requiring invisible simulation catch-up. Invalid/stale inputs do not rewind official HBP/take/contact results.

## Paired contact statistics

`node tests/ballplay-quality-v383.cjs` passes; JSON `work/ballplay-v383.json`.

| Measure | Before (legacy response) | New / difference |
|---|---:|---:|
| Logical attempts | 10,000 | 10,000 |
| Accepted contacts | 6,231 (62.31%) | 6,231 (62.31%) |
| Misses | 3,769 (37.69%) | 3,769 (37.69%) |
| Perfect contacts / all attempts | 62 (0.62%) | 62 (0.62%) |
| Fouls / all attempts | 2,266 (22.66%) | 2,275 (22.75%) |
| Mean exit-speed difference / paired contacts | — | -1.7888 km/h |
| Maximum perfect exit-speed difference | — | 1.4225 km/h |
| Mean absolute launch-angle difference | — | 0.5472° |
| Changed contact responses | — | 6,231 |
| Fully compared flight pairs | — | 241 |
| Mean carry difference / paired flight | — | -0.9718m |

The speed adjustment is intentionally greatest for root/tip and glancing contact, bounded to .94..1.01 of old speed; centered ideal sweet response stays within .05km/h. It is not a new collision gate. Old acceptance and perfect windows stay intact. Same seeded attempts draw no extra match randomness.

## Complete-match and old-version comparison

`tests/match-completion-v383.cjs` runs actual update(dt), fastForward=false. 8 games each at 1/3/5/9 innings, 30/60/90/120Hz, mixed full/standard/fast presentation, fixed weather/wind and six ordinary CPBL clubs, standard difficulty. Every game emits exactly one end; 16 games serialize/restore through real snapshots, one with absent new flag as old-save compatibility. The per-game report retains scores, phase counts and restoration details.

| Innings | Games | v382 pitches / PA / AB / H | R1-only pitches / PA / AB / H | v383 pitches / PA / AB / H | v383 H/AB | HR/PA |
|---|---:|---|---|---|---:|---:|
| 1 | 8 | 269 / 72 / 63 / 14 | 269 / 72 / 63 / 14 | 267 / 76 / 65 / 11 | .1692 | 0/76 |
| 3 | 8 | 620 / 181 / 170 / 31 | 620 / 181 / 170 / 31 | 599 / 175 / 165 / 25 | .1515 | 0/175 |
| 5 | 8 | 1071 / 314 / 290 / 45 | 1071 / 314 / 290 / 45 | 1031 / 302 / 291 / 41 | .1409 | 0/302 |
| 9 | 8 | 2094 / 565 / 517 / 99 | 2140 / 592 / 539 / 109 | 1959 / 555 / 508 / 82 | .1614 | 0/555 |

Reports: `work/match-completion-v382.json`, `work/match-completion-r1-only.json`, `work/match-completion-v383.json`. Once a play differs, a whole-match random sequence diverges, so PA rows are not causal per-PA pairs. Zero HR does not establish unchanged HR rate. The 10,000 single-input pairs isolate acceptance and contact response better.

The 10,000-pair JSON additionally preserves per-type, difficulty, hand, power, fatigue and CPU subgroups; each subgroup retains exact contact/perfect count equality.

A separate 200-seed CPU half-inning comparison in `pitch-feel-v183.cjs` gives old/new whiffs/swings 393/895=.4391 vs381/871=.4374; K/PA202/724=.2790 vs198/703=.2817; H/PA110/724=.1519 vs93/703=.1323. Every half updates defense and runners to completion. Rate differences stay within 5 percentage points; the smaller hit count is consistent with reduced mishit speed.

## Focused regression checks and fixture corrections

Passed: input-timing-v383, ballplay-quality-v383, match-completion-v383, batting-balance-v296, batting-reach-v334, batted-ball-v302, batted-ball-curve-v303, pitch-directions-v187, pitch-battery-v346, touch-review-v351, batting-forms-v202, live-loose-v321, match-quality-v331, field-play-v338, abs, abs-online-v111, farm-games-v124, catch-sound-v160, pitching-forms-v200, pitch-guide-v184, new-pitch-v164, pitch-feel-v183, thumb-controls, career-start-v126, defense-control-v304.

Fixture changes are separately identified:

- catch-sound: static catch-before-take assertion follows the extracted updatePitchFlight; sound execution cases are retained.
- pitching-forms: obsolete derby 270ms assertion corrected to existing v382 380ms delivery; special-mode runtime not changed.
- pitch-guide/new-pitch/pitch-feel: ancient version pins replaced by actual index URLs versus SW resource matching. Numerical radar assertions now distinguish physical speed from feel-only stretch, matching the unchanged baseline implementation. Fixed-seed CPU behavior checked as legacy/current pairs instead of obsolete absolute bands.
- thumb-controls: old synthetic game omitted pitcher; production guard handles undefined mock safely. Second finger now cancels the held release as required by R1; no duplicate attempt.
- career-start: accepts input-clock cleanup before the existing guarded frame error handler; 316 classic and 13 world starts still execute.
- defense-control: original test fails in both untouched v382 and v383 because batter reaches first 14.465ms before queued return throw (3.451446s vs3.465911s). Queue/arrival behavior itself is correct. Isolated relay fixture now explicitly uses 7.5m/s batter speed for 2 outs, plus 8.4m/s case verifying the same two arrivals leave the faster batter safe. Deterministic seed added; both fixtures pass against both engines. No defense engine code was changed.

## Remaining verification / honest scope

- T33/T34 have a final stage-scoped 28-check Canvas full-flow PASS and a final targeted pregame/ABS/replay PASS. Full dual-WebGL remains incomplete. Native ICE and physical-device networking have not been verified here.
- Root handles screenshots and real UI touch-event verification; this log must not imply that mock-DOM Node tests are physical devices.
- R2/R6 renderer handoff and surface-contact verification are recorded separately in `work/BBG-R2-R3.md`, `work/BBG-R6-R9.md` and `work/contact-browser-v383.json`; this lane does not turn its mock-DOM tests into physical-device evidence.
- Same-elapsed-time depth samples, signed spin differences and per-pitch/difficulty/hand/power/fatigue/CPU groups are now in the paired report. Mean absolute spray difference is .3875°, mean backspin change +3.2780rpm and side-spin change -19.2324rpm across the 241 full-trajectory pairs.
- No iOS, Android, physical haptic actuator or mobile GPU measurement has been performed here.

## Later integration corrections

- Guest bunts now pass the already validated guest delta and aim to buntBall. Previously the host used its newer pitch.progress and its own cursor for the new visual contact descriptor. The online-play-v273 test executes the actual host handler versus a JSON-restored local case and verifies identical contact3D/bunt result, plus duplicate rejection. Network fields and protocol number unchanged.
- Bunt contact uses a static bat axis rather than the normal swing angular sweep. This preserves the existing bunt outcome/9m/s/RNG while making its held-bat contact geometry continuous for the renderer. The renderer lane is measuring this handoff.
- New real browser test is tests/online-quality-browser-v383.mjs, using test-only tests/helpers/fake-peer.cjs; it changes transport only and uses the actual app Session/codec/epoch handlers. It is currently in execution/debug.
- Existing online-pregame fixture explicitly selects its newly created custom park instead of assuming the first custom park is user-created; it waits for preparation and dismisses the actual intro before attempting pause.

## Continuation audit — 2026-12-12

The prior worktree and uncommitted changes were recovered without replacement. R1/R4 implementation was checked against the attached instruction sections 04,05,08,12–14.

- Reran `input-timing-v383.cjs`: PASS, 2,256 production-handler comparisons plus irregular clocks, all entry methods, cancellations and queued events. These are real handler functions in Node with a mock DOM; the separate actual-browser pointer test is owned by root.
- Reran `ballplay-quality-v383.cjs`: PASS, 10,000 paired attempts, 6,231 contacts in both variants, 62 perfect contacts in both, 241 paired trajectories, 48 complete field plays. Previous numeric report remains reproducible.
- Reran `match-completion-v383.cjs`: PASS, 32 ordinary matches across 1/3/5/9 innings and 30/60/90/120 Hz; 16 snapshot restores; exactly one end per match. No HR occurred in this sample, so this does not certify HR-rate equality.
- Reran the previously untracked `contact-rules-v383.cjs`: PASS, both foul poles produce fair HR, bounced fair/foul uses the base crossing, one-bounce over-fence awards a double, dome roof collision reverses vertical travel, two-strike foul-tip becomes a strikeout. Each field rule is tested with old/new quality gate.
- Found and fixed a host normal-swing timing discrepancy in `app.js:onlineHostData`: only bunts copied the guest's validated event-time progress. Ordinary swings left the newer host frame progress, which changed the continuing whiff path. Added an executable host/local case to `online-play-v273.cjs`; before the fix it failed at progress 1.18 versus 1.04. The common validated assignment now precedes bunt/normal dispatch; accepted normal contact and whiff extension agree, duplicate inputs remain rejected. No settled official outcome is rolled back.
- After that fix: `online-play-v273`, `input-timing-v383`, `catch-sound-v160`, `abs-online-v111`, `thumb-controls`, `pitch-battery-v346` all PASS.
- Two-browser tests remain in progress. Prior logs show long software-WebGL stalls followed by heartbeat recovery; the first continuation attempt was intentionally interrupted before gameplay to avoid competing GPU test runs. No two-browser PASS is claimed from that interrupted run.

- A second executable online comparison exposed a missing render-state field: `onlineState.hit` omitted `contact3D`, although `field` included it. Added the existing confirmed descriptor to the hit payload. Before the fix the host→mirror test failed (`undefined` versus the 33-sample descriptor); afterward `online-play-v273.cjs` passes descriptor, `NightPlayFeel.swingVisual` and contact-kind equality. The generic state codec is unchanged, and no new simulation action is introduced.
- Extended `ballplay-quality-v383.cjs` with six explicit fastball pairs (fork/split/cutter/slider/change/curve): shared release and endpoint, early separation less than a quarter of later separation, and different real-time depth from each duration. PASS. Updated `work/ballplay-v383.json` now includes the distances and common-time depth table.
- `online-sync-v218`, `online-stream-v272`, `online-reconnect-v272` also PASS.
- Browser fixture diagnosis: the previous driver searched for visible `#swing`, but that legacy button is intentionally inside hidden controls. It never actually pitched. Replaced it with actual canvas pointerdown/up. The batting fixture now holds a canvas pointer and moves it before release, with measured aim/held-state checks; unheld synthetic moves are no longer counted as effective input. Relay→2B→1B button changes were added to the two-client scenario. Browser completion is still pending.

- Fixed one more shared hit-state omission: `sprayAngle`, `spinBack` and `spinSide` now travel alongside `contact3D`. The guest previously rendered every undefined direction as center field. The actual `hitReadout()` output and all three values are now compared host→mirror in `online-play-v273.cjs`; PASS. No physics is rerun on the guest.
- The gameplay compatibility identifier is now 383 (root-owned change) because v382 peers cannot reproduce the new curve/event-time semantics. This supersedes the earlier note that the protocol number was unchanged; the transport codec/session protocol is still 272.
- Headless Canvas two-page attempt (390×844/960×540, low/high local settings, nominal 30/120 Hz input) verified both ordinary quality gates, both `canvas-3d` rendering paths, actual contact metadata, short-disconnect pause and shared-epoch resume, and reached both halves with normal/bunt contacts. It then timed out at bottom 2 outs/aim. This attempt is **not** a complete-match PASS. A diagnostic rerun now includes four legal IBB button actions (actual scoring), explicit auto-running preference, and idle driver/protocol state.

- Reconnect fixture root cause: FakePeer delivered data before its own `open` event, which real Session correctly ignores. FakeConn now buffers incoming messages until open handlers run, preserving reliable channel order. `fake-peer-order-v383.cjs` explicitly delays guest opening by 35 ms and verifies `open → state → sync-resume`; PASS. No production heartbeat/reconnect timeout was changed.
- With that fixture correction, one complete Canvas match reached final score 0–3 on both clients, all real input/scoring/relay checks passed, then the fixture's obsolete message-name assertion failed (`match-end` instead of established `end`). Corrected the expected wire name only.
- A fresh run with the corrected assertion has now fully passed the host-home configuration (0–2, all 14 checks, no exceptions), including real final ceremony and result modal. Host-away / quality-and-input-rate-swapped configuration is in progress. Final report pending at `source/NIGHTBALL-v56/work/online-quality-canvas-final-v383/report.json`.
- This integration uses two real app pages/JS realms and the existing local FakePeer transport in one BrowserContext. It is allowed by the instruction's local-existing-test option, and is not represented as native ICE or physical two-device proof.

### Earlier completed local two-client Canvas integration (historical)

`ONLINE_RENDERER=canvas node tests/online-quality-browser-v383.mjs` now exits 0: **28 checks / two complete ordinary one-inning matches**. Both quality flags and both `canvas-3d` renderer paths are asserted. The host-home scenario finishes 0–2; swapping host role, low/high quality and nominal 30/120 Hz input finishes 0–3. Both endpoints agree on final score, hits and inning lines; each endpoint makes two timestamped real held gestures (bunt and ordinary contact), both defenders change relay→2B→1B through actual buttons, and four actual IBB actions create scoring. The fixture never assigns phase, count, score, RNG or field outcome. Short disconnect pauses both, advances a shared epoch, clears locks and resumes. Replay starts/skips/ACKs and final `end` are observed through real production handlers. No browser exceptions.

This earlier result is retained in `work/online-quality-canvas-original-v383.json`; `work/online-quality-canvas-v383.json` now contains the later 0–1 / 0–2 run. Start/result screenshots were captured in the project work directory. Portrait and landscape images were inspected; the landscape footer check was resolved after the ordinary achievement toast cleared. This is fallback-renderer evidence, not a WebGL or native-ICE PASS. The subsequently completed WebGL and Canvas pregame attempts are recorded below; neither is still queued or running.

- `ONLINE_RENDERER=canvas node tests/online-pregame-v217.cjs`: **PASS, exit 0**. Exercises 320×568/390×844/412×915 pregame/editor layouts, custom park transfer, same-club home/away mapping, both lineup/position/pitcher edits, shared condition seed, readiness revocation, nine-inning/rules config, host and guest pause/ACK locks, real guest pitcher substitution, a 2000 ms delayed ABS challenge and both-party canonical replay skip/release. It is targeted state/protocol coverage (ABS and replay fixtures seed their targeted states), not a nine-inning completed-game claim.
- Pregame fixture corrections: actual app game getter replaces the broad `conditionFor` interception; after guest pitcher substitution, the new 1600 ms relief cinematic must finish before a legal pitch can start. The old fixture immediately called `remoteThrowPitch` during `cinematic`; diagnostics confirmed correct runtime rejection. The test now creates its pitch atomically when the production method accepts it. No relief timing or phase behavior was changed.
- Future result screenshots wait for the ordinary 2500 ms achievement toast to disappear before capture. The prior landscape green strip was the centered button label being covered by that transient toast, not evidence that the button was absent.

### Default WebGL attempt — failed, environment diagnosis retained

The corrected full online-quality fixture was executed with its default **low/high, actual `webgl-3d` on both endpoints**. The first three rendering/quality checks passed. It then failed waiting 30 seconds for a field play; the deliberate disconnect scenario was not reached. After two legal IBBs, the guest stopped servicing ping messages for about 38 seconds. Previously host `ts=23068` was answered at guest `gt=19677` (clock difference about −3391 ms); host `ts=33963..41068` was answered in a batch at guest `gt=68377..68406`. The host's unchanged 6.5-second heartbeat correctly paused the match and entered recovery. There were no uncaught browser exceptions. A software-WebGL render/driver wait blocking the event loop is the leading inference; it is not claimed as a measured GPU trace.

Failure evidence: `work/online-quality-webgl-v383.json`; raw log: `source/NIGHTBALL-v56/work/online-quality-webgl-final-v383.log`. **This default WebGL run is not a PASS.** Root will retain the same default test on an independent CI runner. No production heartbeat, rendering cadence, update rate or timeout has been altered for the test. Legacy pregame217 is now being tried with default WebGL, with observational long-task/timer-gap logging added to its fixture.

An explicit `ONLINE_QUALITY_PAIR=low,standard` option is now available for a complementary run; default remains `low,high`, both role configurations remain mandatory, and the assertion still requires actual `webgl-3d` on both endpoints. This option has not yet been executed. It will only be used after the other renderer lane has its queued GPU slot.

- Default WebGL `online-pregame-v217.cjs` also exited 1: all pregame/layout/lineup/readiness checks passed, then host pause-modal visibility timed out after 30 seconds. The failed locator was outside the former gameWait diagnostic path, so this run did not retain long-task values; no specific cause is asserted from that failure alone. `work/online-pregame-webgl-v383.json` records the failure separately from the full Canvas PASS. The fixture now captures actual game/sync/session state, recent packet timestamps and long-task/timer-gap observations for **any** failure, writes a structured report and preserves nonzero exit status. Production runtime remains unchanged.

### Complementary low/standard WebGL attempt

Executed once with explicit `ONLINE_QUALITY_PAIR=low,standard`. Both endpoints are actual `webgl-3d` and the three setup/quality checks pass, but the initial field wait still times out at 30 seconds; **not a PASS**. This failure differs from the high/low run: guest ping/pong stays responsive every two seconds, both endpoints are unpaused, and neither is recovering. At timeout the host has completed two of the four preliminary legal IBB actions, with `phase=result`, `phaseTime=266.7 ms`, and `pitches=0`. The initial wait aggregates intro/cuts, four walks and first pitch; slow render-driven presentation progress plus that fixture scope is the leading interpretation. No transport or timing-verdict error is established by this trace.

`work/online-quality-webgl-low-standard-v383.json` records the exact final values and ten ping/pong timestamp pairs. Raw timing arrays printed as `[Object]` in that attempt; the fixture now stores complete `fieldFailure` JSON (including long-task and timer-gap values, recent ping/pong, actual game and sync state) on all future runs. No production or fixture timeout was increased. GPU was returned to R2 and local repeated runs are stopped pending root's CI decision.

- Root approved a targeted fixture-scope correction after reviewing the responsive low/standard trace. Four legal IBB actions now begin only after the first actual contact and reconnect; each official BB increment is awaited on both clients. The initial contact wait no longer includes four unrelated scoring-setup actions. No timeout value was increased, and all setup stages still consume the original 240-second completion deadline. The corrected lower-pair WebGL case will be retried once after R2 returns the GPU slot; default low/high remains the CI case.


### Final stage-scoped Canvas verification and resolved fixture races

The latest `ONLINE_RENDERER=canvas` full flow exited 0 with all 28 checks. Both host-home and host-away scenarios used the actual compatibility renderer and production handlers; final home–away scores were **0–1 and 0–2**, identical on both views together with hits and inning lines. Each client made two actual timestamped held gestures; each defender used relay→2B→1B; each match scored from exactly four official IBBs; the deliberate field disconnect paused both, then shared epoch recovery restored play and final results. The test never assigned phase, count, score, bases, RNG or field outcome. Result screenshots were inspected in portrait and landscape after the toast opacity became zero; final footer actions are visible and unobscured.

The prior staged run's bottom aim stall was a fixture defect. Read-only host arrival traces in the successful rerun show the first guest pitch arriving during **cinematic cut 6**, with correct epoch 1 and pitch sequence 5; the runtime correctly rejected it. The former driver treated optimistic `_mirrorThrew` as accepted and permanently cached that key. The new driver waits for the authoritative aim snapshot to clear the pending flag, then repeats the same real pointer gesture at least 750 ms later, at most four additional times. The successful run needed exactly one such pitch retry (12 requests, 11 authoritative guest pitches). No production gate was relaxed. Official walk counts now follow box-score BBs, not clicks; the other role used seven requests but exactly four actual IBBs. Read-only traces show three cut-boundary rejections (cuts 3/5/6), each followed by one accepted UI retry; no repeated request duplicated scoring.

The pregame regression also exited 0 after a test-only correction. The former assertion assumed host skip leaves guest replay active. Untouched v382 already makes either skip stop both replays, followed by a release ACK. The revised test delays only that ACK by 2 seconds and exercises both actual skip buttons: host skip keeps both paused and host phaseTime fixed before ACK, then releases epoch **5→6**; guest skip repeats the same checks at **7→8**. The normal two-party natural-completion protocol test `online-sync-v218.cjs` was rerun and passes separately. No replay runtime behavior changed for this correction.

Canonical latest evidence: `work/online-quality-canvas-v383.json`, `work/online-pregame-canvas-v383.json`. The earlier full Canvas run is preserved as `work/online-quality-canvas-original-v383.json`. Raw latest logs and screenshots remain in `source/NIGHTBALL-v56/work/online-quality-canvas-bounded-v383/` and `source/NIGHTBALL-v56/work/online-pregame-canvas-final-v383.*`. `work/node-regression-v383.json` was updated from its preserved failed pregame sweep row to the successful targeted rerun; aggregate **145 PASS / 81 baseline FAIL / 0 new FAIL**, old failure excerpt/log retained. This is a sweep plus documented targeted reruns, not a claim that the original sweep had no failures.

Full dual-WebGL remains failed/unverified. `work/BBG-online-verification.md` records exact attempts, reproduction commands, observed long tasks/phase progress and proposed stage budgets. No further local WebGL retry, production timeout change or disabled WebGL CI gate was introduced. Root owns final GitHub integration/publication and any independent CI results.
