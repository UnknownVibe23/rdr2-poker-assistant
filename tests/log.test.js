import { test } from 'node:test';
import assert from 'node:assert';
import {
  createLog,
  addEntry,
  netTotal,
  exportText,
  clearLog,
  formatEntryLine,
} from '../src/log.js';

function sampleEntry(overrides = {}) {
  return {
    ts: 1700000000000,
    location: 'camp',
    opponents: 2,
    mode: 'normal',
    holeIds: ['As', 'Kh'],
    boardIds: ['Qh', 'Jc', 'Ts'],
    street: 'Flop',
    adviceAction: 'bet',
    adviceSize: 60,
    outcome: 'won',
    netCents: 180,
    ...overrides,
  };
}

test('createLog returns an empty log with seq 0', () => {
  assert.deepStrictEqual(createLog(), { entries: [], seq: 0 });
});

test('addEntry appends with sequential ids and does not mutate the input log', () => {
  const log = createLog();
  const log1 = addEntry(log, sampleEntry());
  const log2 = addEntry(log1, sampleEntry({ outcome: 'lost', netCents: -40, adviceAction: 'call', adviceSize: null }));
  assert.strictEqual(log.entries.length, 0);
  assert.strictEqual(log.seq, 0);
  assert.strictEqual(log1.seq, 1);
  assert.strictEqual(log1.entries[0].id, 1);
  assert.strictEqual(log2.seq, 2);
  assert.deepStrictEqual(log2.entries.map((e) => e.id), [1, 2]);
  assert.strictEqual(log2.entries[0].outcome, 'won');
  assert.strictEqual(log2.entries[1].outcome, 'lost');
});

test('addEntry rejects a bad outcome with RangeError', () => {
  const log = createLog();
  for (const bad of ['WIN', 'won ', 'fold', '', null, undefined, 1]) {
    assert.throws(() => addEntry(log, sampleEntry({ outcome: bad })), RangeError, `expected RangeError for outcome ${JSON.stringify(bad)}`);
  }
  for (const ok of ['won', 'lost', 'folded']) {
    assert.doesNotThrow(() => addEntry(log, sampleEntry({ outcome: ok })));
  }
});

test('addEntry rejects non-integer or unsafe netCents with RangeError', () => {
  const log = createLog();
  for (const bad of [1.5, '100', NaN, Infinity, null, undefined, 2 ** 53]) {
    assert.throws(() => addEntry(log, sampleEntry({ netCents: bad })), RangeError, `expected RangeError for netCents ${String(bad)}`);
  }
  assert.doesNotThrow(() => addEntry(log, sampleEntry({ netCents: -250 })));
  assert.doesNotThrow(() => addEntry(log, sampleEntry({ netCents: 0 })));
});

test('addEntry rejects wrong hole counts and invalid card ids', () => {
  const log = createLog();
  assert.throws(() => addEntry(log, sampleEntry({ holeIds: ['As'] })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ holeIds: ['As', 'Kh', 'Qd'] })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ holeIds: 'As Kh' })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ holeIds: ['As', 'XX'] })));
  assert.throws(() => addEntry(log, sampleEntry({ holeIds: ['As', '1x'] })));
  assert.throws(() => addEntry(log, sampleEntry({ boardIds: ['Qh', 'ZZ'] })));
  assert.doesNotThrow(() => addEntry(log, sampleEntry({ holeIds: ['10s', '2d'], boardIds: [] })));
});

test('addEntry validates street, ts, mode, location, opponents, advice fields', () => {
  const log = createLog();
  assert.throws(() => addEntry(log, sampleEntry({ street: '' })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ street: 3 })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ ts: 'now' })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ ts: NaN })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ mode: 'chaos' })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ location: '' })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ opponents: 0 })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ adviceAction: '' })), RangeError);
  assert.throws(() => addEntry(log, sampleEntry({ adviceSize: 1.5 })), RangeError);
  assert.doesNotThrow(() => addEntry(log, sampleEntry({ mode: 'rdr2', adviceSize: null })));
});

test('netTotal sums signed netCents', () => {
  let log = createLog();
  assert.strictEqual(netTotal(log), 0);
  log = addEntry(log, sampleEntry({ netCents: 180 }));
  log = addEntry(log, sampleEntry({ netCents: -40 }));
  log = addEntry(log, sampleEntry({ netCents: -500 }));
  assert.strictEqual(netTotal(log), -360);
});

test('formatEntryLine renders the exact row shape with separators and money', () => {
  const line = formatEntryLine({ id: 6, ...sampleEntry() });
  assert.strictEqual(line, '#6 FLOP · A♠ K♥ · advised BET $0.60 · WON +$1.80');
  const noSize = formatEntryLine({ id: 2, ...sampleEntry({ holeIds: ['7c', '2d'], boardIds: [], street: 'Pre-Flop', adviceAction: 'call', adviceSize: null, outcome: 'lost', netCents: -120 }) });
  assert.strictEqual(noSize, '#2 PRE-FLOP · 7♣ 2♦ · advised CALL · LOST -$1.20');
});

test('exportText renders the exact header and one line per entry, newest last', () => {
  let log = createLog();
  log = addEntry(log, sampleEntry());
  log = addEntry(log, sampleEntry({ holeIds: ['7c', '2d'], boardIds: [], street: 'Pre-Flop', adviceAction: 'call', adviceSize: null, outcome: 'lost', netCents: -120 }));
  const text = exportText(log);
  assert.strictEqual(
    text,
    'RDR2 Poker session\n'
    + 'Hands: 2 · Net: +$0.60\n'
    + '\n'
    + '#1 FLOP · A♠ K♥ · advised BET $0.60 · WON +$1.80\n'
    + '#2 PRE-FLOP · 7♣ 2♦ · advised CALL · LOST -$1.20\n',
  );
  assert.ok(text.includes('Hands: 2'));
  assert.ok(text.includes(' · '));
});

test('exportText shows a negative net with a minus sign and zero hands when empty', () => {
  let log = createLog();
  log = addEntry(log, sampleEntry({ outcome: 'folded', netCents: -4, adviceAction: 'fold', adviceSize: null }));
  const text = exportText(log);
  assert.ok(text.includes('Hands: 1 · Net: -$0.04'));
  assert.ok(text.includes('FOLDED -$0.04'));
  assert.strictEqual(exportText(createLog()), 'RDR2 Poker session\nHands: 0 · Net: +$0.00\n\n');
});

test('clearLog returns a fresh empty log', () => {
  let log = createLog();
  log = addEntry(log, sampleEntry());
  const cleared = clearLog();
  assert.deepStrictEqual(cleared, { entries: [], seq: 0 });
  assert.strictEqual(netTotal(cleared), 0);
});
