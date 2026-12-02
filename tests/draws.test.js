import { test } from 'node:test';
import assert from 'node:assert';
import { parseCards } from '../src/cards.js';
import { findDraws } from '../src/draws.js';

const hole = (ids) => parseCards(ids);
const board = (ids) => parseCards(ids);

test('four spades with one in the hole is a 9-out flush draw', () => {
  const draws = findDraws(hole('As 2s'), board('Ks 7s 9d'));
  assert.deepStrictEqual(draws, [{ type: 'flush', outs: 9, name: 'Flush Draw' }]);
});

test('four of a suit with none in the hole is not a flush draw', () => {
  const draws = findDraws(hole('Ah 2h'), board('Ks 7s 9s 3d'));
  assert.deepStrictEqual(draws.filter((d) => d.type === 'flush'), []);
});

test('5-6-7-8 ranks is an open-ended straight draw with 8 outs', () => {
  const draws = findDraws(hole('5h 6d'), board('7c 8s 2h'));
  assert.deepStrictEqual(draws, [{ type: 'open-ended', outs: 8, name: 'Open-Ended Straight Draw' }]);
});

test('5-6-8-9 is a gutshot with 4 outs', () => {
  const draws = findDraws(hole('5h 9d'), board('6c 8s 2h'));
  assert.deepStrictEqual(draws, [{ type: 'gutshot', outs: 4, name: 'Gutshot' }]);
});

test('ace-low 2-3-4-5 is open-ended (A or 6), A-2-3-4 is a gutshot', () => {
  const oesd = findDraws(hole('2h 3d'), board('4c 5s 9h'));
  assert.ok(oesd.some((d) => d.type === 'open-ended' && d.outs === 8));
  const gut = findDraws(hole('Ah 2d'), board('3c 4s 9h'));
  assert.deepStrictEqual(gut.filter((d) => d.type === 'gutshot'), [{ type: 'gutshot', outs: 4, name: 'Gutshot' }]);
  assert.deepStrictEqual(gut.filter((d) => d.type === 'open-ended'), []);
});

test('full 5-card board returns no draws', () => {
  assert.deepStrictEqual(findDraws(hole('As 2s'), board('Ks 7s 9d 3c 4h')), []);
});

test('made flush (5 of a suit) lists no flush draw', () => {
  const draws = findDraws(hole('As Ks'), board('2s 7s 9s'));
  assert.deepStrictEqual(draws, []);
});

test('made straight lists no straight draw', () => {
  const draws = findDraws(hole('5h 6d'), board('7c 8s 9h 2d'));
  assert.deepStrictEqual(draws.filter((d) => d.type !== 'flush'), []);
});

test('multiple draws are listed together, sorted by outs desc', () => {
  const draws = findDraws(hole('5s 6s'), board('7s 8s 2d'));
  assert.deepStrictEqual(draws, [
    { type: 'flush', outs: 9, name: 'Flush Draw' },
    { type: 'open-ended', outs: 8, name: 'Open-Ended Straight Draw' },
  ]);
});

test('flush draw plus gutshot both listed', () => {
  const draws = findDraws(hole('5s 8s'), board('6c 9s 2s'));
  const types = draws.map((d) => d.type).sort();
  assert.deepStrictEqual(types, ['flush', 'gutshot']);
});

test('pre-flop (empty board) returns no draws', () => {
  assert.deepStrictEqual(findDraws(hole('As Ks'), board('')), []);
});

test('invalid board sizes throw RangeError', () => {
  assert.throws(() => findDraws(hole('As Ks'), board('2c 3d')), RangeError);
  assert.throws(() => findDraws(hole('As'), board('')), RangeError);
});
