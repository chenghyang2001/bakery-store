// 用 Chrome DevTools Protocol 操作真的 Chrome，不需要安裝任何套件
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const START_TIMEOUT_MS = 20000;
const COMMAND_TIMEOUT_MS = 15000;
const PHONE = { width: 375, height: 812, deviceScaleFactor: 2, mobile: true };

export class ChromeNotFoundError extends Error {}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function withTimeout(promise, ms, description) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`等待逾時：${description}`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function chromeCandidates() {
  if (process.platform === "win32") {
    const bases = [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA];
    return bases.filter(Boolean).map((base) => join(base, "Google", "Chrome", "Application", "chrome.exe"));
  }
  if (process.platform === "darwin") {
    const app = "Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
    return [join("/", app), join(homedir(), app)];
  }
  const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
  return [...names.map((name) => `/usr/bin/${name}`), "/opt/google/chrome/chrome", "/snap/bin/chromium"];
}

export function findChrome() {
  const custom = process.env.CHROME_PATH;
  // 指定了卻不存在就直接說，不要默默改用別的 Chrome
  if (custom && !existsSync(custom)) throw new ChromeNotFoundError("CHROME_PATH 指定的檔案不存在。");
  const found = custom || chromeCandidates().find((path) => existsSync(path));
  if (!found) throw new ChromeNotFoundError("找不到 Chrome，請安裝，或用環境變數 CHROME_PATH 指定位置。");
  return found;
}

function chromeArguments(profileDir) {
  const args = [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profileDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
  ];
  // 容器和 CI 的 Linux 常常不能用 sandbox；只開自己的本機頁面，可以接受
  const needsNoSandbox = process.platform === "linux" && (process.env.CI || process.getuid() === 0);
  if (needsNoSandbox) args.push("--no-sandbox");
  return [...args, "about:blank"];
}

function waitForEndpoint(child) {
  const endpoint = new Promise((resolve, reject) => {
    let output = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) resolve(match[1]);
    });
    child.once("error", reject);
    child.once("exit", (code) => reject(new Error(`Chrome 提早結束，代碼 ${code}`)));
  });
  return withTimeout(endpoint, START_TIMEOUT_MS, "Chrome 啟動");
}

async function connect(endpoint) {
  const socket = new WebSocket(endpoint);
  await withTimeout(
    new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", () => reject(new Error("連不上 Chrome")), { once: true });
    }),
    START_TIMEOUT_MS,
    "連線到 Chrome",
  );
  const pending = new Map();
  const listeners = new Set();
  let nextId = 0;
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id) return listeners.forEach((listener) => listener(message));
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  });
  const send = (method, params = {}, sessionId) => {
    const id = ++nextId;
    const reply = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    socket.send(JSON.stringify({ id, method, params, sessionId }));
    return withTimeout(reply, COMMAND_TIMEOUT_MS, method);
  };
  return { send, listeners, close: () => socket.close() };
}

function describeConsoleEvent({ method, params }) {
  if (method === "Runtime.exceptionThrown") {
    const details = params.exceptionDetails;
    return { isError: true, text: details.exception?.description ?? details.text };
  }
  if (method === "Runtime.consoleAPICalled") {
    const text = params.args.map((arg) => arg.value ?? arg.description ?? "").join(" ");
    return { isError: ["error", "assert"].includes(params.type), text };
  }
  if (method === "Log.entryAdded") return { isError: params.entry.level === "error", text: params.entry.text };
  return null;
}

