const CATEGORY_NAMES = {
  9: 'Straight Flush',
  8: 'Quads',
  7: 'Full House',
  6: 'Flush',
  5: 'Straight',
  4: 'Three of a Kind',
  3: 'Two Pair',
  2: 'Pair',
  1: 'High Card',
};

const PAIR_NAMES = {
  2: 'Twos', 3: 'Threes', 4: 'Fours', 5: 'Fives', 6: 'Sixes', 7: 'Sevens',
  8: 'Eights', 9: 'Nines', 10: 'Tens', 11: 'Jacks', 12: 'Queens',
  13: 'Kings', 14: 'Aces',
};

const RANK_CHARS = { 14: 'A', 13: 'K', 12: 'Q', 11: 'J', 10: 'T' };

function formatRank(rank) {
  return rank === 10 ? '10' : (RANK_CHARS[rank] ?? String(rank));
}

function straightHighOf(rankSet) {
  let high = 0;
  for (let h = 14; h >= 5; h--) {
    let ok = true;
    for (let r = h - 4; r <= h; r++) {
      if (!rankSet.has(r)) { ok = false; break; }
    }
    if (ok) return h;
  }
  return high;
}

function evaluate(cards) {
  const rankCounts = new Map();
  const suitRanks = new Map();
  for (const card of cards) {
    rankCounts.set(card.rank, (rankCounts.get(card.rank) ?? 0) + 1);
    if (!suitRanks.has(card.suit)) suitRanks.set(card.suit, []);
    suitRanks.get(card.suit).push(card.rank);
  }

  const rankSet = new Set(rankCounts.keys());
  if (rankSet.has(14)) rankSet.add(1);
  const straightHigh = straightHighOf(rankSet);

  let flushSuit = null;
  for (const [suit, ranks] of suitRanks) {
    if (ranks.length >= 5 && (flushSuit === null || ranks.length > suitRanks.get(flushSuit).length)) {
      flushSuit = suit;
    }
  }

  if (flushSuit !== null) {
    const flushRanks = new Set(suitRanks.get(flushSuit));
    if (flushRanks.has(14)) flushRanks.add(1);
    const sfHigh = straightHighOf(flushRanks);
    if (sfHigh > 0) return { category: 9, tiebreak: [sfHigh] };
  }

  const groups = [...rankCounts.entries()]
    .map(([rank, count]) => ({ rank, count }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank);
  const trips = groups.filter((g) => g.count === 3).map((g) => g.rank).sort((a, b) => b - a);
  const pairs = groups.filter((g) => g.count >= 2 && g.count !== 3).map((g) => g.rank).sort((a, b) => b - a);
  const quads = groups.filter((g) => g.count === 4).map((g) => g.rank);
  const kickers = groups.filter((g) => g.count === 1).map((g) => g.rank).sort((a, b) => b - a);

  if (quads.length > 0) {
    const kicker = Math.max(...[...rankCounts.keys()].filter((r) => r !== quads[0]));
    return { category: 8, tiebreak: [quads[0], kicker] };
  }
  if (trips.length > 0) {
    const pairRank = trips.length >= 2 ? trips[1] : pairs[0];
    if (pairRank !== undefined) {
      return { category: 7, tiebreak: [trips[0], pairRank] };
    }
  }
  if (flushSuit !== null) {
    const flushTop = suitRanks.get(flushSuit).sort((a, b) => b - a).slice(0, 5);
    return { category: 6, tiebreak: flushTop };
  }
  if (straightHigh > 0) {
    return { category: 5, tiebreak: [straightHigh] };
  }
  if (trips.length > 0) {
    return { category: 4, tiebreak: [trips[0], ...kickers.slice(0, 2)] };
  }
  if (pairs.length >= 2) {
    const used = new Set(pairs.slice(0, 2));
    const kicker = [...rankCounts.keys()].filter((r) => !used.has(r)).sort((a, b) => b - a)[0];
    return { category: 3, tiebreak: [pairs[0], pairs[1], kicker] };
  }
  if (pairs.length === 1) {
    return { category: 2, tiebreak: [pairs[0], ...kickers.slice(0, 3)] };
  }
  const allRanks = [...rankCounts.keys()].sort((a, b) => b - a);
  return { category: 1, tiebreak: allRanks.slice(0, 5) };
}

export function bestHand(cards) {
  if (!Array.isArray(cards) || cards.length < 5 || cards.length > 7) {
    throw new RangeError(`bestHand needs 5-7 cards, got ${Array.isArray(cards) ? cards.length : typeof cards}`);
  }
  const { category, tiebreak } = evaluate(cards);
  return { category, name: CATEGORY_NAMES[category], tiebreak };
}

export function compareHands(a, b) {
  if (a.category !== b.category) return a.category - b.category;
  const len = Math.max(a.tiebreak.length, b.tiebreak.length);
  for (let i = 0; i < len; i++) {
    const av = a.tiebreak[i] ?? 0;
    const bv = b.tiebreak[i] ?? 0;
    if (av !== bv) return av - bv;
  }
  return 0;
}

export function describeHole(hole) {
  if (!Array.isArray(hole) || hole.length !== 2) {
    throw new RangeError('describeHole needs exactly 2 hole cards');
  }
  const [a, b] = [...hole].sort((x, y) => y.rank - x.rank);
  if (a.rank === b.rank) {
    return { name: `Pocket Pair (${PAIR_NAMES[a.rank]})` };
  }
  const suited = a.suit === b.suit ? ' - Suited' : '';
  return { name: `${formatRank(a.rank)}-${formatRank(b.rank)} High${suited}` };
}
