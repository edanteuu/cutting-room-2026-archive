# The Cutting Room — My 2026 in 23 Frames

A personal archive of URSAprotocol's 2026, built for the
[DEV New Year Challenge: Build Your 2026 Archive](https://dev.to/challenges/new-year-2026-12-30).

December 2026 was the month everything happened at once: films submitted to festivals,
a GitHub account suspended and restored, three hard eligibility gates, two small real
payouts — and a strict **$0 budget** through all of it. The archive is cut like a film:
scrub the playhead, filter by kind of work, ask the projectionist, seal the year.

## Run it

Static site, no build step, no dependencies, no trackers:

```sh
python3 -m http.server 8000   # or open index.html directly
```

## What's inside

- **Scrubbable timeline** — 23 dated frames (Film / Code / Games / Gate / Wins),
  category filters and full-text search. Gates and rejections are kept in, on purpose.
- **The $0 ledger** — outcome and category tables computed live from the frame data.
- **Google AI** — Chrome's built-in Gemini Nano (`LanguageModel` API) answers questions
  from the frames on-device; the Summarizer API writes the director's-cut summary.
  Both degrade honestly to a labelled local fallback when unavailable.
- **Solana** — the archive is canonicalised, hashed with SHA-256, bound to a live
  devnet slot + blockhash, and the exact Memo-program transaction is rehearsed through
  `simulateTransaction` (real program, real log, no signature, nothing spent).
- **Snowflake** — `snowflake.sql` holds the warehouse DDL, the frame load, analytical
  views (rhythm, outcomes, gate tax, zero ledger) and a zero-copy clone time capsule.

## Verify the seal yourself

```sh
node test/verify.mjs   # recomputes the canonical archive hash from data.js
```

## Disclosure

Built solo, with AI assistance for code and copy, directed and verified by me.
Every frame, date and number comes from my own records. Public-safe by design:
no emails, no wallet addresses for payouts, no home address. The only address on the
page is a devnet test wallet used as the simulation fee payer.

MIT licensed.
