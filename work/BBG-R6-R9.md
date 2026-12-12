# R6 / R9 implementation and verification checkpoint

Base: v382 / 34eb1bce704ebc2aa8061bf808d1417c5d71635b. Shared branch feat/web-seven-rounds-v383.

## Ownership and integration

- Modules: play-review.js, results.js, match-intro.js, starting-lineup.js, field-camera.js, match-polish.js, broadcast-visuals.js, audio.js, music.js.
- app.js permitted local edits: launchReplayLocal/stopReplay/updatePlaySkip, showFinalResult/replay UI, sound/syncAudio. Input agent owns frame and inserts capturePitch before/after update and captureOutcome after update. Root owns settings and game.presentationMode (full default; unnegotiated online full).
- No release bumps or commits by this agent. New asset refs reported to root.

Updated 2026-12-12. Agent /root/broadcast_and_audio. No commits/pins/deploys by this agent; root handles those. app.js edits and renderer/frame integration are installed. Narrow arcade.css replay UI additions also need a release pin.

## Item status (code implemented; verification limits explicit)

| Item | Status | Evidence / next action |
| --- | --- | --- |
| R6-01 priority/tempo | IMPLEMENTED / PASS unit | Full34.2s/29s retained; standard18s/15.6s, fast1.2s/.65s. cutPolicy blocks optional cuts in live input/pending decision/pause. resultHold only presentation changed. Online full. Root applies setting next match (safe boundary). |
| R6-02 lineup | IMPLEMENTED jointly / PASS unit | Real plan uses9 role motions, one pitcher/noDH each side. SS backhand/RF relay-throw added, profiles20; previews retained. Player agent owns actual pose branches/full family screenshots. |
| R6-03 camera | IMPLEMENTED jointly / PARTIAL visual | guard/stabilize both use liveCameraSubjects. Nearby2 infielders, released throw target/runner/base; no retarget before throw release. Existing BVH/physical solver unchanged. Broad pitch/ball visibility/occlusion owned input/player agents. |
| R6-04 situations / HR | IMPLEMENTED / PASS unit | Existing12 HR styles + actual runner progress preserved. Last3 confirmed log directors avoid last2 ordinary style/opening-shot repeats; seed/log deterministic on peers, no game RNG. Initial batter caption now actual order/position/current box values at any inning; next full-mode plate shows one actual hit-stat line, standard only first/important plate. No fabricated totals. K/pressure/doubleplay baseline retained with new priority. |
| R6-05 complete recording | IMPLEMENTED / PASS unit+browser | <=100 pitch samples separate from <=385 field frames; immutable context and nested actors, protected moment transitions, numeric interpolation only. No Object.create(live game). Original batter/pitcher survive substitutions. Walk/challenge/ABS branches separate. |
| R6-06 result highlights | IMPLEMENTED / PASS core browser | Independent6 (low3)/1152 frames/4.5MB UTF8 collection. Importance/dedup, overturned nonqualifying clip removed. Actual one/all/next/end/view UI and tab/scroll/camera restoration without finish(). Not saved into game. Online wire unchanged; mirrored guest local capture added by input agent. |
| R9-01 buses / lifecycle | IMPLEMENTED / PASS | Home fetch0, gesture6 frequent samples, scene/character lazy parallel loads,2s failure retry, generation rejects stale nonpreview requests. Existing master/effects/crowd/compressor/SongVault and serialvoice+1/sqrt(n)/PA/hitduck retained. |
| R9-02 contact / foley | IMPLEMENTED / PASS | hit/perfect shared eventID. Existing catchPitchSound guard. Contact categories preserved, short metal layer/no metalbreak. Real support contacts, dirt/natural/artificial/wet dirt/slides, max2 nearby/frame; empty contacts produce no cadence. |
| R9-03 spatial / crowd | IMPLEMENTED / PASS core | Camera-right pan with short smoothing, field x/y->Three x/-y. Stand side and actual ball used. Remote wall delay<=.22s only; contact/warnings immediate. Crowd attendance/state retained, reverb adds attendance absorption. Empty stands suppress crowd, not field/bench. |
| R9-04 voice compatibility | IMPLEMENTED / PASS mocks | v381 Miichan/v376 Momonga/v49 music/v131 cues pass. Mixed team/draftSources/roster teamId/current actor preload. New delayed voice after reset and failed-load recovery tests pass. No duplicate event functions added. |
| R9-05 sound tests | IMPLEMENTED / PASS headless | Real gesture unlock/pause/resume/mute/unmute/replay/rematch/home + OfflineAudioContext shipped bat/mitt +2voices+cheer+result. peak.615682, latest RMS .153137/.166602,0clipped,master0 exactsilence. Real earphone/phone-speaker/iOS/Android hardware listening UNVERIFIED. |

