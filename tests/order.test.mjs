import assert from "node:assert/strict";
import { test } from "node:test";
import { loadBakery } from "./load.mjs";

const Bakery = loadBakery("data", "shop-data", "cart", "order");
const TODAY = "2030-05-10";

function problemFor(changes) {
  const order = { lines: Bakery.cartLines({ toast: 1 }), name: "小麥", pickupDate: TODAY, ...changes };
  return Bakery.validateOrder(order, TODAY)?.message ?? null;
}

test("訂單編號格式是 BK-YYYYMMDD-NNN，使用本地日期", () => {
  assert.equal(Bakery.formatOrderId(new Date(2030, 0, 5, 0, 30), 7), "BK-20300105-007");
});

test("資料齊全、當天取貨可以訂購", () => {
  assert.equal(problemFor({}), null);
});

test("空購物車、空白姓名、沒選日期、過去日期都會擋下", () => {
  assert.match(problemFor({ lines: [] }), /購物車是空的/);
  assert.match(problemFor({ name: "   " }), /請填寫姓名/);
  assert.match(problemFor({ pickupDate: "" }), /請選擇取貨日期/);
  assert.match(problemFor({ pickupDate: "2030-05-09" }), /已經過了/);
});

test("姓名 40 字可以、41 字擋下；數量 21 個擋下", () => {
  assert.equal(problemFor({ name: "麥".repeat(40) }), null);
  assert.match(problemFor({ name: "麥".repeat(41) }), /最多 40 個字/);
  assert.match(problemFor({ lines: [{ id: "toast", qty: 21 }] }), /最多 20 個/);
});

test("確認訊息包含訂單編號、取貨日期、品項和合計", () => {
  const order = { name: "小麥", pickupDate: "2030-05-11", lines: Bakery.cartLines({ croissant: 2, toast: 1 }) };
  assert.equal(
    Bakery.describeConfirmation(order, "BK-20300510-001"),
    "謝謝小麥，訂單成立了。訂單編號 BK-20300510-001。取貨日期：5 月 11 日（週六）。品項：可頌 2 個、鮮奶吐司 1 個，合計 NT$ 230。",
  );
});

test("送單會呼叫三個服務", async () => {
  const calls = [];
  await Bakery.placeOrder(async (name) => calls.push(name));
  assert.deepEqual(calls, ["確認庫存", "排烘焙", "建立訂單"]);
});

test("三個服務同時開始，不會互相等待", async () => {
  let started = 0;
  const finishers = [];
  const service = () => {
    started += 1;
    return new Promise((resolve) => finishers.push(resolve));
  };
  const placing = Bakery.placeOrder(service);
  assert.equal(started, 3);
  finishers.forEach((finish) => finish());
  await placing;
});

test("任何一個服務失敗，整張訂單就失敗", async () => {
  const failing = async (name) => {
    if (name === "排烘焙") throw new Error("烤箱滿了");
  };
  await assert.rejects(Bakery.placeOrder(failing), /烤箱滿了/);
});
