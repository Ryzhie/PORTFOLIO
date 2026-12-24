/* Touch press guard.
 *
 * On a phone the browser applies `:active` the instant a finger lands, even
 * when the gesture is the start of a scroll. A scroll that begins over a
 * button therefore flashes the pressed state and, when the scroll is short,
 * can still deliver a click. This module owns the press state for every
 * control: CSS keys off `[data-pressed]`, not `:active`, and this guard only
 * sets it for a press that has not turned into a drag.
 *
 * Mouse and pen press immediately. Touch waits out a short hold and is
 * cancelled by any movement past MOVE_THRESHOLD, a `pointercancel`, or the
 * page scrolling under it. A cancelled touch gesture also suppresses the
 * click a browser can synthesise at the end of a short scroll.
 */

const INTERACTIVE =
  'a, button, summary, [role="button"], [role="switch"], [data-pressable], .hw-key';

const MOVE_THRESHOLD = 10;
const TOUCH_HOLD_MS = 70;
const SUPPRESS_CLICK_MS = 700;

type Gesture = {
  el: HTMLElement;
  pointerId: number;
  x: number;
  y: number;
  touch: boolean;
  moved: boolean;
  timer: number | null;
};

export function installPressGuard(): () => void {
  if (typeof window === "undefined") return () => {};

  let gesture: Gesture | null = null;
  let suppress: { el: Element; until: number } | null = null;
  let keyPressed: HTMLElement | null = null;

  const release = () => {
    if (!gesture) return;
    if (gesture.timer !== null) window.clearTimeout(gesture.timer);
    gesture.el.removeAttribute("data-pressed");
    gesture = null;
  };

  const controlFor = (target: EventTarget | null): HTMLElement | null => {
    const node = target as Element | null;
    if (!node || typeof node.closest !== "function") return null;
    const el = node.closest(INTERACTIVE) as HTMLElement | null;
    if (!el) return null;
    if ((el as HTMLButtonElement).disabled) return null;
    if (el.getAttribute("aria-disabled") === "true") return null;
    return el;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const el = controlFor(event.target);
    if (!el) return;
    release();
    const touch = event.pointerType !== "mouse";
    gesture = {
      el,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      touch,
      moved: false,
      timer: null,
    };
    if (touch) {
      gesture.timer = window.setTimeout(() => {
        if (!gesture || gesture.moved) return;
        gesture.timer = null;
        gesture.el.setAttribute("data-pressed", "true");
      }, TOUCH_HOLD_MS);
    } else {
      el.setAttribute("data-pressed", "true");
    }
  };

  const cancelTouch = () => {
    if (!gesture || !gesture.touch) return;
    suppress = { el: gesture.el, until: performance.now() + SUPPRESS_CLICK_MS };
    gesture.moved = true;
    release();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (gesture.touch && dx * dx + dy * dy > MOVE_THRESHOLD * MOVE_THRESHOLD) {
      cancelTouch();
      return;
    }
    if (!gesture.touch) {
      const hit = document.elementFromPoint(event.clientX, event.clientY);
      if (hit && !gesture.el.contains(hit)) release();
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (gesture.touch && gesture.moved) {
      suppress = { el: gesture.el, until: performance.now() + SUPPRESS_CLICK_MS };
    }
    release();
  };

  const onPointerCancel = (event: PointerEvent) => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    cancelTouch();
  };

  const onScroll = () => {
    if (!gesture || !gesture.touch) return;
    cancelTouch();
  };

  const onClick = (event: MouseEvent) => {
    if (!suppress) return;
    if (performance.now() > suppress.until) {
      suppress = null;
      return;
    }
    const node = event.target as Node | null;
    if (node && suppress.el.contains(node)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      suppress = null;
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.repeat || (event.key !== " " && event.key !== "Enter")) return;
    const el = controlFor(event.target);
    if (!el || keyPressed === el) return;
    if (keyPressed) keyPressed.removeAttribute("data-pressed");
    keyPressed = el;
    el.setAttribute("data-pressed", "true");
  };

  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key !== " " && event.key !== "Enter") return;
    if (!keyPressed) return;
    keyPressed.removeAttribute("data-pressed");
    keyPressed = null;
  };

  const onBlur = () => {
    release();
    if (keyPressed) keyPressed.removeAttribute("data-pressed");
    keyPressed = null;
  };

  document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
  window.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
  window.addEventListener("pointerup", onPointerUp, { capture: true, passive: true });
  window.addEventListener("pointercancel", onPointerCancel, { capture: true, passive: true });
  window.addEventListener("scroll", onScroll, { capture: true, passive: true });
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("blur", onBlur);

  return () => {
    release();
    suppress = null;
    if (keyPressed) keyPressed.removeAttribute("data-pressed");
    keyPressed = null;
    document.removeEventListener("pointerdown", onPointerDown, { capture: true });
    window.removeEventListener("pointermove", onPointerMove, { capture: true });
    window.removeEventListener("pointerup", onPointerUp, { capture: true });
    window.removeEventListener("pointercancel", onPointerCancel, { capture: true });
    window.removeEventListener("scroll", onScroll, { capture: true });
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("keyup", onKeyUp, true);
    window.removeEventListener("blur", onBlur);
  };
}
