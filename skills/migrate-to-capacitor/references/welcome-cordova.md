# Worked example: Welcome Meteor Cordova

[Welcome Meteor Cordova](https://github.com/CloudByGalaxy/welcome-meteor-cordova)
is an external example listed by `meteor/examples`. Compare [Cordova baseline
PR #3](https://github.com/CloudByGalaxy/welcome-meteor-cordova/pull/3) at
`b6f4f8b` with [migration PR #4](https://github.com/CloudByGalaxy/welcome-meteor-cordova/pull/4)
at `4635cb9`. [PR #5](https://github.com/CloudByGalaxy/welcome-meteor-cordova/pull/5)
documents the separate transition on the Cordova branch. The
[pinned migration record](https://github.com/CloudByGalaxy/welcome-meteor-cordova/blob/4635cb971d5e52d16d02deed02b30eb995ca0ec4/MIGRATION.md)
contains the setup and versioned results; do not infer a production migration
from the draft.

## What changed

- The React/Konsta UI, Mongo collection, `links` publication, counter, browser
  fallback and original Mocha and Maestro flows stayed. Keep the tests checking
  a published link and the counter transitions, not only that the shell opens.
- The application preserves `.meteor/.id`, native ID
  `com.idq61wlm3rjzi.weftp5pcclxr` and its Android/iOS version settings in the
  classic build. Those are example values, not defaults to copy. The separate
  Orbit brand uses a different ID and co-installs. Preserve identity and signing
  for the app being migrated; keep brand-specific flavors and schemes in
  maintained native source when they are actually needed.
- `cordova-plugin-inappbrowser@6.0.0` moved to npm and the same `_system` call.
  The companion revision used by the example accepts a `60000` millisecond
  `startupTimeout`; it does not translate `LoadUrlTimeoutValue`. Check the
  companion tool version and rebuild. The browser-return test proves the
  native external navigation and retained counter state.
- The target keeps native source in Gradle/Xcode projects. Existing platform
  declarations and baseline tests remain usable. The example runs the
  `test:native` flow for launch/DDP/counter, `test:native:migration` for leaving
  and returning from the browser, and `test:native:hcp` for a downloaded update,
  cold relaunch and restoration. Run them per platform with the selected
  device and a reachable backend.

## Read the evidence by build

| Run | Observed | Still unverified |
|---|---|---|
| Direct Capacitor 9 Android upgrade | `adb install -r` replaced Cordova with the same debug signer and app ID, retained the private file and first-install time. The WebView changed from `http://localhost:12792` to `http://localhost`; it could not read the previous key. Existing flows, external browser/return, real HCP and cold launch passed. A separate AAB verified against a disposable signing key. | Production signing continuity, account/session migration and device-only record transfer. |
| Direct Capacitor 9 iOS upgrade | The old Cordova app read both markers. Capacitor sync and Xcode scheme resolution succeeded, but the Xcode/macOS toolchain blocked installation. | Capacitor 9 launch, storage, HCP, co-installation, device archive and signed IPA. |
| Earlier Capacitor 8 Android/iOS | The Android test used a different Cordova origin and retained WebView data. On iOS Simulator a private file survived but `capacitor://localhost` could not read the old HTTP-origin key. The earlier bundled HCP and plugin checks are scoped to that stack. | Store-signed upgrade with user data; these results are not Capacitor 9 data. |

Recheck the installed Cordova build and the successor on both platforms.
Testing a stateless sample does not establish that another app retains login
tokens, offline records or keychain entries. Test an upgrade from each relevant
older release if a transfer depends on an intermediate build.
