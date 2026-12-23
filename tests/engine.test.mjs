import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTIES, countSolutions, solveGrid, generatePuzzle, generateDaily,
  dailyDifficulty, isComplete, PEERS } from '../src/engine.js';

test('peers: 20 per cell, symmetric', () => {
  for (let i = 0; i < 81; i++) {
    assert.equal(PEERS[i].length, 20);
    for (const p of PEERS[i]) assert.ok(PEERS[p].includes(i));
  }
});
test('solver solves a known puzzle', () => {
  const p = '530070000600195000098000060800060003400803001700020006060000280000419005000080079'
    .split('').map(Number);
  const s = solveGrid(p);
  assert.equal(s.join(''),
    '534678912672195348198342567859761423426853791713924856961537284287419635345286179');
  assert.equal(countSolutions(p, 2), 1);
});
test('empty grid has many solutions (capped)', () => {
  assert.equal(countSolutions(new Array(81).fill(0), 2), 2);
});
test('contradictory grid has zero solutions', () => {
  const g = new Array(81).fill(0); g[0] = 5; g[1] = 5;
  assert.equal(countSolutions(g, 2), 0);
});
for (const d of Object.keys(DIFFICULTIES)) {
  test(`generator: ${d} unique solution, clue range, givens match solution`, () => {
    for (let k = 0; k < 3; k++) {
      const { puzzle, solution, clues } = generatePuzzle(d, `seed-${d}-${k}`);
      assert.equal(countSolutions(puzzle, 2), 1);
      assert.ok(clues >= DIFFICULTIES[d].minClues && clues <= DIFFICULTIES[d].maxClues,
        `${d} clues ${clues}`);
      assert.equal(puzzle.filter(Boolean).length, clues);
      puzzle.forEach((v, i) => { if (v) assert.equal(v, solution[i]); });
      assert.ok(isComplete(solution, solution));
      // solution is a valid full grid
      for (let i = 0; i < 81; i++) for (const p of PEERS[i]) assert.notEqual(solution[i], solution[p]);
    }
  });
}
test('seeded generation is deterministic', () => {
  const a = generatePuzzle('hard', 'abc'), b = generatePuzzle('hard', 'abc');
  assert.deepEqual(a.puzzle, b.puzzle);
});
test('daily puzzle deterministic and unique', () => {
  const a = generateDaily('2026-12-23'), b = generateDaily('2026-12-23');
  assert.deepEqual(a.puzzle, b.puzzle);
  assert.equal(a.difficulty, dailyDifficulty('2026-12-23'));
  assert.equal(countSolutions(a.puzzle, 2), 1);
  const c = generateDaily('2026-12-24');
  assert.notDeepEqual(a.puzzle, c.puzzle);
});
test('expert generation is fast', () => {
  const t = Date.now(); generatePuzzle('expert', 'speed');
  assert.ok(Date.now() - t < 3000, 'expert under 3s');
});
