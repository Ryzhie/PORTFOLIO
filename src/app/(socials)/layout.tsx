import { SiteHeader } from "@/components/SiteHeader";
import { DockTrigger } from "@/components/shell/DockTrigger";
import { TopSeam } from "@/components/shell/TopSeam";

/**
 * The shell the Socials page shares, without the footer index.
 *
 * The card route used to sit outside every shell, because it was handed over
 * standalone at a networking event. It is a destination in the site's index
 * now, so the rail comes back — a destination you cannot leave is broken. The
 * footer is the one piece that stands down here: its Pages column would list
 * the rail's routes again with this page's own row on top, and its Elsewhere
 * column would repeat the card's rows on the same screen. The card's list is
 * the page's substance, so the footer is the side that yields — the same
 * Elsewhere rule the homepage strip already follows.
 */
export default function SocialsLayout({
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
    </>
  );
}
