(function (root) {
  'use strict';

  var DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

  // CAPTURE COPY (episode 01): level 3 restored to the DeepSeek-built original (test.js fixture fx3). Not the shipped game.
  function row(r, a, b) { var o = []; for (var c = a; c <= b; c++) o.push([r, c]); return o; }
  var LEVELS = [
    {
      name: 'One Beat',
      film: 1,
      hint: 'The bridge is down for one beat. Watch, then catch it.',
      grid: [
        '#########',
        '#S..___E#',
        '#########'
      ],
      movers: [
        { id: 'b1', type: 'bridge', cells: [[1, 4], [1, 5], [1, 6]], down: 1, up: 3, phase: 1 }
      ]
    },
    {
      name: 'Two Rhythms',
      film: 2,
      hint: 'Two bridges, two rhythms. One shot each.',
      grid: [
        '################',
        '#S..___...___.E#',
        '################'
      ],
      movers: [
        { id: 'b1', type: 'bridge', cells: [[1, 4], [1, 5], [1, 6]], down: 1, up: 3, phase: 1 },
        { id: 'b2', type: 'bridge', cells: [[1, 10], [1, 11], [1, 12]], down: 1, up: 4, phase: 2 }
      ]
    },
    {
      name: 'Frame It Well',
      film: 2,
      hint: 'Three things to stop. Two shots. Frame it well.',
      grid: ['###########', '#S........#', '#_________#', '#.........#', '#_________#', '#........E#', '###########'],
      movers: [{ id: 'p1', type: 'platform', track: row(2, 1, 9), start: 0, dirStart: 1 },
               { id: 'g1', type: 'guard', path: row(3, 1, 9), start: 8, dirStart: -1 },
               { id: 'p2', type: 'platform', track: row(4, 1, 9), start: 4, dirStart: 1 }]
    }
  ];

  function mod(a, n) { return ((a % n) + n) % n; }

  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }

  // Ping-pong index on a track/path of n cells.
  function pingpong(n, start, dir, t) {
    if (n <= 1) return 0;
    var period = 2 * (n - 1);
    var p = mod(start + dir * t, period);
    return p <= n - 1 ? p : period - p;
  }

  function trackOf(m) { return m.type === 'platform' ? m.track : m.path; }

  function moverCycle(m) {
    if (m.type === 'bridge') return Math.max(1, m.down + m.up);
    var n = trackOf(m).length;
    return n <= 1 ? 1 : 2 * (n - 1);
  }

  function cycleLCM(level) {
    var l = 1;
    for (var i = 0; i < level.movers.length; i++) {
      var c = moverCycle(level.movers[i]);
      l = (l / gcd(l, c)) * c;
    }
    return l;
  }

  function tileAt(levelIndex, r, c) {
    var level = LEVELS[levelIndex];
    if (!level) return '#';
    if (r < 0 || c < 0 || r >= level.grid.length || c >= level.grid[0].length) return '#';
    return level.grid[r].charAt(c);
  }

  // Pure snapshot of a mover at a given tick (frozen movers keep theirs).
  function moverSnapshot(m, tick) {
    if (m.type === 'bridge') {
      var cycle = Math.max(1, m.down + m.up);
      var pos = mod(tick + m.phase, cycle);
      return { type: 'bridge', cells: m.cells.map(function (p) { return [p[0], p[1]]; }), lowered: pos < m.down };
    }
    if (m.type === 'platform') {
      var idx = pingpong(m.track.length, m.start, m.dirStart, tick);
      var cell = m.track[idx];
      return { type: 'platform', cell: [cell[0], cell[1]] };
    }
    var n = m.path.length;
    var gi = pingpong(n, m.start, m.dirStart, tick);
    var gc = m.path[gi];
    var dir;
    if (n <= 1) {
      dir = [0, m.dirStart >= 0 ? 1 : -1];
    } else {
      var gi2 = pingpong(n, m.start, m.dirStart, tick + 1);
      var gc2 = m.path[gi2];
      dir = [gc2[0] - gc[0], gc2[1] - gc[1]];
    }
    return { type: 'guard', cell: [gc[0], gc[1]], dir: dir };
  }

  function snapCells(snap) {
    return snap.type === 'bridge' ? snap.cells : [snap.cell];
  }

  function sameCell(a, b) { return a[0] === b[0] && a[1] === b[1]; }

  function moverStates(level, state) {
    var out = [];
    for (var i = 0; i < level.movers.length; i++) {
      var m = level.movers[i];
      var isFrozen = Object.prototype.hasOwnProperty.call(state.frozen, m.id);
      out.push({
        id: m.id,
        type: m.type,
        frozen: isFrozen,
        snap: isFrozen ? state.frozen[m.id] : moverSnapshot(m, state.tick)
      });
    }
    return out;
  }

  function newGame(levelIndex) {
    var level = LEVELS[levelIndex];
    var sr = 0, sc = 0;
    for (var r = 0; r < level.grid.length; r++) {
      var i = level.grid[r].indexOf('S');
      if (i >= 0) { sr = r; sc = i; }
    }
    return {
      level: levelIndex,
      tick: 0,
      r: sr,
      c: sc,
      filmLeft: level.film,
      frozen: {},
      won: false,
      lost: false,
      lostReason: null
    };
  }

  function cloneState(s) {
    return {
      level: s.level,
      tick: s.tick,
      r: s.r,
      c: s.c,
      filmLeft: s.filmLeft,
      frozen: JSON.parse(JSON.stringify(s.frozen)),
      won: s.won,
      lost: s.lost,
      lostReason: s.lostReason
    };
  }

  function isWall(level, r, c) {
    if (r < 0 || c < 0 || r >= level.grid.length || c >= level.grid[0].length) return true;
    return level.grid[r].charAt(c) === '#';
  }

  // Is (r,c) held up by a lowered bridge or a platform?
  function supported(level, state, r, c) {
    var ms = moverStates(level, state);
    for (var i = 0; i < ms.length; i++) {
      var snap = ms[i].snap;
      if (snap.type === 'bridge') {
        if (snap.lowered) {
          for (var j = 0; j < snap.cells.length; j++) if (sameCell(snap.cells[j], [r, c])) return true;
        }
      } else if (snap.type === 'platform') {
        if (sameCell(snap.cell, [r, c])) return true;
      }
    }
    return false;
  }

  // Guard cells block movement: a moving guard stands there, and a frozen
  // guard is "just a wall".
  function guardBlockCells(level, state) {
    var ms = moverStates(level, state);
    var out = [];
    for (var i = 0; i < ms.length; i++) if (ms[i].type === 'guard') out.push(ms[i].snap.cell);
    return out;
  }

  // Cells a moving guard can see (frozen guards are blind).
  function guardSight(level, state) {
    var ms = moverStates(level, state);
    var out = [];
    for (var i = 0; i < ms.length; i++) {
      if (ms[i].frozen || ms[i].type !== 'guard') continue;
      var cell = ms[i].snap.cell, dir = ms[i].snap.dir;
      for (var d = 1; d <= 3; d++) {
        var rr = cell[0] + dir[0] * d, cc = cell[1] + dir[1] * d;
        if (isWall(level, rr, cc)) break;
        out.push([rr, cc]);
      }
    }
    return out;
  }

  function caught(level, state) {
    var ms = moverStates(level, state);
    var i, j;
    for (i = 0; i < ms.length; i++) {
      if (ms[i].frozen || ms[i].type !== 'guard') continue;
      if (sameCell(ms[i].snap.cell, [state.r, state.c])) return true;
    }
    var sight = guardSight(level, state);
    for (j = 0; j < sight.length; j++) if (sameCell(sight[j], [state.r, state.c])) return true;
    return false;
  }

  function step(state, action) {
    var s = cloneState(state);
    if (s.won || s.lost || !action) return s;
    var level = LEVELS[s.level];

    if (action.type === 'move') {
      var d = DIRS[action.dir];
      if (!d) return s;
      var nr = s.r + d[0], nc = s.c + d[1];
      var blockedByGuard = false;
      var gcells = guardBlockCells(level, s);
      for (var i = 0; i < gcells.length; i++) if (sameCell(gcells[i], [nr, nc])) blockedByGuard = true;
      if (!isWall(level, nr, nc) && !blockedByGuard) { s.r = nr; s.c = nc; }
    } else if (action.type === 'shoot') {
      if (s.filmLeft <= 0) return s;
      if (typeof action.r !== 'number' || typeof action.c !== 'number') return s;
      var ms = moverStates(level, s);
      var hits = [];
      for (var k = 0; k < ms.length; k++) {
        if (ms[k].frozen) continue;
        var cells = snapCells(ms[k].snap);
        for (var z = 0; z < cells.length; z++) {
          if (Math.abs(cells[z][0] - action.r) <= 1 && Math.abs(cells[z][1] - action.c) <= 1) { hits.push(ms[k]); break; }
        }
      }
      if (!hits.length) return s;
      for (var h = 0; h < hits.length; h++) s.frozen[hits[h].id] = hits[h].snap;
      s.filmLeft -= 1;
      return s;
    } else if (action.type !== 'wait') {
      return s;
    }

    s.tick += 1;

    var ch = level.grid[s.r].charAt(s.c);
    if (ch === 'E') { s.won = true; return s; }
    if (ch === '_' && !supported(level, s, s.r, s.c)) {
      s.lost = true; s.lostReason = 'You fell.';
      return s;
    }
    if (caught(level, s)) {
      s.lost = true; s.lostReason = 'The guard saw you.';
      return s;
    }
    return s;
  }

  // ---- solver ----

  function frozenKey(s) {
    var ids = Object.keys(s.frozen).sort();
    var parts = [];
    for (var i = 0; i < ids.length; i++) parts.push(ids[i] + ':' + JSON.stringify(s.frozen[ids[i]]));
    return parts.join(';');
  }

  function candidateActions(level, s) {
    var acts = [
      { type: 'move', dir: 'up' },
      { type: 'move', dir: 'down' },
      { type: 'move', dir: 'left' },
      { type: 'move', dir: 'right' },
      { type: 'wait' }
    ];
    if (s.filmLeft <= 0) return acts;

    var ms = moverStates(level, s);
    var seenSets = Object.create(null);
    for (var a = 0; a < ms.length; a++) {
      if (ms[a].frozen) continue;
      var cells = snapCells(ms[a].snap);
      for (var b = 0; b < cells.length; b++) {
        for (var dr = -1; dr <= 1; dr++) {
          for (var dc = -1; dc <= 1; dc++) {
            var rr = cells[b][0] + dr, cc = cells[b][1] + dc;
            if (rr < 0 || cc < 0 || rr >= level.grid.length || cc >= level.grid[0].length) continue;
            var hitIds = [];
            for (var q = 0; q < ms.length; q++) {
              if (ms[q].frozen) continue;
              var cs = snapCells(ms[q].snap);
              for (var z = 0; z < cs.length; z++) {
                if (Math.abs(cs[z][0] - rr) <= 1 && Math.abs(cs[z][1] - cc) <= 1) { hitIds.push(ms[q].id); break; }
              }
            }
            if (!hitIds.length) continue;
            var sig = hitIds.sort().join(',');
            if (seenSets[sig]) continue;
            seenSets[sig] = true;
            acts.push({ type: 'shoot', r: rr, c: cc });
          }
        }
      }
    }
    return acts;
  }

  function solve(levelIndex, budget) {
    var level = LEVELS[levelIndex];
    if (!level) return null;
    var start = newGame(levelIndex);
    start.filmLeft = Math.max(0, Math.floor(typeof budget === 'number' ? budget : 0));
    if (start.won) return [];

    var period = cycleLCM(level);
    var seen = Object.create(null);
    var keyOf = function (s) {
      return s.r + ',' + s.c + ',' + (s.tick % period) + ',' + s.filmLeft + ',' + frozenKey(s);
    };
    seen[keyOf(start)] = true;

    var queue = [{ s: start, path: [] }];
    var head = 0;
    var CAP = 500000;

    while (head < queue.length) {
      var node = queue[head++];
      var cur = node.s;
      if (cur.tick >= 200) continue;
      var acts = candidateActions(level, cur);
      for (var i = 0; i < acts.length; i++) {
        var ns = step(cur, acts[i]);
        if (ns.lost) continue;
        var k = keyOf(ns);
        if (seen[k]) continue;
        seen[k] = true;
        var path = node.path.concat([acts[i]]);
        if (ns.won) return path;
        queue.push({ s: ns, path: path });
        if (queue.length > CAP) return null;
      }
    }
    return null;
  }

  // ---- view helpers (no DOM) ----

  function moversAt(state) {
    var level = LEVELS[state.level];
    var ms = moverStates(level, state);
    return ms.map(function (st) {
      return {
        id: st.id,
        type: st.type,
        frozen: st.frozen,
        cells: snapCells(st.snap),
        lowered: st.snap.type === 'bridge' ? st.snap.lowered : null,
        dir: st.snap.type === 'guard' ? st.snap.dir : null
      };
    });
  }

  function sightCells(state) {
    return guardSight(LEVELS[state.level], state);
  }

  var API = {
    LEVELS: LEVELS,
    DIRS: DIRS,
    newGame: newGame,
    step: step,
    solve: solve,
    moversAt: moversAt,
    sightCells: sightCells,
    tileAt: tileAt,
    cycleLCM: cycleLCM
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Logic = API;
})(this);
