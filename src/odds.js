export function potOdds(toCall, pot) {
  if (toCall < 0 || pot < 0) {
    throw new RangeError('toCall and pot must be non-negative');
  }
  return toCall / (pot + toCall);
}

function pct(x) {
  return Math.round(x * 100);
}

function reason(equity, required, action, extra = '') {
  return `Equity ${pct(equity)}% vs ${pct(required)}% needed: ${action}.${extra}`;
}

const NPC_NOTE = ' NPCs rarely fold, raise big with strong hands.';

export function recommend({ equity, toCall, pot, bigBlind, stack }) {
  if (!(bigBlind > 0)) {
    throw new RangeError('bigBlind must be positive');
  }
  if (equity < 0 || equity > 1) {
    throw new RangeError('equity must be a fraction between 0 and 1');
  }
  if (toCall < 0 || pot < 0 || stack <= 0) {
    throw new RangeError('toCall, pot must be non-negative and stack positive');
  }

  const p = potOdds(toCall, pot);

  if (toCall <= 0) {
    if (equity >= 0.65) {
      const size = Math.min(Math.max(2 * bigBlind, Math.round(0.75 * pot)), stack);
      const allIn = size >= stack;
      return { action: 'bet', allIn, size, reason: reason(equity, p, 'bet') };
    }
    if (equity >= 0.45) {
      const size = Math.min(Math.max(2 * bigBlind, Math.round(0.5 * pot)), stack);
      const allIn = size >= stack;
      return { action: 'bet', allIn, size, reason: reason(equity, p, 'bet') };
    }
    return { action: 'check', allIn: false, size: null, reason: reason(equity, p, 'check') };
  }

  if (toCall >= stack) {
    if (equity >= p) {
      return { action: 'call', allIn: true, size: null, reason: reason(equity, p, 'call', NPC_NOTE) };
    }
    return { action: 'fold', allIn: false, size: null, reason: reason(equity, p, 'fold') };
  }

  if (equity < p) {
    return { action: 'fold', allIn: false, size: null, reason: reason(equity, p, 'fold') };
  }
  if (equity < p + 0.1) {
    return { action: 'call', allIn: false, size: null, reason: reason(equity, p, 'call') };
  }
  const size = Math.min(Math.max(2 * toCall, Math.round(3 * toCall)), stack);
  const allIn = size >= stack;
  return { action: 'raise', allIn, size, reason: reason(equity, p, 'raise', NPC_NOTE) };
}
