'use strict';

var Logic = require('./logic.js');

var failures = 0;

function assert(cond, msg) {
  if (cond) return;
  failures += 1;
  console.log('FAIL  ' + msg);
}

function eq(actual, expected, msg) {
  assert(actual === expected, msg + '  (got ' + JSON.stringify(actual) + ', expected ' + JSON.stringify(expected) + ')');
}

function clone(s) { return JSON.parse(JSON.stringify(s)); }

function replay(state, actions) {
  var s = state;
  for (var i = 0; i < actions.length; i++) s = Logic.step(s, actions[i]);
  return s;
}

function fmt(a) {
  if (a.type === 'move') return a.dir;
  if (a.type === 'wait') return 'wait';
  return 'shoot(' + a.r + ',' + a.c + ')';
}

// Rule tests run on fixed fixture levels (the original brief layouts, incl. platforms and a guard),
// so tuning the real levels never breaks them. Real levels are restored before the solver report.
var REAL = Logic.LEVELS.slice();
function row(r, a, b) { var o = []; for (var c = a; c <= b; c++) o.push([r, c]); return o; }
var FIXTURES = [
  { name: 'fx1', film: 1, hint: '', grid: ['#########', '#S..___E#', '#########'],
    movers: [{ id: 'b1', type: 'bridge', cells: [[1, 4], [1, 5], [1, 6]], down: 1, up: 3, phase: 0 }] },
  { name: 'fx2', film: 2, hint: '', grid: ['#########', '#S......#', '#_______#', '#_______#', '#......E#', '#########'],
    movers: [{ id: 'p1', type: 'platform', track: row(2, 1, 7), start: 0, dirStart: 1 },
             { id: 'p2', type: 'platform', track: row(3, 1, 7), start: 6, dirStart: -1 }] },
  { name: 'fx3', film: 2, hint: '', grid: ['###########', '#S........#', '#_________#', '#.........#', '#_________#', '#........E#', '###########'],
    movers: [{ id: 'p1', type: 'platform', track: row(2, 1, 9), start: 0, dirStart: 1 },
             { id: 'g1', type: 'guard', path: row(3, 1, 9), start: 8, dirStart: -1 },
             { id: 'p2', type: 'platform', track: row(4, 1, 9), start: 4, dirStart: 1 }] }
];
Logic.LEVELS.splice.apply(Logic.LEVELS, [0, Logic.LEVELS.length].concat(FIXTURES));

// ---------------------------------------------------------------- level 1
console.log('--- rules ---');

eq(Logic.solve(0, 0), null, 'level 1 is unsolvable with 0 film');

var sol1 = Logic.solve(0, 1);
assert(sol1 !== null && sol1.length > 0, 'level 1 is solvable with 1 film');
if (sol1) {
  var end1 = replay(Logic.newGame(0), sol1);
  assert(end1.won === true && end1.lost === false, 'level 1 solution actually wins');
}

// shoot freezes only movers with a cell inside the 3x3 frame
var g = Logic.newGame(0);
var shot = Logic.step(g, { type: 'shoot', r: 1, c: 3 });
assert(shot.frozen.b1 !== undefined, 'level 1: shot at (1,3) freezes bridge b1');
eq(shot.frozen.b1 && shot.frozen.b1.lowered, true, 'level 1: frozen bridge snapshot is lowered');
eq(shot.tick, 0, 'shooting does not advance the tick');
eq(shot.filmLeft, 0, 'shooting spends one film');
eq(g.filmLeft, 1, 'step does not mutate the input state');

// out-of-frame shot is a no-op and costs no film
var miss = Logic.step(Logic.newGame(0), { type: 'shoot', r: 1, c: 0 });
eq(miss.filmLeft, 1, 'a shot that freezes nothing costs no film');
eq(Object.keys(miss.frozen).length, 0, 'a shot that freezes nothing freezes nothing');

// frozen bridge stays in its state forever
var hold = shot;
for (var t = 0; t < 12; t++) hold = Logic.step(hold, { type: 'wait' });
eq(hold.frozen.b1.lowered, true, 'frozen bridge stays lowered after 12 ticks');
eq(Logic.moversAt(hold)[0].lowered, true, 'view: frozen bridge reports lowered');

// and a frozen lowered bridge is walkable
var walk = shot;
walk = Logic.step(walk, { type: 'move', dir: 'right' });
walk = Logic.step(walk, { type: 'move', dir: 'right' });
walk = Logic.step(walk, { type: 'move', dir: 'right' });
assert(walk.lost === false && walk.c === 4, 'player can stand on a frozen lowered bridge');

// level 2: shooting p1 must not freeze p2 (p2 is outside the frame)
var l2 = Logic.newGame(1);
var l2shot = Logic.step(l2, { type: 'shoot', r: 2, c: 2 });
assert(l2shot.frozen.p1 !== undefined, 'level 2: shot at (2,2) freezes p1');
assert(l2shot.frozen.p2 === undefined, 'level 2: shot at (2,2) does not freeze p2');
eq(l2shot.filmLeft, 1, 'level 2: one film spent of two');

