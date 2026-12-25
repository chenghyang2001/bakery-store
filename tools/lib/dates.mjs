// 日期都從今天往後算，測試才不會放久了就過期
export function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function daysFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

// weekday：0 是週日、6 是週六；從明天開始找，避免碰到今天
export function nextWeekday(weekday) {
  const daysAhead = (weekday - new Date().getDay() + 7) % 7 || 7;
  return daysFromToday(daysAhead);
}
