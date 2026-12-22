"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * A client-side route change replaces the page without moving focus, so a
 * keyboard or screen-reader visitor stays parked on the nav link they pressed
 * and hears nothing. Move focus to the new main region instead — but never on
 * first load, where the document already starts at the top.
 */
export function RouteFocus() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const main = document.getElementById("main-content");
    if (!main) return;
    main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
