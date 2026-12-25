import assert from "node:assert/strict";
import { test } from "node:test";
import { loadBakery } from "./load.mjs";

const Bakery = loadBakery("data", "cart");

test("空購物車合計是 0", () => {
  assert.equal(Bakery.cartTotal({}), 0);
  assert.equal(Bakery.cartLines({}).length, 0);
});

test("兩個可頌加一條鮮奶吐司是 230 元", () => {
  let cart = Bakery.changeQty({}, "croissant", 1);
  cart = Bakery.changeQty(cart, "croissant", 1);
  cart = Bakery.changeQty(cart, "toast", 1);
  assert.equal(Bakery.cartTotal(cart), 230);
  assert.equal(Bakery.cartLines(cart)[0].subtotal, 110);
});

test("數量減到 0 就移出購物車，也不會變成負數", () => {
  const cart = Bakery.changeQty({ bagel: 1 }, "bagel", -1);
  assert.equal("bagel" in cart, false);
  assert.equal(Bakery.cartTotal(Bakery.changeQty(cart, "bagel", -1)), 0);
});
