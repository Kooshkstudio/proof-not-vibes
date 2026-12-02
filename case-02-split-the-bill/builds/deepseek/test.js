const splitBill = require("./logic.js");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("PASS " + name);
  } catch (err) {
    failed++;
    console.error("FAIL " + name + "\n  " + err.message);
  }
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error((label || "value") + ": expected " + expected + ", got " + actual);
  }
}

function assertThrows(fn, label) {
  try {
    fn();
  } catch (err) {
    return;
  }
  throw new Error((label || "call") + ": expected an error, none thrown");
}

test("splits a simple bill evenly", () => {
  assertEqual(splitBill(100, 20, 4), 30);
});

test("zero tip", () => {
  assertEqual(splitBill(90, 0, 3), 30);
});

test("zero total", () => {
  assertEqual(splitBill(0, 15, 2), 0);
});

test("rounds to whole cents", () => {
  assertEqual(splitBill(100, 0, 3), 33.33);
});

test("handles decimal totals", () => {
  assertEqual(splitBill(47.5, 15, 2), 27.31);
});

test("single person pays full amount plus tip", () => {
  assertEqual(splitBill(80, 25, 1), 100);
});

test("rejects negative total", () => {
  assertThrows(() => splitBill(-10, 10, 2), "negative total");
});

test("rejects negative tip", () => {
  assertThrows(() => splitBill(50, -5, 2), "negative tip");
});

test("rejects zero people", () => {
  assertThrows(() => splitBill(50, 10, 0), "zero people");
});

test("rejects fractional people", () => {
  assertThrows(() => splitBill(50, 10, 2.5), "fractional people");
});

test("rejects non-numeric input", () => {
  assertThrows(() => splitBill("100", 10, 2), "string total");
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed === 0 ? 0 : 1);
