import { siteConfig } from "@/content/site";
import { FoldSend } from "./FoldSend";

/**
 * The contact send control.
 *
 * No endpoint is configured for this site, so the button is a `mailto:` with
 * the subject already set: it opens the reader's own client. It never reports
 * that a message was sent, because it cannot know.
 */
export function SendButton() {
  const email = siteConfig.links.find((link) => link.label === "Email") ?? siteConfig.links[0];
  const subject = encodeURIComponent(`Hello from ${new URL(siteConfig.url).host}`);

  return (
    <FoldSend
      href={`${email.href}?subject=${subject}`}
      label="Write to me"
      pendingLabel="Opening"
      successLabel="Handed off"
      retryLabel="Try again"
      fallback={email.value}
      background="var(--color-signal)"
      color="var(--text-on-signal)"
      successColor="var(--text-on-signal)"
      className="fold-send--accent"
      width={168}
      height={48}
      radius={10}
      foldDuration={480}
      flightDuration={570}
      resetDelay={1700}
    />
  );
}
