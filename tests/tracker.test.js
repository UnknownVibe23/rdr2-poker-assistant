import { test } from 'node:test';
import assert from 'node:assert';
import {
  createTracker,
  startSession,
  startHand,
  resolveHand,
  sessionNet,
  historyText,
} from '../src/tracker.js';

test('createTracker returns an empty tracker with null anchors', () => {
  assert.deepStrictEqual(createTracker(), { history: [], sessionStart: null, handStart: null });
});

test('startSession resets history and anchors session and hand start', () => {
  let t = createTracker();
  t = startSession(t, 250);
  assert.deepStrictEqual(t, { history: [], sessionStart: 250, handStart: 250 });
  t = resolveHand(t, 'won', 300);
  t = startSession(t, 100);
  assert.deepStrictEqual(t, { history: [], sessionStart: 100, handStart: 100 });
  assert.throws(() => startSession(t, 1.5), RangeError);
  assert.throws(() => startSession(t, '250'), RangeError);
});

test('startHand moves only the hand anchor', () => {
  let t = startSession(createTracker(), 250);
  t = resolveHand(t, 'lost', 200);
  t = startHand(t, 200);
  assert.strictEqual(t.sessionStart, 250);
  assert.strictEqual(t.handStart, 200);
  assert.strictEqual(t.history.length, 1);
  assert.throws(() => startHand(t, NaN), RangeError);
});

test('resolveHand appends sequential entries with net = stack - handStart', () => {
  let t = startSession(createTracker(), 250);
  t = startHand(t, 250);
  t = resolveHand(t, 'won', 430);
  t = startHand(t, 430);
  t = resolveHand(t, 'lost', 380);
  t = startHand(t, 380);
  t = resolveHand(t, 'folded', 376);
  assert.deepStrictEqual(t.history, [
    { id: 1, outcome: 'won', net: 180 },
    { id: 2, outcome: 'lost', net: -50 },
    { id: 3, outcome: 'folded', net: -4 },
  ]);
});

test('resolveHand rejects bad outcomes and stacks with RangeError', () => {
  const t = startSession(createTracker(), 250);
  for (const bad of ['WIN', 'fold', '', null, undefined, 1]) {
    assert.throws(() => resolveHand(t, bad, 250), RangeError, `expected RangeError for outcome ${JSON.stringify(bad)}`);
  }
  for (const ok of ['won', 'lost', 'folded']) {
    assert.doesNotThrow(() => resolveHand(t, ok, 250));
  }
  assert.throws(() => resolveHand(t, 'won', 1.5), RangeError);
  assert.throws(() => resolveHand(t, 'won', '250'), RangeError);
});

test('sessionNet is stack minus session start, signed', () => {
  let t = startSession(createTracker(), 250);
  assert.strictEqual(sessionNet(t, 250), 0);
  assert.strictEqual(sessionNet(t, 670), 420);
  assert.strictEqual(sessionNet(t, 180), -70);
});

test('historyText renders newest-first signed lines', () => {
  let t = startSession(createTracker(), 250);
  assert.strictEqual(historyText(t), '');
  t = resolveHand(t, 'won', 430);
  t = startHand(t, 430);
  t = resolveHand(t, 'lost', 380);
  t = startHand(t, 380);
  t = resolveHand(t, 'folded', 376);
  assert.strictEqual(historyText(t), '#3 FOLDED -$0.04\n#2 LOST -$0.50\n#1 WON +$1.80');
});
