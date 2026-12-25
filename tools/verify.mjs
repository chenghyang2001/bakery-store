// 一個指令跑完所有檢查；兩項都會跑完，才能一次看到全部結果
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const steps = [
  { name: "單元測試", args: ["--test"] },
  { name: "瀏覽器檢查", args: [join("tools", "browser-check.mjs")] },
];

function runStep({ name, args }) {
  console.log(`\n=== ${name} ===`);
  const { status, error } = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
  if (error) console.error(`無法執行：${error.message}`);
  return { name, status: status ?? 1 };
}

const outcomes = steps.map(runStep);
console.log("\n=== 總結 ===");
for (const { name, status } of outcomes) {
  console.log(`${status === 0 ? "PASS" : "FAIL"}  ${name}${status === 0 ? "" : `（結束代碼 ${status}）`}`);
}
const isAllPassed = outcomes.every(({ status }) => status === 0);
console.log(isAllPassed ? "全部通過" : "沒有全部通過");
process.exitCode = isAllPassed ? 0 : 1;
