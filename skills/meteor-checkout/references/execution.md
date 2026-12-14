# Execution, isolation and recovery

Use `node "$MC" --help` for the interface. For a project Skills CLI install,
resolve `.agents/skills/meteor-checkout/scripts/checkout.mjs` from the
installation root. For a plugin or manual install use its actual skill path.
In PowerShell, assign `$MC`, `$C` and `$CORE` as local variables. Run management
commands from the original application root. `exec` also maps a subdirectory
to its counterpart in the snapshot. Start a new context for nested apps.

## Ownership

| Selection | Preparation |
|---|---|
| `--branch NAME`, `--tag TAG`, `--sha FULL_SHA`, `--pr NUMBER` | Fetch one exact ref into a new shallow Git repository. Default `https://github.com/meteor/meteor.git`. Set `--repo` to an HTTPS, Git SSH or local repository for a fork or custom origin. Keep credentials out of URLs. |
| `--pr https://github.com/OWNER/REPO/pull/N` | Select that repository's `refs/pull/N/head`. Detached HEAD, like SHA and tag. Use `git ls-remote URL refs/pull/N/head` to compare. For servers without that ref use the verified fork and head branch or SHA. |
| `--checkout DIR` | Borrow an existing checkout or linked worktree, preserving its branch and edits. After authorization inspect a supplied path, or check `METEOR_CHECKOUT` and direct sibling candidates with `git -C DIR rev-parse --show-toplevel`, `remote -v`, `status --short --branch` and `rev-parse HEAD`. Resolve ambiguity before choosing. Pass `--expected-branch` for a named branch. For a pristine revision use a fresh fetch. |
| `--installed [--bin FILE]` | Resolve the ordinary Meteor launcher, honor the app pin and installed catalog. Check the version and bundled Node reported by `doctor`. A project with `none` has no normal release baseline. |

Borrowing can create a `dev_bundle`, caches in the checkout and a
`.babel-cache` beside it. Even `--help` can update tracked Atmosphere
shrinkwraps (observed at Meteor 3.0). Inspect pending `.npm` work before
bootstrap, including nested repositories. Explain those writes first. If they
exceed the requested scope, get authorization or use a separate managed clone.
Use `--expected-sha FULL_SHA` with a checkout, PR, branch or tag when
checking a specific reviewed head. A mismatch stops before the launcher
runs. For local work, a matching SHA alone does not exclude uncommitted edits.

Default storage is `meteor-agent-skills/checkouts` below macOS
`~/Library/Application Support`, Linux `$XDG_DATA_HOME` (default
`~/.local/share`) or Windows `%LOCALAPPDATA%`. `--root` selects a parent
outside the app repository. Each `trial-*` contains a private `context.json`,
`app/` and only its managed sources, overrides and archives. Treat it as
private application data. Do not put it inside an installed skill directory:
catalog updates replace that directory.

```bash
node "$MC" list --root "$STORE"
node "$MC" switch --context "$C" --sha "$OTHER_SHA"
node "$MC" update --context "$C"
node "$MC" cleanup --context "$C" --discard-copy
```

`list` shows only this app's contexts. `switch` accepts setup selectors and
defaults to the current origin when available. `update` fetches the latest
source branch. Both return a new context from the original app; capture the
new path, reinstall dependencies and reselect overrides. No automatic pull.
For an unchanged trial, reuse its exact path. `status` reports the original
pin, `workspaceRelease`, selected packages, source and current Git state.
A new commit, even on the same branch, requires a new context.

For example, if the user requested a source comparison of an existing
test run, use the same arguments in each prepared copy. In POSIX shells:

```bash
for C in "$BASELINE" "$CANDIDATE"; do
  node "$MC" status --context "$C"
  MOCHA_GREP='items.add' node "$MC" exec --context "$C" -- test --once --driver-package meteortesting:mocha
done
```

`exec` inherits terminal streams, returns the CLI's exit code and forwards
SIGINT, SIGTERM and SIGHUP on POSIX. Check each outcome. One writer per
trial; while `run` is active, attach `shell` or `mongo` from a second
terminal with the same `--context`. Give parallel trials distinct port
ranges, including MongoDB and build servers. Exit attached shells first.

## Isolation boundaries

