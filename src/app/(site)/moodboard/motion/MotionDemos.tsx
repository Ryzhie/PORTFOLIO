"use client";

import { type CSSProperties, useState } from "react";
import { useExperienceSettings } from "@/components/ExperienceSettingsProvider";
import { Annotated } from "@/components/bits/MarginalNote";

/**
 * The motion board's demos.
 *
 * Every tile is the site's own motion, shown in a controlled loop: the
 * durations and easings are the token values, the classes are the components'
 * own classes, and the loop is the board's one licence — the site itself
 * keeps idle at zero. Pause stops every loop; reduced motion stops them too,
 * leaving each primitive drawn.
 */

const HUE_PAGES = [
  "home",
  "about",
  "projects",
  "explorations",
  "gallery",
  "journey",
  "socials",
] as const;

function Tile({
  name,
  spec,
  children,
  interactive,
}: {
  name: string;
  spec: string;
  children: React.ReactNode;
  interactive?: boolean;
}) {
  return (
    <li className="bd-tile">
      <div className="p-4 pb-2">
        <p className="font-mono text-caption text-ink">{name}</p>
        <p className="mt-1 font-mono text-caption text-ink-muted">{spec}</p>
        {!interactive ? (
          <p className="mt-1 text-caption text-ink-muted">
            Looping — pause at the board&rsquo;s head.
          </p>
        ) : (
          <p className="mt-1 text-caption text-ink-muted">
            Interactive — this one answers a hand.
          </p>
        )}
      </div>
      <div className="bd-stage m-4 mt-2 grid min-h-40 place-items-center rounded-card border border-rule p-4">
        {children}
      </div>
    </li>
  );
}

export function MotionBoard() {
  const [run, setRun] = useState(true);
  const [hueIndex, setHueIndex] = useState(0);
  const { toggleTheme } = useExperienceSettings();

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          data-pressable
          onClick={() => setRun((value) => !value)}
          className="hw-key inline-flex min-h-11 items-center rounded-card border border-rule px-4 py-2 text-small text-ink"
        >
          {run ? "Pause every loop" : "Run every loop"}
        </button>
        <p className="font-mono text-caption text-ink-muted">
          {run ? "loops on — the board's one licence" : "loops off — everything drawn"}
        </p>
      </div>

      <ul className={`mt-8 grid gap-8 md:grid-cols-2 ${run ? "bd-run" : ""}`}>
        <Tile name="MP-01 · rail draw" spec="scaleY 0→1 · --ease-in-out · the thread and register rails">
          <div className="flex h-32 items-stretch gap-16">
            <div className="bd-rail-track">
              <span className="bd-rail-fill" />
            </div>
            <div className="flex flex-col justify-between py-1">
              <span className="text-caption text-ink-muted">start</span>
              <span className="text-caption text-ink-muted">fill</span>
              <span className="text-caption text-ink-muted">end</span>
            </div>
          </div>
        </Tile>

        <Tile name="MP-02 · reveal" spec="word-rise 620ms --ease-out · 55ms a word, capped at 20">
          <p className="max-w-brief text-heading text-ink">
            {["SKELETON:", "reveal", "specimen", "words"].map((word, index) => (
              <span
                key={word}
                className="bd-word mr-2"
                style={{ "--word-index": index } as CSSProperties}
              >
                {word}
              </span>
            ))}
          </p>
        </Tile>

        <Tile name="MP-03 · stagger" spec="40ms a step · the seam's contents, the register's rows">
          <ul className="w-full max-w-brief">
            {[0, 1, 2, 3].map((index) => (
              <li
                key={index}
                className="bd-step border-b border-rule py-2 text-small text-ink-secondary"
                style={{ "--step-index": index } as CSSProperties}
              >
                SKELETON: stagger row {String(index + 1).padStart(2, "0")}
              </li>
            ))}
          </ul>
        </Tile>

        <Tile name="MP-04 · hover" spec="180ms --dur-hover · ink, rule and underline answer together">
          <div className="w-full max-w-brief">
            <a href="#motion-heading" className="page-row block border-t border-rule py-4">
              <span className="page-row-ink block text-title font-medium text-ink">
                SKELETON: hover row — the whole row is the target
              </span>
            </a>
            <p className="mt-4">
              <a href="#motion-heading" className="link-dotted page-link text-small text-ink">
                SKELETON: dotted link — the underline answers
              </a>
            </p>
          </div>
        </Tile>

        <Tile name="MP-05 · press" spec="scale(0.97) · 140ms --ease-out · nothing scales from zero">
          <button
            type="button"
            data-pressable
            className="hw-key inline-flex min-h-11 items-center rounded-card border border-rule px-4 py-2 text-small text-ink"
          >
            SKELETON: press me — the key travels
          </button>
        </Tile>

        <Tile name="MP-06 · transition" spec="theme flip · page-hue settle 240ms --ease-out" interactive>
          <div className="flex flex-col items-center gap-8">
            <button
              type="button"
              data-pressable
              onClick={() => toggleTheme()}
              className="hw-key inline-flex min-h-11 items-center rounded-card border border-rule px-4 py-2 text-small text-ink"
            >
              Flip the page&rsquo;s theme — the real switch
            </button>
            <div
              className="flex flex-wrap items-center justify-center gap-4 rounded-card border border-rule p-4"
              data-page={HUE_PAGES[hueIndex]}
            >
              <span className="page-ink text-title font-medium">page hue settles</span>
              <span className="page-mark block h-4 w-16 rounded-card" />
              <button
                type="button"
                data-pressable
                onClick={() => setHueIndex((index) => (index + 1) % HUE_PAGES.length)}
                className="rule-all bg-surface px-4 py-2 text-caption text-ink"
              >
                next hue · {HUE_PAGES[hueIndex]}
              </button>
            </div>
          </div>
        </Tile>

        <Tile name="MP-07 · settle" spec="needle-settle 420ms --ease-settle · overshoot 1.048, recede 0.984">
          <div className="relative h-16 w-full max-w-brief">
            <div className="hw-scale absolute inset-x-0 bottom-0" />
            <span
              className="bd-needle"
              style={{ "--needle-travel": "160px", left: "16px" } as CSSProperties}
            />
            <span className="hw-readout absolute bottom-8 left-16 text-caption">
              SKELETON: readout
            </span>
          </div>
        </Tile>

        <Tile name="MP-08 · boot line" spec="scaleX 0→1 · 240ms --ease-rule · the horizon the field parts along">
          <div className="relative h-16 w-full">
            <span className="bd-boot-line absolute inset-x-0 top-1/2 h-px" />
          </div>
        </Tile>

        <Tile name="MN-1 · marginalia draw" spec="bracket stem draws, note fades as one block · 420ms --ease-rule">
          <div className="annotated-block w-full max-w-brief">
            <p className="text-small text-ink-secondary">
              SKELETON: annotated paragraph — the note hangs beside it.
            </p>
            <p className="marginal-note text-small">
              <svg
                className="annot-bracket bd-annot-path"
                viewBox="0 0 10 60"
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M8.4 2 L2.4 3.6 L2.9 30 L2.4 56.4 L8.4 58" pathLength={1} />
              </svg>
              <span className="annot-text">SKELETON: marginal note slot</span>
            </p>
          </div>
        </Tile>

        <Tile name="MN-2 · ring close" spec="the at-rest gap closes on intent · 180ms --ease-rule" interactive>
          <p className="max-w-brief text-body text-ink-secondary">
            <Annotated mark="ring">SKELETON: measured value</Annotated> — hover
            or focus the phrase: the ring closes its overshoot gap.
          </p>
        </Tile>
      </ul>
    </div>
  );
}
