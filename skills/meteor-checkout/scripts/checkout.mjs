#!/usr/bin/env node
import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, realpathSync,
  renameSync, rmSync, writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, delimiter, dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  assertPin, bundle, check, executable, fetchSource, git, guardRemoval, identity, inside, json,
  meteor, prepare, read, selection, snapshot, windows,
} from "./runtime.mjs";
import { checkNpm, checkOverrides, install, register, verify } from "./packages.mjs";

const usage = `Run from the original Meteor app root:
  node checkout.mjs setup [--root DIR] (--branch NAME | --tag TAG | --sha SHA | --pr NUMBER_OR_URL) [--repo URL] [--expected-sha SHA]
  node checkout.mjs setup [--root DIR] (--checkout DIR [--expected-branch NAME] [--expected-sha SHA] | --installed [--bin FILE])
  node checkout.mjs list [--root DIR]
All remaining commands require --context DIR from setup:
  status | doctor | exec [--external-data] -- [METEOR_ARGS...]
  switch (same selectors as setup) | update
  source [--repo URL] (--branch NAME | --tag TAG | --sha SHA | --pr NUMBER_OR_URL) [--expected-sha SHA]
  branch --name NAME [--target BASE] [--from MANAGED_SOURCE]
  package --name NAME --from DIR | unpackage --name NAME
  npm [--from DIR ...] [--spec-env METEOR_FEATURE_NPM_SPEC=PACKAGE ...]
  verify [--name NAME [--from DIR]]
  cleanup --discard-copy`;

const selectors = ["repo", "branch", "tag", "sha", "pr"];
const setupOptions = ["root", ...selectors, "checkout", "expected-branch", "expected-sha", "installed", "bin"];
const commands = {
  setup: setupOptions, list: ["root"], switch: setupOptions, update: [], status: [], doctor: [],
  exec: ["external-data"], source: [...selectors, "expected-sha"], branch: ["name", "target", "from"],
  package: ["name", "from"], unpackage: ["name"], npm: ["from", "spec-env"], verify: ["name", "from"],
  cleanup: ["discard-copy"],
};

function options(command, args) {
  check(Object.hasOwn(commands, command), usage);
  const allowed = [...commands[command]];
  if (!["setup", "list"].includes(command)) allowed.push("context");
  const split = command === "exec" ? args.indexOf("--") : -1;
  check(command !== "exec" || split >= 0, "Put -- before Meteor arguments");
  const { values, tokens } = parseArgs({
    args: split < 0 ? args : args.slice(0, split), tokens: true,
    options: Object.fromEntries(allowed.map((name) => [name, {
      type: ["installed", "discard-copy", "external-data"].includes(name) ? "boolean" : "string",
      multiple: command === "npm" && (name === "from" || name === "spec-env"),
    }])),
  });
  for (const token of tokens) {
    check(token.value !== "", `Empty --${token.name}`);
    check(Array.isArray(values[token.name]) || tokens.filter((t) => t.name === token.name).length === 1,
      `Repeated --${token.name}`);
  }
  if (values["expected-sha"]) {
    check(!values.installed && /^[a-f0-9]{40}$/i.test(values["expected-sha"]),
      "--expected-sha requires a Git source and a full 40-character commit SHA");
    values["expected-sha"] = values["expected-sha"].toLowerCase();
  }
  return { ...values, args: split < 0 ? [] : args.slice(split + 1) };
}

function storage(root) {
  if (root) return resolve(root);
  const base = windows ? process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local") :
    process.platform === "darwin" ? join(homedir(), "Library", "Application Support") :
    process.env.XDG_DATA_HOME || join(homedir(), ".local", "share");
  return join(base, "meteor-agent-skills", "checkouts");
}

function save(ctx) {
  const temp = join(ctx.context, `.context-${process.pid}`);
  writeFileSync(temp, JSON.stringify(ctx, null, 2), { flag: "wx", mode: 0o600 });
  renameSync(temp, join(ctx.context, "context.json"));
}

