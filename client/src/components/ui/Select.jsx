export function Select({ label, options = [], error, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="block text-xs font-medium text-on-surface-variant">{label}</span>
      )}
      <select
        className={`w-full rounded-xl border bg-white/90 px-3.5 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-emerald-accent/25 ${
          error ? 'border-error' : 'border-outline-variant'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <span className="block text-xs text-error">{error}</span>}
    </label>
  );
}
