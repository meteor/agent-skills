# December patch upgrades

## Run context

```text
Agent-skills target ref: origin/main, clean before this report
Agent-skills revision: b730000779c252292aca645d945a00f937d9c0a1
Meteor remote: https://github.com/meteor/meteor.git
Meteor revision: 6b03f29edf6f2bad30af474ab55f116d922c3216
Meteor release context: 3.6.5-beta.0, 3.5.8-beta.0, 3.4.7-beta.0
Meteor release tag: release/METEOR@3.6.5-beta.0
Audit mode: incremental
Previous audit report: audits/skill-gaps/2026-11-13-agent-skills-1.1.1-candidate.md at b0589b96d828200561323584804729adff0217d5
Previous Meteor revision: eaf134973529396b660078b705b9fa50a4747fd5
```

## Source coverage

Compared the published tags below, including each intervening stable patch. Read Git objects independently of local checkout edits. Checked the release notes against the versioned changelogs, v3-docs, packages, npm integrations, tools and test changes. The catalog delta since the last audit includes 1.1.2's staged Cordova rollout.

| From | Through | Beta tag commit | Release branch on Dec 30 |
|---|---|---|---|
| 3.6.1 | [3.6.5-beta.0](https://github.com/meteor/meteor/releases/tag/release/METEOR%403.6.5-beta.0) | 6b03f29edf6f2bad30af474ab55f116d922c3216 | release-3.6.5 at 8e8826b970483c4e8981fb5a48850767a19e3111 |
| 3.5.5 | [3.5.8-beta.0](https://github.com/meteor/meteor/releases/tag/release/METEOR%403.5.8-beta.0) | 2ca7720d15602b70bfa7a606abf4221a6dc81645 | release-3.5.8 matches |
| 3.4.4 | [3.4.7-beta.0](https://github.com/meteor/meteor/releases/tag/release/METEOR%403.4.7-beta.0) | 233753455a3677f7ab022925555890fc6d07a5e4 | release-3.4.7 matches |

Exclude subsequent 3.6.5 branch changes, including the download retry change. The updated GitHub notes confirm the separate legacy driver release that the tagged changelog still calls pending.

## Skill claim matrix

Paths below are relative to the named skill's references or to Meteor's packages unless indicated. Case numbers identify existing coverage and the next check to add.

| Priority and status | Skill and affected decision | Evidence and evaluation |
|---|---|---|
| High, partial | meteor-modern-build-stack, rspack-config and migrate-to-rspack, pairing table. A successful build can hide an excluded import or a stale adapter. | npm-packages/meteor-rspack/lib/ignore.js and AppDirectoryPlugin tests on all three tags. Extend pairing checks with nested directories, the two 3.4 adapter paths and the previous stable pairing. |
| High, partial | meteor-accounts, password-flows and oauth-services. Cases 35–37 cover verification and setup. Distinguish invalidation of all three links from a rehash, custom return URLs from provider callbacks, and the 3.4 signup backport. | accounts-password/password_server.js and password_tests.js, oauth/oauth_server.js, accounts-base/accounts_server.js. Test fresh links, web redirects and one mailbox. |
| High, partial | meteor-mongo-minimongo, server reads and change-streams. Cases 17–19 cover polling. Separate driver compatibility from observer eligibility, check both endpoints and handle the 3.4 selector rejection before fallback. | npm-mongo/package.js, non-core/npm-mongo-legacy/package.js, mongo/mongo_connection.js, shared_change_stream.js and minimongo/common.js. Test a mixed-version deployment, Atlas and an earlier adapter. |
| High, partial | meteor-cli-installation, releases-reset-reinstall. Case 26 covers release selection. Check constraints, protected mail and the backported reset guard before suggesting cleanup. | 3.6.5 migration steps, email/email.js and email_tests.js, 3.4.7 tools/cli/commands.js. Test blocked upgrades versus an old database and an external link. |
| High, partial | meteor-native, hot-code-push. Case 31 covers the previous plugin transition. Check 2.0.6-beta.0 even without OAuth. | webapp/package.js and troubleshooting/hot-code-push.md. Contrast an unchanged backport binary. |
| High, partial | meteor-security, method-and-publish-guards and meteor-accounts, password-flows. December stable patches changed async audits, mixed fetch lists, recovery responses and resume rejection. | 3.4.6, 3.5.7 and 3.6.3 changelogs, allow-deny/allow-deny.js, accounts-base/accounts_server.js and api/accounts.md. Test mixed rules, unknown addresses and token scope against the previous patch. |
| High, outdated | meteor-accounts, users-collection and meteor-security, profile guards. Accounts case 27 assumes method-only collections cannot accept validators. | 3.6.5-beta.0 allow-deny/allow-deny.js addValidator now initializes validators lazily. Test registration separately from direct client writes and server authorization. |
| Medium, partial | meteor-debugging, ddp-and-data and build-debugging. Cases 4–5 and 47 distinguish transports. Diagnose compressed bursts separately from outgoing uWS buffers and catch build warnings. | ddp-server/inflate_guard_tests.js, transports/uws.js, 3.6.2 and beta notes. Check 1008 vs 1009 and 3.5 vs 3.6. |
| Covered | meteor-deployment and migrate-to-meteor-3 already compare installed Cordova hashes and defer native changes to meteor-native. meteor-methods and meteor-pubsub already require validation and scoped callbacks. | 1.1.2 cases 27 and 36, observer callback tests and the existing method and publication guards. No new application API for ordinary callbacks. |
| Documentation only | meteor-blaze, meteor-react, meteor-typescript, meteor-testing and meteor-community-packages. Preserve dynamic import ordering, type checks, independent package constraints and installed test commands. | Tagged Blaze and build fixes, test isolation and package rebuilds restore intended behavior. The installer notes in ai/agent-skills.md concern catalog distribution. No new application workflow. |

## Maintenance handoff

Extend the affected decisions and test the version boundaries above. Keep full migration tables in the release notes. Do not copy changelogs, change bundles or promote the betas to defaults. Recheck the candidate against the public tags before publication.
