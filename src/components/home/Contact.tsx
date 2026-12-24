import { SendButton } from "./SendButton";
import { SlipHead } from "./SlipHead";

/**
 * Branch 05 — the closing leaf on the page ground, outside the Zibaldone
 * plate. The spine stops at this node; the socials stay in the footer.
 */
export function Contact() {
  return (
    <section className="slip-section slip-contact" aria-labelledby="contact-heading">
      <SlipHead address="05" headingId="contact-heading">
        If you build things too, I&rsquo;d like to hear about it.
      </SlipHead>

      <div className="slip-contact-body">
        <p className="max-w-brief text-small text-ink-secondary">
          I am looking at degree apprenticeships in engineering and software.
          Anything physical that needs code — a motor, a power rail, a device
          that is fighting back — is the conversation I want.
        </p>

        <div className="slip-leaf slip-leaf--send">
          <span className="slip-leaf-node" aria-hidden="true" />
          <span className="slip-leaf-addr font-mono text-caption">05-1</span>
          <SendButton />
        </div>
      </div>
    </section>
  );
}
