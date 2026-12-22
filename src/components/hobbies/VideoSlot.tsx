/**
 * A slot for the two files that exist and have not been sent: a CapCut edit and
 * the GCSE Business presentation. It is drawn as a reserved frame, not as a
 * player and not as a still from something else.
 */
export function VideoSlot({ heading, body }: { heading: string; body: string }) {
  return (
    <div className="border border-dashed border-rule-strong">
      <div className="flex flex-col justify-end p-8" style={{ aspectRatio: "21 / 9" }}>
        <p className="text-title text-ink">{heading}</p>
        <p className="mt-4 max-w-brief text-small text-ink-secondary">{body}</p>
      </div>
    </div>
  );
}
