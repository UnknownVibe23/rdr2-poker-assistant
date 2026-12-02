# AGENTS.md — hard rules for AI agents working in this repo

## Git and PR model
- One branch per card: `task/<card-id>` (e.g. `task/pa-01`). One PR per card.
- NEVER commit to or push `main`. Zero exceptions. The human is the only
  merge authority.
- Small, conventional commits, each message prefixed with the card id
  (`PA-01: ...`).
- The first commit of every card after the bootstrap is housekeeping:
  flip the previous card's "Proposed in PR #N" decisions.md entries to
  "Accepted in PR #N". (Bootstrap cards have no flips.)
- PR body must have four sections: (1) What was implemented — one
  sentence per file. (2) Deviations and why. (3) New decisions.md entries.
  (4) Open questions for the human.

## Scope discipline
- Implement exactly the task card. No drive-by refactors, no new
  dependencies unless the card specifies them, no extra files.
- Anything ambiguous in the card: STOP and ask via the PR's open
  questions. Never guess.
- Planner-authored artifacts are VERBATIM: objections go into open
  questions, not silent edits.

## Test policy
- Every change ships tests. Tests run offline: no network, no real APIs,
  no secrets in logs, temp dirs only.
- Test runner: Node's built-in `node --test`. Zero npm dependencies.
- CI must be green on the branch before the session ends.

## Docs duties
- Update `PROJECT.md` Status at the end of the task.
- Append every choice the card did not specify to `decisions.md`:

  ### D-<n>: <title>
  - Context: ...
  - Decision: ...
  - Alternatives: ...
  - Decided-by: planner | coding-agent
  - Status: Proposed in PR #<n>  (flipped to Accepted by the NEXT card's
    housekeeping commit)
- Never edit or delete old decisions.md entries.
