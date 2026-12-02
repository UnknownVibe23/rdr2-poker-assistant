import { assist } from './assist.js';
import { parseCard } from './cards.js';
import {
  createLog,
  addEntry,
  netTotal,
  exportText,
  clearLog,
  formatEntryLine,
} from './log.js';
import {
  PRESETS,
  createState,
  toggleCard,
  streetOf,
  applyPreset,
  newHand,
  setMode,
  addChips,
  cardMarkup,
  parseMoney,
  formatMoney,
  canCompute,
  formatAdvice,
} from './ui-state.js';

let state = createState('camp');
let lastResult = null;

const LOG_KEY = 'rdr2-poker-log-v1';
const ENTRY_FIELDS = ['ts', 'location', 'opponents', 'mode', 'holeIds', 'boardIds', 'street', 'adviceAction', 'adviceSize', 'outcome', 'netCents'];

function isValidLog(value) {
  return Boolean(value) && typeof value === 'object'
    && Array.isArray(value.entries)
    && typeof value.seq === 'number'
    && value.entries.every((e) => e && typeof e === 'object' && ENTRY_FIELDS.every((f) => f in e));
}

function loadLog() {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    if (!raw) return createLog();
    const parsed = JSON.parse(raw);
    return isValidLog(parsed) ? parsed : createLog();
  } catch {
    return createLog();
  }
}

let log = loadLog();

function saveLog() {
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
  } catch {
    // storage full or unavailable; the in-memory log still works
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

function renderLog() {
  const net = netTotal(log);
  const netLine = $('log-net-line');
  const hands = log.entries.length;
  netLine.textContent = `Session net: ${net >= 0 ? '+' : ''}${formatMoney(net)} · ${hands} hand${hands === 1 ? '' : 's'}`;
  netLine.classList.toggle('pos', net >= 0);
  netLine.classList.toggle('neg', net < 0);
  const list = $('log-list');
  list.innerHTML = '';
  for (const entry of [...log.entries].reverse()) {
    const row = document.createElement('div');
    row.className = 'log-row';
    row.textContent = formatEntryLine(entry);
    list.appendChild(row);
  }
  $('log-hand').disabled = state.hole.length < 2;
  $('pot-half').disabled = state.pot === 0;
}

function render() {
  renderSlots();
  renderPicker();
  renderTable();
  renderLog();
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
}

buildPicker();
buildLocationSelect();
wireOpponents();
wireModeToggle();
wireMoneyInputs();
wireSlots();
syncMoneyInputs();

$('new-hand').addEventListener('click', () => {
  state = newHand(state);
  syncMoneyInputs();
  render();
  scheduleCompute();
});

$('pot-bb').addEventListener('click', () => {
  state = addChips(state, state.bigBlind);
  syncMoneyInputs();
  render();
  scheduleCompute();
});

$('pot-half').addEventListener('click', () => {
  state = addChips(state, Math.round(state.pot / 2));
  syncMoneyInputs();
  render();
  scheduleCompute();
});

let pendingEntry = null;

function showLogForm() {
  $('log-form').hidden = false;
  for (const btn of $('log-outcome').querySelectorAll('button')) {
    btn.classList.toggle('active', btn.dataset.outcome === pendingEntry.outcome);
  }
  $('log-net').value = '';
  $('log-net').classList.remove('invalid');
}

function hideLogForm() {
  $('log-form').hidden = true;
  pendingEntry = null;
}

$('log-hand').addEventListener('click', () => {
  pendingEntry = {
    ts: Date.now(),
    location: state.presetId,
    opponents: state.opponents,
    mode: state.mode,
    holeIds: [...state.hole],
    boardIds: [...state.board],
    street: streetOf(state.board.length) ?? 'Mid-deal',
    adviceAction: lastResult ? lastResult.recommendation.action : 'none',
    adviceSize: lastResult && lastResult.recommendation.size != null ? lastResult.recommendation.size : null,
    outcome: 'won',
    netCents: 0,
  };
  showLogForm();
});

for (const btn of $('log-outcome').querySelectorAll('button')) {
  btn.addEventListener('click', () => {
    if (!pendingEntry) return;
    for (const b of $('log-outcome').querySelectorAll('button')) {
      b.classList.remove('active');
    }
    btn.classList.add('active');
    pendingEntry.outcome = btn.dataset.outcome;
    const prefill = btn.dataset.outcome === 'won'
      ? state.pot
      : Math.max(state.toCall, state.bigBlind);
    $('log-net').value = formatMoney(prefill);
    $('log-net').classList.remove('invalid');
  });
}

$('log-save').addEventListener('click', () => {
  if (!pendingEntry) return;
  let netCents;
  try {
    netCents = parseMoney($('log-net').value);
  } catch {
    $('log-net').classList.add('invalid');
    return;
  }
  log = addEntry(log, { ...pendingEntry, netCents });
  saveLog();
  hideLogForm();
  state = newHand(state);
  syncMoneyInputs();
  render();
  scheduleCompute();
});

$('log-cancel').addEventListener('click', () => {
  hideLogForm();
});

let flashTimer = null;

$('copy-log').addEventListener('click', async () => {
  const text = exportText(log);
  try {
    await navigator.clipboard.writeText(text);
    const flash = $('copy-flash');
    flash.textContent = 'Copied!';
    flash.hidden = false;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { flash.hidden = true; }, 1500);
  } catch {
    const fallback = $('log-fallback');
    fallback.value = text;
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
  }
});

$('clear-log').addEventListener('click', () => {
  if (!window.confirm('Clear the whole session log?')) return;
  log = clearLog();
  saveLog();
  render();
});

render();
scheduleCompute();
