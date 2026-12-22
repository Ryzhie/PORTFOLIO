"use client";

import { useEffect, useState, type ComponentType } from "react";

/**
 * `?audio=debug` mounts the panel that answers the only question a phone can
 * answer: is this page silent inside the page or outside it? Loaded on demand,
 * so a visitor who never asks pays for one `useState`.
 */
export function AudioDebug() {
  const [Panel, setPanel] = useState<ComponentType | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("audio") !== "debug") return;
    let live = true;
    void import("./AudioPanel").then((module) => {
      if (live) setPanel(() => module.AudioPanel);
    });
    return () => {
      live = false;
    };
  }, []);

  return Panel ? <Panel /> : null;
}
