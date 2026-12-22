import Link from "next/link";
import { metadataFor } from "@/content/site";
import { Revised } from "@/components/Revised";
import { routeRevised } from "@/lib/updated";
import { LevelMark } from "@/components/hobbies/LevelMark";
import { MeshField } from "@/components/shell/MeshField";
import { emphasize } from "@/lib/emphasis";
import { CubeDrawing } from "@/components/hobbies/CubeDrawing";
import { SolveGauge } from "@/components/hobbies/SolveGauge";
import { StringHarmonics } from "@/components/hobbies/StringHarmonics";
import { HalftoneScan } from "@/components/certificate/HalftoneScan";
import { ReadingShelf } from "@/components/hobbies/ReadingShelf";
import { VideoSlot } from "@/components/hobbies/VideoSlot";
import {
  certificates,
  cube,
  guitar,
  hobbiesPage,
  music,
  reading,
  sketching,
  video,
} from "@/content/hobbies";
import type { HobbyLevel } from "@/content/hobbies";

export const metadata = metadataFor("/hobbies");

function EntryHead({
  id,
  title,
  level,
  hint,
}: {
  id: string;
  title: string;
  level: HobbyLevel;
  hint?: string;
}) {
  return (
    <>
      <LevelMark level={level} />
      <h2 id={id} className="display sw-arrive mt-4 text-heading text-ink">
        {title}
      </h2>
      {hint ? <p className="mt-4 text-caption text-ink-muted">{hint}</p> : null}
    </>
  );
}

export default function HobbiesPage() {
  return (
    <div data-page="hobbies" className="mx-auto max-w-page px-4 py-16 md:px-8">
      <MeshField variant="hobbies" />
      <header>
        <h1 className="display text-mega page-ink">Hobbies</h1>
        <p className="mt-4 max-w-measure text-body text-ink-secondary">
          {emphasize(hobbiesPage.lede)}
        </p>
      </header>

      {/* Rubik's cube — the one entry with a measurement to stand on. */}
      <section
        aria-labelledby="cube-heading"
        className="page-section mt-16 pt-8 md:mt-16"
      >
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <EntryHead
              id="cube-heading"
              title={cube.title}
              level={cube.level}
            />
            <div className="mt-8 space-y-4">
              {cube.body.map((paragraph) => (
                <p key={paragraph} className="text-small text-ink-secondary">
                  {emphasize(paragraph)}
                </p>
              ))}
            </div>
            <div className="mt-16">
              <SolveGauge best={15.876} ceiling={30} />
              <p className="mt-4 max-w-brief text-small text-ink-secondary">
                {cube.gaugeNote}
              </p>
            </div>
          </div>

          <div className="md:col-span-7">
            <div className="figure-frame flex aspect-square flex-col p-4 md:aspect-auto md:h-full">
              <CubeDrawing />
            </div>
          </div>
        </div>
      </section>

      {/* Guitar — the physics, which is the reason it belongs on this site. */}
      <section
        aria-labelledby="guitar-heading"
        className="page-section mt-32 pt-8"
      >
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:order-2 md:col-span-5">
            <EntryHead
              id="guitar-heading"
              title={guitar.title}
              level={guitar.level}
              hint={guitar.hint}
            />
            <div className="mt-8 space-y-4">
              {guitar.body.map((paragraph) => (
                <p key={paragraph} className="text-small text-ink-secondary">
                  {emphasize(paragraph)}
                </p>
              ))}
            </div>
            <p className="mt-8 font-mono text-caption text-ink-muted">
              {guitar.scale}
            </p>
          </div>

          <div className="md:order-1 md:col-span-7">
            <div className="figure-frame p-4 md:p-8">
              <StringHarmonics />
            </div>
          </div>
        </div>
      </section>

      {/* Sketching — two real documents and one slot that is still empty. */}
      <section
        aria-labelledby="sketching-heading"
        className="page-section mt-16 pt-8"
      >
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <EntryHead
              id="sketching-heading"
              title={sketching.title}
              level={sketching.level}
              hint={sketching.hint}
            />
            <div className="mt-8 space-y-4">
              {sketching.body.map((paragraph) => (
                <p key={paragraph} className="text-small text-ink-secondary">
                  {emphasize(paragraph)}
                </p>
              ))}
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 md:col-span-8">
            {certificates.map((scan) => (
              <figure key={scan.image} className="border border-rule bg-surface">
                <HalftoneScan
                  src={scan.image}
                  alt={scan.alt}
                  aspect={scan.aspect}
                >
                  <a
                    href={scan.image}
                    target="_blank"
                    rel="noreferrer"
                    className="link-dotted page-link absolute bottom-0 right-0 inline-flex min-h-11 items-center border-l border-t border-rule bg-canvas px-4 py-2 text-small text-ink"
                  >
                    Open the scan
                  </a>
                </HalftoneScan>
                <figcaption className="border-t border-rule px-4 py-4">
                  <p className="text-small text-ink">{scan.award}</p>
                  <p className="mt-2 text-caption text-ink-secondary">
                    {scan.body}, {scan.date}
                  </p>
                  <p className="mt-2 text-caption text-ink-muted">{scan.note}</p>
                </figcaption>
              </figure>
            ))}
            <div className="border border-dashed border-rule-strong p-8 sm:col-span-2">
              <p className="text-title text-ink">{sketching.slots.heading}</p>
              <p className="mt-4 max-w-brief text-small text-ink-secondary">
                {sketching.slots.body}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Music — the radio itself is the dock at the bottom of every page. */}
      <section
        aria-labelledby="music-heading"
        className="page-section mt-32 pt-8"
      >
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-8">
            <EntryHead
              id="music-heading"
              title={music.title}
              level={music.level}
              hint={music.hint}
            />
            <div className="mt-8 space-y-4">
              {music.body.map((paragraph) => (
                <p key={paragraph} className="text-small text-ink-secondary">
                  {emphasize(paragraph)}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Reading — the shelf exists; the books are on /library, the notes are owed. */}
      <section
        aria-labelledby="reading-heading"
        className="page-section mt-16 pt-8"
      >
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:order-2 md:col-span-5">
            <EntryHead
              id="reading-heading"
              title={reading.title}
              level={reading.level}
            />
            <div className="mt-8 space-y-4">
              {reading.body.map((paragraph) => (
                <p key={paragraph} className="text-small text-ink-secondary">
                  {emphasize(paragraph)}
                </p>
              ))}
            </div>
          </div>

          <div className="md:order-1 md:col-span-7">
            <ReadingShelf entries={reading.entries} />
          </div>
        </div>
      </section>

      {/* Video and presentations — capability stated, showreel not invented. */}
      <section
        aria-labelledby="video-heading"
        className="page-section mt-16 pt-8"
      >
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <EntryHead
              id="video-heading"
              title={video.title}
              level={video.level}
            />
            <div className="mt-8 space-y-4">
              {video.body.map((paragraph) => (
                <p key={paragraph} className="text-small text-ink-secondary">
                  {emphasize(paragraph)}
                </p>
              ))}
            </div>
          </div>

          <div className="md:col-span-8">
            <VideoSlot heading={video.slot.heading} body={video.slot.body} />
          </div>
        </div>
      </section>

      <p className="page-rule mt-16 border-t pt-8 text-small text-ink-secondary">
        The rest of the record, including the results and the work experience,
        is on the{" "}
        <Link href="/profile" className="link-dotted page-link text-ink">
          profile
        </Link>
        .
      </p>

      <div className="mt-4">
        <Revised iso={routeRevised("/hobbies")} />
      </div>
    </div>
  );
}
