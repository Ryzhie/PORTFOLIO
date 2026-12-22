import { siteConfig } from "@/content/site";
import { SendButton } from "./SendButton";

const [, ...secondary] = siteConfig.links;

export function Contact() {
  const email = siteConfig.links[0];

  return (
    <section aria-labelledby="contact-heading">
      <div className="mx-auto max-w-page px-4 py-16 md:px-8">
        <div className="flex flex-col gap-16 lg:flex-row lg:gap-x-16">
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
            <a
              href={email.href}
              className="tap link-dotted break-words text-small text-ink-secondary transition-colors hover:text-accent"
            >
              {email.value}
            </a>
          </div>
        </div>

        <ul className="mt-16 flex flex-wrap items-baseline gap-x-8 gap-y-4 border-t border-rule pt-8">
          {secondary.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="tap text-small text-ink-secondary transition-colors hover:text-accent"
              >
                {link.label}
                <span className="sr-only"> — {link.value}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