function load(path, allowChild = false) {
  check(path, "Pass --context DIR explicitly. No checkout is active by default.");
  const context = realpathSync(path);
  const ctx = json(join(context, "context.json"));
  check(/^trial-[A-Za-z0-9]{6}$/.test(basename(context)) && ctx.context === context &&
    ctx.format === 1 && ctx.workspace === join(context, "app") && !inside(context, ctx.app) && !inside(ctx.app, context),
  "Not a meteor-checkout context");
  const cwd = realpathSync(".");
  check(ctx.app === cwd || (allowChild && inside(ctx.app, cwd)), `Wrong application. Run from ${ctx.app}`);
  for (let dir = cwd; dir !== ctx.app; dir = dirname(dir)) {
    check(!existsSync(join(dir, ".meteor", "packages")), `Nested application: start a separate trial in ${dir}`);
  }
  return ctx;
}

function report(ctx) {
  const { context, app, workspace, bin, release, core, sources, packages } = ctx;
  let npm;
  let npmError;
  try { npm = checkNpm(ctx); } catch (error) {
    npm = ctx.npm.map(({ name, dir, specEnv }) => ({ name, dir, specEnv }));
    npmError = error.message;
  }
  return {
    context, app, workspace, bin, release, workspaceRelease: appRelease(workspace),
    isolation: "copy", packages, npm, npmError,
    core: core && { ...core, current: identity(core.dir), bundle: bundle(core.dir) },
    sources: sources.map((source) => ({ ...source, current: identity(source.dir) })),
  };
}

function appRelease(dir) {
  const file = join(dir, ".meteor", "release");
  check(existsSync(file) && read(file) && existsSync(join(dir, ".meteor", "packages")),
    `Expected a Meteor app with .meteor/release and .meteor/packages at ${dir}`);
  return read(file);
}

async function setup(opts, fallback) {
  const app = realpathSync(".");
  const release = appRelease(app);
  check(!opts.installed || !opts.checkout, "Choose --installed or --checkout");
  check(!opts.installed || release !== "none", "No pinned release for --installed. Supply a release baseline separately.");
  check(!opts.bin || opts.installed, "--bin requires --installed");
  check(!opts["expected-branch"] || opts.checkout, "--expected-branch requires --checkout");
  const expected = opts["expected-sha"];
  const existing = opts.checkout || opts.installed;
  check(!existing || selectors.every((key) => !opts[key]), "Do not mix Git selectors with an existing CLI");
  const spec = existing ? null : selection(opts, fallback);
  let core = opts.checkout ? { ...identity(realpathSync(opts.checkout)), owned: false } : null;
  if (core) {
    check(!inside(app, core.dir), "Use a checkout outside the app");
    check(!opts["expected-branch"] || core.branch === opts["expected-branch"],
      `Expected ${opts["expected-branch"]}, found ${core.branch || "detached"} at ${core.sha}`);
    check(!expected || expected === core.sha, `Expected ${expected}, found ${core.sha}`);
  }
  const root = storage(opts.root);
  let parent = root;
  while (!existsSync(parent)) {
    check(parent !== dirname(parent), `Storage volume not available: ${parent}`);
    parent = dirname(parent);
  }
  const location = resolve(realpathSync(parent), relative(parent, root));
  let project = app;
  for (let dir = app; dir !== dirname(dir); dir = dirname(dir)) {
    if (existsSync(join(dir, ".git"))) {
      project = dir;
      break;
    }
  }
  check(!inside(project, location) && !(core && inside(core.dir, location)) && !location.includes(delimiter),
    "Choose storage outside the app and source repositories without PATH delimiters");
  for (let dir = location; dir !== dirname(dir); dir = dirname(dir)) {
    check(!/^trial-\w{6}$/.test(basename(dir)), "Cannot nest trial storage inside a trial");
  }
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const context = mkdtempSync(join(realpathSync(root), "trial-"));
  const workspace = join(context, "app");
  try {
    snapshot(app, workspace);
    if (spec) core = await fetchSource(mkdtempSync(join(context, "core-")), spec, expected);
    const bin = executable(core?.dir, opts.bin);
    const ctx = { format: 1, context, app, release, workspace, bin, core, sources: [], packages: [], npm: [] };
    if (core) {
      // The early npm/node/npx dispatch can independently follow a pinned release.
      writeFileSync(join(workspace, ".meteor", "release"), "none\n");
      await prepare(ctx);
    }
    save(ctx);
    return report(ctx);
  } catch (error) {
    // This directory was allocated exclusively for this unfinished setup.
    rmSync(context, { recursive: true, force: true });
    throw error;
  }
}

