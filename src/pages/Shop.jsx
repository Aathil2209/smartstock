import useInventory from "../hooks/useInventory.js";
import ToastProvider from "../components/ToastProvider.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Logo from "../components/Logo.jsx";
import { SaleForm } from "./Sales.jsx";
import { longDate, money } from "../utils/format.js";

// What a normal user sees: buy products and check their own orders.
export default function Shop({ user, onLogout, theme, onToggleTheme }) {
  const data = useInventory();

  return (
    <ToastProvider>
      <header className="shopbar">
        <Logo size={34} />
        <strong>SmartStock Store</strong>
        <span className="shopbar__user">{user.name}</span>
        <button type="button" className="btn btn--secondary" onClick={onToggleTheme}>{theme === "dark" ? "Light" : "Dark"}</button>
        <button type="button" className="btn btn--secondary" onClick={onLogout}>Sign out</button>
      </header>

      <main className="content">
        <ErrorBanner messages={[data.productsError, data.salesError]} onRetry={data.refresh} />
        {data.loading ? (
          <div className="skeleton" style={{ height: 420 }} aria-busy="true" />
        ) : (
          <SaleForm products={data.products} onCreateOrder={data.createOrder} buyerName={user.name} />
        )}

        <div className="card section-gap">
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
      </main>
    </ToastProvider>
  );
}
