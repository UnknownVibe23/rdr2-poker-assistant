import { formatMoney } from './ui-state.js';

const OUTCOMES = ['won', 'lost', 'folded'];

export function createTracker() {
  return { history: [], sessionStart: null, handStart: null };
}

function requireStack(stack) {
  if (!Number.isSafeInteger(stack)) {
    throw new RangeError(`stack must be a safe integer, got ${String(stack)}`);
  }
}

export function startSession(tracker, stack) {
  requireStack(stack);
  return { history: [], sessionStart: stack, handStart: stack };
}

export function startHand(tracker, stack) {
  requireStack(stack);
  return { ...tracker, handStart: stack };
}

export function resolveHand(tracker, outcome, stack) {
  if (!OUTCOMES.includes(outcome)) {
    throw new RangeError(`outcome must be one of ${OUTCOMES.join('/')}, got ${String(outcome)}`);
  }
  requireStack(stack);
  const entry = { id: tracker.history.length + 1, outcome, net: stack - tracker.handStart };
  return { ...tracker, history: [...tracker.history, entry] };
}

export function sessionNet(tracker, stack) {
  return stack - tracker.sessionStart;
}

function signedMoney(cents) {
  return `${cents >= 0 ? '+' : ''}${formatMoney(cents)}`;
}

export function historyText(tracker) {
  return [...tracker.history]
    .reverse()
    .map((e) => `#${e.id} ${e.outcome.toUpperCase()} ${signedMoney(e.net)}`)
    .join('\n');
}
