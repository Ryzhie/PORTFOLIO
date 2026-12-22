import { useEffect, useRef, useState } from "react";
import type { Gesture } from "../three/HandModel";
import { HandPlayground, type HandStatus } from "../three/HandPlayground";
import { Button, ByPointer, Dock } from "./controls";

const GESTURES: [Gesture, string][] = [
  ["wave", "Wave"],
  ["peace", "Peace"],
  ["rock", "Rock on"],
  ["fist", "Fist bump"],
];

export function HandBox() {
  const host = useRef<HTMLDivElement>(null);
  const playground = useRef<HandPlayground | null>(null);
  const [status, setStatus] = useState<HandStatus>({ height: 3.5, doing: null, holding: false });

  useEffect(() => {
    const hand = (playground.current = new HandPlayground(host.current!, setStatus));
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      const gesture = GESTURES[Number(key) - 1];
      if (gesture) {
        if (!e.repeat) hand.gesture(gesture[0]);
      } else if (key === "s") {
        if (!e.repeat) hand.stack();
      } else if (key === "t") {
        if (!e.repeat) hand.tidy();
      } else if (key === "h") {
        if (!e.repeat) hand.halt();
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      hand.dispose();
    };
  }, []);

  const { doing, height, holding } = status;
  const occupied = doing !== null || holding;

  return (
    <>
      <div ref={host} className="absolute inset-0 touch-none" role="img" aria-label="A robot hand and a table of blocks" />
      <Dock
        hint={
          <>
            <p className="text-title font-medium tabular-nums sm:text-heading" aria-live="polite">
              Tallest stack: {height} cm
            </p>
            <p className="mt-2">
              <ByPointer
                fine="Drag a block and the hand will fetch it and put it where you let go. Drag the table to look around. Keys 1 to 4 pose the hand, S stacks, T tidies and H stops."
                coarse="Tap a block to pick it up, then tap where it should go. Drag the table to look around."
              />
            </p>
          </>
        }
      >
        {GESTURES.map(([name, label], i) => (
          <Button key={name} shortcut={String(i + 1)} onClick={() => playground.current?.gesture(name)} disabled={occupied}>
            {label}
          </Button>
        ))}
        <Button
          shortcut="T"
          onClick={() => (doing ? playground.current?.halt() : playground.current?.tidy())}
          disabled={!doing && holding}
        >
          {doing ? "Stop" : "Put them back"}
        </Button>
        <Button solid shortcut="S" onClick={() => playground.current?.stack()} disabled={occupied}>
          Stack them for me
        </Button>
      </Dock>
    </>
  );
}
