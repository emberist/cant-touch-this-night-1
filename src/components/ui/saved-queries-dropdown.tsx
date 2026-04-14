"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SavedQuery, SavedQueryType } from "@/lib/types/domain";

interface SavedQueriesDropdownProps {
  type: SavedQueryType;
  onLoad: (config: Record<string, unknown>) => void;
  getCurrentConfig: () => Record<string, unknown>;
}

export default function SavedQueriesDropdown({
  type,
  onLoad,
  getCurrentConfig,
}: SavedQueriesDropdownProps): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [queries, setQueries] = useState<SavedQuery[]>([]);
  const [saveName, setSaveName] = useState("");
  const [saving, setSaving] = useState(false);
  const [showSaveInput, setShowSaveInput] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchQueries = useCallback(() => {
    fetch(`/api/saved-queries?type=${encodeURIComponent(type)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data: { queries: SavedQuery[] }) => setQueries(data.queries))
      .catch(() => {
        /* silently ignore */
      });
  }, [type]);

  useEffect(() => {
    fetchQueries();
  }, [fetchQueries]);

  // Close when clicking outside
  useEffect(() => {
    function handleClick(e: MouseEvent): void {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setShowSaveInput(false);
        setSaveName("");
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClick);
    }
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  function handleSave(): void {
    const trimmed = saveName.trim();
    if (!trimmed) return;
    setSaving(true);
    fetch("/api/saved-queries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed, type, config: getCurrentConfig() }),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(() => {
        setSaveName("");
        setShowSaveInput(false);
        fetchQueries();
      })
      .catch(() => {
        /* silently ignore */
      })
      .finally(() => setSaving(false));
  }

  function handleLoad(query: SavedQuery): void {
    onLoad(query.config);
    setOpen(false);
    setShowSaveInput(false);
    setSaveName("");
  }

  function handleDelete(id: string, e: React.MouseEvent): void {
    e.stopPropagation();
    fetch(`/api/saved-queries/${encodeURIComponent(id)}`, { method: "DELETE" })
      .then(() => fetchQueries())
      .catch(() => {
        /* silently ignore */
      });
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
        aria-label="Saved queries"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
          <polyline points="17 21 17 13 7 13 7 21" />
          <polyline points="7 3 7 8 15 8" />
        </svg>
        Saved
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1.5 z-50 min-w-[240px] rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg overflow-hidden">
          {/* Save current config */}
          <div className="p-2 border-b border-zinc-100 dark:border-zinc-800">
            {showSaveInput ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSave();
                    if (e.key === "Escape") {
                      setShowSaveInput(false);
                      setSaveName("");
                    }
                  }}
                  placeholder="Query name…"
                  className="flex-1 text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-2.5 py-1 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  // biome-ignore lint/a11y/noAutofocus: intentional focus on show
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!saveName.trim() || saving}
                  className="px-2.5 py-1 text-sm font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {saving ? "…" : "Save"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSaveInput(true)}
                className="w-full text-left text-sm px-2 py-1.5 rounded-md text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
              >
                + Save current
              </button>
            )}
          </div>

          {/* Query list */}
          <div className="max-h-56 overflow-y-auto">
            {queries.length === 0 ? (
              <p className="text-xs text-zinc-400 dark:text-zinc-500 px-3 py-3 text-center">
                No saved queries yet
              </p>
            ) : (
              queries.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between px-3 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 group"
                >
                  <button
                    type="button"
                    onClick={() => handleLoad(q)}
                    className="flex-1 text-left text-sm text-zinc-700 dark:text-zinc-300 truncate pr-2 focus:outline-none"
                  >
                    {q.name}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(q.id, e)}
                    className="shrink-0 text-zinc-300 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label={`Delete saved query "${q.name}"`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
