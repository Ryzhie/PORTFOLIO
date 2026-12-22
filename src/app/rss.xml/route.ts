import { feedResponse } from "@/lib/feed";

/** The same document as `/feed.xml`, at the path every feed reader tries first. */
export function GET() {
  return feedResponse();
}
