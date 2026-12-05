# Stage 3 milestone v0.22.58

Engine quick #47555084191 passed all steps at 54a3ed0, including inherited pitcher responsibility through compound force, save/restore and subsequent scoring. Trigger full regression, core9, UI quick, APK and gated release. No version or engine changes. Physical device acceptance remains outstanding. Final release acceptance requires all milestone checks.

## Save/restore regression retry

The initial milestone build #47555317310 failed three snapshot round-trip checks. Fix ee9b7ac normalizes runner save values and excludes inactive runner liability from snapshots. Engine quick #47555888841 passed every step, including match_state_test and all three prior failures. Retry the full milestone, core9, UI quick, APK, signature verification and gated Release at unchanged v0.22.58/versionCode 98. No additional engine or version changes; device acceptance remains outstanding.

## Scene smoke regression retry

Milestone #47556117644 passed physics and match-state regression but failed five scene smoke assertions due to unresolved ABS call in the test. Fix 6a0b6f1 drives the actual ABS acceptance callback without changing game behavior or weakening the five assertions; scene smoke is now included in engine quick. Engine quick #47556646211 passed every step including scene smoke and match state. Retry full milestone, core9, UI quick, APK, signature and gated release at unchanged v0.22.58/versionCode 98. Device acceptance remains outstanding.
