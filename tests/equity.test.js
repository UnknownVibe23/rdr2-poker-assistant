import { test } from 'node:test';
import assert from 'node:assert';
import { parseCards } from '../src/cards.js';
import { simulateEquity } from '../src/equity.js';

const hole = (ids) => parseCards(ids);
const board = (ids) => parseCards(ids);

test('pocket aces vs 1 opponent, 5000 iterations, seed 42: win within [0.78, 0.88]', () => {
  const sim = simulateEquity({ hole: hole('As Ah'), board: [], opponents: 1, iterations: 5000, seed: 42 });
  assert.ok(sim.win >= 0.78 && sim.win <= 0.88, `win was ${sim.win}`);
  assert.ok(Math.abs(sim.win + sim.tie + sim.lose - 1) < 1e-12);
  assert.ok(sim.equity > sim.win);
});

test('weak hand 7c2d vs 4 opponents has equity below 0.25', () => {
  const sim = simulateEquity({ hole: hole('7c 2d'), board: [], opponents: 4, iterations: 5000, seed: 42 });
  assert.ok(sim.equity < 0.25, `equity was ${sim.equity}`);
});

test('same seed twice gives identical results; different seeds differ', () => {
  const args = { hole: hole('Ks Qh'), board: board('Jh 9d 2c'), opponents: 2, iterations: 2000, seed: 7 };
  const a = simulateEquity(args);
  const b = simulateEquity(args);
  assert.deepStrictEqual(a, b);
  const c = simulateEquity({ ...args, seed: 8 });
  assert.notDeepStrictEqual(a, c);
});

test('fractions sum to 1 and equity = win + tie/2 on a flop', () => {
  const sim = simulateEquity({ hole: hole('As Ks'), board: board('Qs Js 2s'), opponents: 1, iterations: 3000, seed: 3 });
  assert.ok(Math.abs(sim.win + sim.tie + sim.lose - 1) < 1e-12);
  assert.ok(Math.abs(sim.equity - (sim.win + sim.tie / 2)) < 1e-12);
  assert.ok(sim.win > 0.5, `royal-flush draw on flop should be ahead, win was ${sim.win}`);
});

test('validation: bad hole, board, opponents, iterations throw', () => {
  assert.throws(() => simulateEquity({ hole: hole('As'), board: [], opponents: 1 }), RangeError);
  assert.throws(() => simulateEquity({ hole: hole('As Ah'), board: board('2c 3d'), opponents: 1 }), RangeError);
  assert.throws(() => simulateEquity({ hole: hole('As Ah'), board: [], opponents: 5 }), RangeError);
  assert.throws(() => simulateEquity({ hole: hole('As Ah'), board: [], opponents: 1, iterations: 0 }), RangeError);
});
