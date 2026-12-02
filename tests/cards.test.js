import { test } from 'node:test';
import assert from 'node:assert';
import { makeDeck, parseCard, cardLabel, formatRank, parseCards } from '../src/cards.js';

test('makeDeck returns 52 unique card ids', () => {
  const deck = makeDeck();
  assert.strictEqual(deck.length, 52);
  assert.strictEqual(new Set(deck.map((c) => c.id)).size, 52);
  for (const card of deck) {
    assert.ok(card.rank >= 2 && card.rank <= 14);
    assert.ok(['s', 'h', 'd', 'c'].includes(card.suit));
    assert.strictEqual(card.id, (card.rank === 10 ? 'T' : formatRank(card.rank)) + card.suit);
  }
});

test('parseCard round-trips all 52 cards including Th', () => {
  for (const card of makeDeck()) {
    const parsed = parseCard(card.id);
    assert.deepStrictEqual(parsed, card);
  }
  assert.deepStrictEqual(parseCard('Th'), { rank: 10, suit: 'h', id: 'Th' });
  assert.deepStrictEqual(parseCard('10s'), { rank: 10, suit: 's', id: 'Ts' });
  assert.deepStrictEqual(parseCard('10h'), parseCard('Th'));
});

test('parseCard throws on invalid input', () => {
  for (const bad of ['', 'A', 'AsK', '1s', 'Ax', '0s', '15s', 'AA', 'sA', 42, null]) {
    assert.throws(() => parseCard(bad), TypeError);
  }
});

test('cardLabel uses suit symbols', () => {
  assert.strictEqual(cardLabel(parseCard('As')), 'A♠');
  assert.strictEqual(cardLabel(parseCard('Th')), '10♥');
  assert.strictEqual(cardLabel(parseCard('Td')), '10♦');
  assert.strictEqual(cardLabel(parseCard('2c')), '2♣');
});

test('formatRank maps face cards and ten', () => {
  assert.strictEqual(formatRank(14), 'A');
  assert.strictEqual(formatRank(13), 'K');
  assert.strictEqual(formatRank(12), 'Q');
  assert.strictEqual(formatRank(11), 'J');
  assert.strictEqual(formatRank(10), '10');
  assert.strictEqual(formatRank(9), '9');
  assert.strictEqual(formatRank(2), '2');
});

test('parseCards accepts comma and space separators', () => {
  assert.deepStrictEqual(parseCards('As,Kd'), [parseCard('As'), parseCard('Kd')]);
  assert.deepStrictEqual(parseCards('As Kd 2c'), [parseCard('As'), parseCard('Kd'), parseCard('2c')]);
  assert.deepStrictEqual(parseCards('As, Kd ,  2c'), [parseCard('As'), parseCard('Kd'), parseCard('2c')]);
  assert.deepStrictEqual(parseCards(''), []);
});
