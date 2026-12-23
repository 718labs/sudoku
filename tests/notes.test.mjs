import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('placing a digit or hint never auto-cleans peer notes', () => {
  assert.doesNotMatch(app, /PEERS\[i\]/);
  assert.doesNotMatch(app, /game\.notes\[p\]\s*=\s*game\.notes\[p\]\.filter/);
  assert.match(index, /You manage your own notes/);
});
