import { readFileSync } from "node:fs";
import vm from "node:vm";

// 網頁用傳統 script 載入，不能 import；在獨立環境依序執行，和瀏覽器的載入方式一致
export function loadBakery(...names) {
  const context = vm.createContext({ setTimeout });
  for (const name of names) {
    const file = new URL(`../src/${name}.js`, import.meta.url);
    vm.runInContext(readFileSync(file, "utf8"), context, { filename: `${name}.js` });
  }
  return context.Bakery;
}
