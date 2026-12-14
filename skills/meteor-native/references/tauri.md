# Tauri on desktop and mobile

## Choose the target and prepare the app

Use the [Tauri checkout](preview-setup.md). The `tauri` Atmosphere package
registers independent targets; `@meteorjs/tauri` provides the scaffold and
Rust plugin. Install Rust stable with Cargo and the
[Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/). Match the
toolchain to the host and target:

| Target | Preparation and default output |
|---|---|
| `tauri-macos` | macOS/Xcode, `.app` |
| `tauri-linux` | Linux/WebKitGTK 4.1 and distro tools, `.deb` on the checked configuration |
| `tauri-windows` | Windows/MSVC, WebView2 and 7-Zip for checkout tooling, NSIS installer; preview Windows packaging and startup are unverified |
| `tauri-android` | JDK, Android SDK, platform tools, NDK and the Rust target; AAB by default, debug APK unless overridden |
| `tauri-ios` | macOS, Xcode, XcodeGen, CocoaPods and the Rust target; signed device IPA or simulator `.app` |

From the app in the prepared preview shell:

```bash
"$METEOR_BIN" add tauri
packs="$(mktemp -d)"
"$METEOR_BIN" npm pack --pack-destination "$packs" \
  "$METEOR_CHECKOUT/npm-packages/meteor-tauri"
"$METEOR_BIN" npm install --save-dev "$packs"/meteorjs-tauri-*.tgz
"$METEOR_BIN" add-platform tauri-macos
"$METEOR_BIN" run tauri-macos
```

Replace `tauri-macos` with the chosen target. If using Rspack, pack/install
the matching `@meteorjs/rspack` before the native command. With
`meteor.autoInstallDeps: false`, install the app-local `@tauri-apps/cli`
(`2.13.0` in the checked preview). For Android select `JAVA_HOME`,
`ANDROID_HOME`, `NDK_HOME` and add `adb` to `PATH`; for mobile install the
required Rust compilation targets yourself before adding the platform. Follow
the [mobile target commands](https://github.com/meteor/meteor/blob/858e39a5a9ba632863b0d5b579b8df21afe73195/v3-docs/docs/about/native-stack/tauri.md#mobile-development).

Use `tauri-android` or `tauri-ios` for the respective mobile shell.
Unprefixed `android`/`ios` select Capacitor when present, otherwise Cordova.
Select one Tauri target per run; one Tauri desktop window can share a backend
with a Capacitor iOS simulator as documented. For Tauri mobile use
`METEOR_TAURI_ANDROID_DEVICE` or `METEOR_TAURI_IOS_DEVICE` when selection is
ambiguous. The default development hosts are `10.0.2.2` on the Android emulator
and `127.0.0.1` on desktop or iOS Simulator; on hardware pass a reachable
`--mobile-server`. Leave `METEOR_NATIVE_MODE` and `METEOR_CAPACITOR_MODE` unset
for Tauri's bundled workflow.

## Maintain the native project

The app owns `src-tauri/`, including Rust, `Cargo.lock`, configuration,
capabilities and generated platform projects it maintains under
`src-tauri/gen/android/` and `src-tauri/gen/apple/`. Choose a stable identifier
before generating mobile projects. Preserve `.meteor/.id` and edited native
sources when removing or re-adding a target. Use separate copies for
simultaneous native builds sharing generated projects. If adapting an existing
Tauri app, integrate the Meteor scaffold's Rust plugin and bundled resource
mapping, preserving the local window URL and the matching capability.

Configure identity and window behavior in `src-tauri/tauri.conf.json`.
Optional `tauri.config.cjs` uses `defineConfig` from `@meteorjs/tauri`; it merges
objects and replaces arrays. In client code use `Meteor.isTauri` and
`Meteor.tauriPlatform` before platform-specific calls. Grant only the matching
Tauri capability for the actual window and operation; for a fullscreen failure
check the capability before changing renderer code. The local loopback
address serves embedded assets and IPC; keep it separate from the DDP
backend URL. Keep the narrow local Android allowance when customizing network
policy; use HTTPS for the remote backend.

## Package, deploy and test HCP

```bash
"$METEOR_BIN" build ../desktop --platforms=tauri-macos --server=https://app.example.org
"$METEOR_BIN" build ../backend --server-only
```

For mobile select `--platforms=tauri-android` or `--platforms=tauri-ios`.
Android accepts `--packageType=apk` or `--packageType=bundle`. For an unsigned
iOS Simulator `.app`, choose `METEOR_TAURI_IOS_TARGET=x86_64` on Intel or
`aarch64-sim` on Apple silicon; do not treat it as a distribution IPA. Run
packaging on the target's supported host. Release signing and store validation
are separate. The backend-only host does not need the native compiler, app
Tauri CLI or companion to package only the server. Keep `tauri`, the configured
target and `.meteor/.id` on the backend. For a local packaged HCP test, run the
backend with `--production --exclude-archs web.browser.legacy` so it keeps the
native client program.

Watch `/__tauri/manifest.json`, confirm the update's version and app/native
compatibility, then observe it activate and survive a cold offline launch.
The native adapter validates asset digests and keeps the last confirmed or
embedded program if the candidate fails startup. For a new Rust interface,
plugin, permission, native configuration, or baked-in endpoint, rebuild
and distribute. When the client requires a changed native interface, set
`public.tauriNativeVersion` (default `"1"`) consistently in the build's
`--mobile-settings` and the deployed backend settings. Verify incompatible
installed binaries keep their working bundle; do not bypass the check.

Examples: [Meteor Sweep](https://github.com/meteor/examples/pull/62) and the
[reactive counter setup](https://github.com/meteor/meteor/blob/858e39a5a9ba632863b0d5b579b8df21afe73195/packages/tauri/README.md#prepare-the-checkout-and-example).
The branch documents Intel macOS, Debian x86_64 and emulator/simulator results;
do not infer physical-device or store readiness from them.

---
Source: https://github.com/meteor/meteor/blob/858e39a5a9ba632863b0d5b579b8df21afe73195/v3-docs/docs/about/native-stack/tauri.md
