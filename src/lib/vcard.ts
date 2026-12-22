import { siteConfig } from "@/content/site";

/**
 * The card as a file.
 *
 * "Add to contacts" has to hand a phone something real, so this is a vCard
 * 3.0 built from `siteConfig` — the same name, address and profiles the card
 * prints, plus the one number he keeps off the site: the phone is written here
 * and nowhere else, and this file is the only way to get it.
 *
 * The number is a literal in this server module rather than a field on
 * `siteConfig`, because that object is imported by client components and would
 * carry the digits into a public JavaScript bundle. The route calls
 * `connection()` before building, so the file is made per visit and no copy of
 * the number sits in the prerendered build output.
 *
 * It is served at two addresses: `/socials/card.vcf`, the card page's own
 * route, and `/links/card.vcf` — the address printed on the physical card,
 * which keeps serving after the restructure so an old tap never dies.
 */

/* E.164: the dialable form, no leading zero after the country code. */
const PHONE = "+447423139442";

const CRLF = "\r\n";

const line = (...parts: string[]) => parts.join(CRLF);

export function vcard(): string {
  const profiles = siteConfig.links.filter((link) => link.href.startsWith("http"));
  const mail = siteConfig.links.find((link) => link.label === "Email");

  return line(
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:Patel;Rishi;;;",
    "FN:Rishi Patel",
    `TITLE:${siteConfig.stage}`,
    `TEL;TYPE=CELL;TYPE=VOICE:${PHONE}`,
    ...(mail ? [`EMAIL;TYPE=INTERNET,HOME:${mail.value}`] : []),
    `URL:${siteConfig.url}/socials`,
    ...profiles.map((profile) => `URL:${profile.href}`),
    ...profiles.map(
      (profile) =>
        `X-SOCIALPROFILE;TYPE=${profile.label.toLowerCase()}:${profile.href}`,
    ),
    `NOTE:${siteConfig.tagline} ${siteConfig.name} is at ${new URL(siteConfig.url).host}/socials.`,
    "END:VCARD",
    ""
  );
}

export function vcardResponse(): Response {
  return new Response(vcard(), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rishi-patel.vcf"',
      "Cache-Control": "public, max-age=3600, must-revalidate",
    },
  });
}
