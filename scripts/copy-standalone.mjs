/**
 * Copy the static assets into the standalone output so `bun run start`
 * (or the Docker image) works from .next/standalone. Cross-platform
 * replacement for the previous `cp -r` shell commands.
 */
import { cp, mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const standalone = path.join(root, ".next", "standalone");

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function copyDir(from, to) {
  if (!(await exists(from))) return;
  await mkdir(path.dirname(to), { recursive: true });
  await rm(to, { recursive: true, force: true });
  await cp(from, to, { recursive: true });
  console.log(`copied ${path.relative(root, from)} -> ${path.relative(root, to)}`);
}

if (!(await exists(standalone))) {
  console.error(".next/standalone not found - run `next build` first (output: 'standalone').");
  process.exit(1);
}

await copyDir(path.join(root, ".next", "static"), path.join(standalone, ".next", "static"));
await copyDir(path.join(root, "public"), path.join(standalone, "public"));
console.log("standalone output is ready.");
