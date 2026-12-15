import ProductThumb from "../ProductThumb.jsx";
import EmptyState from "../EmptyState.jsx";
import { money } from "../../utils/format.js";

// The "Add to cart" page: review items, change quantities, then go to checkout.
export default function CartView({ lines, units, subtotal, onQty, onShop, onCheckout }) {
  if (!lines.length) {
    return (
      <EmptyState
        title="Your cart is empty"
        text="Add some products and they will show up here."
        action={<button type="button" className="btn btn--primary" onClick={onShop}>Browse products</button>}
      />
    );
  }
  return (
    <div className="sale-grid">
      <div className="card">
        <h2 className="card__title">Your cart ({units} {units === 1 ? "item" : "items"})</h2>
        <ul className="cart__list cart__list--page">
          {lines.map(({ product, qty }) => (
            <li key={product.id}>
              <ProductThumb product={product} size={56} />
              <div className="cart__info">
                <strong>{product.name}</strong>
                <span className="muted">{money(product.sellingPrice)} each</span>
              </div>
              <div className="cart__qty">
                <button type="button" onClick={() => onQty(product, qty - 1)} aria-label={`Decrease ${product.name}`}>−</button>
                <span>{qty}</span>
                <button type="button" onClick={() => onQty(product, qty + 1)} disabled={qty >= product.stock} aria-label={`Increase ${product.name}`}>+</button>
                <button type="button" onClick={() => onQty(product, 0)} aria-label={`Remove ${product.name}`}>×</button>
              </div>
              <strong className="cart__line">{money(product.sellingPrice * qty)}</strong>
            </li>
          ))}
        </ul>
      </div>

      <aside className="card summary cart">
        <h2 className="card__title">Order summary</h2>
        <div className="summary__row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
        <p className="card__sub">Delivery details and discount code come next.</p>
        <div className="summary__total"><span>Total</span><strong>{money(subtotal)}</strong></div>
        <button type="button" className="btn btn--primary btn--lg btn--block" onClick={onCheckout}>Buy now</button>
        <button type="button" className="btn btn--secondary btn--block" onClick={onShop}>Continue shopping</button>
      </aside>
    </div>
  );
}
