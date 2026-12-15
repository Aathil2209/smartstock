import { useEffect, useState } from "react";
import useInventory from "../hooks/useInventory.js";
import ToastProvider from "../components/ToastProvider.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Logo from "../components/Logo.jsx";
import Icon from "../components/Icon.jsx";
import ChatAssistant from "../components/ChatAssistant.jsx";
import Catalog from "../components/shop/Catalog.jsx";
import CartView from "../components/shop/CartView.jsx";
import Checkout from "../components/shop/Checkout.jsx";
import { useToast } from "../context/toast.js";
import { longDate, money } from "../utils/format.js";

const cartKey = (user) => `smartstock_cart_${user.id || user._id || user.email}`;

function loadCart(user) {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey(user)) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

// What a customer sees: products -> cart -> checkout -> order placed.
export default function Shop(props) {
  return (
    <ToastProvider>
      <ShopInner {...props} />
    </ToastProvider>
  );
}

function ShopInner({ user, onLogout, theme, onToggleTheme }) {
  const data = useInventory();
  const toast = useToast();
  const [view, setView] = useState("shop"); // shop | cart | checkout | done | orders
  const [cart, setCart] = useState(() => loadCart(user)); // productId -> quantity
  const [placed, setPlaced] = useState(null);

  useEffect(() => {
    try { localStorage.setItem(cartKey(user), JSON.stringify(cart)); } catch { /* storage may be disabled */ }
  }, [cart, user]);

  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  // Cart lines for products that still exist (stock is capped at what is available).
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ product: data.products.find((p) => String(p.id) === id), qty }))
    .filter((l) => l.product && l.product.stock > 0)
    .map((l) => ({ ...l, qty: Math.min(l.qty, l.product.stock) }));
  const units = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.qty * l.product.sellingPrice, 0);

  function setQty(product, qty) {
    setCart((c) => {
      const next = { ...c };
      if (qty < 1) delete next[product.id];
      else next[product.id] = Math.min(qty, product.stock);
      return next;
    });
  }

  function addToCart(product) {
    setCart((c) => ({ ...c, [product.id]: Math.min((c[product.id] || 0) + 1, product.stock) }));
    toast.push(`${product.name} added to cart.`, { title: "Cart" });
  }

  function buyNow(product) {
    setCart((c) => ({ ...c, [product.id]: Math.max(c[product.id] || 0, 1) }));
    setView("checkout");
  }

  async function placeOrder(order, summary) {
    await data.createOrder(order);
    setPlaced(summary);
    setCart({});
    setView("done");
  }

  const nav = (id, label, extra) => (
    <button type="button" className={view === id ? "btn btn--primary" : "btn btn--secondary"} onClick={() => setView(id)}>{label}{extra}</button>
  );

  return (
    <>
      <header className="shopbar">
        <Logo size={34} />
        <strong>SmartStock Store</strong>
        {nav("shop", "Shop")}
        {nav("cart", "Cart", <span className="shopbar__count"><Icon name="cart" size={15} /> {units}</span>)}
        {nav("orders", "My orders")}
        <span className="shopbar__user">{user.name}</span>
        <button type="button" className="btn btn--secondary" onClick={onToggleTheme}>{theme === "dark" ? "Light" : "Dark"}</button>
        <button type="button" className="btn btn--secondary" onClick={onLogout}>Sign out</button>
      </header>

      <main className="content">
        <ErrorBanner messages={[data.productsError, data.salesError]} onRetry={data.refresh} />
        {data.loading ? (
          <div className="skeleton" style={{ height: 420 }} aria-busy="true" />
        ) : (
          <>
            {view === "shop" && <Catalog products={data.products} cart={cart} onAdd={addToCart} onBuyNow={buyNow} />}
            {view === "cart" && (
              <CartView lines={lines} units={units} subtotal={subtotal} onQty={setQty} onShop={() => setView("shop")} onCheckout={() => setView("checkout")} />
            )}
            {view === "checkout" && (
              lines.length ? (
                <Checkout lines={lines} subtotal={subtotal} defaultName={user.name} onBack={() => setView("cart")} onPlace={placeOrder} />
              ) : (
                <CartView lines={lines} units={units} subtotal={subtotal} onQty={setQty} onShop={() => setView("shop")} onCheckout={() => setView("checkout")} />
              )
            )}
            {view === "done" && placed && (
              <div className="card done">
                <h2 className="card__title">Order placed 🎉</h2>
                <p>Thank you, {placed.name}! {placed.units} {placed.units === 1 ? "item" : "items"} · total <strong>{money(placed.total)}</strong>
                  {placed.discount > 0 && <> (you saved {money(placed.discount)})</>}.</p>
                <div className="done__actions">
                  <button type="button" className="btn btn--primary" onClick={() => setView("shop")}>Continue shopping</button>
                  <button type="button" className="btn btn--secondary" onClick={() => setView("orders")}>View my orders</button>
                </div>
              </div>
            )}
            {view === "orders" && (
              <div className="card">
                <h2 className="card__title">My orders</h2>
                {data.sales.length === 0 && <p className="card__sub">No orders yet.</p>}
                <ul>
                  {data.sales.map((s) => (
                    <li key={s.id} className="order-row">
                      <span>{s.productName} × {s.quantity}</span>
                      <span className="muted">{longDate(s.date)}, {s.payment}</span>
                      <strong>{money(s.total)}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </main>
      <ChatAssistant
        products={data.products}
        cart={Object.fromEntries(lines.map((l) => [l.product.id, l.qty]))}
        units={units}
        onAdd={addToCart}
        onOpenCart={() => setView("cart")}
        onCheckout={() => setView("checkout")}
      />
    </>
  );
}
