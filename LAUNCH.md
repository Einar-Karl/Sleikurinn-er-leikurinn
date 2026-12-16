# Launch checklist — Sleikurinn er leikurinn

Status key: ✅ done in the repo · 🔧 needs a decision/credential from the owner · 🛠 build work still to do

## A. Must be in place before any ad money is spent
| # | Item | Status | Notes |
|---|------|--------|-------|
| 1 | **Hosting + domain** | 🔧 | Static site → any static host (Vercel, Netlify, Cloudflare Pages: free tier is enough). Pick the domain first and check the name/trademark. |
| 2 | **Online server for multiplayer** | 🔧 | Create a free Ably app, set `ABLY_API_KEY` in Vercel and redeploy (internet play switches on by itself), then test with two real devices on different networks. Until then rooms only work between tabs on one device. |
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
| 12 | Abuse limits for online rooms | 🛠 | Today: chat is fixed phrases + emoji only (1 per 1.2 s), 5-letter room codes, max 4 per room. Add rate-limiting if usage grows. |

## C. The demand test (decide with numbers, not hope)
1. Pick 3 games with no text dependence (Mahjong Solitaire, Solitaire, Sudoku) and one language (suggest Japan or Germany).
2. Buy ~1,000 visits through search ads to the `?lang=` landing page. *Estimate:* at €0.30–1.00 per click that is roughly €300–1,000 — check real CPCs in the ad tool first.
3. Read: share of visitors who start a game, share who play ≥ 5 minutes, **share who return within 7 days**. Pass signal used so far: ≥ 20 % 7-day return.
4. Pass → translate remaining text, add the next languages, add more games. Fail → change the audience or hook before spending more.

## D. What is already built
41 games · 9 languages (en, zh, hi, es, ar, fr, de, ja, ko: UI, names, blurbs, rules) · 4 looks (retro, modern, classic, high contrast) · large-text mode · adaptive "Auto" difficulty · online 2-player rooms for Gomoku, Go, Connect Four, Reversi, Tic-Tac-Toe, Checkers, Mancala · automated browser tests.

## E. Growth switches you still have to flip
1. Pick the domain (the build currently uses `https://sleikurinn-er-leikurinn.vercel.app`), then `SITE_URL=https://<domain> node tools/build-seo.mjs`, commit, deploy, and submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools (also Naver/Yandex if you target Korea/Russia).
2. Ably key in Vercel → online rooms and Quick match switch on; Upstash Redis from the Vercel Marketplace + `scores: true` → daily leaderboard.
3. Still missing versus the big sites: matchmaking with strangers + chat, accounts/ratings, a visual polish pass (animation, sound), strong Hold'em/Gin/Go-Stop computer players.


## Before you spend on ads
- Fill `contact` in `js/site-config.js` (ad platforms look for a reachable contact on About/Privacy). Privacy page says ads/cookies will be described when you add them — update it when you do; EU/UK visitors need a consent banner before ad cookies.
- Add analytics in `js/site-config.js` (Plausible is cookie-free) and treat `play` as the cheap conversion and `daily` as the retention signal. Tag ad links with `?utm_source=…&utm_campaign=…` and `&lang=ja` (etc.) to land on the right language.
- Point ads at `g/<lang>/<game>.html` (static, fast, rules + Play button), not the home page.

## Ads, consent, save code, accessibility (launch-readiness pass)
- **Ads are off by default.** Edit `js/site-config.js` → `ads: { enabled:true, client:'ca-pub-…', consent:'banner', slots:{home:'…',play:'…'} }`. Nothing loads or renders before the visitor accepts the consent bar (`#consentBar`); "Ad choices" in the footer reopens it. Put your publisher line in `ads.txt` (currently comment-only).
- **In-game messages** (status lines, toasts, result dialogs) are translated via `js/lang/msgs.js` (~140 sentences/templates × 8 languages). Machine-drafted — get a native speaker to review ja/ko/ar/hi before paid traffic. Fragments built from several pieces still show English.
- **Save code:** Trophy room → "Save progress" gives a `SEL1.…` code/file that restores stats, medals and settings on another device (`SEL.save.export/import`).
- **Accessibility:** axe-core colour-contrast and ARIA scan is clean across all 7 looks in light and dark at 390px; tap targets ≥44px; Lighthouse (mobile, local) a11y/best-practices/SEO ≈100.

## Categories and the six newest games
- Home is now five plain groups: **Korea & Japan** (10), **Card games** (12), **Strategy & board games** (10), **Puzzles & brain games** (10), **Arcade & quick games** (5). Group titles, nav and pills exist in all 9 languages (`CATS` in `js/core.js`); the order inside a group is set by `ORDER` in `index.html`.
- New games: Bubble Shooter, Gem Swap (Match-3), Stack Tower, Chess (all rules; move generation verified by perft 20/400/8902), Nine Men's Morris, Hex. Names, blurbs and plain-language rules are in all 9 languages (machine-drafted — have natives review). In-game status messages for these six are English only until added to `js/lang/msgs.js`.
- Re-run `node tools/build-seo.mjs` after adding a game (432 static pages, 435 sitemap URLs).

## SEO: getting found on Google, Bing, Naver and Yahoo Japan
Built (`node tools/build-seo.mjs`, wording in `tools/seo-text.mjs`):
- 810 static pages: every game × 9 languages, 6 category hubs per language ("Kartenspiele kostenlos online spielen"), a language index.
- Titles written as people search ("Schafkopf online spielen – kostenlos, ohne Anmeldung", "Jugar a Brisca online gratis – sin registro").
- Each game page: rules, a short FAQ (free? phone? play with family?), breadcrumb, links to every game in its category.
- Structured data: VideoGame, BreadcrumbList, FAQPage, CollectionPage; hreflang between all 9 languages; sitemap with alternates.

Your steps (once the domain is live):
1. Google Search Console → add a *Domain* property → verify with the DNS TXT record at your registrar (or set `GOOGLE_SITE_VERIFICATION` and rebuild for the meta-tag method).
2. Submit `https://<domain>/sitemap.xml`.
3. Bing Webmaster Tools → "Import from Google Search Console" (one click; also feeds DuckDuckGo and Yahoo). Yahoo Japan uses Google's index.
4. Korea: Naver Search Advisor → set `NAVER_SITE_VERIFICATION`, rebuild, submit the sitemap.
5. Links from outside: senior associations, card-game clubs (Schafkopf, Brisca, Hanafuda), local newspapers' "tips" columns, Wikipedia-adjacent game rule communities. A handful of real links beats any on-page tweak.
6. Expect 4–12 weeks before pages rank; check "Pages" and "Performance" in Search Console monthly.
