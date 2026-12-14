# From app reproduction to contribution

1. Reproduce in a clean `--installed` copy with the normal release, app
   dependency manager and a minimal fixture. Capture the exact symptom,
   expected outcome and command. If the pin or runtime is unavailable,
   label the baseline missing.
2. Repeat in a second context at the relevant head. Match inputs, settings,
   database seed, platforms and test selection. Record any dependency changes
   needed just to run. Confirm code identity with `doctor`, `verify` and an
   observable assertion. A failure during setup is not a product regression.
3. Narrow the cause to CLI (`tools/`), Atmosphere (`packages/`), an npm
   integration (`npm-packages/`) or the app. Check the nearest tests,
   changelog, issue history and the target repository's instructions.
4. For requested fixes, branch before editing. Use the verified source
   context. For a dependent follow-up, confirm the intended target with the
   parent PR's current head repository and branch.

```bash
node "$MC" branch --context "$C" --name "$WORK_BRANCH" --target "$TARGET_BRANCH"
```

`branch` creates a local branch at the pinned SHA; `--target` records intent,
not a remote operation. For a separate package repository add `--from`
with the managed `source` directory. For PR heads record the upstream PR
number, head fork/branch and base separately. Target the agreed integration
branch for a dependent change; avoid including the parent PR's entire diff
against `devel`. If the parent merged, verify the destination now contains
the change and base new work on the appropriate maintained branch.
For independent core work follow
[CONTRIBUTING.md](https://github.com/meteor/meteor/blob/devel/CONTRIBUTING.md):
normally start from `devel`. Review package bumps and CLA requirements.

5. Add a failing regression, implement the smallest fix, then repeat the
   focused test, related suite and original app check. Inspect
   [DEVELOPMENT.md](https://github.com/meteor/meteor/blob/devel/DEVELOPMENT.md)
   and the selected checkout's actual scripts. From the managed source root:

| Scope | Example |
|---|---|
| CLI unit | `npm run install:unit`, then `npm run test:unit -- tools/path/to/file.test.js` |
| CLI lifecycle | `./meteor self-test --list`, then `./meteor self-test "pattern"` |
| Atmosphere | `./meteor test-packages tracker` with the appropriate harness |
| npm project | Run that package's documented tests; repack in the trial afterwards |
| Browser or native | `npm run test:e2e:groups` and the matching `npm run test:e2e:group -- GROUP`, or the platform workflow with its prerequisites |

For Jest options use `npm --prefix tools/unit-tests test -- PATH -t PATTERN`.
The runner allows no matches. Check actual counts, skipped tests and both
sides of the regression. Keep
source changes in the intended repository. Re-register separate Atmosphere
copies after edits. After committing locally, use a fresh `setup --checkout`
to pin the new SHA. Preserve any repository carrying contribution work.

## Optional feedback

Choose a PR comment for verification of existing work, an issue for a new
reproducible defect after searching duplicates, a discussion for a feature,
or a focused PR for a fix. Follow the destination's current templates,
including `.github/ISSUE_TEMPLATE/` and `.github/PULL_REQUEST_TEMPLATE.md`.
Use its private reporting process for sensitive vulnerabilities.

Draft with these fields as applicable:

- Problem, motivation, expected and observed behavior, related issue or PR.
- Minimal shareable reproduction from a fresh clone, commands, fixture and
  user actions. Include the release and package inputs.
- OS/architecture, browser or device, framework source repository, branch,
  exact SHA, dirty diff summary, tool runtime and package versions.
- Baseline versus candidate results, focused and wider test counts,
  alternatives investigated, cause, fix, risks and remaining gaps.
- For a PR, distinguish the source base, work branch, destination repository
  and target branch. List dependencies on open integrations.

Remove credentials, account names, machine paths, production endpoints,
private code, settings, app identifiers and identifying data. Use a minimal
synthetic app instead of attaching the snapshot or raw logs. Present the
draft for review. A request to prepare feedback does not authorize posting
a comment, creating an issue, pushing commits or opening a PR. Publish only
the explicitly authorized action at the specified destination.
