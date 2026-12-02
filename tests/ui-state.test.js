import { test } from 'node:test';
import assert from 'node:assert';
import {
  PRESETS,
  createState,
  toggleCard,
  streetOf,
  validBoardSize,
  applyPreset,
  newHand,
  parseMoney,
  formatMoney,
  canCompute,
  formatAdvice,
  cardMarkup,
  setMode,
  addChips,
  chipsCall,
  chipsBet,
} from '../src/ui-state.js';
import { assist } from '../src/assist.js';
import { parseCard } from '../src/cards.js';

test('PRESETS exposes the five specced locations in cents', () => {
  assert.deepStrictEqual(Object.keys(PRESETS), ['camp', 'flatneck', 'valentine', 'saintdenis', 'custom']);
  assert.deepStrictEqual(PRESETS.camp, { id: 'camp', name: 'Camp', bigBlind: 4, buyIn: 250 });
  assert.deepStrictEqual(PRESETS.saintdenis, { id: 'saintdenis', name: 'Saint Denis Saloon', bigBlind: 10, buyIn: 500 });
});

test('createState builds a fresh table from a preset', () => {
  const s = createState('valentine');
  assert.deepStrictEqual(s, {
    presetId: 'valentine',
    hole: [],
    board: [],
    opponents: 1,
    pot: 0,
    toCall: 0,
    stack: 250,
    bigBlind: 5,
    mode: 'normal',
  });
});

test('toggleCard fills hole slots first, then board slots in order', () => {
  let s = createState('camp');
  s = toggleCard(s, 'As');
  s = toggleCard(s, 'Kd');
  assert.deepStrictEqual(s.hole, ['As', 'Kd']);
  assert.deepStrictEqual(s.board, []);
  s = toggleCard(s, 'Qh');
  s = toggleCard(s, 'Jc');
  s = toggleCard(s, 'Ts');
  s = toggleCard(s, '9d');
  s = toggleCard(s, '2c');
  assert.deepStrictEqual(s.board, ['Qh', 'Jc', 'Ts', '9d', '2c']);
  assert.strictEqual(s.hole.length + s.board.length, 7);
});

test('toggleCard on a selected card removes it and frees the slot', () => {
  let s = createState('camp');
  s = toggleCard(s, 'As');
  s = toggleCard(s, 'Kd');
  s = toggleCard(s, 'Qh');
  s = toggleCard(s, 'As');
  assert.deepStrictEqual(s.hole, ['Kd']);
  assert.deepStrictEqual(s.board, ['Qh']);
  s = toggleCard(s, 'Qh');
  assert.deepStrictEqual(s.hole, ['Kd']);
  assert.deepStrictEqual(s.board, []);
  s = toggleCard(s, '7h');
  assert.deepStrictEqual(s.hole, ['Kd', '7h']);
});

test('toggleCard never duplicates and never exceeds 7 cards', () => {
  let s = createState('camp');
  for (const id of ['As', 'Kd', 'Qh', 'Jc', 'Ts', '9d', '2c']) s = toggleCard(s, id);
  assert.strictEqual(s.hole.length + s.board.length, 7);
  const after = toggleCard(s, '3h');
  assert.strictEqual(after.hole.length + after.board.length, 7);
  assert.ok(!after.hole.includes('3h') && !after.board.includes('3h'));
  s = toggleCard(s, '2c');
  assert.deepStrictEqual(s.board, ['Qh', 'Jc', 'Ts', '9d']);
});

test('streetOf maps board counts to street names', () => {
  assert.strictEqual(streetOf(0), 'Pre-Flop');
  assert.strictEqual(streetOf(3), 'Flop');
  assert.strictEqual(streetOf(4), 'Turn');
  assert.strictEqual(streetOf(5), 'River');
  assert.strictEqual(streetOf(1), null);
  assert.strictEqual(streetOf(2), null);
});

test('validBoardSize accepts 0, 3, 4, 5 only', () => {
  for (const n of [0, 3, 4, 5]) assert.ok(validBoardSize(n), `expected ${n} valid`);
  for (const n of [1, 2, 6, -1]) assert.ok(!validBoardSize(n), `expected ${n} invalid`);
});

test('applyPreset swaps blinds/stack and resets pot/toCall, keeps cards and opponents', () => {
  let s = createState('camp');
  s = { ...s, hole: ['As', 'Kd'], board: ['Qh', 'Jc', 'Ts'], opponents: 3, pot: 120, toCall: 8, stack: 250 };
  const next = applyPreset(s, 'saintdenis');
  assert.strictEqual(next.presetId, 'saintdenis');
  assert.strictEqual(next.bigBlind, 10);
  assert.strictEqual(next.stack, 500);
  assert.strictEqual(next.pot, 0);
  assert.strictEqual(next.toCall, 0);
  assert.deepStrictEqual(next.hole, ['As', 'Kd']);
  assert.deepStrictEqual(next.board, ['Qh', 'Jc', 'Ts']);
  assert.strictEqual(next.opponents, 3);
});

