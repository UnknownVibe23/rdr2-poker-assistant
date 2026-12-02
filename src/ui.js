import { assist } from './assist.js';
import { parseCard } from './cards.js';
import {
  createTracker,
  startSession,
  startHand,
  resolveHand,
  sessionNet,
  historyText,
} from './tracker.js';
import {
  PRESETS,
  createState,
  toggleCard,
  streetOf,
  applyPreset,
  newHand,
  setMode,
  addChips,
  chipsCall,
  chipsBet,
  cardMarkup,
  parseMoney,
  formatMoney,
  canCompute,
  formatAdvice,
} from './ui-state.js';

let state = createState('camp');
let lastResult = null;

const TRACKER_KEY = 'rdr2-poker-tracker-v1';

function isValidTracker(value) {
  return Boolean(value) && typeof value === 'object'
    && Array.isArray(value.history)
    && value.history.every((e) => e && typeof e === 'object'
      && Number.isInteger(e.id)
      && typeof e.outcome === 'string'
      && Number.isSafeInteger(e.net))
    && (value.sessionStart === null || typeof value.sessionStart === 'number')
    && (value.handStart === null || typeof value.handStart === 'number');
}

function freshTracker() {
  return startSession(createTracker(), state.stack);
}

function loadTracker() {
  try {
    const raw = localStorage.getItem(TRACKER_KEY);
    if (!raw) return freshTracker();
    const parsed = JSON.parse(raw);
    return isValidTracker(parsed) ? parsed : freshTracker();
  } catch {
    return freshTracker();
  }
}

let tracker = loadTracker();

function saveTracker() {
  try {
    localStorage.setItem(TRACKER_KEY, JSON.stringify(tracker));
  } catch {
    // storage full or unavailable; the in-memory tracker still works
  }
}

const $ = (id) => document.getElementById(id);

const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];

function buildPicker() {
  const picker = $('picker');
  for (const row of picker.querySelectorAll('.suit-row')) {
    const suit = row.dataset.suit;
    for (const rank of RANKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.cardId = rank + suit;
      btn.innerHTML = cardMarkup(parseCard(rank + suit));
      btn.classList.add('suit-' + suit);
      btn.addEventListener('click', () => {
        state = toggleCard(state, btn.dataset.cardId);
        render();
        scheduleCompute();
      });
      row.appendChild(btn);
    }
  }
}

function buildLocationSelect() {
  const select = $('location');
  for (const preset of Object.values(PRESETS)) {
    const option = document.createElement('option');
    option.value = preset.id;
    option.textContent = preset.name;
    select.appendChild(option);
  }
  select.value = state.presetId;
  select.addEventListener('change', () => {
    state = applyPreset(state, select.value);
    tracker = startSession(tracker, state.stack);
    saveTracker();
    syncMoneyInputs();
    render();
    scheduleCompute();
  });
}

function wireOpponents() {
  for (const btn of $('opponents').querySelectorAll('button')) {
    btn.addEventListener('click', () => {
      state = { ...state, opponents: Number(btn.dataset.opp) };
      render();
      scheduleCompute();
    });
  }
}

function wireModeToggle() {
  for (const btn of $('mode-toggle').querySelectorAll('button')) {
    btn.addEventListener('click', () => {
      state = setMode(state, btn.dataset.mode);
      render();
      scheduleCompute();
    });
  }
}

const MONEY_FIELDS = [
  { id: 'pot', key: 'pot' },
  { id: 'to-call', key: 'toCall' },
  { id: 'stack', key: 'stack' },
];

function wireMoneyInputs() {
  for (const { id, key } of MONEY_FIELDS) {
    const input = $(id);
    input.addEventListener('change', () => {
      try {
        const cents = parseMoney(input.value);
        state = { ...state, [key]: cents };
        input.classList.remove('invalid');
      } catch {
        input.classList.add('invalid');
        input.value = formatMoney(state[key]);
      }
      render();
      scheduleCompute();
    });
    input.addEventListener('blur', () => {
      input.value = formatMoney(state[key]);
      input.classList.remove('invalid');
    });
  }
}

function wireSlots() {
  for (const slot of document.querySelectorAll('.slot')) {
    slot.addEventListener('click', () => {
      const cardId = slot.dataset.filled;
      if (!cardId) return;
      state = toggleCard(state, cardId);
      render();
      scheduleCompute();
    });
  }
}

