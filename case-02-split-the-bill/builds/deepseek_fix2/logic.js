(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.splitBill = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  // Returns one amount per person, in dollars, in whole cents.
  // The amounts always add up to the bill plus tip exactly: the total is
  // rounded to cents once, then divided so the leftover cents go to the
  // first people. Otherwise everyone paying the shown amount would leave
  // the bill short (100 / 3 => 33.33 each => 99.99 collected).
  function splitBill(total, tipPercent, people) {
    if (typeof total !== "number" || !isFinite(total) || total < 0) {
      throw new TypeError("total must be a non-negative number");
    }
    if (typeof tipPercent !== "number" || !isFinite(tipPercent) || tipPercent < 0) {
      throw new TypeError("tipPercent must be a non-negative number");
    }
    if (typeof people !== "number" || !Number.isInteger(people) || people < 1) {
      throw new TypeError("people must be a positive integer");
    }
    // Work in integer cents. Rounding the whole floating-point product at
    // once loses half cents: 1.02 * 1.25 * 100 is 127.49999999999999 in
    // binary floating point, so it rounded to $1.27 instead of $1.28.
    // Convert the bill to cents and the tip to hundredths of a percent,
    // then round the exact ratio once.
    var totalCents = Math.round(total * 100);
    var tipBasisPoints = Math.round(tipPercent * 100); // 1% = 100 bp
    var cents = Math.round((totalCents * (10000 + tipBasisPoints)) / 10000);
    var base = Math.floor(cents / people);
    var extra = cents - base * people;
    var shares = new Array(people);
    for (var i = 0; i < people; i++) {
      shares[i] = (base + (i < extra ? 1 : 0)) / 100;
    }
    return shares;
  }

  return splitBill;
});
