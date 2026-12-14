import { afterEach, beforeEach, describe, expect, it } from "@rstest/core";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync,
  rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { selection } from "../skills/meteor-checkout/scripts/runtime.mjs";

const cli = fileURLToPath(new URL("../skills/meteor-checkout/scripts/checkout.mjs", import.meta.url));
const read = (file) => readFileSync(file, "utf8");
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const write = (file, text) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};

// Real Git repositories and offline npm. The small CLI records what actually
// reached the child, including the implementation selected by the app.
const tool = `#!/usr/bin/env node
// Bootstrap fixture
/*
BUNDLE_VERSION=1.0
*/
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const args = process.argv.slice(2);
const env = process.env;
const dir = __dirname;
const file = (name) => path.join(dir, name);
const output = data => console.log(JSON.stringify(data));
const pkg = ["packages", ...(env.METEOR_PACKAGE_DIRS || "").split(path.delimiter)]
  .filter(Boolean).map(p => path.resolve(p, "widget")).find(p => fs.existsSync(path.join(p, "package.js")));
if (args[0] === "--help" && process.cwd() === dir) {
  if (env.FAIL_SETUP) process.exit(19);
  fs.mkdirSync(file("dev_bundle/bin"), {recursive:true});
  fs.writeFileSync(file("dev_bundle/.bundle_version.txt"), "1.0");
  if (!fs.existsSync(file("dev_bundle/bin/node"))) fs.symlinkSync(process.execPath, file("dev_bundle/bin/node"));
} else if (args[0] === "show") {
  if (!pkg) process.exit(2);
  output({name:"org:widget",directory:pkg,local:true,version:"1.0.0"});
} else if (args[0] === "list") {
  output({"org:widget":{local: !env.UNUSED,version:"1.0.0"}, large:"x".repeat(65536)});
  process.exit(0);
} else if (args[0] === "node") {
  console.log(process.execPath);
} else if (args[0] === "paths") {
  output({pwd:env.PWD, first:env.PATH.split(path.delimiter)[0], root:env.METEOR_BUILDER_NPM_ROOT,
    coverage:env.METEOR_TEST_COVERAGE_SHARD_DIR, web:env.METEOR_MOBILE_WEB_DIR, initial:env.INIT_CWD});
} else if (args[0] === "specs") {
  output({builder:env.METEOR_BUILDER_NPM_SPEC, cache:env.METEOR_CACHE_NPM_SPEC,
    mode:env.METEOR_BUILDER_MODE});
} else if (args[0] === "modules") {
  output({paths:env.PATH.split(path.delimiter), node:env.NODE_PATH});
} else if (args[0] === "npm") {
  if (env.FAIL_INSTALL && args[1] === "install") process.exit(17);
  process.exit(spawnSync("npm", args.slice(1), {stdio:"inherit"}).status);
} else if (args[0] === "wait") {
  setInterval(() => {}, 60000);
  console.log("ready");
} else {
  if (args[0] === "run") {
    for (const f of [".meteor/versions", ".meteor/packages", ".meteor/platforms", "package.json",
      "package-lock.json", "mobile-config.js"]) fs.writeFileSync(f,"changed");
  }
  output({args, dir, cwd:process.cwd(), checkout:env.METEOR_CHECKOUT, local:env.METEOR_LOCAL_DIR,
    warehouse:env.METEOR_WAREHOUSE_DIR, mongo:env.MONGO_URL, flag:env.APP_FLAG,
    code:fs.readFileSync(file("revision"),"utf8"), widget:pkg && fs.readFileSync(path.join(pkg,"code"),"utf8"),
    npm:args[0] === "load" ? require(path.resolve("node_modules/@test/local")) : undefined});
  if (args[0] === "fail") process.exit(23);
}`;

let root, app, repo, storage, normal, old, latest, before;

function tree(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .map((item) => join(item.parentPath, item.name)).sort()
    .map((file) => {
      try { return [file, read(file)]; } catch { return [file]; }
    });
}

