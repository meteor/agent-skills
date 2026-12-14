import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  accessSync, closeSync, constants, cpSync, existsSync, lstatSync, mkdtempSync, openSync,
  readFileSync, realpathSync, rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export const windows = process.platform === "win32";
export const read = (file) => readFileSync(file, "utf8").trim();
export const json = (file) => JSON.parse(read(file));
export function check(condition, message) {
  if (!condition) throw new Error(message);
}

export function inside(root, file) {
  const path = relative(root, file);
  return !isAbsolute(path) && path !== ".." && !path.startsWith(`..${sep}`);
}

// Copy current files, not Git HEAD. Never follow app links into a live tree.
export function snapshot(source, dest) {
  check(!inside(source, dest), "Choose a storage root outside the source tree");
  const customLocal = process.env.METEOR_LOCAL_DIR && resolve(source, process.env.METEOR_LOCAL_DIR);
  cpSync(source, dest, {
    recursive: true, force: false, errorOnExist: true,
    filter(file) {
      if (file === source) return true;
      const name = basename(file);
      // Atmosphere's .npm/{package,plugin} can contain tracked shrinkwraps.
      // Copy their inputs, never the existing dependency tree or npm cache.
      if (file === customLocal || [".git", "node_modules", ".babel-cache"].includes(name) ||
          (name === ".npm" && !existsSync(join(dirname(file), "package.js"))) ||
          (basename(dirname(file)) === ".npm" && !["package", "plugin"].includes(name)) ||
          (basename(dirname(file)) === ".meteor" && /^local(?:$|[-.])/.test(name))) return false;
      const stat = lstatSync(file);
      check(stat.isFile() || stat.isDirectory(),
        `Cannot isolate link or special file: ${file}. Prepare a self-contained source tree.`);
      return true;
    },
  });
}

// Do not inherit a calling Git hook's repository or index.
const gitEnv = { ...process.env, GIT_OPTIONAL_LOCKS: "0" };
for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE",
  "GIT_OBJECT_DIRECTORY", "GIT_ALTERNATE_OBJECT_DIRECTORIES"]) delete gitEnv[key];

export function git(cwd, ...args) {
  const result = spawnSync("git", args, { cwd, env: gitEnv, encoding: "utf8", maxBuffer: 8 << 20 });
  if (result.error) throw result.error;
  check(result.status === 0, result.stderr.trim() || `git ${args[0]} failed in ${cwd}`);
  return result.stdout.trimEnd();
}