## Existing waits / priority decisions

- Highest priority retained: startBlocked, explicit pause/modal, online disconnect/sync/replay locks. No optional cut overrides those.
- cutPolicy rejects windup/pitch/miss/field/touch/ABS/base-call/reviews. Existing ABS call1700ms/calledK3000ms/reviewEnd5450ms and base challenge windows unchanged.
- Intro full contracts retained. Standard optional cuts650–1150ms; fast removes optional cuts. HR actual base travel/score updates remain authoritative. Existing result holds alone shortened.
- Local gallery pauses game, renders only recorded projected data, restores previous state. Online in-match replay does not send leadIn/archive or extend its wire duration.

## Audio state responsibilities

- NightGame/PlayFeel decide confirmed event and descriptors; MatchPolish maps rendered support contacts to small distance/surface events; NightAudio owns recorded/synthesized SE, ambience, spatial pan, shared buses; BallparkMusic owns independent music/voice slots and gains; SongVault untouched.
- Enabled active: existing volume/crowd settings govern output; no game waits for loading.
- Master off/hidden: master0, effects/bed stopped, character slots/pending requests cleared; no replayed voice backlog on unmute.
- Crowd0/no attendance: ambience/reaction silent; field/bench/valid PA remain independent. Character off/0 clears voice slots while songs persist.
- Pause/modal: bed off; finite existing effects finish; ordinary inactive character requests cleared. Replay retains existing v382 nodes without triggering new events or foley; result music behavior retained.
- Home/new game: inactive scene and mixer generation reset; late nonpreview requests rejected. User preview remains independent. No assignment/file deletion.

## Tests run

PASS: broadcast-audio-v383.cjs; match-intro-v350.cjs; broadcast-visuals-v341.cjs; homer-lineup-v353.cjs; field-play-v338.cjs; online-sync-v236.mjs; audio-v14.cjs; audio-cues-v131.cjs; miichan-v381.cjs; momonga-audio-v376.cjs; music-v49.mjs. Syntax app/play-review/audio/field-camera checked.

Legitimate old test updates: audio-v14 initial eager count -> initial0/gesture6/explicit all-preload, full audio checks retained. homer-lineup profile cardinality18->20, existing generic variety coverage18 retained.

PASS actual browser: `CHROMIUM_PATH=/tmp/chromium FONTCONFIG_PATH=/tmp/nbfc FONTCONFIG_FILE=/tmp/nbfc/fonts.conf node tests/broadcast-audio-browser-v383.mjs`. Chromium140 SwiftShader, /bbg/ subpath,390x844 touch/320x568 zh-TW/800x412 ko. Same-process server injects test hook only in served response, no production hook. Actual UI home->match->start->background tap does not skip->explicit skip->pause/resume->settings mute/unmute. Test fixture records pitch samples then advances2 real engine HR plays. It is not a full manually played match. Actual gallery one/all/next/end/view and repeated same clip preserve JSON game snapshot/records/save exactly. Restores result tab and scroll. Instrumented audio play/music.start receive zero new event requests during repeated replays. Real restart discards old game/actors/clips; pause->home drops library and mixer game. No pageerrors; homeaudio0; AudioContext running aftertap. Actual2clip retention=1,789,375 UTF8 bytes /144 field+pitch samples (below4.5MB/1152 ceilings).

Artifacts: tests/screenshots/v383-broadcast/{result-highlights-ja-390.png,highlight-pitch-ja-390.png,highlight-field-ja-390.png,result-highlights-zh-TW-320.png,result-highlights-ko-800.png,metrics.json}. Ignored by git. Final images visually inspected:390/320 rows readable; landscape rows readable after normal modal scroll. Replay live IBB/top input controls now hidden; explicit view/next/end remain visible with44px targets.

## Acceptance coverage

