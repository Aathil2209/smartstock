import { dateToString, parseDay, shortDate } from "./format.js";

const round2 = (n) => Math.round(n * 100) / 100;

export function addDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

export function sumBy(items, getter) {
  return items.reduce((sum, item) => sum + getter(item), 0);
}

function indexByDate(sales) {
  const map = new Map();
  for (const sale of sales) {
    const entry = map.get(sale.date) || { value: 0, count: 0 };
    entry.value += sale.total;
    entry.count += 1;
    map.set(sale.date, entry);
  }
  return map;
}

// One entry per day for the last `days` days, ending today (zero-filled).
export function lastDaysSeries(sales, days) {
  const map = indexByDate(sales);
  const today = new Date();
  const series = [];

  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const key = dateToString(date);
    const entry = map.get(key) || { value: 0, count: 0 };
    series.push({ key, date, value: round2(entry.value), count: entry.count });
  }

  return series;
}

// Revenue / count in a window of `days` days that ends `offsetDays` before today.
export function windowTotals(sales, days, offsetDays = 0) {
  const today = new Date();
  const end = dateToString(addDays(today, -offsetDays));
  const start = dateToString(addDays(today, -offsetDays - days + 1));
  const inside = sales.filter((s) => s.date >= start && s.date <= end);
  return { revenue: sumBy(inside, (s) => s.total), count: inside.length };
}

export function percentChange(current, previous) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

// Series between two date strings. Long ranges are grouped by month.
export function rangeSeries(sales, startKey, endKey) {
  if (!startKey || !endKey || startKey > endKey) return [];

  const map = indexByDate(sales);
  const start = parseDay(startKey);
  const end = parseDay(endKey);
  const spanDays = Math.round((end - start) / 86400000) + 1;

  if (spanDays <= 62) {
    const series = [];
    for (let i = 0; i < spanDays; i++) {
      const key = dateToString(addDays(start, i));
      const entry = map.get(key) || { value: 0, count: 0 };
      series.push({
        key,
        label: shortDate(key),
        title: parseDay(key).toLocaleDateString(undefined, {
          weekday: "short",
          day: "numeric",
          month: "short",
        }),
        value: round2(entry.value),
        count: entry.count,
      });
    }
    return series;
  }

  const months = new Map();
  for (let i = 0; i < spanDays; i++) {
    const key = dateToString(addDays(start, i));
    const monthKey = key.slice(0, 7);
    const entry = months.get(monthKey) || { value: 0, count: 0 };
    const day = map.get(key);
    if (day) {
      entry.value += day.value;
      entry.count += day.count;
    }
    months.set(monthKey, entry);
  }

  return [...months.entries()].map(([key, entry]) => {
    const label = parseDay(key + "-01").toLocaleDateString(undefined, {
      month: "short",
      year: "2-digit",
    });
    return { key, label, title: label, value: round2(entry.value), count: entry.count };
  });
}

// Group sales and rank by revenue.
export function topBy(sales, getKey) {
  const map = new Map();
  for (const sale of sales) {
    const key = getKey(sale);
    const entry = map.get(key) || { key, value: 0, count: 0, units: 0 };
    entry.value += sale.total;
    entry.count += 1;
    entry.units += sale.quantity;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}
