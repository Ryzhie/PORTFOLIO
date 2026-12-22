/**
 * A two-phase Rubik's cube solver (Herbert Kociemba's algorithm).
 *
 * Phase one gets the cube into a state reachable with only U, D and half turns;
 * phase two finishes it from there. Lookup tables make both searches quick, and
 * they are built in small slices by `prepare()` so nothing ever blocks a frame.
 */

const FACES = "URFDLB";

// prettier-ignore
const CORNER_FACELETS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
// prettier-ignore
const EDGE_FACELETS = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_COLORS = ["URF", "UFL", "ULB", "UBR", "DFR", "DLF", "DBL", "DRB"];
// prettier-ignore
const EDGE_COLORS = ["UR", "UF", "UL", "UB", "DR", "DF", "DL", "DB", "FR", "FL", "BL", "BR"];

interface Cubies {
  /** Corner permutation and orientation, then edge permutation and orientation. */
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

const zeros = (n: number) => new Array<number>(n).fill(0);

// Quarter turns of U, R, F, D, L and B as permutations of the cubies.
// prettier-ignore
const QUARTERS: Cubies[] = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: zeros(8), ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: zeros(12) },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: zeros(12) },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: zeros(8), ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: zeros(12) },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: zeros(12) },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

function multiply(a: Cubies, b: Cubies): Cubies {
  return {
    cp: b.cp.map((i) => a.cp[i]),
    co: b.cp.map((i, n) => (a.co[i] + b.co[n]) % 3),
    ep: b.ep.map((i) => a.ep[i]),
    eo: b.ep.map((i, n) => (a.eo[i] + b.eo[n]) % 2),
  };
}

/** All 18 moves, ordered face * 3 + (quarter, half, three-quarter). */
const MOVES: Cubies[] = QUARTERS.flatMap((q) => {
  const half = multiply(q, q);
  return [q, half, multiply(half, q)];
});

/** The ten moves phase two is allowed to use. */
const PHASE_TWO = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IS_PHASE_TWO = MOVES.map((_, i) => PHASE_TWO.includes(i));

const TWISTS = 2187;
const FLIPS = 2048;
const SLICES = 495;
const PERMS = 40320;
const SLICE_PERMS = 24;
const FACTORIAL = [1, 1, 2, 6, 24, 120, 720, 5040];

function choose(n: number, k: number): number {
  if (k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}

/** Lexicographic rank of `n` items starting at `from`. */
function rank(p: ArrayLike<number>, from: number, n: number): number {
  let r = 0;
  for (let i = 0; i < n; i++) {
    let smaller = 0;
    for (let j = i + 1; j < n; j++) if (p[from + j] < p[from + i]) smaller++;
    r += smaller * FACTORIAL[n - 1 - i];
  }
  return r;
}

function unrank(r: number, n: number): number[] {
  const pool = Array.from({ length: n }, (_, i) => i);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const f = FACTORIAL[n - 1 - i];
    out.push(pool.splice(Math.floor(r / f), 1)[0]);
    r %= f;
  }
  return out;
}

const twistOf = (c: Cubies) => c.co.slice(0, 7).reduce((t, o) => t * 3 + o, 0);
const flipOf = (c: Cubies) => c.eo.slice(0, 11).reduce((t, o) => t * 2 + o, 0);

/** Which four edge positions hold the middle-slice edges, ignoring their order. */
function sliceOf(holdsSlice: (position: number) => boolean): number {
  let index = 0;
  let found = 0;
  for (let j = 11; j >= 0; j--) if (holdsSlice(j)) index += choose(11 - j, ++found);
  return index;
}

export class CubeSolver {
  ready = false;

  private twistMove = new Uint16Array(TWISTS * 18);
  private flipMove = new Uint16Array(FLIPS * 18);
  private sliceMove = new Uint16Array(SLICES * 18);
  private cornerMove = new Uint16Array(PERMS * 10);
  private edgeMove = new Uint16Array(PERMS * 10);
  private slicePermMove = new Uint16Array(SLICE_PERMS * 10);
  private twistSlice = new Uint8Array(TWISTS * SLICES);
  private flipSlice = new Uint8Array(FLIPS * SLICES);
  private cornerSlice = new Uint8Array(PERMS * SLICE_PERMS);
  private edgeSlice = new Uint8Array(PERMS * SLICE_PERMS);

  private builder = this.build();

  /** Build tables for up to `budget` milliseconds. Returns true once finished. */
  prepare(budget = 6): boolean {
    const end = performance.now() + budget;
    while (!this.ready && performance.now() < end) {
      if (this.builder.next().done) this.ready = true;
    }
    return this.ready;
  }

