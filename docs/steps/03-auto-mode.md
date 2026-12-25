# 第 3 步：用 auto mode，不用一直按同意

**Boris 的做法**：全部開 auto mode。由第二個 Claude 判斷每個動作能不能執行，安全就放行，危險就擋下。

## 麵包店怎麼做

像店裡請了一位警衛：師傅進出廚房不用每次問店長，但要搬走收銀機就會被攔下。

```mermaid
flowchart LR
  c["Claude 想做一個動作"] --> d{"符合 deny 規則？"}
  d -->|"是"| x["一定擋下"]
  d -->|"否"| g{"第二個 Claude 判斷"}
  g -->|"安全"| ok["直接執行"]
  g -->|"有風險"| no["擋下，換做法或問你"]
```

## 這一步做了什麼

- [`.claude/settings.json`](../../.claude/settings.json)：加了幾條一定擋下的規則，例如 force push、讀 `.env`。deny 規則在每種模式都有效。

## 怎麼開始

- 終端機按 `Shift+Tab` 切換模式。較新版本的 Claude Code 一打開就是 auto mode。
- 誤擋時用 `/permissions` 處理。

## 要知道的限制

- 官方實驗找了 1,053 位測試者：人工確認只攔下 13.6% 的危險指令，auto mode 攔下 89%。**89% 不是 100%**，重要改動還是要自己看。
- 在專案的 `.claude/settings.json` 寫 `defaultMode: "auto"` 不會生效，所以這裡沒有寫。
- 這份設定檔對終端機有效，對 Projects 的雲端討論串不會套用。雲端的底線要寫在專案指示和 GitHub 的分支保護。

來源：[Boris 第 3 則](https://x.com/bcherny/status/2135821787854422273)、[auto mode 實驗](https://claude.com/resources/articles/auto-mode-default-in-claude-code)、[權限模式官方文件](https://code.claude.com/docs/en/permission-modes)
