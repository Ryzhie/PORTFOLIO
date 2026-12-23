import { SendButton } from "./SendButton";
import "./turning-contact.css";

/**
 * The contact section. The socials are not listed here: the footer — one page
 * away on every route — is the one home the "Elsewhere" addresses have, and
 * the card route carries the whole set. Repeating them under the strip left
 * the same six links twice on one page, so the strip keeps the action (write
 * to me) and the footer keeps the index.
 */
export function Contact() {
  return (
    <section aria-labelledby="contact-heading" className="home-section tco-section">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8 md:py-32">
        <div className="thread-frame">
          <div className="thread-row">
            <span className="thread-indent" aria-hidden="true" />
            <div className="thread-body">
              <div className="tco-panel glass sw-rise">
                <div className="tco-copy">
            <h2
              id="contact-heading"
              className="display sw-arrive max-w-brief text-display text-ink"
            >
              If you build things too, I&rsquo;d like to hear about it.
            </h2>
            <p className="mt-8 max-w-brief text-body text-ink-secondary">
              I am looking at degree apprenticeships in engineering and software,
              and I would rather talk to people who make things than read another
              brochure. Anything physical that needs code — a motor, a power
              rail, a device that is fighting back — is the conversation I want.
            </p>
            <p className="mt-4 max-w-brief text-small text-ink-muted">
              Questions, corrections and half-formed ideas are all welcome.
            </p>
            <div className="mt-8 flex flex-col items-start gap-4">
              <SendButton />
            </div>
          </div>

          <div className="tco-orb" aria-hidden="true">
            <span className="tco-orbit" />
            <span className="tco-ball tco-ball-main" />
            <span className="tco-ball tco-ball-small" />
            <span className="tco-ball tco-ball-tiny" />
          </div>
        </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
