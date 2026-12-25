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

  // 自己拆開年月日；new Date("2030-05-10") 會被當成 UTC，在某些時區會差一天
  function parseDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  Bakery.isClosed = function (dateString) {
    return Bakery.SHOP_DATA.closedWeekdays.includes(parseDate(dateString).getDay());
  };

  Bakery.formatDateLabel = function (dateString) {
    const date = parseDate(dateString);
    return `${date.getMonth() + 1} 月 ${date.getDate()} 日（週${"日一二三四五六"[date.getDay()]}）`;
  };

  // placedOrders 是這次開啟頁面後成立的訂單，也要扣掉，否則分兩次買就能超賣
  Bakery.remainingFor = function (id, dateString, placedOrders = []) {
    if (Bakery.isClosed(dateString)) return 0;
    const weekday = parseDate(dateString).getDay();
    const justOrdered = placedOrders
      .filter((order) => order.pickupDate === dateString)
      .flatMap((order) => order.lines)
      .filter((line) => line.id === id)
      .reduce((sum, line) => sum + line.qty, 0);
    const { dailyBake, reserved } = Bakery.SHOP_DATA;
    return Math.max(0, dailyBake[weekday][id] - reserved[weekday][id] - justOrdered);
  };

  // 建議還能加最多的口味；要先扣掉購物車裡的，才不會推薦顧客已經拿到上限的口味
  function suggestAlternative(excludedId, dateString, placedOrders, cartLines) {
    const qtyInCart = (id) => cartLines.find((line) => line.id === id)?.qty ?? 0;
    const options = Bakery.MENU.filter((item) => item.id !== excludedId)
      .map(({ id, name }) => ({
        name,
        remaining: Bakery.remainingFor(id, dateString, placedOrders) - qtyInCart(id),
      }))
      .sort((a, b) => b.remaining - a.remaining);
    return options[0].remaining > 0 ? `其他口味（例如${options[0].name}）或` : "";
  }

  // 把取貨日期和品項放進同一則訊息，顧客截一張圖就有完整資訊
  Bakery.describeConfirmation = function (order, orderId) {
    const items = order.lines.map((line) => `${line.name} ${line.qty} 個`).join("、");
    const total = order.lines.reduce((sum, line) => sum + line.subtotal, 0);
    return `謝謝${order.name}，訂單成立了。訂單編號 ${orderId}。取貨日期：${Bakery.formatDateLabel(order.pickupDate)}。品項：${items}，合計 NT$ ${total}。`;
  };

  // lines 是要檢查的品項，cartLines 是整台購物車；只檢查一個品項時，建議口味仍要看整台車
  Bakery.findStockProblem = function (lines, dateString, placedOrders = [], cartLines = lines) {
    if (!dateString) return null;
    const label = Bakery.formatDateLabel(dateString);
    if (Bakery.isClosed(dateString)) {
      return { field: "pickup-date", message: `${label}公休，請改選其他取貨日期。` };
    }
    const shortLine = lines.find((line) => line.qty > Bakery.remainingFor(line.id, dateString, placedOrders));
    if (!shortLine) return null;
    const remaining = Bakery.remainingFor(shortLine.id, dateString, placedOrders);
    const status = remaining > 0 ? `只剩 ${remaining} 個` : "已經售完";
    const alternative = suggestAlternative(shortLine.id, dateString, placedOrders, cartLines);
    return { message: `${label}的${shortLine.name}${status}，請改選${alternative}其他日期。` };
  };

  // 模擬後端的等待時間，不會連到任何地方
  Bakery.simulateService = function (serviceName) {
    return new Promise((resolve) => setTimeout(() => resolve(serviceName), SERVICE_DELAY_MS));
  };

  // service 可以替換，測試才不用真的等，也能模擬失敗
  // 三個服務同時進行，總時間等於最慢的一個，而不是三個相加。
  // 可以並行，是因為三者都只需要訂單內容，沒有人要用到別人的回傳結果；
  // 剩餘數量在送出前已經檢查過，「確認庫存」只是再確認一次。
  // 代價：真實系統裡庫存確認失敗時，另外兩項可能已經完成，必須能取消；
  // 做不到取消，就要改回先確認庫存，再並行後面兩項。
  // 任何一個失敗，Promise.all 就會失敗，畫面不會顯示訂購成功。
  Bakery.placeOrder = async function (service = Bakery.simulateService) {
    await Promise.all(["確認庫存", "排烘焙", "建立訂單"].map((name) => service(name)));
  };
})(globalThis.Bakery);
