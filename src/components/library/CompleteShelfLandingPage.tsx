"use client";

import { LandingPageFrame, type LandingPageProps } from "./CompleteShelfFrame";
import {
  splitTypographyProps,
  usePageTypography,
  type PageTypographyProps,
} from "./shelfTypography";

export { LandingPageFrame } from "./CompleteShelfFrame";
export type { LandingPageFrameProps, LandingPageProps } from "./CompleteShelfFrame";

/* The shelf's token mapping, ruled by AESTHETE (A7): Fraunces carries the
   editorial voice (the app's emphasis instance is italic-only, so the shelf's
   headings are set in it), Bricolage the prose, JetBrains Mono the call
   numbers and labels, and the component's one accent is the gallery route's
   own hue. Sizes ride the closed scale through the bridge — the recipe never
   prints a size of its own. */
export const COMPLETE_SHELF_TYPOGRAPHY = {
  heading: `"Fraunces Em", "Iowan Old Style", "Baskerville", "Times New Roman", serif`,
  body: `"Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif`,
  data: `"JetBrains Mono", -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif`,
  primaryColour: "var(--hue-gallery)",
} as const;

/* The Working Volumes shelf, exactly as CompleteShelfLandingPage ships it in
   the registered bundle: same wrapper shape, same prop contract, same title —
   only the packaged document's address is the vendored copy and the
   customization is the site's token law instead of a ThreeUI page recipe. */
export function CompleteShelfLandingPage(props: LandingPageProps & PageTypographyProps) {
  const [type, frame] = splitTypographyProps(props);
  const customization = usePageTypography(COMPLETE_SHELF_TYPOGRAPHY, type);
  return (
    <LandingPageFrame
      {...frame}
      customization={customization}
      title="Working Volumes — Seven Tools for Making"
      sourceUrl="/shelf/complete-shelf.html"
    />
  );
}
