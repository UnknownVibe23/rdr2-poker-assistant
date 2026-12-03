import { test } from 'node:test';
import assert from 'node:assert';
import { assist } from '../src/assist.js';

test('full flop scenario returns a consistent complete answer', () => {
  const result = assist({
    holeIds: 'As Ks',
    boardIds: 'Qs Js Ts',
    opponents: 2,
    pot: 200,
    toCall: 20,
    bigBlind: 10,
    stack: 500,
    iterations: 2000,
    seed: 7,
  });

  assert.strictEqual(result.hand.name, 'Straight Flush');
  assert.deepStrictEqual(result.hand.tiebreak, [14]);
  assert.deepStrictEqual(result.draws, []);
  assert.ok(Math.abs(result.equity.win + result.equity.tie + result.equity.lose - 1) < 1e-12);
  assert.ok(result.equity.equity > 0.9, `made royal should dominate, equity ${result.equity.equity}`);
  assert.strictEqual(result.potOddsFraction, 20 / 220);
  assert.ok(['bet', 'check', 'call', 'raise', 'fold'].includes(result.recommendation.action));
  assert.strictEqual(result.recommendation.action, 'raise');
  assert.strictEqual(result.recommendation.size, 60);
  assert.match(result.recommendation.reason, /Equity \d+% vs \d+% needed: raise\./);
});

test('pre-flop scenario describes the hole cards', () => {
  const result = assist({
    holeIds: 'As Ah',
    boardIds: '',
    opponents: 1,
    pot: 30,
    toCall: 10,
    bigBlind: 10,
    stack: 500,
    iterations: 1000,
    seed: 1,
  });
  assert.deepStrictEqual(result.hand, { name: 'Pocket Pair (Aces)' });
  assert.deepStrictEqual(result.draws, []);
  assert.ok(result.equity.win > 0.7);
  assert.strictEqual(result.recommendation.action, 'raise');
});

test('assist accepts comma-separated ids and validates hole count', () => {
  const result = assist({
    holeIds: '7c,2d',
    boardIds: 'Ah Kd 9s',
    opponents: 3,
    pot: 100,
    toCall: 0,
    bigBlind: 10,
    stack: 200,
    iterations: 500,
    seed: 5,
  });
  assert.strictEqual(result.hand.name, 'High Card');
  assert.strictEqual(result.recommendation.action, 'check');
  assert.throws(() => assist({ holeIds: 'As', boardIds: '', opponents: 1, pot: 10, toCall: 0, bigBlind: 10, stack: 100 }), RangeError);
});

test('river end-to-end: small bet with ~0.40 equity calls instead of raising', () => {
  const result = assist({
    holeIds: '7c 2d',
    boardIds: '8h 9d Tc Jh Qs',
    opponents: 1,
    pot: 100,
    toCall: 20,
    bigBlind: 10,
    stack: 1000,
    iterations: 2000,
    seed: 11,
  });
  assert.ok(result.equity.equity > 0.35 && result.equity.equity < 0.45, `equity ${result.equity.equity}`);
  assert.strictEqual(result.recommendation.action, 'call');
  assert.strictEqual(result.recommendation.allIn, false);
  assert.strictEqual(result.recommendation.size, null);
  assert.match(result.recommendation.reason, /River raises need a strong hand\./);
});

test('mode changes the recommendation for identical inputs', () => {
  const args = {
    holeIds: 'As Ks',
    boardIds: 'Qs Js Ts',
    opponents: 2,
    pot: 200,
    toCall: 20,
    bigBlind: 10,
    stack: 500,
    iterations: 2000,
    seed: 7,
  };
  const normal = assist(args);
  const rdr2 = assist({ ...args, mode: 'rdr2' });
  assert.strictEqual(normal.recommendation.action, 'raise');
  assert.strictEqual(normal.recommendation.size, 60);
  assert.strictEqual(rdr2.recommendation.action, 'raise');
  assert.strictEqual(rdr2.recommendation.size, 300);
  assert.notStrictEqual(rdr2.recommendation.reason, normal.recommendation.reason);
});
