import Icon from "./Icon.jsx";

export default function ErrorBanner({ messages, onRetry }) {
  const unique = [...new Set(messages.filter(Boolean))];
  if (unique.length === 0) return null;

  return (
    <div className="banner banner--danger no-print" role="alert">
      <Icon name="alert" size={20} />
      <div className="banner__text">
        <strong>Some data could not be loaded</strong>
        {unique.map((message) => (
          <span key={message}>{message}</span>
        ))}
      </div>
      {onRetry && (
        <button type="button" className="btn btn--secondary btn--sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
