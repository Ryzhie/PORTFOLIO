"use client";

import dynamic from "next/dynamic";
import { type ComponentType, useCallback, useEffect, useRef, useState } from "react";
import type { BoxesProps } from "./Boxes";
import { ARTEFACTS, HINT, INTRO } from "./content";
import type { Stage as StageType } from "./three/Stage";
import type { ArtefactId, ScreenRect } from "./types";

const BoxDialog = dynamic(() => import("./Boxes"), {
  ssr: false,
  loading: () => null,
}) as ComponentType<BoxesProps>;

const warmBoxes = () => {
  void import("./Boxes");
};

const centre = (): ScreenRect => ({
  x: innerWidth / 2,
  y: innerHeight / 2,
  width: 0,
  height: 0,
});

export function ArtefactsDesk() {
  const track = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<StageType | null>(null);
  const next = useRef<ArtefactId | null>(null);
  const [opened, setOpened] = useState<{ id: ArtefactId; from: ScreenRect; epoch: number } | null>(null);
  const openedRef = useRef(opened);
  openedRef.current = opened;
  const [closing, setClosing] = useState(false);
  const [supported, setSupported] = useState(true);

  /* Closing and opening race. A close runs its exit animation to the end
     before the dialog really shuts, so an open issued inside that window used
     to be swallowed: the open replaced the state, React kept the same box
     instance alive, and the closing animation finished by closing it — the
     reader's reopen did nothing. Now an open that arrives while a close is in
     flight waits in `next` (the same queue a switch uses), and the close's
     completion opens it on a fresh instance; the epoch on each open makes
     that remount explicit rather than a reconciliation accident. */
  const openEpoch = useRef(0);
  const closingRef = useRef(false);

  const open = useCallback((id: ArtefactId, from?: ScreenRect) => {
    if (closingRef.current) {
      next.current = id;
      return;
    }
    closingRef.current = false;
    const rect = from ?? stage.current?.rectOf(id) ?? centre();
    stage.current?.setOpened(id);
    stage.current?.setPaused(true);
    setClosing(false);
    setOpened({ id, from: rect, epoch: ++openEpoch.current });
  }, []);

  const onClosing = useCallback(() => {
    closingRef.current = true;
    stage.current?.setOpened(null);
  }, []);

  const onClosed = useCallback(() => {
    stage.current?.setOpened(null);
    stage.current?.setPaused(false);
    closingRef.current = false;
    setOpened(null);
    setClosing(false);
    const id = next.current;
    next.current = null;
    if (id) open(id);
  }, [open]);

  const onExit = useCallback(() => {
    setClosing(true);
  }, []);

  const onSwitch = useCallback((id: ArtefactId) => {
    next.current = id;
    setClosing(true);
  }, []);

  useEffect(() => {
    const section = track.current;
    const mount = host.current;
    if (!section || !mount) return;
    let disposed = false;
    let scene: StageType | null = null;
    let visible = false;
    let scrollAttached = false;

    const measure = () => {
      if (!scene) return;
      const box = section.getBoundingClientRect();
      const span = box.height - window.innerHeight;
      if (span <= 0) return;
      scene.setScroll(-box.top / span);
    };
    const onScroll = () => measure();
    const onResize = () => measure();
    const attachScroll = () => {
      if (scrollAttached) return;
      scrollAttached = true;
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize);
      measure();
    };
    const detachScroll = () => {
      if (!scrollAttached) return;
      scrollAttached = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };

    const create = async () => {
      if (scene || disposed) return;
      try {
        const mod = await import("./three/Stage");
        if (disposed) return;
        /* The set is furnished in slices, so this resolves a few frames after
           the module lands rather than inside the same task. */
        const instance = await mod.Stage.create(mount, {
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onOpen: (id, from) => open(id, from),
          onHover: (id) => {
            if (id) warmBoxes();
          },
        });
        if (disposed) {
          instance.dispose();
          return;
        }
        scene = instance;
        stage.current = instance;
        instance.setRunning(visible);
        if (openedRef.current) {
          instance.setOpened(openedRef.current.id);
          instance.setPaused(true);
        }
        attachScroll();
      } catch {
        if (!disposed) setSupported(false);
      }
    };

    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void create();
      },
      { rootMargin: "300px 0px" },
    );
    near.observe(section);

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      scene?.setRunning(visible);
    });
    seen.observe(mount);

    const onVisibility = () => {
      if (!scene) return;
      scene.setRunning(document.visibilityState === "visible" && visible);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onVisibility);
      detachScroll();
      near.disconnect();
      seen.disconnect();
      scene?.dispose();
      stage.current = null;
    };
  }, [open]);

  return (
    <section aria-labelledby="desk-heading" className="page-section relative bg-canvas">
      <div ref={track} className="desk-track">
        <div className="desk-sticky flex flex-col md:block">
          <div className="pointer-events-none relative z-10 p-4 md:absolute md:inset-x-0 md:top-0 md:p-8 md:pt-16">
            <h2 id="desk-heading" className="display text-heading text-ink md:text-display">
              {INTRO}
            </h2>
            {HINT.coarse && (
              <p className="mt-2 max-w-brief text-small text-ink-secondary md:text-body">
                <span className="hidden pointer-coarse:inline">{HINT.coarse}</span>
              </p>
            )}
          </div>
          <div className="relative min-h-0 flex-1 md:absolute md:inset-0">
            <div ref={host} aria-hidden="true" className="absolute inset-0" />
            {!supported && (
              <p className="absolute inset-0 grid place-items-center p-4 text-center text-body text-ink-secondary">
                This scene needs WebGL, which your browser has turned off or doesn’t support.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-page px-4 pb-16 md:px-8">
        <ul className="grid gap-4 md:grid-cols-4">
          {ARTEFACTS.map((artefact) => (
            <li
              key={artefact.id}
              className="flex flex-col gap-2 rounded-card border border-rule bg-surface p-4"
            >
              <h3 className="text-title font-medium text-ink">{artefact.name}</h3>
              <p className="text-small text-ink-secondary">{artefact.about}</p>
              {artefact.record && (
                <p className="text-caption text-ink-muted">
                  The build and its repairs are filed in{" "}
                  <a
                    href={artefact.record.href}
                    className="link-dotted page-link tap text-ink"
                  >
                    {artefact.record.label}
                  </a>
                  .
                </p>
              )}
              <button
                type="button"
                disabled={!supported}
                onPointerEnter={warmBoxes}
                onFocus={warmBoxes}
                onClick={(e) => open(artefact.id, e.currentTarget.getBoundingClientRect())}
                className="mt-auto inline-flex min-h-11 w-fit cursor-pointer items-center rounded-card px-4 text-small font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-default disabled:opacity-45 page-chip"
              >
                {artefact.action}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {opened && (
        <BoxDialog
          key={opened.epoch}
          id={opened.id}
          from={opened.from}
          closing={closing}
          onClosing={onClosing}
          onClosed={onClosed}
          onExit={onExit}
          onSwitch={onSwitch}
        />
      )}
    </section>
  );
}
