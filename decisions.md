# decisions.md — append-only decision log

### D-01: No framework, no build step
- Context: single-file tool hosted on GitHub Pages, matching the style
  of the other RDR2 tools.
- Decision: vanilla HTML/CSS/JS, one self-contained page, no bundler,
  no framework, no backend ever.
- Alternatives: React app; build pipeline with components.
- Decided-by: planner
- Status: Accepted at bootstrap (pre-repo planner ruling, 2026-12-02)

### D-02: Zero npm dependencies; tests via node --test
- Context: engine is pure JS; heavy toolchains accrue Dependabot noise.
- Decision: Node's built-in test runner only; CI needs no npm install.
- Alternatives: vitest/jest toolchain.
- Decided-by: planner
- Status: Accepted at bootstrap (pre-repo planner ruling, 2026-12-02)

### D-03: Recommendation engine tuned to RDR2 NPC behavior, single mode
- Context: RDR2 NPCs almost always call and essentially never bluff.
- Decision: no bluff recommendations; aggressive value betting with
  strong hands; tight folds; the math (equity, pot odds, outs) is
  always shown alongside the recommendation.
- Alternatives: neutral mode; switchable modes.
- Decided-by: planner (human's pick, 2026-12-02)
- Status: Accepted at bootstrap (pre-repo planner ruling, 2026-12-02)

### D-04: Side pots simplified to effective-stack logic
- Context: exact multi-way side-pot math is complex and rare in play.
- Decision: v1 uses effective stack for all-in equity; full side-pot
  math out of scope.
- Alternatives: full side-pot implementation.
- Decided-by: planner
- Status: Accepted at bootstrap (pre-repo planner ruling, 2026-12-02)

### D-05: No license for now
- Context: personal tool; the repo contains no personal data.
- Decision: no LICENSE file; MIT may be added later via a card.
- Alternatives: MIT now.
- Decided-by: planner (human agreed, 2026-12-02)
- Status: Accepted at bootstrap (pre-repo planner ruling, 2026-12-02)

### D-06: GitHub Pages served from branch main (root), no deploy workflow
- Context: static single-file site; Actions artifact deploys hit a known
  artifact-visibility bug on a previous project.
- Decision: Pages "Deploy from a branch" (main / root), configured by
  the human in repo Settings at phase P3; no deploy workflow file.
- Alternatives: Actions-based Pages deployment.
- Decided-by: planner
- Status: Accepted at bootstrap (pre-repo planner ruling, 2026-12-02)

### D-07: CI invokes bare `node --test` (default discovery)
- Context: `node --test tests/` fails with MODULE_NOT_FOUND on Node
  v22.23.5, both locally and on the GitHub runner.
- Decision: run bare `node --test`; Node's default discovery finds
  *.test.js files recursively.
- Alternatives: `node --test tests/*.test.js` (shell-glob dependent).
- Decided-by: planner
- Status: Accepted in PR #1

### D-08: No personal names in repo content
- Context: the repo is public; the human's real name must stay out
  of files, commits, and PRs.
- Decision: refer to "the human"/"the user" everywhere in repo
  content. Pre-existing mentions were scrubbed by planner ruling.
- Alternatives: pseudonym or real name in docs.
- Decided-by: planner
- Status: Accepted in PR #1
