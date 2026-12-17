# padelscore.app

Simple padel score web app, mainly americano format. Plain HTML, JavaScript and CSS, no build step. Used mostly on mobile at the court. Private repo, push directly to main.

## Files
- index.html + js/script.js: setup page (points, single/double, courts, players)
- no/index.html: Norwegian setup page (<base href="../">)
- americano/index.html, no/americano/index.html + css/guide.css: guide with FAQ
- game.html + js/gamescript.js: match schedule, score entry, leaderboard logic
- js/leaderboard.js: renders leaderboard
- css/styles.css, css/stylesGame.css

## Decisions
- Points: odd values only (13 to 23), so no draws. Scores must sum to selected points, 0 allowed.
- Leaderboard default sort: total score, wins as tiebreak. Avg. and Score columns are clickable to sort.
- Tournament continues indefinitely.
- Starting on the bench: when more players than places, the start page offers Random (default) or Choose. Chosen players sit out the first match only; the rest of the bench is filled at random, then the normal fair rotation takes over. The choice resets when it no longer fits the players or setup, and is not remembered for the next tournament.
- Both single (1v1) and double (2v2) must keep working.
- Languages: Norwegian and English. All user-visible text goes through js/i18n.js (data-i18n in HTML, t() in JS); every new text must be added in both languages. Exception: the guide pages (americano/, no/americano/) have their text directly in the HTML, since each page has one language.
- Language URLs: English at / and /americano/, Norwegian at /no/ and /no/americano/, linked with canonical and hreflang. On these pages the URL decides the language (data-page-lang) and the visit saves it; game.html follows the saved choice. / redirects to /no/ only when Norwegian is saved (inline script at the top of index.html). no/index.html is a copy of index.html with Norwegian text: change markup in both; tests/pages.test.js checks they match.

## Plan
a. Small bug fixes (done)
b. New data model: store all state in localStorage, results per match, back button, edit earlier matches (done)
c. Expanded table: score per player per match, readable in landscape with horizontal scroll (done)
d. Fixed rotation schedule (round-robin) instead of random retry loops, fair sit-outs (done)
e. UI improvements, mobile first (done)
   e1. Add players: Enter adds, keyboard stays open, focus back in the field (done)
   e2. Start page: css/base.css with colors, light/dark mode via menu button top right, segmented buttons, player list with delete and Clear list, count with allowed range, Start fixed at bottom, Continue card, remember last setup (done)
   e3. Match page: courts as cards with large score fields and numeric keypad, header with round and match, clear who sits out, Back and Next fixed at bottom, Info and Leaderboard as panels, score field selected on tap (done)
   e4. Leaderboard (Simple and Extended): new style, win/loss colors that work in dark mode. Fixed two known bugs: list overlapping the footer, and ending up below the match in landscape (done)
   e5. Languages: Norwegian and English via js/i18n.js, choice in the menu, stored separately (done)
f. PWA: installable on home screen, works offline. Also solves cache versioning of CSS/JS files via the service worker, so phones get new files after a change. (done)
g. Deploy: GitHub Pages, no change (done)
h. Analytics with Lodd (lodd.dev, cookieless) (done)
i. SEO and AI visibility: language URLs with hreflang, guide pages with FAQ, metadata and Open Graph, robots.txt, sitemap.xml, llms.txt (done)

## Lodd
- Site padelscore.app. Script tag in <head> of index.html and game.html (https://lodd.dev/tracking/v1.js). data-site-id and data-tracking-secret are public by nature and may be in the HTML. No API keys in the repo; the Lodd MCP key lives in ~/.config/lodd/credentials.json.
- Page views are tracked automatically.
- Custom event: tournament_started in startGame() (js/script.js), properties { type: "single"|"double", courts: 1|2 }. Never send player names or other personal data.
- Always guard calls with window.ca && typeof window.ca.track === 'function', so the app works when the script is blocked or offline.
- sw.js ignores cross-origin requests, so Lodd is never cached or intercepted. Do not add Lodd to ASSETS.
- Lodd ignores user agents containing "headless"; set a normal user agent when testing in headless Chrome.

## Later
- Tap a match in the extended leaderboard to jump to it and correct the result.

## Working rules
- Code, comments and commit messages in English.
- Reply in Norwegian, always in one plain-text code block, no tables. Keep replies short.
- Present a plan before changes. Work one step at a time and stop after each for testing.
- No commit, push or destructive commands without approval. Before commit show file list and git diff --stat.
- Read only the parts of files you need.
