export default function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => {
        const id = typeof option === "string" ? option : option.value;
        const text = typeof option === "string" ? option : option.label;

        return (
          <button
            key={id}
            type="button"
            className={value === id ? "segmented__btn is-active" : "segmented__btn"}
            onClick={() => onChange(id)}
            aria-pressed={value === id}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}
