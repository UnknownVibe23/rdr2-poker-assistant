function straightDraws(presentRanks) {
  const ranks = new Set(presentRanks);
  if (ranks.has(14)) ranks.add(1);

  let madeStraight = false;
  for (let h = 14; h >= 5; h--) {
    let ok = true;
    for (let r = h - 4; r <= h; r++) {
      if (!ranks.has(r)) { ok = false; break; }
    }
    if (ok) { madeStraight = true; break; }
  }
  if (madeStraight) return [];

  const draws = new Map();
  for (let h = 14; h >= 5; h--) {
    const window = [h - 4, h - 3, h - 2, h - 1, h];
    const present = window.filter((r) => ranks.has(r));
    if (present.length !== 4) continue;
    const key = present.slice().sort((a, b) => a - b).join(',');
    const consecutive = present.every((r, i) => i === 0 || r === present[i - 1] + 1);
    if (consecutive && opensBothEnds(present)) {
      draws.set(key, { type: 'open-ended', outs: 8, name: 'Open-Ended Straight Draw' });
    } else if (!draws.has(key)) {
      draws.set(key, { type: 'gutshot', outs: 4, name: 'Gutshot' });
    }
  }
  return [...draws.values()];
}

function opensBothEnds(present) {
  const lo = Math.min(...present);
  const hi = Math.max(...present);
  return lo - 1 >= 1 && hi + 4 <= 14;
}

export function findDraws(hole, board) {
  if (!Array.isArray(hole) || hole.length !== 2) {
    throw new RangeError('findDraws needs exactly 2 hole cards');
  }
  if (!Array.isArray(board) || ![0, 3, 4, 5].includes(board.length)) {
    throw new RangeError(`board must have 0, 3, 4 or 5 cards, got ${Array.isArray(board) ? board.length : typeof board}`);
  }
  if (board.length === 5) return [];

  const cards = [...hole, ...board];
  const suitCounts = new Map();
  for (const card of cards) {
    suitCounts.set(card.suit, (suitCounts.get(card.suit) ?? 0) + 1);
  }
  const holeSuits = new Set(hole.map((c) => c.suit));

  const draws = [];
  for (const [suit, count] of suitCounts) {
    if (count === 4 && holeSuits.has(suit)) {
      draws.push({ type: 'flush', outs: 9, name: 'Flush Draw' });
    }
  }
  draws.push(...straightDraws(cards.map((c) => c.rank)));

  return draws.sort((a, b) => b.outs - a.outs || a.name.localeCompare(b.name));
}
