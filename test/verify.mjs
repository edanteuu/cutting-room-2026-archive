// Recompute the canonical archive hash exactly as app.js does.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const src = readFileSync(new URL("../data.js", import.meta.url), "utf8");
const window = {};
eval(src.replace("window.ARCHIVE", "window.ARCHIVE"));
const frames = window.ARCHIVE.frames.slice().sort((a, b) => a.date.localeCompare(b.date));
const canonical = JSON.stringify(frames.map((f) =>
  ({ date: f.date, cat: f.cat, title: f.title, body: f.body, outcome: f.outcome })));
const hash = createHash("sha256").update(canonical).digest("hex");
console.log("frames:", frames.length);
console.log("archive hash:", hash);
console.log("memo payload: cutting-room-2026:v1:" + hash.slice(0, 40));
if (frames.length !== 23) { console.error("FAIL: expected 23 frames"); process.exit(1); }
console.log("OK");
