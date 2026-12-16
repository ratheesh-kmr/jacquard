export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all focus:outline-none focus:ring-2 focus:ring-emerald-accent/40 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-primary text-white hover:bg-emerald-dark/90 shadow-sm',
    secondary: 'bg-emerald-soft text-primary hover:bg-emerald-soft/80',
    outline: 'bg-white/80 border border-outline-variant text-on-surface hover:bg-surface-low',
    danger: 'bg-error text-white hover:bg-error/90',
    ghost: 'text-on-surface-variant hover:bg-surface-container',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };

  return (
    <button
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
