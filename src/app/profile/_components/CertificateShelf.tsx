"use client";

import AccordionGallery from "@/components/AccordionGallery";
import { profileData } from "@/content/profile";

const items = profileData.certificates.entries.map((entry) => ({
  image: entry.slip,
  label: `${entry.body}, ${entry.award}${entry.year ? `, ${entry.year}` : ""}`,
  alt: `${entry.body}. ${entry.detail}. ${entry.award}${
    entry.year ? `, ${entry.year}` : ""
  }. Typeset record, not the original document.`,
}));

export function CertificateShelf() {
  return (
    <div className="mt-8">
      <div className="hidden sm:block">
        <AccordionGallery
          items={items}
          defaultIndex={0}
          trigger="click"
          height={320}
          gap={6}
          radius={0}
          tilt={0}
          parallax={0}
          grayscale={false}
          showLabels={false}
          accentColor="transparent"
          overlayColor="transparent"
          textColor="var(--text-ink)"
        />
      </div>

      <ul className="sm:hidden">
        {profileData.certificates.entries.map((entry) => (
          <li
            key={`${entry.body}-${entry.detail}-${entry.year}`}
            className="border-t border-rule py-4"
          >
            <p className="text-[15px] text-ink">{entry.award}</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink-secondary">
              {entry.body}
              {entry.year ? `, ${entry.year}` : ""}. {entry.detail}.
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
