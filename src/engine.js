// Sudoku engine — pure logic, no DOM. Client-only.
export const DIFFICULTIES = {
  easy:   { label: 'Easy',   clues: 40, minClues: 36, maxClues: 45 },
  medium: { label: 'Medium', clues: 33, minClues: 30, maxClues: 37 },
  hard:   { label: 'Hard',   clues: 28, minClues: 25, maxClues: 31 },
  expert: { label: 'Expert', clues: 24, minClues: 22, maxClues: 27 },
};

// Deterministic RNG (mulberry32) so daily puzzles match for everyone.
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeRng(seed) {
  let a = (typeof seed === 'string' ? hashSeed(seed) : seed) >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const FULL = 0x3FE; // bits 1..9
function peersOf(i) {
  const r = (i / 9) | 0, c = i % 9, out = [];
  for (let k = 0; k < 9; k++) { if (k !== c) out.push(r * 9 + k); if (k !== r) out.push(k * 9 + c); }
  const br = r - (r % 3), bc = c - (c % 3);
  for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) {
    const j = (br + dr) * 9 + bc + dc; if (j !== i && ((j / 9) | 0) !== r && j % 9 !== c) out.push(j);
  }
  return out;
}
export const PEERS = Array.from({ length: 81 }, (_, i) => peersOf(i));

// Count solutions up to cap (default 2) with MRV backtracking.
export function countSolutions(grid, cap = 2) {
  const g = grid.slice();
  const rowM = new Array(9).fill(0), colM = new Array(9).fill(0), boxM = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const v = g[i]; if (!v) continue;
    const r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0), bit = 1 << v;
    if ((rowM[r] & bit) || (colM[c] & bit) || (boxM[b] & bit)) return 0;
    rowM[r] |= bit; colM[c] |= bit; boxM[b] |= bit;
  }
  let count = 0;
  (function solve() {
    if (count >= cap) return;
    let best = -1, bestMask = 0, bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      const mask = FULL & ~(rowM[r] | colM[c] | boxM[b]);
      let n = 0; for (let m = mask; m; m &= m - 1) n++;
      if (n === 0) return;
      if (n < bestN) { bestN = n; best = i; bestMask = mask; if (n === 1) break; }
    }
    if (best === -1) { count++; return; }
    const r = (best / 9) | 0, c = best % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    for (let v = 1; v <= 9; v++) {
      const bit = 1 << v; if (!(bestMask & bit)) continue;
      g[best] = v; rowM[r] |= bit; colM[c] |= bit; boxM[b] |= bit;
      solve();
      g[best] = 0; rowM[r] &= ~bit; colM[c] &= ~bit; boxM[b] &= ~bit;
      if (count >= cap) return;
    }
  })();
  return count;
}

export function solveGrid(grid) {
  const g = grid.slice();
  const rowM = new Array(9).fill(0), colM = new Array(9).fill(0), boxM = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) { const v = g[i]; if (!v) continue;
    const r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0), bit = 1 << v;
    rowM[r] |= bit; colM[c] |= bit; boxM[b] |= bit; }
  return (function solve() {
    let best = -1, bestMask = 0, bestN = 10;
    for (let i = 0; i < 81; i++) { if (g[i]) continue;
      const r = (i / 9) | 0, c = i % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
      const mask = FULL & ~(rowM[r] | colM[c] | boxM[b]);
      let n = 0; for (let m = mask; m; m &= m - 1) n++;
      if (!n) return false;
      if (n < bestN) { bestN = n; best = i; bestMask = mask; if (n === 1) break; } }
    if (best === -1) return true;
    const r = (best / 9) | 0, c = best % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    for (let v = 1; v <= 9; v++) { const bit = 1 << v; if (!(bestMask & bit)) continue;
      g[best] = v; rowM[r] |= bit; colM[c] |= bit; boxM[b] |= bit;
      if (solve()) return true;
      g[best] = 0; rowM[r] &= ~bit; colM[c] &= ~bit; boxM[b] &= ~bit; }
    return false;
  })() ? g : null;
}

function fullGrid(rng) {
  const g = new Array(81).fill(0);
  const rowM = new Array(9).fill(0), colM = new Array(9).fill(0), boxM = new Array(9).fill(0);
  (function fill(pos) {
    if (pos === 81) return true;
    const r = (pos / 9) | 0, c = pos % 9, b = ((r / 3) | 0) * 3 + ((c / 3) | 0);
    for (const v of shuffle([1,2,3,4,5,6,7,8,9], rng)) {
      const bit = 1 << v;
      if ((rowM[r] | colM[c] | boxM[b]) & bit) continue;
      g[pos] = v; rowM[r] |= bit; colM[c] |= bit; boxM[b] |= bit;
      if (fill(pos + 1)) return true;
      g[pos] = 0; rowM[r] &= ~bit; colM[c] &= ~bit; boxM[b] &= ~bit;
    }
    return false;
  })(0);
  return g;
}

// Generate a puzzle with a guaranteed unique solution.
export function generatePuzzle(difficulty = 'medium', seed = null) {
  const spec = DIFFICULTIES[difficulty] || DIFFICULTIES.medium;
  const rng = seed === null ? Math.random : makeRng(seed);
  let best = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const solution = fullGrid(rng);
    const puzzle = solution.slice();
    let clues = 81;
    for (const i of shuffle(Array.from({ length: 81 }, (_, k) => k), rng)) {
      if (clues <= spec.clues) break;
      const saved = puzzle[i]; puzzle[i] = 0;
      if (countSolutions(puzzle, 2) !== 1) puzzle[i] = saved; else clues--;
    }
    const result = { puzzle, solution, clues, difficulty };
    if (clues <= spec.maxClues) return result;
    if (!best || clues < best.clues) best = result;
  }
  return best;
}

export function dailySeed(dateStr) { return `sudoku-daily-${dateStr}`; }
const DAILY_ROTATION = ['easy', 'medium', 'hard', 'medium', 'expert', 'hard', 'medium'];
export function dailyDifficulty(dateStr) {
  const d = new Date(dateStr + 'T12:00:00Z');
  return DAILY_ROTATION[d.getUTCDay()];
}
export function generateDaily(dateStr) {
  const difficulty = dailyDifficulty(dateStr);
  return { ...generatePuzzle(difficulty, dailySeed(dateStr)), difficulty, date: dateStr, daily: true };
}
export function todayStr(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function isComplete(values, solution) {
  return values.every((v, i) => v === solution[i]);
}
