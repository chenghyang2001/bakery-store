// 用全域命名空間而不是 ES module：瀏覽器不允許 file:// 頁面載入 module，雙擊開啟會壞掉
globalThis.Bakery = globalThis.Bakery || {};

Bakery.MENU = [
  { id: "croissant", name: "可頌", price: 55 },
  { id: "toast", name: "鮮奶吐司", price: 120 },
  { id: "bagel", name: "原味貝果", price: 45 },
  { id: "cinnamon", name: "肉桂捲", price: 65 },
  { id: "garlic", name: "大蒜麵包", price: 50 },
  { id: "melon", name: "菠蘿麵包", price: 40 },
];
