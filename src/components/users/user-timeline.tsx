"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";
import type { ResolvedEvent, UserProfileDetail } from "@/lib/types/api";
import type { PropertyValue } from "@/lib/types/domain";

// ─── Pure helper exports (tested in unit tests) ───────────────────────────────

/**
 * Formats an ISO timestamp for event timeline display.
 * Includes date and time (e.g. "Apr 14, 2026, 3:42 PM").
 */
export function formatEventTimestamp(isoString: string): string {
  return new Date(isoString).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Returns a display label for the source device of an event.
 * Falls back to "Direct" when deviceId is null (event was sent with only a userId).
 */
export function getSourceDeviceLabel(deviceId: string | null): string {
  if (deviceId !== null) return deviceId;
  return "Direct";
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
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="w-5 h-5 border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-600 dark:border-t-zinc-300 rounded-full animate-spin" />
      <span className="text-sm text-zinc-500 dark:text-zinc-400">
        Loading profile…
      </span>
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

function PropertyBadges({
  properties,
}: {
  properties: Record<string, PropertyValue>;
}): React.ReactElement {
  const entries = Object.entries(properties) as Array<[string, PropertyValue]>;
  if (entries.length === 0) {
    return (
      <span className="text-xs text-zinc-300 dark:text-zinc-600 italic">—</span>
    );
  }
  return (
    <div className="flex flex-wrap gap-1">
      {entries.map(([key, value]) => (
        <span
          key={key}
          className="inline-flex items-center gap-1 text-xs bg-zinc-100 dark:bg-zinc-800 rounded px-1.5 py-0.5 max-w-[200px]"
        >
          <span className="text-zinc-500 dark:text-zinc-400 shrink-0">
            {key}
          </span>
          <span className="text-zinc-700 dark:text-zinc-300 font-medium truncate">
            {String(value)}
          </span>
        </span>
      ))}
    </div>
  );
}

function TimelineEvent({
  event,
}: {
  event: ResolvedEvent;
}): React.ReactElement {
  const deviceLabel = getSourceDeviceLabel(event.deviceId);
  const isDirectSource = event.deviceId === null;

  return (
    <div className="relative flex gap-4 pb-6 last:pb-0">
      {/* Vertical line */}
      <div className="absolute left-3.5 top-7 bottom-0 w-px bg-zinc-100 dark:bg-zinc-800 last:hidden" />

      {/* Dot */}
      <div className="relative shrink-0 flex items-start pt-0.5">
        <div className="w-7 h-7 rounded-full bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-700 flex items-center justify-center z-10">
          <div className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pt-0.5">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${eventBadgeColor(event.eventName)}`}
            >
              {event.eventName}
            </span>
            <span className="text-xs text-zinc-400 dark:text-zinc-500 font-mono">
              {isDirectSource ? (
                <span className="italic">Direct</span>
              ) : (
                <span
                  title={deviceLabel}
                  className="truncate max-w-[160px] inline-block align-bottom"
                >
                  {deviceLabel}
                </span>
              )}
            </span>
          </div>
          <span className="font-mono text-xs text-zinc-400 dark:text-zinc-500 whitespace-nowrap shrink-0">
            {formatEventTimestamp(event.timestamp)}
          </span>
        </div>

        <div className="mt-1.5">
          <PropertyBadges properties={event.properties} />
        </div>
      </div>
    </div>
  );
}

// ─── Identity Cluster ─────────────────────────────────────────────────────────

function IdentityCluster({
  profile,
}: {
  profile: UserProfileDetail;
}): React.ReactElement {
  return (
    <div
      data-testid="identity-cluster"
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-sm"
    >
      <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40">
        <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
          Identity Cluster
        </h2>
      </div>
      <div className="p-5 space-y-4">
        {/* User identity */}
        <div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
            User Identity
          </p>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-mono bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
            {profile.userId}
          </span>
        </div>

        {/* Device identities */}
        {profile.deviceIds.length > 0 && (
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
              Linked Devices ({profile.deviceIds.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {profile.deviceIds.map((did) => (
                <span
                  key={did}
                  className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                  title={did}
                >
                  {did}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              First seen
            </p>
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mt-0.5">
              {profile.firstSeen
                ? new Date(profile.firstSeen).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              Last seen
            </p>
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mt-0.5">
              {profile.lastSeen
                ? new Date(profile.lastSeen).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              Total events
            </p>
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mt-0.5">
              {profile.eventCount.toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface UserTimelineProps {
  /** The userId to fetch. May be prefixed with "device:" for anonymous lookups. */
  userId: string;
}

export default function UserTimeline({
  userId,
}: UserTimelineProps): React.ReactElement {
  const [profile, setProfile] = useState<UserProfileDetail | null>(null);
  const [events, setEvents] = useState<ResolvedEvent[]>([]);
  const [eventsTotal, setEventsTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const limit = DEFAULT_PAGE_SIZE;

  const fetchProfile = useCallback(
    (newOffset: number, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const params = new URLSearchParams({
        limit: String(limit),
        offset: String(newOffset),
      });

      fetch(`/api/users/${encodeURIComponent(userId)}?${params.toString()}`)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          return res.json() as Promise<UserProfileDetail>;
        })
        .then((data) => {
          setProfile(data);
          setEventsTotal(data.eventsTotal);
          if (append) {
            setEvents((prev) => [...prev, ...data.events]);
          } else {
            setEvents(data.events);
          }
          setOffset(newOffset);
        })
        .catch(() => setError("Failed to load user profile. Please try again."))
        .finally(() => {
          setLoading(false);
          setLoadingMore(false);
        });
    },
    [userId, limit],
  );

  useEffect(() => {
    fetchProfile(0, false);
  }, [fetchProfile]);

  function handleLoadMore(): void {
    const nextOffset = offset + limit;
    fetchProfile(nextOffset, true);
  }

  if (loading) return <LoadingSpinner />;

  if (error !== null) {
    return (
      <ErrorState message={error} onRetry={() => fetchProfile(0, false)} />
    );
  }

  if (profile === null) return <LoadingSpinner />;

  const hasMore = events.length < eventsTotal;

  return (
    <div className="space-y-6">
      <IdentityCluster profile={profile} />

      {/* Event timeline */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-sm">
        <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
            Event Timeline
          </h2>
          <span className="text-xs text-zinc-400 dark:text-zinc-500">
            {events.length} of {eventsTotal.toLocaleString()} events
          </span>
        </div>

        <div className="p-5">
          {events.length === 0 ? (
            <p className="text-sm text-zinc-400 dark:text-zinc-500 text-center py-8">
              No events found for this user.
            </p>
          ) : (
            <div>
              {events.map((event) => (
                <TimelineEvent key={event.id} event={event} />
              ))}
            </div>
          )}

          {hasMore && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="px-4 py-2 text-sm rounded-md border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
