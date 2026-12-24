"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMedia, usePrefs } from "./prefs";
import { cue } from "./sound";

const COVER = 160;
const TURN = 340;
/* Transition hold contract (DICTATOR ruling, 24 Dec 00:53): a transition this
   site owns — PageTurn's cover + turn, 500ms — may hold scroll for at most
   560ms, released on the first interrupt (wheel, touch, key, pointer). The
   hold is a courtesy to the transition, never a lock on the reader. Reduced
   motion and calm never hold, and the hold never outlives the transition. */
type Phase = "idle" | "cover" | "turn";
type Dir = "fwd" | "back";

export function PageTurn() {
  const timer = useRef(0);
  const { calm } = usePrefs();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const enabled = useRef(false);
  enabled.current = !calm && !reduced;

  const [state, setState] = useState<{ phase: Phase; dir: Dir }>({ phase: "idle", dir: "fwd" });

  const finish = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    setState((current) => ({ ...current, phase: "idle" }));
  }, []);

  const start = useCallback((dir: Dir) => {
    window.clearTimeout(timer.current);
    setState({ phase: "cover", dir });
    cue(dir === "back" ? "back" : "forward");
    timer.current = window.setTimeout(() => {
      setState((current) => (current.phase === "cover" ? { ...current, phase: "turn" } : current));
    }, COVER);
  }, []);

  useEffect(() => {
    if (state.phase !== "turn") return undefined;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(finish, TURN + 40);
    return () => window.clearTimeout(timer.current);
  }, [state.phase, finish]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!enabled.current) return;
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const node = event.target as Element | null;
      const anchor = node?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      const target = href.split("?")[0].split("#")[0];
      if (target === window.location.pathname) return;
      start("fwd");
    };

    const onPop = () => {
      if (enabled.current) start("back");
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.clearTimeout(timer.current);
    };
  }, [start]);

  return (
    <div className="ryzhe-turn" data-phase={state.phase === "idle" ? "" : state.phase} data-dir={state.dir} aria-hidden="true">
      <div className="ryzhe-leaf" />
    </div>
  );
}
