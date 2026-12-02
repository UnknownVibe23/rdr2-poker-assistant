import { test } from 'node:test';
import assert from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';

test('repo trinity exists', () => {
  for (const f of ['AGENTS.md', 'PROJECT.md', 'decisions.md', 'README.md']) {
    assert.ok(existsSync(f), `missing file: ${f}`);
  }
});

test('decisions.md entries follow the template', () => {
  const text = readFileSync('decisions.md', 'utf8');
  const entries = text.split(/^### /m).filter((e) => e.startsWith('D-'));
  assert.ok(entries.length >= 8, 'expected at least 8 decision entries');
  for (const e of entries) {
    assert.match(e, /Context:/);
    assert.match(e, /Decision:/);
    assert.match(e, /Decided-by: (planner|coding-agent)/);
    assert.match(e, /Status:/);
  }
});

test('PROJECT.md has a Status section', () => {
  const text = readFileSync('PROJECT.md', 'utf8');
  assert.match(text, /## Status/);
});
