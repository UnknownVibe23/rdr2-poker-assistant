import { parseCards } from './cards.js';
import { bestHand, describeHole } from './hand-eval.js';
import { findDraws } from './draws.js';
import { simulateEquity } from './equity.js';
import { potOdds, recommend } from './odds.js';

export function assist({ holeIds, boardIds = '', opponents, pot, toCall, bigBlind, stack, iterations = 20000, seed = 42, mode = 'normal' }) {
  const hole = parseCards(holeIds);
  if (hole.length !== 2) {
    throw new RangeError('holeIds must parse to exactly 2 cards');
  }
  const board = parseCards(boardIds);
  if (![0, 3, 4, 5].includes(board.length)) {
    throw new RangeError('boardIds must parse to 0, 3, 4 or 5 cards');
  }

  const hand = board.length === 0 ? describeHole(hole) : bestHand([...hole, ...board]);
  const draws = findDraws(hole, board);
  const equity = simulateEquity({ hole, board, opponents, iterations, seed });
  const potOddsFraction = potOdds(toCall, pot);
  const street = ['preflop', 'flop', 'turn', 'river'][board.length === 0 ? 0 : board.length - 2];
  const recommendation = recommend({ equity: equity.equity, toCall, pot, bigBlind, stack, mode, street });

  return { hand, draws, equity, potOddsFraction, recommendation };
}
