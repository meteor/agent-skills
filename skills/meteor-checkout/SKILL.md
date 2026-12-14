---
name: meteor-checkout
description: >
  Use when the user explicitly asks to run or test a Meteor 3 app with
  Meteor source, a framework branch, fork, PR, tag, SHA, or existing Meteor
  checkout, to try a custom local Atmosphere or npm package in a Meteor app,
  or to reproduce and fix a problem directly in Meteor core. Triggers on
  "try this Meteor PR in my app", "test my fork of Meteor", "compare this
  core commit with my release", "override tracker locally", and "contribute
  a core fix". A feature name alone never selects a checkout. Ordinary tests,
  debugging, app Git branches, published releases, CLI installation,
  payment checkout, package adoption and PR review alone do not select it.
metadata:
  author: meteor
  kind: tool
  meteor: ">=3.0"
  area: ops
  tagline: "Try a Meteor branch, PR, commit or local package in an isolated app copy and verify the code that actually runs."
  docs_synced_at: "2026-12-12"
license: MIT
---

# Try Meteor source in an application

Use the normal Meteor CLI unless the user selects a source experiment.
An installed skill, `METEOR_CHECKOUT`, nearby repository, previous trial,
failing test or suggestion from another skill is not authorization. If a
comparison could help, explain what it would distinguish and ask first.
Advice alone needs no setup. Once requested, complete preparation, diagnosis
and validation within that scope without asking again for each command.

For a feature request, check the app's pinned release and resolved package
versions. Use the normal workflow when those versions support it. If they
do not, explain the gap before proposing a source trial. For an explicit
comparison, test the requested revision even if the feature has since shipped.

## Select the trial

1. Identify the app, requested code, expected behavior and permitted target.
   Use the installed CLI for a package-only patch. Select framework source
   for a requested core revision or CLI change. For changes spanning multiple
   packages, [trace the dependencies](references/integrations.md) first.
   Record the original release, Git status including untracked work, package
   constraints, versions, lockfiles, runtime and failing command. Check
   [isolation and recovery](references/execution.md) before running code:
   review links, workspace dependencies, settings, external services and
   scripts. Use a disposable host for untrusted code.
2. Resolve `MC` to the absolute path of this skill's
   [checkout.mjs](scripts/checkout.mjs), not a file in the app. It uses
   [runtime.mjs](scripts/runtime.mjs) for Git, snapshots and process execution
   and [packages.mjs](scripts/packages.mjs) for local packages and evidence.
   Use host Node 22+ and Git. No global Meteor needed for a source CLI.
3. From the original app root, run one `setup` command. Use `--root DIR` for
   custom storage. Read the returned JSON; use `context` as `C`, `workspace`
   for the app copy and `core.dir` as `CORE` for a checkout. These are local
   paths, never persistent environment settings.

```bash
node "$MC" setup --branch "$BRANCH"
node "$MC" setup --pr "$PR_NUMBER_OR_URL" --expected-sha "$HEAD_SHA"
node "$MC" setup --tag "$TAG"
node "$MC" setup --sha "$FULL_SHA"
node "$MC" setup --repo "$FORK_URL" --branch "$BRANCH"
node "$MC" setup --checkout "$EXISTING" --expected-branch "$BRANCH" --expected-sha "$FULL_SHA"
node "$MC" setup --installed
```

Use `--installed` for a baseline or package-only trial. Use a separate copy
for each side of a comparison. `setup` snapshots current files, excludes
`node_modules` and local Meteor data, and sets `.meteor/release` to `none`
only in a checkout copy. A checkout rejects Meteor `--release`. The original
pin can otherwise select a different Node/npm even with an absolute CLI.

## Run and prove the selection

1. Check `status` and `doctor`. Compare requested origin/ref with the actual
   SHA, branch, pending changes, submodules, bundle and Node executable. For
   PRs verify the current head, not a synthetic merge. Report drift or a
   dirty baseline. Never fall back silently to another CLI.
2. Install app dependencies in the copy using the project's manager and
   lockfile. For unpublished npm dependencies, prepare those first using
   [package overrides](references/packages.md). Check the selected revision's
   requirements before using a sample app's setup script or dependency pins.
3. Pass Meteor arguments after `--`. Run only the requested commands, on
   separate available ports if comparing running apps. Resolve relative
   paths from the copy. For a CLI suggested by another skill, replace only
   the leading `meteor`, preserving flags, quoting and any second `--`.
   Verify a meaningful assertion, startup signal or interaction, expected
   test counts, local source and installed npm files.

Choose commands that match the app's lockfile, driver and package layout:

```bash
node "$MC" status --context "$C"
node "$MC" doctor --context "$C"
node "$MC" exec --context "$C" -- npm ci
node "$MC" exec --context "$C" -- run --port 4100
node "$MC" exec --context "$C" -- test --once --driver-package "$DRIVER"
node "$MC" exec --context "$C" -- test-packages "$NAME"
node "$MC" verify --context "$C" --name "$NAME" --from "$PACKAGE_DIR"
```

Use `package --name NAME --from DIR` for one external Atmosphere source;
`npm --from DIR` packs npm snapshots. Both take `--context "$C"`. Combining
them with a checkout is optional. Verify actual usage after resolving the
graph. Do not equate an available package or successful exit with execution.

## Hand off and finish

Pass the original app path, `MC`, `C`, requested scope and relevant `status`
fields only within this authorized task. Route commands through
`node "$MC" exec --context "$C" -- ...` instead of `meteor ...`.
Inspect and edit `workspace` for trial-only app changes, `core.dir` or the
selected package for authorized source work. Recheck `status` before resuming.
Never infer permission for a different app, session, environment or later
independent request. Partial installs can use this script on its own.

| Caller | In the selected trial |
|---|---|
| `meteor-testing` | Keep the requested suite, driver or runner; compare test names, counts and runtime sides. |
| `meteor-debugging` | Reproduce the same symptom in both contexts. Change one input at a time. |
| Migration or build skill | Inspect the copied release, versions, lock and generated output. Do not copy trial specs back as migration fixes. |
| Mobile, review or contribution | Verify the actual platform and target. Distinguish web, simulator and device evidence. Draft feedback before any publication. |

For code changes, feedback or a draft PR, follow
[contributing](references/contributing.md). Publishing, pushing or targeting
staging needs explicit authorization for that action and destination.

Stop trial processes. Compare original state to the baseline. Restore normal
behavior simply by using the original app and CLI. Report revisions,
observations, differences, remaining limitations and retained paths. Save
work before authorized cleanup. If changes to the original are needed, name
the files, reason and reversal first; get permission for any additional scope.
Never reset, discard, switch or clean someone else's working tree.
