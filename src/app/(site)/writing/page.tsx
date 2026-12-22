import { metadataFor } from "@/content/site";
import { writingEntries } from "@/content/writing";
import { buildSearchRecords, searchWriting } from "@/lib/writing-search";
import { WritingIndex } from "@/components/writing/WritingIndex";
import { CloudField } from "@/components/shell/CloudField";

export const metadata = metadataFor("/writing");

/**
 * The filtered list is rendered on the server so that `?q=` works with
 * JavaScript off, which means this route reads `searchParams` and renders in
 * one pass rather than streaming a placeholder and filling it in later. That
 * is a deliberate trade: a few milliseconds of server time per visit against a
 * search that exists in the HTML.
 */
export const instant = false;

type WritingSearchParams = { q?: string | string[] };

function readableQuery(params: WritingSearchParams): string {
  const raw = Array.isArray(params.q) ? params.q[0] : params.q;
  // A shared link can carry anything; the field shows it and the search
  // decides what it matches, so nothing is rejected here.
  return typeof raw === "string" ? raw : "";
}

export default async function WritingPage({
  searchParams,
}: {
  searchParams: Promise<WritingSearchParams>;
}) {
  const query = readableQuery(await searchParams);
  const records = buildSearchRecords(writingEntries);
  // The filter runs here, once, for both the server render and the client's
  // subsequent requests: the browser never receives the body text.
  const hits = searchWriting(records, query);

  return (
    <div data-page="writing" className="mx-auto max-w-rail ed3-rail px-4 py-16 md:px-8">
      <CloudField variant="writing" />
      <WritingIndex hits={hits} total={records.length} query={query} />
    </div>
  );
}