// level 3: freeze the guard only, then it is blind
var l3 = Logic.newGame(2);
var l3shot = Logic.step(l3, { type: 'shoot', r: 3, c: 8 });
assert(l3shot.frozen.g1 !== undefined, 'level 3: shot at (3,8) freezes guard g1');
assert(l3shot.frozen.p1 === undefined && l3shot.frozen.p2 === undefined, 'level 3: that shot leaves both platforms moving');
eq(l3shot.frozen.g1.cell[0], 3, 'level 3: frozen guard row');
eq(l3shot.frozen.g1.cell[1], 9, 'level 3: frozen guard col');

// stand in the frozen guard's would-be sight line: not caught
var blind = clone(l3shot);
blind.r = 3; blind.c = 7;
var blindAfter = Logic.step(blind, { type: 'wait' });
assert(blindAfter.lost === false, 'frozen guard is blind (standing in its sight line is safe)');

// same spot with the guard moving: caught
var seen = Logic.newGame(2);
seen.r = 3; seen.c = 7;
var seenAfter = Logic.step(seen, { type: 'wait' });
assert(seenAfter.lost === true, 'a moving guard catches the player in its sight line');
eq(seenAfter.lostReason, 'The guard saw you.', 'caught reason text');

// falling
var fall1 = Logic.newGame(0);
fall1 = Logic.step(fall1, { type: 'move', dir: 'right' });
fall1 = Logic.step(fall1, { type: 'move', dir: 'right' });
fall1 = Logic.step(fall1, { type: 'move', dir: 'right' });
assert(fall1.lost === true, 'level 1: walking onto a raised bridge falls');
eq(fall1.lostReason, 'You fell.', 'fall reason text');

// platform leaves from under the player
var fall2 = Logic.newGame(1);
fall2.r = 2; fall2.c = 1; // p1 is at (2,1) on tick 0
var onPlat = Logic.step(fall2, { type: 'wait' });
assert(onPlat.lost === true, 'level 2: platform sliding away drops the player');
eq(onPlat.lostReason, 'You fell.', 'platform drop reason text');

// a chasm cell with nothing under it drops the player too
var fall3 = Logic.newGame(1);
fall3.r = 2; fall3.c = 4; // no platform there on tick 0
var emptyChasm = Logic.step(fall3, { type: 'wait' });
eq(emptyChasm.lostReason, 'You fell.', 'empty chasm reason text');

// moving guard's cell is not walkable
var block = Logic.newGame(2);
block.r = 3; block.c = 8;
var blockAfter = Logic.step(block, { type: 'move', dir: 'right' });
eq(blockAfter.c, 8, 'moving into a moving guard cell is blocked');

// a frozen guard is just a wall: it still blocks movement, but is blind
var wall = clone(l3shot);
wall.r = 3; wall.c = 8;
var wallAfter = Logic.step(wall, { type: 'move', dir: 'right' });
eq(wallAfter.c, 8, 'a frozen guard blocks movement like a wall');
assert(wallAfter.lost === false, 'a frozen guard blocks without catching');

// immutability of a plain move
var before = Logic.newGame(1);
var after = Logic.step(before, { type: 'move', dir: 'right' });
eq(before.c, 1, 'input state is untouched by step');
eq(after.c, 2, 'move applies to the returned state');
eq(before.tick, 0, 'input tick is untouched');

// ---------------------------------------------------------------- solver report
console.log('');
console.log('--- solver ---');
Logic.LEVELS.splice.apply(Logic.LEVELS, [0, Logic.LEVELS.length].concat(REAL));
eq(Logic.solve(0, 0), null, 'real level 1 needs the camera');
eq(Logic.solve(1, 1), null, 'real level 2 needs both shots');
eq(Logic.solve(2, 1), null, 'real level 3 is impossible with one shot');
assert(Logic.solve(2, 2) !== null, 'real level 3 is solvable with two shots (double frame)');

for (var li = 0; li < Logic.LEVELS.length; li++) {
  var lv = Logic.LEVELS[li];
  console.log('Level ' + (li + 1) + ' — "' + lv.name + '" — film ' + lv.film);
  console.log('  hint: ' + lv.hint);

  var minFilm = null;
  for (var b = 0; b <= 3; b++) {
    var sol = Logic.solve(li, b);
    console.log('  budget ' + b + ': ' + (sol ? 'solvable, ' + sol.length + ' actions' : 'no solution'));
    if (sol && minFilm === null) minFilm = b;
  }
  console.log('  minimum film needed: ' + (minFilm === null ? 'none up to 3' : minFilm));

  var own = Logic.solve(li, lv.film);
  if (own) {
    console.log('  shortest solution with the level film (' + own.length + ' actions):');
    console.log('    ' + own.map(fmt).join('  '));
    var check = replay(Logic.newGame(li), own);
    console.log('    replay check: ' + (check.won ? 'won at tick ' + check.tick : 'NOT WON'));
  } else {
    console.log('  shortest solution with the level film: NONE');
  }
  console.log('');
}

console.log(failures === 0 ? 'ALL ASSERTIONS PASSED' : failures + ' ASSERTION(S) FAILED');
process.exit(failures === 0 ? 0 : 1);
