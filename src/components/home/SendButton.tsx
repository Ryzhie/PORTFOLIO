"use client";

import { siteConfig } from "@/content/site";
import FoldSend from "./FoldSend";

/**
 * FoldSend — ReactBits (reactbits.dev/micro/fold-send), adapted.
 *
 * The official component reports success or failure from a request. A mailto
 * hand-off cannot be observed, so the button never claims the message was sent:
 * the plane folds, takes off, and the label returns unchanged. The address
 * beside it is the fallback that works without any of this.
 */
export function SendButton() {
  const email = siteConfig.links[0];

  return (
    <FoldSend
      label="Write to me"
      pendingLabel="Opening"
      successLabel="Write to me"
      retryLabel="Try again"
      width={182}
      height={44}
      radius={3}
      background="var(--bg-elevated)"
      color="var(--text-ink)"
      successColor="var(--accent-teal)"
      errorColor="var(--accent-amber)"
      onSend={() => {
        window.location.href = email.href;
      }}
    />
  );
}
