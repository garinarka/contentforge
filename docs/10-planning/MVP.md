# Contentforge MVP Definition (`v0.1.0`)

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## 1. MVP Goal

Deliver a fully verified, local-first TypeScript + SQLite + Zod v4 content operations engine (`v0.1.0`) capable of turning a single verified Indonesian topic or product brief into:
1. A publish-ready **Webtrah Blog Article Package** (`article.md`, `article.json`, `seo-schema.json`, `internal-links.json`, plus optional Draft-Only HTTP Push), AND/OR
2. One or more compliance-checked **Reelcraft Episode Packages** (`episode.json` v1.0 passing Reelcraft validation, `voiceover-script.md`, `social-captions.md`, `handoff-manifest.json`, plus safe `<REELCRAFT_ROOT>/content/episodes/` handoff),
all governed by deterministic quality/anti-slop/cannibalization checks, hybrid AI support (Agent-Driven + BYOK LLM adapters), and a mandatory Human Approval Gate.

---

## 2. MVP Release Gate Checklist

`v0.1.0` is declared complete only when ALL of the following are true:

1. **Foundation & State (`BUNDLE-001`):** Git repo initialized, strict TypeScript/ESLint/Vitest configured, `node:sqlite` WAL migrations running cleanly, canonical Zod v4 contracts (`ContentBrief`, `WebtrahArticle`, `ReelcraftEpisode` v1.0 parity, `QualityReport`) unit-tested.
2. **Quality Gate & Adapters (`BUNDLE-002`):** Lifecycle state machine, cannibalization checker, deterministic Quality Gate (`QA-BLK-001`..`QA-BLK-010` + anti-slop/SEO scorer), Webtrah Bundle + Draft-Only Push client, and Reelcraft Bundle + safe workspace handoff verified with unit/integration tests.
3. **Hybrid AI, CLI, Reference Samples & Producer Mode (`BUNDLE-003`):** Context packet builder, pluggable BYOK LLM adapters (`gemini`, `openai`, `anthropic`, `openrouter`) with secret redaction, unified `cf` CLI (`init`, `cluster:*`, `brief:*`, `packet`, `project`, `qa`, `approve`, `reject`, `export`, `mark-published`, `status`, `calendar`), 2 Indonesian reference sample packs (Webtrah+Reelcraft heritage cascade + Reelcraft affiliate comparison), end-to-end `verify:pipeline` passing, and Producer Mode (`.agents/workflows/produce-content.md`) live.
4. **Full CI-Parity Verification:** One fresh, uninterrupted run of 6-stage `npm run verify` exits `0` with zero em dashes and clean `git diff --check`.
