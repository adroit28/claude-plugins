// Render several single frames of a Short with ONE bundle and ONE browser (anim.py still).
//   node shots.mjs <anim dir> <composition> <jobs.json>   jobs: [{"frame": 90, "out": "/abs/still_3.0.png"}]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
const [dir, comp, jobsFile] = process.argv.slice(2);
const req = createRequire(path.join(path.resolve(dir), "package.json"));
const { bundle } = req("@remotion/bundler");
const { openBrowser, selectComposition, renderStill } = req("@remotion/renderer");
const jobs = JSON.parse(readFileSync(jobsFile, "utf8"));
const opts = { logLevel: "error", chromiumOptions: { gl: "angle" }, timeoutInMilliseconds: 240000, onBrowserLog: (l) => { if (l.type === "error") console.error(l.text.slice(0, 400)); } };
const t0 = Date.now();
const serveUrl = await bundle({ entryPoint: path.join(path.resolve(dir), "src/index.ts"), rootDir: path.resolve(dir), publicDir: path.join(path.resolve(dir), "public") });
const browser = await openBrowser("chrome", { logLevel: "error", chromiumOptions: opts.chromiumOptions });
let failed = 0;
try {
  const composition = await selectComposition({ serveUrl, id: comp, puppeteerInstance: browser, ...opts });
  const queue = [...jobs];
  const worker = async () => {
    for (let j; (j = queue.shift());) {
      try { await renderStill({ serveUrl, composition, frame: Math.min(j.frame, composition.durationInFrames - 1), output: j.out, puppeteerInstance: browser, overwrite: true, ...opts }); }
      catch (e) { failed++; console.error(`frame ${j.frame}: ${String(e.stack ?? e).slice(0, 900)}`); }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));
} finally { await browser.close({ silent: true }); }
console.log(`${jobs.length - failed} of ${jobs.length} frame(s) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(failed ? 1 : 0);