function invoke(args, { cwd = app, env = {}, status = 0 } = {}) {
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd, encoding: "utf8", timeout: 30000,
    env: { ...process.env, APP_FLAG: "keep me", METEOR_CHECKOUT: repo, METEOR_BIN: "wrong",
      METEOR_PACKAGE_DIRS: join(root, "unrelated"), METEOR_WAREHOUSE_DIR: "/other",
      METEOR_LOCAL_DIR: "custom-db", MONGO_URL: "external", METEOR_BUILDER_NPM_ROOT: app,
      METEOR_BUILDER_NPM_SPEC: "ambient", METEOR_BUILDER_MODE: "debug",
      METEOR_TEST_COVERAGE_SHARD_DIR: app, METEOR_MOBILE_WEB_DIR: join(app, "web"), INIT_CWD: app,
      npm_config_offline: "true", ...env },
  });
  expect(result.status, result.error?.message || result.stderr).toBe(status);
  if (status !== 0) return result.stderr;
  return result.stdout.trim() && JSON.parse(result.stdout);
}

const setup = (...args) => invoke(["setup", "--root", storage, ...args]);
const managed = (...args) => setup("--repo", repo, ...args);
const action = (ctx, command, ...args) => [command, "--context", ctx.context, ...args];
const exec = (ctx, ...args) => invoke(action(ctx, "exec", "--", ...args));
const cleanup = (ctx) => action(ctx, "cleanup", "--discard-copy");

beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "meteor trial ")));
  app = join(root, "app");
  storage = join(root, "storage");
  repo = join(root, "upstream");
  normal = join(root, "installed", "meteor");
  for (const [file, value] of Object.entries({
    ".meteor/release": "METEOR@3.6.1", ".meteor/packages": "org:widget",
    ".meteor/versions": "org:widget@1.0.0", ".meteor/platforms": "browser",
    ".meteor/local/db/data": "real", "custom-db/data": "other", "node_modules/private": "installed",
    "package.json": '{"name":"example","private":true}', "package-lock.json": '{"lockfileVersion":3}',
    "src/pending": "uncommitted", "mobile-config.js": "original",
  })) write(join(app, file), value);
  before = tree(app);
  for (const file of [normal, join(repo, "meteor")]) {
    write(file, tool);
    chmodSync(file, 0o755);
  }
  write(join(dirname(normal), "revision"), "installed");
  write(join(repo, ".gitignore"), "/dev_bundle/\nsecret.local\n");
  write(join(repo, "tools/index.js"), "");
  write(join(repo, "packages/example/package.js"), "");
  write(join(repo, "revision"), "old");
  git(root, "init", "-q", "-b", "experimental", repo);
  git(repo, "config", "user.email", "test@example.invalid");
  git(repo, "config", "user.name", "test");
  git(repo, "add", ".");
  git(repo, "commit", "-qm", "base");
  old = git(repo, "rev-parse", "HEAD");
  git(repo, "tag", "release/trial");
  git(repo, "update-ref", "refs/pull/42/head", old);
  write(join(repo, "revision"), "new");
  git(repo, "commit", "-qam", "new head");
  latest = git(repo, "rev-parse", "HEAD");
});

afterEach(() => {
  try { expect(tree(app)).toEqual(before); }
  finally { rmSync(root, { force: true, recursive: true }); }
});

