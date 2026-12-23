import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/app.css', import.meta.url), 'utf8');

test('board highlights only the selected cell, never digit placements', () => {
  assert.match(app, /classList\.add\('selected'\)/);
  assert.doesNotMatch(app, /classList\.add\('same'\)/);
  assert.doesNotMatch(app, /classList\.add\('peer'\)/);
  assert.doesNotMatch(css, /\.cell\.same\b/);
  assert.doesNotMatch(css, /\.cell\.peer\b/);
});
