import type { CSSProperties, FC } from "react";

/* Types for the vendored React Bits component: the source ships as plain JSX,
   and its own destructuring defaults make `imageSrc`, `text` and `style`
   required in the inferred signature. They are optional in practice. */
export type MetallicPaintProps = {
  imageSrc?: string;
  text?: string;
  fontFamily?: string;
  fontWeight?: number;
  color?: string;
  backgroundColor?: string;
  density?: number;
  softness?: number;
  dispersion?: number;
  distortion?: number;
  edgeBend?: number;
  angle?: number;
  speed?: number;
  scale?: number;
  rotation?: number;
  mouseTilt?: number;
  lightMode?: boolean;
  intro?: boolean;
  paused?: boolean;
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

declare const MetallicPaint: FC<MetallicPaintProps>;
export default MetallicPaint;
