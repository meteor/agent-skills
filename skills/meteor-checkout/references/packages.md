# Choose the package boundary

## Atmosphere

Check `.meteor/packages`, `.meteor/versions` and the package's `package.js`.
Use `meteor show NAME --ejson` through `exec` to look for source metadata;
verify repository ownership and the tag/commit for the resolved package.
For core, check `packages/NAME`, `packages/non-core` and initialized nested
repositories. A published framework tag and an independently versioned
package need not match.

```bash
node "$MC" setup --installed
# Use the returned context as C. Skip source for an existing local directory.
node "$MC" source --context "$C" --repo "$REPO" --branch "$BRANCH"
# Select the package directory inside the returned dir, not the whole monorepo.
node "$MC" package --context "$C" --name "$NAME" --from "$PACKAGE_DIR"
node "$MC" verify --context "$C"
node "$MC" unpackage --context "$C" --name "$NAME"
```

`source` takes the same Git selectors as a framework fetch, including PRs,
tags, commits and `--expected-sha`, without bootstrapping a framework CLI.
The branch, origin and commit of each managed repository are rechecked
before execution. After committing a package fix, use a fresh context and
`source --context "$C" --repo "$LOCAL_REPO" --sha "$NEW_SHA"` to test it.
For a core package alone, fetch the matching Meteor ref as `source` and
select just its package directory. Or pass an existing source path directly.
If the checkout already supplies that package, edit the authorized managed
source and use
`verify --name "$NAME" --from "$CORE/packages/$NAME"` instead of shadowing it.

`package` copies the directory into its own external parent. Edit the
returned `directory` to iterate there. To test later changes from the source
repository, `unpackage` and register again. Old copies remain until cleanup;
save wanted edits separately. A folder name can supply an implicit name.
Retain the original package basename when extracting such a package. A package
relying on a sibling or checkout-specific APIs may require a full checkout.

For ordinary app resolution:

1. `packages/` in the app wins. A command explicitly supplying package
   directories can take precedence even over this.
2. `METEOR_PACKAGE_DIRS` is a list of parents of package directories (`:`
   on macOS/Linux, `;` on Windows). This launcher selects only registered
   parents, in order. Register any other required packages explicitly.
3. A checkout adds its own `packages/`, `packages/non-core/` and
   `packages/non-core/*/packages/` automatically.
4. Otherwise Meteor uses published packages. First local name wins, even
   when two folders have different names. The solver gets an exact local
   version constraint, not a new dependency. Inspect app, transitive and
   installed release constraints; an incompatible override can fail rather
   than falling back.

Registration checks `show NAME@local --ejson` against the real directory.
`verify` also runs `list --json` and checks local graph membership and version.
If missing, confirm the name and that the app actually depends on it. Use
`exec --context "$C" -- add "$NAME"` in the copy only when adding is in scope.
For test-only or weak packages check the selected test program separately.
Follow with a failing/passing assertion or temporary marker in trial code.
Restart after changing search paths. `unpackage` removes only that selection;
recheck the graph. Use a fresh baseline if the copied metadata changed.

Do not overwrite an existing local package. If the user specifically needs
`packages/`, explain its precedence, Git effects and rollback. Place only
the requested package in a new, absent folder of the authorized tree. Check
for an existing name as well as a directory. Record any `add` changes and
revert just those edits and the newly created folder after preserving work.

## npm

`npm-packages/` contains independent npm projects. Neither a checkout CLI
nor `METEOR_PACKAGE_DIRS` installs those into the app. Inspect `package.json`,
exports, peers, build steps, package manager and lockfile. Use the helper for
an npm app, with ready-to-pack directories. Build generated inputs first
in an authorized source copy. Never replace another manager's lockfile.
Set `NPM_DIR` to the project directory and `NPM_NAME` to its manifest name.

```bash
node "$MC" npm --context "$C" --from "$NPM_DIR"
node "$MC" exec --context "$C" -- node -e 'console.log(require.resolve(process.argv[1]))' "$NPM_NAME"
# After editing the npm sources, repack all selected directories:
node "$MC" npm --context "$C"
node "$MC" verify --context "$C"
```

Repeat `--from` in one invocation for packages that depend on each other.
`npm` uses the selected Meteor's `npm pack --ignore-scripts --json`, a fresh
archive path, relative `file:` specs in the copied manifest and `npm install`
with development dependencies. The copy's lockfile and dependency tree can
change. Do not commit generated paths.

If the selected revision's dependency installer reads a `METEOR_*_NPM_SPEC`
variable and accepts a tarball path, use that exact key as `SPEC_ENV` in
the initial install. Otherwise omit `--spec-env`. Never derive a variable
from the package or feature name.

```bash
node "$MC" npm --context "$C" --from "$NPM_DIR" --spec-env "$SPEC_ENV=$NPM_NAME"
```

Repeat `--spec-env` for distinct packages and keys. Bindings apply only to
trial child processes. `status` and `verify` report `specEnv` and `archive`.
Repacking updates each bound path. Use a fresh context to drop or replace
a binding.

`status` reports source changes or a partial install. `exec` blocks stale
snapshots; rerun `npm` after edits, external installs or failures. Compare
the hashes of packed files with installed files, then resolve from the
actual consumer and exercise changed behavior. A workspace link, install
script rewriting files or duplicate nested dependency needs investigation.
On peer failure, compare the selected sources' requirements with the copied
manifest and lock, align the copy and retry. Do not mask conflicts with
`--force`. For a different source of the same name, removal or a clean
baseline, create a fresh trial. The original manifest, lock and installed
tree do not need restoration.

---
Source: https://github.com/meteor/meteor/blob/devel/v3-docs/docs/packages/7.writing-atmosphere-packages.md
