"use client";

/**
 * When the page can afford the work.
 *
 * The shell and the routes carry decoration that is not the page: a grain
 * canvas, a shader behind the hero, a 3D desk, a reticle. Mounting them inside
 * the hydration commit puts their setup on the same main-thread task that
 * blocks the visitor's first click — measured on this site as 0.4–2.4 s of the
 * load task, on every route. None of it is needed to read the page or to press
 * a link, so it waits for the page to be interactive first.
 *
 * `afterLoad` runs once the document has finished loading and the main thread
 * is idle. A press before then pushes the work back rather than pulling it
 * forward: a visitor who is already interacting must not have a shader compile
 * land on top of their click.
 */

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

const idleWindow = () => window as IdleWindow;

export function afterLoad(run: () => void, timeout = 2000): () => void {
  let done = false;
  let idle = 0;
  let timer = 0;
  let loaded = false;

  const clear = () => {
    if (idle) idleWindow().cancelIdleCallback?.(idle);
    if (timer) window.clearTimeout(timer);
    idle = 0;
    timer = 0;
  };

  const fire = () => {
    if (done) return;
    done = true;
    clear();
    window.removeEventListener("pointerdown", onPress);
    window.removeEventListener("keydown", onPress);
    window.removeEventListener("load", onLoad);
    run();
  };

  const schedule = () => {
    if (done || !loaded) return;
    clear();
    const w = idleWindow();
    if (w.requestIdleCallback) idle = w.requestIdleCallback(fire, { timeout });
    else timer = window.setTimeout(fire, 200);
  };

  /* A press is a request for the page, not for the decoration: move the idle
     window out by a second so the work starts after the interaction settles. */
  const onPress = () => {
    if (done) return;
    clear();
    timer = window.setTimeout(schedule, 1000);
  };

  const onLoad = () => {
    loaded = true;
    schedule();
  };

  window.addEventListener("pointerdown", onPress, { passive: true });
  window.addEventListener("keydown", onPress);
  if (document.readyState === "complete") onLoad();
  else window.addEventListener("load", onLoad, { once: true });

  return () => {
    done = true;
    clear();
    window.removeEventListener("pointerdown", onPress);
    window.removeEventListener("keydown", onPress);
    window.removeEventListener("load", onLoad);
  };
}

/** Run on the visitor's first pointer movement or press, never before. For
 *  work that only exists because the visitor is pointing at something. */
export function onFirstPress(run: () => void): () => void {
  let done = false;
  const fire = () => {
    if (done) return;
    done = true;
    cleanup();
    run();
  };
  const cleanup = () => {
    window.removeEventListener("pointermove", fire);
    window.removeEventListener("pointerdown", fire);
    window.removeEventListener("keydown", fire);
  };
  window.addEventListener("pointermove", fire, { once: true, passive: true });
  window.addEventListener("pointerdown", fire, { once: true, passive: true });
  window.addEventListener("keydown", fire, { once: true });
  return () => {
    done = true;
    cleanup();
  };
}