test('newHand clears cards and pot but keeps preset, opponents and stack', () => {
  let s = createState('flatneck');
  s = { ...s, hole: ['As', 'Kd'], board: ['Qh'], opponents: 4, pot: 90, toCall: 5 };
  const next = newHand(s);
  assert.deepStrictEqual(next.hole, []);
  assert.deepStrictEqual(next.board, []);
  assert.strictEqual(next.pot, 0);
  assert.strictEqual(next.toCall, 0);
  assert.strictEqual(next.presetId, 'flatneck');
  assert.strictEqual(next.opponents, 4);
  assert.strictEqual(next.stack, 250);
  assert.strictEqual(next.bigBlind, 5);
});

test('parseMoney converts accepted formats to integer cents', () => {
  assert.strictEqual(parseMoney('1.5'), 150);
  assert.strictEqual(parseMoney('.5'), 50);
  assert.strictEqual(parseMoney('.50'), 50);
  assert.strictEqual(parseMoney('2'), 200);
  assert.strictEqual(parseMoney('$2.50'), 250);
  assert.strictEqual(parseMoney('$ 1 000'), 100000);
  assert.strictEqual(parseMoney('0.005'), 1);
  assert.strictEqual(parseMoney('0.004'), 0);
  assert.strictEqual(parseMoney('0'), 0);
  assert.strictEqual(parseMoney('$0.01'), 1);
});

test('parseMoney rejects garbage and negatives with RangeError', () => {
  for (const bad of ['abc', '-1', '', '.', '1.2.3', '$', '12a', '$-2']) {
    assert.throws(() => parseMoney(bad), RangeError, `expected RangeError for ${JSON.stringify(bad)}`);
  }
});

test('formatMoney always renders two decimals', () => {
  assert.strictEqual(formatMoney(250), '$2.50');
  assert.strictEqual(formatMoney(5), '$0.05');
  assert.strictEqual(formatMoney(0), '$0.00');
  assert.strictEqual(formatMoney(100000), '$1000.00');
});

test('canCompute gates on hole cards, board size, opponents and stack', () => {
  let s = createState('camp');
  assert.ok(!canCompute(s));
  s = toggleCard(s, 'As');
  assert.ok(!canCompute(s));
  s = toggleCard(s, 'Kd');
  assert.ok(canCompute(s));
  s = toggleCard(s, 'Qh');
  assert.ok(!canCompute(s), 'mid-deal board of 1 is not computable');
  s = toggleCard(s, 'Jc');
  assert.ok(!canCompute(s), 'mid-deal board of 2 is not computable');
  s = toggleCard(s, 'Ts');
  assert.ok(canCompute(s));
  assert.ok(!canCompute({ ...s, opponents: 0 }));
  assert.ok(!canCompute({ ...s, opponents: 5 }));
  assert.ok(!canCompute({ ...s, stack: 0 }));
  assert.ok(!canCompute({ ...s, pot: -1 }));
  assert.ok(!canCompute({ ...s, toCall: -1 }));
  assert.ok(canCompute({ ...s, board: ['Qh', 'Jc', 'Ts', '9d', '2c'] }));
});

test('formatAdvice renders every field from a seeded assist() result', () => {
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
  const advice = formatAdvice(result, { boardCount: 3, toCall: 20 });
  assert.strictEqual(advice.street, 'Flop');
  assert.strictEqual(advice.handName, 'Straight Flush');
  assert.strictEqual(advice.drawsText, '');
  assert.strictEqual(
    advice.equityLine,
    `Win ${Math.round(result.equity.win * 100)}% · Tie ${Math.round(result.equity.tie * 100)}% · Lose ${Math.round(result.equity.lose * 100)}%`,
  );
  assert.strictEqual(advice.potOddsLine, `Pot odds ${Math.round((20 / 220) * 100)}%`);
  assert.strictEqual(advice.action, 'raise');
  assert.strictEqual(advice.sizeText, 'Raise to $0.60');
  assert.strictEqual(advice.reasonText, result.recommendation.reason);
});

test('setMode switches mode and rejects unknown modes; newHand/applyPreset keep it', () => {
  let s = createState('camp');
  assert.strictEqual(s.mode, 'normal');
  s = setMode(s, 'rdr2');
  assert.strictEqual(s.mode, 'rdr2');
  assert.throws(() => setMode(s, 'chaos'), RangeError);
  s = newHand(s);
  assert.strictEqual(s.mode, 'rdr2');
  s = applyPreset(s, 'valentine');
  assert.strictEqual(s.mode, 'rdr2');
  s = setMode(s, 'normal');
  assert.strictEqual(s.mode, 'normal');
});

