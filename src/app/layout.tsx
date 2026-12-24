import type { Metadata, Viewport } from "next";
import { rootMetadata, siteConfig, siteViewport, themeColorByTheme } from "@/content/site";
import "./globals.css";
import "@/components/shell/shell.css";
import "@/components/scroll/scroll-weight.css";
import { MotionProvider } from "@/components/MotionProvider";
import { RouteFocus } from "@/components/shell/RouteFocus";
import { ExperienceSettingsProvider } from "@/components/ExperienceSettingsProvider";
import { Noise } from "@/components/shell/Noise";
import { ShellCursor } from "@/components/shell/ShellCursor";
import { NoContextMenu } from "@/components/shell/NoContextMenu";
import { NoPageZoom } from "@/components/shell/NoPageZoom";
import { GradualBlur } from "@/components/shell/GradualBlur";
import { NotOnHome } from "@/components/shell/NotOnHome";
import { BootSequence } from "@/components/shell/BootSequence";

export const metadata: Metadata = rootMetadata;
export const viewport: Viewport = siteViewport;

/**
 * The theme has to be on `<html>` before the first paint, or a visitor who
 * chose paper gets a dark flash on every navigation. React effects run too
 * late for that, so this runs synchronously in the head.
 *
 * It also spends the boot: the field is in the HTML, so the decision to draw it
 * has to be made before the body is parsed, and a visit that has already seen
 * one gets `data-boot="skip"` — the page paints straight through.
 */
const themeBoot = `(function(){try{var t=localStorage.getItem("ryzhe:theme");if(t!=="paper"&&t!=="dark"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches?"paper":"dark";}var r=document.documentElement;r.setAttribute("data-theme",t);r.style.colorScheme=t==="paper"?"light":"dark";if(location.pathname==="/")r.setAttribute("data-fold","on");var c=t==="paper"?"${themeColorByTheme.paper}":"${themeColorByTheme.dark}";var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement("meta");m.setAttribute("name","theme-color");document.head.appendChild(m);}m.setAttribute("content",c);}catch(e){}})();(function(){try{if(sessionStorage.getItem("ryzhe:boot")==="1")document.documentElement.setAttribute("data-boot","skip");}catch(e){}})();(function(){try{if(document.documentElement.getAttribute("data-boot")==="skip")return;var r=document.documentElement;var done=false;function clear(){if(done)return;done=true;r.removeAttribute("data-intro");window.removeEventListener("scroll",clear);window.removeEventListener("pointerdown",clear);}window.addEventListener("scroll",clear,{passive:true});window.addEventListener("pointerdown",clear,{passive:true});setTimeout(clear,2000);r.setAttribute("data-intro","boot");}catch(e){}})();`;

/**
 * Structured data for the person and the site, built only from facts the site
 * already states (name, address, description, contact routes). JSON-LD is
 * inert: it gives a crawler the same relationships the page shows a reader.
 */
const sameAs = siteConfig.links
  .map((link) => ("href" in link ? link.href : ""))
  .filter((href) => href.startsWith("http"));

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${siteConfig.url}/#person`,
      name: siteConfig.owner,
      alternateName: siteConfig.name,
      url: siteConfig.url,
      description: siteConfig.description,
      sameAs,
    },
    {
      "@type": "WebSite",
      "@id": `${siteConfig.url}/#website`,
      url: siteConfig.url,
      name: siteConfig.name,
      description: siteConfig.description,
      inLanguage: "en-GB",
      publisher: { "@id": `${siteConfig.url}/#person` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {/* The ground, before the stylesheet: until the CSS arrives the browser
            paints its own white, which is the blank frame a visitor reads as a
            dead page. Two declarations in the head make the first paint the
            colour the page is anyway, and the boot then starts on solid ground.
            The values are the same ones the theme script writes into
            `theme-color`, so there is no second copy of the palette here. */}
        <style
          dangerouslySetInnerHTML={{
            __html: `html{background-color:${themeColorByTheme.dark}}[data-theme="paper"]{background-color:${themeColorByTheme.paper}}`,
          }}
        />
        {/* The display face (Anybody) carries the wordmark, the h1 and
            every heading; Bricolage carries the body copy. Both are on the
            critical path, so both start with the document and neither swaps
            late. The mono face is caption chrome: its core file (the same
            size class it fetched on first use anyway) is preloaded so the
            dock clock and the kbd caps never show a fallback flash, and the
            extended mono file only loads when text asks for it. */}
        <link
          rel="preload"
          href="/fonts/anybody-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/bricolage-grotesque-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/jetbrains-mono-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased flex flex-col">
        <BootSequence />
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
            <RouteFocus />
            {children}
            {/* Registry GradualBlur, pinned to the viewport floor. `autoHide`
                fades it out over the last band-height of scroll, so it is gone
                before the footer's links arrive; the tint is the page colour,
                so content dissolves into the ground rather than blurring into a
                smudge. `hoverIntensity` under 1 clears the band as the pointer
                reaches it, which is what keeps it off a link. */}
            <NotOnHome>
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
            </NotOnHome>
            {/* Music player disabled for now (Rishi, 24 Dec 01:33). Restore the
                FocusRadio import and this mount to bring the dock back. */}
            <ShellCursor />
            <NoContextMenu />
            <NoPageZoom />
          </ExperienceSettingsProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