export function identity(dir) {
  check(realpathSync(git(dir, "rev-parse", "--show-toplevel")) === dir, `Not a Git root: ${dir}`);
  const origin = git(dir, "remote").split("\n").includes("origin")
    ? git(dir, "remote", "get-url", "origin") : null;
  return {
    dir, origin: origin?.replace(/(https?:\/\/)[^/]*@/i, "$1").split(/[?#]/)[0] ?? null,
    branch: git(dir, "branch", "--show-current") || null,
    sha: git(dir, "rev-parse", "HEAD"),
    changes: git(dir, "status", "--porcelain", "--untracked-files=normal", "--ignore-submodules=none"),
    submodules: existsSync(join(dir, ".gitmodules")) ? git(dir, "submodule", "status", "--recursive") : "",
  };
}

export function assertPin(source, actual = identity(source.dir)) {
  check(actual.sha === source.sha && actual.branch === source.branch && actual.origin === source.origin,
    `Source changed: expected ${source.branch || "detached"} ${source.sha} from ${source.origin}, ` +
    `found ${actual.branch || "detached"} ${actual.sha} from ${actual.origin}. Start a new context.`);
  check(!/^[-+U]/m.test(actual.submodules), `Incomplete or mismatched submodules:\n${actual.submodules}`);
  if (!source.owned && actual.changes) {
    // The parent status collapses untracked folders and dirty submodules.
    for (const dir of repositories(source.dir)) {
      check(!git(dir, "status", "--porcelain", "--untracked-files=all", "--", ":(glob)**/.npm/**"),
        `Pending .npm changes in borrowed source ${dir}. Meteor can rewrite shrinkwraps; use a separate clone.`);
    }
  }
  return actual;
}

function checkDisposable(dir) {
  const ignored = git(dir, "status", "--porcelain", "--ignored=matching").split("\n")
    .filter((line) => line.startsWith("!! "))
    .filter((line) => !/^!! (?:dev_bundle|\.meteor|\.babel-cache|(?:.*\/)?(?:node_modules|\.npm))\//.test(line));
  check(!ignored.length && git(dir, "worktree", "list", "--porcelain").split(/^worktree /m).length === 2,
    `Ignored files or linked worktrees in ${dir}. Keep this context.`);
}

function repositories(root) {
  const nested = existsSync(join(root, ".gitmodules"))
    ? git(root, "submodule", "foreach", "--quiet", "--recursive", "git rev-parse --show-toplevel")
    : "";
  const dirs = [root, ...nested.split(/\r?\n/).filter(Boolean)];
  for (const dir of dirs) {
    check(inside(root, realpathSync(dir)), `Unexpected submodule location: ${dir}`);
  }
  return dirs;
}

// A submodule can be back at its recorded commit but have a stash or a
// private branch. The parent repository's status does not show these.
function refFingerprint(root, removing = false) {
  const hash = createHash("sha256");
  for (const dir of repositories(root)) {
    if (removing) checkDisposable(dir);
    hash.update(JSON.stringify([dir, git(dir, "for-each-ref", "--format=%(objectname) %(refname)")]));
  }
  return hash.digest("hex");
}

export function guardRemoval(source) {
  const actual = assertPin(source);
  check(!actual.changes && source.initialRefs === refFingerprint(source.dir, true),
    `Pending changes, work branch or changed refs in ${source.dir}. Keep this context.`);
}

export function selection(opts, fallback = "https://github.com/meteor/meteor.git") {
  const keys = ["branch", "tag", "sha", "pr"].filter((key) => opts[key] !== undefined);
  check(keys.length === 1, "Select exactly one --branch, --tag, --sha or --pr");
  const kind = keys[0];
  let value = opts[kind];
  let repo = opts.repo ?? fallback;
  if (kind === "pr") {
    const url = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/([1-9]\d*)\/?$/.exec(value);
    if (url) {
      check(!opts.repo, "A PR URL already selects its repository");
      repo = `https://github.com/${url[1]}.git`;
      value = url[2];
    }
    check(/^[1-9]\d*$/.test(value), "Use a GitHub PR number or URL");
  } else if (kind === "sha") {
    check(/^[a-f0-9]{40}$/i.test(value), "Use a full 40-character commit SHA");
  } else {
    git(process.cwd(), "check-ref-format", `refs/${kind === "branch" ? "heads" : "tags"}/${value}`);
    check(!value.startsWith("-") && value !== "HEAD", `Invalid ${kind}: ${value}`);
  }
  check(repo, "Supply --repo for a source without origin");
  if (existsSync(repo)) repo = realpathSync(repo);
  check(isAbsolute(repo) || /^(?:https:\/\/[^/@\s]+\/|ssh:\/\/(?:git@)?[^/@\s]+\/|git@[\w.-]+:)[^?#\s]+$/.test(repo),
    "Use a local repository, HTTPS without credentials, or Git SSH URL");
  const ref = { branch: `refs/heads/${value}`, tag: `refs/tags/${value}`, pr: `refs/pull/${value}/head`, sha: value };
  return { repo, kind, value, ref: ref[kind] };
}

// Route stdout to stderr for preparation so management commands return clean JSON.
async function run(file, args, cwd, env, mode) {
  // Meteor can exit before a pipe drains (notably for large `list --json`
  // graphs). A regular file gives Node synchronous stdout on POSIX.
  if (mode === "capture") {
    const dir = mkdtempSync(join(tmpdir(), "meteor-output-"));
    const output = join(dir, "stdout");
    const fd = openSync(output, "wx", 0o600);
    try {
      await run(file, args, cwd, env, fd);
      return read(output);
    } catch (error) {
      error.output = read(output);
      throw error;
    } finally {
      closeSync(fd);
      rmSync(dir, { recursive: true, force: true });
    }
  }
  let command = file;
  let argv = args;
  const options = { cwd, env, stdio: mode === "inherit" ? "inherit" :
    ["inherit", typeof mode === "number" ? mode : 2, "inherit"] };
  if (windows && /\.(bat|cmd)$/i.test(file)) {
    // Batch files need cmd. Reject expansion and re-parsing rather than using shell:true.
    const words = [file, ...args];
    check(words.every((word) => !/["%!\r\n^&|<>]/.test(word)),
      "Unsafe batch argument. Use WSL for shell metacharacters.");
    command = process.env.ComSpec || "cmd.exe";
    argv = ["/d", "/v:off", "/s", "/c", `"${words.map((word) => `"${word}"`).join(" ")}"`];
    options.windowsVerbatimArguments = true;
  }
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, argv, options);
    const handlers = new Map();
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
      const forward = () => child.kill(signal);
      handlers.set(signal, forward);
      process.on(signal, forward);
    }
    child.on("error", reject);
    child.on("close", (code, signal) => {
      for (const [name, handler] of handlers) process.off(name, handler);
      if (code === 0) resolveRun();
      else reject(Object.assign(new Error(`${file} ${args[0] ?? ""} exited with ${signal || code}`),
        { status: code, signal }));
    });
  });
}

export async function fetchSource(dir, spec, expected) {
  const { kind, value, ref, repo } = spec;
  git(dir, "init", "--quiet");
  git(dir, "remote", "add", "origin", repo);
  await run("git", ["fetch", "--no-tags", "--depth=1", "origin", ref], dir, gitEnv);
  const sha = git(dir, "rev-parse", "--verify", "FETCH_HEAD^{commit}");
  if (kind === "sha") check(sha === value.toLowerCase(), "Fetched commit differs from request");
  check(!expected || sha === expected, `Expected ${expected}, found ${sha}`);
  git(dir, "checkout", ...(kind === "branch" ? ["-b", value] : ["--detach"]), sha);
  await run("git", ["submodule", "update", "--init", "--recursive"], dir, gitEnv);
  return { ...identity(dir), spec, owned: true, initialRefs: refFingerprint(dir) };
}

export function executable(checkout, bin) {
  const paths = checkout ? [join(checkout, windows ? "meteor.bat" : "meteor")] :
    bin ? [resolve(bin)] : process.env.PATH.split(delimiter).filter(isAbsolute)
      .flatMap((dir) => (windows ? ["meteor.bat", "meteor.cmd", "meteor.exe"] : ["meteor"])
        .map((name) => join(dir, name)));
  const file = paths.find(existsSync);
  check(file, `Missing Meteor executable: ${checkout || bin || "PATH"}`);
  accessSync(file, constants.X_OK);
  const actual = realpathSync(file);
  if (checkout) {
    check(!checkout.includes(delimiter) && actual === file &&
      ["tools/index.js", "packages", ".git"].every((p) => existsSync(join(checkout, p))),
      `Incomplete checkout or foreign executable: ${file}`);
  } else {
    check(!existsSync(join(dirname(actual), ".git")) || !existsSync(join(dirname(actual), "tools/index.js")),
      "Installed mode resolved a source checkout. Specify the installed --bin.");
  }
  return actual;
}

export function bundle(dir) {
  const expected = read(join(dir, "meteor")).match(/^BUNDLE_VERSION=([^\s]+)/m)?.[1];
  const file = join(dir, "dev_bundle", ".bundle_version.txt");
  const version = existsSync(file) ? read(file) : null;
  const node = join(dir, "dev_bundle", "bin", windows ? "node.exe" : "node");
  return { expected, version, node, ready: !!expected && expected === version && existsSync(node) };
}

export const npmSpecKey = /^METEOR_[A-Z0-9_]+_NPM_SPEC$/;
const integrationPath = /^METEOR_[A-Z0-9_]+_(?:NPM_ROOT|WEB_DIR|COVERAGE_SHARD_DIR)$/;

export function meteor(ctx, args, mode = "log", cwd = ctx.workspace, externalData = false) {
  const env = { ...gitEnv };
  const remove = new Set(["METEOR_CHECKOUT", "METEOR_BIN", "METEOR_PACKAGE_DIRS", "PACKAGE_DIRS",
    "METEOR_LOCAL_DIR", "METEOR_WAREHOUSE_DIR", "METEOR_SPRINGBOARD_RELEASE",
    "METEOR_INSTALLATION", "PATH", "NODE_PATH", "PWD", "INIT_CWD", "OLDPWD"]);
  if (!externalData) {
    remove.add("MONGO_URL");
    remove.add("MONGO_OPLOG_URL");
  }
  for (const key of Object.keys(env)) {
    const name = windows ? key.toUpperCase() : key;
    if (remove.has(name) || npmSpecKey.test(name) || integrationPath.test(name) ||
        /^npm_config_(global|location|prefix|local_prefix)$/i.test(key)) delete env[key];
  }
  // npm scripts can inherit the original app's node_modules/.bin and NODE_PATH.
  const redirect = (paths) => paths.split(delimiter).map((dir) =>
    isAbsolute(dir) && inside(ctx.app, dir) ? join(ctx.workspace, relative(ctx.app, dir)) : dir
  ).join(delimiter);
  env.PWD = cwd;
  env.PATH = dirname(ctx.bin) + delimiter + redirect(process.env.PATH);
  if (process.env.NODE_PATH) env.NODE_PATH = redirect(process.env.NODE_PATH);
  if (ctx.core) {
    env.METEOR_CHECKOUT = ctx.core.dir;
    env.METEOR_BIN = ctx.bin;
  }
  if (ctx.packages.length) env.METEOR_PACKAGE_DIRS = ctx.packages.map((pkg) => dirname(pkg.dir)).join(delimiter);
  for (const { specEnv, archive } of ctx.npm) {
    if (!specEnv) continue;
    check(npmSpecKey.test(specEnv), `Invalid npm spec variable: ${specEnv}`);
    env[specEnv] = archive;
  }
  return run(ctx.bin, args, cwd, env, mode);
}

export async function prepare(ctx) {
  if (!ctx.core) return;
  const { dir, owned } = ctx.core;
  assertPin(ctx.core);
  const kit = bundle(dir);
  check(owned || !existsSync(join(dir, "dev_bundle")) || kit.ready,
    `Refusing to replace a borrowed dev_bundle (expected ${kit.expected}). Use a fresh clone.`);
  check(!existsSync(join(dir, "dev_bundle.xxx")), "Incomplete dev_bundle.xxx. Inspect it or use a fresh clone.");
  try {
    await meteor(ctx, ["--help"], "capture", dir);
    check(bundle(dir).ready, `Missing dev_bundle ${kit.expected} or bundled Node`);
  } catch (error) {
    error.message = `Checkout bootstrap failed (${process.platform}/${process.arch}, dev_bundle ${kit.expected}): ` +
      error.message;
    throw error;
  }
}
