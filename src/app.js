(function (Bakery) {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const state = { cart: {}, orderCount: 0 };

  const byTestId = (id) => document.querySelector(`[data-testid="${id}"]`);
  const formatPrice = (amount) => `NT$ ${amount}`;

  // 一律用 textContent 放文字，顧客輸入的內容才不會被當成 HTML 執行
  function createElement(tag, { text, testid, className, label } = {}) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (testid) element.dataset.testid = testid;
    if (className) element.className = className;
    if (label) element.setAttribute("aria-label", label);
    if (tag === "button") element.type = "button";
    return element;
  }

  function createBreadIcon(id) {
    const svg = document.createElementNS(SVG_NS, "svg");
    const use = document.createElementNS(SVG_NS, "use");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", `#bread-${id}`);
    svg.append(use);
    return svg;
  }

  function createMenuItem(item) {
    const card = createElement("li", { className: "menu-item", testid: `menu-item-${item.id}` });
    const addButton = createElement("button", {
      text: "加入",
      testid: `add-${item.id}`,
      label: `加入${item.name}`,
    });
    addButton.addEventListener("click", () => changeItem(item, 1));
    card.append(
      createBreadIcon(item.id),
      createElement("h3", { text: item.name }),
      createElement("p", { text: formatPrice(item.price) }),
      addButton,
    );
    return card;
  }

  function createCartRow(item) {
    const row = createElement("li", { className: "cart-row" });
    row.id = `cart-row-${item.id}`;
    const decButton = createElement("button", { text: "−", testid: `dec-${item.id}`, label: `減少${item.name}` });
    const incButton = createElement("button", { text: "+", testid: `inc-${item.id}`, label: `增加${item.name}` });
    decButton.addEventListener("click", () => changeItem(item, -1));
    incButton.addEventListener("click", () => changeItem(item, 1));
    row.append(
      createElement("span", { text: item.name, className: "item-name" }),
      decButton,
      createElement("span", { text: "0", className: "qty", testid: `qty-${item.id}` }),
      incButton,
      createElement("span", { className: "subtotal" }),
    );
    return row;
  }

  function showMessage(text) {
    byTestId("message").textContent = text;
  }

  function changeItem(item, delta) {
    state.cart = Bakery.changeQty(state.cart, item.id, delta);
    renderCart();
    const qty = state.cart[item.id] ?? 0;
    showMessage(`${item.name} ${qty} 個，合計 ${formatPrice(Bakery.cartTotal(state.cart))}`);
    // 減到零時整列會消失，把焦點移走，鍵盤使用者才不會迷路
    if (qty === 0) byTestId(`add-${item.id}`).focus();
  }

  // 只更新數字、不重建按鈕，連續按加減時焦點才不會跑掉
  function renderCart() {
    for (const item of Bakery.MENU) {
      const qty = state.cart[item.id] ?? 0;
      const row = document.getElementById(`cart-row-${item.id}`);
      row.hidden = qty === 0;
      row.querySelector(".subtotal").textContent = formatPrice(item.price * qty);
      byTestId(`qty-${item.id}`).textContent = String(qty);
    }
    const total = Bakery.cartTotal(state.cart);
    document.getElementById("cart-empty").hidden = total > 0;
    byTestId("total").textContent = formatPrice(total);
  }

  function submitOrder() {
    state.orderCount += 1;
    byTestId("order-id").textContent = Bakery.formatOrderId(new Date(), state.orderCount);
    document.getElementById("order-result").hidden = false;
    showMessage(`謝謝${byTestId("name").value}，訂單成立了。`);
  }

  function init() {
    document.getElementById("menu").append(...Bakery.MENU.map(createMenuItem));
    document.getElementById("cart").append(...Bakery.MENU.map(createCartRow));
    renderCart();
  }

  init();
})(globalThis.Bakery);
