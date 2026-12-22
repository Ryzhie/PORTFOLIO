import { feedResponse } from "@/lib/feed";

/** The same document as `/feed.xml`, for readers that look for the Hugo name. */
export function GET() {
  return feedResponse();
}
