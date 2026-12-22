import { siteConfig } from "@/content/site";

/**
 * The card as a file.
 *
 * "Add to contacts" has to hand a phone something real, so this is a vCard
 * 3.0 built from `siteConfig` at build time — the same name, address and
 * profiles the card prints, nothing guessed and no phone number invented.
 * It reads no request and no clock, so the build renders it once and serves
 * the same file to every phone.
 */

const CRLF = "\r\n";

const line = (...parts: string[]) => parts.join(CRLF);

function vcard(): string {
  const profiles = siteConfig.links.filter((link) => link.href.startsWith("http"));
  const mail = siteConfig.links.find((link) => link.label === "Email");

  return line(
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:Patel;Rishi;;;",
    "FN:Rishi Patel",
    `TITLE:${siteConfig.stage}`,
    ...(mail ? [`EMAIL;TYPE=INTERNET,HOME:${mail.value}`] : []),
    `URL:${siteConfig.url}/links`,
    ...profiles.map((profile) => `URL:${profile.href}`),
    ...profiles.map(
      (profile) =>
        `X-SOCIALPROFILE;TYPE=${profile.label.toLowerCase()}:${profile.href}`,
    ),
    `NOTE:${siteConfig.tagline} ${siteConfig.name} is at ${new URL(siteConfig.url).host}/links.`,
    "END:VCARD",
    ""
  );
}

export function GET() {
  return new Response(vcard(), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rishi-patel.vcf"',
      "Cache-Control": "public, max-age=3600, must-revalidate",
    },
  });
}
