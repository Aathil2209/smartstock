import Icon from "./Icon.jsx";
import { thumbFor } from "../utils/thumb.js";

export default function ProductThumb({ product, size = 40 }) {
  const { from, to, glyph } = thumbFor(product);

  if (product.image) {
    return <img className="thumb thumb--photo" src={product.image} alt="" style={{ width: size, height: size, borderRadius: Math.round(size * 0.2) }} />;
  }

  return (
    <span
      className="thumb"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: `linear-gradient(145deg, ${from}, ${to})`,
      }}
      aria-hidden="true"
    >
      <Icon name={glyph} size={Math.round(size * 0.5)} stroke={1.8} />
    </span>
  );
}
