import Illustration from "./Illustrations.jsx";

export default function EmptyState({ illustration = "boxes", title, text, action, compact = false }) {
  return (
    <div className={compact ? "empty empty--compact" : "empty"}>
      <Illustration name={illustration} className="empty__art" />
      <h3 className="empty__title">{title}</h3>
      {text && <p className="empty__text">{text}</p>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  );
}
