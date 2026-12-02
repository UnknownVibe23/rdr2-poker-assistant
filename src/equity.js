import { makeDeck } from './cards.js';
import { mulberry32, shuffled } from './rng.js';
import { bestHand, compareHands } from './hand-eval.js';

export function simulateEquity({ hole, board, opponents, iterations = 20000, seed = 42 }) {
  if (!Array.isArray(hole) || hole.length !== 2) {
    throw new RangeError('hole must contain exactly 2 cards');
  }
  if (!Array.isArray(board) || ![0, 3, 4, 5].includes(board.length)) {
    throw new RangeError('board must contain 0, 3, 4 or 5 cards');
  }
  if (!Number.isInteger(opponents) || opponents < 1 || opponents > 4) {
    throw new RangeError('opponents must be an integer from 1 to 4');
  }
  if (!Number.isInteger(iterations) || iterations < 1) {
    throw new RangeError('iterations must be a positive integer');
  }

  const usedIds = new Set([...hole, ...board].map((c) => c.id));
  const deck = makeDeck().filter((c) => !usedIds.has(c.id));
  const rng = mulberry32(seed);

  let win = 0;
  let tie = 0;
  let lose = 0;

  for (let i = 0; i < iterations; i++) {
    const dealt = shuffled(deck, rng);
    const fullBoard = [...board, ...dealt.slice(0, 5 - board.length)];
    const hero = bestHand([...hole, ...fullBoard]);

    let bestCmp = 1;
    for (let o = 0; o < opponents; o++) {
      const oppCards = dealt.slice(5 - board.length + 2 * o, 5 - board.length + 2 * o + 2);
      const cmp = compareHands(hero, bestHand([...oppCards, ...fullBoard]));
      if (cmp < 0) { bestCmp = -1; break; }
      if (cmp === 0 && bestCmp > 0) bestCmp = 0;
    }

    if (bestCmp > 0) win++;
    else if (bestCmp === 0) tie++;
    else lose++;
  }

  const winFrac = win / iterations;
  const tieFrac = tie / iterations;
  const loseFrac = lose / iterations;
  return { win: winFrac, tie: tieFrac, lose: loseFrac, equity: winFrac + tieFrac / 2 };
}
