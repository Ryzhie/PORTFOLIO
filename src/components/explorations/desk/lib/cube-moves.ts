/** Cube notation. Axes point right (x), up (y) and towards the viewer (z). */
export type Axis = "x" | "y" | "z";

export interface Turn {
  axis: Axis;
  /** Which slices turn: any of -1, 0 and 1 along the axis. */
  layers: readonly number[];
  /** Signed quarter turns, following the right-hand rule about the axis. */
  quarters: number;
}

const ALL = [-1, 0, 1] as const;

const MOVES: Record<string, Turn> = {
  R: { axis: "x", layers: [1], quarters: -1 },
  L: { axis: "x", layers: [-1], quarters: 1 },
  M: { axis: "x", layers: [0], quarters: 1 },
  U: { axis: "y", layers: [1], quarters: -1 },
  D: { axis: "y", layers: [-1], quarters: 1 },
  E: { axis: "y", layers: [0], quarters: 1 },
  F: { axis: "z", layers: [1], quarters: -1 },
  B: { axis: "z", layers: [-1], quarters: 1 },
  S: { axis: "z", layers: [0], quarters: -1 },
  x: { axis: "x", layers: ALL, quarters: -1 },
  y: { axis: "y", layers: ALL, quarters: -1 },
  z: { axis: "z", layers: ALL, quarters: -1 },
};

const mod4 = (n: number) => ((n % 4) + 4) % 4;

export const isMoveLetter = (letter: string) => letter in MOVES;

export function parseMove(move: string): Turn {
  const base = MOVES[move[0]];
  if (!base) throw new Error(`Unknown cube move "${move}"`);
  const times = move.endsWith("2") ? 2 : move.endsWith("'") ? -1 : 1;
  return { ...base, quarters: base.quarters * times };
}

export const parseMoves = (moves: string): Turn[] => moves.trim().split(/\s+/).map(parseMove);

export const invertTurn = (turn: Turn): Turn => ({ ...turn, quarters: -turn.quarters });

/** Turning the whole cube to look at it differently doesn't count as a move. */
export const isRotation = (turn: Turn) => turn.layers.length === 3;

export function nameTurn(turn: Turn): string {
  const q = mod4(turn.quarters);
  if (q === 0) return "";
  for (const [name, move] of Object.entries(MOVES)) {
    if (move.axis !== turn.axis) continue;
    if (move.layers.length !== turn.layers.length || move.layers[0] !== turn.layers[0]) continue;
    if (q === 2) return `${name}2`;
    return mod4(move.quarters) === q ? name : `${name}'`;
  }
  return "";
}

/** A scramble that never turns the same axis pointlessly twice in a row. */
export function randomScramble(length = 22, random: () => number = Math.random): string[] {
  const faces = ["U", "R", "F", "D", "L", "B"];
  const suffixes = ["", "'", "2"];
  const out: string[] = [];
  let previous = -1;
  let beforeThat = -1;
  while (out.length < length) {
    const face = Math.floor(random() * 6);
    if (face === previous) continue;
    if (face % 3 === previous % 3 && face % 3 === beforeThat % 3) continue;
    out.push(faces[face] + suffixes[Math.floor(random() * 3)]);
    beforeThat = previous;
    previous = face;
  }
  return out;
}
