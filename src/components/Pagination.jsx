import Icon from "./Icon.jsx";

export default function Pagination({ page, pageSize, total, onChange, noun = "items" }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="pagination no-print">
      <span className="pagination__info">
        Showing {from}-{to} of {total} {noun}
      </span>
      <div className="pagination__controls">
        <button
          type="button"
          className="btn btn--secondary btn--icon btn--sm"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <Icon name="chevron-left" size={16} />
        </button>
        <span className="pagination__page">
          {page} / {pages}
        </span>
        <button
          type="button"
          className="btn btn--secondary btn--icon btn--sm"
          onClick={() => onChange(page + 1)}
          disabled={page >= pages}
          aria-label="Next page"
        >
          <Icon name="chevron-right" size={16} />
        </button>
      </div>
    </div>
  );
}
