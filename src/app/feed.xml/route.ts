import { feedResponse } from "@/lib/feed";

/**
 * The feed. Prerendered at build from the content layer, so it cannot drift
 * from what the pages say. `/rss.xml` and `/index.xml` serve these same bytes,
 * because those are the three paths people try.
 */
export function GET() {
  return feedResponse();
}
