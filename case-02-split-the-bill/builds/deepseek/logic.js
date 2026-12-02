(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.splitBill = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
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
    var cents = Math.round(total * (1 + tipPercent / 100) * 100);
    return Math.round(cents / people) / 100;
  }

  return splitBill;
});
