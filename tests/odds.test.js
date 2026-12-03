import { test } from 'node:test';
import assert from 'node:assert';
import { potOdds, recommend } from '../src/odds.js';

const base = { pot: 100, toCall: 100, bigBlind: 10, stack: 1000, street: 'turn' };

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

test('call when equity 0.4 is within [p+0.05, p+0.10) with p=1/3', () => {
  const r = recommend({ ...base, toCall: 50, pot: 100, equity: 0.4 });
  assert.strictEqual(r.action, 'call');
  assert.strictEqual(r.allIn, false);
  assert.strictEqual(r.size, null);
  assert.match(r.reason, /call\./);
});

test('fold margin: equity at exactly pot odds now folds, p+0.05 calls (normal mode)', () => {
  const p = 100 / 200;
  const atP = recommend({ ...base, equity: p });
  assert.strictEqual(atP.action, 'fold', 'equity == p folds with the +0.05 margin');
  const justBelow = recommend({ ...base, equity: p + 0.05 - 0.01 });
  assert.strictEqual(justBelow.action, 'fold');
  const atMargin = recommend({ ...base, equity: p + 0.05 });
  assert.strictEqual(atMargin.action, 'call', 'equity == p+0.05 clears the fold threshold');
  const inBand = recommend({ ...base, equity: p + 0.07 });
  assert.strictEqual(inBand.action, 'call');
  const above = recommend({ ...base, equity: p + 0.10 });
  assert.strictEqual(above.action, 'raise', 'call band upper edge unchanged at p+0.10');
});

test('fold margin applies identically in rdr2 mode', () => {
  const p = 100 / 200;
  assert.strictEqual(recommend({ ...base, equity: p, mode: 'rdr2' }).action, 'fold');
  assert.strictEqual(recommend({ ...base, equity: p + 0.05, mode: 'rdr2' }).action, 'call');
});

test('fold margin applies to the all-in call site: equity == p folds, p+0.05 calls all-in', () => {
  const args = { pot: 200, toCall: 100, bigBlind: 10, stack: 100, street: 'turn' };
  const p = 100 / 300;
  assert.strictEqual(recommend({ ...args, equity: p }).action, 'fold');
  const call = recommend({ ...args, equity: p + 0.05 });
  assert.strictEqual(call.action, 'call');
  assert.strictEqual(call.allIn, true);
  assert.strictEqual(recommend({ ...args, equity: p + 0.05, mode: 'rdr2' }).action, 'call');
});

test('raise when equity 0.7 >= pot odds + 0.10: size 3x toCall = 60', () => {
  const r = recommend({ pot: 200, toCall: 20, bigBlind: 10, stack: 1000, equity: 0.7, street: 'turn' });
  assert.strictEqual(r.action, 'raise');
  assert.strictEqual(r.size, 60);
  assert.strictEqual(r.allIn, false);
  assert.ok(r.size >= 2 * 20, 'min-raise rule: at least double the current bet');
  assert.match(r.reason, /raise\./);
});

test('check when no bet to us and equity 0.3 < 0.45', () => {
  const r = recommend({ pot: 100, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.3, street: 'turn' });
  assert.strictEqual(r.action, 'check');
  assert.strictEqual(r.size, null);
});

test('value bet 0.75 pot when equity 0.7 and no bet to us', () => {
  const r = recommend({ pot: 200, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.7, street: 'turn' });
  assert.strictEqual(r.action, 'bet');
  assert.strictEqual(r.size, 150);
  assert.match(r.reason, /bet\./);
});

test('value bet 0.5 pot in the middle band', () => {
  const r = recommend({ pot: 200, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.5, street: 'turn' });
  assert.strictEqual(r.action, 'bet');
  assert.strictEqual(r.size, 100);
});

test('bet size has a minimum of 2 * bigBlind', () => {
  const r = recommend({ pot: 10, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.7, street: 'turn' });
  assert.strictEqual(r.action, 'bet');
  assert.strictEqual(r.size, 20);
});

test('all-in cap: stack smaller than 3 * toCall caps the raise at stack', () => {
  const r = recommend({ pot: 200, toCall: 20, bigBlind: 10, stack: 50, equity: 0.7, street: 'turn' });
  assert.strictEqual(r.action, 'raise');
  assert.strictEqual(r.size, 50);
  assert.strictEqual(r.allIn, true);
});

test('toCall >= stack: call all-in when equity covers pot odds, else fold', () => {
  const call = recommend({ pot: 200, toCall: 100, bigBlind: 10, stack: 100, equity: 0.9, street: 'turn' });
  assert.strictEqual(call.action, 'call');
  assert.strictEqual(call.allIn, true);
  const fold = recommend({ pot: 200, toCall: 100, bigBlind: 10, stack: 100, equity: 0.2, street: 'turn' });
  assert.strictEqual(fold.action, 'fold');
  assert.strictEqual(fold.allIn, false);
});

