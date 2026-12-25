(function (Bakery) {
  // 用本地時間組字串；toISOString 是 UTC，台灣早上八點前會變成前一天
  Bakery.toDateString = function (date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  };

  Bakery.formatOrderId = function (date, sequence) {
    const compactDate = Bakery.toDateString(date).replaceAll("-", "");
    return `BK-${compactDate}-${String(sequence).padStart(3, "0")}`;
  };
})(globalThis.Bakery);
