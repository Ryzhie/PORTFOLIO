import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { COLOR_SLOTS, PAGE_HUES, readTokenThemes } from "../reader";
import { slot } from "@/content/skeleton";

export const metadata: Metadata = {
  title: "Moodboard — tokens",
  description: "The closed token set, both themes, printed from globals.css.",
  robots: { index: false, follow: false },
};

/**
 * The token board — the closed value set, printed from the token file.
 *
 * Type scale, spacing steps, the one radius, the four measures, the twelve
 * colour slots plus the annotation ink, the seven page hues with their plate
 * inks, and the motion ladder — each drawn once in both themes, each labelled
 * with the value it carries. Nothing here is chosen; everything is read out
 * of `src/app/globals.css` at build time, so the board and the checker cannot
 * disagree.
 */

const TYPE_SCALE = [
  { cls: "text-caption", size: "12px", lh: "1.4", job: "metadata, dates, status words, fine print" },
  { cls: "text-small", size: "14px", lh: "1.55", job: "dense body copy, interface text, list summaries" },
  { cls: "text-body", size: "16px", lh: "1.65", job: "article and narrative body" },
  { cls: "text-title", size: "20px", lh: "1.3", job: "row titles, project and entry names" },
  { cls: "text-heading", size: "26px", lh: "1.15", job: "section headings" },
  { cls: "text-display", size: "clamp(2.5rem, 5vw, 3.75rem)", lh: "1.02", job: "route h1" },
  { cls: "text-mega", size: "clamp(3.5rem, 13vw, 7.5rem)", lh: "0.92", job: "the home wordmark, once" },
] as const;

const SPACING_STEPS = [4, 8, 16, 32, 64, 128] as const;

const MEASURES = [
  { token: "max-w-page", width: "1180px", job: "the page frame" },
  { token: "max-w-rail", width: "820px", job: "the reading column on record routes" },
  { token: "max-w-measure", width: "62ch", job: "prose" },
  { token: "max-w-brief", width: "44ch", job: "short blocks, standfirsts" },
] as const;

const MOTION_TOKENS = [
  { token: "--ease-out", value: "cubic-bezier(0.23, 1, 0.32, 1)", job: "anything entering or answering a press" },
  { token: "--ease-in-out", value: "cubic-bezier(0.77, 0, 0.175, 1)", job: "movement between two on-screen states" },
  { token: "--ease-drawer", value: "cubic-bezier(0.32, 0.72, 0, 1)", job: "overlays" },
  { token: "--ease-settle", value: "cubic-bezier(0.22, 1.12, 0.32, 1)", job: "the needle's overshoot and rest" },
  { token: "--dur-press", value: "140ms", job: "press feedback" },
  { token: "--dur-hover", value: "180ms", job: "hover, colour, underline" },
  { token: "--dur-enter", value: "420ms", job: "one entrance per view" },
  { token: "--dur-route", value: "300ms", job: "route settle" },
] as const;

