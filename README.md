# Sleikurinn er leikurinn

A free, no-build, no-dependency browser game site: **30 games** in three groups.
Works on desktop and phones; stats, options, language and theme are saved in localStorage.

**Top 10 for Korea & Japan** (aimed at older players): Mahjong Solitaire, Shisen-Sho, Go-Stop (Matgo), Gomoku/Omok, Go (Baduk/Igo, 9×9 and 13×13), Nonogram (Picross), Sevens (七並べ), Old Maid (ババ抜き), Daifugō (大富豪), Yut Nori (윷놀이)
**Top 10 card games:** Klondike Solitaire, Spider, FreeCell, Hearts, Spades, Blackjack, Crazy Eights, Go Fish, Texas Hold'em, Gin Rummy
**Top 10 simple games:** 2048, Minesweeper, Snake, Sudoku, Tetris, Connect Four, Tic-Tac-Toe, Memory, Breakout, Reversi

Senior-friendly extras: **A+** button (large-text mode), **EN / 日本語 / 한국어** switch for the home page, game names and buttons (rules and in-game messages are English only), no sign-up, no timers unless you start a game clock.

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