| Layer | Guarantee and limits |
|---|---|
| Executable | Absolute CLI, child-only `PATH` prefix, `METEOR_CHECKOUT` and `METEOR_BIN` for checkout commands. Absolute `PATH` and `NODE_PATH` entries under the original app map to the copy. Ambient warehouse, package directories, springboard release, local directory and npm prefix/global settings are cleared or replaced. Check scripts for a hardcoded launcher or another `node_modules/.bin/meteor`. |
| Integration variables | The child drops inherited `METEOR_*_NPM_ROOT`, `METEOR_*_NPM_SPEC`, `METEOR_*_WEB_DIR` and `METEOR_*_COVERAGE_SHARD_DIR`. Only [explicit npm bindings](packages.md#npm) set spec variables. Inspect other project-specific paths separately. |
| App | Snapshot includes current uncommitted and ignored files, including settings. Rejects source links and special files. Skips `.git`, `node_modules`, npm and Babel caches, `.meteor/local` and `local-*`/`local.*` siblings, and the configured local directory. Keeps Atmosphere `.npm/package` and `.npm/plugin` inputs. Check for additional data directories before copying. No live sync. |
| Dependencies | Fresh `node_modules`; `npm install`, `add`, `remove` or automatic dependency repair can change copied manifests, lockfiles and `.meteor/packages`. Release-matched commands and some explicit updates can write `.meteor/versions`. Check constraints and changes before interpreting results. Shared npm caches, installed release downloads and checkout `.meteor`, `.npm` and Babel caches can persist. |
| Output | `.meteor/platforms`, `.meteor/types`, `.meteor/local`, build assets, mobile config and Android/iOS projects can all change in the copy. `METEOR_LOCAL_DIR` alone cannot protect them or the early `.meteor/local/dev_bundle` lookup. The copy leaves Meteor's own test-specific local directories available. Use a dedicated output path for `build`; paths outside the copy are real destinations. |
| Data | The embedded DB starts without original local files. `MONGO_URL` and `MONGO_OPLOG_URL` are removed unless explicitly passed through with `exec --external-data --context "$C" -- ...` for an authorized target. Check `.env`, settings, other service URLs, credentials, native application IDs and devices separately. A copy does not sandbox arbitrary code, network access, absolute paths or device storage. |

For workspaces, symlinked packages, absolute `file:` specs or lifecycle scripts
reaching outside the app, inspect the real paths before running anything. Use
a self-contained disposable workspace with independent inputs. If that cannot
preserve the intended topology, explain the limitation and agree on the scope
before using live paths. Do not point the trial back at original dependencies.

## Recovery

| Symptom | Action |
|---|---|
| Unknown ref, wrong origin, wrong branch or detached HEAD | Check the exact remote head, tag or PR and compare `status`. A server can reject fetching an unadvertised SHA. Use a repository containing that commit; never substitute the latest branch. |
| `Unknown release` while reading `package.js` | A fresh checkout can lack catalog metadata for `api.versionsFrom`. Check the named release and network; allow the first catalog refresh before testing offline. |
| `Depending on unknown package`, submodule `-`, `+` or `U` | Inspect `git submodule status --recursive` and nested changes. New managed clones initialize recursively. For a clean user-authorized repair run `git submodule update --init --recursive` in the source. Otherwise use a fresh clone. Never force a nested checkout. |
| Bootstrap or bundle failure | Compare root `meteor`'s `BUNDLE_VERSION`, `dev_bundle/.bundle_version.txt`, architecture, free space, download and extraction output. The wrapper runs `--help` and may download binaries and build caches even on borrowed source. Avoid replacing a borrowed kit. A PR can require an unpublished bundle. See [core development](https://github.com/meteor/meteor/blob/devel/DEVELOPMENT.md). |
| Host mismatch | Use the selected wrapper's supported OS/architecture. macOS/Linux need Bash, curl and tar. On Windows check Git symlinks, PowerShell and `7z.exe` for `meteor.bat`. Batch rejects expansion and shell metacharacters; use WSL with Linux Git, Node, storage and bundle for those arguments. Windows termination differs from POSIX signals. Check bundled MongoDB host requirements separately. |
| Busy or interrupted | Stop the trial and any app, DB or native children. Check the PID in `.busy`; remove only that file after confirming no live trial. Retry an interrupted `npm` operation. An incomplete setup after a hard kill may lack metadata: inspect and preserve any work, never bulk-delete storage. |

Cleanup requires an explicit disposable-copy decision. Review the path,
ignored files, package edits, outputs, data and any contexts borrowing the
source first. Export wanted work outside the trial. The guard checks managed
Git state, including new work branches, stashes, changed submodule refs,
linked worktrees and unexpected ignored files. The app, package copies
and generated caches are disposable, not Git-protected. A refused cleanup
means keep and inspect. Borrowed checkouts are never cleanup targets.

---
Source: https://github.com/meteor/meteor/blob/devel/v3-docs/docs/cli/environment-variables.md
