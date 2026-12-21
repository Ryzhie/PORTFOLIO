import type { Metadata } from "next";
import "./globals.css";
import { MotionProvider } from "@/components/MotionProvider";
import { ExperienceSettingsProvider } from "@/components/ExperienceSettingsProvider";
import { AppShell } from "@/components/AppShell";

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
      className=""
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-canvas text-ink antialiased flex flex-col">
        <div className="grain-overlay" aria-hidden="true" />
        <div className="viewport-fade-top" aria-hidden="true" />
        <div className="viewport-fade-bottom" aria-hidden="true" />
        <div className="ripple-backdrop" aria-hidden="true" />
        <MotionProvider>
          <ExperienceSettingsProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[80] focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:rule-all"
            >
              Skip to main content
            </a>
            <AppShell>{children}</AppShell>
          </ExperienceSettingsProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
