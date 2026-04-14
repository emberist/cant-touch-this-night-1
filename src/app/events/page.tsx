"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";
import type {
  EventNamesResponse,
  EventQueryResponse,
  ResolvedEvent,
} from "@/lib/types/api";
import type { PropertyValue } from "@/lib/types/domain";

// ─── Pure helper exports (tested in unit tests) ───────────────────────────────

export function formatTimestamp(isoString: string): string {
  return new Date(isoString).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatPageInfo(
  offset: number,
  limit: number,
  total: number,
): string {
  if (total === 0) {
    return "Showing 0 of 0";
  }
  const start = offset + 1;
  const end = Math.min(offset + limit, total);
  return `Showing ${start}–${end} of ${total}`;
}

export function truncateProperties(
  properties: Record<string, PropertyValue>,
  maxVisible: number,
): { entries: Array<[string, PropertyValue]>; overflowCount: number } {
  const allEntries = Object.entries(properties) as Array<
    [string, PropertyValue]
  >;
  if (allEntries.length <= maxVisible) {
    return { entries: allEntries, overflowCount: 0 };
  }
  return {
    entries: allEntries.slice(0, maxVisible),
    overflowCount: allEntries.length - maxVisible,
  };
}

export function getIdentityDisplay(
  resolvedUserId: string | null,
  deviceId: string | null,
): { label: string; isAnonymous: boolean } {
  if (resolvedUserId !== null) {
    return { label: resolvedUserId, isAnonymous: false };
  }
  if (deviceId !== null) {
    return { label: deviceId, isAnonymous: true };
  }
  return { label: "anonymous", isAnonymous: true };
}

// ─── Event badge color mapping ────────────────────────────────────────────────

const EVENT_COLORS: Record<string, string> = {
  "Page Viewed":
    "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "Button Clicked":
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "Signup Started":
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  "Signup Completed":
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  "Purchase Completed":
    "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  "Feature Used":
    "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

const FALLBACK_COLOR =
  "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";

function eventBadgeColor(name: string): string {
  return EVENT_COLORS[name] ?? FALLBACK_COLOR;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function LoadingSpinner(): React.ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <div className="w-6 h-6 border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-600 dark:border-t-zinc-300 rounded-full animate-spin" />
      <span className="text-sm text-zinc-500 dark:text-zinc-400">
        Loading events…
      </span>
    </div>
  );
}

function EmptyState({
  filtered,
  onClear,
}: {
  filtered: boolean;
  onClear: () => void;
}): React.ReactElement {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-2">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {filtered ? "No events match the selected filter." : "No events found."}
      </p>
      {filtered && (
        <button
          type="button"
          onClick={onClear}
          className="text-sm text-zinc-600 dark:text-zinc-400 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
        >
          Clear filter
        </button>
      )}
    </div>
  );
}

