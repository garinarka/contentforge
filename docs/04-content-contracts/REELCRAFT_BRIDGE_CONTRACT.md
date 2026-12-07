# Reelcraft Bridge & Episode Parity Contract (v1.0)

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## 1. Purpose

This specification defines the exact data parity contract and safe filesystem handoff protocol between **Contentforge** and **Reelcraft** (`/home/garin/projects/reelcraft`, `v0.3.0`). Every `episode.json` produced by Contentforge must validate against Reelcraft's `EpisodeSchema` v1.0 without manual repair.

---

## 2. Exported Bundle Layout (`out/reelcraft/<episode-id>/`)

```text
out/reelcraft/2026-12-urutan-buyut-canggah-wareng/
├── episode.json            # 100% parity with Reelcraft EpisodeSchema v1.0
├── voiceover-script.md     # Natural spoken Indonesian script with scene beat timestamps
├── social-captions.md      # Platform-ready copy (TikTok, IG Reels, YT Shorts, Shopee Video)
└── handoff-manifest.json   # Compliance summary, shopeeAiToggleRequired, Reelcraft CLI next steps
```

---

## 3. Exact Reelcraft `EpisodeSchema` v1.0 Parity Matrix

Contentforge mirrors the exact constraints from `/home/garin/projects/reelcraft/src/schema/episode.schema.ts` (Zod `4.6.7`):

| Field | Exact Constraint |
| :--- | :--- |
| `schemaVersion` | Literal `"1.0"` |
| `id` | Lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) |
| `brandId` | Valid registered Reelcraft Brand Pack (`editorial-paper`, `studio-slate`, extensible via config registry) |
| `archetype` | `'explainer-hook' \| 'vs-comparison' \| 'spec-breakdown'` |
| `visualStyle` | `'neo-window' \| 'clean-showcase' \| 'punchy-kinetic'` (default `'neo-window'`) |
| `canvas` | `{ width: 1080, height: 1920, fps: 30 \| 60 }` |
| `provenance.voiceoverSource` | `'human' \| 'tts' \| 'hybrid'` |
| `provenance.ttsProvider` | Non-empty string REQUIRED whenever `voiceoverSource !== 'human'`; otherwise `null` |
| `provenance.visualSource` | `'code-motion' \| 'hybrid-real-footage' \| 'ai-assisted'` |
| `provenance.productClaimsVerified` | Boolean (MUST be `true` to pass QA when `affiliateOffer.ctaType !== 'none'`) |
| `hook` | `durationSec`: `1.5..4.0`; `kicker`: `1..48` chars; `headline`: `1..65` chars; `highlightWord?`: `1..32` chars; `sfxOnEnter`: `'whoosh'\|'pop'\|'tick'\|'riser'\|'none'` |
| `scenes` | `1..8` scenes; unique kebab-case `id`; `durationSec`: `1.5..12.0`; `cameraMove`: `'push-in'\|'pan-left'\|'pan-right'\|'pull-back'\|'steady-drift'` |
| **Archetype -> Allowed Scene Kinds** | `explainer-hook`: `concept-beat`, `stat-callout`, `bridge-solution`<br>`vs-comparison`: `comparison-row`, `verdict-split`<br>`spec-breakdown`: `feature-spotlight`, `pros-cons` |
| **Total Planned Duration** | `hook.durationSec + sum(scenes.durationSec) + affiliateOffer.ctaDurationSec` MUST be `10.0..90.0` seconds |
| `audio` | `voiceoverFile`: nullable string (default `null` until human records `assets/vo.mp3` or runs Reelcraft `npm run tts`); `bgmDuckedVolume <= bgmVolume` |
| `captions` | Inline cues (or file ref); each cue `text <= 42` chars, `endSec > startSec`, monotonic (`cues[i].startSec >= cues[i-1].endSec - 0.05`) |
| `affiliateOffer` | `funnelStage`: `'tofu-education'\|'mofu-comparison'\|'bofu-recommendation'`; `ctaType`: `'link-bio'\|'keranjang-kuning'\|'comment-keyword'\|'showcase'\|'none'`; `ctaDurationSec`: `2.0..6.0`; `ctaHeadline <= 65` chars; `disclosureText <= 40` chars |
| **Copy Hygiene** | Zero em dashes (`\u2014`) across the entire recursive JSON tree |

### Audio Asset Placeholder Rule (Pre-Recording Safety)
Because Contentforge creates scripts and contracts *before* the user records human voiceover in Reelcraft, exported `episode.json` files set `"audio": { "voiceoverFile": null, "bgmFile": null, ... }` by default (which is valid in Reelcraft's `AudioPlanSchema` and passes Reelcraft's `validate:episode` asset check immediately without missing-file errors!), while `handoff-manifest.json` lists the exact next steps in Reelcraft:
1. Record human VO to `content/episodes/<episode-id>/assets/vo.mp3` (or run `npm run tts -- <episode-id> --provider=edge-tts`).
2. Update `audio.voiceoverFile` (or let `tts` / `captions:sync` wire it).
3. Run `npm run validate:episode -- <episode-id>` and `npm run render -- <episode-id>`.

---

## 4. `handoff-manifest.json` Specification

```json
{
  "schemaVersion": "1.0",
  "briefId": "2026-12-kekerabatan-nusantara",
  "episodeId": "2026-12-urutan-buyut-canggah-wareng",
  "brandId": "editorial-paper",
  "archetype": "explainer-hook",
  "visualStyle": "neo-window",
  "plannedDurationSec": 34.5,
  "compliance": {
    "voiceoverSource": "human",
    "visualSource": "code-motion",
    "shopeeAiToggleRequired": false,
    "productClaimsVerified": true,
    "affiliateDisclosureRequired": false
  },
  "approval": {
    "approvalId": "appr-...",
    "reviewer": "garin",
    "decidedAt": "2026-12-07T14:00:00Z"
  },
  "nextReelcraftCommands": [
    "npm run validate:episode -- 2026-12-urutan-buyut-canggah-wareng",
    "npm run studio",
    "npm run render -- 2026-12-urutan-buyut-canggah-wareng"
  ]
}
```

---

## 5. Safe Reelcraft Workspace Handoff Protocol

When invoked with `cf export --id=<brief-id> --handoff-reelcraft`:
1. Resolve `REELCRAFT_ROOT` from `.env` (fail cleanly if unset or directory missing).
2. Compute target directory `<REELCRAFT_ROOT>/content/episodes/<episode-id>/` and verify canonical path containment inside `<REELCRAFT_ROOT>/content/episodes/` (blocking `..` traversal or symlink escapes, `NFR-005`).
3. If the destination folder already exists and `--force` is NOT set, abort cleanly without modifying any existing Reelcraft episode files.
4. Write `episode.json`, `voiceover-script.md`, `social-captions.md`, `handoff-manifest.json`, and ensure an empty `assets/` folder exists.
5. Record the handoff in Contentforge's SQLite `exports` table.
