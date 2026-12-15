import { useEffect, useMemo, useState } from "react";
import Icon from "../Icon.jsx";
import ProductThumb from "../ProductThumb.jsx";
import { getQuote } from "../../services/inventoryService.js";
import { money } from "../../utils/format.js";

// Same rules as the server (server/orderRules.js), so the button only unlocks for valid details.
const RULES = {
  name: (v) => (v.trim().length >= 2 ? "" : "Enter your full name."),
  phone: (v) => (/^[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")) ? "" : "Enter a valid 10-digit mobile number."),
  address: (v) => (v.trim().length >= 10 ? "" : "Enter your full delivery address."),
  pincode: (v) => (/^[1-9]\d{5}$/.test(v.trim()) ? "" : "Enter a valid 6-digit pincode."),
};

export default function Checkout({ lines, subtotal, defaultName, onBack, onPlace }) {
  const [form, setForm] = useState({ name: defaultName || "", phone: "", address: "", pincode: "" });
  const [touched, setTouched] = useState({});
  const [payment, setPayment] = useState("COD");
  const [codeInput, setCodeInput] = useState("");
  const [applied, setApplied] = useState(""); // code that was accepted by the server
  const [quote, setQuote] = useState(null);
  const [applying, setApplying] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const items = useMemo(() => lines.map((l) => ({ productId: l.product.id, quantity: l.qty })), [lines]);
  const itemsKey = JSON.stringify(items);

  // The quote is stale if the cart changed after it was fetched (e.g. the AI assistant added an item).
  const stale = Boolean(applied) && quote?.key !== itemsKey;
  const quoting = applying || stale;

  useEffect(() => {
    if (!stale) return undefined;
    let active = true;
    getQuote(JSON.parse(itemsKey), applied)
      .then((q) => { if (active) setQuote({ ...q, key: itemsKey }); })
      .catch((err) => { if (active) { setQuote(null); setApplied(""); setCodeError(err.message); } });
    return () => { active = false; };
  }, [stale, itemsKey, applied]);

  const errors = Object.fromEntries(Object.entries(RULES).map(([k, rule]) => [k, rule(form[k])]));
  const detailsOk = Object.values(errors).every((e) => !e);
  const discount = quote && applied && !stale ? quote.discount : 0;
  const total = subtotal - discount;
  const canPlace = detailsOk && lines.length > 0 && !saving && !quoting;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const blur = (key) => () => setTouched((t) => ({ ...t, [key]: true }));

  async function applyCode() {
    const code = codeInput.trim();
    if (!code) return setCodeError("Enter a discount code.");
    setApplying(true);
    setCodeError("");
    try {
      const q = await getQuote(items, code);
      setQuote({ ...q, key: itemsKey });
      setApplied(q.code);
    } catch (err) {
      setCodeError(err.message);
    } finally {
      setApplying(false);
    }
  }

  function removeCode() {
    setApplied("");
    setQuote(null);
    setCodeInput("");
    setCodeError("");
  }

  async function submit(e) {
    e.preventDefault();
    if (!canPlace) return;
    setSaving(true);
    setError("");
    try {
      await onPlace({
        delivery: { ...form, phone: form.phone.replace(/[\s-]/g, "") },
        paymentMethod: payment,
        discountCode: applied,
        items,
      }, { total, discount, units: lines.reduce((n, l) => n + l.qty, 0), name: form.name.trim() });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const field = (key, label, input) => (
    <div className="field">
      <label htmlFor={`co-${key}`}>{label}</label>
      {input}
      {touched[key] && errors[key] && <p className="field__error">{errors[key]}</p>}
    </div>
  );

  return (
    <form className="sale-grid" onSubmit={submit} noValidate>
      <div className="card">
        <h2 className="card__title">Delivery details</h2>
        <p className="card__sub">All fields are required to place your order.</p>
        {field("name", "Full name", <input id="co-name" className="input" value={form.name} onChange={set("name")} onBlur={blur("name")} autoComplete="name" placeholder="e.g. Mohammed Aathil" />)}
        {field("phone", "Mobile number", <input id="co-phone" className="input" type="tel" inputMode="numeric" value={form.phone} onChange={set("phone")} onBlur={blur("phone")} autoComplete="tel" maxLength={13} placeholder="10-digit mobile number" />)}
        {field("address", "Address", <textarea id="co-address" className="input" rows={3} value={form.address} onChange={set("address")} onBlur={blur("address")} autoComplete="street-address" placeholder="House no, street, area, city" />)}
        {field("pincode", "Pincode", <input id="co-pincode" className="input" inputMode="numeric" value={form.pincode} onChange={set("pincode")} onBlur={blur("pincode")} autoComplete="postal-code" maxLength={6} placeholder="6-digit pincode" />)}

        <fieldset className="pay">
          <legend>Payment method</legend>
          {[["COD", "Cash on Delivery"], ["UPI", "UPI (demo)"]].map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="payment" checked={payment === value} onChange={() => setPayment(value)} />
              {label}
            </label>
          ))}
          {payment === "UPI" && <p className="pay__demo">Demo only. UPI ID: <strong>smartstock@demo</strong>. Do not send money.</p>}
        </fieldset>
      </div>

      <aside className="card summary cart">
        <h2 className="card__title">Order summary</h2>
        <ul className="cart__list">
          {lines.map(({ product, qty }) => (
            <li key={product.id}>
              <ProductThumb product={product} size={40} />
              <div className="cart__info"><strong>{product.name}</strong><span className="muted">Qty {qty}</span></div>
              <strong>{money(product.sellingPrice * qty)}</strong>
            </li>
          ))}
        </ul>

        <div className="field">
          <label htmlFor="co-code">Discount code</label>
          {applied ? (
            <div className="coupon coupon--ok">
              <span><strong>{applied}</strong> applied{quote?.label ? ` · ${quote.label}` : ""}</span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={removeCode}>Remove</button>
            </div>
          ) : (
            <div className="coupon">
              <input id="co-code" className="input" value={codeInput} onChange={(e) => { setCodeInput(e.target.value); setCodeError(""); }} placeholder="Enter code" autoCapitalize="characters" />
              <button type="button" className="btn btn--secondary" onClick={applyCode} disabled={quoting || !codeInput.trim()}>Apply</button>
            </div>
          )}
          {codeError && <p className="field__error">{codeError}</p>}
        </div>

        <div className="summary__row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
        {discount > 0 && <div className="summary__row summary__row--ok"><span>Discount</span><strong>−{money(discount)}</strong></div>}
        <div className="summary__total"><span>Total</span><strong>{money(total)}</strong></div>

        {error && <p className="form-error" role="alert"><Icon name="alert" size={16} />{error}</p>}
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={!canPlace}>
          {saving ? "Placing order..." : "Place order"}
        </button>
        {!detailsOk && <p className="card__sub">Fill in name, mobile, address and pincode to place your order.</p>}
        <button type="button" className="btn btn--secondary btn--block" onClick={onBack} disabled={saving}>Back to cart</button>
      </aside>
    </form>
  );
}
