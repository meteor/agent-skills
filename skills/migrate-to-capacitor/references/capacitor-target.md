# Prepare the migration target

If staying on a released Meteor version without a verified provider, establish
and preserve the Cordova baseline and plan the conversion. Do not select
Capacitor by installing npm packages into stock Meteor 3.6.3. As checked,
[core PR #14633](https://github.com/meteor/meteor/pull/14633) is an experimental
source checkout, verified at [`035830b4b1`](https://github.com/meteor/meteor/tree/035830b4b1635c97d545a0f51d6c1fdb93cc8be4).
Use a release containing the integration once its availability is verified.

The checked integration manages Capacitor 9 (starts at 9.0.0). Check the
[native prerequisites](https://github.com/meteor/meteor/blob/035830b4b1635c97d545a0f51d6c1fdb93cc8be4/v3-docs/docs/about/native-stack/pre-installation.md):
Node.js 24+ for Capacitor tooling, JDK 21 and Android SDK Platform 37 for
Android, and Xcode 27+ on Apple silicon for iOS. Check plugins for actual core
peer versions and platform minimums. A self-managed older stack requires its
own compatible companion and native validation; do not use
`meteor.capacitor.autoManageDeps: false` to waive compatibility checks without
establishing that stack. If the iOS host does not meet the prerequisites,
record that boundary and use a compatible host or CI runner.

Initialize the selected checkout with `git submodule update --init --recursive`
and set `METEOR_CHECKOUT` to its root. Use its Meteor executable in the
migration app:

```bash
export METEOR_BIN="$METEOR_CHECKOUT/meteor"
"$METEOR_BIN" add capacitor
packs="$(mktemp -d)"
"$METEOR_BIN" npm pack --pack-destination "$packs" \
  "$METEOR_CHECKOUT/npm-packages/meteor-capacitor" \
  "$METEOR_CHECKOUT/npm-packages/meteor-rspack"
"$METEOR_BIN" npm install --save-dev "$packs"/*.tgz
```

Use the Rspack package for the Rspack workflow. Retain the application's lockfile
and package manager where possible. Do not commit machine-specific tarball
paths. A source-checkout example's `.meteor/release` of `none` or changes to its
package selections are not a general migration recipe. Verify the matching
runtime again after installs and before generating or syncing native projects.

Set the known identity in the app's config, preserving any existing native
customizations. Keep its `android`/`ios` entries; only add a missing target.
Once the selected platform tooling is ready:

```bash
"$METEOR_BIN" run android --mobile-server http://10.0.2.2:3000
```

Stop that run before starting a different native workflow in the same app:

```bash
"$METEOR_BIN" run ios --mobile-server http://localhost:3000
```

Use a reachable address for physical devices. Meteor prepares the bundled web
program and syncs each native project. Use bundled mode for HCP testing, and
`meteor build --platforms=<target> --server=<deployed-url> <output>` with signing
to validate a real artifact. A simulator `.app` is not a signed device IPA.

---
Source: https://github.com/meteor/meteor/blob/035830b4b1635c97d545a0f51d6c1fdb93cc8be4/v3-docs/docs/about/native-stack/capacitor-mobile.md