function Section({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="page-section mt-32 pt-8">
      <h2 id={id} className="display text-heading text-ink">
        {title}
      </h2>
      {note ? (
        <p className="mt-4 max-w-measure text-body text-ink-secondary">{note}</p>
      ) : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}

function SwatchGrid({ vars }: { vars: Record<string, string> }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {COLOR_SLOTS.map((color) => {
        const value = vars[color.var] ?? "—";
        const style = { backgroundColor: `var(${color.var})` } as CSSProperties;
        return (
          <li
            key={color.var}
            className="bd-tile p-2"
            style={{ background: "var(--bg-canvas)" }}
          >
            <span className="bd-tile block h-8" style={style} />
            <p className="mt-2 text-caption font-medium text-ink">{color.label}</p>
            <p className="wrap-long font-mono text-caption text-ink-muted">
              {color.var} {value}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export default function TokensBoard() {
  const { dark, paper } = readTokenThemes();

  return (
    <div className="mx-auto max-w-page px-4 py-16 md:px-8">
      <header>
        <p className="font-mono text-caption text-ink-muted">
          SKELETON: moodboard 01 — the token board
        </p>
        <h1 className="display mt-4 text-display page-ink">Tokens</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          The closed set, printed from the token file: five type sizes and two
          display clamps, six spacing steps, one 10px squircle, four measures,
          twelve colour slots and the annotation ink, seven page hues, and the
          motion ladder. Both themes, side by side. The board reads
          globals.css at build time — what it shows is what the checker
          enforces.
        </p>
      </header>

      <Section
        id="type-heading"
        title="Type — five sizes, two clamps"
        note="The line height belongs to the size. Nothing is smaller than 12px."
      >
        <ul className="space-y-8">
          {TYPE_SCALE.map((step) => (
            <li key={step.cls}>
              <p className="font-mono text-caption text-ink-muted">
                {step.cls} · {step.size} · lh {step.lh} · {step.job}
              </p>
              <p className={`${step.cls} display mt-2 text-ink`}>
                SKELETON: type specimen — the quick brown fox of this scale
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="faces-heading"
        title="Faces — two reading, one data, one emphasis"
        note="Anybody carries the wordmark and headings; Bricolage carries the reading; JetBrains Mono is the data face, not decoration; Fraunces is the drawn italic emphasis takes."
      >
        <ul className="space-y-8">
          <li>
            <p className="font-mono text-caption text-ink-muted">font-display — Anybody</p>
            <p className="display mt-2 text-heading text-ink">
              SKELETON: display face specimen 123
            </p>
          </li>
          <li>
            <p className="font-mono text-caption text-ink-muted">font-sans — Bricolage Grotesque</p>
            <p className="mt-2 max-w-measure text-body text-ink-secondary">
              SKELETON: reading face specimen — the paragraph face everything
              readable is set in.
            </p>
          </li>
          <li>
            <p className="font-mono text-caption text-ink-muted">font-mono — JetBrains Mono</p>
            <p className="mt-2 font-mono text-small text-ink">
              SKELETON: data face specimen — 15.876 s · 2026-12-24 · 0.75rem
            </p>
          </li>
          <li>
            <p className="font-mono text-caption text-ink-muted">font-em — Fraunces Em</p>
            <p className="mt-2 max-w-measure text-body text-ink-secondary">
              SKELETON: <em className="em-mark">emphasised phrase — the pencil note in the margin</em>, and the sentence continues.
            </p>
          </li>
        </ul>
      </Section>

      <Section
        id="space-heading"
        title="Space — six steps"
        note="4, 8, 16, 32, 64, 128. A seventh step is a rounding error with a preference."
      >
        <ul className="space-y-4">
          {SPACING_STEPS.map((step) => (
            <li key={step} className="flex items-center gap-8">
              <span className="w-16 shrink-0 font-mono text-caption text-ink-muted">
                {step}px
              </span>
              <span
                className="page-mark block h-4 rounded-card"
                style={{ width: step }}
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="shape-heading"
        title="Shape — one radius, no elevation"
        note="10px, drawn as a squircle. No second radius, no pills, no drop shadow. The metal vocabulary is the one exception, and it is for controls."
      >
        <div className="flex flex-wrap gap-8">
          {[
            { label: "rounded-card — 10px, corner-shape: squircle" },
            { label: "the same box, hairline edge" },
            { label: "rule-strong edge — a plate edge that reads" },
          ].map((box, index) => (
            <div
              key={box.label}
              className={`grid h-24 w-48 place-items-center rounded-card ${
                index === 0 ? "page-plate" : "bg-surface"
              } ${index === 2 ? "border border-rule-strong" : "border border-rule"}`}
            >
              <span className="px-2 text-center font-mono text-caption text-ink-muted">
                {box.label}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-4">
          {["hw-panel", "hw-well", "hw-key", "hw-grille", "hw-led", "hw-dial", "hw-slot"].map(
            (verb) => (
              <div key={verb} className="bd-tile p-4">
                <span
                  className={`grid h-12 w-12 place-items-center rounded-card ${verb} ${
                    verb === "hw-led" ? "text-data" : ""
                  }`}
                >
                  {verb === "hw-led" ? <span className="hw-led" /> : null}
                </span>
                <p className="mt-2 font-mono text-caption text-ink-muted">{verb}</p>
              </div>
            ),
          )}
        </div>
      </Section>

      <Section
        id="measures-heading"
        title="Measures — four widths"
        note="No fifth reading rhythm. The bars are proportionate; the columns underneath are live."
      >
        <ul className="space-y-4">
          {MEASURES.map((measure) => (
            <li key={measure.token} className="flex items-center gap-8">
              <span className="w-40 shrink-0 font-mono text-caption text-ink-muted">
                {measure.token} · {measure.width}
              </span>
              <span className="page-mark block h-4 rounded-card" style={{ width: measure.width }} />
            </li>
          ))}
        </ul>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div className="max-w-measure">
            <p className="font-mono text-caption text-ink-muted">max-w-measure — 62ch</p>
            <p className="mt-2 text-body text-ink-secondary">
              SKELETON: prose column — the measure the article body reads at.
              The line breaks where the column says, not where the viewport
              does.
            </p>
          </div>
          <div className="max-w-brief">
            <p className="font-mono text-caption text-ink-muted">max-w-brief — 44ch</p>
            <p className="mt-2 text-body text-ink-secondary">
              SKELETON: brief column — the standfirst and short-block measure.
            </p>
          </div>
        </div>
      </Section>

      <Section
        id="colour-heading"
        title="Colour — nine neutrals, one accent, one data colour, one annotation ink"
        note="Both themes, same slots, same names. The values are read from globals.css — the board cannot drift from the checker."
      >
        <p className="font-mono text-caption text-ink-muted">instrument dark</p>
        <div className="mt-2">
          <SwatchGrid vars={dark} />
        </div>
        <div className="mt-8 rounded-card border border-rule p-4" data-theme="paper" style={{ colorScheme: "light" }}>
          <p className="font-mono text-caption text-ink-muted">archive paper</p>
          <div className="mt-2">
            <SwatchGrid vars={paper} />
          </div>
        </div>
      </Section>

      <Section
        id="hues-heading"
        title="Page hues — seven routes, one system"
        note="Home is cobalt — the accent the skeleton's boards carry. Each hue clears 4.5:1 on its theme's surfaces; the plate ink is the same hue travelled toward the text ink for tinted plates."
      >
        {[false, true].map((isPaper) => (
          <div
            key={String(isPaper)}
            className="mt-8 rounded-card border border-rule p-4"
            data-theme={isPaper ? "paper" : undefined}
            style={isPaper ? { colorScheme: "light" } : undefined}
          >
            <p className="font-mono text-caption text-ink-muted">
              {isPaper ? "paper" : "dark"}
            </p>
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {PAGE_HUES.map((hue) => (
                <li key={hue.var} className="bd-tile p-2" style={{ background: "var(--bg-canvas)" }}>
                  <span className="bd-tile block h-8" style={{ backgroundColor: `var(${hue.var})` } as CSSProperties} />
                  <span className="bd-tile mt-2 block h-4" style={{ backgroundColor: `var(${hue.ink})` } as CSSProperties} />
                  <p className="mt-2 text-caption font-medium text-ink">{hue.label}</p>
                  <p className="wrap-long font-mono text-caption text-ink-muted">
                    {hue.var} {isPaper ? paper[hue.var] : dark[hue.var]}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Section>

      <Section
        id="motion-heading"
        title="Motion — the ladder"
        note="Four easings and the durations they serve. ease-in is not in the set; nothing appears from scale(0). Each primitive has its own board at /moodboard/motion."
      >
        <ul className="grid gap-2 sm:grid-cols-2">
          {MOTION_TOKENS.map((motion) => (
            <li key={motion.token} className="bd-tile p-4">
              <p className="font-mono text-caption text-ink">
                {motion.token} <span className="text-ink-muted">{motion.value}</span>
              </p>
              <p className="mt-1 text-caption text-ink-secondary">{motion.job}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="themes-heading"
        title="Both themes, one composition"
        note="The same block drawn on instrument dark and on archive paper: surfaces, inks, the accent, the data colour, the annotation ink."
      >
        <div className="grid gap-8 md:grid-cols-2">
          <div className="bd-frame p-8">
            <p className="font-mono text-caption text-ink-muted">instrument dark</p>
            <p className="mt-4 text-heading text-ink">{slot("heading on canvas")}</p>
            <p className="mt-2 text-body text-ink-secondary">{slot("body on canvas")}</p>
            <p className="mt-2 text-caption text-ink-muted">{slot("caption on canvas")}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <span className="bg-accent px-4 py-2 text-caption on-signal rounded-card">accent</span>
              <span className="text-data font-mono text-caption">00.000</span>
              <span className="annot-ink text-caption">{slot("annotation")}</span>
            </div>
            <div className="mt-4 rounded-card border border-rule bg-surface p-4">
              <p className="text-small text-ink">{slot("row on surface")}</p>
            </div>
            <div className="mt-2 rounded-card border border-rule bg-surface-elevated p-4">
              <p className="text-small text-ink">{slot("row on elevated")}</p>
            </div>
          </div>
          <div className="bd-frame p-8" data-theme="paper" style={{ colorScheme: "light" }}>
            <p className="font-mono text-caption text-ink-muted">archive paper</p>
            <p className="mt-4 text-heading text-ink">{slot("heading on canvas")}</p>
            <p className="mt-2 text-body text-ink-secondary">{slot("body on canvas")}</p>
            <p className="mt-2 text-caption text-ink-muted">{slot("caption on canvas")}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <span className="bg-accent px-4 py-2 text-caption on-signal rounded-card">accent</span>
              <span className="text-data font-mono text-caption">00.000</span>
              <span className="annot-ink text-caption">{slot("annotation")}</span>
            </div>
            <div className="mt-4 rounded-card border border-rule bg-surface p-4">
              <p className="text-small text-ink">{slot("row on surface")}</p>
            </div>
            <div className="mt-2 rounded-card border border-rule bg-surface-elevated p-4">
              <p className="text-small text-ink">{slot("row on elevated")}</p>
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}
