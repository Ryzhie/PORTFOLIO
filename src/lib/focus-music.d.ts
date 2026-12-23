export type StationName = "warm" | "blue" | "keys" | "drift" | "night";

export interface FocusMusicOptions {
  /** 0..1, applied through a perceptual curve. Default 0.7. */
  volume?: number;
  /** Share an existing AudioContext instead of creating one. */
  audioContext?: AudioContext;
  /** Seconds a station holds before Scan moves on. Default 70. */
  dwell?: number;
}

export interface FocusMusic {
  /** Jump straight to a station. Returns false if it deferred to a gesture. */
  play(name: StationName): boolean;
  /** 0..1 across the dial. Static between stations. */
  tune(position: number): boolean;
  /** Walk the dial from station to station on its own. */
  setAuto(on: boolean, opts?: { dwell?: number }): boolean;
  stop(): void;
  setVolume(v: number): number;
  /** Fires once per stop(), after the fade, with the station that ended. */
  onEnded(fn: (name: StationName | null) => void): () => void;
  destroy(): void;
  readonly playing: boolean;
  readonly current: StationName | null;
  readonly volume: number;
  readonly position: number;
  readonly auto: boolean;
  readonly context: AudioContext | null;
  readonly analyser: AnalyserNode | null;
  readonly stations: StationName[];
}

export function create(opts?: FocusMusicOptions): FocusMusic;

/** The mài clock's second tempo input: the beat each station plays, in BPM,
 *  read from the pieces' own beat constants. `null` = ametric (no beat to
 *  take): keys and drift never land on a beat by design. */
export const PIECE_TEMPO: Record<StationName, number | null>;
