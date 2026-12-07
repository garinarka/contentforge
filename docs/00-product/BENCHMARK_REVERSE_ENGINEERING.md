# Benchmark Reverse Engineering & Architectural Synthesis

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 2

---

## 1. Purpose

Before locking Contentforge's architecture, six active open-source content automation, SEO pipeline, repurposing, and content-ops repositories were researched and reverse-engineered. This document records what was extracted from each benchmark, what was deliberately rejected to respect Webtrah and Reelcraft governance, and how the synthesis maps directly onto Contentforge.

---

## 2. Benchmark Reverse-Engineering Matrix

### 2.1 `clawnify/OpenSEO` (Open-Source AI SEO Content Engine)
- **Observed Architecture:** Topic cluster planner, SERP competitor grounding via pluggable connection layer (with fallback when SERP APIs are unconfigured), OpenRouter LLM generation, lightweight SQLite storage (`D1`), and direct WordPress REST API publishing.
- **Patterns Adopted in Contentforge:**
  - **Topic Cluster & Cannibalization Awareness:** Organizing blog articles into pillar + supporting clusters rather than isolated one-off posts.
  - **Graceful Zero-API Fallback:** Research and SEO planning continue seamlessly even when paid SERP APIs are absent.
  - **Local-First SQLite Schema:** Relational tracking of clusters, keywords, drafts, and publish states without heavy database ops.
- **Patterns Rejected / Adapted:**
  - Rejected WordPress coupling and Cloudflare Workers edge runtime; adapted to **Laravel Webtrah Markdown/JSON + Draft-Only REST API** running locally on Node.js.

### 2.2 `GalMoussan/Content-factory` (Multi-Agent Autonomous Content Factory + Remotion)
- **Observed Architecture:** Five specialized sequential stages (`TrendScout -> ResearchCrawler -> ContentProducer -> QualityController -> Publisher`) coordinated with SQLite state/queue persistence and programmatic Remotion video assembly.
- **Patterns Adopted in Contentforge:**
  - **Deterministic 5-Stage Pipeline:** Explicit stage boundaries (`Intake -> Research -> Project -> QualityGate -> Approve/Export`) with resumable SQLite checkpoints.
  - **Dedicated Quality Controller Gate:** Treating quality assurance as an independent, machine-scored pipeline stage before publishing/export.
  - **Remotion Downstream Compatibility:** Producing structured JSON contracts engineered specifically for programmatic Remotion rendering (Reelcraft).
- **Patterns Rejected / Adapted:**
  - Rejected fully autonomous cron-to-publish execution; inserted a **non-bypassable Human Approval Gate** (`ADR-0005`) to protect factual accuracy and affiliate account compliance.

### 2.3 `AI-Answer/ContentRepurposeSystem` (Multi-Channel Content Cascade & Coding-Agent Toolkit)
- **Observed Architecture:** Takes a single core source asset and cascades it into multiple platform-native deliverables (SEO blog post, social threads, short-form video scripts/outlines, carousels) using modular prompt skills inside coding-agent environments.
- **Patterns Adopted in Contentforge:**
  - **COPE (Create Once, Publish Everywhere) 1-to-Many Cascade:** One verified `ContentBrief` projects cleanly into a Webtrah Blog Article, one or more Reelcraft Episodes, and multi-platform social post captions.
  - **First-Class Coding-Agent Workflow:** Designed natively for Agent-Driven production (`.agents/workflows/produce-content.md`) at zero additional LLM API cost.
- **Patterns Rejected / Adapted:**
  - Rejected loose, unvalidated prompt-only scripts; enforced **strict Zod v4 canonical contracts** (`ADR-0003`) and deterministic schema validation on every output.

