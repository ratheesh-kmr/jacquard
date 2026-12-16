export function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <div className={`glass-panel rounded-2xl p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            {title && (
              <h3 className="font-display text-base font-medium text-on-surface">{title}</h3>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-on-surface-variant">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
