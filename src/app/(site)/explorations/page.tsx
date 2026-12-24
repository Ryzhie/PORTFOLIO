import Link from "next/link";
import { metadataFor, siteConfig } from "@/content/site";
import { ArtefactsDesk } from "@/components/explorations/desk/ArtefactsDesk";
import {
  ExplorationsEntries,
  ExplorationsHeader,
} from "@/components/explorations/ExplorationsIndex";
import { MeshField } from "@/components/shell/MeshField";
import { Revised } from "@/components/Revised";
import { routeRevised } from "@/lib/updated";
import { LevelMark } from "@/components/hobbies/LevelMark";
import { SolveGauge } from "@/components/hobbies/SolveGauge";
import { HalftoneScan } from "@/components/certificate/HalftoneScan";
import { ReadingShelf } from "@/components/hobbies/ReadingShelf";
import { VideoSlot } from "@/components/hobbies/VideoSlot";
import { emphasize } from "@/lib/emphasis";
import { Annotated, MarginalNote } from "@/components/bits/MarginalNote";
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

export const metadata = metadataFor("/explorations");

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
      <h3 id={id} className="display sw-arrive mt-4 text-heading text-ink">
        {title}
      </h3>
      {hint ? <p className="mt-4 text-caption text-ink-muted">{hint}</p> : null}
    </>
  );
}

