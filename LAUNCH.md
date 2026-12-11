# Launch checklist — Sleikurinn er leikurinn

Status key: ✅ done in the repo · 🔧 needs a decision/credential from the owner · 🛠 build work still to do

## A. Must be in place before any ad money is spent
| # | Item | Status | Notes |
|---|------|--------|-------|
| 1 | **Hosting + domain** | 🔧 | Static site → any static host (Vercel, Netlify, Cloudflare Pages: free tier is enough). Pick the domain first and check the name/trademark. |
| 2 | **Online server for multiplayer** | 🔧 | Create a dedicated free Supabase project, put its URL + publishable key in `js/net-config.js`, test with two real devices on different networks. Until then rooms only work between tabs on one device. |
| 3 | **Legal pages** | 🛠 | Germany/Austria: *Impressum* (name, address, contact) is mandatory for any commercial site. Privacy notice (only localStorage today; analytics/ads change that). With ads: a consent banner (EU/UK) — ad networks require a certified CMP. |
| 4 | **Measurement** | 🛠 | Privacy-friendly analytics + a **7-day-return** event (store first-visit date in localStorage, fire an event on a return visit 7 days later). Without this the demand test cannot be read. |
| 5 | **Native-speaker review** | 🔧 | fr, de, ja, ko, zh, es, hi, ar (Arabic also needs an RTL check on real devices): UI, game names, blurbs and the plain-language rules in `js/rules/*.js` (machine-written first drafts). Still English: in-game status messages ("Your turn…"). |
| 6 | **Real-user test with seniors** | 🔧 | 5 people per target language: can they start a game in 30 s, read the rules, tap the buttons? Fix what they stumble on. |
| 7 | **Per-language landing pages for ads/SEO** | 🛠 | Language is switched by JavaScript, so search engines see only English. Ads can already use `?lang=de|fr|ja|ko|zh`; for SEO generate static `/de/`, `/fr/` … pages with `hreflang`, a unique title/description per language and one page per game. |

## B. Strongly recommended before scaling
| # | Item | Status | Notes |
|---|------|--------|-------|
| 8 | Installable app (PWA: icon, manifest, offline) | 🛠 | Seniors can "add to home screen"; the games are static so offline is cheap. |
| 9 | Accessibility pass | 🛠 | High-contrast skin, large text and labelled controls exist ✅; still to do: screen-reader labels on game boards, keyboard play for every game. |
| 10 | Monetisation decision | 🔧 | Display ads (needs approval + `ads.txt` + consent), sponsorship by care homes/senior clubs, or premium (no ads). Decide *before* designing ad slots. |
| 11 | Support contact + feedback link | 🛠 | One e-mail address and a "tell us what's wrong" link on every page. |
| 12 | Abuse limits for online rooms | 🛠 | Today: no chat, 5-letter room codes, 2 players per room. Add rate-limiting if usage grows. |

## C. The demand test (decide with numbers, not hope)
1. Pick 3 games with no text dependence (Mahjong Solitaire, Solitaire, Sudoku) and one language (suggest Japan or Germany).
2. Buy ~1,000 visits through search ads to the `?lang=` landing page. *Estimate:* at €0.30–1.00 per click that is roughly €300–1,000 — check real CPCs in the ad tool first.
3. Read: share of visitors who start a game, share who play ≥ 5 minutes, **share who return within 7 days**. Pass signal used so far: ≥ 20 % 7-day return.
4. Pass → translate remaining text, add the next languages, add more games. Fail → change the audience or hook before spending more.

## D. What is already built
41 games · 9 languages (en, zh, hi, es, ar, fr, de, ja, ko: UI, names, blurbs, rules) · 4 looks (retro, modern, classic, high contrast) · large-text mode · adaptive "Auto" difficulty · online 2-player rooms for Gomoku, Go, Connect Four, Reversi, Tic-Tac-Toe, Checkers, Mancala · automated browser tests.

## E. Growth switches you still have to flip
1. Pick the domain, then `SITE_URL=https://<domain> node tools/build-seo.mjs`, commit, deploy, and submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools (also Naver/Yandex if you target Korea/Russia).
2. Create the dedicated Supabase project, run `supabase/daily_scores.sql`, fill `js/net-config.js` → online rooms **and** the daily leaderboard switch on.
3. Still missing versus the big sites: matchmaking with strangers + chat, accounts/ratings, a visual polish pass (animation, sound), strong Hold'em/Gin/Go-Stop computer players.
