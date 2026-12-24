import type { Metadata } from "next";
import Link from "next/link";
import { LayeredWord } from "@/components/LayeredWord";
import { ghostMark } from "@/content/mark";
import { homeModule } from "@/content/home";
import { Entrance } from "@/components/home/Entrance";
import { Thinking } from "@/components/home/Thinking";
import { TurningOver } from "@/components/home/TurningOver";
import { Annotated, MarginalNote } from "@/components/bits/MarginalNote";
import { ReflectiveCard } from "@/app/(site)/journey/_components/ReflectiveCard";
import { CertificateIndex } from "@/app/(site)/journey/_components/CertificateIndex";
import { SolveGauge } from "@/components/hobbies/SolveGauge";
import { SloshGauge } from "@/app/(site)/journey/_components/SloshGauge";
import { Colophon } from "@/components/Colophon";
import { ThemeSwitchRow } from "./SpecimenBits";
import { slot } from "@/content/skeleton";
import "@/components/home/home.css";

export const metadata: Metadata = {
  title: "Specimen strip",
  description: "Every skeleton piece, stacked for the component board.",
  robots: { index: false, follow: false },
};

/**
 * The specimen strip — the skeleton's pieces, stacked.
 *
 * The component board loads this page in four live viewports (390, 768,
 * 1440, 1920), so each piece is the real component at the real width. This
 * page holds the home family and the shared pieces; the record family (the
 * register and the record plate's thread) has its own strip at /specimen/
 * record, because the two grammars share class names and each ships its own
 * stylesheet — one document each keeps every piece rendering exactly as its
 * route renders it.
 */

function Piece({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} data-specimen={id} className="border-t border-rule pt-8">
      <p className="font-mono text-caption text-ink-muted">{label}</p>
      <div className="py-8">{children}</div>
    </section>
  );
}

export default function SpecimenStrip() {
  return (
    <main className="mx-auto max-w-page px-4 py-16 md:px-8">
      <header>
        <p className="font-mono text-caption text-ink-muted">
          SKELETON: specimen strip — the component board&rsquo;s source
        </p>
        <h1 className="display mt-4 text-display page-ink">Specimens</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          {slot("strip lede — what this page is for")}. Every piece below is
          the skeleton&rsquo;s own component; the component board frames this
          page at 390, 768, 1440 and 1920. The record family&rsquo;s pieces are
          on the{" "}
          <Link href="/specimen/record" className="link-dotted page-link text-ink">
            record strip
          </Link>
          .
        </p>
        <p className="mt-4 text-caption text-ink-muted">
          <Link href="/moodboard/components" className="link-dotted page-link text-ink">
            Back to the component board
          </Link>
        </p>
      </header>

      <Piece id="hero-wordmark" label={slot("hero wordmark — the mega display line")}>
        <h1 className="display text-mega text-ink">
          <LayeredWord opacity={ghostMark.opacity.hero} weight="medium">
            SKELETON
          </LayeredWord>
        </h1>
      </Piece>

      <Piece id="hero-lede" label={slot("hero lede — six emphasis spans")}>
        <p className="max-w-brief text-body text-ink md:text-title lg:text-heading">
          <span className="font-semibold text-accent">{homeModule.intro.name}</span>{" "}
          {homeModule.intro.stage} {homeModule.intro.place}{" "}
          <em className="hero-intro-em">{homeModule.intro.lead}</em>{" "}
          <span className="page-ink font-semibold">{homeModule.intro.focus}</span>{" "}
          {homeModule.intro.tail}
        </p>
      </Piece>

      {/* The home family renders inside the thread scope, exactly as the home
          route wraps it, so the thread's gap, pad and hue are the real ones. */}
      <div className="thread-scope">
        <Piece id="doors" label={slot("doors — the entry-point rows")}>
          <Entrance />
        </Piece>

        <Piece id="thinking-rows" label={slot("thinking rows — the thread's movements")}>
          <Thinking />
        </Piece>

        <Piece id="turning-panel" label={slot("turning panel — the disclosure and its four moves")}>
          <TurningOver />
        </Piece>
      </div>

      <Piece id="marginal-notes" label={slot("marginal notes — the bracket, the underline, the ring")}>
        <div className="max-w-measure">
          <MarginalNote note={slot("marginal note slot — the fact this note holds")}>
            <p className="text-body text-ink-secondary">
              <Annotated mark="underline">
                {slot("underlined phrase — the sentence the author stands behind")}
              </Annotated>{" "}
              The note sits beside the paragraph at the gutter width, and under
              it below 1040px.
            </p>
          </MarginalNote>
          <p className="mt-8 text-body text-ink-secondary">
            <Annotated mark="ring">00.000</Annotated>{" "}
            {slot("measured-number slot — the ring closes on a real count")}
          </p>
        </div>
      </Piece>

      <Piece id="card" label={slot("card — the record's metal face")}>
        <ReflectiveCard
          name={slot("card name")}
          role={slot("card role line")}
          status={slot("card status line")}
          school={slot("card school line")}
          recordId={slot("card record id")}
          monogram="RP"
        />
      </Piece>

      <Piece id="panel" label={slot("panel — the scans expander and its floating panel")}>
        <CertificateIndex />
      </Piece>

      <Piece id="instrument-face" label={slot("instrument face — the solve gauge and the band gauge")}>
        <div className="max-w-measure space-y-16">
          <SolveGauge
            best={15.876}
            ceiling={30}
            readout={slot("readout")}
            ceilingLabel={slot("ceiling")}
            ariaLabel="Skeleton instrument face: the solve gauge at its real scale"
          />
          <div>
            <p id="specimen-skill" className="text-small text-ink">
              {slot("skill row — the band the gauge reads")}
            </p>
            <div className="mt-4">
              <SloshGauge
                level={3}
                labelId="specimen-skill"
                evidence={slot("band evidence — what puts the skill in its band")}
              />
            </div>
          </div>
        </div>
      </Piece>

      <Piece id="theme-control" label={slot("theme control — the SquishSwitch, live")}>
        <ThemeSwitchRow />
      </Piece>

      <Piece id="colophon" label={slot("colophon — the production facts, record paper")}>
        <Colophon />
      </Piece>
    </main>
  );
}
