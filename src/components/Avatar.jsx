import { avatarColors } from "../utils/thumb.js";
import { initials } from "../utils/format.js";

export default function Avatar({ name, size = 36 }) {
  const [background, color] = avatarColors(name);

  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background,
        color,
        fontSize: Math.round(size * 0.36),
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
