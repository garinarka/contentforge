---
description: "Producer Mode daily content workflow: turns raw ideas, keyword topics, or product notes into QA-checked Webtrah Blog bundles and/or Reelcraft Episode packages via Agent-Driven zero-API-cost execution with mandatory Human Approval Gate."
---

# Producer Mode: Daily Content Operations Workflow (`/produce-content`)

Use this workflow whenever the USER wants to **research, draft, cascade, and package new content** for **Webtrah Blog** and/or **Reelcraft Video** (instead of modifying Contentforge engine code).

Do NOT create a `BUNDLE-NNN.md` engineering task spec or modify `src/` engine files during Producer Mode.

---

## Step 1: Parse Raw Idea & Recommend Routing
From the user's raw topic ("unek-unek"), keyword, or product note:
1. Run `npm run cf -- cluster:check --keyword="<candidate-keyword>" --json` to check for existing duplicates or keyword cannibalization in SQLite.
2. Present a concise interactive choice (marking one `(Recommended)` option with a 1-sentence reason):
   - **Target Routing:** `webtrah-blog` only, `reelcraft-episode` only, or **1-to-Many Cascade** (`webtrah-blog` + 1 to 3 `reelcraft-episode` angles).
   - **Content Intent:** `heritage-education`, `product-guide`, `affiliate-comparison`, `affiliate-review`, or `general-education`.
   - **For Reelcraft targets:** Recommend `brandId` (`editorial-paper` vs `studio-slate`), `archetype` (`explainer-hook` / `vs-comparison` / `spec-breakdown`), `visualStyle` (`neo-window` / `clean-showcase` / `punchy-kinetic`), and `voiceoverSource` (`human` recommended vs `tts`).

Wait for the user's confirmation unless they specified all targets upfront.

## Step 2: Scaffold Canonical Brief & Claim Ledger
1. Run:
   ```bash
   npm run cf -- brief:new --id=<YYYY-MM-slug> --cluster=<cluster-id> --intent=<intent> --targets=<targets> --keyword="<primary-keyword>"
   ```
2. Populate `workspace/briefs/<brief-id>/brief.json` with audience persona, core thesis, secondary keywords, channel plans, and structured `claims[]`.
3. **Fact Integrity Rule (`FACT-001`):** For any product spec, live price, statutory citation, or historical claim not verified directly against a primary source, set `verified: false` and list it clearly for the human to verify.

## Step 3: Compile Context Packet & Project Channel Drafts (Agent-Driven Rp 0)
1. Run `npm run cf -- packet --id=<brief-id>` to pull cluster memory, valid Webtrah internal routes, and schema rules.
2. Draft the channel projections strictly following `EDITORIAL_AND_SEO_RULES.md` and `antislop-copywriting`:
   - **Webtrah (`projections/webtrah-article.json`):** Warm Archival Heritage Indonesian prose, `status: "draft"`, no `# ` H1 in body, clean H2/H3 structure, verified Webtrah internal links only, valid SEO title/meta lengths, zero em dashes, zero AI-slop openings.
   - **Reelcraft (`projections/reelcraft/<episode-id>.json`):** Exact Reelcraft `EpisodeSchema` v1.0 parity (hook `<= 65` chars, captions `<= 42` chars, scene duration `1.5..12s`, total `10..90s`, compatible scene kinds, honest `provenance`, balanced `honestCaveat` / `whoShouldSkip`, zero em dashes).

## Step 4: Run Deterministic Quality Gate (`cf qa`)
Run:
```bash
npm run cf -- qa --id=<brief-id>
```
Fix all deterministic blockers and low-score warnings. If any factual or product claim remains `verified: false`, STOP and ask the user to verify and confirm those claims before approval.

## Step 5: Human Review & Explicit Approval Gate
Present a crisp review summary to the user:
- Quality Gate score, blockers (`0`), and warnings.
- Webtrah article title, SEO metadata, word count, and internal links (if targeted).
- Reelcraft episode hook, planned duration, voiceover script summary, and `shopeeAiToggleRequired` status (if targeted).
- **STOP and ask the user for explicit approval.** Do NOT run `cf approve` until the user explicitly approves.

## Step 6: Approve & Safe Export / Handoff
After the user approves:
1. Run:
   ```bash
   npm run cf -- approve --id=<brief-id> --reviewer=<name>
   npm run cf -- export --id=<brief-id>
   ```
2. If the user asks to hand off to Reelcraft workspace or dry-run/push a draft to Webtrah:
   - Reelcraft: `npm run cf -- export --id=<brief-id> --handoff-reelcraft`
   - Webtrah Draft API: `npm run cf -- export --id=<brief-id> --push-webtrah --dry-run` (then `--push-webtrah` on confirmation)
3. Deliver direct file paths to all exported bundles and the next commands to run in Webtrah or Reelcraft.
