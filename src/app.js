import { DIFFICULTIES, PEERS, generatePuzzle, generateDaily, todayStr, isComplete } from './engine.js';

const $ = (s) => document.querySelector(s);
const SAVE_KEY = 'sudoku-save-v1', STATS_KEY = 'sudoku-stats-v1', PREF_KEY = 'sudoku-prefs-v1';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const prefs = { theme: 'dark', sound: true, check: true, ...store.get(PREF_KEY, {}) };
let stats = store.get(STATS_KEY, { dailyDone: [], byDiff: {} });
let game = null, selected = -1, notesMode = false, timerId = null, audioCtx = null;

function beep(freq = 660, dur = 0.07, type = 'sine', gain = 0.05) {
  if (!prefs.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch {}
}
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2200); }

function newGame(mode) {
  const data = mode === 'daily' ? generateDaily(todayStr()) : generatePuzzle(mode);
  game = { mode, difficulty: data.difficulty, date: data.date || null,
    puzzle: data.puzzle, solution: data.solution, values: data.puzzle.slice(),
    notes: Array.from({ length: 81 }, () => []), given: data.puzzle.map(v => v !== 0),
    hinted: new Array(81).fill(false), mistakes: 0, hints: 0, seconds: 0,
    history: [], paused: false, won: false, startedAt: Date.now() };
  selected = game.values.findIndex(v => !v);
  recordStart(); save(); render();
}
function recordStart() {
  const d = stats.byDiff[game.difficulty] ||= { played: 0, won: 0, best: null, totalTime: 0 };
  d.played++; store.set(STATS_KEY, stats);
}
function save() { if (game && !game.won) store.set(SAVE_KEY, { ...game, history: game.history.slice(-50) });
  else localStorage.removeItem(SAVE_KEY); }
function restore() {
  const s = store.get(SAVE_KEY, null);
  if (s && s.puzzle && !s.won && (s.mode !== 'daily' || s.date === todayStr())) {
    game = s; selected = game.values.findIndex(v => !v); return true;
  }
  return false;
}

