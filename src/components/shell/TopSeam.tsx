"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { siteConfig } from "@/content/site";
import { cue } from "../interaction/sound";
import { RyzheMark } from "../RyzheMark";
import "./TopSeam.css";

const LINKS = siteConfig.navLinks;

/* The state machine listens for the geometry to arrive (the sheet's height
   transition ends) rather than counting frames, because a throttled tab
   stretches a timer and not a transition. These are only the fallbacks for the
   case where the element never announces itself — a hidden page, a browser
   that skips the animation — and they match `--dur-seam-open` and
   `--dur-seam-close` plus a margin. */
const OPEN_MS = 420;
const CLOSE_MS = 300;
const SLACK_MS = 400;
const HINT_MS = 1600;

/* Two keys, two jobs: one visit gets the draw-out hint once, ever; one open
   spends it for good. A visitor who has already opened the menu is never
   taught it again. */
const HINT_KEY = "ryzhe:seam-hint";
const SEEN_KEY = "ryzhe:seam-open";

type SeamClass = "island" | "notch" | "android" | "browser" | "desktop";
type SeamState = "closed" | "pressing" | "opening" | "open" | "closing";
type ScrollMode = "rest" | "down" | "up";

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Measure the hardware, never the device.
 *
 * `env(safe-area-inset-top)` is the only honest number the web gets about the
 * space a phone reserves at the top of the screen: 59–62px beside a Dynamic
 * Island, 44–48px under a notch, ~24px under Android's status bar, 0 in a
 * browser tab or on a desk. With the display mode beside it, that number is
 * enough to tell five cases apart, and no user-agent string is read to do it.
 */
function classify(inset: number): SeamClass {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (!coarse && window.innerWidth >= 1200) return "desktop";
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone && inset >= 54) return "island";
  if (standalone && inset >= 40) return "notch";
  if (inset >= 20) return "android";
  return "browser";
}

/**
 * The top seam.
 *
 * The navigation is one line at the top of the screen, drawn flush against the
 * hardware: tucked under a Dynamic Island, under a notch, centred below
 * Android's status bar, and a 104×4 line on a desk. The page cannot paint over
 * a notch or receive a tap on one — that is physics — so the line is drawn in
 * the hardware's own black right up to the edge, which is as close to
 * "attached" as a web page gets, and the target that opens it sits around and
 * below the line, 176×56, where a thumb already is.
 *
 * The line is the button's face and the panel's lid at once: pressing widens
 * it and brings up its glow, and opening grows that same shape downward into
 * the menu. Closing is the same motion read backwards. The seam never leaves —
 * scrolling down dims it to 0.55 and no further.
 */
