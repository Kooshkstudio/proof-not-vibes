# Prototype 3 — "Freeze Frame"

Read `COMMON.md` (in this folder) first; it applies fully.

## Idea
A turn-based grid. Things move on fixed rhythms: drawbridges rise and fall, platforms slide over chasms, a guard patrols. You have a camera with very few shots. Whatever is inside the 3x3 viewfinder when you shoot freezes forever in that exact state. Watch the rhythms, fail, retry, and find the few perfect moments to shoot.

## Tiles
`#` wall, `.` floor, `_` chasm (stepping on it without a lowered bridge/platform under you = fall), `S` start (floor), `E` exit.

## Movers (listed per level; each has an `id`)
- **bridge**: a list of cells (all chasm cells). Cycle: `down` ticks lowered (walkable), then `up` ticks raised (chasm), repeating; `phase` = starting offset into the cycle (phase 0 = first lowered tick). If the bridge rises while the player stands on it, the player falls.
- **platform**: occupies one cell on a horizontal `track` (list of chasm cells in order). Moves one cell per tick, ping-pong (reverses at the ends); `start` = index on track, `dirStart` = +1 or -1. Platforms do NOT carry the player: if the platform moves away from under the player, the player falls. The cell where a platform currently is counts as walkable.
- **guard**: walks back and forth along `path` (list of floor cells), one cell per tick, ping-pong; `start` index, `dirStart` ±1. Faces the direction it is walking. It sees up to 3 cells straight ahead in its facing direction; walls block sight. A moving guard's cell is not walkable. If after a tick the player is inside the guard's sight or on the guard's cell → caught. A FROZEN guard is blind and is just a wall.

## Rules (logic.js)
- State: `{level, tick, r, c, filmLeft, frozen: {id: snapshot}, won, lost, lostReason}`. Mover state at any tick is computed from `tick` (pure function), except frozen movers which keep their snapshot.
- Action `{type:'move', dir}` or `{type:'wait'}`:
  1. Player moves to the target if it is not a wall and not a moving guard's cell (moving into a chasm IS allowed — you fall). `wait` stays.
  2. `tick += 1`; unfrozen movers advance.
  3. Checks, in order: exit reached → won; player cell is chasm with no lowered bridge / platform under it → lost "You fell."; caught by a guard → lost "The guard saw you."
- Action `{type:'shoot', r, c}`: requires filmLeft > 0. Freezes every unfrozen mover that has ANY of its current cells inside the 3x3 square centred on (r, c). filmLeft -= 1. Does NOT advance the tick.
- `solve(levelIndex, filmBudget)`: BFS over (r, c, tick mod cycleLCM, frozen snapshots, filmLeft) with actions 4 moves, wait, and shoot at every cell where it would freeze at least one mover (dedupe shots that freeze the same set). Never take losing actions. Cap the search at tick 200. Return shortest action list or null.

## UI specifics
- Movers drawn clearly: bridge planks (lowered = solid wood, raised = thin dashed outline), platform = metal slab, guard = red triangle pointing where it faces, with a faint red sight cone over its sight cells. Frozen movers turn black-and-white with a white photo border and a tiny camera tag.
- "Next tick" preview: draw a faint ghost of where each unfrozen mover will be next tick, so rhythms can be read.
- Bottom bar: Undo, Reset, "Wait", and "📷 Shoot (n)" toggle. With shoot mode on, a 3x3 viewfinder outline follows the pointer/finger; tap to shoot (white flash 120ms), mode turns off. Desktop: Space = wait, F = shoot mode.
- Show "tick 12" small in the top bar.

## Levels (exact; cells are (row, col), 0-based, row 0 = top wall)
Level 1 — film 1 — hint: "The bridge is down for one beat. Catch it."
```
#########
#S..___E#
#########
bridge b1: cells (1,4) (1,5) (1,6); down 1, up 3, phase 0
```
Level 2 — film 2 — hint: "Two platforms. They never wait for you."
```
#########
#S......#
#_______#
#_______#
#......E#
#########
platform p1: track row 2, cols 1..7; start 0, dirStart +1
platform p2: track row 3, cols 1..7; start 6, dirStart -1
```
Level 3 — film 2 — hint: "Three things to stop. Two shots. Frame it well."
```
###########
#S........#
#_________#
#.........#
#_________#
#........E#
###########
platform p1: track row 2, cols 1..9; start 0, dirStart +1
guard g1: path row 3, cols 1..9; start 8, dirStart -1
platform p2: track row 4, cols 1..9; start 4, dirStart +1
```

## test.js must check
- Level 1: unsolvable with 0 film, solvable with 1.
- Shooting freezes only movers with a cell inside the 3x3 frame; frozen bridge stays in its state forever; frozen guard is blind.
- Falling and being caught set `lost` with the right reason.
- For levels 2 and 3: print the minimum film needed (try 0,1,2,3) and the shortest solution with the level's own film. Do NOT assert these; just print them clearly (I will tune the layouts).
