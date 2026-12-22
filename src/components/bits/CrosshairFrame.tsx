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
      {/* Registration marks: they hold the plate to the page. */}
      {(["tl", "tr", "bl", "br"] as const).map((pos) => (
        <span key={pos} aria-hidden="true" className="plate-mark" data-pos={pos}>
          +
        </span>
      ))}
      {label && (
        <span className="absolute -top-2 left-4 z-20 bg-canvas px-2 text-caption text-ink-muted">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}
