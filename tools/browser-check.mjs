// 像客人一樣在手機尺寸的 Chrome 操作網站，每項印出實際看到的值
// 用法：node tools/browser-check.mjs [--root <目錄>] [--screenshot <png 路徑>]
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { reportFatal, withPhonePage } from "./lib/chrome.mjs";
import { daysFromToday, nextWeekday, toDateString } from "./lib/dates.mjs";

const { values: options } = parseArgs({
  options: { root: { type: "string" }, screenshot: { type: "string" } },
});
const root = resolve(options.root ?? join(import.meta.dirname, ".."));
const ORDER_ID = /^BK-\d{8}-\d{3}$/;
const WEDNESDAY = nextWeekday(3);
const SATURDAY = nextWeekday(6);
const MONDAY = nextWeekday(1);
const results = [];

// 一項出錯不影響後面的檢查，才能一次看到全部問題
async function check(name, run) {
  let result;
  try {
    result = await run();
  } catch (error) {
    result = { ok: false, actual: error.message };
  }
  results.push(result.ok);
  console.log(`${result.ok ? "PASS" : "FAIL"}  ${name}｜實際：${result.actual}`);
}

const openShop = (page) => page.open(join(root, "index.html"));

async function fillOrder(page, { items = ["toast"], name = "示範客人", date = WEDNESDAY } = {}) {
  await openShop(page);
  for (const id of items) await page.click(`add-${id}`);
  if (name) await page.typeInto("name", name);
  if (date) await page.setDate("pickup-date", date);
}

async function submitAndWait(page) {
  await page.click("submit-order");
  return page.waitForText("order-id", ORDER_ID);
}

async function checkBlocked(page, name, order, expected) {
  await check(name, async () => {
    await fillOrder(page, order);
    await page.click("submit-order");
    const message = await page.text("message");
    const orderId = await page.text("order-id");
    return { ok: expected.test(message) && orderId === "", actual: `訊息「${message}」，訂單編號「${orderId}」` };
  });
}

async function checkNormalOrder(page) {
  await check("菜單有 6 款麵包", async () => {
    await openShop(page);
    const count = await page.evaluate(`document.querySelectorAll('[data-testid^="menu-item-"]').length`);
    return { ok: count === 6, actual: `${count} 款` };
  });
  await check("2 個可頌加 1 條鮮奶吐司，合計 230 元", async () => {
    await fillOrder(page, { items: ["croissant", "toast"], name: "示範客人" });
    await page.click("inc-croissant");
    const total = await page.text("total");
    return { ok: total === "NT$ 230", actual: total };
  });
  await check("按下訂購會看到訂單編號", async () => {
    const orderId = await submitAndWait(page);
    if (options.screenshot) await page.screenshot(resolve(options.screenshot));
    const isToday = orderId.includes(toDateString(new Date()).replaceAll("-", ""));
    return { ok: ORDER_ID.test(orderId) && isToday, actual: orderId || "等了 4 秒，沒有訂單編號" };
  });
  await check("姓名沒有留在網址、瀏覽器儲存空間或 console", async () => {
    const saved = await page.evaluate(`localStorage.length + sessionStorage.length`);
    const url = decodeURIComponent(await page.evaluate("location.search + location.hash"));
    const isLogged = page.consoleEntries.some((entry) => entry.text.includes("示範客人"));
    return { ok: saved === 0 && url === "" && !isLogged, actual: `儲存 ${saved} 筆，網址參數「${url}」，console ${isLogged ? "有" : "沒有"}姓名` };
  });
}

