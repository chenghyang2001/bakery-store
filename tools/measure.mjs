// 在真的 Chrome 量「按下訂購到看到訂單編號」要多久
// 用法：node tools/measure.mjs [--root <目錄>]
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { reportFatal, withPhonePage } from "./lib/chrome.mjs";
import { nextWeekday } from "./lib/dates.mjs";

const RUNS = 20;
const TARGET_MS = 500;
const { values: options } = parseArgs({ options: { root: { type: "string" } } });
const root = resolve(options.root ?? join(import.meta.dirname, ".."));

// 在頁面裡計時，才不會把工具和 Chrome 之間的通訊時間算進去
const INSTALL_TIMER = `(() => {
  const orderId = document.querySelector('[data-testid="order-id"]');
  const button = document.querySelector('[data-testid="submit-order"]');
  window.measuredMs = new Promise((resolve) => {
    button.addEventListener("click", () => {
      const start = performance.now();
      new MutationObserver(() => {
        if (!orderId.textContent) return;
        // 等兩個影格，確定編號真的畫到螢幕上，而不只是寫進 DOM
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now() - start)));
      }).observe(orderId, { childList: true, characterData: true, subtree: true });
    }, { capture: true, once: true });
  });
})()`;

async function measureOnce(page) {
  // 每次重新載入，剩餘數量才不會被前面幾次用完
  await page.open(join(root, "index.html"));
  await page.click("add-toast");
  await page.typeInto("name", "示範客人");
  await page.setDate("pickup-date", nextWeekday(3));
  await page.evaluate(INSTALL_TIMER);
  await page.click("submit-order");
  return page.evaluate("window.measuredMs");
}

async function measureAll(page) {
  const durations = [];
  for (let run = 1; run <= RUNS; run += 1) {
    const duration = await measureOnce(page);
    durations.push(duration);
    console.log(`第 ${String(run).padStart(2)} 次：${duration.toFixed(0)} ms`);
  }
  return durations;
}

function summarize(durations) {
  const sorted = [...durations].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return {
    median: (sorted[Math.ceil(middle) - 1] + sorted[Math.floor(middle)]) / 2,
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
  };
}

try {
  console.log(`量測：${basename(root)}，按下「訂購」到看到訂單編號，共 ${RUNS} 次`);
  const { median, p95 } = summarize(await withPhonePage(measureAll));
  // 用 p95 判定：只看中位數，會忽略少數等很久的顧客
  const isPassed = p95 <= TARGET_MS;
  console.log(`中位數：${median.toFixed(0)} ms`);
  console.log(`p95：${p95.toFixed(0)} ms`);
  console.log(`目標：p95 在 ${TARGET_MS} ms 以內`);
  console.log(isPassed ? "PASS" : "FAIL");
  process.exitCode = isPassed ? 0 : 1;
} catch (error) {
  reportFatal(error);
}
