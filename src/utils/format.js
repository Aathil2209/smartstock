export const CURRENCY = "₹";
export const DEFAULT_MIN_STOCK = 10;

export function money(amount) {
  const value = Number(amount || 0);
  const whole = Number.isInteger(value);
  return (
    CURRENCY +
    value.toLocaleString(undefined, {
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}

export function compactMoney(amount) {
  const n = Number(amount || 0);
  const abs = Math.abs(n);
  if (abs >= 1e6) return CURRENCY + (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (abs >= 1e3) return CURRENCY + (n / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
  return CURRENCY + Math.round(n);
}

export function num(value) {
  return Number(value || 0).toLocaleString();
}

// ---------- dates (always local time) ----------

export function dateToString(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayString() {
  return dateToString(new Date());
}

export function parseDay(dateString) {
  return new Date(dateString + "T00:00:00");
}

export function shortDate(dateString) {
  return parseDay(dateString).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function longDate(dateString) {
  return parseDay(dateString).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function timeOfDay(iso) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(iso) {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return longDate(dateToString(new Date(iso)));
}

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// ---------- text ----------

export function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "?";
}

export function shortId(id) {
  return String(id).slice(-6);
}

export function hashString(text) {
  let hash = 0;
  const value = String(text || "").toLowerCase();
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

// ---------- stock rules (same logic as the original app) ----------

export function getMin(product) {
  return product.minStock ?? DEFAULT_MIN_STOCK;
}

const STATUS = {
  in: { key: "in", label: "In stock", tone: "success" },
  low: { key: "low", label: "Low stock", tone: "warning" },
  out: { key: "out", label: "Out of stock", tone: "danger" },
};

export function stockStatus(product) {
  if (product.stock === 0) return STATUS.out;
  if (product.stock <= getMin(product)) return STATUS.low;
  return STATUS.in;
}

export function getAlertProducts(products) {
  return products
    .filter((p) => p.stock <= getMin(p))
    .sort((a, b) => a.stock - b.stock);
}

export function marginPercent(product) {
  if (!product.sellingPrice) return 0;
  return ((product.sellingPrice - product.purchasePrice) / product.sellingPrice) * 100;
}
