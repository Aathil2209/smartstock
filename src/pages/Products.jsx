import { useMemo, useState } from "react";
import Icon from "../components/Icon.jsx";
import PageHeader from "../components/PageHeader.jsx";
import ProductThumb from "../components/ProductThumb.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorBanner from "../components/ErrorBanner.jsx";
import Pagination from "../components/Pagination.jsx";
import ProductFormModal from "../components/ProductFormModal.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { useToast } from "../context/toast.js";
import { getMin, marginPercent, money, shortId, stockStatus } from "../utils/format.js";

const PAGE_SIZE = 12;

const SORTS = {
  newest: { label: "Newest first", fn: () => 0 },
  name: { label: "Name (A-Z)", fn: (a, b) => a.name.localeCompare(b.name) },
  stockLow: { label: "Stock (low to high)", fn: (a, b) => a.stock - b.stock },
  stockHigh: { label: "Stock (high to low)", fn: (a, b) => b.stock - a.stock },
  priceHigh: { label: "Price (high to low)", fn: (a, b) => b.sellingPrice - a.sellingPrice },
};

function TableSkeleton() {
  return (
    <div className="card" aria-busy="true" aria-label="Loading products">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="skeleton-row">
          <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 11 }} />
          <div className="skeleton" style={{ height: 14, flex: 1, maxWidth: 260 }} />
          <div className="skeleton" style={{ height: 14, width: 90 }} />
          <div className="skeleton" style={{ height: 14, width: 70 }} />
        </div>
      ))}
    </div>
  );
}

export default function Products({
  products,
  loading,
  error,
  onRetry,
  onAdd,
  onUpdate,
  onDelete,
  initialSearch,
  openAdd,
}) {
  const toast = useToast();
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [formState, setFormState] = useState(openAdd ? { product: null } : null);
  const [deleting, setDeleting] = useState(null);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category.trim()))].sort((a, b) => a.localeCompare(b)),
    [products],
  );

  const filtered = useMemo(() => {
    const text = search.trim().toLowerCase();

    return products
      .filter((p) => {
        const matchesText =
          !text || p.name.toLowerCase().includes(text) || p.category.toLowerCase().includes(text);
        const matchesCategory = category === "all" || p.category.trim() === category;
        const matchesStatus = status === "all" || stockStatus(p).key === status;
        return matchesText && matchesCategory && matchesStatus;
      })
      .sort(SORTS[sort].fn);
  }, [products, search, category, status, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasFilters = search || category !== "all" || status !== "all";

  function resetFilters() {
    setSearch("");
    setCategory("all");
    setStatus("all");
    setPage(1);
  }

  async function handleSave(productData) {
    if (formState.product) {
      await onUpdate(formState.product.id, productData);
      toast.push(`${productData.name} was updated.`, { title: "Product updated" });
    } else {
      await onAdd(productData);
      toast.push(`${productData.name} was added to your catalogue.`, { title: "Product added" });
    }
    setFormState(null);
  }

  async function handleDelete() {
    await onDelete(deleting.id);
    toast.push(`${deleting.name} was removed.`, { title: "Product deleted" });
    setDeleting(null);
  }

  return (
    <>
      <PageHeader
        title="Products"
        description="Manage your catalogue, pricing and stock levels."
        actions={
          <button type="button" className="btn btn--primary" onClick={() => setFormState({ product: null })}>
            <Icon name="plus" size={18} />
            Add product
          </button>
        }
      />

      <ErrorBanner messages={[error]} onRetry={onRetry} />

      <div className="filters">
        <div className="search">
          <Icon name="search" size={18} />
          <input
            type="search"
            className="input"
            placeholder="Search by name or category"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search products"
          />
        </div>

        <select
          className="select"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by stock status"
        >
          <option value="all">All stock levels</option>
          <option value="in">In stock</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>

        <select
          className="select"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          aria-label="Sort products"
        >
          {Object.entries(SORTS).map(([key, s]) => (
            <option key={key} value={key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : products.length === 0 ? (
        <div className="card">
          <EmptyState
            illustration="boxes"
            title="Your catalogue is empty"
            text="Add your first product to start tracking prices, stock and sales."
            action={
              <button type="button" className="btn btn--primary" onClick={() => setFormState({ product: null })}>
                <Icon name="plus" size={18} />
                Add your first product
              </button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            illustration="search"
            title="No products match your filters"
            text="Try a different search term or clear the filters."
            action={
              hasFilters && (
                <button type="button" className="btn btn--secondary" onClick={resetFilters}>
                  Clear filters
                </button>
              )
            }
          />
        </div>
      ) : (
        <div>
          <div className="pgrid">
            {visible.map((p) => {
              const margin = marginPercent(p);
              return (
                <article key={p.id} className="pcard">
                  <div className="pcard__media">
                    <ProductThumb product={p} size={180} />
                    <StatusBadge status={stockStatus(p)} />
                  </div>
                  <div className="pcard__body">
                    <h3>{p.name}</h3>
                    <span className="chip">{p.category}</span>
                    <div className="pcard__price">
                      <strong>{money(p.sellingPrice)}</strong>
                      <span className={margin >= 0 ? "margin margin--up" : "margin margin--down"}>{margin.toFixed(0)}% margin</span>
                    </div>
                    <p>Purchase {money(p.purchasePrice)}</p>
                    <p>Stock {p.stock} (min {getMin(p)}), ID {shortId(p.id)}</p>
                  </div>
                  <div className="pcard__actions">
                    <button type="button" className="btn btn--secondary" onClick={() => setFormState({ product: p })}>
                      <Icon name="edit" size={16} />
                      Edit
                    </button>
                    <button type="button" className="btn btn--ghost btn--danger-ghost" onClick={() => setDeleting(p)}>
                      <Icon name="trash" size={16} />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} noun="products" />
        </div>
      )}

      {formState && (
        <ProductFormModal
          product={formState.product}
          categories={categories}
          onSave={handleSave}
          onClose={() => setFormState(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete product?"
          message={`"${deleting.name}" will be permanently removed from your catalogue. Past sales of this product stay in your history.`}
          confirmLabel="Delete product"
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
