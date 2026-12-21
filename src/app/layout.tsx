import type { Metadata } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MotionProvider } from "@/components/MotionProvider";
import { ExperienceSettingsProvider } from "@/components/ExperienceSettingsProvider";
import { ClickSpark } from "@/components/bits/ClickSpark";
import { FloatingAmbientBar } from "@/components/bits/FloatingAmbientBar";
import { ArchiveMascot } from "@/components/bits/ArchiveMascot";
import { TargetCursor } from "@/components/bits/EffectPrimitives";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RYZHE — Rishi Patel",
    template: "%s · RYZHE",
  },
  description:
    "The personal digital home of Rishi Patel (RYZHE, pronounced 'rise') — an evolving, tactile archive of curiosity, projects, writing, and cross-disciplinary exploration.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-canvas text-ink antialiased flex flex-col">
        <div className="grain-overlay" aria-hidden="true" />
        <div className="viewport-fade-top" aria-hidden="true" />
        <div className="viewport-fade-bottom" aria-hidden="true" />
        <div className="ripple-backdrop" aria-hidden="true" />
        <TargetCursor />

        <MotionProvider>
          <ExperienceSettingsProvider>
            <ClickSpark />
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[80] focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:rule-all"
            >
              Skip to main content
            </a>
            <SiteHeader />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <FloatingAmbientBar />
            <ArchiveMascot />
          </ExperienceSettingsProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