  private *build(): Generator<void> {
    for (let t = 0; t < TWISTS; t++) {
      const co = zeros(8);
      let rest = t;
      let sum = 0;
      for (let i = 6; i >= 0; i--) {
        co[i] = rest % 3;
        sum += co[i];
        rest = Math.floor(rest / 3);
      }
      co[7] = (3 - (sum % 3)) % 3;
      for (let m = 0; m < 18; m++) {
        const { cp, co: turn } = MOVES[m];
        let next = 0;
        for (let i = 0; i < 7; i++) next = next * 3 + ((co[cp[i]] + turn[i]) % 3);
        this.twistMove[t * 18 + m] = next;
      }
      if (t % 512 === 0) yield;
    }

    for (let f = 0; f < FLIPS; f++) {
      const eo = zeros(12);
      let sum = 0;
      for (let i = 0; i < 11; i++) {
        eo[i] = (f >> (10 - i)) & 1;
        sum += eo[i];
      }
      eo[11] = sum % 2;
      for (let m = 0; m < 18; m++) {
        const { ep, eo: turn } = MOVES[m];
        let next = 0;
        for (let i = 0; i < 11; i++) next = next * 2 + ((eo[ep[i]] + turn[i]) % 2);
        this.flipMove[f * 18 + m] = next;
      }
      if (f % 512 === 0) yield;
    }

    for (let mask = 0; mask < 4096; mask++) {
      let bits = 0;
      for (let b = mask; b; b &= b - 1) bits++;
      if (bits !== 4) continue;
      const s = sliceOf((j) => ((mask >> j) & 1) === 1);
      for (let m = 0; m < 18; m++) {
        const { ep } = MOVES[m];
        this.sliceMove[s * 18 + m] = sliceOf((j) => ((mask >> ep[j]) & 1) === 1);
      }
    }
    yield;

    const moved = zeros(8);
    for (let p = 0; p < PERMS; p++) {
      const perm = unrank(p, 8);
      for (let k = 0; k < 10; k++) {
        const { cp, ep } = MOVES[PHASE_TWO[k]];
        for (let i = 0; i < 8; i++) moved[i] = perm[cp[i]];
        this.cornerMove[p * 10 + k] = rank(moved, 0, 8);
        for (let i = 0; i < 8; i++) moved[i] = perm[ep[i]];
        this.edgeMove[p * 10 + k] = rank(moved, 0, 8);
      }
      if (p % 1024 === 0) yield;
    }

    for (let p = 0; p < SLICE_PERMS; p++) {
      const perm = unrank(p, 4);
      for (let k = 0; k < 10; k++) {
        const { ep } = MOVES[PHASE_TWO[k]];
        for (let i = 0; i < 4; i++) moved[i] = perm[ep[8 + i] - 8];
        this.slicePermMove[p * 10 + k] = rank(moved, 0, 4);
      }
    }

    yield* this.fillDistances(this.twistMove, this.sliceMove, SLICES, 18, this.twistSlice);
    yield* this.fillDistances(this.flipMove, this.sliceMove, SLICES, 18, this.flipSlice);
    yield* this.fillDistances(this.cornerMove, this.slicePermMove, SLICE_PERMS, 10, this.cornerSlice);
    yield* this.fillDistances(this.edgeMove, this.slicePermMove, SLICE_PERMS, 10, this.edgeSlice);
  }

  /** Breadth-first distances to solved over a pair of coordinates. */
  private *fillDistances(
    moveA: Uint16Array,
    moveB: Uint16Array,
    sizeB: number,
    moves: number,
    out: Uint8Array,
  ): Generator<void> {
    out.fill(255);
    out[0] = 0;
    let frontier = new Uint32Array(out.length);
    let next = new Uint32Array(out.length);
    let count = 1;
    for (let depth = 1; count > 0; depth++) {
      let found = 0;
      for (let i = 0; i < count; i++) {
        const a = Math.floor(frontier[i] / sizeB);
        const b = frontier[i] - a * sizeB;
        for (let m = 0; m < moves; m++) {
          const to = moveA[a * moves + m] * sizeB + moveB[b * moves + m];
          if (out[to] === 255) {
            out[to] = depth;
            next[found++] = to;
          }
        }
        if (i % 12000 === 11999) yield;
      }
      [frontier, next] = [next, frontier];
      count = found;
      yield;
    }
  }

