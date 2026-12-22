import type { Metadata } from "next";
import Link from "next/link";
import {
  aboutIntro,
  nameModule,
  thinkingModule,
  interestsModule,
  nowModule,
} from "@/content/about";
import { CuriosityFolders } from "@/components/about/CuriosityFolders";
import { ContactDock } from "@/components/about/ContactDock";

export const metadata: Metadata = {
  title: "About",
  description:
    "RYZHE, the wider identity behind the record: what the name carries, how the work gets done, the open threads, and what Rishi is chasing now.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[900px] px-6 py-12 md:px-10 md:py-20">
      <header className="max-w-[64ch]">
        <h1 className="display text-[clamp(3rem,12vw,7rem)] text-ink">RYZHE</h1>
        <p className="mt-3 text-[13px] text-ink-muted">{aboutIntro.pronunciation}</p>
        <p className="mt-6 text-[16px] leading-[1.65] text-ink-secondary">
          {aboutIntro.standfirst}
        </p>
      </header>

      <section aria-labelledby="name-heading" className="mt-20">
        <h2
          id="name-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          {nameModule.heading}
        </h2>
        <div className="prose-archive mt-5 text-[15.5px] leading-[1.7] text-ink-secondary">
          {nameModule.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </section>

      <section aria-labelledby="thinking-heading" className="mt-16">
        <h2
          id="thinking-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          {thinkingModule.heading}
        </h2>
        <ul className="mt-6 grid max-w-[70ch] gap-x-12 gap-y-7 sm:grid-cols-2">
          {thinkingModule.items.map((item) => (
            <li key={item.lead}>
              <p className="text-[15px] text-ink">{item.lead}</p>
              <p className="mt-1 max-w-[42ch] text-[14px] leading-relaxed text-ink-secondary">
                {item.text}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="interests-heading" className="mt-24">
        <h2
          id="interests-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          {interestsModule.heading}
        </h2>
        <p className="mt-3 max-w-[58ch] text-[14.5px] leading-relaxed text-ink-muted">
          {interestsModule.note}
        </p>
        <CuriosityFolders />
      </section>

      <section aria-labelledby="now-heading" className="mt-24">
        <h2
          id="now-heading"
          className="display text-[clamp(1.6rem,3vw,2rem)] text-ink"
        >
          {nowModule.heading}
        </h2>
        <div className="prose-archive mt-6 max-w-[56ch] text-[18px] leading-[1.6] text-ink-secondary">
          {nowModule.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <p className="mt-5 text-[12.5px] text-ink-muted">
          Last reviewed {nowModule.updated}.
        </p>
      </section>

      <footer className="mt-20 border-t border-rule pt-8">
        <p className="max-w-[52ch] text-[14px] leading-relaxed text-ink-secondary">
          Write to me about any of it, or read the formal record under my own
          name.
        </p>
        <ContactDock />
        <p className="text-[14px]">
          <Link href="/profile" className="link-dotted text-ink">
            The record: education, grades, experience
          </Link>
        </p>
      </footer>
    </div>
  );
}
