import { useEffect, useRef, useState } from "react";
import { cn } from "../cn";
import { CHORDS, GuitarStudio } from "../three/GuitarStudio";
import { Button, ByPointer } from "./controls";

const NAMES = Object.keys(CHORDS);
/** One key per string, low E to high E. */
const STRING_KEYS = "asdfgh";

export function GuitarBox() {
  const host = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const studio = useRef<GuitarStudio | null>(null);
  const [chord, setChord] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [overdrive, setOverdrive] = useState(false);
  const chosen = useRef<string | null>(null);
  chosen.current = chord;

  const choose = (name: string) => studio.current?.setChord(chosen.current === name ? null : name);

  useEffect(() => {
    const guitar = (studio.current = new GuitarStudio(host.current!, {
      onChord: setChord,
      onPlaying: setPlaying,
      onNote: setNote,
    }));
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const number = Number(e.key);
      const string = STRING_KEYS.indexOf(e.key.toLowerCase());
      if (e.key === " " || e.key === "ArrowDown") guitar.strum(e.shiftKey ? -1 : 1);
      else if (e.key === "ArrowUp") guitar.strum(-1);
      else if (number >= 1 && number <= NAMES.length) {
        if (e.repeat) return;
        const name = NAMES[number - 1];
        guitar.setChord(chosen.current === name ? null : name);
      } else if (string >= 0 && !e.repeat) guitar.playString(string);
      else return;
      e.preventDefault();
    };
    // Stops the space bar from also pressing whichever button was used last.
    const swallow = (e: KeyboardEvent) => e.key === " " && e.preventDefault();
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", swallow);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", swallow);
      guitar.dispose();
    };
  }, []);

  return (
    <>
      <div
        ref={host}
        className="absolute inset-0 touch-none"
        role="img"
        aria-label="An electric guitar you can play"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          label.current!.style.transform = `translate(${e.clientX - box.left + 16}px, ${e.clientY - box.top - 44}px)`;
        }}
      />
      <div
        ref={label}
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-0 left-0 rounded-card bg-surface px-2 py-1 text-small font-medium text-ink transition-opacity duration-150",
          note ? "opacity-100" : "opacity-0",
        )}
      >
        {note}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 pt-0 sm:gap-4 sm:p-4 sm:pt-0">
        <p className="max-w-measure text-small text-pretty sm:text-body">
          <ByPointer
            fine="Move across the strings to strum, or just scroll. Press on the neck to play a single note. Space strums too, and A to H pluck one string each."
            coarse="Pick a chord, then swipe across the strings to strum it. Tap the neck to play a single note."
          />
        </p>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div role="group" aria-label="Chords" className="pointer-events-auto flex flex-wrap gap-2">
            {NAMES.map((name, i) => (
              <Button
                key={name}
                pressed={chord === name}
                shortcut={String(i + 1)}
                onClick={() => choose(name)}
                className="justify-center"
              >
                {name}
              </Button>
            ))}
          </div>
          <div className="pointer-events-auto flex flex-wrap gap-2">
            <Button
              pressed={overdrive}
              onClick={() => {
                studio.current?.setOverdrive(!overdrive);
                setOverdrive(!overdrive);
              }}
            >
              Overdrive
            </Button>
            <Button solid onClick={() => studio.current?.toggleTune()}>
              {playing ? "Stop" : "Play me something"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
