// 購物車是 { 麵包 id: 數量 }，只做計算、不碰畫面，才能在 Node 直接測試
(function (Bakery) {
  // 回傳新物件而不改原物件，呼叫端可以先檢查結果再決定要不要採用
  Bakery.changeQty = function (cart, id, delta) {
    const qty = Math.max(0, (cart[id] ?? 0) + delta);
    const next = { ...cart, [id]: qty };
    if (qty === 0) delete next[id];
    return next;
  };

  Bakery.cartLines = function (cart) {
    return Bakery.MENU.filter((item) => cart[item.id] > 0).map((item) => ({
      ...item,
      qty: cart[item.id],
      subtotal: item.price * cart[item.id],
    }));
  };

  Bakery.cartTotal = function (cart) {
    return Bakery.cartLines(cart).reduce((sum, line) => sum + line.subtotal, 0);
  };
})(globalThis.Bakery);