function validate(ctx) {
  for (const part of ["", ".meteor", ".meteor/local", "node_modules"]) {
    const path = join(ctx.workspace, part);
    if (part && !lstatSync(path, { throwIfNoEntry: false })) continue;
    check(realpathSync(path) === path, `Workspace path changed: ${path}`);
  }
  check(appRelease(ctx.workspace) === (ctx.core ? "none" : ctx.release),
    "Trial release changed. Start a fresh context.");
  check(executable(ctx.core?.dir, ctx.bin) === ctx.bin, "Executable changed");
  for (const source of [ctx.core, ...ctx.sources]) {
    if (!source) continue;
    const actual = assertPin(source);
    if (actual.changes) console.error(`Local source changes in ${actual.dir}:\n${actual.changes}`);
  }
  if (ctx.core) check(bundle(ctx.core.dir).ready, "Missing or mismatched dev_bundle. Prepare a new context.");
}

function branch(ctx, opts) {
  const source = opts.from ? ctx.sources.find((s) => s.dir === realpathSync(opts.from)) : ctx.core;
  check(source?.owned && !source.work, "Branch only in a fresh managed repository");
  const current = assertPin(source);
  check(!current.changes, "Pending changes. Preserve them before creating a work branch.");
  check(opts.name && !opts.name.startsWith("-"), "Supply --name for the new work branch");
  git(source.dir, "check-ref-format", `refs/heads/${opts.name}`);
  git(source.dir, "switch", "-c", opts.name);
  source.work = { base: source.branch, sha: source.sha, branch: opts.name, target: opts.target };
  source.branch = opts.name;
  save(ctx);
  return source;
}

function cleanup(ctx, discard) {
  check(discard, "Review status first. --discard-copy removes the app snapshot, data and package copies.");
  const managed = [ctx.core, ...ctx.sources].filter((s) => s?.owned);
  for (const name of readdirSync(ctx.context)) {
    // Meteor's builder also writes a Babel cache beside the checkout.
    if (name === ".babel-cache") {
      const cache = join(ctx.context, name);
      check(lstatSync(cache).isDirectory() && readdirSync(cache, { withFileTypes: true })
        .every((entry) => entry.isFile() && /^[a-f0-9]{40}\.json$/.test(entry.name)),
      `Unexpected contents in ${cache}`);
      continue;
    }
    check([".busy", "context.json", "app"].includes(name) || /^(pack|package)-\w{6}$/.test(name) ||
      managed.some((s) => s.dir === join(ctx.context, name)), `Unexpected file in context: ${name}`);
  }
  for (const source of managed) {
    check(dirname(source.dir) === ctx.context && lstatSync(join(source.dir, ".git")).isDirectory(),
      `Unexpected managed repository: ${source.dir}`);
    guardRemoval(source);
  }
  rmSync(ctx.context, { recursive: true });
  return { removed: ctx.context };
}

