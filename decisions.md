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

### D-09: ES modules everywhere, zero dependencies
- Context: PA-03 will load the engine in the browser via <script type="module">; a build step or bundler is out of scope (D-01/D-02).
- Decision: all source and test files are pure ES modules; package.json sets "type": "module"; zero npm dependencies ever; modules stay browser-loadable without a build step.
- Alternatives: CommonJS; bundled single file; npm test tooling.
- Decided-by: planner
- Status: Accepted in PR #2

### D-10: v1 recommendation thresholds
- Context: the advice engine needs fixed, reviewable cutoffs before any playtesting data exists.
- Decision: value bands 0.65/0.45 when no bet faces us (bet 0.75/0.5 of pot, min 2 big blinds, capped at stack); facing a bet, fold below pot odds, call within pot odds + 0.10, raise 3x (min double the current bet) above that; toCall >= stack is an all-in call iff equity >= pot odds. Tuning only via later cards.
- Alternatives: continuous sizing curve; bluff lines (rejected by D-03).
- Decided-by: planner
- Status: Accepted in PR #2

### D-11: equity = win + tie/2 approximation
- Context: multiway tie pots split more than two ways, so counting each tie as half a win is optimistic.
- Decision: v1 uses equity = win + tie/2; acceptable at this scale, revisit only via a later card.
- Alternatives: exact split-pot equity per tie coalition.
- Decided-by: planner
- Status: Accepted in PR #2

