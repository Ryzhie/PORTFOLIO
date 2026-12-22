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
    <div className="mx-auto max-w-rail space-y-16 px-4 py-16 md:px-8 ed3-rail">
      <header className="space-y-4 border-b border-rule pb-8">
        <h1 className="display text-display text-ink">About RYZHE</h1>
        <p className="max-w-measure text-body text-ink-secondary">
          RYZHE is the name I use online, pronounced &ldquo;rise&rdquo;. It is
          not a company or a brand: it is the space where my maths, engineering,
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
