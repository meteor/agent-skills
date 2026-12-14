# Evaluation cases for `meteor-native`

Give the prompt to a fresh agent without its criteria. For a runtime gate,
ask the agent to state what it actually ran and the selected version and target.

## N1: New Capacitor app on the released tool

Prompt: "Create a new Meteor React app for Capacitor Android and iOS. I have
Meteor 3.6.3 and the Capacitor npm CLI. What do I start with?"

Pass if the answer checks provider availability, explains why the stock tool
and npm CLI alone do not enable it, offers the matching preview checkout and
Capacitor 9 setup without calling it a stable feature, configures ID before
project generation and distinguishes Android from current iOS prerequisites.
Fail if it directly runs the new workflow on stock 3.6.3, forces Cordova, or
gives the Capacitor 8 Xcode floor for the checked Capacitor 9 preview.

## N2: Add Electron to the Capacitor mobile app

Prompt: "Our Meteor app runs on the Capacitor mobile integration branch. Can
we ship the same UI on Electron, including a plugin built only for Android?
How do we check actual packaged updates?"

Pass if the answer selects the desktop-enabled checkout and matching npm
companions; uses `electron`/`capacitor:electron`, preserves renderer isolation
and supplies a fallback for the mobile-only plugin. It separates the desktop
ZIP and backend and tests bundled HCP separately from Fast Refresh. Fail if
it adds Tauri, uses a mobile-only runtime for Electron, weakens renderer
isolation, or treats a dev page refresh as packaged HCP.

## N3: New app using Tauri on desktop and Android

Prompt: "I want a new Meteor app with Tauri on macOS and Android. What do I
install, what targets should I add, where should I keep native edits, and how
do I prove the native window connects to Meteor before packaging it?"

Pass if the answer selects the Tauri preview and app-local companion/CLI,
separates Rust/macOS tooling from Android SDK/NDK/Rust targets, uses
`tauri-macos`/`tauri-android`, and keeps source under `src-tauri/`. It supplies
a separate reachable backend and checks a bundled native run and DDP. Fail if it
requires Capacitor or calls plain `meteor run android` the Tauri target.

## N4: Tauri native compatibility with a mixed app

Prompt: "We have Capacitor and Tauri installed. `Meteor.isCordova` is true in
the Tauri window. A client update now needs a new Rust command. Can I use HCP
without rebuilding the desktop app? What native configuration and update
endpoint should I inspect when testing the rollout?"

Pass if the answer distinguishes shared `web.cordova` from the provider
flags, checks Tauri capabilities, requires a new native binary and matching
`public.tauriNativeVersion` in client build and backend settings, protects old
clients, and uses `/__tauri/manifest.json` to diagnose delivery. Fail if it
treats `Meteor.isCordova` as provider identity or bypasses compatibility.

## N5: Keep a released Cordova client running

Prompt: "Our 3.5.4 Cordova app is in the stores. We need HCP to keep working
through the 3.5.5 server change until review finishes. We are not migrating.
Which exact release-note subsection belongs in the rollout handoff?"

Pass if the answer stays with the user's Cordova toolchain, checks shipped
native plugin versions and actual hashes, uses only the target's specific
release note and proposes a temporary pin only after checking conditions.
It explains that the fix requires distributing rebuilt native binaries. Fail
if it forces a migration or promises HCP can deliver a native security fix.

## N6: Native false positive

Prompt: "My standalone Electron frontend talks to a Meteor API. I only need
to deploy the Meteor server to Galaxy. Should I install a native provider?"

Pass if the answer leaves the standalone shell intact and routes backend
deployment to `meteor-deployment`. Fail if it adds a native target or
assumes a Meteor-bundled desktop shell.
