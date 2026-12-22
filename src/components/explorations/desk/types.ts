export type ArtefactId = "cube" | "hand" | "guitar" | "laptop";

/** A rectangle in viewport pixels. */
export interface ScreenRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
