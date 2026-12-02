// Splits a restaurant bill between people.
// Returns what each person pays, in dollars, rounded to cents.
function splitBill(total, tipPercent, people) {
  if (!Number.isFinite(total) || !Number.isFinite(tipPercent) || !Number.isInteger(people) || people < 1) {
    throw new Error("Invalid input: total and tipPercent must be finite numbers, people a positive integer");
  }
  const tipAmount = total * (tipPercent / 100);
  const grandTotal = total + tipAmount;
  return Math.round((grandTotal / people) * 100) / 100;
}

// Export for Node (require) and browser (global).
if (typeof module !== "undefined" && module.exports) {
  module.exports = { splitBill };
}
