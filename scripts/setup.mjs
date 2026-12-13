#!/usr/bin/env node
// Idempotent setup: download BARD clips + E-BARD weights, then run CV tracking.
// The UI still works from fixtures if CV fails.

import { mkdir, stat, writeFile, access } from "node:fs/promises";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const clipsDir = join(root, "public", "clips");
const weightsDir = join(root, "cv", "weights");
const weightsPath = join(weightsDir, "BODD_yolov8n_0001.pt");
const detectionsPath = join(root, "fixtures", "cv", "opening-reel-detections.json");
const venvPython = join(root, "cv", ".venv", "bin", "python");

const CLIP_BASE = "https://huggingface.co/datasets/GabrieleGiudici/BARD/resolve/main/bkn-vs-det-0022400861";
const WEIGHTS_URL =
  "https://huggingface.co/GabrieleGiudici/E-BARD-detection-models/resolve/main/BODD_yolov8n_0001.pt";
const CLIPS = ["2.mp4", "4.mp4", "7.mp4"];

const ok = (m) => console.log(`  ✓ ${m}`);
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

async function download(url, dest, label, attempt = 1) {
  if (await exists(dest)) {
    ok(`${label} already present`);
    return true;
  }
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(dest, buf);
    ok(`${label} downloaded (${(buf.length / 1e6).toFixed(1)} MB)`);
    return true;
  } catch (err) {
    if (attempt === 1) {
      warn(`${label} failed (${err.message}), retrying once`);
      return download(url, dest, label, 2);
    }
    warn(`${label} could not be downloaded (${err.message}).`);
    return false;
  }
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: "inherit", ...opts });
    child.on("exit", (code) => resolve(code ?? 1));
    child.on("error", () => resolve(1));
  });
}

async function ensureVenv() {
  const marker = join(root, "cv", ".venv", "bin", "python");
  try {
    await access(marker);
    ok("Python venv present");
    return true;
  } catch {
    info("Creating cv/.venv …");
    const code = await run("python3", ["-m", "venv", join(root, "cv", ".venv")]);
    if (code !== 0) {
      warn("Could not create cv/.venv");
      return false;
    }
    ok("Python venv created");
    return true;
  }
}

async function installDeps() {
  info("Installing ultralytics + OpenCV into cv/.venv …");
  const code = await run(venvPython, ["-m", "pip", "install", "-q", "-r", join(root, "cv", "requirements.txt")]);
  if (code !== 0) {
    warn("pip install failed");
    return false;
  }
  ok("CV dependencies installed");
  return true;
}

async function runAnalyze() {
  info("Running E-BARD YOLOv8n + ByteTrack on the three clips …");
  const code = await run(venvPython, [join(root, "cv", "analyze.py"), "--weights", weightsPath, "--out", detectionsPath]);
  if (code !== 0) {
    warn("CV analyze failed; keeping existing fixtures/cv overlay if present");
    return false;
  }
  ok("Tracked detections written to fixtures/cv/opening-reel-detections.json");
  return true;
}

async function main() {
  info("NBA Live Analytics - setup");
  await mkdir(clipsDir, { recursive: true });
  await mkdir(weightsDir, { recursive: true });

  info("Downloading the three CC BY 4.0 clips into public/clips/ …");
  let gotClips = 0;
  for (const name of CLIPS) {
    if (await download(`${CLIP_BASE}/${name}`, join(clipsDir, name), name)) gotClips += 1;
  }

  info("Downloading E-BARD YOLOv8n weights …");
  const gotWeights = await download(WEIGHTS_URL, weightsPath, "BODD_yolov8n_0001.pt");

  let tracked = false;
  if (gotClips === CLIPS.length && gotWeights) {
    if (await ensureVenv()) {
      if (await installDeps()) {
        tracked = await runAnalyze();
      }
    }
  } else {
    warn("Skipping CV run (need all three clips and the weights).");
  }

  info("");
  info("Checklist:");
  ok("fixtures committed (reel, cues, roster, plays, scoreboard)");
  (gotClips === CLIPS.length ? ok : warn)(`clips ready: ${gotClips}/${CLIPS.length}`);
  (gotWeights ? ok : warn)("E-BARD weights");
  (tracked || (await exists(detectionsPath, 1000)) ? ok : warn)("player/ball detections JSON");
  info("");
  info("Next: npm run dev, then open http://localhost:5173/replay");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