async function checkBreakingAttempts(page) {
  await checkBlocked(page, "空購物車不能訂購", { items: [] }, /購物車是空的/);
  await checkBlocked(page, "沒填姓名不能訂購", { name: "" }, /請填寫姓名/);
  await checkBlocked(page, "超長姓名（41 字）不能訂購", { name: "麥".repeat(41) }, /最多 40 個字/);
  await checkBlocked(page, "沒選日期不能訂購", { date: "" }, /請選擇取貨日期/);
  await checkBlocked(page, "過去的日期不能訂購", { date: daysFromToday(-1) }, /已經過了/);
  await check("按 21 次加入，數量停在 20", async () => {
    await fillOrder(page, { items: Array(21).fill("melon"), name: "", date: "" });
    const qty = await page.text("qty-melon");
    return { ok: qty === "20", actual: `${qty} 個，訊息「${await page.text("message")}」` };
  });
  await check("連按兩次只成立一張單", async () => {
    await fillOrder(page);
    await page.click("submit-order");
    const first = await submitAndWait(page);
    // 編號會連號：如果剛才偷偷多成立一張，下一張就不會是 002
    await page.click("add-bagel");
    await page.click("submit-order");
    const second = await page.waitForText("order-id", /-00[2-9]$/);
    return { ok: first.endsWith("-001") && second.endsWith("-002"), actual: `連按後 ${first || "沒有編號"}，下一張 ${second || "沒有編號"}` };
  });
  await check("姓名含 <b> 只會當成文字", async () => {
    await fillOrder(page, { name: "<b>小麥</b>" });
    await submitAndWait(page);
    const message = await page.text("message");
    const tags = await page.evaluate(`document.querySelectorAll("main b").length`);
    return { ok: message.includes("<b>小麥</b>") && tags === 0, actual: `訊息「${message}」，產生 ${tags} 個 b 標籤` };
  });
}

async function checkStock(page) {
  await check("選週六後，菜單顯示可頌剩 2 個", async () => {
    await fillOrder(page, { items: [], date: SATURDAY });
    const stock = await page.text("stock-croissant");
    return { ok: stock === "剩 2 個", actual: `${SATURDAY} ${stock}` };
  });
  await check("週六加第 3 個可頌會擋下並提示", async () => {
    await page.click("add-croissant");
    await page.click("add-croissant");
    await page.click("add-croissant");
    const qty = await page.text("qty-croissant");
    const message = await page.text("message");
    return { ok: qty === "2" && /只剩 2 個.*其他口味.*其他日期/.test(message), actual: `${qty} 個，訊息「${message}」` };
  });
  const threeCroissants = Array(3).fill("croissant");
  await checkBlocked(page, "先放 3 個可頌再選週六，不能訂購", { items: threeCroissants, date: SATURDAY }, /只剩 2 個/);
  await checkBlocked(page, "公休日週一不能訂購", { date: MONDAY }, /公休.*其他取貨日期/);
  await check("分兩張單買，第二張也不能超過剩餘數量", async () => {
    await fillOrder(page, { items: ["croissant", "croissant"], date: SATURDAY });
    await submitAndWait(page);
    await page.click("add-croissant");
    const stock = await page.text("stock-croissant");
    const qty = await page.text("qty-croissant");
    return { ok: stock === "已售完" && qty === "0", actual: `菜單「${stock}」，購物車 ${qty} 個` };
  });
}

async function checkCustomerFeedback(page) {
  await check("回饋 1：加減按鈕至少 44x44", async () => {
    await fillOrder(page, { items: ["croissant", "toast"] });
    const sizes = await page.evaluate(`[...document.querySelectorAll('[data-testid^="inc-"], [data-testid^="dec-"]')]
      .map((button) => button.getBoundingClientRect())
      .filter((box) => box.width > 0)
      .map((box) => [box.width, box.height])`);
    const isBigEnough = sizes.length === 4 && sizes.flat().every((size) => size >= 44);
    return { ok: isBigEnough, actual: sizes.map((size) => size.join("x")).join("、") };
  });
  await check("回饋 2：確認訊息有取貨日期和品項", async () => {
    await submitAndWait(page);
    const message = await page.text("message");
    const [, month, day] = WEDNESDAY.split("-").map(Number);
    const expected = [`${month} 月 ${day} 日（週三）`, "可頌 1 個", "鮮奶吐司 1 個"];
    return { ok: expected.every((part) => message.includes(part)), actual: `訊息「${message}」` };
  });
  await check("回饋 3：按一次就清空購物車", async () => {
    await fillOrder(page, { items: ["croissant", "toast", "melon", "melon"] });
    const before = await page.text("total");
    await page.click("clear-cart");
    const after = await page.text("total");
    return { ok: before === "NT$ 255" && after === "NT$ 0", actual: `${before} 變成 ${after}` };
  });
}

