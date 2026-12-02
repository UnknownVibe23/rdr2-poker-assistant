import { cardLabel } from './cards.js';

export function cardMarkup(card) {
  return `<img src="assets/cards/${card.id}.svg" alt="${cardLabel(card)}">`;
}

export const PRESETS = {
  camp:      { id: 'camp',      name: 'Camp',               bigBlind: 4,   buyIn: 250 },
  flatneck:  { id: 'flatneck',  name: 'Flatneck Station',   bigBlind: 5,   buyIn: 250 },
  valentine: { id: 'valentine', name: 'Valentine Saloon',   bigBlind: 5,   buyIn: 250 },
  saintdenis:{ id: 'saintdenis',name: 'Saint Denis Saloon', bigBlind: 10,  buyIn: 500 },
  custom:    { id: 'custom',    name: 'Custom Table',       bigBlind: 10,  buyIn: 500 },
};

export function createState(presetId) {
  const preset = PRESETS[presetId] ?? PRESETS.custom;
  return {
    presetId: preset.id,
    hole: [],
    board: [],
    opponents: 1,
    pot: 0,
    toCall: 0,
    stack: preset.buyIn,
    bigBlind: preset.bigBlind,
    mode: 'normal',
  };
}

export function setMode(state, mode) {
  if (mode !== 'normal' && mode !== 'rdr2') {
    throw new RangeError(`mode must be 'normal' or 'rdr2', got ${String(mode)}`);
  }
  return { ...state, mode };
}

export function toggleCard(state, cardId) {
  if (state.hole.includes(cardId)) {
    return { ...state, hole: state.hole.filter((c) => c !== cardId) };
  }
  if (state.board.includes(cardId)) {
    return { ...state, board: state.board.filter((c) => c !== cardId) };
  }
  if (state.hole.length < 2) {
    return { ...state, hole: [...state.hole, cardId] };
  }
  if (state.board.length < 5) {
    return { ...state, board: [...state.board, cardId] };
  }
  return state;
}

export function streetOf(boardCount) {
  switch (boardCount) {
    case 0: return 'Pre-Flop';
    case 3: return 'Flop';
    case 4: return 'Turn';
    case 5: return 'River';
    default: return null;
  }
}

export function validBoardSize(boardCount) {
  return boardCount === 0 || boardCount === 3 || boardCount === 4 || boardCount === 5;
}

export function applyPreset(state, presetId) {
  const preset = PRESETS[presetId] ?? PRESETS.custom;
  return {
    ...state,
    presetId: preset.id,
    bigBlind: preset.bigBlind,
    stack: preset.buyIn,
    pot: 0,
    toCall: 0,
  };
}

export function newHand(state) {
  return { ...state, hole: [], board: [], pot: 0, toCall: 0 };
}

export function addChips(state, cents) {
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new RangeError(`cents must be a safe integer >= 0, got ${String(cents)}`);
  }
  return { ...state, pot: state.pot + cents };
}

export function chipsCall(state) {
  if (!Number.isSafeInteger(state.toCall) || state.toCall < 0) {
    throw new RangeError(`toCall must be a safe integer >= 0, got ${String(state.toCall)}`);
  }
  if (state.toCall > state.stack) {
    throw new RangeError(`toCall ${state.toCall} exceeds stack ${state.stack}`);
  }
  return {
    ...state,
    stack: state.stack - state.toCall,
    pot: state.pot + state.toCall,
    toCall: 0,
  };
}

export function chipsBet(state, amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError(`amount must be a safe positive integer, got ${String(amount)}`);
  }
  if (amount > state.stack) {
    throw new RangeError(`amount ${amount} exceeds stack ${state.stack}`);
  }
  return { ...state, stack: state.stack - amount, pot: state.pot + amount };
}

export function parseMoney(str) {
  if (typeof str !== 'string') {
    throw new RangeError(`invalid money value: ${String(str)}`);
  }
  const cleaned = str.replace(/[$\s]/g, '');
  if (!/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '' || cleaned === '.') {
    throw new RangeError(`invalid money value: ${str}`);
  }
  const [intPart, decPart = ''] = cleaned.split('.');
  const digits = decPart.padEnd(3, '0').slice(0, 3);
  const roundUp = Number(digits[2]) >= 5 ? 1 : 0;
  const cents = Number(intPart || '0') * 100 + Number(digits[0]) * 10 + Number(digits[1]) + roundUp;
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new RangeError(`invalid money value: ${str}`);
  }
  return cents;
}

export function formatMoney(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(cents));
  return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function canCompute(state) {
  return state.hole.length === 2
    && validBoardSize(state.board.length)
    && Number.isInteger(state.opponents) && state.opponents >= 1 && state.opponents <= 4
    && state.pot >= 0
    && state.toCall >= 0
    && state.stack > 0;
}

function pct(x) {
  return Math.round(x * 100);
}

export function formatAdvice(result, { boardCount = 0, toCall = 0 } = {}) {
  const rec = result.recommendation;
  let sizeText = '';
  if (rec.action === 'call') {
    sizeText = rec.allIn ? `All-In ${formatMoney(toCall)}` : `Call ${formatMoney(toCall)}`;
  } else if ((rec.action === 'bet' || rec.action === 'raise') && rec.size != null) {
    const verb = rec.action === 'bet' ? 'Bet' : 'Raise to';
    sizeText = `${verb} ${formatMoney(rec.size)}${rec.allIn ? ' (all-in)' : ''}`;
  }
  return {
    street: streetOf(boardCount),
    handName: result.hand.name,
    drawsText: result.draws.map((d) => `${d.name} (${d.outs} outs)`).join(' · '),
    equityLine: `Win ${pct(result.equity.win)}% · Tie ${pct(result.equity.tie)}% · Lose ${pct(result.equity.lose)}%`,
    potOddsLine: `Pot odds ${pct(result.potOddsFraction)}%`,
    action: rec.action,
    sizeText,
    reasonText: rec.reason,
  };
}
