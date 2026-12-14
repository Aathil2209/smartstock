import { useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import PageHeader from "../components/PageHeader.jsx";
import ProductThumb from "../components/ProductThumb.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import StatCard from "../components/StatCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Pagination from "../components/Pagination.jsx";
import Segmented from "../components/Segmented.jsx";
import { Donut, HBarList } from "../components/Charts.jsx";
import { getAlertProducts, getMin, money, num, stockStatus } from "../utils/format.js";
import { sumBy } from "../utils/analytics.js";

const PAGE_SIZE = 10;

export default function Inventory({ products, loading, error, onRetry, onNavigate }) {
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const summary = useMemo(() => {
    const counts = { in: 0, low: 0, out: 0 };
    products.forEach((p) => {
      counts[stockStatus(p).key] += 1;
    });

    const byCategory = new Map();
    products.forEach((p) => {
      const key = p.category.trim();
      byCategory.set(key, (byCategory.get(key) || 0) + p.stock);
    });

    return {
      counts,
      units: sumBy(products, (p) => p.stock),
      costValue: sumBy(products, (p) => p.stock * p.purchasePrice),
      retailValue: sumBy(products, (p) => p.stock * p.sellingPrice),
      alertCount: getAlertProducts(products).length,
      categories: [...byCategory.entries()]
        .map(([key, value]) => ({ key, label: key, value, display: `${num(value)} units` }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6),
    };
  }, [products]);

  const filtered = useMemo(() => {
    const text = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesTab = tab === "all" || stockStatus(p).key === tab;
      const matchesText =
        !text || p.name.toLowerCase().includes(text) || p.category.toLowerCase().includes(text);
      return matchesTab && matchesText;
    });
  }, [products, tab, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const tabs = [
    { value: "all", label: `All (${products.length})` },
    { value: "in", label: `In stock (${summary.counts.in})` },
    { value: "low", label: `Low (${summary.counts.low})` },
    { value: "out", label: `Out (${summary.counts.out})` },
  ];

  if (loading) {
    return (
      <>
        <PageHeader title="Inventory" description="Live stock levels across your catalogue." />
        <div className="grid-4" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 150, borderRadius: 18 }} />
          ))}
        </div>
        <div className="skeleton" style={{ height: 320, borderRadius: 18, marginTop: 20 }} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Inventory" description="Live stock levels across your catalogue." />

      <ErrorBanner messages={[error]} onRetry={onRetry} />

      {summary.alertCount > 0 && (
        <div className="banner banner--warning" role="status">
          <Icon name="alert" size={20} />
          <div className="banner__text">
            <strong>
              {summary.alertCount} {summary.alertCount === 1 ? "product needs" : "products need"} attention
            </strong>
            <span>These items are low or out of stock. Restock them to avoid missed sales.</span>
          </div>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => setTab("low")}>
            Show low stock
          </button>
        </div>
      )}

      <section className="grid-4">
        <StatCard label="Units on hand" value={num(summary.units)} icon="layers" tone="indigo" hint={`${products.length} products`} />
        <StatCard label="Stock value (cost)" value={money(summary.costValue)} icon="dollar" tone="violet" hint="What you paid for it" />
        <StatCard label="Stock value (retail)" value={money(summary.retailValue)} icon="tag" tone="emerald" hint="At current selling prices" />
        <StatCard
          label="Needs attention"
          value={num(summary.alertCount)}
          icon="alert"
          tone="amber"
          hint={`${summary.counts.low} low, ${summary.counts.out} out`}
        />
      </section>

      <section className="grid-split grid-split--even">
        <div className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">Stock status</h2>
              <p className="card__sub">How your products are distributed</p>
            </div>
          </div>
          {products.length === 0 ? (
            <EmptyState illustration="boxes" compact title="No stock to show" text="Add products to see the breakdown." />
          ) : (
            <div className="health health--row">
              <Donut
                centerValue={num(products.length)}
                centerLabel="products"
                segments={[
                  { label: "In stock", value: summary.counts.in, color: "#10B981" },
                  { label: "Low stock", value: summary.counts.low, color: "#F59E0B" },
                  { label: "Out of stock", value: summary.counts.out, color: "#F04438" },
                ]}
              />
              <ul className="legend">
                <li>
                  <span className="legend__dot" style={{ background: "#10B981" }} />
                  In stock <strong>{summary.counts.in}</strong>
                </li>
                <li>
                  <span className="legend__dot" style={{ background: "#F59E0B" }} />
                  Low stock <strong>{summary.counts.low}</strong>
                </li>
                <li>
                  <span className="legend__dot" style={{ background: "#F04438" }} />
                  Out of stock <strong>{summary.counts.out}</strong>
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">Units by category</h2>
              <p className="card__sub">Where your stock is held</p>
            </div>
          </div>
          {summary.categories.length === 0 ? (
            <EmptyState illustration="boxes" compact title="No categories yet" text="Categories appear once you add products." />
          ) : (
            <HBarList items={summary.categories} />
          )}
        </div>
      </section>

      <div className="card card--flush">
        <div className="card__header card__header--pad">
          <div>
            <h2 className="card__title">Stock levels</h2>
            <p className="card__sub">{filtered.length} of {products.length} products</p>
          </div>
          <div className="card__tools">
            <Segmented options={tabs} value={tab} onChange={(v) => { setTab(v); setPage(1); }} label="Filter by status" />
            <div className="search search--sm">
              <Icon name="search" size={17} />
              <input
                type="search"
                className="input"
                placeholder="Search inventory"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                aria-label="Search inventory"
              />
            </div>
          </div>
        </div>

        {products.length === 0 ? (
          <EmptyState illustration="boxes" title="No products available" text="Add products first, then track their stock here." />
        ) : filtered.length === 0 ? (
          <EmptyState illustration="search" title="Nothing matches" text="Try another status or search term." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table table--stack">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Stock level</th>
                    <th className="num">Quantity</th>
                    <th className="num">Min level</th>
                    <th>Status</th>
                    <th className="num">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((p) => {
                    const s = stockStatus(p);
                    const min = getMin(p);
                    const level = Math.min(100, (p.stock / Math.max(min * 3, 1)) * 100);

                    return (
                      <tr key={p.id}>
                        <td data-label="Product">
                          <div className="cell-product">
                            <ProductThumb product={p} size={40} />
                            <span className="cell-product__name">{p.name}</span>
                          </div>
                        </td>
                        <td data-label="Category">
                          <span className="chip">{p.category}</span>
                        </td>
                        <td data-label="Stock level">
                          <div className="meter meter--wide" title={`${p.stock} units, minimum ${min}`}>
                            <span className={`meter__fill meter__fill--${s.tone}`} style={{ width: `${p.stock === 0 ? 0 : Math.max(level, 4)}%` }} />
                          </div>
                        </td>
                        <td data-label="Quantity" className="num strong">{p.stock}</td>
                        <td data-label="Min level" className="num">{min}</td>
                        <td data-label="Status"><StatusBadge status={s} /></td>
                        <td data-label="Action" className="num">
                          {s.key !== "in" ? (
                            <button type="button" className="btn btn--secondary btn--sm" onClick={() => onNavigate("products", { search: p.name })}>
                              Restock
                            </button>
                          ) : (
                            <span className="muted">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} noun="products" />
          </>
        )}
      </div>
    </>
  );
}
