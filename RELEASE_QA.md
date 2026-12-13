# Twin Bridge City · Street Legends — Phase 8

**Hold public release.** Base commit 669b65d on phase7-performance. The Phase 8 ZIP contains the shared web game assets. Native packaging is separate.

## Verified

- The original host and guest retained input across match starts. Both now clear pending input and state snapshots and force a fresh input report. Quick taps still register once.
- The original cloud loader replaced local data in five malformed cases and reloaded on a failed write. The new checks reject those cases, check XP consistency and show an error without reloading. A valid save writes and requests one reload. This covers restore only. Ordinary local save failures and cloud upload retries still need review.
- Headless mode entry for all ten menu indices, training XP exclusion, CPU victory XP, achievement tier change, four hidden fighter unlocks, story retry threshold and seven tournament pairings with a single cup payout passed. These are targeted checks with synthetic profiles and simulated messages.
- All 55 combat checks and mobile, presentation and performance suites passed. The 192 seeded mirror simulations matched the baseline byte for byte.
- Android manifest and iOS plist parsed. The iOS project references the shared assets. [Phase 7 Android debug CI](https://github.com/officialclepto/twin-bridge-city/actions/runs/49172443671) passed. Local Gradle distribution download was blocked. No Phase 8 native build verified.

## Reproduce from repository root

```sh
set -e
git show 669b65d:android/app/src/main/assets/index.html > /tmp/tbc-before8.html
for suite in combat mobile presentation performance release; do node tests/$suite.cjs; done
MIRRORS_ONLY=1 node tests/balance.cjs /tmp/tbc-before8.html > /tmp/tbc-before8.log
MIRRORS_ONLY=1 node tests/balance.cjs > /tmp/tbc-after8.log
cmp /tmp/tbc-before8.log /tmp/tbc-after8.log
```

## Remaining release checks in priority order

1. Build the exact candidate on Android and macOS. Isolate iOS artifacts first because the workflow can overwrite the latest IPA. Verify signing, version codes, clean install and upgrade from a populated profile.
2. On test accounts, interrupt saves, simulate storage exhaustion and network loss, kill and restart the app, and confirm local and cloud progress survives. Verify retries and account switching.
3. Run two physical phones through online matchmaking, simultaneous inputs, rematch, disconnect and reconnect. Confirm no stuck inputs, duplicate payouts or divergent results.
4. Complete story, arcade, survival, boss rush, daily challenges, side games and party tournament. Verify progression after relaunch. Check local two-player controls and safe areas on small screens.
5. Measure touch-to-display latency, memory growth, frame pacing, heat and audio sync through a sustained session on iPhone and Android. Test interruptions and Bluetooth audio. Confirm participant, music and artwork clearances before distribution.
