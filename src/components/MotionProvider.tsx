"use client";

import { InteractionProvider } from "./interaction/InteractionProvider";

/**
 * The app shell's client boundary. It used to wrap the tree in framer-motion's
 * `<MotionConfig reducedMotion="user">` so the library's animations honoured
 * the platform preference; every animation left in the tree is CSS or a
 * hand-written spring that reads the preference itself, so the wrapper — and
 * the 69 KB gzip it dragged onto every route — is gone.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <InteractionProvider>{children}</InteractionProvider>;
}
