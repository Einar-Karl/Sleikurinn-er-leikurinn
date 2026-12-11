# Sleikurinn er leikurinn

A free, no-build, no-dependency browser game site: 10 card games and 10 simple games.
Works on desktop and phones; stats, options and themes are saved in localStorage.

**Card games:** Klondike Solitaire, Spider, FreeCell, Hearts, Spades, Blackjack, Crazy Eights, Go Fish, Texas Hold'em, Gin Rummy
**Simple games:** 2048, Minesweeper, Snake, Sudoku, Tetris, Connect Four, Tic-Tac-Toe, Memory, Breakout, Reversi

## Run
```bash
python3 -m http.server 8123   # any static server works
```
Open http://localhost:8123/. Deploy by uploading the folder to any static host.

## Layout
- `index.html` – home page (tiles from the manifest in `js/core.js`)
- `play.html?g=<id>` – game shell; loads `js/games/<id>.js` (+ `js/cards.js` for card games)
- `js/core.js` – shared UI API (stats, options, modals, clock, undo)
- `tests/e2e.mjs` – Playwright suite (`node tests/e2e.mjs [name-filter]`, needs a server on :8123)

Adding a game: add an entry to `SEL.GAMES` and create `js/games/<id>.js` defining `Game.start = function(ui){...}`.
