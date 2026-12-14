import { useId } from "react";

export default function Logo({ size = 36 }) {
  const id = useId();

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4F46E5" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <path d="M16 7.5 24 12v8.5L16 25l-8-4.5V12l8-4.5Z" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.3 12.2 16 16.5l7.7-4.3M16 16.5V25" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