test('cardMarkup renders an img pointing at the card asset with a label alt', () => {
  assert.strictEqual(cardMarkup(parseCard('As')), '<img src="assets/cards/As.svg" alt="A♠">');
  assert.strictEqual(cardMarkup(parseCard('Kh')), '<img src="assets/cards/Kh.svg" alt="K♥">');
  assert.strictEqual(cardMarkup(parseCard('Td')), '<img src="assets/cards/Td.svg" alt="10♦">');
  assert.strictEqual(cardMarkup(parseCard('9c')), '<img src="assets/cards/9c.svg" alt="9♣">');
});

test('formatAdvice renders pre-flop check and call variants', () => {
  const preflop = assist({
    holeIds: '7c 2d',
    boardIds: '',
    opponents: 1,
    pot: 30,
    toCall: 0,
    bigBlind: 10,
    stack: 200,
    iterations: 1000,
    seed: 5,
  });
  const checkAdvice = formatAdvice(preflop, { boardCount: 0, toCall: 0 });
  assert.strictEqual(checkAdvice.street, 'Pre-Flop');
  assert.strictEqual(checkAdvice.handName, '7-2 High');
  assert.strictEqual(checkAdvice.action, 'check');
  assert.strictEqual(checkAdvice.sizeText, '');

  const facingBet = assist({
    holeIds: '9h 8s',
    boardIds: '2c 7h Js',
    opponents: 2,
    pot: 100,
    toCall: 30,
    bigBlind: 10,
    stack: 500,
    iterations: 2000,
    seed: 1,
  });
  const callAdvice = formatAdvice(facingBet, { boardCount: 3, toCall: 30 });
  assert.strictEqual(callAdvice.action, 'call');
  assert.strictEqual(callAdvice.sizeText, 'Call $0.30');
  assert.strictEqual(callAdvice.drawsText, 'Gutshot (4 outs)');
});

test('addChips adds a non-negative safe integer to the pot without mutating state', () => {
  const s = { ...createState('camp'), pot: 100 };
  const next = addChips(s, 40);
  assert.strictEqual(next.pot, 140);
  assert.strictEqual(s.pot, 100);
  assert.strictEqual(addChips(s, 0).pot, 100);
  const other = { ...next, toCall: 8 };
  assert.strictEqual(addChips(other, 5).toCall, 8);
});

test('addChips rejects negatives, fractions and unsafe integers with RangeError', () => {
  const s = createState('camp');
  for (const bad of [-1, -100, 1.5, '40', NaN, Infinity, 2 ** 53, null, undefined]) {
    assert.throws(() => addChips(s, bad), RangeError, `expected RangeError for ${String(bad)}`);
  }
});

test('chipsCall moves toCall from stack into the pot and clears toCall', () => {
  const s = { ...createState('camp'), stack: 250, pot: 60, toCall: 40 };
  const next = chipsCall(s);
  assert.strictEqual(next.stack, 210);
  assert.strictEqual(next.pot, 100);
  assert.strictEqual(next.toCall, 0);
  assert.strictEqual(s.stack, 250, 'input state not mutated');
  assert.strictEqual(chipsCall({ ...s, toCall: 0 }).pot, 60);
});

test('chipsCall rejects negative or over-stack toCall with RangeError', () => {
  const s = { ...createState('camp'), stack: 100, toCall: 40 };
  assert.throws(() => chipsCall({ ...s, toCall: -1 }), RangeError);
  assert.throws(() => chipsCall({ ...s, toCall: 101 }), RangeError);
  assert.throws(() => chipsCall({ ...s, toCall: 1.5 }), RangeError);
  assert.doesNotThrow(() => chipsCall({ ...s, toCall: 100 }));
});

test('chipsBet moves a positive amount from stack into the pot', () => {
  const s = { ...createState('camp'), stack: 250, pot: 60 };
  const next = chipsBet(s, 80);
  assert.strictEqual(next.stack, 170);
  assert.strictEqual(next.pot, 140);
  assert.strictEqual(next.toCall, s.toCall, 'toCall untouched');
  assert.strictEqual(s.pot, 60, 'input state not mutated');
  assert.doesNotThrow(() => chipsBet(s, 250));
});

test('chipsBet rejects non-positive, fractional or over-stack amounts with RangeError', () => {
  const s = { ...createState('camp'), stack: 100 };
  for (const bad of [0, -5, 1.5, '80', NaN, Infinity, 101, 2 ** 53, null, undefined]) {
    assert.throws(() => chipsBet(s, bad), RangeError, `expected RangeError for ${String(bad)}`);
  }
});
