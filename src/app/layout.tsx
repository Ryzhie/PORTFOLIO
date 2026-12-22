import type { Metadata, Viewport } from "next";
import { rootMetadata, siteViewport } from "@/content/site";
import "./globals.css";
import "@/components/shell/shell.css";
import "@/components/interaction/ElasticSlider.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MotionProvider } from "@/components/MotionProvider";
import { RouteFocus } from "@/components/shell/RouteFocus";
import { ExperienceSettingsProvider } from "@/components/ExperienceSettingsProvider";
import { Noise } from "@/components/shell/Noise";
import { ShellCursor } from "@/components/shell/ShellCursor";
import { GradualBlur } from "@/components/shell/GradualBlur";

export const metadata: Metadata = rootMetadata;
export const viewport: Viewport = siteViewport;

/**
 * The theme has to be on `<html>` before the first paint, or a visitor who
 * chose paper gets a dark flash on every navigation. React effects run too
 * late for that, so this runs synchronously in the head.
 */
const themeBoot = `(function(){try{var t=localStorage.getItem("ryzhe:theme");if(t!=="paper"&&t!=="dark")t="dark";var r=document.documentElement;r.setAttribute("data-theme",t);r.style.colorScheme=t==="paper"?"light":"dark";}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        {/* The display face carries the wordmark, the h1 and every heading, so
            it starts with the document. The mono face is caption chrome: the
            browser fetches it from the @font-face rule when it is first used,
            which keeps it off the critical path. */}
        <link
          rel="preload"
          href="/fonts/bricolage-grotesque-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased flex flex-col">
        <div className="plate-curtain" aria-hidden="true" />
        <Noise />

        <MotionProvider>
          <ExperienceSettingsProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-surface focus:px-4 focus:py-2 focus:text-small focus:text-ink focus:rule-all"
            >
              Skip to main content
            </a>
            <RouteFocus />
            <SiteHeader />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <GradualBlur />
            <ShellCursor />
          </ExperienceSettingsProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
