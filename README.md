# Sleikurinn er leikurinn

A free, no-build, no-dependency browser game site: **30 games** in three groups.
Works on desktop and phones; stats, options, language and theme are saved in localStorage.

**Top 10 for Korea & Japan** (aimed at older players): Mahjong Solitaire, Shisen-Sho, Go-Stop (Matgo), Gomoku/Omok, Go (Baduk/Igo, 9×9 and 13×13), Nonogram (Picross), Sevens (七並べ), Old Maid (ババ抜き), Daifugō (大富豪), Yut Nori (윷놀이)
**Top 10 card games:** Klondike Solitaire, Spider, FreeCell, Hearts, Spades, Blackjack, Crazy Eights, Go Fish, Texas Hold'em, Gin Rummy
**Top 10 simple games:** 2048, Minesweeper, Snake, Sudoku, Tetris, Connect Four, Tic-Tac-Toe, Memory, Breakout, Reversi

Senior-friendly extras: **A+** button (large-text mode), a labelled **language drop-down** — English, 日本語, 한국어, 中文 (Simplified), Français, Deutsch (first visit follows the browser language). Home page, game names, blurbs, player-count labels, buttons, score/statistics labels and the online lobby are translated; rules text and in-game status messages are still English; ja/ko/zh/fr/de need native review. **Looks** (header drop-down, footer on phones): Retro (default), Modern, Classic, High contrast — `css/skin-*.css`, chosen before first paint. **Rules**: every game has a plain-language goal + 3 steps in all 6 languages in `js/rules/<lang>.js` (shown in the Rules pop-up; the detailed English text stays under "More details"). Campaign links can force a language: `index.html?lang=de`, no sign-up, no timers unless you start a game clock.

## Adaptive difficulty ("Auto")
Games with a difficulty setting (Gomoku, Go, Connect Four, Reversi, Tic-Tac-Toe, Sudoku, Minesweeper, Spider, Nonogram) have an **Auto** choice: two wins in a row → next level up, any loss → one level down (a toast says so). The level is remembered per game in localStorage. Fixed levels are never changed.

## Online 2-player rooms
Gomoku, Go, Connect Four, Reversi, Tic-Tac-Toe, Checkers and Mancala have an **Online** choice: *Create room* gives a 5-letter code + invite link (`play.html?g=omok&room=ABCDE`); the friend opens the link or types the code. Host plays first.
- Without configuration rooms work **between tabs on the same device** (BroadcastChannel) – good for demos and tests.
- For real internet play set `js/net-config.js`: `window.SEL_NET = { url: 'wss://<project-ref>.supabase.co/realtime/v1/websocket', key: '<publishable/anon key>' }`. Uses Supabase Realtime *broadcast* only (no tables, no accounts, nothing stored). Use a dedicated free Supabase project. `tests/mock-realtime.mjs` is a local stand-in used by the tests; it has **not** been checked against a real Supabase server yet.
- Games with hidden information or dice (Go-Stop, Yut, card games) need a host-authoritative design and are not online yet.

## Run
```bash
python3 -m http.server 8123   # any static server works
```
Open http://localhost:8123/. Deploy by uploading the folder to any static host.

## Layout
- `index.html` – home page (tiles from the manifest in `js/core.js`)
- `play.html?g=<id>` – game shell; loads `js/games/<id>.js` (+ `js/cards.js` for card games, `js/lib/*.js` for shared tile/Hwatu art)
- `js/core.js` – manifest, shared UI API (stats, options, modals, clock, undo), language + large-text helpers
- `tests/e2e.mjs` – Playwright suite (`node tests/e2e.mjs [name-filter]`, needs a server on :8123); parts in `tests/parts/`

Adding a game: add an entry to `SEL.GAMES` and create `js/games/<id>.js` defining `Game.start = function(ui){...}`.

See `LAUNCH.md` for the launch checklist.
