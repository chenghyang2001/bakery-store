// 模擬資料：仿照店裡的「行事曆」（公休日、每天烤幾個）和「訂單表」（已被預訂幾個）
// 星期用 0（週日）到 6（週六），和 Date.getDay() 一致
(function (Bakery) {
  Bakery.SHOP_DATA = {
    closedWeekdays: [1],
    dailyBake: {
      0: { croissant: 16, toast: 10, bagel: 14, cinnamon: 12, garlic: 12, melon: 16 },
      2: { croissant: 12, toast: 10, bagel: 12, cinnamon: 10, garlic: 10, melon: 12 },
      3: { croissant: 12, toast: 10, bagel: 12, cinnamon: 10, garlic: 10, melon: 12 },
      4: { croissant: 12, toast: 10, bagel: 12, cinnamon: 10, garlic: 10, melon: 12 },
      5: { croissant: 16, toast: 12, bagel: 14, cinnamon: 12, garlic: 12, melon: 16 },
      6: { croissant: 20, toast: 12, bagel: 16, cinnamon: 14, garlic: 12, melon: 18 },
    },
    reserved: {
      0: { croissant: 9, toast: 4, bagel: 5, cinnamon: 12, garlic: 3, melon: 6 },
      2: { croissant: 3, toast: 2, bagel: 2, cinnamon: 1, garlic: 2, melon: 3 },
      3: { croissant: 2, toast: 1, bagel: 3, cinnamon: 2, garlic: 1, melon: 2 },
      4: { croissant: 4, toast: 3, bagel: 2, cinnamon: 3, garlic: 2, melon: 4 },
      5: { croissant: 8, toast: 5, bagel: 4, cinnamon: 6, garlic: 5, melon: 7 },
      6: { croissant: 18, toast: 6, bagel: 7, cinnamon: 9, garlic: 4, melon: 8 },
    },
  };
})(globalThis.Bakery);
