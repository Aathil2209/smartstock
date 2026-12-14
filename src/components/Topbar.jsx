import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import ProductThumb from "./ProductThumb.jsx";
import StatusBadge from "./StatusBadge.jsx";

export default function Topbar({ onMenu, alerts, onRefresh, refreshing, onNavigate, user, onLogout, theme, onToggleTheme }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function onPointerDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <header className="topbar no-print">
      <button type="button" className="btn btn--secondary btn--icon topbar__menu" onClick={onMenu} aria-label="Open menu">
        <Icon name="menu" size={20} />
      </button>

      <p className="topbar__date">
        <Icon name="calendar" size={16} />
        {today}
      </p>

      <div className="topbar__actions">
        <button type="button" className="btn btn--secondary theme-toggle" onClick={onToggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
          <span aria-hidden="true">{theme === "dark" ? "☀" : "◐"}</span>
          <span className="theme-toggle__label">{theme === "dark" ? "Light" : "Dark"}</span>
        </button>
        <span className="topbar-user" title={user?.email}>{user?.name || 'Account'}</span>
        <button type="button" className="btn btn--secondary topbar-logout" onClick={onLogout}>Sign out</button>
        <button
          type="button"
          className="btn btn--secondary btn--icon"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh data"
          title="Refresh data"
        >
          <Icon name="refresh" size={18} className={refreshing ? "is-spinning" : ""} />
        </button>

        <div className="popover-wrap" ref={wrapRef}>
          <button
            type="button"
            className="btn btn--secondary btn--icon bell"
            onClick={() => setOpen((value) => !value)}
            aria-label={`Notifications, ${alerts.length} stock alerts`}
            aria-expanded={open}
          >
            <Icon name="bell" size={18} />
            {alerts.length > 0 && <span className="bell__badge">{alerts.length > 9 ? "9+" : alerts.length}</span>}
          </button>

          {open && (
            <div className="popover" role="dialog" aria-label="Stock alerts">
              <div className="popover__head">
                <strong>Stock alerts</strong>
                <span className="pill pill--danger">{alerts.length}</span>
              </div>

              {alerts.length === 0 ? (
                <p className="popover__empty">Every product is above its minimum level.</p>
              ) : (
                <ul className="popover__list">
                  {alerts.slice(0, 5).map((product) => (
                    <li key={product.id}>
                      <ProductThumb product={product} size={34} />
                      <div className="popover__item">
                        <span className="popover__name">{product.name}</span>
                        <span className="popover__meta">{product.stock} left</span>
                      </div>
                      <StatusBadge product={product} />
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                className="popover__foot"
                onClick={() => {
                  setOpen(false);
                  onNavigate("inventory");
                }}
              >
                View inventory
                <Icon name="arrow-right" size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
