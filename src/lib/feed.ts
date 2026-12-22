import { siteConfig } from "@/content/site";
import { archiveItems } from "./archive";
import { rfc822 } from "./dates";

/**
 * One RSS 2.0 document, built from `archiveItems`.
 *
 * RSS 2.0 rather than Atom because it is the format every reader and every
 * validator on the web has agreed on for twenty years, and the site has no
 * reason to be interesting here. Each item carries its title, its standfirst,
 * its day and a permanent link; the guid is that link with `isPermaLink="true"`,
 * so a reader that dedupes on guid and one that dedupes on URL agree.
 *
 * The item body is deliberately the standfirst and not the essay: a reader that
 * wants the argument should open the page, where the typography is.
 */

const FEED_PATH = "/feed.xml";

function absolute(path: string): string {
  return new URL(path, siteConfig.url).toString();
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function feedDocument(): string {
  const items = archiveItems.map((item) => {
    const url = absolute(item.href);
    return [
      "    <item>",
      `      <title>${escapeXml(item.title)}</title>`,
      `      <link>${escapeXml(url)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
      `      <description>${escapeXml(item.standfirst)}</description>`,
      `      <category>${escapeXml(item.kind)}</category>`,
      `      <pubDate>${rfc822(item.dateISO)}</pubDate>`,
      "    </item>",
    ].join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(siteConfig.title)}</title>`,
    `    <link>${escapeXml(absolute("/"))}</link>`,
    `    <description>${escapeXml(siteConfig.description)}</description>`,
    "    <language>en-gb</language>",
    `    <atom:link href="${escapeXml(absolute(FEED_PATH))}" rel="self" type="application/rss+xml" />`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

export function feedResponse(): Response {
  return new Response(feedDocument(), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
