# 第 5 步：把雜事排成定期任務

**Boris 的做法**：每週讓 Claude 自動做維護，例如刪沒人用的程式、修不穩定的測試、更新文件。用一句話交代就好，不用花很多時間琢磨提示詞。

## 麵包店怎麼做

每天開店前，Claude 先當第一個客人下單一次。壞了就先知道，不用等客人抱怨。

```mermaid
sequenceDiagram
  participant S as 排程 07:00
  participant C as 雲端的 Claude
  participant W as 訂購網站
  participant Y as 你
  S->>C: 時間到，開始檢查
  C->>W: 選麵包、下單、量速度
  alt 全部正常
    C->>Y: 一句話：今天可以開店
  else 有問題
    C->>C: 找原因、修好、重新驗收
    C->>Y: 開 PR，附上失敗畫面
  end
```

## 這一步做了什麼

- [`docs/routines.md`](../routines.md)：兩個可以直接貼的定期任務。
- **沒有真的啟用排程**。這是示範專案，每天跑會用掉你的額度。

## 怎麼開始

在 Claude Code 打 `/schedule`，後面用一句話說要做什麼。管理頁面在 <https://claude.ai/code/routines>。

## 真實專案怎麼放大

- 先手動跑一次，結果滿意再排程。
- 規定好「沒問題時只回一句」，不然通知多到不想看。
- 讓它開 PR，不要直接改 main。

來源：[Boris 第 5 則](https://x.com/bcherny/status/2135821792099041602)、[定期任務官方文件](https://code.claude.com/docs/en/routines)
