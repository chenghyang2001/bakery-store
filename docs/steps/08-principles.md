# 第 8 步：把原則寫進 repo

**Boris 的做法**：他正在嘗試把產品原則、設計原則和威脅模型放進 repo，讓同事和 Claude 照同一套標準做。沒寫清楚資安在意什麼，Claude 會假設最壞的情況，做得太保守。

## 麵包店怎麼做

```mermaid
flowchart TD
  n["新的要求"] --> p{"PRODUCT：該不該做？"}
  p -->|"該"| d{"DESIGN：長什麼樣？"}
  d --> s{"SECURITY：會傷到誰？"}
  s -->|"換菜單照片"| ok["直接做"]
  s -->|"碰到顧客個資"| ask["先問店長"]
```

## 這一步做了什麼

- [`docs/PRODUCT.md`](../PRODUCT.md)：為誰做、做什麼、不做什麼。
- [`docs/DESIGN.md`](../DESIGN.md)：手機優先、字要看得清楚、按鈕好按。
- [`docs/SECURITY.md`](../SECURITY.md)：要防什麼，也寫**不用擔心什麼**。

## 真實專案怎麼放大

- 每份一頁就好，寫會影響決定的事，不寫口號。
- 同一個錯誤出現第二次，就補進文件，不要只在對話裡糾正。
- 最值得先寫的是「不用擔心什麼」，它讓 Claude 不會什麼都擋。

來源：[Boris 第 8 則](https://x.com/bcherny/status/2135821797371326959)