async function act(command, opts, ctx) {
  if (command === "cleanup") return cleanup(ctx, opts["discard-copy"]);
  if (command === "switch") return setup({ ...opts, root: opts.root || dirname(ctx.context) }, ctx.core?.origin);
  if (command === "update") {
    const { spec, branch, origin, work } = ctx.core || {};
    check(!work && (spec?.kind === "branch" || (branch && origin)), "Update requires a source branch with origin");
    return setup({ root: dirname(ctx.context), branch, repo: spec?.repo || origin });
  }
  validate(ctx);
  switch (command) {
    case "source": {
      const spec = selection(opts);
      const dir = mkdtempSync(join(ctx.context, "source-"));
      try {
        const source = await fetchSource(dir, spec, opts["expected-sha"]);
        ctx.sources.push(source);
        save(ctx);
        return source;
      } catch (error) {
        rmSync(dir, { recursive: true, force: true });
        throw error;
      }
    }
    case "branch": return branch(ctx, opts);
    case "package": {
      check(opts.from, "Supply --from package-directory");
      const result = await register(ctx, opts.name, opts.from);
      save(ctx);
      return result;
    }
    case "unpackage": {
      check(ctx.packages.some((pkg) => pkg.name === opts.name), "Override not found");
      ctx.packages = ctx.packages.filter((pkg) => pkg.name !== opts.name);
      save(ctx);
      return report(ctx);
    }
    case "npm": return install(ctx, opts.from || [], opts["spec-env"] || [], save);
    case "verify": return verify(ctx, opts.name, opts.from);
    case "doctor": {
      await checkOverrides(ctx);
      const version = ctx.core ? undefined : await meteor(ctx, ["--version"], "capture");
      const node = await meteor(ctx, ["node", "-p", "process.execPath"], "capture");
      if (ctx.core) check(realpathSync(node) === realpathSync(bundle(ctx.core.dir).node),
        `Unexpected Node runtime: ${node}`);
      return { ...report(ctx), version, node, platform: process.platform, arch: process.arch };
    }
    case "exec": {
      await checkOverrides(ctx);
      const cwd = join(ctx.workspace, relative(ctx.app, realpathSync(".")));
      check(inside(ctx.workspace, realpathSync(cwd)), "Command directory leaves the workspace");
      console.error(`Using ${ctx.bin}${ctx.core ? ` at ${ctx.core.sha}` : ""} in ${cwd}`);
      await meteor(ctx, opts.args, "inherit", cwd, opts["external-data"]);
      return;
    }
  }
}

async function main(command, args) {
  if (!command || command === "--help") return console.log(usage);
  const opts = options(command, args);
  if (command === "setup") return setup(opts);
  if (command === "list") {
    const root = storage(opts.root);
    return existsSync(root) ? readdirSync(root).flatMap((name) => {
      if (!name.startsWith("trial-")) return [];
      try {
        const { app, context, core } = load(join(root, name));
        return [{ app, context, checkout: core?.dir, sha: core?.sha }];
      } catch { return []; } // Incomplete or belongs to another app.
    }) : [];
  }
  const ctx = load(opts.context, command === "exec");
  if (command === "status") return report(ctx);
  const lock = join(ctx.context, ".busy");
  if (command === "exec" && ["shell", "mongo"].includes(opts.args[0]) && existsSync(lock)) {
    check(read(lock).endsWith(" run"), "Start the app in this context before attaching a shell");
    return act(command, opts, ctx);
  }
  const running = command === "exec" && (!opts.args.length || opts.args[0] === "run");
  try { writeFileSync(lock, `${process.pid}${running ? " run" : ""}`, { flag: "wx" }); }
  catch (error) {
    if (error.code !== "EEXIST") throw error;
    throw new Error(`Busy context (PID ${read(lock)}). Check processes before removing ${lock}`);
  }
  // Another command can have completed a manifest update between load and lock.
  try { return await act(command, opts, load(ctx.context, command === "exec")); }
  finally { rmSync(lock, { force: true }); }
}

try {
  const result = await main(process.argv[2], process.argv.slice(3));
  if (result !== undefined) console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  if (error.output) console.error(error.output);
  if (error.signal && !windows) process.kill(process.pid, error.signal);
  process.exitCode = error.status || 1;
}
