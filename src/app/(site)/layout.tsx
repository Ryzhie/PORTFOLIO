import { SiteHeader } from "@/components/SiteHeader";
import { DockTrigger } from "@/components/shell/DockTrigger";
import { TopSeam } from "@/components/shell/TopSeam";
import { SiteFooter } from "@/components/SiteFooter";

/**
 * The chrome every reading route shares. It lives in a route group rather than
 * the root layout so that `/links` — the card handed over at a networking
 * event — can be handed over as nothing but the card: no rail, no header, no
 * footer index competing with it. The absence is a route-level fact, not a
 * check buried in a component that still ships the markup on the card page.
 */
export default function SiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <a
        href="#main-content"
        className="skip-link sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-surface focus:px-4 focus:py-2 focus:text-small focus:text-ink focus:rule-all"
      >
        Skip to main content
      </a>
      <SiteHeader />
      <TopSeam />
      <DockTrigger />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
