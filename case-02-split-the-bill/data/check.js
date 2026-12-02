'use strict';
// Episode 02 proof: does each AI-built bill splitter collect exactly the bill plus tip?
// Runs every app's own logic.js (builds/<model>/logic.js, untouched) over 1,074,654 bills:
//   totals $1.00 .. $200.00 in every cent, tips 0/10/15/18/20/25 %, 2..10 people.
// "Owed" = bill + tip, rounded to the cent (integer math, half up). "Paid" = what the app tells
// everyone to pay, added up. Writes data/ep02.json. Every number on screen comes from this file.
var path = require('path'), fs = require('fs'), cp = require('child_process');
var B = path.join(__dirname, '..', 'builds');
var MODELS = { deepseek: 'deepseek-v4.1-flash-free (OpenCode)', mimo: 'mimo-v2.6-flash-free (OpenCode)',
  nemotron: 'nemotron-3.5-super-vl-free (OpenCode)', deepseek_fix: 'deepseek-v4.1-flash-free (OpenCode), after one question', deepseek_fix2: 'deepseek-v4.1-flash-free (OpenCode), after two questions' };
var TIPS = [0, 10, 15, 18, 20, 25], PEOPLE = [2, 3, 4, 5, 6, 7, 8, 9, 10];

function load(dir) {
  var m = require(path.join(dir, 'logic.js'));
  return typeof m === 'function' ? m : (m.splitBill || m.default);
}
function owedCents(tc, tip) { return Math.floor((tc * (100 + tip) * 2 + 100) / 200); }   // round half up, exact
function paidCents(r, people) {
  if (typeof r === 'number') return Math.round(r * 100) * people;
  if (Array.isArray(r)) return r.reduce(function (a, x) { return a + Math.round((typeof x === 'number' ? x : x.amount) * 100); }, 0);
  if (r && typeof r === 'object') {
    if (Array.isArray(r.shares)) return paidCents(r.shares, people);
    var each = r.perPerson !== undefined ? r.perPerson : r.each;
    if (typeof each === 'number') return Math.round(each * 100) * people;
  }
  throw new Error('unknown result shape: ' + JSON.stringify(r));
}
function show(r) { return typeof r === 'number' ? r : JSON.stringify(r); }

var EXAMPLES = [[100, 0, 3], [11, 0, 3], [47.5, 15, 2], [86.4, 18, 7]];
var apps = [];
Object.keys(MODELS).forEach(function (name) {
  var dir = path.join(B, name);
  if (!fs.existsSync(path.join(dir, 'logic.js'))) { console.log(name, ': no logic.js'); return; }
  var split = load(dir);
  var t = cp.spawnSync('node', ['test.js'], { cwd: dir, encoding: 'utf8' });
  var out = (t.stdout || '') + (t.stderr || '');
  var pass = (out.match(/^\s*(PASS|ok|✓)/gim) || []).length, fail = (out.match(/^\s*(FAIL|not ok|✗)/gim) || []).length;
  var a = { name: name, model: MODELS[name], tests: { exit: t.status, passed: pass, failed: fail },
    bills: 0, off: 0, short: 0, over: 0, centsShort: 0, centsOver: 0, maxShort: 0, maxOver: 0, byPeople: {}, examples: [] };
  for (var tc = 100; tc <= 20000; tc++) for (var i = 0; i < TIPS.length; i++) for (var j = 0; j < PEOPLE.length; j++) {
    var p = PEOPLE[j], tip = TIPS[i], owed = owedCents(tc, tip), paid = paidCents(split(tc / 100, tip, p), p), d = paid - owed;
    a.bills++;
    var bp = a.byPeople[p] || (a.byPeople[p] = { bills: 0, off: 0 }); bp.bills++;
    if (d !== 0) { a.off++; bp.off++; }
    if (d < 0) { a.short++; a.centsShort -= d; a.maxShort = Math.max(a.maxShort, -d); }
    if (d > 0) { a.over++; a.centsOver += d; a.maxOver = Math.max(a.maxOver, d); }
  }
  a.offPct = +(100 * a.off / a.bills).toFixed(1);
  EXAMPLES.forEach(function (e) {
    var r = split(e[0], e[1], e[2]); var tcE = Math.round(e[0] * 100);
    a.examples.push({ total: e[0], tip: e[1], people: e[2], result: show(r), paidCents: paidCents(r, e[2]), owedCents: owedCents(tcE, e[1]) });
  });
  apps.push(a);
  console.log(name, 'tests exit', t.status, 'pass', pass, 'fail', fail, '| bills', a.bills, 'off', a.off, '(' + a.offPct + '%)',
    'short', a.short, 'over', a.over, 'max short', a.maxShort, 'max over', a.maxOver);
  a.examples.forEach(function (x) { console.log('   ', x.total, x.tip + '%', x.people, 'ppl ->', x.result, 'paid', x.paidCents, 'owed', x.owedCents); });
});
fs.writeFileSync(path.join(__dirname, 'ep02.json'), JSON.stringify({ grid: { totals: '$1.00-$200.00 every cent', tips: TIPS, people: PEOPLE }, apps: apps }, null, 1));
