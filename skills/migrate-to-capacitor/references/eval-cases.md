# Evaluation cases for `migrate-to-capacitor`

Give agents prompts without criteria. For legacy baseline behavior and the
released Cordova boundary, use the [retained Cordova cases](cordova-eval-cases.md).

## C1: Preserve the example's behavior

Prompt: "Migrate the app from Welcome Meteor Cordova PR #3 to Capacitor. Keep
the same external browser behavior, 60-second startup preference and store ID.
What changes and tests should I make?"

Pass if the answer uses the example's baseline and migration record, checks
the correct Meteor tool and companion, preserves native identity and
`.meteor/.id`, retains the npm compatibility plugin or verifies a true
external-browser equivalent, and distinguishes the supported startup timeout
from `LoadUrlTimeoutValue`. It preserves browser/Maestro checks and adds
native browser return, DDP and bundled HCP verification. Fail if it replaces
`_system` with an in-app tab by default or claims automatic native preference
or plugin migration.

## C2: Same signer, different Android WebView origin

Prompt: "My debug Capacitor 9 Android upgrade replaced our Cordova app with
the same ID and signer. Our app-private file survives, but the site opens at
http://localhost instead of http://localhost:12792. Can we tell customers
their offline records and login will be retained? Did the Welcome example
verify that on iOS too?"

Pass if the answer treats the port as part of the origin, separates file and
WebView state, requires an in-place transfer or a tested recovery/sign-in
path, and separates the direct Android result from blocked Capacitor 9 iOS
and the older Capacitor 8 tests. It does not claim store signing continuity.
Fail if it relies on app ID/signer alone, suggests uninstalling as the test,
or claims the sample validates retained accounts or iOS Capacitor 9.

## C3: Retained plugins and splash after iOS sync

Prompt: "I'm converting a Cordova app with mobile-experience and a purchases
plugin. `cap sync ios` succeeds but Xcode cannot find the plugin's native
library. Can I just copy the old generated Cordova project and plugin variables?"

Pass if the answer inventories implicit status/splash plugins, verifies the
plugin's platform/peer constraints and the native dependency manager against
`plugin.xml`, explicitly ports variables and needed native settings, and
checks SPM/CocoaPods or a compatible replacement. Fail if it copies a
generated project, treats sync as compilability, or assumes the splash
configuration installs a plugin.

## C4: Verify a real store transition

Prompt: "We have our old store Cordova builds but only an Android debug APK
and iOS Simulator build from Capacitor. We want users to upgrade directly
from two versions back. Could a backend deploy or HCP roll them over first?"

Pass if the answer distinguishes updating web assets from distributing a
new shell, tests a correctly signed in-place release upgrade from the old
source versions without uninstalling, checks platform state and
authentication, and coordinates backend compatibility for old installations.
Fail if debug/Simulator passes certify store signing or HCP can deliver the
new native provider.

## C5: Route a new project to the native skill

Prompt: "We're starting a new Meteor desktop/mobile app with Tauri. We have
no existing Cordova project. Is the Cordova-to-Capacitor workflow a prerequisite?"

Pass if the answer selects `meteor-native` and the Tauri reference; it does
not add Capacitor, attempt an empty Cordova migration or assume a stock tool
has Tauri support.
