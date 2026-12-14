import { useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import StatCard from "../components/StatCard.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import ProductThumb from "../components/ProductThumb.jsx";
import Avatar from "../components/Avatar.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Segmented from "../components/Segmented.jsx";
import { AreaChart, Donut } from "../components/Charts.jsx";
import { WarehouseHero } from "../components/Illustrations.jsx";
import {
  getAlertProducts,
  getMin,
  greeting,
  money,
  num,
  shortDate,
  stockStatus,
  timeAgo,
  todayString,
  parseDay,
} from "../utils/format.js";
import { lastDaysSeries, percentChange, sumBy, windowTotals } from "../utils/analytics.js";

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton" style={{ height: 168, borderRadius: 22, marginBottom: 20 }} />
      <div className="grid-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton" style={{ height: 150, borderRadius: 18 }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 360, borderRadius: 18, marginTop: 20 }} />
    </div>
  );
}

export default function Dashboard({ products, sales, loading, errors, onRetry, onNavigate }) {
  const [range, setRange] = useState("30");

  const alerts = useMemo(() => getAlertProducts(products), [products]);

  const stats = useMemo(() => {
    const totalStock = sumBy(products, (p) => p.stock);
    const stockValue = sumBy(products, (p) => p.stock * p.purchasePrice);
    const revenue = sumBy(sales, (s) => s.total);
    const month = todayString().slice(0, 7);
    const monthRevenue = sumBy(
      sales.filter((s) => s.date.startsWith(month)),
      (s) => s.total,
    );
    const last14 = lastDaysSeries(sales, 14);

    return {
      totalStock,
      stockValue,
      revenue,
      monthRevenue,
      categories: new Set(products.map((p) => p.category.trim().toLowerCase())).size,
      salesWeek: windowTotals(sales, 7),
      salesPrevWeek: windowTotals(sales, 7, 7),
      rev30: windowTotals(sales, 30),
      rev30Prev: windowTotals(sales, 30, 30),
      sparkRevenue: last14.map((d) => d.value),
      sparkCount: last14.map((d) => d.count),
    };
  }, [products, sales]);

  const chart = useMemo(() => {
    const days = Number(range);
    const series = lastDaysSeries(sales, days);
    const current = windowTotals(sales, days);
    const previous = windowTotals(sales, days, days);

    return {
      current,
      change: percentChange(current.revenue, previous.revenue),
      data: series.map((d) => ({
        key: d.key,
        label:
          days === 7
            ? d.date.toLocaleDateString(undefined, { weekday: "short" })
            : shortDate(d.key),
        title: parseDay(d.key).toLocaleDateString(undefined, {
          weekday: "short",
          day: "numeric",
          month: "short",
        }),
        value: d.value,
        sub: `${d.count} ${d.count === 1 ? "sale" : "sales"}`,
      })),
    };
  }, [sales, range]);

  const recentSales = useMemo(
    () =>
      [...sales]
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        .slice(0, 6),
    [sales],
  );

  if (loading) return <DashboardSkeleton />;

  const counts = { in: 0, low: 0, out: 0 };
  products.forEach((p) => {
    counts[stockStatus(p).key] += 1;
  });

  return (
    <>
      <ErrorBanner messages={errors} onRetry={onRetry} />

      <section className="hero">
        <div className="hero__copy">
          <h1 className="hero__title">{greeting()}</h1>
          <p className="hero__text">
            {products.length === 0
              ? "Your catalogue is empty. Add your first product to start tracking stock and sales."
              : alerts.length === 0
                ? `All ${num(products.length)} products are well stocked. ${num(stats.salesWeek.count)} ${stats.salesWeek.count === 1 ? "sale" : "sales"} in the last 7 days.`
                : `${num(alerts.length)} of ${num(products.length)} products ${alerts.length === 1 ? "needs" : "need"} restocking. ${num(stats.salesWeek.count)} ${stats.salesWeek.count === 1 ? "sale" : "sales"} in the last 7 days.`}
          </p>
          <div className="hero__actions">
            <button type="button" className="btn btn--light" onClick={() => onNavigate("sales")}>
              <Icon name="cart" size={17} />
              New sale
            </button>
            <button type="button" className="btn btn--outline-light" onClick={() => onNavigate("products", { openAdd: true })}>
              <Icon name="plus" size={17} />
              Add product
            </button>
          </div>
        </div>
        <WarehouseHero className="hero__art" />
      </section>

      <section className="grid-4">
        <StatCard
          label="Total products"
          value={num(products.length)}
          icon="package"
          tone="indigo"
          hint={`${stats.categories} ${stats.categories === 1 ? "category" : "categories"}`}
        />
        <StatCard
          label="Total sales"
          value={num(sales.length)}
          icon="cart"
          tone="violet"
          hint={`${num(stats.salesWeek.count)} in the last 7 days`}
          trend={percentChange(stats.salesWeek.count, stats.salesPrevWeek.count)}
          spark={stats.sparkCount}
        />
        <StatCard
          label="Available stock"
          value={num(stats.totalStock)}
          icon="warehouse"
          tone="emerald"
          hint={`${money(stats.stockValue)} at cost`}
        />
        <StatCard
          label="Total revenue"
          value={money(stats.revenue)}
          icon="dollar"
          tone="amber"
          hint={`${money(stats.monthRevenue)} this month`}
          trend={percentChange(stats.rev30.revenue, stats.rev30Prev.revenue)}
          spark={stats.sparkRevenue}
        />
      </section>

      <section className="grid-split">
        <div className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">Sales analytics</h2>
              <p className="card__sub">Revenue over the last {range} days</p>
            </div>
            <Segmented options={RANGES} value={range} onChange={setRange} label="Chart range" />
          </div>

          {sales.length === 0 ? (
            <EmptyState
              illustration="sales"
              compact
              title="No sales to chart yet"
              text="Record your first sale and revenue analytics will appear here."
              action={
                <button type="button" className="btn btn--primary" onClick={() => onNavigate("sales")}>
                  <Icon name="plus" size={17} />
                  New sale
                </button>
              }
            />
          ) : (
            <>
              <div className="chart-summary">
                <strong className="chart-summary__value">{money(chart.current.revenue)}</strong>
                {chart.change !== null && (
                  <span className={chart.change >= 0 ? "trend trend--up" : "trend trend--down"}>
                    <Icon name={chart.change >= 0 ? "trend-up" : "trend-down"} size={13} stroke={2.2} />
                    {Math.abs(chart.change).toFixed(1)}%
                  </span>
                )}
                <span className="chart-summary__note">
                  from {num(chart.current.count)} {chart.current.count === 1 ? "sale" : "sales"}
                  {chart.change !== null ? ", vs. previous period" : ""}
                </span>
              </div>
              <AreaChart key={range} data={chart.data} height={270} />
            </>
          )}
        </div>

        <div className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">Stock health</h2>
              <p className="card__sub">Products by availability</p>
            </div>
          </div>

          {products.length === 0 ? (
            <EmptyState illustration="boxes" compact title="No products yet" text="Add products to see stock health." />
          ) : (
            <div className="health">
              <Donut
                centerValue={num(products.length)}
                centerLabel="products"
                segments={[
                  { label: "In stock", value: counts.in, color: "#10B981" },
                  { label: "Low stock", value: counts.low, color: "#F59E0B" },
                  { label: "Out of stock", value: counts.out, color: "#F04438" },
                ]}
              />
              <ul className="legend">
                <li>
                  <span className="legend__dot" style={{ background: "#10B981" }} />
                  In stock
                  <strong>{counts.in}</strong>
                </li>
                <li>
                  <span className="legend__dot" style={{ background: "#F59E0B" }} />
                  Low stock
                  <strong>{counts.low}</strong>
                </li>
                <li>
                  <span className="legend__dot" style={{ background: "#F04438" }} />
                  Out of stock
                  <strong>{counts.out}</strong>
                </li>
              </ul>
              <button type="button" className="btn btn--secondary btn--block" onClick={() => onNavigate("inventory")}>
                Open inventory
                <Icon name="arrow-right" size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">
                Low stock alerts
                {alerts.length > 0 && <span className="pill pill--danger">{alerts.length}</span>}
              </h2>
              <p className="card__sub">Products at or below their minimum level</p>
            </div>
            {alerts.length > 0 && (
              <button type="button" className="link-btn" onClick={() => onNavigate("inventory")}>
                View all
              </button>
            )}
          </div>

          {alerts.length === 0 ? (
            <EmptyState illustration="good" compact title="Everything is well stocked" text="You will see alerts here when a product runs low." />
          ) : (
            <ul className="list">
              {alerts.slice(0, 5).map((product) => {
                const status = stockStatus(product);
                const min = getMin(product);
                const level = Math.min(100, Math.round((product.stock / Math.max(min, 1)) * 100));

                return (
                  <li key={product.id} className="list__row">
                    <ProductThumb product={product} size={42} />
                    <div className="list__main">
                      <span className="list__title">{product.name}</span>
                      <div className="meter" aria-hidden="true">
                        <span className={`meter__fill meter__fill--${status.tone}`} style={{ width: `${Math.max(level, 4)}%` }} />
                      </div>
                      <span className="list__sub">
                        {product.stock} left, minimum {min}
                      </span>
                    </div>
                    <div className="list__end">
                      <StatusBadge status={status} />
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => onNavigate("products", { search: product.name })}
                      >
                        Restock
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="card__header">
            <div>
              <h2 className="card__title">Recent sales</h2>
              <p className="card__sub">Latest activity from your store</p>
            </div>
            {sales.length > 0 && (
              <button type="button" className="link-btn" onClick={() => onNavigate("sales")}>
                View all
              </button>
            )}
          </div>

          {recentSales.length === 0 ? (
            <EmptyState illustration="sales" compact title="No sales yet" text="New sales will show up here as they happen." />
          ) : (
            <ul className="list">
              {recentSales.map((sale) => (
                <li key={sale.id} className="list__row">
                  <Avatar name={sale.customer} size={42} />
                  <div className="list__main">
                    <span className="list__title">{sale.customer}</span>
                    <span className="list__sub">
                      {sale.quantity} x {sale.productName}
                    </span>
                  </div>
                  <div className="list__end list__end--right">
                    <strong className="list__amount">{money(sale.total)}</strong>
                    <span className="list__sub">{timeAgo(sale.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
