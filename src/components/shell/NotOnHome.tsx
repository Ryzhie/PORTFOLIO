"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * The homepage runs no `backdrop-filter`. The page-edge blur is a six-layer
 * filter stack pinned to the viewport floor, and a filter over moving content
 * is the most expensive thing on a scrolling page — the audit measured it as
 * one of the two causes of the page's dropped frames. It stays on the reading
 * routes, where it was not in scope, and is absent from `/`.
 *
 * The gate is a route check rather than a CSS rule so the layers are never
 * mounted on the homepage at all: an unmounted filter costs nothing, a hidden
 * one still composites.
 */
export function NotOnHome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname === "/" ? null : <>{children}</>;
}
