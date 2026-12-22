import { metadataFor } from "@/content/site";
import { writingEntries } from "@/content/writing";
import { WritingIndex } from "@/components/writing/WritingIndex";

export const metadata = metadataFor("/writing");

export default function WritingPage() {
  return (
    <div className="mx-auto max-w-[820px] ed3-rail px-6 py-12 md:px-10 md:py-16">
      <WritingIndex entries={writingEntries} />
    </div>
  );
}
