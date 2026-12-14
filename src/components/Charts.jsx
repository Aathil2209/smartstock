import { useEffect, useId, useRef, useState } from "react";
import { compactMoney, money } from "../utils/format.js";

// ---------- helpers ----------

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

function niceScale(max, ticks = 4) {
  if (max <= 0) return { max: ticks, step: 1 };
  const raw = max / ticks;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const normalized = raw / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = factor * magnitude;
  return { max: step * ticks, step };
}

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// Smooth monotone curve through points (never overshoots below the data).
function monotonePath(points) {
  const n = points.length;
  if (n === 0) return "";
  if (n === 1) return `M${points[0][0]},${points[0][1]}`;

  const dx = [];
  const slope = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1][0] - points[i][0];
    slope[i] = (points[i + 1][1] - points[i][1]) / dx[i];
  }

  const tangent = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  }
  tangent[n - 1] = slope[n - 2];

  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0;
      tangent[i + 1] = 0;
      continue;
    }
    const a = tangent[i] / slope[i];
    const b = tangent[i + 1] / slope[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      tangent[i] = k * a * slope[i];
      tangent[i + 1] = k * b * slope[i];
    }
  }

  let path = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    path +=
      ` C${points[i][0] + h},${points[i][1] + tangent[i] * h}` +
      ` ${points[i + 1][0] - h},${points[i + 1][1] - tangent[i + 1] * h}` +
      ` ${points[i + 1][0]},${points[i + 1][1]}`;
  }
  return path;
}

function topRounded(x, y, w, h, r) {
  const radius = Math.min(r, h, w / 2);
  return `M${x},${y + h} V${y + radius} Q${x},${y} ${x + radius},${y} H${x + w - radius} Q${x + w},${y} ${x + w},${y + radius} V${y + h} Z`;
}

const MARGIN = { top: 14, right: 14, bottom: 28, left: 48 };

function Tooltip({ left, top, title, value, sub }) {
  return (
    <div className="chart-tip" style={{ left, top }}>
      <span className="chart-tip__title">{title}</span>
      <strong className="chart-tip__value">{value}</strong>
      {sub && <span className="chart-tip__sub">{sub}</span>}
    </div>
  );
}

function YAxis({ ticks, y, width, format }) {
  return ticks.map((tick) => (
    <g key={tick}>
      <line
        x1={MARGIN.left}
        x2={width - MARGIN.right}
        y1={y(tick)}
        y2={y(tick)}
        className="chart-grid"
      />
      <text x={MARGIN.left - 10} y={y(tick) + 4} textAnchor="end" className="chart-axis">
        {format(tick)}
      </text>
    </g>
  ));
}

// ---------- Area chart ----------

// data: [{ label, title, value, sub }]
export function AreaChart({ data, height = 280, format = compactMoney, tooltipFormat = money }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const gradientId = useId();

  const n = data.length;
  const innerW = width - MARGIN.left - MARGIN.right;
  const innerH = height - MARGIN.top - MARGIN.bottom;
  const { max: yMax, step } = niceScale(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);

  const x = (i) => (n === 1 ? MARGIN.left + innerW / 2 : MARGIN.left + (i / (n - 1)) * innerW);
  const y = (v) => MARGIN.top + innerH - (v / yMax) * innerH;

  const points = data.map((d, i) => [x(i), y(d.value)]);
  const line = monotonePath(points);
  const baseline = MARGIN.top + innerH;
  const area = n > 1 ? `${line} L${x(n - 1)},${baseline} L${x(0)},${baseline} Z` : "";

  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(innerW / 64))));

  function handleMove(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const index = n === 1 ? 0 : Math.round(((px - MARGIN.left) / innerW) * (n - 1));
    setHover(clamp(index, 0, n - 1));
  }

  const active = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="chart" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Revenue over time">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366F1" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
            </linearGradient>
          </defs>

          <YAxis ticks={ticks} y={y} width={width} format={format} />

          {area && <path d={area} fill={`url(#${gradientId})`} className="chart-area" />}
          {n > 1 ? (
            <path d={line} pathLength="1" className="chart-line" />
          ) : (
            <circle cx={x(0)} cy={y(data[0].value)} r="4" fill="#4F46E5" />
          )}

          {data.map((d, i) =>
            i % labelEvery === 0 ? (
              <text key={d.label + i} x={x(i)} y={height - 8} textAnchor="middle" className="chart-axis">
                {d.label}
              </text>
            ) : null,
          )}

          {active && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={MARGIN.top} y2={baseline} className="chart-cursor" />
              <circle cx={x(hover)} cy={y(active.value)} r="5.5" className="chart-dot" />
            </g>
          )}

          <rect
            x={MARGIN.left}
            y={0}
            width={Math.max(0, innerW)}
            height={height}
            fill="transparent"
            onPointerMove={handleMove}
            onPointerDown={handleMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
      )}

      {active && width > 0 && (
        <Tooltip
          left={clamp(x(hover), 74, width - 74)}
          top={Math.max(8, y(active.value) - 14)}
          title={active.title || active.label}
          value={tooltipFormat(active.value)}
          sub={active.sub}
        />
      )}
    </div>
  );
}