function syncMoneyInputs() {
  for (const { id, key } of MONEY_FIELDS) {
    $(id).value = formatMoney(state[key]);
    $(id).classList.remove('invalid');
  }
}

function renderSlots() {
  const nextKind = state.hole.length < 2 ? 'hole' : 'board';
  const nextIndex = nextKind === 'hole' ? state.hole.length : state.board.length;
  for (const slot of document.querySelectorAll('.slot')) {
    const list = slot.dataset.kind === 'hole' ? state.hole : state.board;
    const cardId = list[Number(slot.dataset.index)] ?? null;
    slot.dataset.filled = cardId ?? '';
    if (cardId) {
      const card = parseCard(cardId);
      slot.innerHTML = cardMarkup(card);
      slot.classList.add('filled');
      slot.classList.remove('suit-s', 'suit-h', 'suit-d', 'suit-c');
      slot.classList.add('suit-' + card.suit);
    } else {
      slot.textContent = '';
      slot.classList.remove('filled');
      slot.classList.remove('suit-s', 'suit-h', 'suit-d', 'suit-c');
    }
    const isNext = !cardId && slot.dataset.kind === nextKind && Number(slot.dataset.index) === nextIndex;
    slot.classList.toggle('next', isNext);
  }
  $('street').textContent = streetOf(state.board.length) ?? 'Mid-deal';
}

function renderPicker() {
  const used = new Set([...state.hole, ...state.board]);
  const full = used.size >= 7;
  for (const btn of $('picker').querySelectorAll('button')) {
    const id = btn.dataset.cardId;
    const selected = used.has(id);
    btn.classList.toggle('selected', selected);
    btn.disabled = full && !selected;
  }
}

function renderTable() {
  for (const btn of $('opponents').querySelectorAll('button')) {
    btn.classList.toggle('active', Number(btn.dataset.opp) === state.opponents);
  }
  for (const btn of $('mode-toggle').querySelectorAll('button')) {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  }
  if ($('location').value !== state.presetId) {
    $('location').value = state.presetId;
  }
}

function renderAdviceIdle() {
  $('adv-body').hidden = true;
  const empty = $('adv-empty');
  empty.hidden = false;
  if (state.hole.length < 2) {
    empty.textContent = 'Pick your two hole cards to begin.';
  } else if (state.board.length === 1 || state.board.length === 2) {
    empty.textContent = 'Complete the flop first.';
  } else {
    empty.textContent = 'Pick your two hole cards to begin.';
  }
}

function renderAdvice(advice) {
  $('adv-empty').hidden = true;
  $('adv-body').hidden = false;
  $('adv-street').textContent = advice.street ?? '';
  $('adv-hand').textContent = `Your hand: ${advice.handName}`;
  $('adv-draws').textContent = advice.drawsText || 'No draws';
  $('adv-equity').textContent = lastResult ? `${Math.round(lastResult.equity.equity * 100)}%` : '';
  if (lastResult) {
    document.querySelector('.wtl-win').style.width = `${lastResult.equity.win * 100}%`;
    document.querySelector('.wtl-tie').style.width = `${lastResult.equity.tie * 100}%`;
    document.querySelector('.wtl-lose').style.width = `${lastResult.equity.lose * 100}%`;
  }
  $('adv-line').textContent = advice.equityLine;
  $('adv-pot').textContent = advice.potOddsLine;
  const badge = $('adv-action');
  badge.className = 'action-badge ' + advice.action;
  badge.textContent = advice.action.toUpperCase();
  if (lastResult && lastResult.recommendation.allIn) {
    const suffix = document.createElement('span');
    suffix.className = 'allin';
    suffix.textContent = ' ALL-IN';
    badge.appendChild(suffix);
  }
  $('adv-size').textContent = advice.sizeText;
  $('adv-reason').textContent = advice.reasonText;
}

function renderMove() {
  const callBtn = $('move-call');
  if (state.toCall > 0 && state.toCall <= state.stack) {
    callBtn.disabled = false;
    callBtn.textContent = `Call ${formatMoney(state.toCall)}`;
  } else {
    callBtn.disabled = true;
    callBtn.textContent = state.toCall > state.stack ? 'All-In' : 'Call';
  }
  const rec = lastResult ? lastResult.recommendation : null;
  $('move-bet').textContent = rec && rec.action === 'raise' ? 'Raise' : rec && rec.action === 'bet' ? 'Bet' : 'Bet/Raise';
  let amount = null;
  try {
    amount = parseMoney($('move-amount').value);
  } catch {
    amount = null;
  }
  $('move-bet').disabled = amount === null || amount <= 0 || amount > state.stack;
  $('resolve-row').hidden = state.hole.length === 0;
}

