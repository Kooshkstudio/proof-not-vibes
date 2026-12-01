# Case 01 · Frame It Well

**Freeze Frame** is a tiny turn-based puzzle game: bridges rise and fall on fixed rhythms, and a camera with very few
shots freezes whatever is inside its 3×3 frame. One AI (Claude) designed the levels and wrote the brief; a free model
(DeepSeek, via OpenCode) built the game. Every test passed. Level 3 promised "Two shots" and could be won with zero.

## Run it

```bash
cd game
node test.js          # rules + solver checks; exit code 1 if any assertion fails
```

Open `game/index.html` in a browser to play (no build, no dependencies; works on a phone).

## What is where

| Path | What it is |
|---|---|
| `game/` | The fixed game: `logic.js` (rules + solver), `test.js`, `index.html` |
| `game/logic.js` lines 325-360 | `solve(levelIndex, budget)`: breadth-first search over every state (position, tick in the cycle, frozen movers, film left). It calls the game's own `step()`, not a copy of the rules |
| `game/test.js` lines 160-163 | The promise as tests: level 1 needs the camera, level 2 needs both shots, level 3 is impossible with one shot and solvable with two |
| `original/` | The builder's original `logic.js` and `index.html` (level 3 solvable with 0 photos). Its original `test.js` was overwritten during the fix; its full output is in the log below |
| `brief/BRIEF.md` line 68 | The instruction that caused the gap: print the minimum film, "Do NOT assert these" |
| `evidence/builder-log.txt` | The builder's session log. Line 43: `budget 0: solvable, 21 actions`; line 127: `ALL ASSERTIONS PASSED`; line 680: the builder's own footnote ("Both printed, not asserted, per your instruction") |
| `evidence/l3-rebuild-evidence.md` | The fix, minute by minute: the first new layout still needed only 1 photo; the second needed exactly 2 |

## The numbers (from `node test.js`)

Level 3 after the fix: film 0 → no solution, film 1 → no solution, film 2 → 33 actions.

## What to take from it

1. If a promise matters, make it a test that fails, not a number that gets printed.
2. For a small, finite game, search every state instead of trusting a playtest.
3. Re-check the fix with the same tool. The first fix was wrong too.

Proven within the game's own rules: the solver calls the game's real logic, and its 33-action route wins when played in the real game.
Paths in the log were shortened for privacy; nothing else was edited.
