import assert from "node:assert/strict";
import { test } from "node:test";
import { nextWeekday } from "../tools/lib/dates.mjs";
import { loadBakery } from "./load.mjs";

const Bakery = loadBakery("data", "shop-data", "cart", "order");
const SATURDAY = nextWeekday(6);
const MONDAY = nextWeekday(1);
const WEDNESDAY = nextWeekday(3);

const problemFor = (cart, date, placedOrders) =>
  Bakery.findStockProblem(Bakery.cartLines(cart), date, placedOrders)?.message ?? null;

test("營業日每款麵包都有資料，已預訂不超過當天烤的數量", () => {
  for (const weekday of [0, 2, 3, 4, 5, 6]) {
    for (const { id } of Bakery.MENU) {
      const { dailyBake, reserved } = Bakery.SHOP_DATA;
      assert.ok(reserved[weekday][id] <= dailyBake[weekday][id], `星期 ${weekday} ${id}`);
    }
  }
});

test("週六可頌剩 2 個：買 2 個可以，買 3 個擋下並建議替代方案", () => {
  assert.equal(Bakery.remainingFor("croissant", SATURDAY), 2);
  assert.equal(problemFor({ croissant: 2 }, SATURDAY), null);
  assert.match(problemFor({ croissant: 3 }, SATURDAY), /只剩 2 個.*其他口味.*其他日期/);
  assert.equal(problemFor({ croissant: 3 }, WEDNESDAY), null);
});

test("不會推薦購物車裡已經拿到上限的口味", () => {
  const cartLines = Bakery.cartLines({ melon: 10, croissant: 3 });
  const croissantOnly = cartLines.filter((line) => line.id === "croissant");
  const { message } = Bakery.findStockProblem(croissantOnly, SATURDAY, [], cartLines);
  assert.match(message, /例如原味貝果/);
  assert.match(problemFor({ melon: 10, croissant: 3 }, SATURDAY), /例如原味貝果/);
});

test("週一公休，任何品項都擋下", () => {
  assert.match(problemFor({ toast: 1 }, MONDAY), /公休/);
});

test("剛成立的訂單會扣掉同一天的數量，不影響其他天", () => {
  const placed = [{ pickupDate: SATURDAY, lines: [{ id: "croissant", qty: 2 }] }];
  assert.match(problemFor({ croissant: 1 }, SATURDAY, placed), /已經售完/);
  assert.equal(problemFor({ croissant: 1 }, WEDNESDAY, placed), null);
});

test("還沒選日期時不檢查剩餘數量", () => {
  assert.equal(problemFor({ croissant: 20 }, ""), null);
});