  /**
   * Solve a cube given as 54 facelets in U R F D L B order, each written as the
   * letter of the centre it matches. Returns null if the position is impossible.
   */
  solve(facelets: string, { good = 20, budget = 90 } = {}): string[] | null {
    while (!this.prepare(200));
    const start = readFacelets(facelets);
    if (!start) return null;

    const deadline = performance.now() + budget;
    const path: number[] = [];
    let best: number[] | null = null;
    /** Only accept solutions strictly shorter than this. */
    let limit = 24;
    let nodes = 0;

    const enough = () => {
      if (!best) return false;
      return best.length <= good || (++nodes % 512 === 0 && performance.now() > deadline);
    };

    const redundant = (move: number, depth: number) => {
      if (depth === 0) return false;
      const face = Math.floor(move / 3);
      const last = Math.floor(path[depth - 1] / 3);
      return face === last || last === face + 3;
    };

    const phaseTwo = (corner: number, edge: number, slice: number, left: number, depth: number): boolean => {
      if (left === 0) return corner === 0 && edge === 0 && slice === 0;
      for (let k = 0; k < 10; k++) {
        const move = PHASE_TWO[k];
        if (redundant(move, depth)) continue;
        const c = this.cornerMove[corner * 10 + k];
        const e = this.edgeMove[edge * 10 + k];
        const s = this.slicePermMove[slice * 10 + k];
        if (this.cornerSlice[c * SLICE_PERMS + s] >= left) continue;
        if (this.edgeSlice[e * SLICE_PERMS + s] >= left) continue;
        path[depth] = move;
        if (phaseTwo(c, e, s, left - 1, depth + 1)) return true;
      }
      return false;
    };

    const finish = (depth: number) => {
      let cube = start;
      for (let i = 0; i < depth; i++) cube = multiply(cube, MOVES[path[i]]);
      const corner = rank(cube.cp, 0, 8);
      const edge = rank(cube.ep, 0, 8);
      const slice = rank(cube.ep, 8, 4);
      const least = Math.max(
        this.cornerSlice[corner * SLICE_PERMS + slice],
        this.edgeSlice[edge * SLICE_PERMS + slice],
      );
      const most = Math.min(limit - 1 - depth, 11);
      for (let left = least; left <= most; left++) {
        if (phaseTwo(corner, edge, slice, left, depth)) {
          best = path.slice(0, depth + left);
          limit = best.length;
          return;
        }
      }
    };

    const phaseOne = (twist: number, flip: number, slice: number, left: number, depth: number): boolean => {
      if (left === 0) {
        finish(depth);
        return enough();
      }
      for (let move = 0; move < 18; move++) {
        if (redundant(move, depth)) continue;
        if (left === 1 && IS_PHASE_TWO[move]) continue;
        const t = this.twistMove[twist * 18 + move];
        const f = this.flipMove[flip * 18 + move];
        const s = this.sliceMove[slice * 18 + move];
        if (this.twistSlice[t * SLICES + s] >= left) continue;
        if (this.flipSlice[f * SLICES + s] >= left) continue;
        path[depth] = move;
        if (phaseOne(t, f, s, left - 1, depth + 1)) return true;
      }
      return enough();
    };

    const twist = twistOf(start);
    const flip = flipOf(start);
    const slice = sliceOf((j) => start.ep[j] >= 8);
    const least = Math.max(
      this.twistSlice[twist * SLICES + slice],
      this.flipSlice[flip * SLICES + slice],
    );
    for (let depth = least; depth < limit; depth++) {
      if (phaseOne(twist, flip, slice, depth, 0)) break;
    }

    const found = best as number[] | null;
    return found && found.map((m) => FACES[Math.floor(m / 3)] + ["", "2", "'"][m % 3]);
  }
}

function readFacelets(facelets: string): Cubies | null {
  if (facelets.length !== 54) return null;
  const cube: Cubies = { cp: [], co: [], ep: [], eo: [] };

  for (const spots of CORNER_FACELETS) {
    const seen = spots.map((i) => facelets[i]);
    const turned = seen.findIndex((c) => c === "U" || c === "D");
    if (turned < 0) return null;
    const name = seen[turned] + seen[(turned + 1) % 3] + seen[(turned + 2) % 3];
    const piece = CORNER_COLORS.indexOf(name);
    if (piece < 0) return null;
    cube.cp.push(piece);
    cube.co.push(turned);
  }

  for (const spots of EDGE_FACELETS) {
    const seen = facelets[spots[0]] + facelets[spots[1]];
    const straight = EDGE_COLORS.indexOf(seen);
    const flipped = EDGE_COLORS.indexOf(seen[1] + seen[0]);
    if (straight < 0 && flipped < 0) return null;
    cube.ep.push(straight >= 0 ? straight : flipped);
    cube.eo.push(straight >= 0 ? 0 : 1);
  }

  const whole = new Set(cube.cp).size === 8 && new Set(cube.ep).size === 12;
  const twisted = cube.co.reduce((a, b) => a + b, 0) % 3 !== 0;
  const flipped = cube.eo.reduce((a, b) => a + b, 0) % 2 !== 0;
  return whole && !twisted && !flipped ? cube : null;
}
