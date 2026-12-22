import type { Metadata } from "next";
import { shareImage, siteConfig } from "@/content/site";
import { ExplorationsIndex } from "@/components/explorations/ExplorationsIndex";
import { CloudField } from "@/components/shell/CloudField";

const description =
  "Open questions taken to a bench: a 48 GB laptop running local models, an Arch daily driver, motors that have not run closed loop yet, and a jailbroken Kindle.";

const fullTitle = `Explorations — ${siteConfig.name}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "Explorations",
  description,
  alternates: { canonical: "/explorations" },
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    url: "/explorations",
    title: fullTitle,
    description,
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: fullTitle,
    description,
    images: [shareImage],
  },
};

export default function ExplorationsPage() {
  return (
    <div
      data-page="explorations"
      className="mx-auto max-w-rail ed3-rail px-4 py-16 md:px-8"
    >
      <CloudField variant="explorations" />
      <ExplorationsIndex />
    </div>
  );
}
