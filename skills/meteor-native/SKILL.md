---
name: meteor-native
description: >
  Use when choosing, building, or maintaining a Meteor native app with
  Capacitor on Android/iOS, Capacitor with Electron, Tauri on desktop or
  mobile, or an existing Cordova app. Triggers on meteor add-platform,
  meteor run electron, tauri-android, tauri-ios, capacitor.config,
  @meteorjs/capacitor, @meteorjs/tauri, mobile-config.js, native plugins,
  signing or store artifacts, WebView and Hot Code Push compatibility.
  Use this skill when the user asks about a new native Meteor app or a
  confirmed native problem. Route existing Cordova-to-Capacitor transitions
  to migrate-to-capacitor and Meteor backend hosting to meteor-deployment.
  React Native/Expo, standalone Electron, and native Node.js addons have
  separate workflows.
metadata:
  author: meteor
  kind: workflow
  meteor: ">=3.0"
  area: build
  tagline: "Build and maintain Meteor native apps with Capacitor, Electron, Tauri, or legacy Cordova."
  docs_synced_at: "2026-12-14"
license: MIT
---

# Meteor native apps

Package a Meteor web client in the selected native shell. The installed client
connects to a separate Meteor backend over DDP. Keep the app's client, server
and data model unless the native task requires a change.

## Choose the workflow

1. Inspect `.meteor/release`, `.meteor/packages`, `.meteor/platforms`,
   `.meteor/versions`, the npm manifest and lockfile, provider configuration,
   native project and any already distributed binary. Record the desired
   platform, host toolchain and whether the result is a dev run, web update,
   or new binary.
2. Keep the requested provider. For a new app without a preference, compare
   the required targets, plugin behavior, existing bridge code and toolchain.
   Capacitor plus its Electron target can share a Capacitor plugin setup.
   Tauri uses the OS webview, Rust and its own native plugin/capability model.
   Check for a plugin implementation on each target before recommending reuse.
3. Gate commands on the tool and packages that register the target. Meteor
   3.6.3 does not ship these integrations. At this source check the new
   providers are [checkout previews](references/preview-setup.md). Use a
   matching checkout and npm companions, or verify a later release before
   giving released-tool instructions. An npm install alone cannot register a
   Meteor native provider. Legacy Cordova stays available on the supported
   Meteor release the app already uses.
4. Choose the provider reference below. Set the intended identity before
   generating native projects, use a backend URL reachable from the target,
   and preserve application-owned native source and lockfiles.
5. Verify the target launches and completes a native action and a
   DDP-backed action. A successful browser run, sync, or unsigned artifact
   alone does not verify installed native behavior or distribution.

| Target or task | Read |
|---|---|
| Capacitor mobile, `android`/`ios` with the `capacitor` package | [Capacitor mobile](references/capacitor-mobile.md) |
| Capacitor desktop, `electron` or `capacitor:electron` | [Capacitor with Electron](references/capacitor-electron.md) |
| Tauri desktop or mobile, `tauri-*` | [Tauri](references/tauri.md) |
| Keep running, building or updating an installed Cordova app | [Legacy Cordova](references/cordova.md) |
| Move an existing Cordova app to Capacitor | `migrate-to-capacitor`; the [migration guide](https://github.com/meteor/meteor/blob/035830b4b1635c97d545a0f51d6c1fdb93cc8be4/v3-docs/docs/about/native-stack/capacitor-mobile.md#migrate-from-cordova) is also usable without that skill |

## Native runtime and update boundaries

- `web.cordova` is a shared Meteor client architecture. `Meteor.isCordova`
  can be true in Capacitor and Tauri. Use `Meteor.isCapacitor` or
  `Meteor.isTauri` for provider-specific calls, and check the actual API
  where a compatible Cordova plugin is retained. Keep browser fallbacks.
- `--mobile-server` selects the backend for development; `meteor build
  --server` selects the backend for a packaged client. Its WebView origin is
  separate. Use the provider's emulator address or a reachable address for
  hardware; a phone's `localhost` is the phone.
- Hot Code Push (HCP) updates compatible bundled web assets. A live-reload
  development session or a DDP notification does not validate HCP. Test a
  changed client bundle, update activation, cold relaunch and DDP recovery on
  the target. Rebuild and distribute a binary for native plugins, permissions
  or changes to the native compatibility contract. Keep validation enabled.
- `--server-only` skips native packaging; retain the configured native target
  and client program if the hosted backend must serve HCP. Use
  `meteor-deployment` for server hosting. Use `meteor-debugging` when it is
  unclear whether the failure is native, browser, server, or transport.

| Neighboring request | Owner |
|---|---|
| Rspack/SWC/module graph or a native Node.js addon such as `sharp` | `meteor-modern-build-stack` or `migrate-to-rspack` |
| OAuth provider/login behavior | `meteor-accounts` for authentication, this skill for native callback or plugin configuration |
| Expo/React Native or standalone Capacitor, Electron, or Tauri without Meteor's build integration | Keep that workflow; consuming a Meteor backend does not require adding a Meteor native provider |

See [evaluation cases](references/eval-cases.md) for target selection,
preview setup, update behavior and neighboring workflows.
