# Maintain a legacy Meteor Cordova app

When the user wants a Cordova fix, keep that provider. Check `.meteor/release`,
`.meteor/platforms`, `.meteor/cordova-plugins`, `.meteor/versions` and
`mobile-config.js`. Choose Android and Xcode tooling against the resolved
platforms. For example, Meteor 3.5.2 pins `cordova-lib@13.0.0`,
`cordova-android@15.1.0`, and `cordova-ios@7.1.1`. Do not replace these with
the newest global Cordova CLI/platforms to fix an existing app.

Use Meteor platform and plugin declarations and app-owned `mobile-config.js`
or `cordova-build-override/` for persistent changes. `App.configurePlugin`
sets install variables; it does not install a plugin. Check both direct
declarations and Atmosphere packages' `Cordova.depends`. For plugin calls
verify native readiness and the actual API, and preserve the browser fallback.
Resolve `METEOR_LOCAL_DIR` before investigating generated `cordova-build/`.
Do not clear local Mongo or edit the generated native project as a durable fix.

```bash
meteor run android --mobile-server http://10.0.2.2:3000
meteor build ../native --platforms=android --server=https://app.example.org
```

Use `meteor run android-device`/`meteor run ios-device` and a reachable host
on hardware. Legacy iOS `meteor build` exports the Xcode project; inspect or
archive/sign with Xcode as needed. Check platform IDs, build version, native
permissions and actual plugin configuration in the artifact before shipping.

## Keep installed clients compatible

Before upgrading Meteor on the backend of a shipped app, compare the effective
native plugin versions and per-platform `cordovaCompatibilityVersions` from
the shipped binary with the candidate `/__cordova/manifest.json`. Do not infer
the embedded `cordova-plugin-meteor-webapp` version from `.meteor/versions` or
an empty plugin list: `webapp` can declare it transitively. If the public
manifest is stale relative to the origin, repair caching only for that endpoint
and verify a new version reaches the installed client. If the compatibility
inputs differ, choose a compatible binary rollout rather than changing caching,
`AUTOUPDATE_VERSION`, or forcing the hash.

For a confirmed shipped `2.0.4` versus target `2.0.5` HCP mismatch on a
staged rollout, cite only the affected release's Cordova section:
[3.6.1](https://github.com/meteor/meteor/blob/84a46d4a618619766b330c6e7cfa268d257fe178/v3-docs/docs/generators/changelog/versions/3.6.1.md#hot-code-push-for-installed-cordova-apps),
[3.5.5](https://github.com/meteor/meteor/blob/84a46d4a618619766b330c6e7cfa268d257fe178/v3-docs/docs/generators/changelog/versions/3.5.5.md#hot-code-push-for-installed-cordova-apps) or
[3.4.4](https://github.com/meteor/meteor/blob/84a46d4a618619766b330c6e7cfa268d257fe178/v3-docs/docs/generators/changelog/versions/3.4.4.md#hot-code-push-for-installed-cordova-apps).
If HCP must keep working until a new binary is ready and all other native
compatibility inputs match, document that the temporary app pin
`meteor add cordova:cordova-plugin-meteor-webapp@2.0.4` defers the native fix.
Verify on the shipped clients. Remove the pin with
`meteor remove cordova:cordova-plugin-meteor-webapp` before building the
patched binary, verify the embedded fix, and coordinate the backend switch.
Do not recommend this pin for other releases, compatible builds, or as the fix
for malformed assets. For a rejected manifest repair the producer rather than
turning validation off or decoding all literal percent escapes.

The full legacy troubleshooting and baseline references are bundled with
`migrate-to-capacitor`. If only `meteor-native` is installed, consult the
[released Cordova-only reference set](https://github.com/meteor/agent-skills/tree/v1.1.2/skills/meteor-native/references)
for version-specific WebView, plugins, and device troubleshooting.

---
Source: https://github.com/meteor/meteor/blob/devel/v3-docs/docs/about/cordova.md
