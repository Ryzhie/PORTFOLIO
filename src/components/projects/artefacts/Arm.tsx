"use client";

import { useCallback, useRef } from "react";
import { useBeat } from "./quiet";
import { ARM, ARM_VIEW, CABLE, COLLAR_MARKS, HEAD_BODY, SCREWS, TIP } from "./armShape";

const [tipX, tipY, tipA, tipB] = TIP;

/**
 * Record 04's bench arm. The collar on the head turns a quarter at a time;
 * everything else is still, which is the honest state of that entry — the
 * parts are on the bench, the machine is not finished.
 */
export function Arm() {
  const svg = useRef<SVGSVGElement>(null);
  const turned = useRef(0);

  const wrist = useCallback(() => {
    const collar = svg.current?.querySelector<SVGGElement>("[data-roll]");
    if (!collar) return undefined;
    turned.current += 90;
    collar.style.transform = `rotate(${turned.current}deg)`;
    return undefined;
  }, []);

  useBeat(svg, wrist);

  return (
    <svg ref={svg} className="af" viewBox={ARM_VIEW} aria-hidden="true">
      {ARM.map((face, i) => (
        <path key={i} data-f={face.t} d={face.d} />
      ))}
      <path data-rule data-muted d={CABLE} />
      {SCREWS.map(([x, y], i) => (
        <circle key={i} data-dot cx={x} cy={y} r="1.8" />
      ))}
      <path data-f="r" d={HEAD_BODY} />
      <g transform={`translate(${tipX} ${tipY})`}>
        <ellipse data-f="t" rx={tipA} ry={tipB} />
        <g transform={`scale(${tipA} ${tipB})`}>
          <g data-roll>
            {COLLAR_MARKS.map((d, i) => (
              <path key={i} data-rule d={d} />
            ))}
          </g>
        </g>
        <circle data-dot r="0.16" />
      </g>
    </svg>
  );
}
