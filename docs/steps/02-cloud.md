# 第 2 步：搬到雲端跑

**Boris 的做法**：約半年前把工作都搬到雲端。筆電可以闔上，也不用顧多份 checkout、清舊的 worktree。只有跟這台電腦有關的事才留在本機。

## 麵包店怎麼做

像店長回家睡覺，夜班師傅繼續顧烤箱。

```mermaid
flowchart TD
  t["一件工作"] --> q{"需要這台電腦嗎？"}
  q -->|"不需要"| p["先 git push"] --> cloud["雲端工作階段：闔上筆電也繼續跑"]
  q -->|"需要：印表機、Wi-Fi、本機檔案"| local["留在本機"]
  cloud --> pr["開 PR 等你看"]
```

## 這一步做了什麼

- [`docs/where-to-run.md`](../where-to-run.md)：麵包店的工作哪些放雲端、哪些留本機。
- repo 放在 GitHub，雲端才抓得到。網站零依賴，雲端不用先裝套件。

## 怎麼開始

- 網頁或桌面版：新增工作階段時，把執行位置選成雲端。
- 終端機：`claude --cloud "檢查訂購頁在手機寬度是否正常"`

## 真實專案怎麼放大

- 雲端從 GitHub 抓你目前的分支，**沒有 push 的 commit 它看不到**。
- 測試需要的密鑰、網路白名單、工具，要先在雲端環境設定好。

來源：[Boris 第 2 則](https://x.com/bcherny/status/2135821785723757018)、[雲端執行官方文件](https://code.claude.com/docs/en/claude-code-on-the-web)