test('bet capped at stack becomes all-in', () => {
  const r = recommend({ pot: 10000, toCall: 0, bigBlind: 10, stack: 300, equity: 0.9, street: 'turn' });
  assert.strictEqual(r.action, 'bet');
  assert.strictEqual(r.size, 300);
  assert.strictEqual(r.allIn, true);
});

test('validation: non-positive bigBlind or bad equity throws', () => {
  assert.throws(() => recommend({ ...base, bigBlind: 0 }), RangeError);
  assert.throws(() => recommend({ ...base, equity: 1.5 }), RangeError);
});

test('river guard: equity 0.40 vs small bet (p ~ 0.17) calls, never raises, both modes', () => {
  const args = { pot: 100, toCall: 20, bigBlind: 10, stack: 1000, equity: 0.4, street: 'river' };
  for (const mode of ['normal', 'rdr2']) {
    const r = recommend({ ...args, mode });
    assert.strictEqual(r.action, 'call', `${mode}: river guard downgrades the raise to a call`);
    assert.strictEqual(r.allIn, false);
    assert.strictEqual(r.size, null);
    assert.match(r.reason, /call\./);
    assert.match(r.reason, /River raises need a strong hand\./);
  }
});

test('river guard: equity 0.80 still raises on the river, both modes, sizing unchanged', () => {
  const args = { pot: 200, toCall: 20, bigBlind: 10, stack: 1000, equity: 0.8, street: 'river' };
  const normal = recommend({ ...args, mode: 'normal' });
  assert.strictEqual(normal.action, 'raise');
  assert.strictEqual(normal.size, 60);
  const rdr2 = recommend({ ...args, mode: 'rdr2' });
  assert.strictEqual(rdr2.action, 'raise');
  assert.strictEqual(rdr2.size, 300);
});

test('river guard is river-only: flop equity 0.40 vs small bet still raises', () => {
  const r = recommend({ pot: 100, toCall: 20, bigBlind: 10, stack: 1000, equity: 0.4, street: 'flop' });
  assert.strictEqual(r.action, 'raise');
  assert.strictEqual(r.size, 60);
});

test('street validation: missing or invalid street throws RangeError', () => {
  assert.throws(() => recommend({ ...base, street: undefined }), RangeError);
  const { street, ...noStreet } = base;
  assert.throws(() => recommend({ ...noStreet, equity: 0.5 }), RangeError);
  assert.throws(() => recommend({ ...base, equity: 0.5, street: 'showdown' }), RangeError);
});

test('rdr2 mode: 0.65+ equity bets a full pot instead of 0.75', () => {
  const args = { pot: 200, toCall: 0, bigBlind: 10, stack: 1000, equity: 0.7, street: 'turn' };
  const normal = recommend(args);
  const rdr2 = recommend({ ...args, mode: 'rdr2' });
  assert.strictEqual(normal.action, 'bet');
  assert.strictEqual(normal.size, 150);
  assert.strictEqual(rdr2.action, 'bet');
  assert.strictEqual(rdr2.size, 200);
  assert.match(rdr2.reason, /NPCs call big bets with worse hands\./);
  assert.ok(!normal.reason.includes('NPC'));
});

test('rdr2 mode: equity >= 0.80 facing a bet raises to 1.5x pot, capped at stack', () => {
  const args = { pot: 200, toCall: 20, bigBlind: 10, stack: 1000, equity: 0.85, street: 'turn' };
  const normal = recommend(args);
  const rdr2 = recommend({ ...args, mode: 'rdr2' });
  assert.strictEqual(normal.size, 60);
  assert.strictEqual(rdr2.action, 'raise');
  assert.strictEqual(rdr2.size, 300);
  assert.match(rdr2.reason, /NPCs call big bets with worse hands\./);
  const capped = recommend({ ...args, mode: 'rdr2', stack: 100 });
  assert.strictEqual(capped.size, 100);
  assert.strictEqual(capped.allIn, true);
});

test('rdr2 mode: fold facing a bet notes NPC raises mean strength, normal mode does not', () => {
  const args = { pot: 100, toCall: 40, bigBlind: 10, stack: 500, equity: 0.1, street: 'turn' };
  const rdr2 = recommend({ ...args, mode: 'rdr2' });
  const normal = recommend(args);
  assert.strictEqual(rdr2.action, 'fold');
  assert.match(rdr2.reason, /NPC raises mean real strength\./);
  assert.strictEqual(normal.action, 'fold');
  assert.ok(!normal.reason.includes('NPC'));
});

test('rdr2 mode: all-in call notes NPCs rarely fold with a hand; unknown mode throws', () => {
  const args = { pot: 200, toCall: 100, bigBlind: 10, stack: 100, equity: 0.9, street: 'turn' };
  const rdr2 = recommend({ ...args, mode: 'rdr2' });
  assert.strictEqual(rdr2.action, 'call');
  assert.strictEqual(rdr2.allIn, true);
  assert.match(rdr2.reason, /NPCs rarely fold with a hand\./);
  assert.throws(() => recommend({ ...args, mode: 'chaos' }), RangeError);
});
