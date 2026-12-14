import { createHash } from "node:crypto";
import {
  existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { check, inside, json, meteor, npmSpecKey, snapshot, windows } from "./runtime.mjs";

// Meteor may print build progress before the final JSON document.
async function query(ctx, args, array = false) {
  const output = await meteor(ctx, args, "capture");
  const start = array ? "[" : "{";
  for (let i = output.indexOf(start); i !== -1; i = output.indexOf(`\n${start}`, i + 1)) {
    try { return JSON.parse(output.slice(i)); } catch { /* skip progress lines */ }
  }
  throw new Error(`Expected JSON from meteor ${args[0]}: ${output.slice(-800)}`);
}

function packageName(name) {
  check(/^[a-z0-9][a-z0-9:.-]*$/.test(name ?? ""), "Supply an Atmosphere --name (e.g. tracker or org:widget)");
}

async function show(ctx, name, expected) {
  packageName(name);
  const local = await query(ctx, ["show", `${name}@local`, "--ejson"]);
  const directory = windows ? local.directory?.replace(/^\/([A-Za-z])\//, "$1:/") : local.directory;
  check(local.name === name && local.local && directory && realpathSync(directory) === expected,
    `Package conflict for ${name}: expected ${expected}, Meteor resolved ${directory || "no local source"}`);
  return { name, version: local.version, directory };
}

export async function register(ctx, name, from) {
  packageName(name);
  check(!ctx.packages.some((pkg) => pkg.name === name), `Already overriding ${name}`);
  const source = realpathSync(from);
  check(existsSync(join(source, "package.js")), `Missing ${source}/package.js`);
  // Keep the basename: core packages often omit name in Package.describe.
  const parent = mkdtempSync(join(ctx.context, "package-"));
  const dir = join(parent, basename(source));
  try {
    snapshot(source, dir);
    ctx.packages.push({ name, source, dir });
    return await show(ctx, name, dir);
  } catch (error) {
    rmSync(parent, { recursive: true, force: true });
    throw error;
  }
}

function findLocal(graph, name) {
  if (graph[name]?.local) return graph[name];
  for (const entry of Object.values(graph)) {
    if (entry.dependencies) {
      const found = findLocal(entry.dependencies, name);
      if (found) return found;
    }
  }
}

export async function verify(ctx, name, from) {
  check(!from || name, "Use --name with --from");
  const selected = name ? [{ name, dir: from ? realpathSync(from) :
    ctx.packages.find((pkg) => pkg.name === name)?.dir }] : ctx.packages;
  check(selected.length || ctx.npm.length, "Specify --name and --from for a checkout or app package");
  const graph = selected.length ? await query(ctx, ["list", "--json"]) : {};
  const packages = [];
  for (const pkg of selected) {
    check(pkg.dir, "Supply --from to identify the expected local package directory");
    const local = await show(ctx, pkg.name, pkg.dir);
    const resolved = findLocal(graph, pkg.name);
    check(resolved && (local.version === "local" || local.version === resolved.version),
      `${pkg.name} is not resolved locally at ${local.version}. Inspect the app constraints and dependency graph.`);
    packages.push({ ...local, resolved: resolved.version });
  }
  return { packages, npm: checkNpm(ctx) };
}

function digest(dir, files) {
  const hash = createHash("sha256");
  function add(file) {
    const path = resolve(dir, file);
    check(inside(dir, path), `Invalid package path: ${file}`);
    const stat = lstatSync(path);
    if (stat.isDirectory()) {
      for (const child of readdirSync(path).sort()) {
        if (child !== ".git" && child !== "node_modules") add(join(file, child));
      }
    } else {
      check(stat.isFile(), `Unsupported package link or special file: ${path}`);
      hash.update(JSON.stringify([file, stat.size])).update(readFileSync(path));
    }
  }
  for (const file of files ?? [""]) add(file);
  return hash.digest("hex");
}

export function checkNpm(ctx) {
  check(!ctx.installing, "Interrupted npm install. Retry the npm operation with the same sources.");
  return ctx.npm.map(({ name, version, dir, specEnv, archive, archiveHash, files, sourceHash, packedHash }) => {
    const installed = join(ctx.workspace, "node_modules", name);
    check(existsSync(archive) && digest(archive) === archiveHash,
      `${name} archive changed. Rerun the npm operation.`);
    check(digest(dir) === sourceHash, `${name} source changed. Rerun the npm operation.`);
    check(existsSync(installed) && realpathSync(installed) === installed && digest(installed, files) === packedHash,
      `${name} installed files differ from the snapshot. Rerun the npm operation.`);
    return { name, version, dir, installed, specEnv, archive, packedHash };
  });
}

export async function install(ctx, paths, bindings, save) {
  const sources = new Map(ctx.npm.map(({ name, dir, specEnv }) => [name, { dir, specEnv }]));
  for (const path of paths) {
    const dir = realpathSync(path);
    check(!/["%!\r\n^&|<>]/.test(dir), `Unsafe npm package directory path: ${dir}`);
    const { name } = json(join(dir, "package.json"));
    check(/^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(name ?? "") && name !== "__proto__", `Invalid npm name: ${name}`);
    if (!sources.has(name)) sources.set(name, { dir });
    check(sources.get(name).dir === dir, `Conflicting npm source for ${name}`);
  }
  check(sources.size, "Supply one or more --from npm package directories");
  // Some dependency managers accept a tarball via a revision-specific variable.
  // Bind by package name so a refresh uses the new archive, regardless of order.
  for (const binding of bindings) {
    const [key, name] = binding.split("=");
    const source = sources.get(name);
    check(npmSpecKey.test(key) && source && binding === `${key}=${name}`,
      "Use --spec-env METEOR_FEATURE_NPM_SPEC=PACKAGE with a selected npm package");
    check(!source.specEnv || source.specEnv === key, `Conflicting npm spec variables for ${name}`);
    source.specEnv = key;
  }
  const keys = [...sources.values()].map(({ specEnv }) => specEnv).filter(Boolean);
  check(new Set(keys).size === keys.length, "Each npm spec variable must select a single package");
  const manifest = join(ctx.workspace, "package.json");
  const app = json(manifest);
  const npm = [];
  for (const [name, { dir, specEnv }] of sources) {
    const destination = mkdtempSync(join(ctx.context, "pack-"));
    check(!inside(dir, destination), "Pack from a package directory outside context storage");
    const [pack] = await query(ctx, ["npm", "pack", "--json", "--ignore-scripts",
      "--pack-destination", destination, dir], true);
    check(pack.name === name && pack.filename === basename(pack.filename) && pack.files.length,
      `Unexpected archive for ${name}`);
    const archive = join(destination, pack.filename);
    const files = pack.files.map(({ path }) => path).sort();
    npm.push({ name, version: pack.version, dir, specEnv, archive, archiveHash: digest(archive), files,
      sourceHash: digest(dir), packedHash: digest(dir, files) });
    const sections = ["dependencies", "devDependencies", "optionalDependencies"]
      .filter((key) => Object.hasOwn(app[key] || {}, name));
    check(sections.length <= 1, `Duplicate manifest declarations for ${name}`);
    const section = sections[0] || "devDependencies";
    app[section] ??= {};
    app[section][name] = `file:${relative(ctx.workspace, archive).split(sep).join("/")}`;
  }
  // Only the disposable manifest and lockfile can acquire these relative specs.
  // A new archive path forces npm to refresh even when the version is unchanged.
  ctx.npm = npm;
  ctx.installing = true;
  save(ctx);
  check(realpathSync(manifest) === manifest, "Refusing to edit a linked manifest");
  writeFileSync(manifest, JSON.stringify(app, null, 2) + "\n");
  await meteor(ctx, ["npm", "install", "--include=dev", "--no-audit", "--no-fund"]);
  ctx.installing = false;
  const installed = checkNpm(ctx);
  save(ctx);
  return installed;
}

export async function checkOverrides(ctx) {
  checkNpm(ctx);
  for (const { name, dir } of ctx.packages) {
    check(inside(ctx.context, dir) && realpathSync(dir) === dir && dirname(dir) !== ctx.context,
      `Invalid package directory: ${dir}`);
    await show(ctx, name, dir);
  }
}
