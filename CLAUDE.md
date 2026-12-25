# 小麥日和：給 Claude 的專案說明

這是**示範專案**，用一間麵包店的訂購網站，走完 Boris Cherny 的 12 個 Claude Code 用法。範圍刻意很小：純前端、零依賴、模擬資料。

## 規則

- 說明、註解、commit 訊息都用繁體中文。
- 不加後端、不接真付款、不加套件；要加先問。
- 改完網站，照 `.claude/skills/verify/SKILL.md` 實際操作一次（第 4 步起有這個檔）。只跑單元測試不算完成。
- 產品、設計、資安原則在 `docs/PRODUCT.md`、`docs/DESIGN.md`、`docs/SECURITY.md`（第 8 步起），有衝突時以它們為準。
- 每一步的說明在 `docs/steps/`。數字要來自實際執行，沒跑過就寫沒跑過。

## 結構

| 位置 | 內容 |
| --- | --- |
| `index.html`、`style.css`、`src/` | 網站，直接開 `index.html` 就能用 |
| `tests/`、`tools/` | 計算測試、真瀏覽器檢查、速度量測 |
| `docs/steps/` | 12 步說明，一步一檔 |
| `docs/sources/` | Boris 原文連結與中文重點 |
