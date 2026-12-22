"use client";

import type { CSSProperties } from "react";
import "./slosh.css";

export type SloshLevel = 1 | 2 | 3;

export const SLOSH_BANDS: Record<SloshLevel, string> = {
  1: "Exploring",
  2: "Familiar",
  3: "Practised",
};

/**
 * One skill on a scale with three calibrated bands. The level is a position on
 * that scale, not a colour: a meter, read out as a value, with the evidence as
 * the value text. It is not a control — nothing here takes a click, a Tab stop
 * or a role that implies one.
 */
export function SloshGauge({
  level,
  labelId,
  evidence,
  index = 0,
}: {
  level: SloshLevel;
  labelId: string;
  evidence: string;
  index?: number;
}) {
  const style = { "--level": level, "--i": index } as CSSProperties;
  return (
    <div
      role="meter"
      aria-labelledby={labelId}
      aria-valuemin={1}
      aria-valuemax={3}
      aria-valuenow={level}
      aria-valuetext={`${SLOSH_BANDS[level]}. ${evidence}`}
      className="slosh"
      style={style}
    >
      <span className="slosh-scale hw-well" aria-hidden="true">
        <span className="slosh-fill" />
        <span className="slosh-tick" />
      </span>
      <span aria-hidden="true" className="slosh-word">
        {SLOSH_BANDS[level]}
      </span>
    </div>
  );
}
