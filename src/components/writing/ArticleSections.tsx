"use client";

import { useEffect, useState } from "react";
import LineSidebar from "./reactbits/LineSidebar";

export interface ArticleSection {
  id: string;
  label: string;
}

export function ArticleSections({ sections }: { sections: ArticleSection[] }) {
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const update = () => {
      const line = window.scrollY + window.innerHeight * 0.3;
      let current = -1;
      sections.forEach((section, index) => {
        const el = document.getElementById(section.id);
        if (el && el.offsetTop <= line) current = index;
      });
      setActive(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);

  return (
    <aside
      aria-label="Sections"
      className="fixed left-8 top-1/2 z-30 hidden -translate-y-1/2 xl:block"
    >
      <LineSidebar
        items={sections.map((section) => section.label)}
        hrefs={sections.map((section) => `#${section.id}`)}
        activeIndex={active}
        accentColor="var(--color-signal)"
        textColor="var(--text-secondary)"
        markerColor="var(--border-strong)"
        showIndex={false}
        fontSize={0.8}
        itemGap={14}
        markerLength={16}
        maxShift={7}
        proximityRadius={90}
      />
    </aside>
  );
}