| Test | Status | Scope / remainder |
| --- | --- | --- |
| T11 | PASS logic / visual agent | Each side9/oneP/noDH/role meaning. Full model-family image evidence from player agent. |
| T12 | PASS core browser | Background tap stays intro/explicit skip; duplicate skip and boundary handling input agent. |
| T18 | PARTIAL | Shared camera subjects and2 infielders; replay pitch/field visual. Fence/pole/ceiling broad camera scenes from other agent/root. |
| T19 | PARTIAL | Policy excludes field/touch. Retarget/relay/2x input agent tests. |
| T20 | PARTIAL |3 mode durations/policy; same official state full-match comparison input/root match-completion suite. |
| T21 | PASS logic / partial visual | Distinct HR profiles/6cameras/history and actual HRhold+skip tests. Multirunner official equivalence broader suite. |
| T22 | PASS unit+browser | Pitch->field, immutable substituted actors, monotonic time, repeated replay no official/save mutation. Contact microframe alignment player/input. |
| T23 | PARTIAL | Existing field/online replay checks pass; full ABS/basechallenge success+fail browser matrix not independently run here. |
| T24 | PASS browser | all->next->end->tab/scroll->repeat->real restart->pause->home. Old archive discarded and live/mixer game detached. |
| T25 | PARTIAL | Empty clips preserves result HTML, no saved-game size growth. Close/shutout/draw/oldsave matrix root. |
| T29 | PASS mocks | Exact v381/v376 conditions, concurrent timestamps, independent delayed audio, no late generation voice. Physical listening unverified. |
| T30 | PASS mock+OfflineAudio+core lifecycle |4 music/voice sources+SE simultaneous; stereo headroom/master0; browser pause/resume/mute/unmute/replay/result/rematch/home. User imported-track migration root. |
| T31 | PASS unit | Existing momonga-audio-v376 and new v383 cases: actual predicted prelanding once; prediction leaves official ball unchanged; catch-before-seats/never-reaches-seats/fair/bounce/replay/mirror/fast-forward suppression; Tokyo real audience Z conversion and zero-attendance geometry preserved. |

## Known baseline failures / next work

- contact-running-v41.cjs line26 runners.every fails on baseline also. Parent informed.
- live-vision-v315.cjs line22 legacy fixed dashed-ring/altitude-guide string: input agent informed, not disabled.
- match-polish-v329.mjs old baseline FAIL at legacy source string. Updated to execute actual playCharacterVoice in a VM and verify current player source, wrong source rejection and replay rejection. All original weather/foley/quality/replay tests retained; current PASS.
- online-results-v313.cjs former minimal review stub lacked highlights(). Changed to real PlayReview and additionally assert guest with no local records has no gallery. Authoritative result, host/guest win/loss/draw, substitutions, tabs/rematch and stale/duplicate messages all PASS.
- Recorded19 baseline/current regressions in work/R6-R9-regression.json:19 current PASS; baseline17 PASS. Players agent updated momonga-cuts-v307 extracted renderer fixture with actual motion helper and styleGamePlayer stub; actual geometry/expression/framing/reset assertions retained, current PASS.
- Final browser rerun PASS after CSS/lifecycle additions; v383 unit rerun PASS after protected pitch/action/touch moments updates. No known new R6/R9 regression. Release/publication and broad model/camera/multidevice matrix entirely root/other agents; no claim of real-device testing.

## Root follow-up R1-07: frame HUD/audio audit

- Scope limited to updateCenterPitchHUD/updateRunningUI/updatePlayTools/syncAudio and runner-map drawing attributes. Input bindRunnerMap and frame update ordering unchanged. Input owner confirmed runner-map display scope available.
- New actual-browser test tests/hud-mutations-v383.mjs invokes the shipped four functions100 times with an unchanged actual game state; MutationObserver counts writes, getBoundingClientRect wrapper counts layout probes, AudioParam.setTargetAtTime wrapper counts automation scheduling, JSON snapshot checks no official mutation. State transitions separately assert pitch/field projection, moved runner marker, paused mode disabled and aria-pressed mode change.
- Before guards: aim400 mutations; field1100; paused field1100. No layout reads or redundant audio scheduling in these four functions. The existing syncAudio/NightAudio scene-key/BallparkMusic volume guards therefore retained untouched.
- After minimal attribute/property equality guards: aim0/field0/paused field0; layout0/audio scheduling0. SVG ball/runner coordinates still change when the actual projected number changes. No claim of global FPS improvement from this narrow count.
- Added localization before running-mode/runner-map accessible label comparisons so the translation observer does not rewrite the same Japanese text on every non-Japanese frame. Final Japanese/Traditional Chinese/Korean test PASS: all5 measured states have0 mutations,0 layout probes and0 extra audio schedules across100 identical calls each.
- Real regression PASS: defense-control-v304, multi-running-v271, field-play-v338. runner-map-v20 existing baseline/current both fail the unchanged runnerMapState moving fixture atline9; no change made to that state function or assertion. git diff --check PASS.
- Files added to root pin list: runner-map.js (app.js already included). Before/after measurement artifacts: tests/screenshots/v383-broadcast/hud-before.json and hud-after.json.

