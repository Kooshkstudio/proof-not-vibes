function splitBill(total, tipPercent, people) {
  if (!people || people <= 0) return 0;
  const totalWithTip = total * (1 + tipPercent / 100);
  return Math.round((totalWithTip / people) * 100) / 100;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { splitBill };
} else if (typeof window !== 'undefined') {
  window.splitBill = splitBill;
}
