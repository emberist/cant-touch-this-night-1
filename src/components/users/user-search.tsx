"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { UserSearchResponse, UserSummary } from "@/lib/types/api";

// ─── Pure helper exports (tested in unit tests) ───────────────────────────────

/**
 * Formats an ISO timestamp to a readable "last seen" date string.
 * Includes the year, month, and day.
 */
export function formatLastSeen(isoString: string): string {
  return new Date(isoString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Returns the primary display label for a user in search results.
 * Prefers userId over deviceId; falls back to "anonymous" if both are null.
 */
export function getUserDisplayLabel(
  userId: string | null,
  deviceId: string | null,
): string {
  if (userId !== null) return userId;
  if (deviceId !== null) return deviceId;
  return "anonymous";
}

/**
 * Builds the URL path for navigating to a user's profile detail page.
 * - Identified users: /users/{userId}
 * - Anonymous devices: /users/device:{deviceId}
 * - Both null: /users/unknown
 */
export function buildUserProfilePath(
  userId: string | null,
  deviceId: string | null,
): string {
  if (userId !== null) return `/users/${userId}`;
  if (deviceId !== null) return `/users/device:${deviceId}`;
  return "/users/unknown";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function LoadingSpinner(): React.ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-5 h-5 border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-600 dark:border-t-zinc-300 rounded-full animate-spin" />
      <span className="text-sm text-zinc-500 dark:text-zinc-400">
        Searching…
      </span>
    </div>
  );
}

function EmptyState({ query }: { query: string }): React.ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-2">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        No users found for{" "}
        <span className="font-medium text-zinc-700 dark:text-zinc-300">
          &ldquo;{query}&rdquo;
        </span>
        .
      </p>
      <p className="text-xs text-zinc-400 dark:text-zinc-500">
        Try searching by user ID, email, or device ID.
      </p>
    </div>
  );
}

function InitialState(): React.ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-2">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Search by user identity (email, user ID) or device ID.
      </p>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}): React.ReactElement {
  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-400">
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 text-sm underline underline-offset-2 hover:opacity-80 transition-opacity"
      >
        Retry
      </button>
    </div>
  );
}

function UserResultRow({ user }: { user: UserSummary }): React.ReactElement {
  const displayLabel = getUserDisplayLabel(user.userId, user.deviceId);
  const profilePath = buildUserProfilePath(user.userId, user.deviceId);
  const isAnonymous = user.userId === null;

  return (
    <Link
      href={profilePath}
      className="flex items-center justify-between px-5 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors border-b border-zinc-100 dark:border-zinc-800 last:border-b-0 group"
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Avatar placeholder */}
        <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center shrink-0 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {displayLabel.charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            {isAnonymous && (
              <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-100 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400">
                anon
              </span>
            )}
            <span
              className="font-mono text-sm text-zinc-800 dark:text-zinc-200 truncate group-hover:text-zinc-900 dark:group-hover:text-zinc-100"
              title={displayLabel}
            >
              {displayLabel}
            </span>
          </div>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
            Last seen {formatLastSeen(user.lastSeen)}
          </p>
        </div>
      </div>

      <div className="shrink-0 flex items-center gap-4 ml-4">
        <div className="text-right">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {user.eventCount.toLocaleString()}
          </p>
          <p className="text-xs text-zinc-400 dark:text-zinc-500">events</p>
        </div>
        <span className="text-zinc-300 dark:text-zinc-600 group-hover:text-zinc-400 dark:group-hover:text-zinc-500 transition-colors">
          →
        </span>
      </div>
    </Link>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const DEBOUNCE_MS = 300;

export default function UserSearch(): React.ReactElement {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const performSearch = useCallback((q: string): void => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ query: q });
    fetch(`/api/users?${params.toString()}`)
      .then((res) => res.json() as Promise<UserSearchResponse>)
      .then((data) => {
        setUsers(data.users);
        setHasSearched(true);
      })
      .catch(() => setError("Failed to search users. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (debounceRef.current !== null) clearTimeout(debounceRef.current);

    if (query.trim().length === 0) {
      setUsers([]);
      setHasSearched(false);
      setLoading(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      performSearch(query.trim());
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current !== null) clearTimeout(debounceRef.current);
    };
  }, [query, performSearch]);

  const showResults = hasSearched && !loading && error === null;

  return (
    <div className="space-y-4">
      {/* Search input */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">
          <svg
            className="w-4 h-4 text-zinc-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
            />
          </svg>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by email, user ID, or device ID…"
          className="w-full pl-10 pr-4 py-2.5 text-sm border border-zinc-200 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
        />
      </div>

      {/* Results panel */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm bg-white dark:bg-zinc-900">
        {loading && <LoadingSpinner />}

        {error !== null && !loading && (
          <div className="p-4">
            <ErrorState
              message={error}
              onRetry={() => {
                if (query.trim().length > 0) performSearch(query.trim());
              }}
            />
          </div>
        )}

        {!loading && error === null && !hasSearched && <InitialState />}

        {showResults && users.length === 0 && <EmptyState query={query} />}

        {showResults && users.length > 0 && (
          <div>
            <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40">
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
                {users.length} result{users.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div>
              {users.map((user) => (
                <UserResultRow
                  key={user.userId ?? `device:${user.deviceId}`}
                  user={user}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