describe("explicit trial selection", () => {
  it("does not use ambient selectors, another app's context, or a previous trial implicitly", () => {
    invoke(["setup", "--root", storage], { status: 1 });
    expect(existsSync(storage)).toBe(false);
    const ctx = setup("--installed", "--bin", normal);
    for (const excluded of [".meteor/local", "custom-db", "node_modules"]) {
      expect(existsSync(join(ctx.workspace, excluded))).toBe(false);
    }
    expect(read(join(ctx.workspace, "src/pending"))).toBe("uncommitted");
    expect(exec(ctx, "paths")).toEqual({ pwd: ctx.workspace, first: dirname(normal) });
    const modules = invoke(action(ctx, "exec", "--", "modules"), { env: {
      PATH: join(app, "node_modules/.bin") + delimiter + process.env.PATH, NODE_PATH: join(app, "node_modules"),
    } });
    expect(modules.paths[1]).toBe(join(ctx.workspace, "node_modules/.bin"));
    expect(modules.node).toBe(join(ctx.workspace, "node_modules"));
    expect(exec(ctx, "test", "--once")).toEqual({
      args: ["test", "--once"], flag: "keep me", cwd: ctx.workspace, dir: dirname(normal), code: "installed",
    });
    expect(invoke(["exec", "--", "test"], { status: 1 })).toContain("--context");
    const other = join(root, "other");
    write(join(other, ".meteor/packages"), "");
    expect(invoke(action(ctx, "exec", "--", "run"), { cwd: other, status: 1 })).toContain("Wrong application");
    expect(invoke(["list", "--root", storage], { cwd: other })).toEqual([]);
    expect(invoke(["list", "--root", storage])).toHaveLength(1);
    expect(invoke(action(ctx, "exec", "--external-data", "--", "test")).mongo).toBe("external");
    write(join(ctx.workspace, ".meteor/release"), "none");
    expect(invoke(action(ctx, "exec", "--", "test"), { status: 1 })).toContain("release changed");
  });

  it("runs a branch, tag, SHA and PR head separately, and updates by allocating a new trial", () => {
    const a = managed("--branch", "experimental");
    expect(a.core.sha).toBe(latest);
    expect(a.workspaceRelease).toBe("none");
    expect(exec(a, "paths")).toEqual({ pwd: a.workspace, first: a.core.dir });
    expect(exec(a, "run")).toMatchObject({ dir: a.core.dir, checkout: a.core.dir, code: "new" });
    const b = invoke(action(a, "switch", "--pr", "42", "--expected-sha", old));
    expect(b.core).toMatchObject({ sha: old, branch: null });
    expect(exec(b, "test-packages", "widget").code).toBe("old");
    expect(read(join(b.workspace, ".meteor/versions"))).toBe("org:widget@1.0.0");
    expect(managed("--tag", "release/trial").core.sha).toBe(old);
    expect(managed("--sha", old).core.sha).toBe(old);
    expect(selection({ pr: "https://github.com/example/framework/pull/42" })).toMatchObject({
      ref: "refs/pull/42/head", repo: "https://github.com/example/framework.git",
    });
    write(join(repo, "revision"), "newer");
    git(repo, "commit", "-qam", "advance branch");
    const updated = invoke(action(a, "update"));
    expect(exec(updated, "test").code).toBe("newer");
    expect(exec(a, "test").code).toBe("new");
    const cache = join(a.context, ".babel-cache");
    write(join(cache, `${latest}.json`), "{}");
    write(join(cache, "notes"), "keep");
    expect(invoke(cleanup(a), { status: 1 })).toContain("Unexpected contents");
    rmSync(join(cache, "notes"));
    invoke(cleanup(a));
    expect(existsSync(a.context)).toBe(false);
    expect(existsSync(updated.context)).toBe(true);
  }, 30000);

  it("preserves argv, status, cwd and a dirty borrowed checkout; rejects identity drift", () => {
    write(join(repo, "revision"), "user edits");
    expect(invoke(["setup", "--root", storage, "--checkout", repo, "--expected-branch", "other"],
      { status: 1 })).toContain("experimental");
    expect(invoke(["setup", "--root", storage, "--checkout", repo, "--expected-sha", old],
      { status: 1 })).toContain(latest);
    expect(existsSync(join(repo, "dev_bundle"))).toBe(false);
    const ctx = setup("--checkout", repo, "--expected-branch", "experimental");
    const args = ["npx", "--", "a b", "$HOME", "a;echo x", "", "--release"];
    expect(invoke(action(ctx, "exec", "--", ...args), { cwd: join(app, "src") }))
      .toMatchObject({ args, cwd: join(ctx.workspace, "src"), code: "user edits" });
    invoke(action(ctx, "exec", "--", "fail"), { status: 23 });
    expect(invoke(action(ctx, "doctor")).core.current.changes).toContain("revision");
    const shrinkwrap = join(repo, "packages/example/.npm/package/npm-shrinkwrap.json");
    write(shrinkwrap, "pending");
    expect(invoke(action(ctx, "exec", "--", "run"), { status: 1 })).toContain("shrinkwraps");
    expect(read(shrinkwrap)).toBe("pending");
    rmSync(shrinkwrap);
    git(repo, "switch", "-qc", "another");
    expect(invoke(action(ctx, "exec", "--", "test"), { status: 1 })).toContain("Source changed");
    invoke(cleanup(ctx));
    expect(read(join(repo, "revision"))).toBe("user edits");
    expect(git(repo, "branch", "--show-current")).toBe("another");
  }, 15000);

  it("guards storage, aborted bootstrap, missing refs, app links and mismatched bundles", () => {
    invoke(["setup", "--root", join(app, "output"), "--checkout", repo], { status: 1 });
    const args = ["setup", "--root", storage, "--repo", repo, "--branch"];
    expect(invoke([...args, "missing"], { status: 128 })).toContain("missing");
    expect(invoke([...args, "experimental"], { env: { FAIL_SETUP: "1" }, status: 19 })).toContain("dev_bundle");
    expect(readdirSync(storage)).toEqual([]);
    write(join(repo, "dev_bundle/.bundle_version.txt"), "older");
    expect(invoke(["setup", "--root", storage, "--checkout", repo], { status: 1 })).toContain("borrowed");
    expect(read(join(repo, "dev_bundle/.bundle_version.txt"))).toBe("older");
    symlinkSync(repo, join(app, "link"));
    try { expect(invoke([...args, "experimental"], { status: 1 })).toContain("link"); }
    finally { rmSync(join(app, "link")); }
    const ctx = setup("--installed", "--bin", normal);
    symlinkSync(join(app, ".meteor/local"), join(ctx.workspace, ".meteor/local"));
    expect(invoke(action(ctx, "exec", "--", "run"), { status: 1 })).toContain("Workspace path");
    invoke(cleanup(ctx));
  }, 15000);

  it("protects contributions, ignored files and unpushed refs during cleanup", () => {
    const ctx = managed("--branch", "experimental");
    const branch = action(ctx, "branch", "--name", "fix/widget", "--target", "experimental");
    const code = join(ctx.core.dir, "revision");
    write(code, "pending");
    invoke(branch, { status: 1 });
    invoke(cleanup(ctx), { status: 1 });
    expect(read(code)).toBe("pending");
    write(code, "new");
    const ignored = join(ctx.core.dir, "secret.local");
    write(ignored, "personal");
    expect(invoke(cleanup(ctx), { status: 1 })).toContain("Ignored files");
    rmSync(ignored);
    expect(invoke(branch).work).toMatchObject({ base: "experimental", target: "experimental", sha: latest });
    invoke(cleanup(ctx), { status: 1 });
    expect(exec(ctx, "--help").code).toBe("new");
    git(ctx.core.dir, "-c", "user.email=test@example.invalid", "-c", "user.name=test",
      "commit", "--allow-empty", "-qm", "contribution");
    invoke(cleanup(ctx), { status: 1 });
    expect(git(ctx.core.dir, "log", "-1", "--format=%s")).toBe("contribution");
  }, 15000);

  it("blocks cleanup for hidden work in a submodule even when the parent reports clean", () => {
    const parent = join(root, "parent");
    git(root, "clone", "-q", repo, parent);
    git(parent, "-c", "protocol.file.allow=always", "submodule", "add", "-q", repo, "nested");
    git(parent, "-c", "user.email=test@example.invalid", "-c", "user.name=test", "commit", "-qm", "nested");
    const borrowed = ["setup", "--root", storage, "--checkout", parent];
    const submodule = join(parent, "nested");
    git(submodule, "switch", "--detach", "-q", old);
    expect(invoke(borrowed, { status: 1 })).toContain("mismatched submodules");
    expect(git(submodule, "rev-parse", "HEAD")).toBe(old);
    git(submodule, "switch", "-q", "experimental");
    const pending = join(submodule, "new-package/.npm/plugin/build/npm-shrinkwrap.json");
    write(pending, "local");
    expect(invoke(borrowed, { status: 1 })).toContain("shrinkwraps");
    expect(existsSync(join(parent, "dev_bundle"))).toBe(false);
    const ctx = invoke(["setup", "--root", storage, "--repo", parent, "--branch", "experimental"],
      { env: { GIT_ALLOW_PROTOCOL: "file" } });
    expect(read(pending)).toBe("local");
    const nested = join(ctx.core.dir, "nested");
    git(nested, "branch", "private-work");
    expect(git(ctx.core.dir, "status", "--porcelain")).toBe("");
    expect(invoke(cleanup(ctx), { status: 1 })).toContain("changed refs");
    expect(git(nested, "rev-parse", "private-work")).toBe(latest);
  }, 20000);

  it("forwards termination and releases the context lock", async () => {
    const ctx = setup("--installed", "--bin", normal);
    const child = spawn(process.execPath, [cli, ...action(ctx, "exec", "--", "wait")], { cwd: app });
    await once(child.stdout, "data");
    const closed = once(child, "close");
    try { expect(invoke(cleanup(ctx), { status: 1 })).toContain("Busy context"); }
    finally { child.kill("SIGTERM"); }
    expect(await closed).toEqual([null, "SIGTERM"]);
    invoke(cleanup(ctx));
  });
});

