# PROJECT — RDR2 Poker Assistant

Interactive poker odds assistant for Red Dead Redemption 2's Texas
Hold'em minigame: clickable card input, Monte Carlo win odds, pot odds,
math-driven fold/check/call/raise advice, session log. Single static
HTML/CSS/JS file deployed on GitHub Pages, used on a portrait second
monitor while playing.

## Phases
- P1 — Pipeline bootstrap (card PA-01): repo trinity + CI. Done-when:
  CI green on main.
- P2 — Engine (PA-02): hand evaluator + Monte Carlo + pot odds +
  NPC-tuned decision logic, pure JS modules + full offline test suite.
- P3 — UI (PA-03): 52-card picker, street flow with carry-over, table
  inputs (opponents, pot, bet, location blind presets), results panel,
  RDR2 styling, portrait-monitor layout. Milestone: usable at a real
  table. Human enables GitHub Pages here (Settings, branch main).
- P4 — Session log (PA-04): hand outcomes, evening total, localStorage.

## Status
- 2026-12-02: PA-01 complete (PR #1).
- 2026-12-02: PA-02 complete (PR #2).
- 2026-12-02: PA-03 complete (PR #3).
- 2026-12-02: PA-04 complete (PR #4).
- 2026-12-02: PA-05 complete (PR #4).
- 2026-12-03: PA-06 complete (PR #5).
