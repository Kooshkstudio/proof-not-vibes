const { splitBill } = require("./logic.js");

let failures = 0;

function check(name, actual, expected) {
  const pass = actual === expected;
  if (!pass) failures++;
  console.log(`${pass ? "PASS" : "FAIL"} ${name} (got ${actual}, expected ${expected})`);
}

check("no tip, 1 person", splitBill(100, 0, 1), 100);
check("10% tip, 1 person", splitBill(100, 10, 1), 110);
check("20% tip, 2 people", splitBill(100, 20, 2), 60);
check("15% tip, 3 people", splitBill(90, 15, 3), 34.5);
check("rounds to cents", splitBill(10, 10, 3), 3.67);
check("zero people throws", (() => {
  try { splitBill(100, 10, 0); return "no throw"; } catch (e) { return "threw"; }
})(), "threw");

if (failures > 0) {
  console.log(`${failures} test(s) failed`);
  process.exit(1);
}
console.log("All tests passed");