// 等兩個影格再看焦點：按鈕被鎖住後，瀏覽器要到下次更新畫面才會移走焦點
const readFocus = (page) => page.evaluate(`new Promise((resolve) => {
  const read = () => resolve(document.activeElement.dataset.testid ?? document.activeElement.tagName);
  requestAnimationFrame(() => requestAnimationFrame(read));
})`);

async function readFocusAfterFailure(page) {
  await fillOrder(page);
  await page.evaluate(`void (Bakery.simulateService = () =>
    new Promise((_, reject) => setTimeout(() => reject(new Error("模擬失敗")), 300)))`);
  await page.click("submit-order");
  const message = await page.waitForText("message", /沒有成功/);
  return { message, focus: await readFocus(page) };
}

async function checkReviewFindings(page) {
  await check("審查 1：會被報讀的訊息裡有訂單編號", async () => {
    await fillOrder(page);
    const orderId = await submitAndWait(page);
    const message = await page.evaluate(`document.querySelector('[role="status"]').textContent`);
    return { ok: orderId !== "" && message.includes(`訂單編號 ${orderId}`), actual: `訊息「${message}」` };
  });
  await check("審查 2：成功或延遲後失敗，焦點都回到訂購按鈕", async () => {
    await fillOrder(page);
    await submitAndWait(page);
    const focus = await readFocus(page);
    const failure = await readFocusAfterFailure(page);
    const isRestored = focus === "submit-order" && failure.focus === "submit-order";
    const isFailureShown = failure.message.includes("沒有成功");
    return { ok: isRestored && isFailureShown, actual: `成功後在 ${focus}，失敗後在 ${failure.focus}，失敗訊息「${failure.message}」` };
  });
  await check("審查 3：不推薦已經拿到上限的口味", async () => {
    const items = [...Array(10).fill("melon"), ...Array(3).fill("croissant")];
    await fillOrder(page, { items: [], date: SATURDAY });
    for (const id of items) await page.click(`add-${id}`);
    const message = await page.text("message");
    return { ok: /只剩 2 個/.test(message) && message.includes("例如原味貝果"), actual: `訊息「${message}」` };
  });
}

async function checkPageHealth(page) {
  await check("手機寬度 375 沒有橫向捲動（姓名用 40 個 W）", async () => {
    await fillOrder(page, { items: ["toast", "cinnamon"], name: "W".repeat(40) });
    await submitAndWait(page);
    const width = await page.evaluate("document.documentElement.scrollWidth");
    return { ok: width <= 375, actual: `內容寬度 ${width}` };
  });
  await check("沒有 console 錯誤", async () => {
    const errors = page.consoleEntries.filter((entry) => entry.isError).map((entry) => entry.text);
    return { ok: errors.length === 0, actual: errors.length ? errors.join("；") : "0 個錯誤" };
  });
}

async function runChecks(page) {
  await checkNormalOrder(page);
  await checkBreakingAttempts(page);
  await checkStock(page);
  await checkCustomerFeedback(page);
  await checkReviewFindings(page);
  await checkPageHealth(page);
}

try {
  console.log(`瀏覽器檢查：${basename(root)}（375x812）`);
  await withPhonePage(runChecks);
  const failed = results.filter((ok) => !ok).length;
  console.log(`共 ${results.length} 項，PASS ${results.length - failed}，FAIL ${failed}`);
  process.exitCode = failed > 0 ? 1 : 0;
} catch (error) {
  reportFatal(error);
}