## Resumed audit by /root/spec_audit_r369

Base of continuation: f3b5d4b working tree; prior uncommitted changes preserved. The preceding PASS entries describe the previous execution; fresh outputs for this continuation are `work/R6-R9-resumed-regression.json`.

### Additional gaps found and fixed

- R6-05/R3-05: `PlayReview({lighting})` accepts an optional value-only renderer callback. The initial pitch/field/walk context owns a deep copy of `{mode,dusk}` plus the original game time. Replay advances its own projected time; it does not freeze actor time or change the live game. Root wired the callback in app.js; the players/venues agent owns restoration of the renderer's live dusk state and contact poses.
- R6-06: a final ordinary out or a low-importance final strikeout could be absent/evicted when six earlier HR clips filled the gallery. The latest completed recording now shares the already bounded recorder frames/context, contains no game/renderer/team duplicate, is cleared at the next pitch/field, and is promoted only on the engine's actual `ended` state. The result modal's synchronous `highlights()` read finalizes it once. Count/frame/4.5 MB archive limits still apply, finalization releases the temporary reference, and home/reset cannot rearchive it. No ending-rule calculation or fabricated winner was added.
- R6-06: confirmed scoring walks, including walkoff walks, now enter the independent gallery using their recorded pitch/context. The legacy live four-ball clip and online wire remain separate and unchanged. Missing-history old saves still have an empty gallery.
- R6-06: the gallery now uses the strict ordinary-quality match boundary, excluding competition/CT/survival/draft battle/conquest and the other existing wrapper modes.
- R6-06: the previous three selectable field views did not cover the requested pitch/contact/aerial candidates. Added contextual pitcher-back, catcher-near, batter-side, recorded bat-contact and overhead angles, alongside existing flight/base/outfield views. Pitch-only clips offer only applicable pitch views; contact requires actual engine contact3D and pitch lead-in. A selection restarts the recorded clip so its short pitch/contact segment can be seen. Static obstacle rays, roof clearance and actual projected subject bounds reject unsafe angles and use the existing replay camera. Live gameplay and official challenge cameras never enter these options.
- R6-06: a pitch-only default is normalized to the available camera list, so the selector and actual initial angle agree. Contact additionally requires an early recorded field frame (<=0.23 s); a late-start field clip cannot advertise missing impact footage.
- R9-02: renderer support contacts from pitcher landing/batter steps were discarded by a field-only gate. Those real contacts now sound during windup/pitch/miss, with per-pitch/contact deduplication; idle, pause, replay and missing-pose states do not receive a timer fallback.
- R9-02: the same-pitch sound identity suppressed repeat UI taps and independent bounced throws. UI actions receive unique identities; each thrown-ball object gets its own bounce identity. A physical hit/perfect pair retains one shared contact identity.
- R9-01: pending result/cheer loads are discarded when their scene becomes inactive or muted. Existing playing nodes remain available for smooth volume restoration; a delayed result cue does not become a backlog after leaving a menu.
- R6/R7 result locale: actual screenshots exposed a partial Japanese story sentence in Traditional Chinese and a generic translation of the one-character hit column as “cheap” in Traditional Chinese/Korean. `lineScoreHTML` now emits the baseball term `安打` only for that column. Three exact catalog keys localize the story heading and top/bottom scoring sentence; generic `安` entries elsewhere are untouched. The new `results-locale-v383.cjs` runs actual report HTML through the shipped i18n traversal, covers all three languages and both halves, preserves escaped custom names, and checks no report mutation.

