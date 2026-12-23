# Sudoku

Modern, mobile-first, client-only Sudoku — part of the 718labs games collection.

**Play:** https://718labs.github.io/sudoku/

- Daily puzzle (same for everyone, streak tracking) plus Easy / Medium / Hard / Expert
- Every puzzle generated in your browser with a guaranteed unique solution
- Player-managed notes mode (no automatic peer-note cleanup), hints, undo, mistake checking, timer, pause, stats
- Light/dark themes, sounds with mute, keyboard support
- No account, no server — progress stays in your browser

## Develop
Zero-build static site. Serve the repo root with any static server.
`npm test` runs the engine tests; `npm run check` syntax-checks the JS.
See `SPEC.md` for design and the asset-versioning rule.
