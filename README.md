# Chaupal Games

40 Indian games (board, card, street, word and puzzle) that run in the browser. Play the computer or 2 to 4 friends on one device. Static site: HTML, CSS and plain JavaScript. No build step, no backend, no accounts. Favourites, recent games, stats and settings live in the browser's localStorage.

## Run locally
Open `index.html` in a browser, or serve the folder: `npx http-server .`

## Deploy free (Cloudflare Pages, no paid plan)
1. Make a free Cloudflare account.
2. Workers & Pages → Create → Pages → **Upload assets**.
3. Name the project (for example `chaupal`), drag this whole folder in, Deploy.
4. The site is live at `https://chaupal.pages.dev`. A custom domain is optional.

Alternatives that also work as-is: GitHub Pages (push the folder, enable Pages on the main branch) or Netlify Drop (drag the folder onto app.netlify.com/drop).

## Code map
- `js/core.js` – portal, routing (`#game-id`), sound, stats, favourites, pause, full screen, shared AI search.
- `js/race.js` – Ludo, Pachisi, Chaupar, Chowka Bhara (one race engine).
- `js/ladders.js` – Moksha Patam, Gyan Chaupar.
- `js/mancala.js` – Pallanguzhi, Ali Guli Mane.
- `js/graph.js` – Bagh-Chal, Aadu Puli Attam, Sholo Guti, Lau Kata Kati.
- `js/morris.js` – Navakankari, Tant Fant.
- `js/chaturanga.js`, `js/carrom.js`, `js/puzzles.js` (Knight tour, Tower of Brahma, Chautisa Yantra, Ganjifa Match).
- `js/classics.js` – Tic-Tac-Toe, Connect Four, Dots and Boxes, 2048, Sudoku.
- `js/words.js` – Hangman, Word Scramble. `js/chess.js` – Modern Chess.
- `js/cards.js` – Teen Patti (virtual points only), Bluff, Indian Rummy.
- `js/cricket.js` – Hand Cricket, Box Cricket. `js/party.js` – Drawing and Guessing.
- `js/outdoor.js` – Gilli Danda, Lagori, Marbles, Spinning Top, Kite Fighting, Hopscotch.

A game registers with `CH.register({ id, name, cat, blurb, how, thumb, start(stage, ui) })`. Use `ui.wait()` for every delay so pause and leaving a game stop it cleanly.

## Tests
`npm i -D playwright && npx playwright install chromium && node tests/run.mjs`
Checks rules logic (Chaturanga moves, carrom physics), random-plays every game for errors, and checks phone, tablet and desktop layouts.

## Changelog
**v3.0 (2026-12-04)**
- 20 new games (40 in total): Gilli Danda, Lagori, Marbles, Spinning Top, Kite Fighting, Hopscotch, Hand Cricket, Box Cricket, Indian Rummy, Teen Patti, Bluff, Chess, Tic-Tac-Toe, Connect Four, Drawing and Guessing, Hangman, Dots and Boxes, Sudoku, 2048, Word Scramble.
- Larger desktop play area with a side panel, themed table backgrounds per game, generated background music with volume, effects volume.
- Same-device multiplayer (2 to 4 players with names and colours) in most games, computer opponents kept.
- Ludo: pin pawns, glowing active yard, player-coloured dice.

**v2.1 (2026-12-04)**
- New homepage: illustrated hero with Play Ludo, Play Carrom and Surprise me, Most loved row, category tiles, richer thumbnails with hover play badge.
- Board finish: wood frames, grain and shading for Ludo, Pachisi, Chaupar, Chowka Bhara, Moksha Patam, Gyan Chaupar and Chaturanga; shaded Chaturanga pieces.

**v2.0 (2026-12-04)**
- New: pause/resume, full screen, sound effects with mute, restart confirmation, favourites, recent games, win/loss record per game, first-time how-to card, win and loss animations, turn indicators, "Most loved" row, keyboard shortcuts (`/` search, `P` pause, `Esc`).
- Ludo: Easy/Medium/Hard computer, rolling dice, smooth token hops, three-sixes rule, bonus roll for reaching home.
- Chowka Bhara: entry only on 4 (Chamma) or 8 (Ashta), blocking doubles, three bonus throws in a row lose the throw, shell toss animation.
- Moksha Patam / Gyan Chaupar: tokens glide along snakes and ladders; Moksha snakes made less brutal so games finish.
- Chaturanga: new computer (alpha-beta search, capture search, positional scoring, time limit), undo.
- Carrom: rebuilt physics, aim guide with predicted coin path, power meter, drag striker, queen and cover rules, last-coin fouls, board scoring, computer that test-simulates shots.
- Fixes: Pachisi pieces could get stuck one square from home (cowries never show 1); hidden overlays could block the board; carrom shots could stall when the tab throttled animation frames.

## Known limits
- Pallanguzhi and Ali Guli Mane play a single round (no multi-round "closed pits").
- Bagh-Chal and Aadu Puli Attam have no repetition rule; a draw is called after 80 quiet moves.
- Chaupar and Pachisi are two-player or four-player free-for-all (no team play).
- Puzzles have no computer opponent by design; Moksha Patam and Gyan Chaupar are pure luck, so they have no difficulty setting.
