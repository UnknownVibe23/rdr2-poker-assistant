import { test } from 'node:test';
import assert from 'node:assert';
import { potOdds, recommend } from '../src/odds.js';

const base = { pot: 100, toCall: 100, bigBlind: 10, stack: 1000 };

test('potOdds(50, 100) is exactly 1/3', () => {
  assert.strictEqual(potOdds(50, 100), 1 / 3);
  assert.strictEqual(potOdds(0, 100), 0);
});

test('fold when equity 0.2 < pot odds 0.5', () => {
  const r = recommend({ ...base, equity: 0.2 });
  assert.strictEqual(r.action, 'fold');
  assert.strictEqual(r.allIn, false);
  assert.strictEqual(r.size, null);
  assert.match(r.reason, /Equity 20% vs 50% needed: fold\./);
});

test('call when equity 0.4 is within [1/3, 1/3+0.10)', () => {
  const r = recommend({ ...base, toCall: 50, pot: 100, equity: 0.4 });
  assert.strictEqual(r.action, 'call');
  assert.strictEqual(r.allIn, false);
  assert.strictEqual(r.size, null);
  assert.match(r.reason, /call\./);
});

test('raise when equity 0.7 >= pot odds + 0.10: size 3x toCall = 60', () => {
  const r = recommend({ pot: 200, toCall: 20, bigBlind: 10, stack: 1000, equity: 0.7 });
  assert.strictEqual(r.action, 'raise');
  assert.strictEqual(r.size, 60);
  assert.strictEqual(r.allIn, false);
  assert.ok(r.size >= 2 * 20, 'min-raise rule: at least double the current bet');
  assert.match(r.reason, /raise\./);
  assert.match(r.reason, /NPCs rarely fold/);
});

test('check when no bet to us and equity 0.3 < 0.45', () => {
  const r = recommend({ pot: 100, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.3 });
  assert.strictEqual(r.action, 'check');
  assert.strictEqual(r.size, null);
});

test('value bet 0.75 pot when equity 0.7 and no bet to us', () => {
  const r = recommend({ pot: 200, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.7 });
  assert.strictEqual(r.action, 'bet');
  assert.strictEqual(r.size, 150);
  assert.match(r.reason, /bet\./);
});

test('value bet 0.5 pot in the middle band', () => {
  const r = recommend({ pot: 200, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.5 });
  assert.strictEqual(r.action, 'bet');
  assert.strictEqual(r.size, 100);
});

test('bet size has a minimum of 2 * bigBlind', () => {
  const r = recommend({ pot: 10, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.7 });
  assert.strictEqual(r.action, 'bet');
  assert.strictEqual(r.size, 20);
});

test('all-in cap: stack smaller than 3 * toCall caps the raise at stack', () => {
  const r = recommend({ pot: 200, toCall: 20, bigBlind: 10, stack: 50, equity: 0.7 });
  assert.strictEqual(r.action, 'raise');
  assert.strictEqual(r.size, 50);
  assert.strictEqual(r.allIn, true);
});

test('toCall >= stack: call all-in when equity covers pot odds, else fold', () => {
  const call = recommend({ pot: 200, toCall: 100, bigBlind: 10, stack: 100, equity: 0.9 });
  assert.strictEqual(call.action, 'call');
  assert.strictEqual(call.allIn, true);
  const fold = recommend({ pot: 200, toCall: 100, bigBlind: 10, stack: 100, equity: 0.2 });
  assert.strictEqual(fold.action, 'fold');
  assert.strictEqual(fold.allIn, false);
});

test('bet capped at stack becomes all-in', () => {
  const r = recommend({ pot: 10000, toCall: 0, bigBlind: 10, stack: 300, equity: 0.9 });
  assert.strictEqual(r.action, 'bet');
  assert.strictEqual(r.size, 300);
  assert.strictEqual(r.allIn, true);
});

test('validation: non-positive bigBlind or bad equity throws', () => {
  assert.throws(() => recommend({ ...base, bigBlind: 0 }), RangeError);
  assert.throws(() => recommend({ ...base, equity: 1.5 }), RangeError);
});