function createPage(connection, sessionId) {
  const send = (method, params) => connection.send(method, params, sessionId);
  const consoleEntries = [];
  connection.listeners.add((message) => {
    const entry = message.sessionId === sessionId ? describeConsoleEvent(message) : null;
    if (entry) consoleEntries.push(entry);
  });

  async function evaluate(expression) {
    const reply = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (reply.exceptionDetails) {
      throw new Error(reply.exceptionDetails.exception?.description ?? reply.exceptionDetails.text);
    }
    return reply.result.value;
  }

  const query = (testid) => `document.querySelector('[data-testid="${testid}"]')`;

  async function open(file) {
    let listener;
    const loaded = new Promise((resolve) => {
      listener = (message) => {
        if (message.sessionId === sessionId && message.method === "Page.loadEventFired") resolve();
      };
      connection.listeners.add(listener);
    });
    try {
      await send("Page.navigate", { url: pathToFileURL(file).href });
      await withTimeout(loaded, COMMAND_TIMEOUT_MS, "網頁載入");
    } finally {
      connection.listeners.delete(listener);
    }
  }

  // 找出畫面上的座標再點，按鈕被遮住或沒顯示時會像真人一樣點不到
  async function click(testid) {
    const target = await evaluate(`(() => {
      const element = ${query(testid)};
      if (!element) return { error: "不存在" };
      element.scrollIntoView({ block: "center", behavior: "instant" });
      const box = element.getBoundingClientRect();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      const isOnTop = box.width > 0 && element.contains(document.elementFromPoint(x, y));
      return isOnTop ? { x, y } : { error: "看不到或被遮住" };
    })()`);
    if (target.error) throw new Error(`點不到 ${testid}：${target.error}`);
    const mouse = { x: target.x, y: target.y, button: "left", clickCount: 1 };
    await send("Input.dispatchMouseEvent", { ...mouse, type: "mousePressed" });
    await send("Input.dispatchMouseEvent", { ...mouse, type: "mouseReleased" });
  }

  async function typeInto(testid, text) {
    await click(testid);
    await evaluate(`${query(testid)}.select()`);
    await send("Input.insertText", { text });
  }

  // 日期欄位的打字順序會隨系統語言改變，所以直接設值並補發瀏覽器會發的事件
  async function setDate(testid, value) {
    await evaluate(`(() => {
      const input = ${query(testid)};
      input.value = ${JSON.stringify(value)};
      for (const type of ["input", "change"]) input.dispatchEvent(new Event(type, { bubbles: true }));
    })()`);
  }

  const text = (testid) => evaluate(`${query(testid)}?.textContent.trim() ?? ""`);

  async function waitForText(testid, pattern, timeoutMs = 4000) {
    const deadline = Date.now() + timeoutMs;
    let current = await text(testid);
    while (!pattern.test(current) && Date.now() < deadline) {
      await sleep(30);
      current = await text(testid);
    }
    return current;
  }

  async function screenshot(file) {
    const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
    writeFileSync(file, Buffer.from(data, "base64"));
  }

  return { send, evaluate, open, click, typeInto, setDate, text, waitForText, screenshot, consoleEntries };
}

async function openPhonePage(connection) {
  const { targetId } = await connection.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await connection.send("Target.attachToTarget", { targetId, flatten: true });
  const page = createPage(connection, sessionId);
  for (const domain of ["Page", "Runtime", "Log"]) await page.send(`${domain}.enable`);
  await page.send("Emulation.setDeviceMetricsOverride", PHONE);
  return page;
}

async function stopChrome(child, connection, profileDir) {
  const hasExited = () => child.exitCode !== null || child.signalCode !== null;
  const exited = new Promise((resolve) => (hasExited() ? resolve() : child.once("exit", resolve)));
  // 先請它自己關，子程序才會一起結束；沒反應才強制結束
  await connection?.send("Browser.close").catch(() => {});
  await withTimeout(exited, 5000, "Chrome 關閉").catch(() => child.kill());
  await withTimeout(exited, 5000, "Chrome 強制關閉").catch(() => {});
  connection?.close();
  try {
    // Windows 上 Chrome 剛關閉時檔案還會鎖一下子，所以要重試
    rmSync(profileDir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  } catch (error) {
    console.error(`警告：暫存資料夾沒有清乾淨（${error.code}）`);
  }
}

// 用獨立的暫存設定檔啟動，並保證結束時關閉；不會碰到使用者正在用的 Chrome
export async function withPhonePage(task) {
  const chromePath = findChrome();
  const profileDir = mkdtempSync(join(tmpdir(), "bakery-chrome-"));
  const child = spawn(chromePath, chromeArguments(profileDir), { stdio: ["ignore", "ignore", "pipe"] });
  const killNow = () => child.kill();
  const stopOnSignal = () => process.exit(130);
  process.once("exit", killNow);
  process.once("SIGINT", stopOnSignal);
  process.once("SIGTERM", stopOnSignal);
  let connection;
  try {
    connection = await connect(await waitForEndpoint(child));
    return await task(await openPhonePage(connection));
  } finally {
    await stopChrome(child, connection, profileDir);
    process.off("exit", killNow);
    process.off("SIGINT", stopOnSignal);
    process.off("SIGTERM", stopOnSignal);
  }
}

// 找不到 Chrome 用 2，和「檢查沒通過」的 1 分開，才不會被誤認成通過或失敗
export function reportFatal(error) {
  console.error(`無法完成檢查：${error.message}`);
  process.exitCode = error instanceof ChromeNotFoundError ? 2 : 1;
}
