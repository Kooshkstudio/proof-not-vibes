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

function assertDeepEqual(actual, expected, label) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      (label || "value") + ": expected [" + expected + "], got [" + actual + "]"
    );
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

// Trusted total: integer cents and exact BigInt arithmetic, rounded half up.
// The app must never be used to work out its own expected answer.
function trustedTotalCents(total, tipPercent) {
  const billCents = BigInt(Math.round(total * 100));
  const tipBasisPoints = BigInt(Math.round(tipPercent * 100)); // 1% = 100 bp
  const numerator = billCents * (10000n + tipBasisPoints);
  const denominator = 10000n;
  return Number((2n * numerator + denominator) / (2n * denominator));
}

// The invariant the app depends on: the amounts shown, paid by everyone,
// cover the bill plus tip exactly, down to the cent.
function assertSplitsExactly(total, tipPercent, people, label) {
  const where =
    (label || "split") +
    " (total " + total + ", tip " + tipPercent + "%, " + people + " people)";
  const shares = splitBill(total, tipPercent, people);

  if (!Array.isArray(shares)) throw new Error(where + ": expected an array of shares");
  if (shares.length !== people) {
    throw new Error(where + ": expected " + people + " shares, got " + shares.length);
  }

  const expectedCents = trustedTotalCents(total, tipPercent);
  let sumCents = 0;
  let minCents = Infinity;
  let maxCents = -Infinity;

  for (const share of shares) {
    if (typeof share !== "number" || !isFinite(share) || share < 0) {
      throw new Error(where + ": bad share " + share);
    }
    const cents = Math.round(share * 100);
    if (Math.abs(share * 100 - cents) > 1e-6) {
      throw new Error(where + ": share " + share + " is not a whole number of cents");
    }
    sumCents += cents;
    if (cents < minCents) minCents = cents;
    if (cents > maxCents) maxCents = cents;
  }

  if (sumCents !== expectedCents) {
    throw new Error(
      where + ": shares add up to " + sumCents + " cents, expected " + expectedCents
    );
  }
  // Fairness: nobody is asked for more than one cent over anyone else.
  if (maxCents - minCents > 1) {
    throw new Error(where + ": shares vary by more than 1 cent (" + minCents + ".." + maxCents + ")");
  }
  return shares;
}

test("splits a simple bill evenly", () => {
  assertDeepEqual(splitBill(100, 20, 4), [30, 30, 30, 30]);
});

test("zero tip", () => {
  assertDeepEqual(splitBill(90, 0, 3), [30, 30, 30]);
});

test("zero total", () => {
  assertDeepEqual(splitBill(0, 15, 2), [0, 0]);
});

test("100 with no tip over 3 people collects exactly 100", () => {
  assertDeepEqual(splitBill(100, 0, 3), [33.34, 33.33, 33.33]);
});

test("handles decimal totals", () => {
  // 47.50 + 15% = 54.625 => 54.63, split 54.63 => 27.32 + 27.31
  assertDeepEqual(splitBill(47.5, 15, 2), [27.32, 27.31]);
});

test("rounds a half-cent total up (1.02 + 25% = 1.275 => 1.28)", () => {
  assertDeepEqual(splitBill(1.02, 25, 1), [1.28]);
  assertDeepEqual(splitBill(1.02, 25, 2), [0.64, 0.64]);
});

test("half-cent totals are not dragged down by floating point", () => {
  const cases = [
    [0.18, 25, 23],
    [0.5, 13, 57],
    [0.5, 15, 58],
    [0.94, 25, 118],
    [1.15, 10, 127],
    [1.25, 2, 128],
    [1.7, 15, 196],
    [2.3, 15, 265],
    [2.38, 25, 298]
  ];
  for (const [total, tip, expectedCents] of cases) {
    assertDeepEqual(splitBill(total, tip, 1), [expectedCents / 100]);
  }
});

test("total matches an independent calculation on many bills", () => {
  for (let cents = 0; cents <= 20000; cents++) {
    for (let tip = 0; tip <= 25; tip++) {
      const expected = trustedTotalCents(cents / 100, tip);
      const actual = Math.round(splitBill(cents / 100, tip, 1)[0] * 100);
      assertEqual(actual, expected, "total for " + cents + " cents at " + tip + "%");
    }
  }
});

test("single person pays full amount plus tip", () => {
  assertDeepEqual(splitBill(80, 25, 1), [100]);
});

test("every whole-dollar bill, 0-20% tip, 1-12 people adds up", () => {
  for (let total = 0; total <= 500; total++) {
    for (let tip = 0; tip <= 20; tip++) {
      for (let people = 1; people <= 12; people++) {
        assertSplitsExactly(total, tip, people);
      }
    }
  }
});

test("every 1-cent bill from 0 to 200, 0-25% tip, 1-30 people adds up", () => {
  for (let cents = 0; cents <= 20000; cents++) {
    const total = cents / 100;
    for (let tip = 0; tip <= 25; tip += 5) {
      for (let people = 1; people <= 30; people++) {
        assertSplitsExactly(total, tip, people);
      }
    }
  }
});

test("awkward totals (thirds, sevenths, long decimals) add up", () => {
  const totals = [
    0.01, 0.02, 0.03, 0.07, 1 / 3, 2 / 3, 10 / 3, 100 / 7, 0.1 + 0.2,
    19.99, 33.33, 66.67, 99.99, 123.45, 999.99, 1234.56, 99999.99
  ];
  const tips = [0, 1, 7, 12.5, 15, 18.5, 20, 25, 33, 100];
  for (const total of totals) {
    for (const tip of tips) {
      for (let people = 1; people <= 50; people++) {
        assertSplitsExactly(total, tip, people);
      }
    }
  }
});

test("lopsided groups (more people than cents) add up", () => {
  for (let people = 1; people <= 500; people += 7) {
    assertSplitsExactly(0.01, 0, people);
    assertSplitsExactly(100, 0, people);
  }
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
