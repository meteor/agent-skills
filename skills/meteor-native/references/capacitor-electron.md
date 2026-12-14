# Capacitor with Electron

## Set up and run

Use the [desktop-enabled Capacitor checkout](preview-setup.md).
This is the `capacitor` Atmosphere package's Electron target, built with the
Capawesome Electron adapter. Use Node.js 24+ for the desktop tooling. The
preview does not require the Android SDK or Xcode for a development window.
The branch docs report packaged/HCP checks on macOS Apple silicon; do not
promise Windows or Linux packaging from that evidence.

From the app, after initializing the matching checkout:

```bash
"$METEOR_BIN" add capacitor
packs="$(mktemp -d)"
"$METEOR_BIN" npm pack --pack-destination "$packs" \
  "$METEOR_CHECKOUT/npm-packages/meteor-capacitor" \
  "$METEOR_CHECKOUT/npm-packages/meteor-rspack"
"$METEOR_BIN" npm install --save-dev "$packs"/*.tgz
"$METEOR_BIN" add-platform electron
"$METEOR_BIN" run electron
```

In an existing app that declares the matching packages, use the guide's
`--no-save` preview install. `capacitor:electron` is an alias for `electron`.
Do not add Android/iOS to make Electron work. Meteor uses the `web.capacitor`
logical target backed by `web.cordova`. Share the app and `capacitor.config.*`
with mobile targets when useful; check each plugin's Electron implementation.
For example, use a desktop file picker when a mobile camera API has no
working desktop equivalent.

Runtime: start with bundled files to validate HCP. For Rspack Fast Refresh
in the desktop shell, use `METEOR_CAPACITOR_MODE=livereload` with the matching
Rspack companion; check the same-origin proxy if that workflow fails. Keep
context isolation and sandboxing enabled and renderer Node integration disabled.

## Build, serve and verify

```bash
"$METEOR_BIN" build ../desktop --platforms=electron --server=https://app.example.org
"$METEOR_BIN" build ../backend --platforms=electron --server-only
```

The first build writes the desktop ZIP to `../desktop/electron/` and produces
a server bundle. Serve the backend separately at the selected HTTPS URL; use
loopback HTTP only for local testing. Leave `server.url` unset in bundled
configuration. Add `web.browser` to `--platforms` when the backend must also
serve a browser app. Keep native compatibility inputs with the backend
source: `.meteor/.id`, `capacitor.config.*`, `meteor.electron`, the maintained
`electron/` project, both lockfiles and
`electron/meteor-native-dependencies.json`. Keep transient Capawesome output
out of source control. Match `--mobile-settings` public values to the backend.

Open the packaged app, test DDP and a desktop action, deploy a changed web
program and verify activation, startup confirmation and offline reopening
from the confirmed bundle. Keep startup failure recovery enabled. Native
plugin or Electron/main/preload changes require a new artifact. Refresh the
desktop dependency snapshot and increment `meteor.electron` for ABI changes
outside tracked inputs. Application signing and notarization are separate from
the ZIP build.

Examples: [Meteor Drop, Stock Scanner and Civic Snap on desktop](https://github.com/meteor/examples/pull/61).
For an existing Capawesome shell, follow the
[companion's main entry point guide](https://github.com/meteor/meteor/blob/384787b4d14e7f46031be6959de1218feef7c673/npm-packages/meteor-capacitor/README.md#desktop-main).

---
Source: https://github.com/meteor/meteor/blob/384787b4d14e7f46031be6959de1218feef7c673/v3-docs/docs/about/native-stack/capacitor-desktop.md
