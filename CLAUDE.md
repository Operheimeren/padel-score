# padelscore.app

Simple padel score web app, mainly americano format. Plain HTML, JavaScript and CSS, no build step. Used mostly on mobile at the court. Private repo, push directly to main.

## Files
- index.html + js/script.js: setup page (points, single/double, courts, players)
- game.html + js/gamescript.js: match schedule, score entry, leaderboard logic
- js/leaderboard.js: renders leaderboard
- css/styles.css, css/stylesGame.css

## Decisions
- Points: odd values only (13 to 23), so no draws. Scores must sum to selected points, 0 allowed.
- Leaderboard default sort: total score, wins as tiebreak. Avg. and Score columns are clickable to sort.
- Tournament continues indefinitely.
- Both single (1v1) and double (2v2) must keep working.
- Languages: Norwegian and English. All user-visible text goes through js/i18n.js (data-i18n in HTML, t() in JS); every new text must be added in both languages.

## Plan
a. Small bug fixes (done)
b. New data model: store all state in localStorage, results per match, back button, edit earlier matches (done)
c. Expanded table: score per player per match, readable in landscape with horizontal scroll (done)
d. Fixed rotation schedule (round-robin) instead of random retry loops, fair sit-outs (done)
e. UI improvements, mobile first
f. PWA: installable on home screen, works offline. Also solves cache versioning of CSS/JS files via the service worker, so phones get new files after a change.
g. Deploy (free, European if possible; currently Domeneshop)
h. Analytics with Lodd (lodd.dev, cookieless)

## Later
- Tap a match in the extended leaderboard to jump to it and correct the result.

## Working rules
- Code, comments and commit messages in English.
- Reply in Norwegian, always in one plain-text code block, no tables. Keep replies short.
- Present a plan before changes. Work one step at a time and stop after each for testing.
- No commit, push or destructive commands without approval. Before commit show file list and git diff --stat.
- Read only the parts of files you need.
