# Online verification: actual coverage and software-WebGL limits

Updated: 2026-12-12. This is a continuation checkpoint, not a release approval. Root owns the final CI and publication decisions.

## Final-head CI checkpoint and follow-up

CI run [48982444821](https://github.com/tacurry0/bbg/actions/runs/48982444821) tested final head `738f80e461d234e92429c60fe70a6d3c0067c292` through PR merge SHA `b2d5d7d6f6d5d6ff455ac061b0df2df7765174eb`. Its two online jobs both failed; the earlier local Canvas passes below do not supersede these results.

- [WebGL job 150658209324](https://github.com/tacurry0/bbg/actions/runs/48982444821/job/150658209324): **3/28 checks passed**, then the first actual-field gate timed out after 30 s. Both actual renderers were `webgl-3d`, low/high. No swing had occurred; both views were still in windup at 50 ms, then entered disconnected/recovery states. The guest's last observed RAF was at 33,968 ms and the diagnostic clock at 84,844.8 ms (50,876.8 ms without a recorded frame); consecutive guest pong timestamps were 33,816 and 84,793 ms (50,977 ms). This matches the prior software-WebGL stall/heartbeat-loss pattern. It does not certify full WebGL play or establish an input/scoring regression. No uncaught browser exception was recorded. Original log and artifact [16620521223](https://github.com/tacurry0/bbg/actions/runs/48982444821/artifacts/16620521223) remain retained.
- [Canvas job 150658208906](https://github.com/tacurry0/bbg/actions/runs/48982444821/job/150658208906): pregame completed **4/4 check groups**; full flow passed **25/28 checks** (host-home 14/14, host-away 11/14), then failed the host-away directed-defense assertion. The last two assertions were not reached. Both matches ended with equal host/guest official scores, hits and inning lines: home–away 0–2 and 0–3. No browser exception or comparable event-loop stall was recorded. Original log and artifact [16619683758](https://github.com/tacurry0/bbg/actions/runs/48982444821/artifacts/16619683758) remain retained.

The Canvas failure has a concrete fixture cause: in the bottom half of the host-away match, swing 1 was a bunt (`buntBall` deliberately sets `field.manual=null`) and swing 2 was a foul (outs stayed at 1 while strikes became 1). The old two-swing ceiling then prevented any further contact. The host defender consequently never received a `canDirectDefense` opportunity, which requires an unresolved manual field with `!foul`. No defense command from that side was attempted or rejected. The missing opportunity must not be reported as a successful defense test.

The authorized follow-up changes only `tests/online-quality-browser-v383.mjs`: retain the first bunt, continue actual normal pointer gestures until a normal, non-foul manual field with a contact descriptor is observed, and cap all swings at eight. Every accepted swing still requires a finite timestamp evaluation. The final assertion retains both defenders' relay/base choice and now also requires that the choice occurred before release. Per-swing and per-field diagnostics distinguish an absent opportunity from a rejected/ineffective input. Production rules, score, RNG, timing/heartbeat budgets and renderer paths are unchanged.

The corrected **local Canvas rerun passed 28/28 checks, exit 0**, on Chromium `140.0.7339.0`, low/high with host-side and 30/120 Hz input-rate swaps. Both final scores were home–away 0–2; each pair's official hits, inning lines and epoch 3 matched. All four player views recorded a real normal manual/non-foul contact and an actual relay→2→1 choice before release. All eight accepted swings had finite timestamp evaluations, and no browser exception occurred. The guest landscape and host portrait final screenshots were inspected: the footer button text is visible after toast opacity reaches zero. Evidence: `work/online-quality-canvas-opportunity-v383.json`; full report/screenshots and log under `source/NIGHTBALL-v56/work/online-quality-canvas-opportunity-v383` (log has `.log` suffix).

In that browser rerun, each player happened to receive a valid normal field on the second swing, so the additional-swing branch was not needed. A separate CPU-only isolation of the **actual fixture driver function** reproduced bunt→foul→fair: release totals became 1, 2, 3, 3, 3 and coverage became true only on the third contact. Repeated fouls stopped at eight releases and retained coverage=false for the strict final assertion. These two fixture-control checks are distinct from the 28 actual-app checks; they do not claim extra browser or production-engine coverage. Syntax and diff checks also passed. New-head CI remains to be run; neither this local pass nor the correction rewrites the retained original CI failures.

## Verified paths and incomplete paths

The two-client fixture uses two actual app pages and independent JavaScript realms in one Playwright BrowserContext. BroadcastChannel replaces only the network transport. The production Session, codec, epoch/lock validation, game engine, canvas pointer handlers, scoring, fielding and result rendering execute normally. It is the existing-local-test option in specification §12.5; it is not native WebRTC ICE or two physical devices.

| Run | Result | Scope and retained evidence |
|---|---|---|
| Original full Canvas low/high, host-home and host-away | PASS, 28 checks | `work/online-quality-canvas-original-v383.json`; actual final scores (home–away) 0–2 and 0–3, both roles, four legal IBBs, held input, directed throws, deliberate disconnect/reconnect. This predates the stage-scoped scoring setup. |
| Original targeted pregame Canvas | PASS | Responsive 320/390/412 layouts, same-club side mapping, lineup/positions/pitcher and transient custom stadium, readiness invalidation, pause/bench ACKs, delayed ABS and canonical replay. Nine innings are a synchronized configuration in this fixture, not nine completed innings. |
| Default full WebGL low/high | FAIL, three setup checks only | `work/online-quality-webgl-v383.json`: initial field gate timed out after two IBBs; approximately 38 s guest event-loop stall and legitimate heartbeat recovery. No match completion claim. |
| Default pregame WebGL | FAIL | `work/online-pregame-webgl-v383.json`: setup succeeded but host pause modal did not appear in 30 s. Old fixture did not preserve sufficient timing at that failure; the cause is unresolved. |
| Explicit WebGL low/standard, original scoring setup | FAIL, three setup checks only | `work/online-quality-webgl-low-standard-v383.json`: regular heartbeat continued, both views unpaused, second IBB result had only 266.7 ms simulation progress at the original 30 s aggregate gate. |
| Explicit WebGL low/standard, stage-scoped scoring | FAIL, three setup checks only | `work/online-quality-webgl-staged-v383.json`: first pitch began but host was still in windup at 566.7 ms when the 30 s field gate expired; guest windup showed 1059.4 ms. First contact and the explicit field disconnect were not reached. |
| Stage-scoped Canvas before bounded UI retry correction | FAIL | `source/NIGHTBALL-v56/work/online-quality-canvas-staged-v383/`: contact/reconnect and all four authoritative BBs passed. First bottom-half pitch request was not accepted; the fixture incorrectly froze its key after optimistic `_mirrorThrew`. Both views remained healthy in aim until the overall completion deadline. |
| Final stage-scoped Canvas with bounded real UI retries | PASS, exit 0, 28 checks | `work/online-quality-canvas-v383.json`; final home–away scores 0–1 / 0–2 on both clients, actual scoring and defense, held timestamped input, deliberate cut/recovery, both final screens. |
| Final pregame Canvas with explicit delayed release ACK | PASS, exit 0 | `work/online-pregame-canvas-v383.json`; actual host skip holds both views until ACK then epoch 5→6, guest skip similarly 7→8. Layout, pause/bench, delayed ABS and transient park checks also pass. |

Raw commands and failures are retained; a Canvas pass does not turn a WebGL failure into a pass. Original WebGL CI jobs remain enabled without `continue-on-error`; root added an independently reported Canvas full-flow job. No production timeout, heartbeat, Game.update, renderer selection default or drawing loop was weakened for a test.

## Evidence for the first-contact budget

In the final stage-scoped software-WebGL run the guest PerformanceObserver recorded a 9,395 ms long task and a 9,498 ms timer gap during early scene warmup. The connection recovered automatically to shared epoch 1. At the final snapshot both sessions were open, unpaused and not recovering. The host was still in its first windup at 566.7 ms; this is not evidence of a failed swing calculation because the pitch phase had not begun on the authority.

The previous low/high run had a larger stall: queued ping replies jumped from guest clock 19,677 ms to approximately 68,377 ms. The approximately 38 s interval inferred from host/guest packet clocks is consistent with the observed main-thread stop. Software-GL saturation is an explanation supported by these observations, not a measured physical-device GPU diagnosis.

No RAF frame count or accepted-pitch wall-time interval was saved for those old attempts, so an exact two-client FPS cannot be reconstructed. The fixture now observes RAF callbacks and retains the latest 120 frame intervals, phase and phaseTime, plus long tasks and timer gaps. It neither intercepts nor changes Game.update or renderer calls. It also records read-only host pitch-decision arrival and post-handler state to distinguish rejected inputs from slow simulation.

The actual engine in `dist/game.js` caps ordinary non-field update steps at 50 ms, field steps at 240 ms and cinematic steps at 100 ms. The ordinary windup is 655/700/810 ms, or 410/490 ms from the set position. Slow RAF therefore slows simulation instead of retrospectively running an arbitrarily large physics step.

For a constant measured RAF interval `c`, an illustrative active-phase wall estimate is:

`wall duration ≈ simulation duration × max(1, c / step cap)`

This excludes startup stalls, network pauses and presentation cuts, which must be accounted for separately. Root's single-page performance artifact (`work/performance-v383.json`) measured 24 warmed frames per scene at 390×844, DPR 1. v383 RAF median/p95 was 171/544 ms in pitching aim, 369.8/450.7 ms in batting aim, and 335.1/448.7 ms in outfield flight. Median measured JS render work was approximately 7–8 ms. These are **single-page software WebGL observations**, not measured dual-client rates or mobile performance.

As an illustration only, 544/50 = 10.88. A windup of 810 ms plus 82% of a 750 ms pitch would require about 15.5 s at that constant cadence before adding warmup, recovery or intro time. That explains why a 30 s combined gate can expire without a functional fault, but it does not justify a particular larger full-match timeout without a two-client cadence trace. The 240 s completion limit likewise cannot be assumed adequate for two saturated software renderers.

## Stage budgets proposed for a measured follow-up

These are a proposed decomposition for a future hardware or independently measured runner; they have **not** been substituted into the passing/failed evidence above.

| Stage | Proposed bounded gate | Why it is separate |
|---|---:|---|
| Actual preparation completed on both pages | 90 s | Existing model/material setup budget; includes initial warming. |
| Intro/ready transition reached and visible scene skipped through UI | 30 s | Prevents cold preparation from consuming a pitch's action budget. |
| A real pitch gesture accepted by the host | 30 s | Observe authority phase/pitch sequence, not optimistic `_mirrorThrew`. |
| Accepted windup reaches pitch | 30 s | Separates capped simulation progress from input transport. |
| Pitch reaches actual contact | 30 s initially | Inspect the saved RAF/simulation trace before any proposed one-time 60 s diagnostic budget. |
| First field resolves | 30 s | Captures runner/throw resolution separately. |
| Each of four actual IBBs appears in both official box scores | 30 s each | Already implemented after the verified contact/reconnect, still inside the existing overall 240 s limit. |
| Deliberate connection interrupt detected | 10 s | Existing connection behavior; no production threshold adjustment. |
| Reconnect completes with common newer epoch and no lock | 20 s | Existing test gate; does not extend heartbeat grace. |
| Canonical replay starts / release finishes | 30 s / 20 s | Distinguishes replay codec/camera preparation from release ACK. |
| Final result modal on both pages | 15 s | Existing final result gate. |

For a runner with adequate drawing cadence, preserve the existing 240 s overall match budget. For saturated software rendering, the first useful experiment is to measure the stage cadence; repeated unmeasured waits or bypassing rendering would not certify the full WebGL path.

## Fixture corrections and their scope

1. The earlier hidden legacy swing button was replaced by the visible canvas's real pointer handlers. Batting uses held pointerdown/move/up; unheld moves are not counted as effective aim input.
2. FakePeer now emits `open` before queued data. Production Session correctly discarded the old fixture's out-of-order pre-open resume packets. `fake-peer-order-v383.cjs` explicitly verifies the order.
3. The first-contact gate now contains the first pitch/contact and deliberate reconnect only. Four actual IBBs occur afterward, with each authoritative BB acknowledged by both views. No score, count, base, random outcome or Game.update result is assigned in the full-flow fixture.
4. The final read-only trace reproduced the exact earlier stall: the first bottom-half guest pitch arrived while the host was in cinematic cut 6 with matching epoch 1 / pitch sequence 5, and was correctly rejected. A real repeat gesture after at least 750 ms was accepted. A mirror's `_mirrorThrew` means a request was sent. The full-flow driver now counts observed authoritative pitches, retries an unchanged aim only after the authoritative snapshot clears the pending state, waits at least 750 ms, and allows at most four additional normal UI gestures. It never clears pending flags or relaxes phase/epoch/authority checks. Walk counts likewise follow official BBs, not click count. Read-only decision traces identify whether a requested pitch actually became windup.
The final Canvas result has 5/11 observed host/guest pitches in the host-home match and 8/8 in the host-away match. Guest pitch requests were 12 for 11 accepted pitches in the former; the single retry corresponds to the traced cinematic rejection. The latter used seven IBB button requests but exactly four official walks: three requests arrived during cinematic cuts 3/5/6 and were correctly rejected, then accepted after actual UI retries. No repeated request duplicated scoring. Both clients made two held timestamped swings in each match, and all four final score/hit/line records agree by pair. No browser exceptions occurred. Portrait and landscape final screenshots were inspected after toast opacity reached zero; footer actions are fully visible.

5. `online-pregame-v217` previously assumed the host's replay skip leaves the guest watching. Both baseline and current `onlineSkipReplay` instead perform a shared skip. The revised fixture delays only `sync-release-ack` by 2 s, tests each endpoint's real skip button, asserts frozen simulation while ACK is in transit, then checks a shared incremented epoch after release. Independent natural two-party replay completion remains covered in `online-sync-v218.cjs`.

## Still unverified

Full two-client WebGL completion, native ICE connectivity in this environment, real iOS/Android touch/haptic hardware and real mobile GPU performance are not certified by these artifacts. Separate actual WebGL browser suites cover quality preparation, geometry/contact/camera alignment, memory recovery and screenshots; those narrower passes do not imply a complete dual-WebGL match. A native or hardware-accelerated two-device run remains useful after release/CI reconciliation, and its result must be added rather than inferred.

## Reproduction commands

Run from `source/NIGHTBALL-v56`. In this sandbox the executable/font configuration was `CHROMIUM_PATH=/tmp/chromium FONTCONFIG_PATH=/tmp/nbfc FONTCONFIG_FILE=/tmp/nbfc/fonts.conf`; on an ordinary Playwright runner omit those environment overrides to use its installed Chromium.

```sh
# The original default WebGL path remains the default, and its failures remain visible.
node tests/online-quality-browser-v383.mjs
node tests/online-pregame-v217.cjs

# Explicit lower-pair real-WebGL diagnostic (still two distinct qualities).
ONLINE_QUALITY_PAIR=low,standard ONLINE_QUALITY_OUT=work/online-quality-webgl-staged-v383 node tests/online-quality-browser-v383.mjs

# Latest full flow using the actual app compatibility renderer.
ONLINE_RENDERER=canvas ONLINE_QUALITY_OUT=work/online-quality-canvas-opportunity-v383 node tests/online-quality-browser-v383.mjs
ONLINE_RENDERER=canvas ONLINE_PREGAME_REPORT=work/online-pregame-canvas-final-v383.json node tests/online-pregame-v217.cjs

# Production-protocol natural completion and reliable-open order.
node tests/online-sync-v218.cjs
node tests/fake-peer-order-v383.cjs
```

Ensure `ONLINE_RENDERER` is unset for the WebGL commands. No renderer flag means WebGL is required by the fixture; it is never silently treated as a passing Canvas run.
