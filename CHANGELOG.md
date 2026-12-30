# Changelog

## 1.1.3-beta.0 - 2026-12-30

- Check Rspack imports, account recovery and OAuth redirects when testing
  Meteor 3.4.7-beta.0, 3.5.8-beta.0 or 3.6.5-beta.0.
- Keep the backports on their own drivers. For 3.6.5, check the app and
  oplog servers, email dependencies and installed Cordova builds before rollout.
- [Beta installation and verification](docs/releases/v1.1.3-beta.0.md)

## 1.1.2 - 2026-11-23

- When a server upgrade to Meteor 3.6.1, 3.5.5 or 3.4.4 would interrupt
  Hot Code Push for installed Cordova apps, the deployment, migration and
  native skills explain what happens and link to that release's workaround.
  Apps that need to deploy their server first get guidance on testing a
  temporary plugin pin and removing it for the next store build.
- See the [1.1.2 release verification](docs/releases/v1.1.2.md).

## 1.1.1 - 2026-11-13

- Correct existing guidance for Meteor 3.6.1, 3.5.5 and 3.4.4: verification
  expiry/revocation, production OAuth setup, authenticated fetch and Accounts
  backport boundaries.
- Preserve query semantics when live selectors need polling, and require a
  new native binary for the Cordova webapp plugin security fix.
- Inspect the actual project runtime; cover hardened extraction, HMR/DDP
  diagnostics and Rspack 1 static-asset backports.
- Let verified guidance corrections release directly to stable while retaining
  source, behavior, installation, upgrade and artifact checks.
- Record the tested scope and limitations in the [1.1.1 handoff](docs/releases/v1.1.1.md).

## 1.1.0 - 2026-11-10

First stable release of the 17-skill Meteor catalog, with guidance for official
Meteor 3.6 and explicit compatibility with earlier supported Meteor versions.

- Promote the tested beta.4 skills without changing their guidance.
- Cover application setup, migrations, React and Blaze, reactive data,
  Accounts, security, testing, deployment, native apps and TypeScript.
- Distribute the complete Codex/Claude Code plugin and 17 individual skill ZIPs.
- Use the standard `npx skills add` command with the installer's Node 22.20.0+
  requirement and a separate fallback for older Meteor Node runtimes.
- Verify published installations and selected updates in public CI across
  the documented installer/runtime combinations.
- Preserve source audits and release verification in the
  [stable handoff](docs/releases/v1.1.0.md).

## 1.1.0-beta.4 - 2026-11-10

Installation-test beta for the first stable catalog, with guidance for official
Meteor 3.6. Catalog and framework versions remain independent.

- Consolidate distributed guidance around official Meteor 3.6 and preserve
  earlier Meteor and independent package compatibility branches.
- Cover Change Streams large-event recovery, native OAuth token validation,
  passwordless 2FA and atomic token consumption, deployment discovery, and
  native user-service type augmentation.
- Correct native TypeScript scaffold defaults and add focused acceptance cases.
- Build a complete plugin ZIP alongside the 17 individual skill archives,
  including shared Meteor artwork and both marketplace formats.
