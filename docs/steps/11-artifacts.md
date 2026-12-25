# 第 11 步：請 Claude 做解說網頁

**Boris 的做法**：接觸新專案，或 Claude 做了複雜的系統時，他會請它做互動網頁或影片，再追問為什麼這樣設計。做好的解說常放進 code review，和同事一起討論。

## 麵包店怎麼做

新來的店員不用讀程式，點一點就知道一張訂單怎麼走。

```mermaid
flowchart LR
  c["程式和文件"] --> a["請 Claude 做 artifact"]
  a --> l["點開看流程"]
  l --> q["追問：為什麼這樣設計？"]
  q --> a
```

## 這一步做了什麼

| 解說網頁 | 內容 | repo 裡的檔案 |
| --- | --- | --- |
| [12 招互動導覽](https://claude.ai/artifact/DVD7CPjcU4WAckJsSGmnYs) | 每一招：重點、麵包店例子、檔案在哪、怎麼開始 | [`docs/artifacts/twelve-tips.html`](../artifacts/twelve-tips.html) |
| [一張訂單怎麼走](https://claude.ai/artifact/Y2zekBzKYW7TNNz29zcACb) | 可以切換情境：正常、庫存不足、連按兩次、改善前後的速度 | [`docs/artifacts/order-flow.html`](../artifacts/order-flow.html) |

claude.ai 上的連結是私人的，只有擁有者登入後看得到。其他人請下載 repo 裡的檔案，用瀏覽器打開。

這一步選擇互動網頁，沒有做影片。

## 可以直接用的句子

> 做一個 artifact，帶我看懂一張訂單從按下按鈕到成立的過程。讓我可以切換正常和失敗的情況。

## 真實專案怎麼放大

- 開 PR 時附一個解說網頁，看的人先懂全貌再看程式。
- 程式改了，解說也要更新，可以放進第 5 步的每週整理。

來源：[Boris 第 11 則](https://x.com/bcherny/status/2135821803000156538)
