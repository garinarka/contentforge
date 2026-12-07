# ADR-0002: Hub-and-Spoke COPE Canonical ContentBrief Architecture

**Status:** ACCEPTED (Phase 0 Baseline)
**Authority Level:** 4
**Decision Type:** Architecture Decision Record
**Baseline:** Phase 0

---

## 1. Context

Contentforge must support two distinct content destinations with very different formats and audiences:
1. **Webtrah Blog:** Long-form Indonesian SEO/editorial articles about Nusantara genealogy, *Trah* heritage, historical dates, and family archive privacy.
2. **Reelcraft Video:** 25 to 50 second vertical 9:16 animated video scripts (`episode.json`) for affiliate marketing and education across multiple Brand Packs.

In addition, many Webtrah heritage topics should double as educational Reelcraft short videos (1-to-Many Cascade), while affiliate product comparisons may target Reelcraft only.

## 2. Decision Drivers

- Eliminate redundant research across blog and video channels (COPE: Create Once, Publish Everywhere);
- Keep core pipeline orchestration completely decoupled from channel-specific formatting (`NFR-006`, Product Constitution 2.2);
- Maintain a single auditable Source & Claim Ledger across all derived deliverables (`FACT-001`).

## 3. Considered Options

### Option A: Hub-and-Spoke Canonical `ContentBrief` + Modular Channel Projection Adapters
One canonical `ContentBrief` owns topic metadata, keywords, persona, thesis, and verified `ClaimRecord[]`. Independent projection adapters (`webtrah-blog` and `reelcraft-episode`) read the Hub brief and generate strictly typed channel bundles (`1` blog article and/or `1..N` video episodes).

### Option B: Two Separate Pipelines (One Blog Tool + One Video Script Tool)
Independent schemas and commands for Webtrah vs. Reelcraft inside one repo. Simpler per channel, but breaks 1-to-Many repurposing, duplicates claim verification, and fragments editorial memory.

## 4. Decision

Adopt **Option A**: **Hub-and-Spoke COPE Architecture** centered on `ContentBrief` v1.0 with independent `webtrah-blog` and `reelcraft-episode` projection adapters.

## 5. Rationale

Reverse-engineering `AI-Answer/ContentRepurposeSystem` and `Vedant005/Vikara` confirmed that separating canonical research/truth from channel projection unlocks effortless 1-to-Many repurposing without polluting one channel's constraints into the other. A Webtrah heritage pillar article can spawn 1 to 3 educational Reelcraft episodes referencing the exact same verified claims, while a Reelcraft-only affiliate comparison uses the exact same lifecycle, QA gate, and approval engine without needing a Webtrah blog post.

## 6. Consequences

### Positive
- Single editorial calendar, single claim ledger, and single approval audit flow for both products.
- Adding a future third channel (e.g., email newsletter or carousel deck) only requires adding a new projection adapter.

### Negative / Trade-offs
- Requires maintaining clean separation between hub fields (`ContentBrief`) and channel-specific plans (`webtrahPlan`, `reelcraftPlans`).

## 7. Constraints and Guardrails

- Core state machine (`src/state/`) and CLI orchestration must never hardcode Webtrah HTML/Vue templates or Reelcraft Remotion JSX.
- Every cascade child projection must record its parent `briefId` in `cascade_projections` and inherit claim verification status from the parent brief.

## 8. Verification

- Reference sample `2026-12-kekerabatan-nusantara-cascade` exercises 1-to-Many cascade (`webtrah-blog` + `reelcraft-episode`).
- Reference sample `2026-12-tws-200k-affiliate-pack` exercises Reelcraft-only affiliate projection.
- `npm run verify:pipeline` validates both paths end-to-end.
