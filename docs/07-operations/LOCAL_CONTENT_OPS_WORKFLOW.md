# Local Content Operations Workflow

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## 1. Purpose

This document defines the day-to-day operational workflow for running Contentforge locally to produce Webtrah blog articles and Reelcraft short-form videos reliably at Rp 0 recurring infrastructure cost.

---

## 2. Dual Operating Modes

Contentforge cleanly separates **Engineering Work** from **Daily Content Production**:

1. **Engineering Mode (`.agents/workflows/full-chat-workflow.md`):** Modifying `src/`, schemas, SQLite migrations, quality rules, adapters, or CLI commands. Requires a `READY` task specification in `docs/10-planning/tasks/BUNDLE-NNN.md` and full `npm run verify`.
2. **Producer Mode (`.agents/workflows/produce-content.md`):** Turning raw ideas, keyword opportunities, Webtrah feature themes, or affiliate product notes into QA-checked Webtrah blog bundles and Reelcraft episode packages without touching `src/` engine code.

---

## 3. Daily End-to-End Content Production Sequence

### Step 1: Initialize & Check Cluster Memory
```bash
npm run cf -- init
npm run cf -- cluster:list
npm run cf -- cluster:check --keyword="istilah kekerabatan jawa"
```
Verify no duplicate slug or cannibalizing keyword already exists in the local SQLite ledger.

### Step 2: Create Canonical Brief (`brief.json`)
```bash
npm run cf -- brief:new \
  --id=2026-12-kekerabatan-nusantara \
  --cluster=webtrah-kekerabatan-nusantara \
  --intent=heritage-education \
  --targets=webtrah-blog,reelcraft-episode \
  --keyword="istilah kekerabatan jawa buyut canggah wareng"
```
Populate `notes.md` (optional brain-dump or product specs) and record factual claims in `brief.json` with explicit `sourceRef` citations.

### Step 3: Project Channel Drafts (Hybrid AI)
- **Option A: Agent-Driven Mode (Default, Rp 0):**
  Generate the context packet via `npm run cf -- packet --id=2026-12-kekerabatan-nusantara`, then let the AI agent draft `projections/webtrah-article.json` and `projections/reelcraft/<episode-id>.json` inside the session.
- **Option B: BYOK LLM Mode (Optional `.env`):**
  ```bash
  npm run cf -- project --id=2026-12-kekerabatan-nusantara --mode=llm --provider=gemini
  ```

### Step 4: Verify Claims & Run Deterministic Quality Gate
Human verifies any `verified: false` historical or product claims (against Webtrah docs, statutory text, or official Shopee/Tokopedia PDP), updates `verified: true`, and runs:
```bash
npm run cf -- qa --id=2026-12-kekerabatan-nusantara
```
Resolve any hard blockers or low-score warnings until status advances to `QA_PASSED`.

### Step 5: Human Approval Gate
Inspect the drafted article/episode and QA summary, then explicitly approve:
```bash
npm run cf -- approve --id=2026-12-kekerabatan-nusantara --reviewer=garin --notes="Fakta kekerabatan dan link internal sudah dicek"
```

### Step 6: Export & Safe Downstream Handoff
```bash
# Always export local bundles first (out/webtrah/... and out/reelcraft/...)
npm run cf -- export --id=2026-12-kekerabatan-nusantara

# Optional: Copy validated episode.json + scripts into Reelcraft workspace
npm run cf -- export --id=2026-12-kekerabatan-nusantara --handoff-reelcraft

# Optional: Dry-run or push Draft-Only article to Webtrah Laravel API (once Webtrah blog endpoint is live)
npm run cf -- export --id=2026-12-kekerabatan-nusantara --push-webtrah --dry-run
npm run cf -- export --id=2026-12-kekerabatan-nusantara --push-webtrah
```

### Step 7: Final Production & External Publish Tracking
- **In Webtrah:** Review the draft inside Filament / Webtrah admin, attach hero artwork, and publish manually.
- **In Reelcraft:** Record human voiceover (`assets/vo.mp3`) or run `npm run tts`, preview with `npm run studio`, render clean MP4 via `npm run render -- <episode-id>`, and upload manually to TikTok / Reels / Shorts / Shopee Video using the generated `social-captions.md` and `handoff-manifest.json` compliance checklist.
- **Track Live Status in Contentforge:**
  ```bash
  npm run cf -- mark-published --id=2026-12-kekerabatan-nusantara --url="https://webtrah.id/blog/istilah-kekerabatan-jawa-buyut-canggah-wareng"
  ```

---

## 4. Local Environment Variables (`.env.example` Reference)

```ini
# Local SQLite database path (default: ./workspace/contentforge.sqlite)
CONTENTFORGE_DB_PATH=./workspace/contentforge.sqlite

# Optional sibling Reelcraft repository path for --handoff-reelcraft
REELCRAFT_ROOT=/home/garin/projects/reelcraft

# Optional Webtrah Blog Draft-Only Ingestion API (future Webtrah blog module)
WEBTRAH_BLOG_API_URL=
WEBTRAH_BLOG_API_TOKEN=

# Optional BYOK LLM Provider (only needed for --mode=llm; not needed for Agent-Driven mode)
CONTENTFORGE_LLM_PROVIDER=
GEMINI_API_KEY=
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
OPENROUTER_API_KEY=
```
