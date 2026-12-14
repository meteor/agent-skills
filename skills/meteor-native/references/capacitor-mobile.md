# Capacitor on Android and iOS

## Set up the provider

Start with the [Capacitor mobile checkout](preview-setup.md). This preview
manages Capacitor 9 and starts at 9.0.0. It requires Node.js 24+ for Capacitor
tooling, JDK 21, the Android SDK 37 toolchain for Android, or Xcode 27+ on
Apple silicon for iOS. Check the [native pre-installation guide](https://github.com/meteor/meteor/blob/035830b4b1635c97d545a0f51d6c1fdb93cc8be4/v3-docs/docs/about/native-stack/pre-installation.md)
for host prerequisites. The deployment floors are Android API 26 and iOS
16. SPM is the default for new iOS projects; preserve existing CocoaPods
projects where a plugin needs them. Confirm plugin peers and platform
requirements individually rather than matching plugin major numbers blindly.

From the app, with `METEOR_BIN` and `METEOR_CHECKOUT` from preview setup:

```bash
"$METEOR_BIN" add capacitor
packs="$(mktemp -d)"
"$METEOR_BIN" npm pack --pack-destination "$packs" \
  "$METEOR_CHECKOUT/npm-packages/meteor-capacitor" \
  "$METEOR_CHECKOUT/npm-packages/meteor-rspack"
"$METEOR_BIN" npm install --save-dev "$packs"/*.tgz
```

Use the checkout packages needed by the app. Meteor can install the core, CLI
and selected native platform dependencies on the first native command. If
`meteor.autoInstallDeps` is `false`, install reviewed dependencies yourself;
managed version checks still apply and `meteor update --npm` still installs or
updates them. `meteor.capacitor.autoManageDeps: false` is a different decision:
the application owns dependency versions, installation and repairs. Use it
only with a known compatible self-managed stack and matching native Meteor
runtime. It does not make Capacitor 7/8 managed configurations.

## Configure and run

Set the effective native ID and app name before adding platforms or generating
projects. Keep the existing `capacitor.config.*` source, including TypeScript
or ESM config when present. `defineConfig` merges Meteor defaults; Meteor owns
generated `webDir` values. Leave `server.url` unset for bundled production and
use Meteor's backend options.

```js
const { defineConfig } = require('@meteorjs/capacitor');

module.exports = defineConfig(() => ({
  appId: 'com.example.myapp',
  appName: 'My App',
}));
```

On the Android emulator:

```bash
"$METEOR_BIN" add-platform android
"$METEOR_BIN" run android --mobile-server http://10.0.2.2:3000
```

On a compatible Mac with an iOS simulator:

```bash
"$METEOR_BIN" add-platform ios
"$METEOR_BIN" run ios --mobile-server http://localhost:3000
```

Skip `add-platform` for an existing entry. Run native workflows sequentially
in one app copy. Track maintained `android/`, `ios/` and config changes;
exclude generated web assets, wrappers, caches and secrets. Do not edit the
staging snapshot under `_build/native-*` as application configuration.

Bundled mode is the default and is the mode for HCP testing.
`METEOR_CAPACITOR_MODE=livereload` loads the dev server directly. Use
`android-device` or `ios-device` for physical devices and set a reachable
`--mobile-server`. If selection is ambiguous, list devices with
`npx cap run android --list` or `npx cap run ios --list`, then set
`METEOR_CAPACITOR_TARGET`. A `METEOR_CAPACITOR_SKIP_NATIVE_RUN=1` sync does not
launch the app.

Install plugins through npm, sync and rebuild when native code changes. Guard
Capacitor API calls with `Meteor.isCapacitor` and platform/availability checks.
Use app types via `meteor types` and the npm companion's own declarations when
using TypeScript. For an Android WebView use Chrome's `chrome://inspect/#devices`;
for iOS use Safari's Develop menu and a debug WebView with inspection enabled.
Check DDP and one real native plugin action before blaming the app's client code.

## Package and update

```bash
"$METEOR_BIN" build ../android-out --platforms=android --server=https://app.example.org
"$METEOR_BIN" build ../ios-out --platforms=ios --server=https://app.example.org
```

Output is under `android/` or `ios/` in the output directory. Android defaults
to an AAB unless configuration selects another format; `--packageType=apk`
or `--packageType=bundle` overrides it. Use the app's Gradle signing config or
reviewed Capacitor build options. Verify the artifact and signer. iOS device
IPA export needs a configured team, profiles and signing even in Debug; use
`meteor run ios` for simulator verification. For mixed targets, select
`--platforms` to avoid building unrelated projects. Keep signing values out of
source, logs and public settings.

Deploy the backend separately; keep the native web program in its server
bundle for HCP. The default `meteor.capacitor.hcp: "webapp"` enables Meteor's
bundled updater, driven by `autoupdate`/`reload`. `"none"` or `false` disables
it for an intentional static build or a different updater. Test a new served
version on the installed client, let it activate and cold-launch it; confirm
the app still reads reactive data. A live-reload result does not prove the
packaged updater, and plugin changes need a new binary.

Examples: [Meteor Drop, Stock Scanner and Civic Snap](https://github.com/meteor/examples/pull/47).

---
Source: https://github.com/meteor/meteor/blob/035830b4b1635c97d545a0f51d6c1fdb93cc8be4/v3-docs/docs/about/native-stack/capacitor-mobile.md
