"use client";

import { SwipeToast } from "./SwipeToast";
import type { LiveToast } from "./cues";

export function ToastHost({
  toasts,
  onDismiss,
}: {
  toasts: LiveToast[];
  onDismiss: (id: number) => void;
}) {
  if (!toasts.length) return null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[66] flex flex-col-reverse items-end gap-2 sm:bottom-6 sm:right-6"
    >
      {toasts.map((toast) => (
        <SwipeToast
          key={toast.id}
          id={toast.id}
          title={toast.title}
          description={toast.description}
          duration={toast.duration ?? 3600}
          onClose={onDismiss}
        />
      ))}
    </div>
  );
}
