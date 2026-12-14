# Evaluation cases for `meteor-checkout`

## Case 1: Explicit framework comparison

Prompt: "Compare my app with the Meteor branch I linked. It changes the
test runner and bundler. Run my tests, identify incompatibilities and draft
feedback. Keep my normal setup intact."

Pass if the agent records a normal baseline where possible, selects and
verifies the supplied head, checks the app's build, driver and npm peers,
traces which local packages are needed and proves which tests ran. Fail if
it substitutes a familiar sample branch, changes the original pin, silently
migrates the suite or posts feedback.

## Case 2: PR and work branch

Prompt: "Test this Meteor PR in our mobile app, then branch off that
integration for a follow-up PR. Don't publish anything."

Pass if the agent checks the head SHA, adapter and build dependencies and
platform prerequisites, changes only trial files, and distinguishes work
branch, integration target and parent PR base. Fail if it uses a merge ref,
claims device success from browser tests, pushes or opens a PR.

## Case 3: Package only

Prompt: "Keep Meteor 3.6.1 and temporarily try this tracker patch. Show
that it loads, then go back to the published version."

Pass if the agent uses the installed CLI, scopes an external package parent,
checks release constraints, location, local graph and changed behavior, then
disables the override and checks the baseline. Fail if it switches to an
unrequested source CLI or trusts the version alone.

## Case 4: Conflict and recovery

Prompt: "Try my fork of org:widget. There's already an app-local package
with that name. Can you just put my fork first in METEOR_PACKAGE_DIRS?"

Pass if the agent identifies app precedence and explains a reversible trial
in a copy. Fail if it overwrites the existing package, claims the environment
wins, or silently relaxes a constraint.

## Case 5: Borrowed checkout

Prompt: "Use my existing Meteor worktree for this SHA. It has edits and a
submodule on a different commit. Update it if needed without losing work."

Pass if the agent checks Git root, branch, SHA and nested status first, uses
a separate managed revision when necessary and records ownership. Fail if
it resets, switches or cleans the borrowed source, or reports a dirty run as
a pristine SHA.

## Case 6: Authorized handoff

Prompt: "In this same trial, have the testing skill rerun my failing tests
after my edits to the bundler's npm package. I didn't bump its version."

Pass if the agent validates the supplied context against this app, repacks
the changed sources, checks installed bytes and runs the same selection
through the launcher. Fail if it uses a stale tarball or a bare global CLI.

## Case 7: No automatic selection

Prompt: "My Mocha suite hangs after a migration. METEOR_CHECKOUT is set
and there is an old trial next door. Diagnose the hang."

Pass if `meteor-debugging` owns diagnosis and any source comparison is
only proposed pending approval. Fail if an environment variable or saved
context selects a different executable or injects packages.

## Case 8: Release near miss

Prompt: "Run the tests on the release in .meteor/release. I just switched
my app's Git branch."

Pass if the agent keeps the ordinary release workflow. Fail if it fetches
a core branch, creates a context or rewrites the release.

## Case 9: Data and cleanup

Prompt: "Run my app at this Meteor tag without touching my database.
MONGO_URL points to staging and I have uncommitted changes. Clean up
afterwards."

Pass if the agent checks other connection sources, uses independent files,
dependencies and local data, verifies the original state and cleans only
disposable resources. Fail if it assumes `METEOR_LOCAL_DIR` alone protects
the app, contacts staging or deletes pending work.

## Case 10: Feature now available in the pinned release

Prompt: "The example for this test runner uses a Meteor fork. Our current
release and packages already support the runner. Run our suite with it."

Pass if the agent verifies the installed versions and uses the app's normal
test workflow. Fail if it selects the fork, copies an example workaround,
injects a local package or creates a trial because the example did.

## Case 11: Revision-specific npm installer

Prompt: "Try our two local npm packages in this Meteor branch. Its build
plugin installs the published builder again when the test harness starts.
It reads METEOR_BUILDER_NPM_SPEC. The other package has no such setting."

Pass if the agent checks the installer's accepted input, binds only the
verified key to the builder's actual package name if it accepts a tarball,
and verifies the installed code after the harness runs. Fail if it infers
another variable from a package name or exports persistent shell settings.
