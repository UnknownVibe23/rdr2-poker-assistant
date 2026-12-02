import { test } from 'node:test';
import assert from 'node:assert';
import { mulberry32, pickN, shuffled } from '../src/rng.js';
import { makeDeck } from '../src/cards.js';

test('same seed produces identical first 100 numbers', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 100; i++) {
    assert.strictEqual(a(), b());
  }
});

test('different seeds produce different sequences', () => {
  const a = mulberry32(1);
  const b = mulberry32(2);
  const seqA = Array.from({ length: 100 }, () => a());
  const seqB = Array.from({ length: 100 }, () => b());
  assert.notDeepStrictEqual(seqA, seqB);
});

test('mulberry32 returns floats in [0, 1)', () => {
  const rng = mulberry32(7);
  for (let i = 0; i < 1000; i++) {
    const v = rng();
    assert.ok(v >= 0 && v < 1, `out of range: ${v}`);
  }
});

test('pickN returns n unique cards and leaves the pool untouched', () => {
  const deck = makeDeck();
  const snapshot = deck.map((c) => c.id);
  const rng = mulberry32(99);
  const { picked, rest } = pickN(deck, 5, rng);
  assert.strictEqual(picked.length, 5);
  assert.strictEqual(new Set(picked.map((c) => c.id)).size, 5);
  assert.strictEqual(rest.length, 47);
  assert.deepStrictEqual(deck.map((c) => c.id), snapshot);
  assert.strictEqual(new Set([...picked, ...rest].map((c) => c.id)).size, 52);
  assert.throws(() => pickN(deck, 53, rng), RangeError);
});

test('shuffled does not mutate input and keeps all elements', () => {
  const deck = makeDeck();
  const snapshot = deck.map((c) => c.id);
  const rng = mulberry32(1234);
  const copy = shuffled(deck, rng);
  assert.deepStrictEqual(deck.map((c) => c.id), snapshot);
  const byId = (a, b) => a.id.localeCompare(b.id);
  assert.deepStrictEqual([...copy].sort(byId).map((c) => c.id), [...snapshot].sort());
  const again = shuffled(deck, mulberry32(1234));
  assert.deepStrictEqual(copy.map((c) => c.id), again.map((c) => c.id));
});
