"use client";

import { MotionConfig } from "framer-motion";
import { InteractionProvider } from "./interaction/InteractionProvider";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <InteractionProvider>{children}</InteractionProvider>
    </MotionConfig>
  );
}