describe("package resolution", () => {
  it("pins a separate package repository without changing the app's CLI or the upstream branch", () => {
    const ctx = setup("--installed", "--bin", normal);
    write(join(repo, "widget/package.js"), "");
    write(join(repo, "widget/code"), "from fork");
    git(repo, "add", "widget");
    git(repo, "commit", "-qm", "add widget");
    const fetch = action(ctx, "source", "--repo", repo, "--branch", "experimental", "--expected-sha");
    expect(invoke([...fetch, old], { status: 1 })).toContain("Expected");
    const source = invoke([...fetch, git(repo, "rev-parse", "HEAD")]);
    const work = invoke(action(ctx, "branch", "--name", "fix/widget", "--from", source.dir));
    const widget = join(work.dir, "widget");
    write(join(widget, "code"), "from patch");
    invoke(action(ctx, "package", "--from", widget, "--name", "org:widget"));
    expect(exec(ctx, "test")).toMatchObject({ code: "installed", widget: "from patch" });
    expect(git(repo, "branch", "--show-current")).toBe("experimental");
    expect(read(join(repo, "widget/code"))).toBe("from fork");
    git(source.dir, "switch", "-q", "experimental");
    expect(invoke(action(ctx, "exec", "--", "test"), { status: 1 })).toContain("Source changed");
    invoke(cleanup(ctx), { status: 1 });
  }, 15000);

  it("requires matching local source and dependency graph, and can disable the override", () => {
    const ctx = setup("--installed", "--bin", normal);
    const external = join(root, "widget");
    write(join(external, "package.js"), "");
    write(join(external, "code"), "external");
    write(join(external, ".npm/package/npm-shrinkwrap.json"), "pinned");
    write(join(external, ".npm/plugin/build/node_modules/installed"), "excluded");
    const add = action(ctx, "package", "--name", "org:widget", "--from", external);
    const { directory } = invoke(add);
    expect(read(join(directory, ".npm/package/npm-shrinkwrap.json"))).toBe("pinned");
    expect(existsSync(join(directory, ".npm/plugin/build/node_modules"))).toBe(false);
    expect(invoke(action(ctx, "verify")).packages[0].directory).toBe(directory);
    invoke(action(ctx, "verify"), { env: { UNUSED: "1" }, status: 1 });
    write(join(directory, "code"), "local edit");
    expect(exec(ctx, "test").widget).toBe("local edit");
    invoke(action(ctx, "unpackage", "--name", "org:widget"));
    expect(exec(ctx, "test").widget).toBeUndefined();
    expect(read(join(external, "code"))).toBe("external");
    write(join(ctx.workspace, "packages/widget/package.js"), "");
    expect(invoke(add, { status: 1 })).toContain("conflict");
  }, 15000);

  it("packs real files, blocks incomplete installs and refreshes same-version edits", () => {
    const ctx = managed("--branch", "experimental");
    const pkg = join(ctx.core.dir, "npm-packages/local");
    write(join(pkg, "package.json"), '{"name":"@test/local","version":"1.0.0"}');
    write(join(pkg, "index.js"), 'module.exports = "first"');
    const install = action(ctx, "npm", "--from", pkg);
    invoke(install, { env: { FAIL_INSTALL: "1" }, status: 17 });
    expect(invoke(action(ctx, "exec", "--", "load"), { status: 1 })).toContain("Interrupted");
    invoke(action(ctx, "npm"));
    expect(exec(ctx, "load").npm).toBe("first");
    write(join(pkg, "index.js"), 'module.exports = "updated"');
    expect(invoke(action(ctx, "status")).npmError).toContain("source changed");
    const [snapshot] = invoke(action(ctx, "npm"));
    expect(exec(ctx, "load").npm).toBe("updated");
    write(join(ctx.workspace, "node_modules/@test/local/index.js"), "replaced");
    expect(invoke(action(ctx, "verify"), { status: 1 })).toContain("installed files");
    write(snapshot.archive, "replaced");
    expect(invoke(action(ctx, "exec", "--", "load"), { status: 1 })).toContain("archive changed");
  }, 30000);

  it("binds only explicitly selected integration variables to the latest package archives", () => {
    const ctx = setup("--installed", "--bin", normal);
    const builder = join(root, "builder");
    const cache = join(root, "cache");
    write(join(builder, "package.json"), '{"name":"@example/builder","version":"1.0.0"}');
    write(join(cache, "package.json"), '{"name":"cache-adapter","version":"1.0.0"}');
    const pack = action(ctx, "npm", "--from", builder, "--from", cache);
    const mapping = "METEOR_BUILDER_NPM_SPEC=@example/builder";
    for (const invalid of ["PATH=cache-adapter", "METEOR_CACHE_NPM_SPEC=missing",
      "METEOR_BUILDER_NPM_SPEC=cache-adapter", "METEOR_CACHE_NPM_SPEC=@example/builder"]) {
      invoke([...pack, "--spec-env", mapping, "--spec-env", invalid], { status: 1 });
    }
    expect(read(join(ctx.workspace, "package.json"))).toBe(read(join(app, "package.json")));
    invoke(pack);
    expect(exec(ctx, "specs")).toEqual({ mode: "debug" });
    const [first] = invoke(action(ctx, "npm", "--spec-env", "METEOR_CACHE_NPM_SPEC=cache-adapter",
      "--spec-env", mapping));
    expect(exec(ctx, "specs").builder).toBe(first.archive);
    write(join(builder, "index.js"), "module.exports = 42");
    const [updated, adapter] = invoke(action(ctx, "npm"));
    expect(updated.archive).not.toBe(first.archive);
    expect(exec(ctx, "specs")).toEqual({ builder: updated.archive, cache: adapter.archive, mode: "debug" });
    expect(invoke(action(ctx, "verify")).npm[0].specEnv).toBe("METEOR_BUILDER_NPM_SPEC");
    const baseline = setup("--installed", "--bin", normal);
    expect(exec(baseline, "specs")).toEqual({ mode: "debug" });
  }, 30000);
});
