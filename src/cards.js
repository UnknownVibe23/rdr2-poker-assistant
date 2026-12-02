const SUITS = ['s', 'h', 'd', 'c'];
const SUIT_SYMBOLS = { s: '♠', h: '♥', d: '♦', c: '♣' };
const RANK_CHARS = { 14: 'A', 13: 'K', 12: 'Q', 11: 'J', 10: 'T' };
const CHAR_RANKS = { A: 14, K: 13, Q: 12, J: 11, T: 10 };

export function formatRank(rank) {
  return rank === 10 ? '10' : (RANK_CHARS[rank] ?? String(rank));
}

function idRankChar(rank) {
  return RANK_CHARS[rank] ?? String(rank);
}

export function makeDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ rank, suit, id: idRankChar(rank) + suit });
    }
  }
  return deck;
}

export function parseCard(id) {
  if (typeof id !== 'string' || (id.length !== 2 && id.length !== 3)) {
    throw new TypeError(`invalid card id: ${String(id)}`);
  }
  let rankChar;
  let suit;
  if (id.length === 3) {
    if (id[0] !== '1' || id[1] !== '0') {
      throw new TypeError(`invalid card id: ${String(id)}`);
    }
    rankChar = 'T';
    suit = id[2];
  } else {
    rankChar = id[0];
    suit = id[1];
  }
  const rank = CHAR_RANKS[rankChar] ?? (rankChar >= '2' && rankChar <= '9' ? Number(rankChar) : 0);
  if (!rank || rank < 2 || rank > 14 || !SUITS.includes(suit)) {
    throw new TypeError(`invalid card id: ${String(id)}`);
  }
  return { rank, suit, id: rankChar + suit };
}

export function cardLabel(card) {
  return formatRank(card.rank) + (SUIT_SYMBOLS[card.suit] ?? '?');
}

export function parseCards(idString) {
  if (typeof idString !== 'string') {
    throw new TypeError('parseCards expects a string');
  }
  return idString
    .split(/[\s,]+/)
    .filter((part) => part.length > 0)
    .map(parseCard);
}
