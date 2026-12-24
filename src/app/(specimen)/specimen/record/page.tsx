import type { Metadata } from "next";
import Link from "next/link";
import { projects } from "@/content/projects";
import { ProjectRegister } from "@/components/projects/ProjectRegister";
import { RecordPlate } from "@/components/projects/RecordPlate";
import { RecordSections } from "@/components/projects/RecordSections";
import { ProgressBand } from "@/components/projects/ProgressBand";
import { WhatIHave } from "@/components/projects/WhatIHave";
import { RegisterHeader } from "@/components/projects/RegisterHeader";
import { slot } from "@/content/skeleton";

export const metadata: Metadata = {
  title: "Specimen strip — record",
  description: "The register and the record plate's thread, for the component board.",
  robots: { index: false, follow: false },
};

/**
 * The record strip — the register and the record plate's thread, stacked.
 *
 * The record family ships its own stylesheet with class names the home
 * thread shares, so it gets its own strip document and the component board
 * frames it separately. Every piece here is the skeleton routes' own
 * component with labelled slots.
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

export default function RecordStrip() {
  const record = projects[1] ?? projects[0];

  return (
    <main className="mx-auto max-w-page px-4 py-16 md:px-8">
      <header>
        <p className="font-mono text-caption text-ink-muted">
          SKELETON: record strip — the component board&rsquo;s record source
        </p>
        <h1 className="display mt-4 text-display page-ink">Record pieces</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          {slot("record strip lede — what this page is for")}. The register
          masthead, the register rows, the record plate and its thread with the
          folio, the progress band, and the holding block.
        </p>
        <p className="mt-4 text-caption text-ink-muted">
          <Link href="/moodboard/components" className="link-dotted page-link text-ink">
            Back to the component board
          </Link>
          {" · "}
          <Link href="/specimen" className="link-dotted page-link text-ink">
            The home family&rsquo;s strip
          </Link>
        </p>
      </header>

      <Piece id="register-header" label={slot("register masthead — the plate the register opens on")}>
        <RegisterHeader />
      </Piece>

      <Piece id="register" label={slot("register rows — the rail, the nodes, the marginal facts")}>
        <ProjectRegister entries={projects} />
      </Piece>

      <Piece id="record-plate" label={slot("record plate and thread — the plate, the folio, the sections")}>
        <RecordPlate entry={record} />
        <div className="mt-16">
          <RecordSections entry={record} />
        </div>
      </Piece>

      <Piece id="progress-band" label={slot("progress band — the honest phase, its named slots, the verification day")}>
        {projects[0]?.progress ? <ProgressBand entry={projects[0]} /> : null}
      </Piece>

      <Piece id="holding" label={slot("holding block — the artefact, or what is missing")}>
        {record.holding ? <WhatIHave entry={record} /> : null}
      </Piece>
    </main>
  );
}
