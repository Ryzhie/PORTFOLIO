import { siteConfig } from "@/content/site";
import { FoldSend } from "./FoldSend";

/**
 * The contact send control.
 *
 * No endpoint is configured for this site, so the button is a `mailto:` with
 * the subject already set: it opens the reader's own client, and the line
 * underneath repeats the address as text for anyone whose client does not
 * answer. It never reports that a message was sent, because it cannot know.
 */
export function SendButton() {
  const email = siteConfig.links.find((link) => link.label === "Email") ?? siteConfig.links[0];
  const subject = encodeURIComponent("Hello from ryzhe.vercel.app");

  return (
    <FoldSend
      href={`${email.href}?subject=${subject}`}
      label="Write to me"
      fallback={email.value}
    />
  );
}
