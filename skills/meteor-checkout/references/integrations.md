# Test a change that spans packages

Start with the user's app and requested revision. A sample app can show
which pieces interact. Its branch, launcher, lockfile, flags and workarounds
belong to that sample at that revision.

## Select the smallest trial

| What the user wants | Selection |
|---|---|
| Use a feature provided by the app's release and resolved packages | Use the ordinary CLI and the relevant application skill. No trial. |
| Try an Atmosphere or npm patch compatible with the pinned release | `setup --installed` and [select the package](packages.md). Use `source` if it lives in another Git repository. |
| Compare a CLI, runtime, build or core change at a requested revision | Select that revision with `setup`. Check what it supplies before adding overrides. |
| Exercise a coordinated change across repositories | Pin each requested source separately. Keep the release CLI unless the requested change also requires framework source and that is in scope. |

A merged PR does not establish which releases or independent packages contain
the change. Check the release tag or release notes, `.meteor/versions` and
the npm lockfile. If a historical branch disappeared, verify that the PR
head or commit matches the requested revision before proceeding.

## Trace the dependency chain

1. Read the selected diff, tests, documentation and app scripts. For each
   changed entry point, identify its consumer: the CLI, an Atmosphere
   package, a build plugin, the app or a separate test harness. Check the
   actual command's help through `exec`. Do not assume a sample launcher
   runs the selected executable.
2. Match `package.js` names and constraints to the app graph. Trace npm
   imports to their `package.json` names, exports, peers and generated
   files. A matching version does not prove a local change is installed.
   Keep published dependencies that already satisfy the intended test.
3. Check how the selected code installs missing dependencies. If it can
   replace local files, inspect its exact override mechanism. Use
   [an explicit archive binding](packages.md#npm) only for a verified
   `METEOR_*_NPM_SPEC` consumer. Recheck installed bytes after automatic
   installs, builds and test runs.
4. If the sample needs a generated launcher or missing `file:` inputs,
   prepare the necessary sources before installing. Resolve peer conflicts
   in the copy and record the differences. Test a changed lockfile separately
   from the locked baseline. Avoid carrying an old workaround into new code.

For example, if one Atmosphere package consumes two changed npm projects,
pack both together. Use the actual absolute directories from the selected
sources and the package's declared or implicit name:

```bash
node "$MC" npm --context "$C" --from "$NPM_DIR" --from "$PEER_DIR"
node "$MC" verify --context "$C" --name "$NAME" --from "$PACKAGE_DIR"
node "$MC" exec --context "$C" -- npm run "$APP_SCRIPT"
node "$MC" verify --context "$C" --name "$NAME" --from "$PACKAGE_DIR"
```

Inspect the script first. If it selects a different CLI, delegate its
Meteor arguments directly through `exec` instead. For multiple Atmosphere
packages verify each expected source directory. Resolve npm imports from
the actual consumer, especially when the harness has its own dependency tree.

## Choose proof for the changed behavior

| Change | Evidence |
|---|---|
| CLI or build | Reproduce the command, inspect the affected generated output and exercise it. Check the selected Node executable in nested commands. |
| Test runner | Retain the app's driver or requested runner, projects, filters and runtime sides. Check discovered files, counts, skips and failures. Give parallel workers separate ports and data. |
| Mobile or platform adapter | Inspect SDKs, native projects, plugin peers, server routing and sync targets before writing. Verify launch, interaction and update mode on the requested target. Report browser checks separately. |
| Runtime package | Trigger a changed code path using an assertion or temporary marker. Repeat after restoring the baseline. |

## Reference examples

- [Rstest](https://github.com/meteor/meteor/pull/14804) and
  [Memory Match](https://github.com/meteor/examples/pull/52): at core
  `db330b0` the test runner and bundler had separate npm companions. The
  dependency installers read `METEOR_RSTEST_NPM_SPEC` for `@meteorjs/rstest`
  and `METEOR_RSPACK_NPM_SPEC` for `@meteorjs/rspack`. Check the selected
  revision before reusing either binding or the example's test selections.
- [Capacitor](https://github.com/meteor/meteor/pull/14633) and
  [Stock Scanner](https://github.com/meteor/examples/pull/47): at core
  `035830b` the native adapter checked installed versions and plugin peers.
  The web tests exercised adapter logic; native launch required a separate
  platform check.
