# Contentforge Task Specifications

This directory holds master implementation task specifications (`BUNDLE-001.md`, `BUNDLE-002.md`, ...) governed by `docs/09-ai/TASK_PROTOCOL.md`.

## Rules

- No engineering code may be written until a master bundle specification exists here and has been explicitly approved by the human (`status: READY`).
- Every bundle must trace to `PLANNED` items in `docs/10-planning/BACKLOG.md` and pass the full 6-stage `npm run verify` pipeline before transitioning to `DONE`.
- Daily content production (briefs, Webtrah articles, Reelcraft episodes under `workspace/briefs/`) does NOT create a `BUNDLE-NNN.md` file; it runs via `.agents/workflows/produce-content.md`.