function renderTracker() {
  const net = sessionNet(tracker, state.stack);
  const netLine = $('session-net-line');
  const hands = tracker.history.length;
  netLine.textContent = `Session net: ${net >= 0 ? '+' : ''}${formatMoney(net)} · ${hands} hand${hands === 1 ? '' : 's'}`;
  netLine.classList.toggle('pos', net >= 0);
  netLine.classList.toggle('neg', net < 0);
  const list = $('history-list');
  list.innerHTML = '';
  const text = historyText(tracker);
  if (text) {
    for (const line of text.split('\n')) {
      const row = document.createElement('div');
      row.className = 'log-row';
      row.textContent = line;
      list.appendChild(row);
    }
  }
}

function render() {
  renderSlots();
  renderPicker();
  renderTable();
  renderMove();
  renderTracker();
}

let computeTimer = null;

function scheduleCompute() {
  clearTimeout(computeTimer);
  computeTimer = setTimeout(compute, 200);
}

function compute() {
  if (!canCompute(state)) {
    lastResult = null;
    renderAdviceIdle();
    renderMove();
    return;
  }
  lastResult = assist({
    holeIds: state.hole.join(' '),
    boardIds: state.board.join(' '),
    opponents: state.opponents,
    pot: state.pot,
    toCall: state.toCall,
    bigBlind: state.bigBlind,
    stack: state.stack,
    iterations: 10000,
    seed: Math.floor(Math.random() * 4294967295),
    mode: state.mode,
  });
  renderAdvice(formatAdvice(lastResult, { boardCount: state.board.length, toCall: state.toCall }));
  if (lastResult.recommendation.size != null) {
    $('move-amount').value = formatMoney(lastResult.recommendation.size);
    $('move-amount').classList.remove('invalid');
  }
  renderMove();
}

function doNewHand() {
  state = newHand(state);
  tracker = startHand(tracker, state.stack);
  saveTracker();
  syncMoneyInputs();
  render();
  scheduleCompute();
}

buildPicker();
buildLocationSelect();
wireOpponents();
wireModeToggle();
wireMoneyInputs();
wireSlots();
syncMoneyInputs();

$('new-hand').addEventListener('click', doNewHand);

$('to-call-sb').addEventListener('click', () => {
  state = { ...state, toCall: Math.round(state.bigBlind / 2) };
  syncMoneyInputs();
  render();
  scheduleCompute();
});

$('to-call-bb').addEventListener('click', () => {
  state = { ...state, toCall: state.bigBlind };
  syncMoneyInputs();
  render();
  scheduleCompute();
});

$('pot-sbbb').addEventListener('click', () => {
  state = addChips(state, Math.round(state.bigBlind * 1.5));
  syncMoneyInputs();
  render();
  scheduleCompute();
});

$('move-fold').addEventListener('click', () => {
  tracker = resolveHand(tracker, 'folded', state.stack);
  saveTracker();
  doNewHand();
});

$('move-check').addEventListener('click', () => {
  render();
  scheduleCompute();
});

$('move-call').addEventListener('click', () => {
  try {
    state = chipsCall(state);
  } catch {
    return;
  }
  syncMoneyInputs();
  render();
  scheduleCompute();
});

$('move-bet').addEventListener('click', () => {
  let amount;
  try {
    amount = parseMoney($('move-amount').value);
  } catch {
    $('move-amount').classList.add('invalid');
    return;
  }
  try {
    state = chipsBet(state, amount);
  } catch {
    $('move-amount').classList.add('invalid');
    return;
  }
  $('move-amount').classList.remove('invalid');
  syncMoneyInputs();
  render();
  scheduleCompute();
});

$('move-amount').addEventListener('input', renderMove);

$('resolve-won').addEventListener('click', () => {
  state = { ...state, stack: state.stack + state.pot, pot: 0, toCall: 0 };
  tracker = resolveHand(tracker, 'won', state.stack);
  saveTracker();
  doNewHand();
});

$('resolve-lost').addEventListener('click', () => {
  tracker = resolveHand(tracker, 'lost', state.stack);
  saveTracker();
  doNewHand();
});

$('new-session').addEventListener('click', () => {
  if (!window.confirm('Start a new session?')) return;
  tracker = startSession(tracker, state.stack);
  saveTracker();
  render();
});

render();
scheduleCompute();
