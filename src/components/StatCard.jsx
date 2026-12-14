import Icon from "./Icon.jsx";
import { Sparkline } from "./Charts.jsx";

export default function StatCard({ label, value, icon, tone = "indigo", hint, trend, spark }) {
  const hasTrend = typeof trend === "number" && Number.isFinite(trend);

  return (
    <div className={`stat stat--${tone}`}>
      <div className="stat__top">
        <span className="stat__icon">
          <Icon name={icon} size={20} />
        </span>
        {hasTrend && (
          <span className={trend >= 0 ? "trend trend--up" : "trend trend--down"}>
            <Icon name={trend >= 0 ? "trend-up" : "trend-down"} size={13} stroke={2.2} />
            {Math.abs(trend).toFixed(trend > 99 ? 0 : 1)}%
          </span>
        )}
      </div>

      <p className="stat__label">{label}</p>
      <p className="stat__value">{value}</p>

      <div className="stat__bottom">
        <span className="stat__hint">{hint}</span>
        {spark && spark.length > 1 && Math.max(...spark) !== Math.min(...spark) && <Sparkline values={spark} />}
      </div>
    </div>
  );
}
