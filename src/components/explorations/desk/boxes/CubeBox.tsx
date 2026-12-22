import { useEffect, useRef, useState } from "react";
import { cn } from "../cn";
import { isMoveLetter } from "../lib/cube-moves";
import { CubeGame, type CubeStatus } from "../three/CubeGame";
import { Button, ByPointer, Dock } from "./controls";

const clock = (ms: number) => {
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

const turns = (n: number) => `${n} ${n === 1 ? "move" : "moves"}`;

export function CubeBox() {
  const host = useRef<HTMLDivElement>(null);
  const game = useRef<CubeGame | null>(null);
  const [status, setStatus] = useState<CubeStatus | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const cube = (game.current = new CubeGame(host.current!, setStatus));
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          cube.undo();
        }
        return;
      }
      if (e.altKey) return;
      if (e.key === "Backspace") return cube.undo();
      const letter = e.key.toUpperCase();
      if (letter.length !== 1) return;
      const move = "XYZ".includes(letter) ? letter.toLowerCase() : letter;
      if (isMoveLetter(move)) cube.turn(e.shiftKey ? `${move}'` : move);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      cube.dispose();
    };
  }, []);

  const startedAt = status?.startedAt ?? null;
  useEffect(() => {
    if (startedAt === null) return;
    setNow(performance.now());
    const timer = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(timer);
  }, [startedAt]);

  const { solution = null, solved = true, busy = false, thinking = false, moves = 0 } = status ?? {};

  const headline = () => {
    if (busy) return "Scrambling";
    if (thinking) return "Working it out";
    if (solution) {
      return solution.at === solution.moves.length ? `Solved in ${turns(solution.moves.length)}` : `${turns(solution.moves.length)} to solve it`;
    }
    if (status?.finishedIn != null) return `Solved in ${clock(status.finishedIn)}, ${turns(moves)}`;
    if (startedAt !== null) return `${clock(Math.max(0, now - startedAt))}, ${turns(moves)}`;
    if (moves > 0) return turns(moves);
    return solved ? "Solved. Mix it up?" : "Your turn";
  };

  return (
    <>
      <div ref={host} className="absolute inset-0 touch-none" role="img" aria-label="A Rubik’s cube you can turn" />
      <Dock
        hint={
          <>
            <p className="text-title font-medium tabular-nums sm:text-heading" aria-live="polite">
              {headline()}
            </p>
            {solution ? (
              <ol aria-label="Solution" className="mt-2 flex max-w-measure flex-wrap gap-x-2 gap-y-1 text-body tabular-nums">
                {solution.moves.map((move, i) => (
                  <li
                    key={i}
                    aria-current={i === solution.at - 1 ? "step" : undefined}
                    className={cn(
                      "transition-opacity duration-200",
                      i < solution.at - 1 && "opacity-45",
                      i === solution.at - 1 && "font-semibold underline decoration-accent decoration-2 underline-offset-4",
                    )}
                    style={{ minWidth: "2ch" }}
                  >
                    {move}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2">
                Drag a sticker to turn its layer. Drag around the cube to see the other sides.
                <span className="pointer-coarse:hidden"> Keys U, D, L, R, F and B turn a side; hold Shift to go the other way.</span>
              </p>
            )}
            {solution && (
              <p className="mt-2">
                <ByPointer fine="Scroll to step through it at your own pace." coarse="Pause it to turn the layers yourself." />
              </p>
            )}
          </>
        }
      >
        <Button onClick={() => game.current?.undo()} disabled={!status?.canUndo || busy}>
          Undo
        </Button>
        <Button onClick={() => game.current?.solve()} disabled={busy || thinking || (solved && !solution) || solution?.at === solution?.moves.length && !!solution}>
          {solution ? (solution.playing ? "Pause" : "Carry on") : "Solve it for me"}
        </Button>
        <Button solid onClick={() => game.current?.scramble()} disabled={busy}>
          Scramble
        </Button>
      </Dock>
    </>
  );
}
