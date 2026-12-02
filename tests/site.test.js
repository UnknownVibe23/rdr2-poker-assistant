import { test } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';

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
