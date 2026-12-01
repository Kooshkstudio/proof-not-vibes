# Common rules for every prototype (read fully)

You are building ONE tiny greybox puzzle prototype in plain HTML/JS. It will be played on a phone (portrait, 390x844) and on desktop.

## Files (create exactly these, in your current folder, nothing else)
- `logic.js` — pure game rules. NO DOM, no canvas, no timers. Wrap as UMD:
  `(function(root){ ... ; if (typeof module !== 'undefined') module.exports = API; else root.Logic = API; })(this);`
  It must export: `LEVELS` (array), `newGame(levelIndex)` returning a plain state object, `step(state, action)` returning a NEW state (never mutate the input), and `solve(levelIndex, budget)` (BFS, described in the brief) returning the shortest action list or `null`.
- `index.html` — UI and rendering with `<canvas>`, loads `<script src="logic.js"></script>`. All CSS/JS inline except logic.js. No external libraries, fonts, images, or network requests.
- `test.js` — run with `node test.js`. Uses `require('./logic.js')`. Asserts the rules described in the brief and prints, for every level, the solver result (solution length and the budget numbers asked for in the brief). Exit code 1 if any assert fails.

## UI requirements
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `touch-action: none` on the canvas, no page scroll, no horizontal overflow.
- Dark greybox look: background #15161a, text #e8e6e3, clean flat shapes. Readable at phone size. The canvas scales to fit the width (max 520px) and keeps square cells.
- Top bar: title, level number "1 / 3", one-line hint text for the level.
- Bottom bar: big buttons (min 48px tall): Undo, Reset, plus the game-specific buttons in the brief.
- Input: swipe on the canvas (threshold 24px) = move in that direction; desktop arrow keys / WASD; Z = undo; R = reset.
- Undo keeps a history stack of states.
- When the level is won: overlay with the win text and a "Next" button (last level: "Play again" goes to level 1). When the player fails: short overlay with the reason and a "Try again" button (which resets the level).
- Small level picker (dots or numbers) to jump between levels.
- Light, quick animations are welcome (tweening the player 120ms) but must never block input for long.

## Process
1. Write `logic.js` and `test.js` first. Run `node test.js` until it passes.
2. Then write `index.html`.
3. You cannot open a browser. Make sure there are no syntax errors: run `node -e "require('./logic.js')"`.

## Do not
- Do not use git, do not commit, do not touch files outside this folder.
- Do not add npm packages, build tools, or extra files.
- Do not change the level layouts or rules in the brief. If the solver says a level is impossible or too easy, REPORT it — do not fix it by editing the level.

## Report (final message)
What you built, the full output of `node test.js`, and anything you were unsure about.