- Record implementation and release gates in the
  [first stable readiness report](https://github.com/meteor/agent-skills/blob/b163fc9ecc06e4c56a86ea7693b68e4d2da6eea9/docs/releases/first-stable-readiness-2026-11-10.md).
- Preserve the final candidate audit and record exact-tag installation results
  in the [beta.4 handoff](docs/releases/v1.1.0-beta.4.md).
- Update maintainer workflows for final-tag audits, stable consolidation,
  isolated installations and release evidence retention.

## 1.1.0-beta.3 - 2026-09-29

Cumulative Meteor 3.6 guidance verified through `3.6-beta.3`. The catalog
retains 17 skills and its earlier Meteor 3 compatibility branches.

### Updated

- Prepare retained local data and supported hosts before MongoDB 8 startup;
  distinguish external databases, cache resets and database recovery.
- Update Rspack dependency pairings, architecture-specific app/test entries,
  ignore rules and relocated workspace command checks.
- Correct native TypeScript declaration recovery and subscription handle types.
- Add focused Mongo/DDP, OAuth, Cordova, cache and instrumentation diagnostics.
- Keep the beta guidance within the existing skills, with stable 3.6
  consolidation recorded in the maintenance handoff.

### Maintenance

- Fix CI's dependency audit by updating the `fast-uri@3` override to 3.1.7 for
  [GHSA-qw65-cvwx-89v3](https://github.com/advisories/GHSA-qw65-cvwx-89v3) and
  [GHSA-58mr-gqgx-xq4g](https://github.com/advisories/GHSA-58mr-gqgx-xq4g).
- Version both plugin manifests as `1.1.0-beta.3`.
- Record source evidence, acceptance outcomes and publication gates in the
  [release handoff](docs/releases/v1.1.0-beta.3.md).

## 1.1.0-beta.1 - 2026-09-23

Catalog maintenance for Meteor 3.6-beta.1. The catalog grows to 17 skills;
existing classifications and earlier Meteor 3 compatibility branches remain.

### Added

- `meteor-typescript`: app declaration providers, native generation,
  TypeScript/JavaScript configuration, editor resolution and local/CI checks.
  Migration and build skills retain their owners and hand off declaration work.

### Updated

- Add explicit native TypeScript declaration migration, provider preservation,
  failure recovery, TypeScript 7 configuration and verified app-source checking.
- Cover package-gated Accounts cookie protections, same-origin refresh,
  passwordless payload validation and distinct HTTP/DDP rate-limit counters.
- Match deployment, migration and CI to beta.1's Node 26.8.2/npm 11.19.0,
  including native dependency rebuilds and earlier Node 24 targets.
- Add server instrumentation lifecycle observation, correlation, privacy
  controls, cleanup and authorization boundaries.
- Update the exact Rspack beta pairing and diagnose TypeScript rebuild loops,
  host-prefixed ports and inspector output without broad resets.
- Explain pending optimistic-write snapshot merging, scoped client cleanup
  and the uWebSockets DDP negotiation fix.

### Maintenance

- Preserve the pinned Meteor source audit and implementation evidence outside
  distributable skills; record 30 passing affected cases and three routing checks.
- Version both plugin manifests as `1.1.0-beta.1`.
- Publish betas from the existing open release PR without merging its branch.

[Compare with beta.0](https://github.com/meteor/agent-skills/compare/v1.1.0-beta.0...v1.1.0-beta.1).

## 1.1.0-beta.0 - 2026-09-11

Beta for Meteor 3.6-beta.0 (`release-3.6`). The catalog keeps its 16 skills
and existing Meteor 3 compatibility branches.

### Updated

- Match the exact beta Rspack integration and coordinated Rspack 2 dependencies;
  migrate app-owned CSS, cache, merge, and output configuration.
- Clarify automatic Rspack dependency updates on normal startup, explicit
  opt-out preparation, and Node/ESM/dev-server/resolution compatibility checks.
- Add Svelte/TypeScript and Lingui/SWC migration lessons from examples PR #50,
  preserving compatible tooling and verifying actual compiler hosts and input
  paths. Add feature-level validation and reproducible beta feedback guidance.
- Add pnpm workspace scaffolding, root package-manager and lockfile ownership,
  local dependency protocols, and immutable CI installation guidance.
- Support SWC React Compiler on the beta pairing, with React 17/18 runtime
  targets and the Babel fallback for earlier integrations.
- Correct the `test-in-browser@1.6.0` jQuery harness regression and document
  the restored dependency in `1.6.1-beta360.0` without adding production jQuery.
- Diagnose package shrinkwrap migration, exact Git dependency caching,
  isolated Windows argon2 installation, scoped proxy failures, SWC cache
  writes, and development-only web HMR.
- Add the dependency-free Blaze PWA scaffold, URL-prefix and cache/update
  checks, and boundaries for offline data, native apps, and existing Workbox.
- Consolidate skeleton selection and framework-neutral PWA/Workbox guidance
  in the modern-build skill, using Notes Offline to distinguish worker caching
  from offline data persistence and replay.
- Clarify worker scope, offline replay APIs, shared retention configuration
  and named cleanup exports through focused acceptance cases.
- Distinguish interactive Atmosphere discovery from scripted installation and
  reviewed Git-source adoption with reproducible local-package provenance.

### Maintenance

- Update the build-time `js-yaml@3` override to 3.15.2 for
  [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh).
- Preserve the incremental source audit against the exact Meteor beta commit.
- Preserve the pinned examples follow-up audit and add nine Rspack migration
  acceptance cases, including older-version and working-plugin near misses.
- Add version-boundary acceptance cases and record verification, the final
  merged-source audit, and the beta review exception in the
  [release handoff](docs/releases/v1.1.0-beta.0.md).
- Version both plugin manifests as `1.1.0-beta.0`.

[Compare with beta.3](https://github.com/meteor/agent-skills/compare/v1.0.0-beta.3...v1.1.0-beta.0).

## 1.0.0-beta.3 - 2026-09-08

The catalog grows from 14 to 16 skills and adds guidance for Meteor 3.5.2.

### Added

- `meteor-native`: Android/iOS setup, persistent configuration, Cordova plugins,
  device networking, signed artifacts, and hot code push.
- `meteor-cli-installation`: CLI installation, PATH repair, release selection,
  cache recovery, and scoped reinstall decisions that preserve application data.

### Updated

- Document seven resolved Cordova issues: cached HCP manifests, Android background
  colors, transitive plugin dependencies, URLSearchParams startup failures, runtime
  iterator polyfills, Rspack development proxies, and modern-build defaults.
- Match Rspack integration versions to Meteor 3.5.2. Cover separate development,
  test and full-app outputs, generated asset paths, and dependency-install opt-outs.
- Explain full-app test loading, top-level await, parent `private` directory
  discovery, and version-specific jQuery requirements.
- Add HttpOnly cookie endpoint diagnostics and OAuth handling guidance for
  Meteor 3.5.2.
- Cover DDP URL derivation, Mongo change-stream replay fixes, redacted connection
  diagnostics, Android SDK 36 requirements, and macOS watcher behavior.
- Check native configuration as well as compatibility hashes before HCP rollout.
  Route native builds and signing to `meteor-native` and backend deployment to
  `meteor-deployment`.
- Show method authorization with `this.userId` and `Meteor.userId()`.
- Document skill and plugin updates, removal, and installation management.

### Maintenance

- Expand acceptance cases and preserve source audits outside distributable skills.
- Document independent catalog releases and optional coordination with Meteor
  releases using exact tags and recorded revisions.
- Update the `fast-uri` dependency override to 3.1.6.
- Move the Claude maintainer instructions to `.claude/CLAUDE.md` and check both
  marketplace and plugin manifests in strict mode.

[Compare with beta.2](https://github.com/meteor/agent-skills/compare/v1.0.0-beta.2...v1.0.0-beta.3).

## Earlier releases

- [1.0.0-beta.2](https://github.com/meteor/agent-skills/releases/tag/v1.0.0-beta.2)
- [1.0.0-beta.1](https://github.com/meteor/agent-skills/releases/tag/v1.0.0-beta.1)
