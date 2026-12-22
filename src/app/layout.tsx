import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { rootMetadata, siteViewport, themeColorByTheme } from "@/content/site";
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
import { FocusRadio } from "@/components/interaction/FocusRadio";

/**
 * The display face: drawn for this site, one weight, 2.2 KB subset.
 *
 * Bricolage keeps the reading voice — every paragraph, caption, label and nav
 * link. This face carries the wordmark, the h1/h2s, the section titles and the
 * figures: the two-voice system the identity contract asks for. `next/font`
 * generates the metric-matched fallback (size-adjust, ascent/descent override)
 * from Arial, so a swap cannot move a line.
 */
const displayFace = localFont({
  src: "./fonts/ryzhe-display.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  variable: "--font-display-face",
  adjustFontFallback: "Arial",
  preload: true,
});

export const metadata: Metadata = rootMetadata;
export const viewport: Viewport = siteViewport;

/**
 * The theme has to be on `<html>` before the first paint, or a visitor who
 * chose paper gets a dark flash on every navigation. React effects run too
 * late for that, so this runs synchronously in the head.
 */
const themeBoot = `(function(){try{var t=localStorage.getItem("ryzhe:theme");if(t!=="paper"&&t!=="dark")t="dark";var r=document.documentElement;r.setAttribute("data-theme",t);r.style.colorScheme=t==="paper"?"light":"dark";var c=t==="paper"?"${themeColorByTheme.paper}":"${themeColorByTheme.dark}";var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement("meta");m.setAttribute("name","theme-color");document.head.appendChild(m);}m.setAttribute("content",c);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" className={displayFace.variable} suppressHydrationWarning>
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
        {/* One still frame of grain over a slight grey wash: `fps: 0` means the
            library's rAF loop is never scheduled, and the wash is `--text-muted`
            at a few percent, so it lifts near-black and deepens paper in each
            theme's own direction without a colour leaving the token file.
            `dust` and `scratches` stay off: the specks are objects on the page,
            not texture, and they read as spots. */}
        <Noise
          fixed
          fps={0}
          size={1}
          blendMode="normal"
          contrast={0.5}
          opacity={0.06}
          zIndex={60}
          style={{ backgroundColor: "color-mix(in oklab, var(--text-muted) 3%, transparent)" }}
        />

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
            {/* Registry GradualBlur, pinned to the viewport floor. `autoHide`
                fades it out over the last band-height of scroll, so it is gone
                before the footer's links arrive; the tint is the page colour,
                so content dissolves into the ground rather than blurring into a
                smudge. `hoverIntensity` under 1 clears the band as the pointer
                reaches it, which is what keeps it off a link. */}
            <GradualBlur
              position="bottom"
              target="page"
              height={64}
              strength={1.5}
              layers={6}
              curve="linear"
              exponential
              opacity={1}
              saturation={1}
              tint="var(--bg-canvas)"
              autoHide
              hoverIntensity={0.35}
              duration={0.3}
              easing="ease-out"
              zIndex={40}
            />
            <FocusRadio />
            <ShellCursor />
          </ExperienceSettingsProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
