# Prepare the native integration preview

The following branches were open draft PRs when checked. Meteor 3.6.3 does not
include their providers. On a later release, inspect its release notes,
installed tool and matching companions first. Do not select a release number
from a PR's target branch.

| Target | Verified checkout revision | App-side dependencies |
|---|---|---|
| Capacitor mobile | [`capacitor-integration` at `035830b4b1`](https://github.com/meteor/meteor/tree/035830b4b1635c97d545a0f51d6c1fdb93cc8be4), [PR #14633](https://github.com/meteor/meteor/pull/14633) | `capacitor` Atmosphere package and matching `@meteorjs/capacitor`. Pack the checkout's `@meteorjs/rspack` for the Rspack workflow. |
| Capacitor with Electron | [`capacitor-electron` at `384787b4d1`](https://github.com/meteor/meteor/tree/384787b4d14e7f46031be6959de1218feef7c673), [PR #15097](https://github.com/meteor/meteor/pull/15097) | Same package names as mobile; use the desktop-enabled `@meteorjs/capacitor` and matching `@meteorjs/rspack` for Rspack. The mobile companion alone does not provide Electron. |
| Tauri | [`tauri-integration` at `858e39a5a9`](https://github.com/meteor/meteor/tree/858e39a5a9ba632863b0d5b579b8df21afe73195), [PR #15098](https://github.com/meteor/meteor/pull/15098) | `tauri` Atmosphere package, matching `@meteorjs/tauri` companion, and app-local Tauri CLI. Use the same checkout's `@meteorjs/rspack` with Rspack. Capacitor is optional. |

Use a disposable app or migration branch for validation. From the selected
Meteor source checkout in a POSIX shell:

```bash
git submodule update --init --recursive
export METEOR_CHECKOUT="$PWD"
export METEOR_BIN="$METEOR_CHECKOUT/meteor"
"$METEOR_BIN" --help
```

In the directory where you want a new app:

```bash
"$METEOR_BIN" create --react my-native-app
cd my-native-app
```

Or enter an existing app copy. Run the package manager install required by its
lockfile and follow the selected provider reference for local tarballs. Use the
same executable to add the package, add the platform and run or build. Check
`.meteor/packages`, `meteor list-platforms` and resolved npm versions when a
target is missing. A stock CLI on `PATH` or a registry copy of a differently
versioned companion can look installed without providing the target.

Repack after checkout changes and reapply temporary installs after package
manager operations. Publishable app manifests and lockfiles should not acquire
machine-specific `file:` or tarball paths. Preserve existing workspace
dependency management; test a `--save-dev` local install in a disposable copy.
For Windows use the checkout's `meteor.bat` and the PowerShell instructions in
the [Tauri package guide](https://github.com/meteor/meteor/blob/858e39a5a9ba632863b0d5b579b8df21afe73195/packages/tauri/README.md#other-desktop-hosts).

---
Source: https://github.com/meteor/meteor/blob/035830b4b1635c97d545a0f51d6c1fdb93cc8be4/v3-docs/docs/about/native-stack.md
