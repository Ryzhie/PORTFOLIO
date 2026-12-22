/**
 * One clock for every margin artefact.
 *
 * They do not each run their own loop: a single timer hands the beat to one
 * object at a time, so the page reads as one thing happening in the margin
 * rather than four. At rest there is no frame loop and nothing animating —
 * only this timer waiting, which costs no frames.
 */

type Player = () => void;

const BEAT = 8000;

const players = new Set<Player>();
let timer: ReturnType<typeof setTimeout> | undefined;
let cursor = 0;

const parked = () =>
  typeof document === "undefined" || document.visibilityState !== "visible";

function arm(delay = BEAT) {
  clearTimeout(timer);
  if (parked() || players.size === 0) return;
  timer = setTimeout(fire, delay);
}

function fire() {
  const list = [...players];
  if (list.length === 0) return;
  cursor += 1;
  list[cursor % list.length]();
  arm();
}

function onVisibility() {
  if (parked()) clearTimeout(timer);
  else arm();
}

/** Take a turn on the beat. Idempotent, so a re-entry cannot double a player. */
export function join(player: Player) {
  if (players.has(player)) return;
  players.add(player);
  if (players.size === 1) {
    document.addEventListener("visibilitychange", onVisibility);
    arm(BEAT / 2);
  }
}

/** Step off the beat, for a visitor who has scrolled past or a tab in the background. */
export function leave(player: Player) {
  players.delete(player);
  if (players.size === 0) {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  }
}
