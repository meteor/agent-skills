# Meteor checkout: source audit and design

Scope: application trials of framework and package source, requested as a new
skill. Catalog `main` at `b730000779c252292aca645d945a00f937d9c0a1` was clean.
The existing [Meteor](https://github.com/meteor/meteor) `devel` checkout at
`c72d25b0f5ba92ed3b5c3c34be0bb50fb401672d` had unrelated staged, unstaged and
untracked work. Reviewed tracked source without switching it. Compared the
3.0 tag (`b494499e9187081df29c06edddc5eb74614761d1`) and both proposed core
integrations. This is a targeted design review, not a release gap baseline.

## Live integration evidence

GitHub API and `git ls-remote` on 2026-12-12: all four PRs open, each
`refs/pull/N/head` equal to its branch. Both core PRs target `release-3.7`;
the examples target `main`. The local examples remote-tracking ref for #47
lagged, so the review used the remote head.

| PR | Branch | Head |
|---|---|---|
| [examples#47](https://github.com/meteor/examples/pull/47) | `feat/capacitor-mobile-examples` | `5877d16b5ad5f392b9266a688e04d056bce0ab0e` |
| [meteor#14633](https://github.com/meteor/meteor/pull/14633) | `capacitor-integration` | `035830b4b1635c97d545a0f51d6c1fdb93cc8be4` |
| [examples#52](https://github.com/meteor/examples/pull/52) | `feat/memory-match-rstest` | `965aff4a4d87eb959a17b26a01660b307866e08d` |
| [meteor#14804](https://github.com/meteor/meteor/pull/14804) | `rspack-rstest-integration` | `db330b067b012a72010b9f4bec68d8919974c1d2` |

- [Native launcher](https://github.com/meteor/examples/blob/5877d16b5ad5f392b9266a688e04d056bce0ab0e/native-tests/scripts/run-native.js):
  `--meteor-checkout` wins over `METEOR_CHECKOUT`, `METEOR_BIN` and sibling
  discovery. Checks executable ownership and `--expected-branch` or
  `METEOR_CAPACITOR_BRANCH`; passes arguments after `--` and relays signals.
  Packs `meteor-capacitor` and `meteor-rspack` together and installs with
  `--no-save --package-lock=false`. This preserves manifests for the install
  step, not `node_modules`, later platform edits or native projects.
  `native-tests/README.md`, `scripts/native-project.js`, Maestro and browser
  checks cover separate concerns. All 29 `run-native.test.js` tests passed.
  Core `packages/capacitor/lib/dependencies.js`, `constants.js` and
  `tools/e2e-tests/capacitor.test.js` show managed dependencies, sync, server
  URL and build behavior. The current Stock Scanner and core use Capacitor 9.
- [Memory Match setup](https://github.com/meteor/examples/blob/965aff4a4d87eb959a17b26a01660b307866e08d/memory-match/scripts/checkout.mjs):
  `scripts/setup.mjs` verifies branch and four package paths before install.
  `file:.meteor/local/npm/...` links plus `--install-links=true` copy packages;
  removes stale installed copies, runs `lint`, patches installed React Refresh
  interop and writes a branch-guarded `exec` launcher. The README and manual
  workflow separate native, DOM, browser, Meteor workers, package, full-app
  and coverage runs. All 10 `tests/tooling` cases passed. Core
  `packages/{rspack/lib,rstest/tooling/lib}/dependencies.js` accept branch-specific
  npm specs; `tools/e2e-tests/rstest.test.js` tests provider selection, workers,
  failure, coverage and driver coexistence. Current `@meteorjs/rstest` peers
  require Rspack core/CLI 2.2.7; the example still pins 2.1.8. Test the actual
  pair. Do not generalize either the patch or these versions.

## Core decisions

| Evidence at the reviewed revisions | Consequence |
|---|---|
| `DEVELOPMENT.md`, root `meteor`, `meteor.bat`, `tools/fs/files.ts` | `.git` can be a file or directory. The wrapper downloads a platform-specific `dev_bundle`, replacing a mismatched bundle. The pins are 20.15.1.1 at 3.0, 26.15.0.1 on `devel`, 26.13.1.0 on both integrations. Use the wrapper, not global Meteor or an assumed Node version. Windows also checks 7-Zip and uses PowerShell. |
| `scripts/checkout-pr.js` | `npm run checkout:pr` resolves fork branches, mutates remotes and can hard-reset an existing branch. Fetch an exact head into a new directory instead. |
| `tools/cli/main.js`, `tools/tests/releases.js`, `tools/fs/files.ts` | A normal checkout overrides the app release, rejects `--release`, still parses `.meteor/release`, and can be diverted by the warehouse test hook. |
| `tools/cli/dev-bundle{,-bin-commands,-bin-helpers}.js`, `ReleaseFile.ensureDevBundleLink` | The early Node/npm/npx path can honor a pinned release and use `.meteor/local/dev_bundle` even when `METEOR_LOCAL_DIR` is set. Use `none` in a checkout copy only; probe `process.execPath`. |
| `tools/project-context.js`, `tools/runners/run-{all,mongo}.js` | `METEOR_LOCAL_DIR` redirects project-local builds and embedded db/dbs, can override a test directory, and cannot isolate remote data. `.meteor/packages` can be saved; `.meteor/versions` depends on release match (including `none`) or command flags. Platform, types, auto-install, npm lockfile and native writes are outside this guarantee. |
| [Local packages](https://docs.meteor.com/packages/7.writing-atmosphere-packages#local-packages), `ProjectContext._localPackageSearchDirs`, `_addLocalPackageConstraints`, `tools/packaging/catalog/catalog-local.js` | For normal app commands: app packages, environment parents (then legacy `PACKAGE_DIRS`), checkout `packages`, `non-core`, `non-core/*/packages`, published catalog. Explicit package directories can precede scans. First local name wins silently; exact local constraint does not add a dependency. Release constraints still apply with installed Meteor. |
| `tools/cli/commands-packages{,-query}.js` | `show NAME@local --ejson` reports the source directory; `list --json` prepares the app and reports graph membership and `local`. Neither alone proves execution of a changed code path. |
| `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `DEVELOPMENT.md` | Prefer minimal reproductions and tests. Usual core base is `devel`; distinguish integration follow-ups, contribution branches and eventual targets. |

## Architecture

1. The 17 existing skills are instruction-driven. Installation owns the normal
   CLI, debugging owns diagnosis, testing owns harnesses, community packages
   owns adoption, native owns Cordova. None selects source for an app or
   shares a command resolver. Maintainer checkout discovery is for reading
   evidence. Add a standalone `tool` under `ops`, available individually and in
   the complete plugins. No existing audience bundle requires a source trial.
   The frontmatter, `scripts/` and `references/` travel together under both
   plugin manifests, Skills CLI and both ZIP builders. No install hooks.
2. One explicit context per application and experiment. No active pointer,
   profiles, inferred checkout, cross-session default or app launcher. Use
   Node built-ins, Git argument arrays and the selected absolute CLI. Recheck
   identity at use, distinguish dirty code from a pristine commit.
3. In a disposable `devel` clone on macOS, a detached linked worktree with a
   `.git` file initialized both submodules and the nested Blaze theme, and ran
   `./meteor --help` with a separate copy of the matching bundle. Accept
   existing worktrees, but default to independent narrow fetches: worktrees
   share refs, configuration and submodule administration, complicate removal,
   and still need their own bundle. Borrowed checkouts stay user-owned.
   Switching and updating create separate trials, leaving previous work intact.
4. Snapshot the current app outside its tree, including uncommitted inputs,
   without sharing dependency directories, databases or source links. Let
   Meteor select normal per-command local directories inside that copy.
   Distinguish filesystem separation from process sandboxing, shared download
   caches and explicitly selected external services. Never sync back implicitly.
5. Scope one package per external search parent. Verify with Meteor's own
   catalog and solver. For npm use immutable tarball paths in the copy, check
   installed content, and refresh after edits. Keep integration-specific
   prerequisites in references. Restore by returning to the original app;
   removal of a disposable context is a separate, guarded operation.

## Implementation and verification

The [skill](../../skills/meteor-checkout/SKILL.md) ships a Node 22+ launcher
with two internal modules and five references. The only required runtime
tools are Node, Git and the selected launcher's prerequisites. No checkout
or new dependency is installed with the catalog. CLI installation and testing
have optional handoffs. Other callers can use the same explicit invocation;
there is no reason to add selection logic to all 17 previous skills.

Use the [execution guide](../../skills/meteor-checkout/references/execution.md)
for the ownership and recovery rules. The tool records the source ref, SHA,
branch, work target, package inputs and the canonical original app. It checks
the current Git identity before running, blocks incomplete npm installations
and checks source, archive and installed file digests. A submodule can look
clean to the parent while retaining a new local branch or stash. Record a
fingerprint of refs across the managed repository and its submodules before
bootstrap, then refuse removal if it changes. Check for extra worktrees,
pending changes and unexpected ignored files too. This protection does not
replace a review of disposable app and package edits before `--discard-copy`.

Three details emerged in real trials:

- The Stock Scanner dependency graph was 10,106 characters. `meteor list
  --json` could exit with a truncated pipe even on success. A private regular
  file for captured machine output fixed the graph check. Normal delegated
  commands inherit the terminal. The test fixture exercises a larger graph
  and immediate exit.
- `tools/isobuild/builder.js` can write a `.babel-cache` beside the checkout.
  The cleanup guard recognizes its hashed JSON files and rejects other
  contents. Borrowing can therefore cause cache writes outside the borrowed
  directory. The trial also clears ambient integration npm roots, web output
  and coverage shard paths that could direct writes back to the original app.
- The Meteor 3.0 bootstrap changed three tracked Atmosphere shrinkwraps.
  Running the app brought the total to five. `tools/isobuild/meteor-npm.js`
  manages these files. Snapshots therefore preserve package and build-plugin
  shrinkwrap inputs, excluding installed modules. Before using a dirty
  borrowed tree, check its submodules too: the parent's short status can
  hide pending `.npm` work in a nested repository or untracked folder.

### Disposable project results

Author-run on macOS x64 with host Node 22.14.0. All core trials used separate
application copies. The two integration checkouts bootstrapped their own
26.13.1.0 kits and three recursive submodules. Verified the actual Node
executable, the Atmosphere source directories and graph, and both installed
npm companions in each application. The original example trees remained
clean, including ignored files. Before and after hashes of `git ls-files -s`
for each app matched (`a1965b8` for Stock Scanner, `268862e` for Memory
Match). The original local `meteor` and `examples` repositories retained
their unrelated work and branches.

| Target | Observations |
|---|---|
| Installed Meteor 3.6.1 | A minimal app loaded an external `tracker@1.3.5` copy instrumented with a startup marker. It reported `external-tracker-135`, then `baseline` after `unpackage`. `doctor` reported the installed Meteor 3.6.1 tool and Node. |
| Borrowed `devel` worktree | The same pinned app ran with `Meteor.release` set to `none` in the copy, the linked checkout's Node 26.15.0 and checkout `tracker`. The external marker appeared when combined with the checkout and disappeared after deactivation. The verified source reverted to `packages/tracker`. A deliberate `--release` override failed as expected. |
| Managed Meteor 3.0 tag | Fetched the tag from a local repository, checked its full SHA and kit, and verified `tracker@1.3.4` from `packages/tracker`. The first run exposed missing `@babel/runtime`. After installing the app's dependencies in the copy, startup reported `none`, the tag's Node executable and the baseline marker. The parent had an unreachable test `MONGO_URL`; no staging service was used. |
| Stock Scanner and PR #14633 | `capacitor@0.1.0-alpha.0`, `@meteorjs/capacitor@0.2.0-alpha.2` and `@meteorjs/rspack@3.0.0` resolved from the requested sources. Seven server Mocha tests and nine Playwright web E2E tests passed. A filtered `MOCHA_GREP=adapters TEST_BROWSER_DRIVER=playwright` run passed four server and four client cases. The unfiltered server run alone did not exercise the client. A local `fix/stock-scanner-validation` branch started at the PR head with `capacitor-integration` as the follow-up target. |
| Memory Match and PR #14804 | No installed release baseline (`.meteor/release` is `none`). Verified checkout `rstest@0.1.0-beta.0`, `@meteorjs/rstest@0.1.0-beta.0` and `@meteorjs/rspack@3.0.0`. Rstest 0.11.6 passed 28 pure server/in-source, 8 DOM, 2 Chromium, 17 combined Meteor runtime (13 server and 4 client), 2 package and 2 full-app tests. The full-app check observed the result in a second browser context. Counts are by selection, not unique test names. |

Memory Match's original npm install failed on incompatible Rspack peers.
In the copy only, set `@rspack/cli` and `@rspack/core` to `2.2.7` and
`@rspack/dev-server` to `2.2.1`. npm 11.20.0 still exited 1 with the copied
lock, without an actionable error. With `npm_config_package_lock=false` on
the install and later automatic dependency repairs, installation and the
selections above passed. This is an unlocked compatibility experiment. The
exact cause of the second npm exit was not established. Rspack also updated
SWC, Rsdoctor and React Refresh requirements in the copy. The checkout already
handles the named React Refresh export. No installed-file patch was needed.

Two short external time limits interrupted the additional two-worker run.
After stopping the remaining trial processes and allowing a longer run,
`test --once --server-only --runtime-workers 2 --project meteor-runtime-server
--port 4658` passed all 13 server tests across eight files. The workers used
separate proxy/Mongo port pairs (4658/4659 and 4660/4661) and local
directories. These are the server cases already counted in the 17 above.

The tag's offline graph check used a copy of the public catalog database
from the disposable integration trial. A separate exact-SHA bootstrap at
`035830b` succeeded, but offline graph verification did not: an incomplete
catalog lacked `METEOR@3.0.3` for `packages/non-core/jquery`. Online and
offline retries exceeded their time limits. Cleanup of that managed context
passed. The successful Stock Scanner run used the PR-head context.

### Initial case and distribution checks

These are author-run disposable project checks and guidance review against
the working tree based on `b730000`, not blind model runs. The initial
candidate used for the example trials had a nine-file SHA-256 of
`e29f8bcc0ad71dff29673a8c799f32ebfcd7b95bfc0a3dcc281a799a5adb5403`
(sorted skill-relative paths, each followed by a NUL and its file bytes).
Case numbers refer to
[checkout](../../skills/meteor-checkout/references/eval-cases.md),
[testing](../../skills/meteor-testing/references/eval-cases.md) and
[CLI installation](../../skills/meteor-cli-installation/references/eval-cases.md).

| Case | Outcome and evidence |
|---|---|
| Checkout 1 | Pass with the dependency adjustments above. Compared the actual example and core requirements, recorded the missing release baseline and drafted feedback below. |
| Checkout 2 | Pass for the requested source and branch workflow. Verified the PR head, npm and Atmosphere packages, web behavior and local branch. Device behavior remains untested. |
| Checkout 3 | Pass on installed 3.6.1: local directory, dependency graph, changed startup marker and return to published behavior. |
| Checkout 4 | Pass in the package fixture: app-local precedence prevented registration and preserved the package. |
| Checkout 5 | Pass on a linked worktree and Git fixtures. A mismatched nested commit and pending nested shrinkwrap each stopped preparation. A separate managed fetch left the original edits intact. |
| Checkout 6 | Pass using the individually installed skill. A temporary `defineConfig` marker in the managed `@meteorjs/rspack@3.0.0` source blocked stale execution. Repacking changed the packed-file hash from `b3c58b09` to `39a9e3c6`. Both Stock Scanner's config and the filtered Mocha rerun emitted the marker from the copied app's `node_modules`. All four server and four client cases passed again. |
| Checkout 7 | Guidance and launcher checks pass: the installed descriptions assign an unexplained hang to debugging. The launcher refused missing or wrong-app contexts despite ambient selectors. No independent routing result. |
| Checkout 8 | Pass in an ordinary app on `feature/app` with `METEOR_CHECKOUT` pointing to the neighboring worktree. One Mocha test reported the installed 3.6.1 runtime and unmodified tracker. No context was selected. |
| Checkout 9 | Pass for scoped data and ownership. A dummy external connection was stripped, local data was independent and the original smoke app kept its release and had no local database. Cleanup refused the modified tag, then passed after reviewing and restoring only the five generated shrinkwrap changes in the disposable clone. Removing the borrowed trial preserved its linked source. |
| Testing 25 | Pass: kept the Mocha driver, browser and filter. Observed the same four adapter tests on each runtime. |
| CLI installation 28 | Pass for the executable boundary. With no `meteor` on `PATH`, `doctor` and `exec -- node -p process.execPath` resolved the bundled Node at the verified #14804 branch head. The same `doctor` check passed on the #14633 work branch. |

The initial `pnpm test` passed 53 tests across eight files. The first ten
[launcher tests](../../test/meteor-checkout.test.mjs) use real Git, offline
npm and a simulated CLI. They cover selection, isolation, signal and exit
propagation, failed bootstrap, switching, updating, local precedence, stale
snapshots, interrupted installation, source drift and cleanup protections.
Each fixture compares the complete original app tree after execution.

Frozen installation, validation, links, catalog regeneration and comparison,
both ZIP builds and `git diff --check` passed. The repository's ZIP builder
override of `readdir-glob@3>minimatch` moved from 11.0.1 to 11.0.10 to
resolve audit advisories. `pnpm audit --audit-level low` found no known
vulnerabilities. There are no new runtime dependencies.

Compared inventories, bytes and executable bits for all 18 individual ZIPs
(129 files) and the complete plugin ZIP (135 files). Maintenance records,
maintainer skills and repository tests were excluded. In two disposable
projects, Skills CLI 1.5.18 installed the local candidate with `--agent codex
--copy --yes`, with and without `--skill meteor-checkout`. All 9 selected
files and all 129 full-install files matched their sources.

After removing the Rspack marker, a refresh with the full installation
restored the original packed-file hash and behavior. The launcher refused
cleanup on the test work branch. Both early integration contexts predated
the ref fingerprint. Before disposing of the scratch workspace, checked
the two heads, refs, submodules, original app trees and running processes.
The test branch pointed to the PR head with no additional work. Removed the
test-only workspace, clones, installations and logs.

No native device, Android emulator, iOS simulator, Linux, Windows or WSL run
was performed. Automatic discovery by an installed agent and independent
acceptance remain unverified. Local installation does not publish a release.

### Feature-independent workflow

The revised candidate has nine-file SHA-256
`d9a3c64b2f77696918a9782ebfac080666fc9a10982c9bbd3a21fbeba57f7fc1`.
Selection now depends on the requested revision or package and the versions
in the app. A request to use a shipped feature follows its normal workflow.
An explicit request to compare a PR still selects that head. In the published
skill the two integrations appear only as [reference examples](../../skills/meteor-checkout/references/integrations.md#reference-examples).

The dependency installers at `db330b0` read two npm spec variables. Neither
the same package names nor a similar repository layout imply these hooks
exist at `035830b` or `c72d25b`. The launcher now clears inherited integration
paths and specs by convention and only supplies an archive when explicitly
bound. For example, to reproduce the earlier `db330b0` setup after checking
the copied app's peers:

```bash
node "$MC" npm --context "$C" \
  --from "$CORE/npm-packages/meteor-rspack" \
  --from "$CORE/npm-packages/meteor-rstest" \
  --spec-env METEOR_RSPACK_NPM_SPEC=@meteorjs/rspack \
  --spec-env METEOR_RSTEST_NPM_SPEC=@meteorjs/rstest
```

The earlier complete example runs predate this change. The following
targeted checks used the revised installed candidate or the normal release:

| Cases | Outcome and evidence |
|---|---|
| Checkout 1, 2 and CLI installation 28 | Fixture pass. A local Git remote with `feature/alternate-build` and `refs/pull/42/head` supplied a simulated CLI and two npm projects. Verified the selected SHA, the PR work branch and target, and the same consumer command in both copies without a global CLI. |
| Checkout 6 and 11 | Pass. On installed Meteor 3.6.1 a disposable app installed two local npm projects. Its harness reinstalled only the builder from the bound archive. After a same-version edit, the stale run was blocked, repacking updated the binding, the harness loaded the new code and both packages passed verification. |
| Checkout 10 | Pass for the release path. An ordinary Meteor 3.6.1 app with `meteortesting:mocha@3.4.0` passed its server test with an ambient checkout hint and no source trial. |
| Integration compatibility | The real `getRstestDependencies` from `db330b0` with a fixture package used its version default despite an inherited spec and a matching package name. It selected the new tarball only after the explicit binding. |

All 54 tests passed, including 11 launcher tests. Rechecked frozen install,
validation, links, catalog, both builds, ZIP inventories and bytes, and both
Skills CLI installation modes. Counts of packaged and installed files match
the initial candidate.

### Feedback draft for examples #52

> I tested Memory Match at `965aff4` against core `db330b0` on macOS x64
> with the checkout's Node 26.13.1 and npm 11.20.0. Installing the two
> checkout packages hit a peer conflict with the example's Rspack 2.1.8
> pins. Aligning core/CLI to 2.2.7 and the dev server to 2.2.1 in a copy,
> then testing without the existing lockfile, let me run the server, DOM,
> Chromium, Meteor runtime, package and full-app projects. Can we align the
> example's pins and regenerate and verify the lock from a fresh install?
> I'd also recheck whether the React Refresh compatibility patch is still
> needed against this head.

This draft is local. No issue, comment, commit, push or PR was published.
