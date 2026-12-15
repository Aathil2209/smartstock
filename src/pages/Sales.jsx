import { useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import PageHeader from "../components/PageHeader.jsx";
import ProductThumb from "../components/ProductThumb.jsx";
import Avatar from "../components/Avatar.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Pagination from "../components/Pagination.jsx";
import { useToast } from "../context/toast.js";
import {
  longDate,
  money,
  shortId,
  timeOfDay,
} from "../utils/format.js";

const PAGE_SIZE = 8;

// Tilts a card toward the mouse (3D effect).
function tilt(e) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
  el.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 14}deg`);
}
function untilt(e) {
  e.currentTarget.style.removeProperty("--rx");
  e.currentTarget.style.removeProperty("--ry");
}

export function SaleForm({ products, customers = [], onCreateOrder, buyerName, cart: cartProp, setCart: setCartProp }) {
  const toast = useToast();
  const [customer, setCustomer] = useState(buyerName || "");
  const [localCart, setLocalCart] = useState({}); // productId -> quantity
  const cart = cartProp ?? localCart; // Shop page can own the cart so the AI chat can add to it
  const setCart = setCartProp ?? setLocalCart;
  const [search, setSearch] = useState("");
  const [payment, setPayment] = useState("COD");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const text = search.trim().toLowerCase();
  const shown = products.filter(
    (p) => !text || p.name.toLowerCase().includes(text) || p.category.toLowerCase().includes(text),
  );
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ product: products.find((p) => String(p.id) === id), qty }))
    .filter((l) => l.product);
  const units = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((n, l) => n + l.qty * l.product.sellingPrice, 0);

  function setQty(product, qty) {
    setError("");
    setCart((current) => {
      const next = { ...current };
      if (qty < 1) delete next[product.id];
      else next[product.id] = Math.min(qty, product.stock);
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!customer.trim()) return setError("Please enter the customer name.");
    if (!lines.length) return setError("Add at least one product to the cart.");
    const short = lines.find((l) => l.qty > l.product.stock);
    if (short) return setError(`Only ${short.product.stock} of ${short.product.name} available.`);
    try {
      setSaving(true);
      setError("");
      await onCreateOrder({
        customerName: customer.trim(),
        paymentMethod: payment,
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.qty })),
      });
      toast.push(`${units} items for ${customer.trim()} (${money(total)}).`, { title: "Sale completed" });
      setCart({});
      setCustomer(buyerName || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="sale-grid" onSubmit={handleSubmit} noValidate>
      <div className="card">
        <div className="card__header">
          <div>
            <h2 className="card__title">Products</h2>
            <p className="card__sub">Click a product to add it to the cart.</p>
          </div>
          <div className="search search--sm">
            <Icon name="search" size={17} />
            <input type="search" className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" aria-label="Search products" />
          </div>
        </div>
        {shown.length === 0 && <p className="picker__empty">No products found.</p>}
        <div className="shop">
          {shown.map((p) => {
            const inCart = cart[p.id] || 0;
            return (
              <button
                key={p.id}
                type="button"
                className={inCart ? "tile is-selected" : "tile"}
                disabled={p.stock === 0}
                onClick={() => setQty(p, inCart + 1)}
                onPointerMove={tilt}
                onPointerLeave={untilt}
              >
                <ProductThumb product={p} size={96} />
                <span className="tile__name">{p.name}</span>
                <span className="tile__meta">{p.stock === 0 ? "Out of stock" : `${p.stock} in stock`}</span>
                <span className="tile__price">{money(p.sellingPrice)}</span>
                {inCart > 0 && <span className="tile__badge">{inCart}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <aside className="card summary cart">
        <h2 className="card__title"><Icon name="cart" size={18} /> Cart ({units})</h2>
        {!buyerName && (
        <div className="field">
          <label htmlFor="sale-customer">Customer name</label>
          <input id="sale-customer" className="input" list="sale-customers" value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="e.g. John Carter" />
          <datalist id="sale-customers">
            {customers.map((name) => <option key={name} value={name} />)}
          </datalist>
        </div>
        )}

        {lines.length === 0 ? (
          <div className="summary__placeholder"><span>Your cart is empty.</span></div>
        ) : (
          <ul className="cart__list">
            {lines.map(({ product, qty }) => (
              <li key={product.id}>
                <ProductThumb product={product} size={44} />
                <div className="cart__info">
                  <strong>{product.name}</strong>
                  <span>{money(product.sellingPrice * qty)}</span>
                </div>
                <div className="cart__qty">
                  <button type="button" onClick={() => setQty(product, qty - 1)} aria-label={`Decrease ${product.name}`}>−</button>
                  <span>{qty}</span>
                  <button type="button" onClick={() => setQty(product, qty + 1)} disabled={qty >= product.stock} aria-label={`Increase ${product.name}`}>+</button>
                  <button type="button" onClick={() => setQty(product, 0)} aria-label={`Remove ${product.name}`}>×</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="summary__total">
          <span>Total amount</span>
          <strong>{money(total)}</strong>
        </div>
        {buyerName && (
          <fieldset className="pay">
            <legend>Payment method</legend>
            {[["COD", "Cash on Delivery"], ["UPI", "UPI (demo)"]].map(([value, label]) => (
              <label key={value}>
                <input type="radio" name="payment" checked={payment === value} onChange={() => setPayment(value)} />
                {label}
              </label>
            ))}
            {payment === "UPI" && (
              <p className="pay__demo">Demo only. UPI ID: <strong>smartstock@demo</strong>. Do not send money.</p>
            )}
          </fieldset>
        )}
        {error && <p className="form-error" role="alert"><Icon name="alert" size={16} />{error}</p>}
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={saving || !lines.length}>
          {saving ? "Saving..." : buyerName ? `Buy now${units ? ` (${money(total)})` : ""}` : "Complete sale"}
        </button>
      </aside>
    </form>
  );
}

export default function Sales({ products, sales, loading, errors, onRetry, onCreateOrder }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const customers = useMemo(() => [...new Set(sales.map((s) => s.customer))].slice(0, 50), [sales]);

  const history = useMemo(() => {
    const text = search.trim().toLowerCase();
    return [...sales]
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .filter(
        (s) =>
          !text ||
          s.customer.toLowerCase().includes(text) ||
          s.productName.toLowerCase().includes(text) ||
          shortId(s.orderId).includes(text),
      );
  }, [sales, search]);

  const pageCount = Math.max(1, Math.ceil(history.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = history.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <>
      <PageHeader title="Sales" description="Record a sale and review your sales history." />

      <ErrorBanner messages={errors} onRetry={onRetry} />

      {loading ? (
        <div className="skeleton" style={{ height: 460, borderRadius: 18 }} aria-busy="true" />
      ) : (
        <SaleForm products={products} customers={customers} onCreateOrder={onCreateOrder} />
      )}

      <div className="card card--flush section-gap">
        <div className="card__header card__header--pad">
          <div>
            <h2 className="card__title">Sales history</h2>
            <p className="card__sub">{history.length} {history.length === 1 ? "sale" : "sales"} recorded</p>
          </div>
          <div className="search search--sm">
            <Icon name="search" size={17} />
            <input
              type="search"
              className="input"
              placeholder="Search customer or product"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              aria-label="Search sales"
            />
          </div>
        </div>

        {sales.length === 0 ? (
          <EmptyState illustration="sales" title="No sales yet" text="Completed sales will be listed here with customer and amount." />
        ) : history.length === 0 ? (
          <EmptyState illustration="search" title="No sales found" text="Try a different customer or product name." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table table--stack">
                <thead>
                  <tr>
                    <th>Sale</th>
                    <th>Customer</th>
                    <th>Product</th>
                    <th className="num">Qty</th>
                    <th className="num">Total</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((s) => (
                    <tr key={s.id}>
                      <td data-label="Sale"><span className="mono">#{shortId(s.orderId)}</span></td>
                      <td data-label="Customer">
                        <div className="cell-product">
                          <Avatar name={s.customer} size={34} />
                          <span className="cell-product__name">{s.customer}</span>
                        </div>
                      </td>
                      <td data-label="Product">{s.productName}</td>
                      <td data-label="Qty" className="num">{s.quantity}</td>
                      <td data-label="Total" className="num strong">{money(s.total)}<br /><small className="muted">{s.payment}</small></td>
                      <td data-label="Date">
                        <div className="stock-cell">
                          <strong>{longDate(s.date)}</strong>
                          <span>{timeOfDay(s.createdAt)}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={currentPage} pageSize={PAGE_SIZE} total={history.length} onChange={setPage} noun="sales" />
          </>
        )}
      </div>
    </>
  );
}
