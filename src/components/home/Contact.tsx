import { SendButton } from "./SendButton";

/**
 * The contact section. The socials are not listed here: the footer — one page
 * away on every route — is the one home the "Elsewhere" addresses have, and
 * the card route carries the whole set. Repeating them under the strip left
 * the same six links twice on one page, so the strip keeps the action (write
 * to me) and the footer keeps the index.
 */
export function Contact() {
  return (
    <section aria-labelledby="contact-heading">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8">
        <div className="flex flex-col gap-16 lg:flex-row lg:gap-x-16" data-zoom>
          <div>
            <h2
              id="contact-heading"
              className="display max-w-brief text-display text-ink"
            >
              If you build things too, I&rsquo;d like to hear about it.
            </h2>
            <p className="mt-8 max-w-brief text-small text-ink-secondary">
              I am looking at degree apprenticeships in engineering and software,
              and I would rather talk to people who make things than read another
              brochure. Anything physical that needs code — a motor, a power
              rail, a device that is fighting back — is the conversation I want.
            </p>
            <p className="mt-4 max-w-brief text-small text-ink-muted">
              Questions, corrections and half-formed ideas are all welcome.
            </p>
          </div>

          <div className="flex flex-col items-start gap-4 lg:pt-4">
            <SendButton />
          </div>
        </div>
      </div>
    </section>
  );
}
