import { stockStatus } from "../utils/format.js";

export default function StatusBadge({ product, status }) {
  const s = status || stockStatus(product);

  return (
    <span className={`badge badge--${s.tone}`}>
      <span className="badge__dot" />
      {s.label}
    </span>
  );
}
