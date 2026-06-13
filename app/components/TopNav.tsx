"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition, useEffect, useCallback } from "react";

// ─── Debounce hook ────────────────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TopNav() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState(searchParams.get("query") ?? "");
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 350);

  // Sync debounced query → URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedQuery.trim()) {
      params.set("query", debouncedQuery.trim());
    } else {
      params.delete("query");
    }
    startTransition(() => {
      router.replace(`?${params.toString()}`, { scroll: false });
    });
  }, [debouncedQuery]); // eslint-disable-line react-hooks/exhaustive-deps

  // Focus input when search opens
  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
    }
  }, [searchOpen]);

  // Close on Escape
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setQuery("");
      }
    },
    [],
  );

  function openSearch() {
    setSearchOpen(true);
  }

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
  }

  return (
    <nav className="px-4 lg:px-6 py-3 flex items-center gap-4 relative">
      {/* Hamburger */}
      <button
        id="hamburger"
        className="hamburger lg:hidden text-gray-400 hover:text-white transition-colors"
        aria-label="Open menu"
      >
        <svg
          width={22}
          height={22}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <line x1={3} y1={6} x2={21} y2={6} />
          <line x1={3} y1={12} x2={21} y2={12} />
          <line x1={3} y1={18} x2={21} y2={18} />
        </svg>
      </button>

      {/* Logo (mobile) */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center lg:hidden"
          style={{ background: "var(--crimson)" }}
        >
          <svg width={13} height={13} fill="white" viewBox="0 0 24 24">
            <path d="M21 6H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1zm-1 10H4V8h16v8z" />
            <path d="M8 11l5 3-5 3V11z" />
          </svg>
        </div>
        <span
          className="font-display text-lg tracking-widest lg:hidden"
          style={{ color: "var(--crimson)" }}
        >
          CRIMSON<span className="text-white">TV</span>
        </span>
      </div>

      <div className="flex-1" />

      {/* ── Search bar (expands inline) ───────────────────────────────────── */}
      <div
        className={`flex items-center transition-all duration-300 ease-in-out overflow-hidden ${
          searchOpen
            ? "w-48 sm:w-72 opacity-100"
            : "w-0 opacity-0 pointer-events-none"
        }`}
        aria-hidden={!searchOpen}
      >
        <div className="relative w-full mb-4! mt-6!">
          <svg
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
            width={14}
            height={14}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <circle cx={11} cy={11} r={8} />
            <line x1={21} y1={21} x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search channels…"
            className="w-full bg-zinc-800/80 border border-zinc-700 rounded-lg pl-8! pr-8! py-1.5! text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-(--crimson) focus:ring-1 focus:ring-(--crimson)/40 transition-colors"
            aria-label="Search channels"
          />
          {/* Spinner while navigating */}
          {isPending && (
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
              <svg
                className="animate-spin"
                width={13}
                height={13}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
            </span>
          )}
          {/* Clear button */}
          {query && !isPending && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
              aria-label="Clear search"
            >
              <svg
                width={13}
                height={13}
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
              >
                <line x1={18} y1={6} x2={6} y2={18} />
                <line x1={6} y1={6} x2={18} y2={18} />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* ── Right actions ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        {/* Search toggle */}
        {searchOpen ? (
          <button
            onClick={closeSearch}
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Close search"
          >
            <svg
              width={18}
              height={18}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <line x1={18} y1={6} x2={6} y2={18} />
              <line x1={6} y1={6} x2={18} y2={18} />
            </svg>
          </button>
        ) : (
          <button
            onClick={openSearch}
            className="text-gray-400 hover:text-white transition-colors"
            aria-label="Open search"
          >
            <svg
              width={18}
              height={18}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <circle cx={11} cy={11} r={8} />
              <line x1={21} y1={21} x2="16.65" y2="16.65" />
            </svg>
          </button>
        )}
      </div>
    </nav>
  );
}
