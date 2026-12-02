const assert = require('assert');
const { splitBill } = require('./logic.js');

let failures = 0;

function check(name, actual, expected) {
  try {
    assert.strictEqual(actual, expected);
    console.log('PASS:', name);
  } catch (err) {
    failures++;
    console.log('FAIL:', name, '- expected', expected, 'got', actual);
  }
}

check('100 total, 20% tip, 4 people', splitBill(100, 20, 4), 30);
check('100 total, 0% tip, 1 person', splitBill(100, 0, 1), 100);
check('50 total, 10% tip, 5 people', splitBill(50, 10, 5), 11);
check('0 total, 20% tip, 4 people', splitBill(0, 20, 4), 0);
check('200 total, 15% tip, 2 people', splitBill(200, 15, 2), 115);
check('0 people returns 0', splitBill(100, 20, 0), 0);
check('negative people returns 0', splitBill(100, 20, -1), 0);

if (failures > 0) {
  console.log('\n' + failures + ' test(s) failed');
  process.exit(1);
} else {
  console.log('\nAll tests passed');
}
