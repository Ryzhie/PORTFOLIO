import { type RefObject, useEffect } from "react";
import { percentColor } from "./ryoku";
import { stayFresh } from "./vitals";

/**
 * Keeps the vitals alive without a single animation frame.
 *
 * A slow interval rewrites the text of every `[data-vital]` node under `root`
 * in place, and only while that panel is on screen and its tab is visible —
 * scroll the panel away or switch tabs and the clock stops, so an idle page
 * still spends nothing. One second is the fastest the numbers visibly change;
 * anything quicker would be theatre.
 */
export function useLiveVitals(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;

    let timer: number | null = null;
    let onScreen = false;
    let hidden = document.visibilityState === "hidden";

    const paint = () => {
      const v = stayFresh();
      el.querySelectorAll<HTMLElement>("[data-vital]").forEach((node) => {
        switch (node.dataset.vital) {
          case "uptime":
            node.textContent = v.uptime;
            break;
          case "memused":
            node.textContent = v.memoryUsed.toFixed(2);
            break;
          case "mempct":
            node.textContent = `${v.memoryPercent}%`;
            node.style.color = percentColor(v.memoryPercent);
            break;
          case "cpu":
            node.textContent = `${v.cpuLoad}%`;
            node.style.color = percentColor(v.cpuLoad);
            break;
        }
      });
    };

    const sync = () => {
      const active = onScreen && !hidden;
      if (active && timer === null) {
        paint();
        timer = window.setInterval(paint, 1000);
      } else if (!active && timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const io = new IntersectionObserver((entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      sync();
    });
    io.observe(el);

    const onVisibility = () => {
      hidden = document.visibilityState === "hidden";
      sync();
    };
    document.addEventListener("visibilitychange", onVisibility);

    sync();

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      if (timer !== null) window.clearInterval(timer);
    };
  }, [root]);
}
