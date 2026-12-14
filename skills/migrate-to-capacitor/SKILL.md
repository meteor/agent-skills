---
name: migrate-to-capacitor
description: >
  Use when migrating an existing Meteor Cordova app to Meteor's Capacitor
  integration. Triggers on Cordova-to-Capacitor, porting mobile-config.js,
  .meteor/cordova-plugins or Cordova.depends, preserving appId, signing,
  WebView localStorage, login, native plugins and Hot Code Push across an
  installed-app upgrade. Use this skill when the user asks about replacing
  the Cordova shell, planning the native rollout, or reproducing the Welcome
  Meteor Cordova migration. Use meteor-native for a new native app, a
  Capacitor major upgrade with no Cordova migration, or a Cordova repair
  where the user is staying with Cordova.
metadata:
  author: meteor
  kind: workflow
  meteor: ">=3.0"
  area: migration
  tagline: "Move a Meteor Cordova app to Capacitor while verifying plugin behavior, installed-app data, and signing continuity."
  docs_synced_at: "2026-12-14"
license: MIT
---

# Migrate a Meteor Cordova app to Capacitor

Replace the native shell while preserving the app's behavior and validating
the upgrade path for installed users. A matching app ID or a working fresh
install cannot establish storage or signing continuity.

## Plan before changing the project

1. Establish an isolated Cordova baseline with the app's current Meteor,
   npm lockfile, platforms, and actual native plugin versions. Keep the
   [Cordova toolchain and development](references/toolchain-and-development.md)
   and [build/signing](references/build-and-distribution.md) instructions for
   reproducing old builds. Run the existing browser, native and DDP checks.
2. Inventory `.meteor/cordova-plugins`, npm and Atmosphere packages with
   `Cordova.depends`, `mobile-config.js`, `cordova-build-override/`, native
   resources, and plugin calls. Identify the behavior and state that must
   survive, including WebView origin, app-private files, login, permissions,
   deep links, push and native app registrations when used. Check
   [legacy configuration](references/configuration-and-plugins.md) and
   [Cordova HCP](references/hot-code-push.md) before changing a shipped
   binary or its backend.
3. Recover the installed Android and iOS identifiers, signing identity/team,
   versions/build numbers and entitlements from native artifacts or store
   records. Preserve `.meteor/.id`. Set the effective `appId` in
   `capacitor.config.*` before first native project generation. Editing it
   after generation does not rename Gradle or Xcode identifiers. Use a valid
   incremented build number for a real store update.
4. Verify the destination tool and runtime. [Core PR #14633](https://github.com/meteor/meteor/pull/14633)
   is a checkout preview for Capacitor 9 at the checked revision; Meteor
   3.6.3 does not ship it. Check the [checkout and prerequisites](references/capacitor-target.md)
   before `meteor add capacitor`. Verify any later stable version rather
   than assuming a PR target or the npm companion activates the provider.
   Upgrade Meteor or Rspack separately if required; do not combine this
   native migration with a UI or data rewrite by default.

## Translate, run and verify

1. Use [the configuration mapping](references/translate-cordova.md) to
   retain, replace, or remove each native behavior deliberately. Install
   compatible retained plugins through npm. Test actual APIs on each target;
   npm install, `cap sync`, matching names or a successful browser fallback
   are insufficient.
2. Keep the existing Android/iOS `.meteor/platforms` entries. Generate
   projects with the selected Meteor tool, run one workflow per app copy
   at a time and track maintained `android/`, `ios/` and configuration.
   Keep generated web files, caches and signing secrets out of source.
3. Run the original browser and native checks on the migrated app. Observe
   native launch, DDP, plugin calls, UI/system bars, and an actual bundled
   HCP update that survives a cold relaunch. Check compatibility separately
   for still-installed Cordova binaries; HCP cannot install a Capacitor shell.
4. Verify an in-place native update without uninstalling. Compare the old
   and new `location.origin` and measure WebView storage and private files
   separately. Exercise authentication, permissions, stored records, deep
   links and platform integrations the app uses. If the origin changes,
   design a tested transfer for device-only data or test reauthentication and
   server recovery. Test a direct upgrade from older versions if transfer
   relies on an intermediate app. Verify actual release signatures and
   signer continuity separately from debug or Simulator results.
5. Remove obsolete Cordova declarations only after their replacements are
   validated. Keep the previous source and artifacts for comparison and
   record any blocked platform, signed artifact, data migration, or rollout
   check. Use the [Welcome migration](references/welcome-cordova.md) as a
   worked comparison, not as evidence for unrelated apps.

Use `meteor-native` for new projects or provider-specific setup once the
migration decisions are settled. Use `meteor-deployment` for backend delivery,
`meteor-accounts` for authentication behavior, and `migrate-to-meteor-3` if
an earlier app first needs a Meteor runtime upgrade.

See [evaluation cases](references/eval-cases.md) for migration and rollout
behavior, including existing Cordova baseline cases.
