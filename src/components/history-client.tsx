"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChangeSummary } from "@/components/change-summary";
import { CompletenessBadge } from "@/components/completeness-badge";
import { HistoryIcon, TrashIcon } from "@/components/icons";
import { ResultsDashboard } from "@/components/results-dashboard";
import { deleteComparison, listComparisons } from "@/lib/db";
import { diffSnapshots } from "@/lib/diff";
import { formatDateTime, formatNumber, formatRelative, pluralize } from "@/lib/format";
import type { ComparisonResult } from "@/lib/types";

export function HistoryClient() {
  const [rows, setRows] = useState<ComparisonResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [profileFilter, setProfileFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await listComparisons();
      setRows(data);
      setSelectedId((current) =>
        current && data.some((row) => row.id === current) ? current : (data[0]?.id ?? null),
      );
      setError(null);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Local history could not be loaded in this browser.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    listComparisons()
      .then((data) => {
        if (cancelled) return;
        setRows(data);
        setSelectedId((current) =>
          current && data.some((row) => row.id === current) ? current : (data[0]?.id ?? null),
        );
        setError(null);
      })
      .catch((failure) => {
        if (cancelled) return;
        setError(
          failure instanceof Error
            ? failure.message
            : "Local history could not be loaded in this browser.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const profiles = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of rows) {
      map.set(row.profile, row.displayProfile);
    }
    return [...map.entries()];
  }, [rows]);

  const filtered = useMemo(
    () =>
      profileFilter === "all"
        ? rows
        : rows.filter((row) => row.profile === profileFilter),
    [rows, profileFilter],
  );

  const selected = useMemo(
    () => filtered.find((row) => row.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  const previous = useMemo(() => {
    if (!selected || !selected.profile) return null;
    const index = rows.findIndex((row) => row.id === selected.id);
    if (index < 0) return null;
    return (
      rows
        .slice(index + 1)
        .find((row) => row.profile === selected.profile) ?? null
    );
  }, [rows, selected]);

  const changes = useMemo(
    () => (selected && previous ? diffSnapshots(previous, selected) : null),
    [selected, previous],
  );

  async function handleDelete(id: string) {
    if (
      !window.confirm(
        "Delete this saved comparison? This removes it from this browser and cannot be undone.",
      )
    ) {
      return;
    }
    setBusyId(id);
    try {
      await deleteComparison(id);
      setRows((current) => current.filter((row) => row.id !== id));
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "The comparison could not be deleted.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="eyebrow">History</p>
          <h1 className="mt-2 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            Your saved checks.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            Comparisons are stored only in this browser, on this device. Open one to
            review its results, or compare it with the snapshot before it.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/check" className="btn-primary">
            New check
          </Link>
          <Link href="/settings" className="btn-secondary">
            Data settings
          </Link>
        </div>
      </header>

      {error ? (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              void load();
            }}
            className="font-medium underline"
          >
            Try again
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="mt-8 grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]" aria-busy="true">
          <div className="space-y-2">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-24 animate-pulse rounded-xl bg-surface-2" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-2xl bg-surface-2" />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-line px-6 py-16 text-center">
          <HistoryIcon className="mx-auto h-8 w-8 text-muted" />
          <h2 className="mt-4 text-lg font-semibold">No saved checks yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Run your first comparison and it will appear here automatically. History
            stays in this browser unless you delete it.
          </p>
          <Link href="/check" className="btn-primary mt-6">
            Start a check
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="card p-4">
              <p className="eyebrow">Saved checks</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{formatNumber(rows.length)}</p>
            </div>
            <div className="card p-4">
              <p className="eyebrow">Profiles</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {formatNumber(profiles.length)}
              </p>
            </div>
            <div className="card p-4">
              <p className="eyebrow">Latest</p>
              <p className="mt-1 text-sm font-medium">{formatRelative(rows[0].createdAt)}</p>
              <p className="mt-0.5 text-xs text-muted">{formatDateTime(rows[0].createdAt)}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
            <aside>
              {profiles.length > 1 ? (
                <div className="mb-3">
                  <label className="sr-only" htmlFor="history-profile">
                    Filter by profile
                  </label>
                  <select
                    id="history-profile"
                    value={profileFilter}
                    onChange={(event) => setProfileFilter(event.target.value)}
                    className="input !py-2"
                  >
                    <option value="all">All profiles</option>
                    {profiles.map(([key, display]) => (
                      <option key={key || "unlabeled"} value={key}>
                        {key ? `@${display}` : "Unlabeled checks"}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <ul className="space-y-2">
                {filtered.map((row) => {
                  const active = selected?.id === row.id;
                  return (
                    <li key={row.id} className="flex items-stretch gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedId(row.id)}
                        aria-pressed={active}
                        className={`min-w-0 flex-1 rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? "border-accent/50 bg-accent-soft/60"
                            : "border-line bg-surface hover:border-accent/30"
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-sm font-medium">
                            {row.profile ? `@${row.displayProfile}` : "Your account"}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted">
                            {formatRelative(row.createdAt)}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                          <span>{formatNumber(row.stats.notFollowingBack)} not following back</span>
                          <span aria-hidden="true">·</span>
                          <span>{pluralize(row.stats.followers, "follower")}</span>
                        </div>
                        <div className="mt-2">
                          <CompletenessBadge status={row.status} />
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(row.id)}
                        disabled={busyId === row.id}
                        className="flex w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:border-danger/40 hover:text-danger disabled:opacity-50"
                        aria-label={`Delete comparison from ${formatDateTime(row.createdAt)}`}
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>

              <p className="mt-4 text-xs text-muted">
                History is stored in IndexedDB. Clearing browser data or using private
                mode may remove it.
              </p>
            </aside>

            <div className="min-w-0">
              {selected ? (
                <div className="space-y-6">
                  <ResultsDashboard
                    key={selected.id}
                    result={selected}
                    previous={previous}
                    savedState="saved"
                    showHistoryLink={false}
                  />

                  {changes ? (
                    <ChangeSummary
                      diff={changes}
                      previousDate={previous!.createdAt}
                      currentDate={selected.createdAt}
                    />
                  ) : (
                    <div className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
                      {selected.profile
                        ? "This is the first saved check for this profile, so there is no previous snapshot to compare."
                        : "Add a profile handle when checking to group snapshots and enable change detection."}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => void handleDelete(selected.id)}
                      disabled={busyId === selected.id}
                      className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-muted transition-colors hover:border-danger/40 hover:text-danger disabled:opacity-50"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      Delete this comparison
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted">Select a saved comparison to view it.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
