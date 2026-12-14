import Icon from "./Icon.jsx";
import Logo from "./Logo.jsx";
import { NAV } from "../config/nav.js";
import { timeOfDay } from "../utils/format.js";

export default function Sidebar({ page, onNavigate, open, onClose, alertCount, connected, lastSynced }) {
  return (
    <>
      <div className={open ? "scrim is-visible" : "scrim"} onClick={onClose} aria-hidden="true" />

      <aside className={open ? "sidebar is-open" : "sidebar"} aria-label="Main navigation">
        <div className="sidebar__brand">
          <Logo size={38} />
          <div>
            <p className="sidebar__name">SmartStock</p>
            <p className="sidebar__tag">Inventory & sales</p>
          </div>
          <button type="button" className="sidebar__close" onClick={onClose} aria-label="Close menu">
            <Icon name="x" size={18} />
          </button>
        </div>

        <nav className="sidebar__nav">
          <p className="sidebar__section">Workspace</p>
          {NAV.map((item) => (
            <a
              key={item.id}
              href={`#/${item.id}`}
              className={page === item.id ? "nav-item is-active" : "nav-item"}
              aria-current={page === item.id ? "page" : undefined}
              onClick={(event) => {
                event.preventDefault();
                onNavigate(item.id);
              }}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.id === "inventory" && alertCount > 0 && (
                <span className="nav-item__count" title={`${alertCount} products need attention`}>
                  {alertCount}
                </span>
              )}
            </a>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="sync">
            <span className={connected ? "sync__dot is-on" : "sync__dot"} />
            <div>
              <p className="sync__title">{connected ? "Database connected" : "Server unreachable"}</p>
              <p className="sync__sub">
                {connected && lastSynced ? `Synced at ${timeOfDay(lastSynced)}` : "Check the backend server"}
              </p>
            </div>
            <Icon name="database" size={18} className="sync__icon" />
          </div>
        </div>
      </aside>
    </>
  );
}
