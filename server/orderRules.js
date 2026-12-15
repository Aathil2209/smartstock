// Pure helpers for checkout: delivery-detail validation and discount codes.
// Edit DISCOUNT_CODES to add or change codes (code is case-insensitive).
export const DISCOUNT_CODES = {
  SAVE10: { type: 'percent', value: 10, minSubtotal: 0, label: '10% off' },
  WELCOME50: { type: 'flat', value: 50, minSubtotal: 500, label: '₹50 off on orders above ₹500' },
  FESTIVE100: { type: 'flat', value: 100, minSubtotal: 1000, label: '₹100 off on orders above ₹1000' },
};

const round2 = (n) => Math.round(n * 100) / 100;

export function applyDiscount(subtotal, rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { code: '', amount: 0, label: '' };
  const rule = DISCOUNT_CODES[code];
  if (!rule) throw new Error('Invalid discount code.');
  if (subtotal < rule.minSubtotal) {
    throw new Error(`This code needs an order of at least ₹${rule.minSubtotal}.`);
  }
  const raw = rule.type === 'percent' ? (subtotal * rule.value) / 100 : rule.value;
  return { code, amount: Math.min(round2(raw), subtotal), label: rule.label };
}

// Spread a discount over order lines (in paise, so the lines always add up exactly).
export function splitDiscount(lineTotals, discount) {
  const paise = lineTotals.map((t) => Math.round(t * 100));
  const sum = paise.reduce((a, b) => a + b, 0);
  const off = Math.min(Math.round(discount * 100), sum);
  let given = 0;
  return paise.map((p, i) => {
    const share = i === paise.length - 1 ? off - given : Math.floor((p * off) / (sum || 1));
    given += share;
    return share / 100;
  });
}

export function validateDetails(body = {}) {
  const name = String(body.name ?? '').trim();
  const phone = String(body.phone ?? '').replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
  const address = String(body.address ?? '').trim();
  const pincode = String(body.pincode ?? '').trim();
  if (name.length < 2 || name.length > 80) return { error: 'Please enter your full name.' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: 'Enter a valid 10-digit mobile number.' };
  if (address.length < 10 || address.length > 300) return { error: 'Please enter your full delivery address (at least 10 characters).' };
  if (!/^[1-9]\d{5}$/.test(pincode)) return { error: 'Enter a valid 6-digit pincode.' };
  return { clean: { name, phone, address, pincode } };
}
