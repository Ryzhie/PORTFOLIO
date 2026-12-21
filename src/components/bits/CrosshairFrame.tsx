export function CrosshairFrame({
  children,
  className = "",
  label,
}: {
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <div className={`relative rule-all ${className}`}>
      {/* Four architectural + corner crosshairs */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[7px] -left-[4px] select-none font-mono text-[11px] leading-none text-ink-muted"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[7px] -right-[4px] select-none font-mono text-[11px] leading-none text-ink-muted"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[6px] -left-[4px] select-none font-mono text-[11px] leading-none text-ink-muted"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[6px] -right-[4px] select-none font-mono text-[11px] leading-none text-ink-muted"
      >
        +
      </span>
      {label && (
        <span className="absolute -top-2.5 left-4 z-20 bg-canvas px-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}
