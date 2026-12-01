# Level 3 rebuild: what happened (evidence)

Source: the Claude Code session (model `claude-opus-5-5`) that directed the free-model builder on 2026-11-27.
Times are UTC. Nothing here is reconstructed: each line quotes that session's tool output.

| UTC | Step | Output (quoted) |
|---|---|---|
| 11:42:12 | Claude runs DeepSeek's own tests | `Level 3 — "Frame It Well" — film 2 … budget 0: solvable, 21 actions` (and ALL ASSERTIONS PASSED) |
| 11:43:04 | Try 1: a new layout, checked with the solver for film 0..3 | `L3 film0..3 lengths: - 17 16 16` → still solvable with **1** photo: the promise "Two shots" still broken |
| 11:43:27 | Try 2: another layout | `- - 33 29` → no way out with 0 or 1 photo, **33 moves with 2** |
| 11:43:31 | Claude's note | "Level 3 now needs exactly 2 shots, and only works if you catch both nearby bridges in one frame at the one tick they're both down." |
| 11:43:38 | Applies the levels; the old rule tests fail | `FAIL level 1: frozen bridge snapshot is lowered …` (tests were written against the old layouts) |
| 11:43:40 | Fix to the tests | old layouts kept as test-only fixtures; minimum-film assertions added for the real levels (test.js 160-163) |
| 11:43:55 | Result | `Level 3 … budget 2: solvable, 33 actions / minimum film needed: 2 / ALL ASSERTIONS PASSED` |

Total: about 1.5 minutes, 2 candidate layouts; the first candidate was itself wrong (needed 1 photo) and the solver caught it.
