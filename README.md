# Sleikurinn er leikurinn

A free, no-build, no-dependency browser game site: **41 games** in four groups.
Works on desktop and phones; stats, options, language and theme are saved in localStorage.

**Top 10 for Korea & Japan** (aimed at older players): Mahjong Solitaire, Shisen-Sho, Go-Stop (Matgo), Gomoku/Omok, Go (Baduk/Igo, 9×9 and 13×13), Nonogram (Picross), Sevens (七並べ), Old Maid (ババ抜き), Daifugō (大富豪), Yut Nori (윷놀이)
**Top 10 card games:** Klondike Solitaire, Spider, FreeCell, Hearts, Spades, Blackjack, Crazy Eights, Go Fish, Texas Hold'em, Gin Rummy
**Top 10 simple games:** 2048, Minesweeper, Snake, Sudoku, Tetris, Connect Four, Tic-Tac-Toe, Memory, Breakout, Reversi
**More classics (11):** Checkers, Mancala, Peg Solitaire, Pyramid, TriPeaks, Sliding Puzzle, Tower of Hanoi, Lights Out, Simon, Dots and Boxes, Battleship

Senior-friendly extras: **A+** button (large-text mode), a labelled **language drop-down** — the 9 languages English, 中文 (Simplified), हिन्दी, Español, العربية (right-to-left), Français, Deutsch, 日本語, 한국어 — the five most-spoken languages worldwide plus fr/de/ja/ko (first visit follows the browser language). Home page, game names, blurbs, player-count labels, buttons, score/statistics labels and the online lobby are translated; in-game status messages are still English; every language except English needs native review. The new languages live in `js/lang/{es,hi,ar}.js` (loaded before `core.js`; Arabic sets `dir=rtl`, boards stay left-to-right). **Looks** (header drop-down, footer on phones): Retro (default), Modern, Classic, High contrast — `css/skin-*.css`, chosen before first paint. **Rules**: every game has a plain-language goal + 3 steps in all 9 languages in `js/rules/<lang>.js` (shown in the Rules pop-up; the detailed English text stays under "More details"). Campaign links can force a language: `index.html?lang=de`, no sign-up, no timers unless you start a game clock.

## Difficulty and daily challenge

- **Easy / Medium / Hard** (plus Auto) wherever it makes sense: computer opponents (Checkers, Mancala, Reversi, Connect Four, Tic-Tac-Toe, Gomoku, Go, Dots and Boxes), Sudoku, Lights Out, Tetris (start speed), Breakout (ball speed), Battleship (computer's aim), Pyramid (stock turn-overs), and board/deck sizes (Sliding, Memory, Nonogram, Spider, Shisen-Sho, Minesweeper, Hanoi) are labelled easy/medium/hard. Hearts, Spades, Crazy Eights, Daifugo and Sevens also have Easy/Medium/Hard computer players (Easy plays a random legal card half the time, Medium one time in five, Hard never). Not yet: Hold'em, Gin, Go-Stop, Yut, Go Fish, Old Maid, Blackjack.
- **Daily challenge** (`play.html?g=<id>&daily=1`, 16 games listed in `DAILY` in `js/core.js`): `Math.random` is replaced by a generator seeded from the **UTC date + game id**, so everyone gets the same deal that day; options are locked to fixed defaults (`DAILY_OPT`). Finishing it is stored in `localStorage` (`sel.daily`) and builds a day streak, shown on the home page ("Daily challenge" section: today's pick + the other daily games). Tests can set `window.__today`.

## Motion and celebration

- **Win celebration (all 41 games)**: `ui.win()` → trophy pop + expanding ring + confetti from both corners and the top + gold glow on the board + a short fanfare; the result dialog follows ~1 s later (pressing New game in between cancels it). A loss shakes the board and plays a soft descending tone. A new personal best in Snake / Tetris / Breakout / Simon / Blackjack gets a smaller 🏅 celebration.
- **Smooth movement**: `initMotion()` in `js/core.js` watches the game area and pops in any cell, stone, tile or card whose content changed since the last render (works for every game that rebuilds its DOM); Sliding and Hanoi glide pieces with `SEL.flipRender`; cards removed from a solitaire table fade out; modals, toasts, home tiles and buttons have entrance/press/hover motion.
- **Sound**: 🔊 button in the header (remembered; on by default, only plays on win/lose/best).
- **Accessibility**: everything respects `prefers-reduced-motion` (no confetti, no shake, no glow; the trophy still shows briefly). Tests run with motion off (`window.__fast`) unless they set `window.__motion = 1`.

## Growth features

- **Search pages**: `SITE_URL=https://your-domain node tools/build-seo.mjs` (site must be served at `http://localhost:8123/`, Playwright installed) writes `g/<lang>/<game>.html` for 41 games × 9 languages + a language index, `sitemap.xml` and `robots.txt`. Each page has a translated title/description, goal + 3 steps, `hreflang` alternates, JSON-LD and a Play button that opens the game in that language. Re-run after changing any text; the committed pages use the placeholder domain `https://www.example.com`.
- **Share button**: every win dialog (and daily-challenge result) has 📤 Share: native share sheet on phones, otherwise copies result + link.
- **Daily leaderboard** (optional): run `supabase/daily_scores.sql` in the same Supabase project and fill `js/net-config.js`; daily games then show 🏆 Today's top 10 and a "submit score" box after a win. Scores come from the browser, so they can be faked — fine for a friendly board, not for prizes.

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
