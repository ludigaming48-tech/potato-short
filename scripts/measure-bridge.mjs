// Baseline: 10 consecutive BridgeShort frames in ONE renderFrames session, scale 0.5 (540x960)
import fs from "node:fs";
import path from "node:path";
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP; }
import { bundle } from "@remotion/bundler";
import { renderFrames, selectComposition } from "@remotion/renderer";
const browserExecutable = "/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const chromiumOptions = { gl: "angle", flags: { "enable-unsafe-swiftshader": true, "ignore-gpu-blocklist": true } };
const tBundle0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
console.log("BUNDLE_MS", Date.now() - tBundle0);
const composition = await selectComposition({ serveUrl, id: "BridgeShort", browserExecutable, chromiumOptions });
const frames = [100,101,102,103,104,105,106,107,108,109];
const t0 = Date.now();
const per = [];
await renderFrames({
  composition, serveUrl, frames, outputDir: path.resolve("out/measure-bridge"),
  imageFormat: "jpeg", jpegQuality: 85, scale: 0.5, concurrency: 1,
  browserExecutable, chromiumOptions, timeoutInMilliseconds: 600000,
  onFrameUpdate: (n, idx, ms) => { per.push(ms); console.log(`frame ${frames[idx]} ${ (ms/1000).toFixed(1)}s elapsed=${((Date.now()-t0)/1000).toFixed(1)}s`); },
  onBrowserLog: (l) => { if (l.type === "error") console.log("[browser-error]", l.text.slice(0, 300)); },
});
const total = (Date.now() - t0) / 1000;
console.log("BASELINE_DONE total_s", total.toFixed(1), "per_frame_avg_s", (total / frames.length).toFixed(1), "per_frame_ms", JSON.stringify(per));