### 2.4 `enveryurtsever/envoraicms` (AI-Native CMS & SEO Automation)
- **Observed Architecture:** Multi-provider BYOK LLM pipelines (Gemini, Anthropic Claude, OpenAI), automated Schema.org JSON-LD generation, structured SEO metadata, and search indexing readiness.
- **Patterns Adopted in Contentforge:**
  - **Automated Structured SEO Artifacts:** Generating validated Schema.org JSON-LD (`Article`, `FAQPage`, `BreadcrumbList`), canonical path metadata, and OG fields alongside every Webtrah Markdown draft.
  - **Provider-Agnostic BYOK LLM Abstraction:** Supporting Gemini, OpenAI, Anthropic, and OpenRouter behind a single `LlmProviderAdapter` interface (`ADR-0004`).
- **Patterns Rejected / Adapted:**
  - Rejected building a separate Next.js/PostgreSQL CMS; Webtrah already owns its Laravel 13 + Inertia/Vue 3 + Filament v5 application and database.

### 2.5 `Vedant005/Vikara` (End-to-End Content Repurposing Pipeline)
- **Observed Architecture:** Strict modular separation between ingestion, semantic transformation (state-graph pipeline), and downstream channel projection (long-form to short-form).
- **Patterns Adopted in Contentforge:**
  - **3-Layer Separation (Ingestion -> Canonical Hub -> Channel Projection):** Decoupling research ingestion from canonical brief truth and from channel formatting adapters (`ADR-0002`).
  - **Idempotent Checkpointed Runs:** Every stage records execution metadata and can be re-run without corrupting previously approved records.
- **Patterns Rejected / Adapted:**
  - Rejected heavy distributed infrastructure (FastAPI + PostgreSQL + Redis Pub/Sub + ARQ workers) for MVP; replaced with single-process TypeScript CLI + SQLite WAL (`ADR-0001`).

### 2.6 `gitroomhq/postiz-app` (Open-Source Agentic Content Ops & Scheduling Hub)
- **Observed Architecture:** Editorial calendar, content lifecycle state management, multi-channel payload modeling, and MCP-ready interface for AI agent queries.
- **Patterns Adopted in Contentforge:**
  - **Structured Content Lifecycle & Calendar:** Clear status transitions (`IDEA` through `PUBLISHED`), scheduled target dates, and audit trail of approvals/exports.
  - **Agent-Queryable JSON CLI Surface:** Every CLI read command supports `--json` so agents (and a future V1 MCP server) can inspect backlog, clusters, and QA reports programmatically.
- **Patterns Rejected / Adapted:**
  - Rejected NestJS + Temporal + automated social-media posting integrations; Reelcraft's Product Constitution strictly forbids risky social auto-posting bots.

---

## 3. Architectural Synthesis for Webtrah + Reelcraft

| Capability | Benchmark Inspiration | Contentforge Tailoring |
| :--- | :--- | :--- |
| **State & Calendar** | OpenSEO + Postiz | Local Node.js `node:sqlite` (WAL) storing clusters, briefs, claims, calendar, QA logs, and approvals |
| **Pipeline Stages** | Content-factory + Vikara | Deterministic 5-stage pipeline (`Intake -> Research -> Project -> QualityGate -> Approve/Export`) |
| **1-to-Many Cascade** | ContentRepurposeSystem | 1 Canonical `ContentBrief` -> Webtrah Blog Package + 1..N Reelcraft Episode Packages |
| **Webtrah Blog Output** | OpenSEO + Envor AI CMS | Markdown + Frontmatter + JSON-LD + verified Webtrah internal links + Draft-Only HTTP Push |
| **Reelcraft Video Output** | Content-factory | Exact `EpisodeSchema` v1.0 parity (`zod@4.6.7`) + VO script + social captions + safe `content/episodes/` handoff |
| **AI Execution** | ContentRepurposeSystem + Envor | Hybrid: Agent-Driven (Rp 0) primary workflow + pluggable BYOK LLM adapters (`gemini`, `openai`, `anthropic`, `openrouter`) |
| **Governance & Safety** | Webtrah & Reelcraft Constitutions | Mandatory Human Approval Gate, Fact Ledger (`verified` check), Zero Em Dashes, Anti-Slop Linter, Zero Auto-Publish |
