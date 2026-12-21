import type { Metadata } from "next";
import { AboutModule } from "@/components/about/AboutModule";
import { InterestsModule } from "@/components/about/InterestsModule";
import { NowModule } from "@/components/about/NowModule";

export const metadata: Metadata = {
  title: "About",
  description:
    "The story of RYZHE, evolving interests beyond formal qualifications, and a living Now snapshot.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10 md:py-16 space-y-14">
      <header className="space-y-3 rule-b pb-10">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
          Personal Identity
        </p>
        <h1 className="font-serif text-5xl text-ink">About RYZHE</h1>
        <p className="max-w-xl text-sm leading-relaxed text-ink-secondary">
          Built as three independent modules—Identity, Interests, and Now—so
          each can grow or move to its own route later without redesigning the
          site.
        </p>
      </header>

      <AboutModule />
      <InterestsModule />
      <NowModule />
    </div>
  );
}