// ---------- Bar chart ----------

export function BarChart({ data, height = 280, format = compactMoney, tooltipFormat = money }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const gradientId = useId();

  const n = data.length;
  const innerW = width - MARGIN.left - MARGIN.right;
  const innerH = height - MARGIN.top - MARGIN.bottom;
  const { max: yMax, step } = niceScale(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  const slot = innerW / Math.max(1, n);
  const barWidth = clamp(slot * 0.62, 4, 52);

  const y = (v) => MARGIN.top + innerH - (v / yMax) * innerH;
  const cx = (i) => MARGIN.left + slot * (i + 0.5);
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(innerW / 60))));
  const active = hover !== null ? data[hover] : null;

  return (
    <div ref={ref} className="chart" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label="Revenue by date">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#4F46E5" />
            </linearGradient>
          </defs>

          <YAxis ticks={ticks} y={y} width={width} format={format} />

          {data.map((d, i) => {
            const barHeight = (d.value / yMax) * innerH;
            return (
              <g key={d.key || d.label + i}>
                {d.value > 0 && (
                  <path
                    d={topRounded(cx(i) - barWidth / 2, y(d.value), barWidth, Math.max(barHeight, 2), 6)}
                    fill={`url(#${gradientId})`}
                    opacity={hover === null || hover === i ? 1 : 0.45}
                    className="chart-bar"
                    style={{ animationDelay: `${Math.min(i * 18, 360)}ms` }}
                  />
                )}
                {i % labelEvery === 0 && (
                  <text x={cx(i)} y={height - 8} textAnchor="middle" className="chart-axis">
                    {d.label}
                  </text>
                )}
                <rect
                  x={MARGIN.left + slot * i}
                  y={0}
                  width={slot}
                  height={height}
                  fill="transparent"
                  onPointerEnter={() => setHover(i)}
                  onPointerMove={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                />
              </g>
            );
          })}
        </svg>
      )}

      {active && width > 0 && (
        <Tooltip
          left={clamp(cx(hover), 74, width - 74)}
          top={Math.max(8, y(active.value) - 14)}
          title={active.title || active.label}
          value={tooltipFormat(active.value)}
          sub={active.sub}
        />
      )}
    </div>
  );
}

// ---------- Donut ----------

// segments: [{ label, value, color }]
export function Donut({ segments, size = 176, thickness = 18, centerValue, centerLabel }) {
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const visible = segments.filter((s) => s.value > 0);
  const gap = visible.length > 1 ? 4 : 0;
  let offset = 0;

  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Stock status breakdown">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" className="donut__track" strokeWidth={thickness} />
        {total > 0 &&
          visible.map((segment) => {
            const length = (segment.value / total) * circumference;
            const dash = Math.max(length - gap, 0.5);
            const element = (
              <circle
                key={segment.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth={thickness}
                strokeLinecap="round"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset - gap / 2}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                className="donut__segment"
              />
            );
            offset += length;
            return element;
          })}
      </svg>
      <div className="donut__center">
        <strong>{centerValue}</strong>
        <span>{centerLabel}</span>
      </div>
    </div>
  );
}

// ---------- Horizontal bars ----------

// items: [{ key, label, sub, value, display, leading }]
export function HBarList({ items }) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <ul className="hbars">
      {items.map((item) => (
        <li key={item.key} className="hbars__row">
          <div className="hbars__head">
            <span className="hbars__label">
              {item.leading}
              <span className="hbars__name">
                {item.label}
                {item.sub && <small>{item.sub}</small>}
              </span>
            </span>
            <strong className="hbars__value">{item.display}</strong>
          </div>
          <div className="hbars__track">
            <span className="hbars__fill" style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------- Sparkline ----------

export function Sparkline({ values, width = 84, height = 32 }) {
  const gradientId = useId();
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const pad = 3;

  const points = values.map((v, i) => [
    (i / (values.length - 1)) * width,
    pad + (height - pad * 2) * (1 - (v - min) / range),
  ]);
  const line = monotonePath(points);
  const area = `${line} L${width},${height} L0,${height} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="spark" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
