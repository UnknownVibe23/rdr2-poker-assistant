import { test } from 'node:test';
import assert from 'node:assert';
import { parseCards } from '../src/cards.js';
import { bestHand, compareHands, describeHole } from '../src/hand-eval.js';

const h = (ids) => parseCards(ids);

test('royal flush beats everything as straight flush [14]', () => {
  const hand = bestHand(h('As Ks Qs Js Ts 2h 3c'));
  assert.strictEqual(hand.category, 9);
  assert.strictEqual(hand.name, 'Straight Flush');
  assert.deepStrictEqual(hand.tiebreak, [14]);
});

test('wheel A-2-3-4-5 is a straight with tiebreak [5] and loses to 2-3-4-5-6', () => {
  const wheel = bestHand(h('Ah 2c 3d 4s 5h'));
  assert.strictEqual(wheel.category, 5);
  assert.strictEqual(wheel.name, 'Straight');
  assert.deepStrictEqual(wheel.tiebreak, [5]);
  const sixHigh = bestHand(h('2h 3c 4d 5s 6h'));
  assert.ok(compareHands(sixHigh, wheel) > 0);
  assert.ok(compareHands(wheel, sixHigh) < 0);
});

test('category ladder: each category beats the one below', () => {
  const ladder = [
    h('As Ks Qs Js Ts'),
    h('9s 9h 9d 9c 2h'),
    h('9s 9h 9d 2c 2h'),
    h('As 9s 7s 4s 2s'),
    h('9h 8d 7c 6s 5h'),
    h('9s 9h 9d 2c 4h'),
    h('9s 9h 4d 4c 2h'),
    h('9s 9h 4d 7c 2h'),
    h('As 9h 4d 7c 2h'),
  ];
  const expectedCategories = [9, 8, 7, 6, 5, 4, 3, 2, 1];
  ladder.forEach((cards, i) => {
    assert.strictEqual(bestHand(cards).category, expectedCategories[i], `index ${i}`);
  });
  for (let i = 0; i < ladder.length - 1; i++) {
    assert.ok(compareHands(bestHand(ladder[i]), bestHand(ladder[i + 1])) > 0, `index ${i} should beat ${i + 1}`);
  }
});

test('kickers decide: AAKQJ beats AAKQT; two-pair kicker AAKKQ beats AAKKJ', () => {
  const a = bestHand(h('As Ad Kc Qh Jh'));
  const b = bestHand(h('Ah Ac Kd Qs Ts'));
  assert.ok(compareHands(a, b) > 0);
  const c = bestHand(h('As Ad Kc Kd Qh'));
  const d = bestHand(h('Ah Ac Ks Kh Jd'));
  assert.strictEqual(c.category, 3);
  assert.deepStrictEqual(c.tiebreak, [14, 13, 12]);
  assert.ok(compareHands(c, d) > 0);
});

test('board quads: hole cards do not change the result', () => {
  const board = '9s 9h 9d 9c';
  const a = bestHand(h(`${board} 2h 3c`));
  const b = bestHand(h(`${board} Ah Kd`));
  assert.strictEqual(a.category, 8);
  assert.strictEqual(a.name, 'Quads');
  assert.deepStrictEqual(a.tiebreak, [9, 3]);
  assert.deepStrictEqual(b.tiebreak, [9, 14]);
  assert.ok(compareHands(b, a) > 0);
});

test('full house tiebreak is [trip, pair]; higher pair wins mirrored boards', () => {
  const a = bestHand(h('9s 9h 9d 2c 2h 3d 4s'));
  const b = bestHand(h('9c 9d 2s 2d 2h 3c 4h'));
  assert.deepStrictEqual(a.tiebreak, [9, 2]);
  assert.deepStrictEqual(b.tiebreak, [2, 9]);
  assert.ok(compareHands(a, b) > 0);
});

test('quads kicker is the highest non-quad rank, pairs included', () => {
  const a = bestHand(h('7h 7d 7s 7c 2c Kd Kh'));
  assert.strictEqual(a.category, 8);
  assert.deepStrictEqual(a.tiebreak, [7, 13]);
  const b = bestHand(h('7h 7d 7s 7c Kh Kc Kd'));
  assert.strictEqual(b.category, 8);
  assert.deepStrictEqual(b.tiebreak, [7, 13]);
});

test('quads with paired side cards beats quads with lower kicker', () => {
  const strong = bestHand(h('7h 7d 7s 7c 2c Kd Kh'));
  const weak = bestHand(h('7c 7d 7h 7s Qc Jd 9h'));
  assert.deepStrictEqual(weak.tiebreak, [7, 12]);
  assert.ok(compareHands(strong, weak) > 0);
  assert.ok(compareHands(weak, strong) < 0);
});

test('bestHand throws RangeError for 4 or 8 cards', () => {
  assert.throws(() => bestHand(h('As Ks Qs Js')), RangeError);
  assert.throws(() => bestHand(h('As Ks Qs Js Ts 2h 3c 4d')), RangeError);
});

test('compareHands returns 0 on a tie', () => {
  const board = h('Qh Qd 2c 3s 5h');
  const a = bestHand([...h('Ah Kh'), ...board]);
  const b = bestHand([...h('Ad Kc'), ...board]);
  assert.strictEqual(compareHands(a, b), 0);
  assert.strictEqual(compareHands(a, a), 0);
});

test('6-card input evaluates the best 5', () => {
  const hand = bestHand(h('As Ks Qs Js 9s 2h'));
  assert.strictEqual(hand.category, 6);
  assert.strictEqual(hand.name, 'Flush');
});

test('describeHole: pocket pair, high card, suited', () => {
  assert.deepStrictEqual(describeHole(h('Ks Kh')), { name: 'Pocket Pair (Kings)' });
  assert.deepStrictEqual(describeHole(h('As Ah')), { name: 'Pocket Pair (Aces)' });
  assert.deepStrictEqual(describeHole(h('As Kd')), { name: 'A-K High' });
  assert.deepStrictEqual(describeHole(h('Kd As')), { name: 'A-K High' });
  assert.deepStrictEqual(describeHole(h('As Ks')), { name: 'A-K High - Suited' });
  assert.deepStrictEqual(describeHole(h('7c 2d')), { name: '7-2 High' });
});
