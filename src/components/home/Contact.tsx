import { siteConfig } from "@/content/site";
import { SendButton } from "./SendButton";

const [, ...secondary] = siteConfig.links;

export function Contact() {
  const email = siteConfig.links[0];

  return (
    <section aria-labelledby="contact-heading">
      <div className="mx-auto max-w-[1180px] px-6 py-16 md:px-10 md:py-24">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div>
            <h2
              id="contact-heading"
              className="display max-w-[24ch] text-[clamp(1.9rem,3.6vw,3rem)] text-ink"
            >
              If you build things too, I&rsquo;d like to hear about it.
            </h2>
            <p className="mt-6 max-w-[48ch] text-[15px] leading-relaxed text-ink-secondary">
              I am looking at degree apprenticeships in engineering and software,
              and I would rather talk to people who make things than read another
              brochure. Anything physical that needs code — a motor, a power
              rail, a device that is fighting back — is the conversation I want.
            </p>
            <p className="mt-4 max-w-[48ch] text-[15px] leading-relaxed text-ink-muted">
              Questions, corrections and half-formed ideas are all welcome.
            </p>
          </div>

          <div className="flex flex-col items-start gap-5 lg:pt-3">
            <SendButton />
            <a
              href={email.href}
              className="link-dotted text-[15px] text-ink-secondary transition-colors hover:text-accent"
            >
              {email.value}
            </a>
          </div>
        </div>

        <ul className="mt-14 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-rule pt-6">
          {secondary.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] text-ink-secondary transition-colors hover:text-accent"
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
