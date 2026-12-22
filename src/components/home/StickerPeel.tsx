import { siteConfig } from "@/content/site";

/**
 * StickerPeel — ReactBits (reactbits.dev/animations/sticker-peel), simplified.
 *
 * The official component renders the peel in WebGL2 with drag, throw and swing
 * physics. Here it is one die-cut sticker with a corner that lifts under the
 * pointer: the gesture stays, the simulation goes. No image asset, no canvas,
 * no client JavaScript — the curl is a clipped gradient on a transform.
 */
export function StickerPeel({ className = "" }: { className?: string }) {
  return (
    <div
      className={`group relative w-[176px] select-none ${className}`}
      style={{ transform: "rotate(-2.6deg)" }}
    >
      <div
        className="relative border border-rule-strong bg-surface px-4 pb-4 pt-3.5 shadow-[0_10px_22px_rgba(0,0,0,0.35)]"
        style={{
          clipPath:
            "polygon(0 0, 100% 0, 100% calc(100% - 15px), calc(100% - 15px) 100%, 0 100%)",
        }}
      >
        <p className="display text-[20px] text-ink">{siteConfig.name}</p>
        <p className="mt-1 text-[11px] leading-snug text-ink-secondary">
          said like &ldquo;{siteConfig.pronunciation}&rdquo;
        </p>
        <p className="mt-2.5 border-t border-rule pt-2 text-[11px] leading-snug text-ink-muted">
          a living archive, kept by hand
        </p>
      </div>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-[48px] w-[48px] origin-bottom-right scale-[0.31] transition-transform duration-300 ease-out group-hover:scale-100 group-active:scale-100"
        style={{
          clipPath: "polygon(100% 0, 100% 100%, 0 100%)",
          background:
            "linear-gradient(215deg, color-mix(in oklab, var(--text-ink) 80%, var(--bg-canvas)) 0%, color-mix(in oklab, var(--text-ink) 58%, var(--bg-canvas)) 52%, color-mix(in oklab, var(--text-ink) 34%, var(--bg-canvas)) 100%)",
          filter: "drop-shadow(-4px -4px 6px rgba(0,0,0,0.55))",
        }}
      />
    </div>
  );
}
