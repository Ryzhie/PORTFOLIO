"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EngravedCertificate,
  type PlatePalette,
  type PlateRecord,
} from "@/shaders/neuform-isolated/NeuformCraftEffects";
import "./cert-plate.css";

type PlateThemes = { dark: PlatePalette; paper: PlatePalette };

type CertificatePlateProps = {
  record: PlateRecord;
  themes: PlateThemes;
};

/**
 * The engraved certificate plate: the certificates section's material anchor,
 * wired to the featured record and re-driven to the site's motion law.
 *
 * The authored effect auto-cycled its harmonic pass on timers; idle-0 forbids
 * that, so the pass is scroll-scrubbed here instead (the A2 pattern): one
 * scroll/resize listener sets a dirty flag, one rAF consumes it, and one
 * message per consumed frame carries the plate's viewport progress into the
 * sandboxed document, where it maps onto the four cam states and the pass's
 * phase. Zero timers, zero idle frames: at rest the plate is a still
 * engraving; off-screen or hidden it draws nothing; reduced motion never
 * schedules a frame at all (the document draws its first cam state once and
 * ignores the scrub).
 *
 * The theme is read off `data-theme` and observed, so a theme flip rebuilds
 * the plate in the other palette; the plate answers with a ready message and
 * the last progress is re-posted so the pass re-syncs without a scroll.
 */
export function CertificatePlate({ record, themes }: CertificatePlateProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<"dark" | "paper">("dark");
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () =>
      setTheme(root.getAttribute("data-theme") === "paper" ? "paper" : "dark");
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setReduced(media.matches);
    read();
    media.addEventListener("change", read);
    return () => media.removeEventListener("change", read);
  }, []);

  const mode = theme === "paper" ? "light" : "dark";
  const palette = useMemo(
    () => (theme === "paper" ? themes.paper : themes.dark),
    [theme, themes],
  );
  const stableRecord = useMemo(
    () => ({
      mark: record.mark,
      title: record.title,
      caption: record.caption,
    }),
    [record.mark, record.title, record.caption],
  );

  const syncReducedRef = useRef<(value: boolean) => void>(() => {});

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const frame: { current: HTMLIFrameElement | null } = { current: null };
    const pickFrame = () => {
      frame.current = host.querySelector("iframe");
    };
    pickFrame();

    let inView = false;
    let dirty = false;
    let raf = 0;
    let posted = -1;
    const reducedRef = { current: false };

    const post = (progress: number) => {
      const win = frame.current?.contentWindow;
      if (!win) return;
      win.postMessage({ type: "threeui:scrub", progress }, "*");
      posted = progress;
    };

    const measure = () => {
      const rect = host.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      const span = viewport + rect.height;
      const progress = Math.max(0, Math.min(1, (viewport - rect.top) / span));
      if (Math.abs(progress - posted) <= 0.002) return;
      if (inView && !document.hidden && !reducedRef.current) {
        post(progress);
      } else {
        posted = progress;
      }
    };

    const flush = () => {
      raf = 0;
      if (!dirty) return;
      dirty = false;
      measure();
    };

    const onDirty = () => {
      dirty = true;
      if (reducedRef.current || raf) return;
      raf = requestAnimationFrame(flush);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0].isIntersecting;
        if (inView) onDirty();
      },
      { threshold: 0 },
    );
    io.observe(host);

    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string } | null;
      if (data?.type !== "threeui:certificate-ready") return;
      pickFrame();
      if (inView && !document.hidden && !reducedRef.current) {
        post(posted < 0 ? 0 : posted);
      }
    };
    const onVisible = () => {
      if (!document.hidden) onDirty();
    };

    window.addEventListener("message", onMessage);
    window.addEventListener("scroll", onDirty, { passive: true });
    window.addEventListener("resize", onDirty);
    document.addEventListener("visibilitychange", onVisible);

    syncReducedRef.current = (value: boolean) => {
      reducedRef.current = value;
      if (value && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        dirty = false;
      }
      if (!value) onDirty();
    };

    return () => {
      syncReducedRef.current = () => {};
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("message", onMessage);
      window.removeEventListener("scroll", onDirty);
      window.removeEventListener("resize", onDirty);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    syncReducedRef.current(reduced);
  }, [reduced]);

  return (
    <div ref={hostRef} className="cert-plate">
      <EngravedCertificate mode={mode} palette={palette} record={stableRecord} />
    </div>
  );
}