function snapshot() {
  game.history.push(JSON.stringify({ v: game.values, n: game.notes, h: game.hinted,
    m: game.mistakes, hints: game.hints }));
  if (game.history.length > 100) game.history.shift();
}
function undo() {
  const prev = game.history.pop(); if (!prev) return;
  const s = JSON.parse(prev);
  game.values = s.v; game.notes = s.n; game.hinted = s.h; game.mistakes = s.m; game.hints = s.hints;
  beep(440); save(); render();
}
function place(i, v) {
  if (game.won || game.paused || game.given[i]) return;
  if (notesMode && v) {
    snapshot();
    const n = game.notes[i], at = n.indexOf(v);
    if (at >= 0) n.splice(at, 1); else { n.push(v); n.sort(); }
    beep(520, 0.04); save(); render(); return;
  }
  if (game.values[i] === v && v !== 0) return;
  snapshot();
  game.values[i] = v; game.notes[i] = []; game.hinted[i] = false;
  if (v && prefs.check && v !== game.solution[i]) { game.mistakes++; beep(180, 0.15, 'square', 0.04); }
  else if (v) {
    beep(700, 0.05);
    for (const p of PEERS[i]) game.notes[p] = game.notes[p].filter(x => x !== v);
  }
  save(); render(); checkWin();
}
function hint() {
  if (game.won || game.paused) return;
  let i = selected;
  if (i < 0 || game.given[i] || game.values[i] === game.solution[i])
    i = game.values.findIndex((v, k) => v !== game.solution[k]);
  if (i < 0) return;
  snapshot(); selected = i;
  game.values[i] = game.solution[i]; game.notes[i] = []; game.hinted[i] = true; game.hints++;
  for (const p of PEERS[i]) game.notes[p] = game.notes[p].filter(x => x !== game.values[i]);
  beep(880, 0.09); save(); render(); checkWin();
}
function checkWin() {
  if (!isComplete(game.values, game.solution)) return;
  game.won = true; stopTimer(); save();
  const d = stats.byDiff[game.difficulty] ||= { played: 0, won: 0, best: null, totalTime: 0 };
  d.won++; d.totalTime += game.seconds;
  if (d.best === null || game.seconds < d.best) d.best = game.seconds;
  if (game.mode === 'daily' && !stats.dailyDone.includes(game.date)) stats.dailyDone.push(game.date);
  store.set(STATS_KEY, stats);
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.16), i * 110));
  $('#win-detail').textContent =
    `${DIFFICULTIES[game.difficulty].label} · ${fmt(game.seconds)} · ${game.mistakes} mistakes · ${game.hints} hints` +
    (game.mode === 'daily' ? ` · 🔥 ${streak()} day streak` : '');
  render();
}
function streak() {
  const done = new Set(stats.dailyDone); let n = 0; const d = new Date();
  if (!done.has(todayStr(d))) d.setDate(d.getDate() - 1);
  while (done.has(todayStr(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function startTimer() { stopTimer(); timerId = setInterval(() => {
  if (game && !game.paused && !game.won) { game.seconds++; $('#hud-time').textContent = fmt(game.seconds);
    if (game.seconds % 5 === 0) save(); } }, 1000); }
function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }

function render() {
  document.documentElement.dataset.theme = prefs.theme;
  document.querySelector('meta[name="theme-color"]').content = prefs.theme === 'dark' ? '#0F172A' : '#F1F5F9';
  $('#sound-btn').textContent = prefs.sound ? '♪' : '∅';
  $('#check-toggle').checked = prefs.check;
  $('#notes-btn').setAttribute('aria-pressed', String(notesMode));
  $('#notes-state').textContent = notesMode ? 'On' : 'Off';
  document.querySelectorAll('.mode-tab').forEach(b =>
    b.classList.toggle('active', b.dataset.mode === game.mode));
  const st = streak(), badge = $('#streak-badge');
  badge.hidden = st === 0; badge.textContent = `🔥${st}`;
  $('#mode-label').textContent = game.mode === 'daily'
    ? `Daily · ${game.date} · ${DIFFICULTIES[game.difficulty].label}`
    : `${DIFFICULTIES[game.difficulty].label} puzzle`;
  $('#hud-time').textContent = fmt(game.seconds);
  $('#hud-mistakes').textContent = game.mistakes;
  $('#hud-hints').textContent = game.hints;
  $('#pause-btn').textContent = game.paused ? 'Resume' : 'Pause';
  $('#pause-overlay').hidden = !game.paused;
  $('#win-overlay').hidden = !game.won;

  const selVal = selected >= 0 ? game.values[selected] : 0;
  const peers = selected >= 0 ? new Set(PEERS[selected]) : new Set();
  const board = $('#board'); board.innerHTML = '';
  game.values.forEach((v, i) => {
    const c = document.createElement('button');
    c.className = 'cell' + (game.given[i] ? ' given' : '') + (game.hinted[i] ? ' hinted' : '');
    if (i % 9 === 2 || i % 9 === 5) c.classList.add('box-r');
    if (((i / 9) | 0) === 2 || ((i / 9) | 0) === 5) c.classList.add('box-b');
    if (i === selected) c.classList.add('selected');
    else if (selVal && v === selVal) c.classList.add('same');
    else if (peers.has(i)) c.classList.add('peer');
    if (prefs.check && v && !game.given[i] && v !== game.solution[i]) c.classList.add('wrong');
    c.setAttribute('role', 'gridcell');
    c.setAttribute('aria-label', `Row ${((i / 9) | 0) + 1} column ${i % 9 + 1}${v ? ' ' + v : ' empty'}`);
    if (v) c.textContent = v;
    else if (game.notes[i].length) {
      const n = document.createElement('div'); n.className = 'notes';
      for (let d = 1; d <= 9; d++) { const s = document.createElement('span');
        s.textContent = game.notes[i].includes(d) ? d : ''; n.appendChild(s); }
      c.appendChild(n);
    }
    c.addEventListener('click', () => { selected = i; render(); });
    board.appendChild(c);
  });

  const counts = new Array(10).fill(0);
  game.values.forEach((v, i) => { if (v && v === game.solution[i]) counts[v]++; });
  const pad = $('#pad'); pad.innerHTML = '';
  for (let d = 1; d <= 9; d++) {
    const b = document.createElement('button');
    b.className = 'pad-btn' + (counts[d] >= 9 ? ' done' : '');
    b.innerHTML = `${d}<small>${9 - counts[d] || ''}</small>`;
    b.setAttribute('aria-label', `Place ${d}`);
    b.addEventListener('click', () => { if (selected >= 0) place(selected, d); });
    pad.appendChild(b);
  }
}

function renderStats() {
  const rows = Object.keys(DIFFICULTIES).map(k => {
    const d = stats.byDiff[k] || { played: 0, won: 0, best: null, totalTime: 0 };
    const avg = d.won ? fmt(Math.round(d.totalTime / d.won)) : '—';
    return `<tr><td>${DIFFICULTIES[k].label}</td><td>${d.played}</td><td>${d.won}</td>` +
      `<td>${d.best === null ? '—' : fmt(d.best)}</td><td>${avg}</td></tr>`;
  }).join('');
  $('#stats-body').innerHTML =
    `<p>Daily streak: <strong>🔥 ${streak()}</strong> · Dailies solved: <strong>${stats.dailyDone.length}</strong></p>` +
    `<table><tr><th>Level</th><th>Played</th><th>Won</th><th>Best</th><th>Avg win</th></tr>${rows}</table>`;
}

// Wiring
document.querySelectorAll('.mode-tab').forEach(b =>
  b.addEventListener('click', () => { if (b.dataset.mode !== game.mode || game.won) newGame(b.dataset.mode); }));
$('#new-btn').addEventListener('click', () => newGame(game.mode));
$('#again-btn').addEventListener('click', () => newGame(game.mode === 'daily' ? 'medium' : game.mode));
$('#pause-btn').addEventListener('click', () => { game.paused = !game.paused; save(); render(); });
$('#resume-btn').addEventListener('click', () => { game.paused = false; save(); render(); });
$('#undo-btn').addEventListener('click', undo);
$('#erase-btn').addEventListener('click', () => { if (selected >= 0) place(selected, 0); });
$('#notes-btn').addEventListener('click', () => { notesMode = !notesMode; render(); });
$('#hint-btn').addEventListener('click', hint);
$('#theme-btn').addEventListener('click', () => {
  prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark'; store.set(PREF_KEY, prefs); render(); });
$('#sound-btn').addEventListener('click', () => {
  prefs.sound = !prefs.sound; store.set(PREF_KEY, prefs); render(); if (prefs.sound) beep(700); });
$('#check-toggle').addEventListener('change', (e) => {
  prefs.check = e.target.checked; store.set(PREF_KEY, prefs); render(); });
$('#rules-btn').addEventListener('click', () => $('#rules-dialog').showModal());
$('#stats-btn').addEventListener('click', () => { renderStats(); $('#stats-dialog').showModal(); });
document.querySelectorAll('[data-close]').forEach(b =>
  b.addEventListener('click', () => b.closest('dialog').close()));
$('#share-btn').addEventListener('click', async () => {
  const text = `Sudoku ${game.mode === 'daily' ? 'Daily ' + game.date : DIFFICULTIES[game.difficulty].label}` +
    ` — solved in ${fmt(game.seconds)}, ${game.mistakes} mistakes, ${game.hints} hints. ` +
    `https://718labs.github.io/sudoku/`;
  try { if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('Result copied'); } }
  catch {}
});
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (/^[1-9]$/.test(e.key) && selected >= 0) place(selected, Number(e.key));
  else if ((e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') && selected >= 0) place(selected, 0);
  else if (e.key.toLowerCase() === 'n') { notesMode = !notesMode; render(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  else if (e.key.startsWith('Arrow') && selected >= 0) {
    e.preventDefault();
    const r = (selected / 9) | 0, c = selected % 9;
    const nr = Math.min(8, Math.max(0, r + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0)));
    const nc = Math.min(8, Math.max(0, c + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0)));
    selected = nr * 9 + nc; render();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

if (!restore()) newGame('daily'); else render();
startTimer();