function EventRow({
  event,
  striped,
}: {
  event: ResolvedEvent;
  striped: boolean;
}): React.ReactElement {
  const { label, isAnonymous } = getIdentityDisplay(
    event.resolvedUserId,
    event.deviceId,
  );
  const { entries, overflowCount } = truncateProperties(event.properties, 3);

  return (
    <tr
      className={
        striped
          ? "bg-zinc-50/60 dark:bg-zinc-800/20"
          : "bg-white dark:bg-zinc-900"
      }
    >
      {/* Timestamp */}
      <td className="px-4 py-3 whitespace-nowrap">
        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
          {formatTimestamp(event.timestamp)}
        </span>
      </td>

      {/* Event name badge */}
      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${eventBadgeColor(event.eventName)}`}
        >
          {event.eventName}
        </span>
      </td>

      {/* Identity */}
      <td className="px-4 py-3 max-w-[200px]">
        <div className="flex items-center gap-1.5 min-w-0">
          {isAnonymous && (
            <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500">
              anon
            </span>
          )}
          <span
            className={`truncate text-xs font-mono ${
              isAnonymous
                ? "text-zinc-400 dark:text-zinc-500"
                : "text-zinc-800 dark:text-zinc-200"
            }`}
            title={label}
          >
            {label}
          </span>
        </div>
      </td>

      {/* Properties */}
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1 items-center">
          {entries.map(([key, value]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1 text-xs bg-zinc-100 dark:bg-zinc-800 rounded px-1.5 py-0.5 max-w-[180px]"
            >
              <span className="text-zinc-500 dark:text-zinc-400 shrink-0">
                {key}
              </span>
              <span className="text-zinc-700 dark:text-zinc-300 font-medium truncate">
                {String(value)}
              </span>
            </span>
          ))}
          {overflowCount > 0 && (
            <span className="text-xs text-zinc-400 dark:text-zinc-500">
              +{overflowCount} more
            </span>
          )}
          {entries.length === 0 && (
            <span className="text-xs text-zinc-300 dark:text-zinc-600 italic">
              —
            </span>
          )}
        </div>
      </td>
    </tr>
  );
}

// ─── Page component ───────────────────────────────────────────────────────────

export default function EventExplorerPage(): React.ReactElement {
  const [events, setEvents] = useState<ResolvedEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [eventNames, setEventNames] = useState<string[]>([]);
  const [selectedEventName, setSelectedEventName] = useState<string>("");
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const limit = DEFAULT_PAGE_SIZE;

  // Fetch distinct event names once on mount
  useEffect(() => {
    fetch("/api/events/names")
      .then((res) => res.json() as Promise<EventNamesResponse>)
      .then((data) => setEventNames(data.names))
      .catch(() => {
        // Silently ignore — the filter just won't be pre-populated
      });
  }, []);

  // Fetch events whenever filter or pagination changes
  useEffect(() => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (selectedEventName) params.set("eventName", selectedEventName);
    params.set("limit", String(limit));
    params.set("offset", String(offset));

    fetch(`/api/events?${params.toString()}`)
      .then((res) => res.json() as Promise<EventQueryResponse>)
      .then((data) => {
        setEvents(data.events);
        setTotal(data.total);
      })
      .catch(() =>
        setError(
          "Failed to load events. Please check your connection and try again.",
        ),
      )
      .finally(() => setLoading(false));
  }, [selectedEventName, offset, limit]);

  function handleFilterChange(name: string): void {
    setSelectedEventName(name);
    setOffset(0);
  }

  const isPreviousDisabled = offset === 0;
  const isNextDisabled = offset + limit >= total;

  return (
    <div className="p-8 max-w-[1400px]">
      {/* Header */}
      <div className="mb-6">
        <h1
          className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
          data-testid="page-events"
        >
          Event Explorer
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Browse and inspect raw events in reverse chronological order
        </p>
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex items-center gap-3">
        <label
          htmlFor="event-name-filter"
          className="text-sm font-medium text-zinc-600 dark:text-zinc-400 shrink-0"
        >
          Filter by event
        </label>
        <select
          id="event-name-filter"
          value={selectedEventName}
          onChange={(e) => handleFilterChange(e.target.value)}
          className="text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500 min-w-[200px]"
        >
          <option value="">All Events</option>
          {eventNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {/* Error banner */}
      {error !== null && (
        <div className="mb-4 flex items-center gap-3 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-400">
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setLoading(true);
              const params = new URLSearchParams();
              if (selectedEventName) params.set("eventName", selectedEventName);
              params.set("limit", String(limit));
              params.set("offset", String(offset));
              fetch(`/api/events?${params.toString()}`)
                .then((res) => res.json() as Promise<EventQueryResponse>)
                .then((data) => {
                  setEvents(data.events);
                  setTotal(data.total);
                })
                .catch(() =>
                  setError(
                    "Failed to load events. Please check your connection and try again.",
                  ),
                )
                .finally(() => setLoading(false));
            }}
            className="shrink-0 text-sm underline underline-offset-2 hover:opacity-80 transition-opacity"
          >
            Retry
          </button>
        </div>
      )}

      {/* Table card */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          {loading ? (
            <LoadingSpinner />
          ) : events.length === 0 ? (
            <EmptyState
              filtered={selectedEventName !== ""}
              onClear={() => handleFilterChange("")}
            />
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-700">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide w-44">
                    Timestamp
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide w-44">
                    Event
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide w-52">
                    Identity
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
                    Properties
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {events.map((event, i) => (
                  <EventRow
                    key={event.id}
                    event={event}
                    striped={i % 2 !== 0}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Pagination footer */}
      {!loading && error === null && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {formatPageInfo(offset, limit, total)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOffset((prev) => Math.max(0, prev - limit))}
              disabled={isPreviousDisabled}
              className="px-3 py-1.5 text-sm rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              ← Previous
            </button>
            <button
              type="button"
              onClick={() => setOffset((prev) => prev + limit)}
              disabled={isNextDisabled}
              className="px-3 py-1.5 text-sm rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