export function TopSeam() {
  const pathname = usePathname();

  const [seamClass, setSeamClass] = useState<SeamClass>("browser");
  const [inset, setInset] = useState(0);
  const [state, setState] = useState<SeamState>("closed");
  const [panelH, setPanelH] = useState(0);
  const [scroll, setScroll] = useState<ScrollMode>("rest");
  const [drawing, setDrawing] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const hit = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const pressTimer = useRef<number | undefined>(undefined);
  const gesture = useRef<{ y: number; x: number; moved: boolean } | null>(null);
  const handledPointer = useRef(false);
  const lockedAt = useRef(0);
  const openedAt = useRef(0);
  const pressedAt = useRef(0);
  const pressedScroll = useRef(0);
  const pendingClose = useRef<{ focus: boolean } | null>(null);

  const isOpen = state === "open" || state === "opening";
  const isShut = state === "closed" || state === "pressing";

  /* ── geometry ─────────────────────────────────────────────────────────── */

  useEffect(() => {
    const measure = () => {
      const height = probe.current?.getBoundingClientRect().height ?? 0;
      setInset(height);
      setSeamClass(classify(height));
    };
    measure();
    /* The first frame of a phone is not yet a phone: a layout viewport that
       has not applied the viewport meta yet is 980px wide, and a desk that is
       still painting its scrollbar reports a width that is not its own. The
       measurements that matter are the ones after hydration has settled, so
       the first one is repeated on the next frame and again on load. */
    const frame = requestAnimationFrame(measure);
    const settle = () => measure();
    window.addEventListener("load", settle);
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("load", settle);
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, []);

  /* The panel's height is measured off its own content, which is always laid
     out at full width inside the sheet and clipped to a line when shut. That
     way the open is a pure geometry change: nothing reflows mid-morph, and the
     document never moves because every box here is fixed. */
  useEffect(() => {
    const node = body.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(() => setPanelH(node.offsetHeight));
    observer.observe(node);
    setPanelH(node.offsetHeight);
    return () => observer.disconnect();
  }, []);

  /* ── scroll: dim, never hide ──────────────────────────────────────────── */

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const next: ScrollMode = y <= 4 ? "rest" : y > last ? "down" : "up";
      last = y;
      setScroll((current) => (current === next ? current : next));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* ── the first-visit draw ─────────────────────────────────────────────── */

  useEffect(() => {
    let spent = false;
    try {
      spent = localStorage.getItem(SEEN_KEY) === "1" || sessionStorage.getItem(HINT_KEY) === "1";
    } catch {
      /* a blocked store costs a hint, never the site */
    }
    if (spent) return undefined;

    const draw = () => {
      try {
        sessionStorage.setItem(HINT_KEY, "1");
      } catch {
        /* as above */
      }
      setDrawing(true);
    };

    /* The boot owns the first two seconds of the page; the line arrives after
       it, not under it. */
    const html = document.documentElement;
    if (!html.hasAttribute("data-intro")) {
      const wait = window.setTimeout(draw, 260);
      return () => window.clearTimeout(wait);
    }
    const observer = new MutationObserver(() => {
      if (!html.hasAttribute("data-intro")) {
        observer.disconnect();
        draw();
      }
    });
    observer.observe(html, { attributes: true, attributeFilter: ["data-intro"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!drawing) return undefined;
    const done = window.setTimeout(() => setDrawing(false), HINT_MS);
    return () => window.clearTimeout(done);
  }, [drawing]);

  /* ── scroll lock, phones only ─────────────────────────────────────────── */

  const lockScroll = useCallback(() => {
    /* A desk keeps its wheel: there the seam is a small menu, not a sheet, and
       freezing the page for it would be taking the page hostage. */
    if (window.innerWidth >= 1200) return;
    /* The position the visitor was at when they pressed. A press can make a
       browser nudge the scroll (revealing the pressed control), and the page
       must not jump out from under the panel when it opens. */
    const pressed = performance.now() - pressedAt.current < 1000;
    lockedAt.current = pressed
      ? Math.max(pressedScroll.current, window.scrollY)
      : window.scrollY;
    /* Taking the page out of flow takes the scrollbar with it, and a browser
       with a classic scrollbar then hands 15px back to the layout — text
       rewraps and the page under the panel visibly moves. The gutter is paid
       back as padding so nothing reflows. Overlay scrollbars measure 0. */
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    const node = document.body.style;
    node.position = "fixed";
    node.top = `-${lockedAt.current}px`;
    node.insetInlineStart = "0";
    node.insetInlineEnd = "0";
    node.width = "100%";
    if (gutter > 0) node.paddingInlineEnd = `${gutter}px`;
  }, []);

  const unlockScroll = useCallback(() => {
    const node = document.body.style;
    if (!node.position) return;
    node.position = "";
    node.top = "";
    node.insetInlineStart = "";
    node.insetInlineEnd = "";
    node.width = "";
    node.paddingInlineEnd = "";
    window.scrollTo(0, lockedAt.current);
  }, []);

  /* ── the state machine ────────────────────────────────────────────────── */

  const openPanel = useCallback(() => {
    window.clearTimeout(timer.current);
    window.clearTimeout(pressTimer.current);
    setDrawing(false);
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* a blocked store only means the hint is offered once more */
    }
    lockScroll();
    openedAt.current = performance.now();
    cue("open");
    setState("opening");
  }, [lockScroll]);

  const closePanel = useCallback((returnFocus = true) => {
    window.clearTimeout(timer.current);
    window.clearTimeout(pressTimer.current);
    cue("close");
    pendingClose.current = { focus: returnFocus };
    setState("closing");
  }, []);

  /* ── the pull at the top ────────────────────────────────────────────────
     At the very top of a page, a downward pull drags the line open the way a
     rubber band would: the distance the finger travels is the progress of the
     same morph the tap uses, past the threshold it opens, under it the line
     settles back. The page's own scroll is never intercepted — the gesture
     only exists at scrollTop 0, where there is no scroll to give — and
     `overscroll-behavior-y: contain` keeps Android's pull-to-refresh from
     reading the same drag. iOS bounce is native and needs no guard. */
  const pullState = useRef({ start: null as number | null, progress: 0, height: 0 });

  useEffect(() => {
    const PULL_FULL = 140;
    const PULL_OPEN_AT = 0.55;
    const node = root.current;

    const clear = () => {
      pullState.current.start = null;
      pullState.current.progress = 0;
      if (!node) return;
      node.removeAttribute("data-pull");
      node.style.removeProperty("--seam-pull");
    };

    /* Touch, not pointer: once a finger starts moving, the browser claims the
       sequence for scrolling and the pointer stream stops after the first
       move — measured here as one pointermove for a whole drag. Touch events
       keep arriving, and at the top there is no scroll for the browser to
       take, because `overscroll-behavior: none` is already the page's rule. */
    const onDown = (event: TouchEvent) => {
      if (isOpen || event.touches.length !== 1) return;
      if (window.scrollY > 0.5) return;
      const panel = body.current?.getBoundingClientRect().height ?? 0;
      if (!panel) return;
      pullState.current.start = event.touches[0].clientY;
      pullState.current.height = panel;
    };

    const onMove = (event: TouchEvent) => {
      const start = pullState.current.start;
      const touch = event.touches[0];
      if (start === null || !touch || !node) return;
      if (window.scrollY > 0.5) {
        clear();
        return;
      }
      const dy = touch.clientY - start;
      const progress = Math.max(0, Math.min(1, dy / PULL_FULL));
      pullState.current.progress = progress;
      if (progress < 0.02) {
        node.removeAttribute("data-pull");
        node.style.removeProperty("--seam-pull");
        return;
      }
      node.setAttribute("data-pull", "true");
      node.style.setProperty("--seam-pull", progress.toFixed(3));
      node.style.setProperty("--seam-pull-h", `${pullState.current.height}px`);
    };

    const onUp = () => {
      const progress = pullState.current.progress;
      const wasOpenable = progress >= PULL_OPEN_AT;
      clear();
      if (wasOpenable) openPanel();
    };

    window.addEventListener("touchstart", onDown, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onUp, { passive: true });
    window.addEventListener("touchcancel", onUp, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onDown);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
      window.removeEventListener("touchcancel", onUp);
    };
  }, [isOpen, openPanel]);

  /* The tap that opens the panel also produces a click, and by the time that
     click lands the panel is already under the finger: on a still open it
     would hit the panel's own brand link and navigate the visitor home. The
     echo is swallowed by its timestamp, not by a disarm timer — on a busy
     phone a timer is exactly the thing that arrives late. */
  useEffect(() => {
    const swallow = (event: MouseEvent) => {
      /* `event.timeStamp` is when the finger did it; `performance.now()` is
         when this handler finally ran. A tap that queued 1.5s behind frame
         work is still the same tap, and its click must not land on the panel
         that has since appeared under it. */
      if (event.timeStamp - openedAt.current > 400) return;
      const target = event.target as HTMLElement | null;
      if (!target?.closest?.(".seam__sheet, .seam__hit, .seam__backdrop")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener("click", swallow, true);
    return () => document.removeEventListener("click", swallow, true);
  }, []);

  /* Arrival, not arithmetic: the panel is open when its own box says so. Each
     step is guarded by the state it is allowed to leave, so a transition that
     was interrupted (close during open, open during close) cannot drag the
     machine backwards. */
  const settle = useCallback((from: SeamState, to: SeamState) => {
    setState((current) => (current === from ? to : current));
  }, []);

  useEffect(() => {
    if (state !== "opening") return undefined;
    const node = sheet.current;
    if (reducedMotion() || !node) {
      settle("opening", "open");
      return undefined;
    }
    const arrived = (event: TransitionEvent) => {
      if (event.target === node && event.propertyName === "height") settle("opening", "open");
    };
    node.addEventListener("transitionend", arrived);
    timer.current = window.setTimeout(() => settle("opening", "open"), OPEN_MS + SLACK_MS);
    return () => {
      node.removeEventListener("transitionend", arrived);
      window.clearTimeout(timer.current);
    };
  }, [state, settle]);

  useEffect(() => {
    if (state !== "closing") return undefined;
    const node = sheet.current;
    const done = () => settle("closing", "closed");
    if (reducedMotion() || !node) {
      done();
      return undefined;
    }
    const gone = (event: TransitionEvent) => {
      if (event.target === node && event.propertyName === "height") done();
    };
    node.addEventListener("transitionend", gone);
    timer.current = window.setTimeout(done, CLOSE_MS + SLACK_MS);
    return () => {
      node.removeEventListener("transitionend", gone);
      window.clearTimeout(timer.current);
    };
  }, [state, settle]);

  /* The page comes back only when the panel has actually gone, and the seam
     only takes focus back if a close — not a navigation — asked it to. */
  useEffect(() => {
    if (state !== "closed") return;
    const pending = pendingClose.current;
    if (!pending) return;
    pendingClose.current = null;
    unlockScroll();
    if (pending.focus) hit.current?.focus();
  }, [state, unlockScroll]);

  /* A navigation has already changed the page under the panel; there is no
     focus to hand back to a seam that now belongs to another route. */
  useEffect(() => {
    window.clearTimeout(timer.current);
    window.clearTimeout(pressTimer.current);
    pendingClose.current = null;
    setState("closed");
    unlockScroll();
  }, [pathname, unlockScroll]);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(pressTimer.current);
    },
    [],
  );

  /* ── focus: trap while open, hand back on close ───────────────────────── */

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePanel();
        return;
      }
      if (event.key !== "Tab") return;
      const node = sheet.current;
      if (!node) return;
      const items = Array.from(
        node.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [role="switch"], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.getClientRects().length > 0);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && (active === first || !node.contains(active))) {
        event.preventDefault();
        last.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closePanel]);

  /* The panel takes focus at its first route, so a keyboard visitor lands
     inside it rather than behind it. */
  useEffect(() => {
    if (state !== "open") return;
    const first = sheet.current?.querySelector<HTMLElement>(".seam__link");
    (first ?? sheet.current)?.focus();
  }, [state]);

  /* ── the press and the gesture ────────────────────────────────────────── */

  const onHitDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (isOpen) return;
    pressedAt.current = event.timeStamp;
    pressedScroll.current = window.scrollY;
    handledPointer.current = false;
    gesture.current = { y: event.clientY, x: event.clientX, moved: false };
    setState("pressing");
    /* A held press is a press, not a wait: the widen gets its 120ms and the
       morph follows without the visitor lifting a finger. */
    window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      handledPointer.current = true;
      openPanel();
    }, 140);
  };

  const onHitMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const start = gesture.current;
    if (!start || start.moved) return;
    const dy = event.clientY - start.y;
    const dx = event.clientX - start.x;
    /* A swipe down that begins on the seam opens it. Only a gesture that
       starts here is read at all: the page's own scroll is never intercepted,
       and this target is the one place the browser cannot claim the drag. */
    if (dy > 10 && Math.abs(dy) > Math.abs(dx)) {
      start.moved = true;
      handledPointer.current = true;
      openPanel();
    }
  };

  const onHitUp = () => {
    window.clearTimeout(pressTimer.current);
    const start = gesture.current;
    gesture.current = null;
    if (start && !start.moved && state === "pressing") {
      handledPointer.current = true;
      openPanel();
    }
  };

  const onHitCancel = () => {
    window.clearTimeout(pressTimer.current);
    gesture.current = null;
    if (state === "pressing") setState("closed");
  };

  /* Keyboard activation (Enter/Space) arrives as a click with no pointer
     behind it; the pointer path has already answered every other click. */
  const onHitClick = () => {
    if (handledPointer.current) {
      handledPointer.current = false;
      return;
    }
    if (isOpen) closePanel();
    else openPanel();
  };

  const panelGesture = useRef<{ y: number; x: number } | null>(null);

  const onSheetDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("a, button, [role='switch'], [role='slider']")) {
      panelGesture.current = null;
      return;
    }
    panelGesture.current = { y: event.clientY, x: event.clientX };
  };

  const onSheetMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = panelGesture.current;
    if (!start) return;
    const dy = event.clientY - start.y;
    const dx = event.clientX - start.x;
    if (dy < -48 && Math.abs(dy) > Math.abs(dx)) {
      panelGesture.current = null;
      closePanel();
    }
  };

  const onSheetUp = () => {
    panelGesture.current = null;
  };

  /* A link that stays on this page cannot rely on a route change to shut the
     panel behind it. */
  const dismiss = () => closePanel(false);

  const rootStyle = { "--seam-inset": `${inset}px` } as CSSProperties;
  const sheetStyle = {
    "--seam-open-h": `${panelH}px`,
  } as CSSProperties;

  return (
    <div
      ref={root}
      className="seam"
      data-seam={seamClass}
      data-state={state}
      data-scroll={scroll}
      data-hint={drawing ? "draw" : undefined}
      style={rootStyle}
    >
      {/* The target exists before the geometry does: it is measured, not
          guessed, and it is the only thing between the line and a thumb. */}
      <span className="seam__probe" aria-hidden="true" ref={probe} />

      {/* The crown. In paper the status icons are white over cream, so a
          feathered dark scrim sits behind the hardware's zone; in dark the
          page already is the material. It never takes a pointer. */}
      <div className="seam__crown" data-seam-scrim="true" aria-hidden="true" />

      {/* Closing is a press, not a click: the press is what the finger meant,
         and a click on a layer this large can arrive after the page under it
         has already taken it. */}
      <button
        type="button"
        className="seam__backdrop"
        aria-hidden="true"
        tabIndex={-1}
        data-silent=""
        data-on={isOpen ? "true" : undefined}
        onPointerDown={(event) => {
          /* A finger that went down before the panel was open was aiming at
             the line. It must not close the panel it asked for. */
          if (event.timeStamp - openedAt.current < 400) return;
          closePanel();
        }}
      />

      <div
        className="seam__sheet"
        id="seam-panel"
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={isOpen ? undefined : true}
        inert={!isOpen}
        tabIndex={-1}
        data-state={state}
        style={sheetStyle}
        onPointerDown={onSheetDown}
        onPointerMove={onSheetMove}
        onPointerUp={onSheetUp}
        onPointerCancel={onSheetUp}
      >
        <div className="seam__body" ref={body}>
          <div className="seam__brand" style={{ "--i": 0 } as CSSProperties}>
            <Link
              href="/"
              className="seam__word"
              aria-label="RYZHE, said like rise — home"
              onClick={dismiss}
            >
              {/* The mark, not the word: the name is on every title and in the
                  footer already, and the phone's panel opens on the same glyph
                  identity the mast and the dock use. */}
              <RyzheMark className="h-10 w-auto text-ink" />
            </Link>
            <span className="text-caption text-ink-muted" aria-hidden="true">
              /rise/
            </span>
          </div>

          <nav className="seam__nav" aria-label="Pages" style={{ "--i": 1 } as CSSProperties}>
            <ul>
              {LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="seam__link text-small"
                    aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                    onClick={dismiss}
                  >
                    <span className="seam__tick" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Socials is a card, not a sixth row: it leaves the site's own
              pages, and the row list is an index of those. */}
          <Link
            href="/socials"
            className="seam__card"
            style={{ "--i": 2 } as CSSProperties}
            onClick={dismiss}
          >
            <span className="text-body text-ink">Socials</span>
            <span className="text-caption text-ink-muted">
              {siteConfig.links.length} addresses, one card
            </span>
          </Link>
        </div>
      </div>

      <button
        type="button"
        className="seam__hit"
        ref={hit}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
        aria-controls="seam-panel"
        data-silent=""
        data-shut={isShut ? "true" : undefined}
        onClick={onHitClick}
        onPointerDown={onHitDown}
        onPointerMove={onHitMove}
        onPointerUp={onHitUp}
        onPointerCancel={onHitCancel}
      />

      {/* First visit only: the line draws out from its centre and says what it
          is, then leaves for good. */}
      <span className="seam__hint text-caption text-ink-muted" aria-hidden="true">
        Menu
      </span>
    </div>
  );
}
