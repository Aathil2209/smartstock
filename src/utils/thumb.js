import { hashString } from "./format.js";

// Product thumbnails are generated from the product itself (no remote images,
// so nothing can ever be broken). Category picks the colour, name picks the glyph.
const GRADIENTS = [
  ["#6366F1", "#8B5CF6"],
  ["#0EA5E9", "#6366F1"],
  ["#14B8A6", "#0EA5E9"],
  ["#F59E0B", "#F97316"],
  ["#EC4899", "#8B5CF6"],
  ["#10B981", "#14B8A6"],
  ["#F43F5E", "#F97316"],
  ["#3B82F6", "#06B6D4"],
];

const GLYPHS = [
  ["g-headphones", /head(phone|set)|ear(phone|bud)|airpod|speaker|audio|sound/],
  ["g-watch", /watch|clock|wearable/],
  ["g-laptop", /laptop|macbook|computer|\bpc\b/],
  ["g-phone", /phone|mobile|tablet|ipad|android/],
  ["g-monitor", /monitor|display|screen|\btv\b|television/],
  ["g-keyboard", /keyboard/],
  ["g-mouse", /mouse|trackpad/],
  ["g-plug", /cable|charger|adapter|usb|hub|plug|power|battery|wire/],
  ["g-shirt", /shirt|jacket|cloth|apparel|\bwear\b|dress|jean|hoodie|fashion|shoe/],
  ["g-book", /book|stationery|\bpen\b|paper|pencil|diary/],
  ["g-cup", /coffee|tea\b|drink|beverage|juice|water|soda|snack|food|grocery|cup|mug|kitchen/],
  ["g-camera", /camera|photo|lens/],
];

export function thumbFor(product) {
  const [from, to] = GRADIENTS[hashString(product.category || product.name) % GRADIENTS.length];
  const haystack = `${product.name || ""} ${product.category || ""}`.toLowerCase();
  const match = GLYPHS.find(([, pattern]) => pattern.test(haystack));
  return { from, to, glyph: match ? match[0] : "package" };
}

export const AVATAR_COLORS = [
  ["#E0E4FF", "#4338CA"],
  ["#E6F7F0", "#0B7A55"],
  ["#FEF3E2", "#B45309"],
  ["#FDECEF", "#BE2540"],
  ["#E3F2FD", "#1565C0"],
  ["#F3E8FF", "#7E22CE"],
];

export function avatarColors(name) {
  return AVATAR_COLORS[hashString(name) % AVATAR_COLORS.length];
}
