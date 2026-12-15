# Sleikurinn er leikurinn

A free, no-build, no-dependency browser game site: **73 games** in six groups (cards, word & dice, strategy, puzzles, arcade, Korea & Japan).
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

- **Win celebration (every game)**: `ui.win()` → trophy pop + expanding ring + confetti from both corners and the top + gold glow on the board + a short fanfare; the result dialog follows ~1 s later (pressing New game in between cancels it). A loss shakes the board and plays a soft descending tone. A new personal best in Snake / Tetris / Breakout / Simon / Blackjack gets a smaller 🏅 celebration.
- **Smooth movement**: `initMotion()` in `js/core.js` watches the game area and pops in any cell, stone, tile or card whose content changed since the last render (works for every game that rebuilds its DOM); Sliding and Hanoi glide pieces with `SEL.flipRender`; cards removed from a solitaire table fade out; modals, toasts, home tiles and buttons have entrance/press/hover motion.
- **Sound**: 🔊 button in the header (remembered; on by default, only plays on win/lose/best).
- **Accessibility**: everything respects `prefers-reduced-motion` (no confetti, no shake, no glow; the trophy still shows briefly). Tests run with motion off (`window.__fast`) unless they set `window.__motion = 1`.

## Growth features

- **Search pages**: `SITE_URL=https://your-domain node tools/build-seo.mjs` (site must be served at `http://localhost:8123/`, Playwright installed) writes `g/<lang>/<game>.html` for every games × 9 languages + a language index, `sitemap.xml` and `robots.txt`. Each page has a translated title/description, goal + 3 steps, `hreflang` alternates, JSON-LD and a Play button that opens the game in that language. Re-run after changing any text; the committed pages use the placeholder domain `https://www.example.com`.
- **Looks**: 7 skins (Retro, Modern, Classic, High contrast, Arcade, Sakura, Casino); the 🎨 header button cycles them live. **Daily**: 3 featured challenges on the home page, 18 daily games. **Trophy room** (`trophies.html`): totals, 5-week calendar, 6 medals. **Analytics** (optional, `js/site-config.js`): Plausible-style script; events `play`, `win`, `daily`, `medal`. `node tools/build-brand.mjs` re-renders `og.png` and icons; `node tests/api.mjs` tests the serverless functions.
- **Share button**: every win dialog (and daily-challenge result) has 📤 Share: native share sheet on phones, otherwise copies result + link.
- **Daily leaderboard** (optional): add the Upstash Redis integration in Vercel (fills `UPSTASH_REDIS_REST_URL/TOKEN`) and set `scores: true` in `js/net-config.js`; `api/scores.js` stores one score per nickname per game per day. Daily games then show 🏆 Today's top 10 and a "submit score" box after a win. Scores come from the browser, so they can be faked — fine for a friendly board, not for prizes.

## Adaptive difficulty ("Auto")
Games with a difficulty setting (Gomoku, Go, Connect Four, Reversi, Tic-Tac-Toe, Sudoku, Minesweeper, Spider, Nonogram) have an **Auto** choice: two wins in a row → next level up, any loss → one level down (a toast says so). The level is remembered per game in localStorage. Fixed levels are never changed.

## Online rooms
14 games have an **Online** choice: Gomoku, Go, Connect Four, Reversi, Tic-Tac-Toe, Checkers, Mancala, Chess, Xiangqi, Shogi, Backgammon (2 players), Chinese Checkers (2–3), Snakes & Ladders and Ludo (2–4; empty seats are played by the computer).
- **Quick match** pairs you with whoever is waiting; **Invite a friend** gives a 5-letter code plus WhatsApp / LINE / share / copy buttons (`play.html?g=omok&room=ABCDE`).
- Each player sets a name and one of 16 avatars. In-game: room score, 10 translated quick phrases + emoji chat (rate-limited, no free text — nothing to moderate), a "your turn" ding/vibration/title flash, and the first move alternates each rematch.
- Resilient: per-sender ordered delivery with resend, heartbeats (weak/gone indicators), automatic rejoin after a reload or phone sleep (15 min), and a leaver's seat passes to the computer in multi-seat games.
- Without a key rooms work **between tabs on the same device** (BroadcastChannel) – good for demos and tests.
- **Real internet play (Ably):** create a free Ably app, add `ABLY_API_KEY` (`appId.keyId:secret`) in Vercel → Settings → Environment Variables and redeploy. No code edit: the page asks `/api/ably-token?check=1` and switches internet play on by itself. The browser gets a short-lived token limited to `sel-*` channels, so the secret never reaches the page. Nothing is stored. Tested against a local relay that imitates the Ably SDK — verify with two real devices.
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
