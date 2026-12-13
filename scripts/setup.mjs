#!/usr/bin/env node
// Idempotent setup: download the three licensed BARD clips into public/clips/.
// The MVP needs nothing else. Python, model weights, and D1 are next steps.

import { mkdir, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const clipsDir = join(root, "public", "clips");

const BASE = "https://huggingface.co/datasets/GabrieleGiudici/BARD/resolve/main/bkn-vs-det-0022400861";
const CLIPS = ["2.mp4", "4.mp4", "7.mp4"];

const ok = (m) => console.log(`  \u2713 ${m}`);
const info = (m) => console.log(m);
const warn = (m) => console.log(`  ! ${m}`);

async function exists(path, minBytes = 10_000) {
  try {
    const s = await stat(path);
    return s.size >= minBytes;
  } catch {
    return false;
  }
}

async function download(name, attempt = 1) {
  const dest = join(clipsDir, name);
  if (await exists(dest)) {
    ok(`${name} already present`);
    return true;
  }
  try {
    const res = await fetch(`${BASE}/${name}`, { redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(dest, buf);
    ok(`${name} downloaded (${(buf.length / 1e6).toFixed(1)} MB)`);
    return true;
  } catch (err) {
    if (attempt === 1) {
      warn(`${name} failed (${err.message}), retrying once`);
      return download(name, 2);
    }
    warn(`${name} could not be downloaded. The page still works from fixtures; this clip will not play.`);
    return false;
  }
}

async function main() {
  info("NBA Live Analytics - setup");
  info("Downloading the three CC BY 4.0 clips into public/clips/ ...");
  await mkdir(clipsDir, { recursive: true });

  let got = 0;
  for (const name of CLIPS) {
    if (await download(name)) got += 1;
  }

  info("");
  info("Checklist:");
  ok("fixtures committed (reel, cues, roster, plays, scoreboard, overlay)");
  (got === CLIPS.length ? ok : warn)(`clips ready: ${got}/${CLIPS.length}`);
  info("  - D1 / model weights: not needed for the MVP (see README Room to grow)");
  info("");
  info("Next: npm run dev, then open http://localhost:5173/replay");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
