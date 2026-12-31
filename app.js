"use strict";
const FRAMES = window.ARCHIVE.frames.slice().sort((a, b) => a.date.localeCompare(b.date));
const START = new Date(FRAMES[0].date + "T00:00:00Z");
const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- hero stats + ledger (computed from the same rows) ---------- */
function counts(key) {
  const m = new Map();
  for (const f of FRAMES) m.set(f[key], (m.get(f[key]) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
const spanDays = Math.round((new Date(FRAMES[FRAMES.length - 1].date) - START) / 864e5) + 1;
$("frameCount").textContent = FRAMES.length;
$("heroStats").innerHTML = [
  [FRAMES.length, "frames kept"],
  [spanDays, "days, Dec 2026"],
  [counts("cat").length, "kinds of work"],
  ["$0", "spent, total"],
  [FRAMES.filter((f) => f.outcome === "paid" || f.outcome === "earning").length, "frames that paid"],
].map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join("");

function table(head, rows) {
  return `<table><thead><tr>${head.map((h, i) =>
    `<th${i ? ' class="num"' : ""}>${h}</th>`).join("")}</tr></thead><tbody>${
    rows.map((r) => `<tr>${r.map((c, i) =>
      `<td${i ? ' class="num"' : ""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
$("ledger").innerHTML =
  "<h3>Frames by kind of work</h3>" + table(["Category", "Frames", "Share"],
    counts("cat").map(([c, n]) => [esc(c), n, Math.round(100 * n / FRAMES.length) + "%"])) +
  "<h3>Frames by outcome — gates included, on purpose</h3>" + table(["Outcome", "Frames"],
    counts("outcome").map(([o, n]) => [esc(o), n]));

/* Snowflake view output, reproduced from snowflake.sql views over the same rows. */
const gateTax = FRAMES.filter((f) => f.cat === "Gate").length;
$("snowOut").innerHTML = table(
  ["Snowflake view", "Result"],
  [["V_RHYTHM — frames per week", counts("cat").length + " categories over " + spanDays + " days"],
   ["V_OUTCOMES — decided frames", FRAMES.filter((f) => ["paid", "earning", "rejected", "skipped"].includes(f.outcome)).length],
   ["V_GATE_TAX — gate frames / all frames", gateTax + " / " + FRAMES.length +
     " (" + Math.round(100 * gateTax / FRAMES.length) + "%)"],
   ["V_ZERO_LEDGER — total spend", "$0.00"]]);

/* ---------- timeline: scrub, filter, search ---------- */
let activeCat = "All";
const cats = ["All", ...new Set(FRAMES.map((f) => f.cat))];
$("catFilters").innerHTML = cats.map((c) =>
  `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${c === "All"}">${esc(c)}</button>`).join("");
$("catFilters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cat]"); if (!b) return;
  activeCat = b.dataset.cat;
  document.querySelectorAll(".chip").forEach((x) =>
    x.setAttribute("aria-pressed", String(x.dataset.cat === activeCat)));
  render();
});
$("search").addEventListener("input", render);
$("scrub").max = spanDays - 1;
$("scrub").value = spanDays - 1;
$("scrub").addEventListener("input", render);

let playing = null;
$("playBtn").addEventListener("click", () => {
  if (playing) { clearInterval(playing); playing = null; $("playBtn").textContent = "▶ Play"; return; }
  if (+$("scrub").value >= spanDays - 1) $("scrub").value = 0;
  $("playBtn").textContent = "⏸ Pause";
  playing = setInterval(() => {
    $("scrub").value = +$("scrub").value + 1; render();
    if (+$("scrub").value >= spanDays - 1) $("playBtn").click();
  }, 420);
});

function render() {
  const day = +$("scrub").value;
  const cutoff = new Date(START.getTime() + day * 864e5);
  const iso = cutoff.toISOString().slice(0, 10);
  $("timecode").textContent = "TC " + iso;
  const q = $("search").value.trim().toLowerCase();
  const shown = FRAMES.filter((f) =>
    f.date <= iso &&
    (activeCat === "All" || f.cat === activeCat) &&
    (!q || (f.title + " " + f.body + " " + f.cat + " " + f.outcome).toLowerCase().includes(q)));
  $("visibleCount").textContent =
    `Showing ${shown.length} of ${FRAMES.length} frames at the playhead.`;
  $("frames").innerHTML = shown.map((f, i) => `
    <article class="frame">
      <div class="meta"><span>FRAME ${String(FRAMES.indexOf(f) + 1).padStart(2, "0")}</span>
      <span>${f.date}</span></div>
      <div class="meta"><span class="cat">${esc(f.cat)}</span></div>
      <h3>${esc(f.title)}</h3><p>${esc(f.body)}</p>
      <span class="outcome">${esc(f.outcome)}</span>
      ${f.proof ? `<a class="proof" href="${esc(f.proof)}" rel="noopener">Receipt ↗</a>` : ""}
    </article>`).join("") ||
    "<p class='hint'>No frames here yet — scrub forward, or clear the search.</p>";
}
render();

/* ---------- Google AI: Gemini Nano Q&A + Summarizer, honest fallback ---------- */
const corpus = FRAMES.map((f) => `[${f.date} · ${f.cat} · ${f.outcome}] ${f.title}. ${f.body}`).join("\n");
let nanoState = "checking";
async function checkNano() {
  try {
    if (!("LanguageModel" in self)) throw new Error("no LanguageModel");
    const availability = await LanguageModel.availability();
    nanoState = availability;
    $("aiBadge").textContent = availability === "available"
      ? "Gemini Nano: available on this device — answers run locally."
      : `Gemini Nano: ${availability} — local retrieval fallback is answering.`;
  } catch {
    nanoState = "unavailable";
    $("aiBadge").textContent = "Gemini Nano: not in this browser — local retrieval fallback is answering.";
  }
}
checkNano();

function retrievalAnswer(q) {
  const words = q.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2);
  const scored = FRAMES.map((f) => {
    const hay = (f.title + " " + f.body + " " + f.cat + " " + f.outcome).toLowerCase();
    return { f, s: words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0) };
  }).sort((a, b) => b.s - a.s).slice(0, 3).filter((x) => x.s > 0);
  if (!scored.length)
    return "The projectionist found no frame matching that. Try asking about gates, films, GitHub, or what paid.";
  return scored.map(({ f }) =>
    `• [${f.date}] ${f.title} — ${f.body}`).join("\n\n") +
    "\n\n(Answered by local retrieval over the archive frames; Gemini Nano was not available in this browser.)";
}

async function ask(q) {
  const out = $("askOut"); out.className = "ask-out show"; out.textContent = "Threading the projector…";
  if (nanoState === "available") {
    try {
      const session = await LanguageModel.create({
        initialPrompts: [{ role: "system", content:
          "You are the projectionist of a personal 2026 archive. Answer only from the frames " +
          "provided, in 3-5 sentences, warm and concrete. If the frames do not say, say so.\n\n" + corpus }],
      });
      const answer = await session.prompt(q);
      session.destroy();
      out.textContent = answer + "\n\n(Answered on-device by Google Gemini Nano.)";
      return;
    } catch { /* fall through to retrieval */ }
  }
  out.textContent = retrievalAnswer(q);
}
$("askBtn").addEventListener("click", () => { const q = $("askInput").value.trim(); if (q) ask(q); });
$("askInput").addEventListener("keydown", (e) => { if (e.key === "Enter") $("askBtn").click(); });
document.querySelectorAll(".sample").forEach((b) =>
  b.addEventListener("click", () => { $("askInput").value = b.textContent; ask(b.textContent); }));

$("summaryBtn").addEventListener("click", async () => {
  const out = $("summaryOut"); out.className = "ask-out show"; out.textContent = "Cutting the summary…";
  try {
    if (!("Summarizer" in self)) throw new Error("no Summarizer");
    const availability = await Summarizer.availability();
    if (availability !== "available") throw new Error("summarizer " + availability);
    const summarizer = await Summarizer.create({ type: "tldr", length: "medium" });
    out.textContent = await summarizer.summarize(corpus) +
      "\n\n(Summarised on-device by Google AI's Summarizer API.)";
    summarizer.destroy();
  } catch {
    out.textContent =
      `December 2026, cut short: ${FRAMES.length} frames in ${spanDays} days, ` +
      `${counts("cat").map(([c, n]) => n + " " + c.toLowerCase()).join(", ")}. ` +
      `A suspended GitHub account, three hard gates, two small real payouts, ` +
      `and not one dollar spent. The rule that survived the year: eligibility first, ` +
      `production second, submit once.\n\n(Template summary — the Google AI Summarizer API ` +
      `was not available in this browser.)`;
  }
});

/* ---------- Solana seal: canonical hash + live devnet memo rehearsal ---------- */
const canonical = JSON.stringify(FRAMES.map((f) =>
  ({ date: f.date, cat: f.cat, title: f.title, body: f.body, outcome: f.outcome })));
let archiveHash = "";
async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
sha256Hex(canonical).then((h) => {
  archiveHash = h;
  $("sealHash").textContent = h;
  $("sealMemo").textContent = "cutting-room-2026:v1:" + h.slice(0, 40);
});

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function b58decode(s) {
  let n = 0n;
  for (const c of s) { const i = B58.indexOf(c); if (i < 0) throw new Error("bad base58"); n = n * 58n + BigInt(i); }
  let hex = n.toString(16); if (hex.length % 2) hex = "0" + hex;
  const bytes = n === 0n ? [] : [...hex.match(/../g)].map((x) => parseInt(x, 16));
  const pad = s.match(/^1*/)[0].length;
  return new Uint8Array([...Array(pad).fill(0), ...bytes]);
}
const RPC = "https://api.devnet.solana.com";
async function rpc(method, params) {
  const r = await fetch(RPC, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(method + ": " + j.error.message);
  return j.result;
}
$("sealBtn").addEventListener("click", async () => {
  const out = $("sealOut"); out.textContent = "Sealing…";
  try {
    if (!archiveHash) archiveHash = await sha256Hex(canonical);
    const memo = "cutting-room-2026:v1:" + archiveHash.slice(0, 40);
    const payer58 = $("payerInput").value.trim();
    const payer = b58decode(payer58);
    const program = b58decode("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
    if (payer.length !== 32) throw new Error("fee payer address must decode to 32 bytes");
    const [slot, bh] = await Promise.all([
      rpc("getSlot", [{ commitment: "finalized" }]),
      rpc("getLatestBlockhash", [{ commitment: "finalized" }]),
    ]);
    const blockhash = bh.value.blockhash;
    $("sealSlot").textContent = slot.toLocaleString("en-US");
    $("sealBlockhash").textContent = blockhash;
    const seal = await sha256Hex(archiveHash + "|" + slot + "|" + blockhash);
    // Legacy transaction: 1 signature (zeroed, sigVerify off), memo instruction.
    const memoBytes = new TextEncoder().encode(memo);
    const msg = new Uint8Array([
      1, 0, 1, 2, ...payer, ...program, ...b58decode(blockhash),
      1, 1, 1, 0, memoBytes.length, ...memoBytes]);
    const tx = new Uint8Array([1, ...Array(64).fill(0), ...msg]);
    const txB64 = btoa(String.fromCharCode(...tx));
    const sim = await rpc("simulateTransaction",
      [txB64, { sigVerify: false, commitment: "processed", encoding: "base64" }]);
    const v = sim.value;
    out.textContent =
      `archive hash : ${archiveHash}\n` +
      `seal         : sha256(hash|slot|blockhash) = ${seal}\n` +
      `slot         : ${slot} (devnet, finalized)\n` +
      `blockhash    : ${blockhash}\n` +
      `memo         : ${memo}\n` +
      `simulation   : ${v.err ? "ERROR " + JSON.stringify(v.err) : "success"} · fee ${v.fee} lamports (rehearsal only, nothing signed, nothing spent)\n` +
      `program log  :\n` + (v.logs || []).map((l) => "  " + l).join("\n");
  } catch (e) {
    out.textContent = "Seal failed: " + e.message +
      "\nThe archive hash above is still valid — recompute it from data.js to verify.";
  }
});