### Fresh validation

- `replay-audio-lifecycle-v383.cjs` first failed on the missing final-out archive before the fix, then passed. It now executes real engine final groundout/strikeout/walk transitions; verifies immutable historical lighting/time, bounded shared references, no post-reset archive, strict mode exclusion, all contextual camera projections, opaque-wall/low-roof fallback, actual contact descriptor availability, support-foot events and sound identities. Official snapshots are unchanged by finalization, camera selection and replay.
- `broadcast-audio-v383.cjs` adds delayed result-load cancellation without resetting the match generation. Existing parallel voice/music and game-event checks remain intact.
- Fresh 22-test pure Node regression: 22 PASS, 0 FAIL (exact commands/output/HEAD in the resumed JSON). First continuation browser regression PASS for its asserted scope: five contextual camera options really changed the renderer camera, all gallery controls restored the result state, three-language gallery controls/row bounds passed, replay emitted no new event audio, and restart/home cleared the previous game. Subsequent image inspection found the separate report-locale defects above; the prior browser did not assert that story/column text. Actual OfflineAudioContext peak 0.6156819463, RMS 0.1577007449 / 0.1719242852, zero clipped samples, master mute exact zero. Retention was 1,704,327 UTF-8 bytes / 126 field+pitch samples for two fixture clips. Chromium 140.0.7339.0 / SwiftShader WebGL.
- Inspected all five new angle screenshots at 390×844. Pitcher-back shows pitcher and battery; catcher-near shows pitch line and batter; batter-side shows ball and battery; overhead keeps ball, ground and pitcher readable. The contact view placed the catcher partly in front of the batter, so it was moved to a field-side diagonal and now frames all eight corners of the plate actor volume. Node framing/obstruction/roof tests PASS after that change. A final browser capture at the first actual field-contact frame is pending the serialized GPU slot; the earlier pre-contact image is not the final contact approval.
- `git diff --check` PASS. Hardware listening on Android/iOS/earphones/speakers remains UNVERIFIED; no new external recordings or network dependencies.

### Exact R6 / R9 completion map for integration