export default function ExplorationsPage() {
  const spotify = siteConfig.links.find((link) => link.label === "Spotify");

  return (
    <div data-page="explorations">
      <MeshField variant="explorations" />
      <div className="mx-auto max-w-rail ed3-rail px-4 pt-16 md:px-8">
        <ExplorationsHeader />
      </div>

      {/* The desk keeps its own track — the sticky canvas, the pause on exit —
          and carries the page's anchor, so a link from the record below walks
          up to it. */}
      <div id="desk" className="scroll-mt-24">
        <ArtefactsDesk />
      </div>

      <div className="mx-auto max-w-rail ed3-rail px-4 pt-8 md:px-8 md:pt-16">
        <ExplorationsEntries />
      </div>

      {/* Hobbies, absorbed. The desk keeps the objects (the cube, the guitar,
          the laptop render here once); what joined from the old page is the
          record: the measurement, the physics in words, the scans, the shelf
          and the slots. One page, one hue, one field. */}
      <section
        id="hobbies"
        aria-labelledby="hobbies-heading"
        className="mx-auto max-w-rail ed3-rail px-4 pt-8 pb-16 md:px-8"
      >
        {/* A plain div: the section's own aria-labelledby already names this
            ground, and a second <header> tag here reads as a third banner to
            anyone auditing the page's landmarks. */}
        <div className="pt-8">
          <h2 id="hobbies-heading" className="display sw-arrive text-mega page-ink scroll-mt-24">
            Hobbies
          </h2>
          <p className="mt-4 max-w-measure text-body text-ink-secondary">
            {emphasize(hobbiesPage.lede)}
          </p>
          {/* The level words are the record's own taxonomy; the hobby
              headings and paragraphs are skeleton slots. */}
        </div>

        {/* Rubik's cube — the one entry with a measurement to stand on. The
            cube itself is the desk above; this keeps the record, so the object
            never renders twice in one visit. */}
        <section
          aria-labelledby="cube-heading"
          className="page-section mt-16 pt-8"
        >
          <EntryHead
            id="cube-heading"
            title={cube.title}
            level={cube.level}
          />
          <div className="mt-8">
            <MarginalNote note="SKELETON: marginal note slot — the fact this note holds.">
              <p className="max-w-measure text-small text-ink-secondary">
                <Annotated mark="underline">
                  SKELETON: underlined phrase — the sentence the author stands
                  behind.
                </Annotated>{" "}
                <Annotated mark="ring">00</Annotated>{" "}
                SKELETON: measured-number slot — the ring closes on a real count
                when the record fills.
              </p>
            </MarginalNote>
          </div>
          <p className="mt-4 max-w-measure text-small text-ink-secondary">
            {emphasize(cube.body[1])}
          </p>
          <div className="mt-16 max-w-measure">
            <SolveGauge
              best={15.876}
              ceiling={30}
              readout="SKELETON: readout"
              ceilingLabel="SKELETON: ceiling"
              ariaLabel="Skeleton instrument face: the solve gauge at its real scale"
            />
            <p className="mt-8 max-w-brief text-small text-ink-secondary">
              SKELETON: gauge caption — the line under the instrument face,
              pointing at the{" "}
              <a href="#desk" className="link-dotted page-link text-ink">
                desk
              </a>
              .
            </p>
          </div>
        </section>

        {/* Guitar — the physics, which is the reason it belongs on this site.
            The playable guitar is the desk above; this keeps the words. */}
        <section
          aria-labelledby="guitar-heading"
          className="page-section mt-32 pt-8"
        >
          <EntryHead
            id="guitar-heading"
            title={guitar.title}
            level={guitar.level}
          />
          <p className="mt-8 max-w-measure text-small text-ink-secondary">
            {emphasize(guitar.body[0])}
          </p>
          <div className="mt-4">
            <MarginalNote note="SKELETON: marginal note slot — the fact this note holds.">
              <p className="max-w-measure text-small text-ink-secondary">
                <em className="em-mark">
                  SKELETON: em-mark phrase — the emphasis face at body size.
                </em>{" "}
                <Annotated mark="underline">
                  SKELETON: underlined phrase — the sentence the author stands
                  behind.
                </Annotated>{" "}
                SKELETON: body run — the sentence continues after the marks.
              </p>
            </MarginalNote>
          </div>
          <p className="mt-8 max-w-brief text-small text-ink-secondary">
            SKELETON: caption line — the guitar itself is on the{" "}
            <a href="#desk" className="link-dotted page-link text-ink">
              desk
            </a>
            .
          </p>
        </section>

        {/* Sketching — two real documents and one slot that is still empty. */}
        <section
          aria-labelledby="sketching-heading"
          className="page-section mt-16 pt-8"
        >
          <EntryHead
            id="sketching-heading"
            title={sketching.title}
            level={sketching.level}
          />
          <p className="mt-8 max-w-measure text-small text-ink-secondary">
            <Annotated mark="underline">
              SKELETON: underlined phrase — the sentence the author stands
              behind.
            </Annotated>{" "}
            {emphasize(sketching.body[0])}
          </p>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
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
            <div className="border border-dashed border-rule-strong p-8 md:col-span-2">
              <p className="text-title text-ink">{sketching.slots.heading}</p>
              <p className="mt-4 max-w-brief text-small text-ink-secondary">
                {sketching.slots.body}
              </p>
            </div>
          </div>
        </section>

        {/* Music — the radio is the dock at the bottom of every page, and the
            listening that lives off-site has its own plate below. */}
        <section
          aria-labelledby="music-heading"
          className="page-section mt-32 pt-8"
        >
          <EntryHead
            id="music-heading"
            title={music.title}
            level={music.level}
          />
          <div className="mt-8">
            <MarginalNote note="SKELETON: marginal note slot — the embed slot's state.">
              <p className="max-w-measure text-small text-ink-secondary">
                <Annotated mark="underline">
                  SKELETON: underlined phrase — the sentence the author stands
                  behind.
                </Annotated>{" "}
                <em className="em-mark">
                  SKELETON: em-mark phrase — the emphasis face at body size.
                </em>{" "}
                SKELETON: body run — the sentence continues after the marks.
              </p>
            </MarginalNote>
          </div>
          <p className="mt-4 max-w-measure text-small text-ink-secondary">
            {emphasize(music.body[1])}
          </p>

          {/* Spotify — his profile on the record, and the official player
              waiting for the picks. The embed form is the one Spotify
              sanctions (open.spotify.com/embed/...); the profile embed
              endpoint is retired, so an embed renders only for a playlist
              URL filed in `music.spotifyPlaylists` — nothing scraped, no
              invented playlist. Lazy-loaded: it sits below the fold. */}
          {spotify && (
            <div className="figure-frame mt-8 p-4 md:p-8">
              <p className="text-small text-ink-secondary">
                SKELETON: plate lede — the line above the address.
              </p>
              <a
                href={spotify.href}
                target="_blank"
                rel="noreferrer"
                className="link-dotted page-link tap mt-2 inline-block break-all text-small text-ink underline decoration-rule-strong underline-offset-4 transition-colors"
              >
                <bdi>SKELETON: profile address slot</bdi>
              </a>
              {music.spotifyPlaylists && music.spotifyPlaylists.length > 0 ? (
                <div className="mt-4 grid gap-4">
                  {music.spotifyPlaylists.map((url) => {
                    const embed = url.match(
                      /^https:\/\/open\.spotify\.com\/playlist\/([A-Za-z0-9]+)/,
                    );
                    if (!embed) return null;
                    return (
                      <iframe
                        key={url}
                        title="Spotify playlist"
                        src={`https://open.spotify.com/embed/playlist/${embed[1]}`}
                        width="100%"
                        height="352"
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 border border-dashed border-rule-strong p-8">
                  <p className="max-w-brief text-small text-ink-secondary">
                    SKELETON: embed slot — what lands here once the picks are made.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Reading — the shelf exists; the notes are owed. */}
        <section
          aria-labelledby="reading-heading"
          className="page-section mt-16 pt-8"
        >
          <EntryHead
            id="reading-heading"
            title={reading.title}
            level={reading.level}
          />
          <div className="mt-8">
            <MarginalNote note="SKELETON: marginal note slot — the shelf count and its state.">
              <p className="max-w-measure text-small text-ink-secondary">
                <Annotated mark="underline">
                  SKELETON: underlined phrase — the sentence the author stands
                  behind.
                </Annotated>{" "}
                SKELETON: body run — the sentence continues after the marks.
              </p>
            </MarginalNote>
          </div>
          <div className="mt-8">
            <ReadingShelf entries={reading.entries} />
          </div>
        </section>

        {/* Video and presentations — capability stated, showreel not invented. */}
        <section
          aria-labelledby="video-heading"
          className="page-section mt-16 pt-8"
        >
          <EntryHead
            id="video-heading"
            title={video.title}
            level={video.level}
          />
          <p className="mt-8 max-w-measure text-small text-ink-secondary">
            {emphasize(video.body[0])}
          </p>
          <div className="mt-4">
            <MarginalNote note="SKELETON: marginal note slot — the video slot's state.">
              <p className="max-w-measure text-small text-ink-secondary">
                <Annotated mark="underline">
                  SKELETON: underlined phrase — the sentence the author stands
                  behind.
                </Annotated>
              </p>
            </MarginalNote>
          </div>
          <div className="mt-8">
            <VideoSlot heading={video.slot.heading} body={video.slot.body} />
          </div>
        </section>

        {/* Astronomy — filed as an interest; its own record is still owed. */}
        <div className="mt-16 border border-dashed border-rule-strong p-8">
          <p className="max-w-brief text-small text-ink-secondary">
            SKELETON: open slot — the interest whose record is still owed.
          </p>
        </div>

        <p className="page-rule mt-16 border-t pt-8 text-small text-ink-secondary">
          SKELETON: page footline — where the rest of the record lives, in the{" "}
          <Link href="/journey" className="link-dotted page-link text-ink">
            journey
          </Link>
          .
        </p>

        <div className="mt-4">
          <Revised iso={routeRevised("/explorations")} />
        </div>
      </section>
    </div>
  );
}
