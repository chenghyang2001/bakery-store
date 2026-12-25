(function (Bakery) {
  const SERVICE_DELAY_MS = 400;
  Bakery.MAX_NAME_LENGTH = 40;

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

  // 回傳第一個問題就好，一次只請顧客改一件事；field 用來把焦點移到要改的欄位
  Bakery.validateOrder = function (order, today) {
    const name = order.name.trim();
    if (order.lines.length === 0) return { message: "購物車是空的，請先選麵包。" };
    if (order.lines.some((line) => line.qty > Bakery.MAX_QTY)) {
      return { message: `每款麵包最多 ${Bakery.MAX_QTY} 個。` };
    }
    if (name === "") return { field: "name", message: "請填寫姓名。" };
    // 用 Array.from 計算，罕用字和表情符號才不會被算成兩個字
    if (Array.from(name).length > Bakery.MAX_NAME_LENGTH) {
      return { field: "name", message: `姓名最多 ${Bakery.MAX_NAME_LENGTH} 個字。` };
    }
    if (!order.pickupDate) return { field: "pickup-date", message: "請選擇取貨日期。" };
    if (order.pickupDate < today) {
      return { field: "pickup-date", message: "取貨日期已經過了，請選今天或之後的日期。" };
    }
    return null;
  };

  // 模擬後端的等待時間，不會連到任何地方
  Bakery.simulateService = function (serviceName) {
    return new Promise((resolve) => setTimeout(() => resolve(serviceName), SERVICE_DELAY_MS));
  };

  // service 可以替換，測試才不用真的等，也能模擬失敗
  Bakery.placeOrder = async function (service = Bakery.simulateService) {
    await service("確認庫存");
    await service("排烘焙");
    await service("建立訂單");
  };
})(globalThis.Bakery);
