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
        <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-ink-muted">
          Personal identity
        </p>
        <h1 className="display text-[clamp(2.6rem,6vw,4rem)] text-ink">
          About RYZHE
        </h1>
        <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-ink-secondary">
          RYZHE is the name I use online — pronounced “rise”. It is not a
          company or a brand: it is the space where my maths, engineering,
          reading and half-finished experiments are allowed to sit next to each
          other.
        </p>
      </header>

      <AboutModule />
      <InterestsModule />
      <NowModule />
    </div>
  );
}
