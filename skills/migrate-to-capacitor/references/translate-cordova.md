# Translate Cordova behavior to Capacitor

Capacitor does not run Meteor Cordova's `mobile-config.js` or install plugin
variables and hooks from Meteor's Cordova declarations. Preserve the behavior
of each setting explicitly.

| Cordova input | Migration decision |
|---|---|
| `App.info({ id, name, version, buildNumber })` | Recover effective IDs and versions from generated/shipped artifacts. Set initial `appId` and `appName`; verify Gradle application ID, `versionCode`/`versionName`, and Xcode identifier and versions in the maintained native projects. |
| `.meteor/cordova-plugins`, npm and Atmosphere `Cordova.depends` | Inventory direct and implicit plugins, including `mobile-experience`'s status bar and launch screen. Decide retain, replace, retire, or port for each. Capacitor discovers plugins in npm dependencies and devDependencies, including compatibility plugins retained for an old app. Check the next sync with `npx cap ls android` or `npx cap ls ios`; if scoping `includePlugins`, keep the required Meteor runtime/HCP package. |
| `App.configurePlugin`, installation variables, hooks | Check `plugin.xml` and native requirements; port configuration that Capacitor cannot apply. A successful sync does not prove an iOS dependency compiles under SPM. If a necessary plugin depends on CocoaPods, use a compatible CocoaPods project or a verified SPM-compatible release/replacement. |
| `App.setPreference`, `App.settings` | Map the consuming behavior to a supported Capacitor option or native config. Use JS/TS config for environment-specific build inputs. The Capacitor `defineConfig` context is not Cordova's `App.settings`. Do not copy unknown preferences into `cordova.preferences` and assume Meteor consumes them. |
| `App.accessRule` | Treat navigation, network policy and opening external apps as separate concerns. Use narrow navigation allowlists; preserve required intents/URL schemes, CORS/CSP, Android network security and iOS transport settings. |
| `App.appendToConfig`, `App.addResourceFile`, `cordova-build-override/` | Port the intent into native source, manifests, plist, entitlements, resources or build settings. Do not copy a generated Cordova tree over Capacitor projects. |
| `App.icons`, `App.launchScreens`, `LaunchScreen.hold()` and status-bar code | Regenerate assets from original inputs, preserve the startup/readiness behavior and test both themes, safe areas and gesture edges. Installing a plugin and configuring it are separate operations. |

For `cordova.InAppBrowser.open(url, '_system')`, retain a verified compatible
plugin through npm or choose an API that opens the device's external browser.
`@capacitor/browser`'s in-app tab is a behavior change. Exercise the external
navigation and return on each platform. Keep a browser fallback. Use
`Meteor.isCapacitor` for Capacitor-specific calls and verify the actual
compatibility plugin exists before using its Cordova global.
`Meteor.isCordova` alone cannot distinguish the two shells.

`WebAppStartupTimeout` and `LoadUrlTimeoutValue` have different meanings. The
checked companion exposes `plugins.CapacitorMeteorWebApp.startupTimeout` in
milliseconds for startup/HCP recovery. For example:

```js
const { defineConfig } = require('@meteorjs/capacitor');

module.exports = defineConfig(() => ({
  plugins: {
    CapacitorMeteorWebApp: { startupTimeout: 60000 },
  },
}));
```

Merge the `plugins` entry into the existing config. The default is
30 seconds; verify support in the installed native companion and rebuild
each native app after changing it. The published `0.2.0-alpha.1` runtime lacks
the override. `LoadUrlTimeoutValue` has no automatic mapping to bundled
startup; check what failure the original preference addressed.

Before deploying, compare `location.origin` and a test key from each installed
WebView. A different scheme, host, or port can isolate storage even when the
native app ID and signer are unchanged. Test device-only data recovery, direct
upgrades from supported earlier releases, accounts/session behavior, and
app-private files separately. Keep the older test binary, data backup and
compatibility checks available for the rollout.

---
Source: https://github.com/meteor/meteor/blob/035830b4b1635c97d545a0f51d6c1fdb93cc8be4/v3-docs/docs/about/native-stack/capacitor-mobile.md#migrate-from-cordova
