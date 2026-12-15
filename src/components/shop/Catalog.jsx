import { useState } from "react";
import Icon from "../Icon.jsx";
import ProductThumb from "../ProductThumb.jsx";
import EmptyState from "../EmptyState.jsx";
import { money } from "../../utils/format.js";

// Product grid for customers: Add to cart / Buy now.
export default function Catalog({ products, cart, onAdd, onBuyNow }) {
  const [search, setSearch] = useState("");
  const text = search.trim().toLowerCase();
  const shown = products.filter(
    (p) => !text || p.name.toLowerCase().includes(text) || p.category.toLowerCase().includes(text),
  );

  return (
    <>
      <div className="card section-gap">
        <div className="card__header">
          <div>
            <h2 className="card__title">Products</h2>
            <p className="card__sub">Add items to your cart, or buy one right away.</p>
          </div>
          <div className="search search--sm">
            <Icon name="search" size={17} />
            <input type="search" className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" aria-label="Search products" />
          </div>
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState title="No products found" text="Try a different search." compact />
      ) : (
        <div className="pgrid">
          {shown.map((p) => {
            const inCart = cart[p.id] || 0;
            const out = p.stock === 0;
            return (
              <article key={p.id} className="pcard">
                <div className="pcard__media">
                  <ProductThumb product={p} size={96} />
                  <span className={`badge ${out ? "badge--danger" : p.stock <= (p.minStock ?? 10) ? "badge--warning" : "badge--success"}`}>
                    {out ? "Out of stock" : `${p.stock} in stock`}
                  </span>
                </div>
                <div className="pcard__body">
                  <h3>{p.name}</h3>
                  <p>{p.category}</p>
                  <div className="pcard__price">
                    <strong>{money(p.sellingPrice)}</strong>
                    {inCart > 0 && <span className="muted">In cart: {inCart}</span>}
                  </div>
                </div>
                <div className="pcard__actions">
                  <button type="button" className="btn btn--secondary" disabled={out || inCart >= p.stock} onClick={() => onAdd(p)}>Add to cart</button>
                  <button type="button" className="btn btn--primary" disabled={out} onClick={() => onBuyNow(p)}>Buy now</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
