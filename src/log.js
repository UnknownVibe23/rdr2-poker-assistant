import { parseCard, cardLabel } from './cards.js';
import { formatMoney } from './ui-state.js';

const OUTCOMES = ['won', 'lost', 'folded'];
const MODES = ['normal', 'rdr2'];

export function createLog() {
  return { entries: [], seq: 0 };
}

function validateCardIds(ids, { exactLength = null } = {}) {
  if (!Array.isArray(ids)) {
    throw new RangeError('card ids must be an array');
  }
  if (exactLength !== null && ids.length !== exactLength) {
    throw new RangeError(`expected exactly ${exactLength} card ids, got ${ids.length}`);
  }
  if (ids.length > 5) {
    throw new RangeError(`too many card ids: ${ids.length}`);
  }
  for (const id of ids) {
    parseCard(id);
  }
}

export function addEntry(log, e) {
  if (!e || typeof e !== 'object') {
    throw new RangeError('entry must be an object');
  }
  if (!OUTCOMES.includes(e.outcome)) {
    throw new RangeError(`outcome must be one of ${OUTCOMES.join('/')}, got ${String(e.outcome)}`);
  }
  if (!Number.isSafeInteger(e.netCents)) {
    throw new RangeError(`netCents must be a safe integer, got ${String(e.netCents)}`);
  }
  validateCardIds(e.holeIds, { exactLength: 2 });
  validateCardIds(e.boardIds);
  if (typeof e.street !== 'string' || e.street.length === 0) {
    throw new RangeError('street must be a non-empty string');
  }
  if (typeof e.ts !== 'number' || !Number.isFinite(e.ts)) {
    throw new RangeError('ts must be a number');
  }
  if (!MODES.includes(e.mode)) {
    throw new RangeError(`mode must be 'normal' or 'rdr2', got ${String(e.mode)}`);
  }
  if (typeof e.location !== 'string' || e.location.length === 0) {
    throw new RangeError('location must be a non-empty string');
  }
  if (!Number.isSafeInteger(e.opponents) || e.opponents < 1) {
    throw new RangeError('opponents must be a positive integer');
  }
  if (typeof e.adviceAction !== 'string' || e.adviceAction.length === 0) {
    throw new RangeError('adviceAction must be a non-empty string');
  }
  if (e.adviceSize !== null && !Number.isSafeInteger(e.adviceSize)) {
    throw new RangeError('adviceSize must be null or a safe integer');
  }
  return {
    seq: log.seq + 1,
    entries: [...log.entries, { id: log.seq + 1, ...e }],
  };
}

export function netTotal(log) {
  return log.entries.reduce((sum, entry) => sum + entry.netCents, 0);
}

function signedMoney(cents) {
  return `${cents >= 0 ? '+' : ''}${formatMoney(cents)}`;
}

export function formatEntryLine(entry) {
  const hole = entry.holeIds.map((id) => cardLabel(parseCard(id))).join(' ');
  const size = entry.adviceSize === null ? '' : ` ${formatMoney(entry.adviceSize)}`;
  return `#${entry.id} ${entry.street.toUpperCase()} · ${hole} · advised ${entry.adviceAction.toUpperCase()}${size} · ${entry.outcome.toUpperCase()} ${signedMoney(entry.netCents)}`;
}

export function exportText(log) {
  const net = netTotal(log);
  const lines = [
    'RDR2 Poker session',
    `Hands: ${log.entries.length} · Net: ${signedMoney(net)}`,
    '',
    ...log.entries.map(formatEntryLine),
  ];
  return lines.join('\n') + '\n';
}

export function clearLog() {
  return createLog();
}
