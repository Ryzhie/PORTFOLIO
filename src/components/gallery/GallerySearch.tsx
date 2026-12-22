"use client";

import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { queryTerms } from "@/lib/writing-search";
import "@/components/writing/WritingSearch.css";

/**
 * The gallery's one search field. The results are computed on the server, so
 * the browser never holds the essay bodies or the reviews and a search works
 * with JavaScript off; this field only decides when to ask, exactly as the
 * writing index's field does, and it carries the active tag through the URL
 * so a filtered view survives a shared link.
 */
const COMMIT_DELAY = 160;

export function GallerySearch({ query, tag }: { query: string; tag: string }) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [, startTransition] = useTransition();
  const timer = useRef<number | null>(null);
  const requested = useRef(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;

  const searching = query.trim().length > 0;

  useEffect(() => {
    requested.current = query;
    setValue((current) => (current.trim() === query ? current : query));
  }, [query]);

  const go = useCallback(
    (term: string) => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        timer.current = null;
      }
      if (term === requested.current) return;
      requested.current = term;
      startTransition(() => {
        const params = new URLSearchParams();
        if (term) params.set("q", term);
        if (tag) params.set("tag", tag);
        const qs = params.toString();
        router.replace(qs ? `/gallery?${qs}` : "/gallery", { scroll: false });
      });
    },
    [router, tag]
  );

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  function clear() {
    if (timer.current) window.clearTimeout(timer.current);
    setValue("");
    go("");
    inputRef.current?.focus();
  }

  return (
    <div>
      <form
        role="search"
        action="/gallery"
        method="get"
        onSubmit={(event) => {
          event.preventDefault();
          go(value.trim());
        }}
        className="mt-8"
      >
        <label htmlFor={fieldId} className="block text-small text-ink">
          Search the gallery
        </label>

        <div className="relative mt-2">
          <input
            ref={inputRef}
            id={fieldId}
            name="q"
            type="search"
            value={value}
            onChange={(event) => {
              const next = event.target.value;
              setValue(next);
              if (timer.current) window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => go(next.trim()), COMMIT_DELAY);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && value) {
                event.preventDefault();
                clear();
              }
            }}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            aria-describedby={hintId}
            placeholder="Try “Feynman” or “Arch”"
            className="writing-search-input page-edge h-16 w-full rounded-card border-2 bg-surface px-4 pr-16 text-body text-ink placeholder:text-ink-muted"
          />

          {searching && (
            <a
              href="/gallery"
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                clear();
              }}
              className="page-ink-hover absolute inset-y-2 right-2 flex items-center rounded-card px-2 text-caption text-ink underline decoration-rule-strong underline-offset-4 transition-colors"
            >
              Clear
            </a>
          )}
        </div>
        <p id={hintId} className="sr-only">
          One search covers the writing and the books on the shelf.
        </p>
      </form>
    </div>
  );
}
