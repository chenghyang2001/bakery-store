# 小麥日和：12 招示範專案

用一間中文麵包店的訂購網站，走完 Claude Code 創造者 Boris Cherny 公開的 **12 個用法**。每一招一個 commit、一份說明、一張流程圖。

這是示範和框架，不是正式產品：純前端、零依賴、資料都是模擬的，不會真的下單。

![手機畫面](docs/images/s12.png)

## 先看這裡

- **打開網站**：下載後直接開 `index.html`。
- **驗收**：`node tools/verify.mjs`（需要 Chrome；在 Windows、Node 24 測過）
- **量速度**：`node tools/measure.mjs`
- **互動解說**：[12 招互動導覽](https://claude.ai/artifact/DVD7CPjcU4WAckJsSGmnYs)、[一張訂單怎麼走](https://claude.ai/artifact/Y2zekBzKYW7TNNz29zcACb)（私人連結；檔案在 `docs/artifacts/`）
- **Boris 原文和中文重點**：[docs/sources/boris-12-tips.md](docs/sources/boris-12-tips.md)

## 12 步

| 步 | 用法 | 麵包店做了什麼 | commit |
| --- | --- | --- | --- |
| 1 | [用 Projects 派工](docs/steps/01-projects.md) | 網站第一版：菜單、購物車、訂購表單 | [b2bcacf](https://github.com/chenghyang2001/bakery-store/commit/b2bcacf) |
| 2 | [搬到雲端跑](docs/steps/02-cloud.md) | 哪些工作放雲端、哪些留本機 | [a914790](https://github.com/chenghyang2001/bakery-store/commit/a914790) |
| 3 | [auto mode](docs/steps/03-auto-mode.md) | 設定一定要擋的危險動作 | [b4f7f24](https://github.com/chenghyang2001/bakery-store/commit/b4f7f24) |
| 4 | [自己驗收](docs/steps/04-verify.md) | verify skill 抓到「按訂購沒反應」並修好 | [f9e3c29](https://github.com/chenghyang2001/bakery-store/commit/f9e3c29) |
| 5 | [定期任務](docs/steps/05-routines.md) | 開店前檢查的排程範本 | [2ecdcc4](https://github.com/chenghyang2001/bakery-store/commit/2ecdcc4) |
| 6 | [說要什麼](docs/steps/06-goal-not-steps.md) | 兩種寫法對照和填空範本 | [cfc210d](https://github.com/chenghyang2001/bakery-store/commit/cfc210d) |
| 7 | [接工具和資料](docs/steps/07-tools-mcp.md) | 用模擬訂單表和行事曆算剩餘數量 | [aa4ece0](https://github.com/chenghyang2001/bakery-store/commit/aa4ece0) |
| 8 | [寫下原則](docs/steps/08-principles.md) | 產品、設計、資安各一頁 | [1693f8f](https://github.com/chenghyang2001/bakery-store/commit/1693f8f) |
| 9 | [審查自動化](docs/steps/09-review.md) | 獨立審查找到 3 個問題並修正 | [5e48ed9](https://github.com/chenghyang2001/bakery-store/commit/5e48ed9) |
| 10 | [優化到達標](docs/steps/10-optimize.md) | 下單 p95 從 1241 降到 437 毫秒 | [9b55956](https://github.com/chenghyang2001/bakery-store/commit/9b55956) |
| 11 | [解說網頁](docs/steps/11-artifacts.md) | 兩個可以點的互動說明 | [94ed422](https://github.com/chenghyang2001/bakery-store/commit/94ed422) |
| 12 | [太難的事](docs/steps/12-too-hard.md) | 處理整份顧客回饋，逐一驗證 | [最新](https://github.com/chenghyang2001/bakery-store/commits/main) |

## 12 招怎麼串起來

```mermaid
flowchart TD
  C["讓它看到一樣的資料<br/>7 工具和資料、8 三份原則、11 解說網頁"]
  B["讓它自己驗收<br/>4 verify、9 審查、10 優化到達標"]
  A["放手讓它跑<br/>1 Projects、2 雲端、3 auto mode、5 定期任務"]
  D["交更大的任務<br/>6 說目標、12 太難的事"]
  C --> B --> A --> D
```

12 張流程圖放在一起：[flowcharts.png](docs/images/flowcharts.png)

分成四組是影片作者的整理方式，不是 Boris 的分法。

## 哪些是真的做了，哪些是示範

| 項目 | 狀態 |
| --- | --- |
| 網站、驗收、速度量測、程式審查、互動解說 | 真的執行過，紀錄在 `docs/logs/`、`docs/reviews/` |
| Claude Code 專案 | 真的建立，接上這個 repo |
| 定期任務 | 只有範本，沒有啟用 |
| MCP、訂單表、行事曆、顧客回饋 | 模擬資料 |

## 拿去用在真實專案

1. 先做第 4 步：寫自己的 verify skill。
2. 再做第 8 步：三份原則各寫一頁。
3. 然後做第 1、2、3 步，放手讓它跑。
4. 其他用到再加。每份說明最後都有「真實專案怎麼放大」。