| Specification item | Implemented path and fresh evidence | Remaining verification boundary |
| --- | --- | --- |
| R6-01 priority, 3 tempos, old-save default, online compatibility | Existing game cut policy and `match-intro.js` retain full 34.2 / 29 s, standard 18 / 15.6 s, fast 1.2 / 0.65 s. `broadcast-audio-v383` tests live input/review/paused exclusions, old/default full and online full. The browser tests actual explicit skip, background tap, pause and resume. | Whole-match three-mode score equivalence belongs to the input/root suite. |
| R6-02 nine defenders, position-dependent arrivals, no DH, labels, skip cleanup | `starting-lineup.js`, intro and renderer use the same per-position roster at top/bottom; nine distinct role motions including SS backhand and RF relay. `broadcast-audio-v383`, `match-intro-v350` and `homer-lineup-v353` PASS. | Players/venues owns actual all-family pose, bounds, label and arrival-image evidence. |
| R6-03 live pitch/ball cameras, shared framing subjects | `field-camera.js` keeps `followPlay → guard → stabilize`, adds the same ball/nearby two fielders and only released throw targets to guard/stabilize. Fresh `field-play-v338` PASS; custom gallery angles never affect live input or official challenge cameras. | R1/R2/R3 camera/physics suites own live release/aim projection, fence/pole/roof scenes and all-model occlusion. |
| R6-04 intros, pressure/K/good-play/result/HR flow | Actual batter order/position/current box values replace fabricated intro details. Existing confirmed-event cuts/12 HR styles and real runner progression remain; deterministic recent-history choice avoids the previous two ordinary style/opening repetitions without simulation RNG. `broadcast-visuals-v341`, `homer-lineup-v353`, `broadcast-audio-v383` PASS. | Whole-match draw/shutout/walkoff and multi-runner/skip equivalence are integration coverage, not inferred from a camera fixture. |
| R6-05 pitch-to-field record, important moments, immutable actors/time/light, restoration | `play-review.js` retains <=100 pitch samples separately from <=385 field frames, protects discrete ball/holder/touch transitions, interpolates coordinates and snapshots actors plus renderer lighting. Real pitch→field and replacement-pitcher/name tests PASS; legacy walk, ABS, base challenge and online codec tests PASS. Browser snapshot/event/save invariance and result tab/scroll restoration PASS. | Physical contact pose correctness is jointly checked by the player agent; revised contact-camera image approval is pending as stated above. |
| R6-06 result library, final outcome, scoring walks, UI, all requested angles, online scope | Separate 6-clip (low-memory 3), 1152-sample / 4.5 MB library; actual final out/K/walk promotion protected, overturn updates, strict ordinary-match gate, no historical fabrication. `replay-audio-lifecycle-v383`, `broadcast-audio-v383`, `online-results-v313`, `online-sync-v236` PASS. Actual one/all/next/end/view/repeat/rematch/home browser controls PASS. | Final revised contact-camera image approval pending; hardware devices not used. |
| R9-01 shared buses, parallel voices/music, volume/lifecycle, lazy loading | `NightAudio` effects/crowd/master/compressor and `BallparkMusic` independent serial slots/SongVault retained. Home audio fetch 0; gesture loads 6 frequent files; failures retry after 2 s; generation and inactive/mute cancellation reject late sounds. Mock concurrent slots and actual 4-source offline mix PASS. | SongVault saved/imported-track migration belongs to root's upgrade suite. |
| R9-02 swing/contact/catch/bounce/wall/foot/bench differences and deduplication | Existing `NightPlayFeel` six contact kinds map to band/rate/gain/duration; metal layer and wood-only break; velocity-sensitive mitt/catch; distinct surface/wall impacts. Real renderer support events include pitcher/batter and field actors, wet dirt/slides, nearest max two. New lifecycle test proves one contact identity, distinct repeated UI actions and separate thrown-ball bounce identities. | Numerical/mocked waveform behavior is verified; subjective device listening is UNVERIFIED. |
| R9-03 acoustic profiles, camera-based pan, audience and situation response | `setPark` keeps five venue profiles with restrained roof reflections and occupancy absorption. `setListener/panAt` follow camera right with short smoothing; only remote wall impact is delayed. Empty crowd suppresses crowd only. Fresh tests prove camera reversal and empty stands with audible field events; audio params are state/change guarded. | Subjective scale/clarity on physical stereo/mono speakers is UNVERIFIED. |
| R9-04 fixed Miichan/Momonga/mixed-team/confirmed-result/restart/foul rules | Existing event functions kept; `miichan-v381`, `momonga-audio-v376`, `music-v49`, `momonga-cuts-v307`, foul forecast and late-load regressions PASS. Recorded replay never emits another voice/DJ request. Foul test uses actual engine forecast and Tokyo scene-Z conversion, catch-before-seats/never-reaches/fair/bounce/replay/mirror/fast-forward exclusions. | No new event dispatcher or external voice asset introduced. |
| R9-05 mock, offline, gesture, lifecycle, failure and listening checks | Fresh 22 Node tests and full browser lifecycle PASS. Actual OfflineAudio confirms nonzero two-channel output, no clipping and exact master silence; delayed-load/retry recovery tested. Audio noise has its own PRNG; recorded replay cannot update the official game. | iOS/Android and physical earphone/phone-speaker listening remain UNVERIFIED. |

### Audible differences implemented (not a claim of hardware listening)

- Sweet contact has a sharp upper-frequency transient; solid contact is shorter and drier; jammed contact lowers pitch/bandwidth; tip contact is lighter/higher; weak and bunt reduce the transient and gain. The actual contact descriptor, including an out on a sweet swing or a hit on a jammed swing, chooses the sound.
- Foot contacts distinguish granular dry dirt, softer/duller wet dirt, short natural-grass steps, artificial-surface scuffs and longer slides. Actual planted support transitions drive them; distant actors are quieter and only the nearest two events per frame can sound.
- Padded, metal and concrete wall responses differ in resonance/bandwidth. Distant wall impacts alone receive a propagation delay capped at 0.22 s; contact, warning and input feedback remain immediate.
- Taipei dome, other domes, school fields, professional outdoor parks and remaining parks have distinct stylized reverb tails/wet levels. Attendance reduces the wet share; this is a designed acoustic model, not measured real-venue acoustics.
- Existing crowd state grows from pressure to deep flight to confirmed result, with separate attacking/defending reactions, short gain ramps and no full-stand cheer at zero attendance. Bench claps remain short and quiet under character voices and DJ.

