import { test } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { makeDeck } from '../src/cards.js';

test('index.html asset references resolve to real files', () => {
  const html = readFileSync('index.html', 'utf8');
  const refs = [...html.matchAll(/(?<=href|src)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((r) => !/^(https?:|\/\/|#)/.test(r));
  assert.ok(refs.length >= 2, 'expected at least the css and js refs');
  for (const r of refs) {
    assert.ok(existsSync(r), `index.html references missing file: ${r}`);
  }
});

test('every card asset referenced by cardMarkup exists on disk', () => {
  for (const card of makeDeck()) {
    assert.ok(existsSync(`assets/cards/${card.id}.svg`), `missing card asset: assets/cards/${card.id}.svg`);
  }
  assert.ok(existsSync('assets/cards/back.svg'), 'missing card back: assets/cards/back.svg');
});
