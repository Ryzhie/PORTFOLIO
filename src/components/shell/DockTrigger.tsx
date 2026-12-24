"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useExperienceSettings } from "../ExperienceSettingsProvider";
import { SquishSwitch } from "../interaction/SquishSwitch";
import "./DockTrigger.css";

const STATE_NAME = { dark: "Dark", paper: "Paper" } as const;

/* The theme cross-fade settles before the panel folds itself away. The store
   applies the theme synchronously, so this waits for the switch's own glide
   and the surface repaint that follows it. */
const AUTO_CLOSE_MS = 420;

/**
 * The dock — the one permanently visible control.
 *
 * One instrument trigger, one label, at the bottom edge of the viewport inside
 * the safe area. It opens the theme panel on request: the single small
 * instrument the dock law allows to sit on the desk edge, rather than a
 * floating cluster of controls. The trigger carries no state beyond existing;
 * the switch inside the panel owns the state.
 *
 * Material: Instrument (small control → machined bevel; the panel is the
 * recessed plate). Inset light only, no cast shadow, no backdrop-filter.
 * Idle cost is zero: no rAF loop and no CSS animation runs while it rests.
 */
export function DockTrigger() {
  const { theme, setTheme } = useExperienceSettings();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  const clearCloseTimer = useCallback(() => {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const restoreFocusIfInside = useCallback(() => {
    const active = document.activeElement;
    if (active && panelRef.current?.contains(active)) triggerRef.current?.focus();
  }, []);

  const close = useCallback(
    (restoreFocus: boolean) => {
      clearCloseTimer();
      setOpen(false);
      if (restoreFocus) triggerRef.current?.focus();
    },
    [clearCloseTimer],
  );

  useEffect(
    () => () => {
      if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    const focusTarget = panelRef.current?.querySelector<HTMLElement>("[role='switch']");
    focusTarget?.focus();
  }, [open]);

  /* A focused page element must never sit under the dock: when focus lands
     where the trigger covers it, bring it clear at once (WCAG 2.4.11). The
     page's smooth scroll would otherwise leave it behind the fixed control
     for the length of the animation. */
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !rootRef.current || rootRef.current.contains(target)) return;
      const rect = target.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      if (cy < 0 || cy > window.innerHeight || cx < 0 || cx > window.innerWidth) return;
      const top = document.elementFromPoint(cx, cy);
      if (top && (top === triggerRef.current || rootRef.current.contains(top))) {
        target.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
      }
    };
    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        restoreFocusIfInside();
        close(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [open, close, restoreFocusIfInside]);

  const onThemeChange = (paper: boolean) => {
    setTheme(paper ? "paper" : "dark");
    clearCloseTimer();
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      restoreFocusIfInside();
      setOpen(false);
    }, AUTO_CLOSE_MS);
  };

  return (
    <div
      className="theme-dock"
      ref={rootRef}
      data-dock=""
      data-open={mounted ? (open ? "true" : "false") : undefined}
    >
      <button
        ref={triggerRef}
        type="button"
        className="dock-trigger text-caption"
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => {
          clearCloseTimer();
          setOpen((value) => !value);
        }}
      >
        Theme
      </button>
      <div
        ref={panelRef}
        id={panelId}
        className="dock-panel"
        role="dialog"
        aria-modal="false"
        aria-label="Theme settings"
        inert={mounted && !open ? true : undefined}
      >
        <div className="dock-row">
          <span className="dock-row-label text-caption">Theme</span>
          <span className="dock-row-state text-caption" aria-hidden="true">
            {STATE_NAME[theme]}
          </span>
          <SquishSwitch
            checked={theme === "paper"}
            onChange={(paper) => onThemeChange(paper)}
            label="Paper theme"
          />
        </div>
      </div>
    </div>
  );
}
