import { metadataFor } from "@/content/site";
import { writingEntries } from "@/content/writing";
import { WritingIndex } from "@/components/writing/WritingIndex";

export const metadata = metadataFor("/writing");

export default function WritingPage() {
  return (
    <div className="mx-auto max-w-rail ed3-rail px-4 py-16 md:px-8">
      <WritingIndex entries={writingEntries} />
    </div>
  );
}
