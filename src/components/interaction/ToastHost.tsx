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
    <div className="toast-host pointer-events-none fixed z-66 flex flex-col-reverse items-end gap-2">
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
