import { useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import Logo from "../components/Logo.jsx";
import PageHeader from "../components/PageHeader.jsx";
import StatCard from "../components/StatCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Segmented from "../components/Segmented.jsx";
import Avatar from "../components/Avatar.jsx";
import ProductThumb from "../components/ProductThumb.jsx";
import { BarChart, HBarList } from "../components/Charts.jsx";
import {
  dateToString,
  longDate,
  money,
  num,
  shortId,
  timeOfDay,
  todayString,
} from "../utils/format.js";
import { rangeSeries, sumBy, topBy } from "../utils/analytics.js";

const FILTERS = ["Today", "This Week", "This Month", "All Time", "Custom"];

// Same ranges as the original Reports page.
function getDateRange(filter) {
  const now = new Date();

  if (filter === "Today") {
    const today = dateToString(now);
    return { start: today, end: today };
  }

  if (filter === "This Week") {
    const sinceMonday = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - sinceMonday);
    const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - sinceMonday + 6);
    return { start: dateToString(monday), end: dateToString(sunday) };
  }

  if (filter === "This Month") {
    const start = dateToString(now).slice(0, 7) + "-01";
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return { start, end: dateToString(new Date(now.getFullYear(), now.getMonth(), lastDay)) };
  }

  return null;
}

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export default function Reports({ products, sales, loading, errors, onRetry }) {
  const [filter, setFilter] = useState("All Time");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");

  const range = useMemo(
    () => (filter === "Custom" ? { start: from || "0000-01-01", end: to || "9999-12-31" } : getDateRange(filter)),
    [filter, from, to],
  );

  const filteredSales = useMemo(() => {
    const text = search.trim().toLowerCase();
    return sales
      .filter((s) => {
        const dateOk = !range || (s.date >= range.start && s.date <= range.end);
        const textOk =
          !text || s.customer.toLowerCase().includes(text) || s.productName.toLowerCase().includes(text);
        return dateOk && textOk;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || String(b.createdAt).localeCompare(String(a.createdAt)));
  }, [sales, range, search]);

  const totals = useMemo(() => {
    const revenue = sumBy(filteredSales, (s) => s.total);
    return {
      revenue,
      items: sumBy(filteredSales, (s) => s.quantity),
      average: filteredSales.length ? revenue / filteredSales.length : 0,
    };
  }, [filteredSales]);

  const series = useMemo(() => {
    if (filteredSales.length === 0) return [];
    const dates = filteredSales.map((s) => s.date);
    const first = dates[dates.length - 1];
    const last = dates[0];
    const start = range ? (range.start > first ? range.start : first) : first;
    const end = range ? (range.end < todayString() && range.end > last ? range.end : last) : last;
    return rangeSeries(filteredSales, start, end).map((d) => ({
      ...d,
      sub: `${d.count} ${d.count === 1 ? "sale" : "sales"}`,
    }));
  }, [filteredSales, range]);

  const topProducts = useMemo(() => {
    const byName = new Map(products.map((p) => [p.name, p]));
    return topBy(filteredSales, (s) => s.productName)
      .slice(0, 5)
      .map((entry) => ({
        key: entry.key,
        label: entry.key,
        sub: `${num(entry.units)} units`,
        value: entry.value,
        display: money(entry.value),
        leading: byName.has(entry.key) ? (
          <ProductThumb product={byName.get(entry.key)} size={30} />
        ) : (
          <ProductThumb product={{ name: entry.key, category: "" }} size={30} />
        ),
      }));
  }, [filteredSales, products]);

  const topCustomers = useMemo(
    () =>
      topBy(filteredSales, (s) => s.customer)
        .slice(0, 5)
        .map((entry) => ({
          key: entry.key,
          label: entry.key,
          sub: `${entry.count} ${entry.count === 1 ? "order" : "orders"}`,
          value: entry.value,
          display: money(entry.value),
          leading: <Avatar name={entry.key} size={30} />,
        })),
    [filteredSales],
  );

  const periodLabel =
    filter === "Custom"
      ? `${from ? longDate(from) : "Beginning"} to ${to ? longDate(to) : "Today"}`
      : filter;

  function exportCsv() {
    const header = ["Sale ID", "Customer", "Product", "Quantity", "Unit price", "Total", "Date"];
    const rows = filteredSales.map((s) =>
      [shortId(s.id), s.customer, s.productName, s.quantity, s.price, s.total, s.date].map(csvCell).join(","),
    );
    const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartstock-sales-${todayString()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Revenue, sales analytics and a full history for any period."
        actions={
          <>
            <button type="button" className="btn btn--secondary" onClick={exportCsv} disabled={filteredSales.length === 0}>
              <Icon name="download" size={17} />
              Export CSV
            </button>
            <button type="button" className="btn btn--primary" onClick={() => window.print()}>
              <Icon name="printer" size={17} />
              Print report
            </button>
          </>
        }
      />

      {/* Shown only when printing */}
      <div className="print-only print-head">
        <div className="print-head__brand">
          <Logo size={34} />
          <div>
            <h2>SmartStock sales report</h2>
            <p>Period: {periodLabel}</p>
          </div>
        </div>
        <p>Printed on {new Date().toLocaleString()}</p>
      </div>

      <ErrorBanner messages={errors} onRetry={onRetry} />

      <div className="card report-controls no-print">
        <Segmented options={FILTERS} value={filter} onChange={setFilter} label="Date range" />

        {filter === "Custom" && (
          <div className="date-range">
            <label>
              <span>From</span>
              <input type="date" className="input" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              <span>To</span>
              <input type="date" className="input" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
        )}

        <div className="search search--sm report-controls__search">
          <Icon name="search" size={17} />
          <input
            type="search"
            className="input"
            placeholder="Search customer or product"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search report"
          />
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 420, borderRadius: 18 }} aria-busy="true" />
      ) : (
        <>
          <section className="grid-5">
            <StatCard label="Total sales" value={num(filteredSales.length)} icon="cart" tone="violet" hint={periodLabel} />
            <StatCard label="Total revenue" value={money(totals.revenue)} icon="dollar" tone="amber" hint="Before costs" />
            <StatCard label="Items sold" value={num(totals.items)} icon="layers" tone="emerald" hint="Units across all sales" />
            <StatCard label="Avg. order value" value={money(totals.average)} icon="tag" tone="indigo" hint="Revenue per sale" />
            <StatCard label="Total products" value={num(products.length)} icon="package" tone="indigo" hint="In your catalogue" />
          </section>

          <div className="card avoid-break">
            <div className="card__header">
              <div>
                <h2 className="card__title">Sales by date</h2>
                <p className="card__sub">Revenue per {series.length > 0 && series[0].key.length === 7 ? "month" : "day"}</p>
              </div>
            </div>
            {series.length === 0 ? (
              <EmptyState illustration="sales" compact title="No sales for this selection" text="Pick a different date range or clear the search." />
            ) : (
              <BarChart key={`${filter}-${from}-${to}-${series.length}`} data={series} height={290} />
            )}
          </div>

          <section className="grid-2 section-gap avoid-break">
            <div className="card">
              <div className="card__header">
                <div>
                  <h2 className="card__title">Top products</h2>
                  <p className="card__sub">Ranked by revenue</p>
                </div>
              </div>
              {topProducts.length === 0 ? (
                <EmptyState illustration="boxes" compact title="No product data" text="Sales will rank your best sellers here." />
              ) : (
                <HBarList items={topProducts} />
              )}
            </div>

            <div className="card">
              <div className="card__header">
                <div>
                  <h2 className="card__title">Top customers</h2>
                  <p className="card__sub">Ranked by spend</p>
                </div>
              </div>
              {topCustomers.length === 0 ? (
                <EmptyState illustration="sales" compact title="No customer data" text="Your best customers will appear here." />
              ) : (
                <HBarList items={topCustomers} />
              )}
            </div>
          </section>

          <div className="card card--flush">
            <div className="card__header card__header--pad">
              <div>
                <h2 className="card__title">Sales history</h2>
                <p className="card__sub">{filteredSales.length} {filteredSales.length === 1 ? "sale" : "sales"} in this period</p>
              </div>
            </div>

            {filteredSales.length === 0 ? (
              <EmptyState illustration="search" compact title="No sales found" text="Nothing matches this selection." />
            ) : (
              <div className="table-wrap table-wrap--scroll">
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
                    {filteredSales.map((s) => (
                      <tr key={s.id}>
                        <td data-label="Sale"><span className="mono">#{shortId(s.id)}</span></td>
                        <td data-label="Customer">{s.customer}</td>
                        <td data-label="Product">{s.productName}</td>
                        <td data-label="Qty" className="num">{s.quantity}</td>
                        <td data-label="Total" className="num strong">{money(s.total)}</td>
                        <td data-label="Date">{longDate(s.date)} <span className="muted">{timeOfDay(s.createdAt)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
