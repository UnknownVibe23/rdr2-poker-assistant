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

const FOLD_MARGIN = 0.05;
const RIVER_RAISE_FLOOR = 0.65;

const STREETS = ['preflop', 'flop', 'turn', 'river'];

const RDR2_BET_NOTE = ' NPCs call big bets with worse hands.';
const RDR2_FOLD_NOTE = ' NPC raises mean real strength.';
const RDR2_ALLIN_CALL_NOTE = ' NPCs rarely fold with a hand.';

export function recommend({ equity, toCall, pot, bigBlind, stack, mode = 'normal', street }) {
  if (!STREETS.includes(street)) {
    throw new RangeError(`street must be one of ${STREETS.join(', ')}, got ${String(street)}`);
  }
  if (!(bigBlind > 0)) {
    throw new RangeError('bigBlind must be positive');
  }
  if (equity < 0 || equity > 1) {
    throw new RangeError('equity must be a fraction between 0 and 1');
  }
  if (toCall < 0 || pot < 0 || stack <= 0) {
    throw new RangeError('toCall, pot must be non-negative and stack positive');
  }
  if (mode !== 'normal' && mode !== 'rdr2') {
    throw new RangeError(`mode must be 'normal' or 'rdr2', got ${String(mode)}`);
  }

  const p = potOdds(toCall, pot);
  const rdr2 = mode === 'rdr2';

  if (toCall <= 0) {
    if (equity >= 0.65) {
      const frac = rdr2 ? 1.0 : 0.75;
      const size = Math.min(Math.max(2 * bigBlind, Math.round(frac * pot)), stack);
      const allIn = size >= stack;
      return { action: 'bet', allIn, size, reason: reason(equity, p, 'bet', rdr2 ? RDR2_BET_NOTE : '') };
    }
    if (equity >= 0.45) {
      const size = Math.min(Math.max(2 * bigBlind, Math.round(0.5 * pot)), stack);
      const allIn = size >= stack;
      return { action: 'bet', allIn, size, reason: reason(equity, p, 'bet') };
    }
    return { action: 'check', allIn: false, size: null, reason: reason(equity, p, 'check') };
  }

  if (toCall >= stack) {
    if (equity >= p + FOLD_MARGIN) {
      return { action: 'call', allIn: true, size: null, reason: reason(equity, p, 'call', rdr2 ? RDR2_ALLIN_CALL_NOTE : '') };
    }
    return { action: 'fold', allIn: false, size: null, reason: reason(equity, p, 'fold', rdr2 ? RDR2_FOLD_NOTE : '') };
  }

  if (equity < p + FOLD_MARGIN) {
    return { action: 'fold', allIn: false, size: null, reason: reason(equity, p, 'fold', rdr2 ? RDR2_FOLD_NOTE : '') };
  }
  if (equity < p + 0.1 || (street === 'river' && equity < RIVER_RAISE_FLOOR)) {
    const riverGuard = street === 'river' && equity < RIVER_RAISE_FLOOR;
    return { action: 'call', allIn: false, size: null, reason: reason(equity, p, 'call') + (riverGuard ? ' River raises need a strong hand.' : '') };
  }
  const size = rdr2 && equity >= 0.80
    ? Math.min(Math.max(3 * toCall, Math.round(1.5 * pot)), stack)
    : Math.min(Math.max(2 * toCall, Math.round(3 * toCall)), stack);
  const allIn = size >= stack;
  return { action: 'raise', allIn, size, reason: reason(equity, p, 'raise', rdr2 ? RDR2_BET_NOTE : '') };
}
