# December patch candidate

## Run context

```text
Agent-skills target ref: update/patch-upgrades-3.6.5, PR #52
Agent-skills revision: a115b313187e4e7ad2e94e88ac5c9adf7a9e20ab, clean
Meteor remote: https://github.com/meteor/meteor.git
Meteor revision: 6b03f29edf6f2bad30af474ab55f116d922c3216
Meteor release context: 3.6.5-beta.0, 3.5.8-beta.0 and 3.4.7-beta.0
Audit mode: incremental
Previous audit report: audits/skill-gaps/2026-12-30-meteor-patch-betas.md at 70b8737077b8304ca7528e09c17db3d23b4ba60b
Previous Meteor revision: 6b03f29edf6f2bad30af474ab55f116d922c3216
```

## Source coverage

Rechecked the [three tagged commits](2026-12-30-meteor-patch-betas.md#source-coverage)
against the fetched [PR head](https://github.com/meteor/agent-skills/pull/52).
The 3.5 and 3.4 baselines remain 2ca7720 and 2337534. The catalog changes
eight skills without changing routing, installation layout or bundles.

## Skill claim matrix

| Cases | Decision verified in the installed guidance |
|---|---|
| Accounts 43–45, Security 15–16 | Issue verification after enrollment, preserve links on rehash, check redirect protocols and separate a denied resume from token revocation. Check rule fields and method authorization. |
| Build 41, Rspack migration 40, Debugging 48–49 | Keep both backports on Rspack 1. Check nested imports and the locked adapter. Separate compressed SockJS bursts from uWS buffering. |
| Mongo 20–22, CLI 28–29 | Check both servers before selecting a driver. Distinguish package constraints, invalid selectors, observer fallback, signed mail and external reset paths. |
| Native 32 | Compare the installed plugin set with the new manifest even without OAuth. Leave unchanged backports alone. |

## Maintenance handoff

Maintainer walkthroughs of the 15 cases passed against project-local installs
and the tagged sources. Executed the directory predicate on all three tags,
the 3.4 selector guard and the 3.6 mail guard in isolation. Fresh installation
and upgrade from 1.1.2 matched all 17 packaged skills. These checks do not
establish independent model behavior or a published release. Keep the beta
on the PR branch and verify any eventual tag separately.