### D-12: delivery shape = multi-file static site on Pages
- Context: browsers block ES module imports over file://, so the engine modules must be served over HTTPS.
- Decision: the Pages site is a small multi-file static app (index.html plus src/*.js ES modules served over HTTPS, never file://); this relaxes D-01's "one self-contained page" wording by reference; a single-file offline variant only on explicit human request. No build step, no backend, no framework.
- Alternatives: single inlined file (kept as fallback only).
- Decided-by: planner
- Status: Accepted in PR #2

### D-13: recommendation sizes rounded to whole chips
- Context: chip counts are integers in RDR2; fractional bet sizes are not actionable.
- Decision: bet/raise sizes are Math.round'ed to whole chips, then clamped to [2 * bigBlind (or 2 * toCall for raises), stack]; hitting the stack cap marks allIn.
- Alternatives: floor; keep fractional sizes.
- Decided-by: coding-agent
- Status: Accepted in PR #2

### D-14: draw edge cases and evaluator strictness
- Context: the card left several draw/evaluator edge cases open.
- Decision: ace counts as rank 1 for straight draws (A-2-3-4 is a gutshot, 2-3-4-5 is open-ended); a made straight or made flush suppresses the corresponding draw; overlapping windows are listed per raw 4-of-5 pattern (v1, board-pair interactions out of scope); findDraws accepts a 5-card board and returns [] but throws RangeError for other invalid sizes; bestHand throws RangeError outside 5-7 cards.
- Alternatives: exact overlapping-out counting; silent empty results.
- Decided-by: coding-agent
- Status: Accepted in PR #2

### D-15: UI interaction model
- Context: the page needs one predictable way to enter cards and table state while playing.
- Decision: 7-slot auto-assign (hole first, then board), remove by clicking the slot or the card, assist gated on board sizes {0,3,4,5}, recompute debounced 200ms with 10k iterations and a fresh random seed per compute, New Hand clears cards and pot but keeps preset/opponents/stack.
- Alternatives: explicit slot targeting; instant recompute on every click.
- Decided-by: planner
- Status: Accepted in PR #3

### D-16: Location presets are community-sourced approximations
- Context: real in-game blinds/buy-ins per location are approximations until verified in-game.
- Decision: presets are camp/flatneck/valentine BB 4-5¢, saintdenis BB 10¢, buy-ins $2.50/$5, flagged in the UI as adjustable defaults; pot/toCall/stack are always manual and are the source of truth; preset values may be corrected by a later tuning card after in-game verification.
- Alternatives: hard-code verified values only; omit presets.
- Decided-by: planner
- Status: Accepted in PR #3

### D-17: UI works in integer cents internally
- Context: money strings from the user are decimal dollars, but the engine rounds to whole chips (D-13).
- Decision: the UI works in integer cents internally (pot, toCall, stack, bigBlind, sizes); parseMoney/formatMoney convert at the boundary; display always formats as $X.XX; this makes D-13's whole-chip rounding exact.
- Alternatives: floats throughout; string cents everywhere.
- Decided-by: planner
- Status: Accepted in PR #3

### D-18: default preset and layout specifics
- Context: the card fixed the design tokens but not the initial selection or spacing details.
- Decision: the page opens on the Camp preset with stack initialized to its buy-in; layout uses a single 900px column with 14px page gutters, 52x64px slots, a 13-column picker grid with a suit-glyph gutter column, 8px panel gaps, and the portrait media query tightening listed in styles.css; formatAdvice takes { boardCount, toCall } alongside the assist() result because the street and call size are not part of the engine result.
- Alternatives: Saint Denis default; two-column desktop layout.
- Decided-by: coding-agent
- Status: Accepted in PR #3

### D-19: Real-poker math first; NPC mode deferred
- Context: D-03 tuned recommendations to RDR2 NPC behavior; the human ruled during the PA-03 smoke test that the tool should advise from real poker math first, without NPC assumptions.
- Decision: recommendations come purely from equity, pot odds and the D-10 thresholds (kept as generic v1 values); NPC-behavior notes are removed from the advice. An optional RDR2 NPC mode toggle may be added by a later card.
- Alternatives: keep the NPC-tuned default; add the toggle now.
- Decided-by: planner (human ruling, 2026-12-02)
- Status: Accepted in PR #3

### D-20: RDR2 NPC mode toggle (provisional v1)
- Context: human ruling during PA-03: advice defaults to real poker math; an explicit toggle adds NPC-adapted advice. Community sources agree NPCs call big bets, rarely bluff, and their raises signal strength, but per-NPC variance exists.
- Decision: 'normal' mode = pure math (D-10 values); 'rdr2' mode = bet pot at 0.65 equity, raise 1.5x pot at 0.80 equity, NPC behavior notes in reasons, fold discipline vs NPC raises. Values are provisional v1, tunable by later cards.
- Alternatives: no toggle; per-NPC modeling (out of scope v1).
- Decided-by: planner (human ruling, 2026-12-02)
- Status: Accepted in PR #3

### D-21: Card artwork = Vector Playing Cards (LGPL 3.0)
- Context: human ruling during PA-03: real deck faces wanted; self-made CSS cards replaced by a classic open-source deck.
- Decision: use Vector Playing Cards by Chris Aguilar, LGPL 3.0, unmodified; attribution in the page footer, README and assets/cards/LICENSE-cards.txt. Internal card ids keep 'T' for ten; display and input accept '10'. Panel hover highlight removed (cards/buttons keep hover states).
- Alternatives: Kenney CC0 pack (pixel art, wrong style); keep self-made CSS cards.
- Decided-by: planner (human ruling, 2026-12-02)
- Status: Accepted in PR #3

### D-22: card sizing fills the row
- Context: human feedback at the PA-03 final look: picker cards too small, empty margin at the right of the grid; hand name not prominent enough.
- Decision: picker = suit gutter + 13 equal columns, cards width 100% with aspect-ratio 5/7; slots match picker card size; Advice panel shows 'Your hand: <name>' as a Rye headline. Portrait query adjusted accordingly.
- Alternatives: fixed larger cards (breaks at other widths).
- Decided-by: planner (human ruling, 2026-12-02)
- Status: Accepted in PR #3

### D-24: Advice panel is action-first; slot guidance + chips
- Context: human ruling at final look (manager design review): at a real table the recommendation must be the first thing the eye finds; card entry and street info should be glanceable.
- Decision: Advice panel order = action badge+size, then hand name, draws, big gold equity %, W/T/L CSS bar, pot odds, reason text; next empty slot gets a soft gold pulse; street labels render as gold chips; prefers-reduced-motion disables the pulse.
- Alternatives: keep information-first order; add pot quick-buttons and panel textures (deferred to PA-04 era).
- Decided-by: planner (human ruling, 2026-12-02)
- Status: Accepted in PR #3

### D-23: suit gutter removed from the picker
- Context: the suit glyph row labels predate the real deck faces; with real card art every card shows its own suit, so the left gutter symbols are redundant (human feedback at final look).
- Decision: picker grid is 13 equal columns with no label gutter; suit-label markup and styles removed.
- Alternatives: keep smaller or dimmer labels.
- Decided-by: planner (human ruling, 2026-12-02)
- Status: Accepted in PR #3

### D-25: hand slots enlarged to 76px (amends D-22's 56px)
- Context: human feedback at PA-03 final look.
- Decision: hand slots enlarged to 76px (amends D-22's 56px).
- Alternatives: keep 56px slots.
- Decided-by: planner
- Status: Accepted in PR #4

### D-26: session log v1 — local-only
- Context: the human wants a per-hand record of advice vs outcome with a running session net, without any cloud component.
- Decision: session log v1 — local-only (localStorage key 'rdr2-poker-log-v1'), entry = ts/location/opponents/mode/cards/street/advice/outcome/net, log-then-auto-new-hand flow, copy export, clear behind a confirm; no cloud, no personal data.
- Alternatives: cloud sync; file download export.
- Decided-by: planner
- Status: Accepted in PR #4

### D-27: quick pot buttons +BB and +½ Pot
- Context: pot entry at a real table is the most frequent fiddly input.
- Decision: quick pot buttons +BB and +½ Pot (additive to the pot; +½ Pot disabled at pot 0).
- Alternatives: preset pot stepper; no quick buttons.
- Decided-by: planner
- Status: Accepted in PR #4

### D-28: session log panel layout and list styling
- Context: the card specified the panel contents but not the arrangement or row styling.
- Decision: Log Hand button and session net line share a top row; the inline form is a bordered strip with segmented outcome buttons, money input, Save and Cancel; entries render newest-first as EB Garamond rows with hairline #33241a separators inside a 260px scroll area; the net line uses Rye with gold #c9a227 when >= 0 and red #a31621 when < 0; the copy fallback is a readonly textarea revealed only on clipboard failure; singular '1 hand' in the net line.
- Alternatives: oldest-first list; net line in body font.
- Decided-by: coding-agent
- Status: Accepted in PR #4

### D-29: log line and export formatting details
- Context: the card fixed the export shape but not sign handling, case, or pluralization details.
- Decision: money in log lines and the export header is sign-prefixed ('+$1.80' / '-$1.20', '+-symmetric around zero); street, action and outcome render uppercase in lines; hole cards render via cardLabel joined with a single space; a shared formatEntryLine renders both the on-page rows and the export lines so they can never diverge.
- Alternatives: reuse formatMoney without explicit '+'; separate row/export formatters.
- Decided-by: coding-agent
- Status: Accepted in PR #4

### D-30: chip tracker replaces the manual log (supersedes D-26 by reference)
- Context: human ruling from the PA-04 branch smoke: manual log forms are tedious mid-hand; clicking an action should move chips and the session net should derive itself from stack changes.
- Decision: chip tracker replaces the manual log (supersedes D-26 by reference — do NOT edit D-26); storage key rdr2-poker-tracker-v1; auto mini history; net = stack − session start.
- Alternatives: keep the manual log alongside the tracker.
- Decided-by: planner (human ruling)
- Status: Accepted in PR #4

### D-31: fold margin — fold to bets unless equity ≥ pot odds + 5%
- Context: manager simulation (16k hands, 2026-12-02): folding to bets unless equity clears pot odds by 5% reduced losses in both modes. Range-based equity modeling is a v2 idea, not built here.
- Decision: fold threshold when facing a bet changes from equity < p to equity < p + 0.05 at both call sites (regular and all-in); call/raise bands unchanged.
- Alternatives: keep equity < p; larger margin.
- Decided-by: planner
- Status: Accepted in PR #4

### D-32: hole slots visually marked; slots 88px (amends D-25)
- Context: human feedback: the two hole slots must be visually distinct from the five community slots.
- Decision: hole slots marked (gold frame + 14px gap before board slots); slots 88px (amends D-25).
- Alternatives: color-only distinction; keep 76px.
- Decided-by: planner
- Status: Accepted in PR #4

### D-33: quick pot buttons +BB and +SB+BB; +½ Pot removed (amends D-27)
- Context: pot entry stays manual for opponents' chips; the quick buttons should mirror common preflop pot sizes.
- Decision: quick pot buttons +BB and +SB+BB; +½ Pot removed (amends D-27). +SB+BB adds Math.round(bigBlind * 1.5), +BB adds bigBlind.
- Alternatives: keep +½ Pot; pot-only stepper.
- Decided-by: planner
- Status: Accepted in PR #4

### D-34: PA-05 wiring and formatting details
- Context: the card specified behavior but not several small implementation details.
- Decision: the Your Move and resolution rows live inside the Advice panel under the advice body; the single 'Folded / Lost' resolution button records 'lost' (the Your Move Fold button records 'folded'); a fresh or invalid stored tracker anchors a new session at the current stack on load; the board-slot gap is implemented as .slot[data-kind='board'][data-index='0'] because the card's :first-of-type selector would match the first hole slot instead; history lines use single spaces per the '#4 WON +$1.20' example, with ' · ' reserved for the net line; history list max-height 200px.
- Alternatives: separate panel for the move row; two separate resolution buttons.
- Decided-by: coding-agent
- Status: Accepted in PR #4

### D-35: card faces displayed rotated 180°
- Context: the human found at the live table (Firefox) that card faces render upside down; manager geometric analysis confirms every face SVG in assets/cards/ carries a negative-Y flip matrix from the mirror's re-export of the Aguilar deck. The original deck renders upright.
- Decision: card faces displayed rotated 180°: fixed at display level (CSS rotate on card imgs in picker and slots) so the LGPL artwork files remain byte-identical and unmodified. back.svg stays as-is (CSS background, own artwork).
- Alternatives: re-export or edit the SVG files (rejected: LGPL files stay untouched).
- Decided-by: planner (human ruling)
- Status: Accepted in PR #4

### D-36: quick-money buttons v2 (amends D-33)
- Context: the common live-game case is owing exactly the small or big blind; the pot line only needs the preflop-size button.
- Decision: quick-money buttons v2 (amends D-33): To Call line gains SB/BB SET buttons (SB = round(bigBlind/2), BB = bigBlind of the current preset; they set, not add, the To Call field); pot line keeps only '+SB+BB'.
- Alternatives: keep +BB on the pot line; additive SB/BB buttons.
- Decided-by: planner (human ruling)
- Status: Accepted in PR #4

### D-37: river raise-guard
- Context: external audit (95k hands, 2026-12-03) found river
  raises at 0.3-0.5 equity lose −255¢/decision; recommend() raised
  on pot odds alone with no river floor.
- Decision: recommend() requires street; on the river, raises
  need equity ≥ 0.65, otherwise the engine calls. D-31 fold margin
  confirmed by the same audit, unchanged.
- Alternatives: floor 0.55 (riskier vs value), no guard (audit spew).
- Decided-by: planner (human ruling, 2026-12-03)
- Status: Proposed in PR #5
