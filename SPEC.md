# Sudoku — Spec

718labs game. Client-only, zero-build vanilla HTML/CSS/ES modules, GitHub Pages
from `main` root at https://718labs.github.io/sudoku/. No server components,
no accounts; all state in `localStorage`.

## Style
Modeled on the Five Dice / Five Letters / Solitaire style guide: deep slate
`#0F172A`, surface `#1E293B`, felt emerald `#10B981`, amber `#F59E0B`,
Space Grotesk display, Inter body, JetBrains Mono numbers. Mobile-first,
responsive, modern clean, a bit gamey. Light theme toggle included.
Shared tokens in `src/styles/tokens.css`.

## Gameplay
- Generator (`src/engine.js`): full-grid backtracking + cell removal with a
  solution counter (MRV, cap 2) guaranteeing a **unique solution**.
  Difficulties by clue count: Easy ~40, Medium ~33, Hard ~28, Expert ~24.
  Generation is milliseconds even for Expert.
- **Daily puzzle**: date-seeded (mulberry32), same puzzle for everyone,
  difficulty rotates by weekday; streak + solved dates in localStorage.
- Play: tap cell + number pad (with remaining counts), full keyboard
  (1–9, arrows, Delete, N for notes, Ctrl/Cmd+Z undo), player-managed
  notes/pencil mode (placing a digit or using a hint never auto-removes
  that digit from peers' notes), erase, undo (100 steps), hint (fills selected or
  first wrong cell, counted), mistake checking toggle (default on; mistakes
  counted, no forced loss), selected-cell highlighting only (no
  same-number or peer shading that hints where a digit belongs), timer, pause
  overlay, win celebration + share result.
- Stats per difficulty (played/won/best/average) and daily streak in
  localStorage; in-progress game saves and resumes.
- Web Audio sounds with mute; rules and stats dialogs.

## Assets & caching
CSS/JS URLs in `index.html` carry `?v=YYYYMMDD-<short-sha>`. **Bump the
version on every CSS/JS change** so returning browsers don't serve stale
assets (lesson from Five Dice, Dec 22, 2026).
Favicons: `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`,
`icon-192.png` (PNG/ICO, not SVG-only).

## Tests
`npm test` — engine tests: peers, solver, solution counting, generator
uniqueness/clue ranges per difficulty, seed + daily determinism, speed.
`npm run check` — syntax check.

## PWA (installable)
- `manifest.webmanifest`: standalone display, theme/background from game
  tokens, 192/512 `any` icons + 512 `maskable` icon (safe-zone padded).
- `sw.js`: precaches the app shell (index, versioned CSS/JS, manifest,
  icons); cache-first static assets, network-first navigation with cache
  fallback; `skipWaiting`/`clients.claim`; old caches deleted on activate.
- Cache name is tied to the asset version (`?v=20261223-48671c5` in
  `index.html`): **bump the asset version and the `sw.js` CACHE name
  together** on every CSS/JS change, or installed PWAs keep stale assets.
- Install affordance:
- Rules/help includes permanent “Install on your phone” instructions
  (Android, iPhone/iPad Safari, desktop Chrome/Edge). `beforeinstallprompt` button where supported; iOS
  Share → Add to Home Screen hint. Dismissible, remembered in
  localStorage; hidden when already running standalone.
