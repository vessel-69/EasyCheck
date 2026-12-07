"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AccountAvatar } from "@/components/account-avatar";
import { CompletenessBadge } from "@/components/completeness-badge";
import {
  AlertIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  InfoIcon,
  SearchIcon,
  SparkIcon,
} from "@/components/icons";
import { StatCard } from "@/components/stat-card";
import { copyText } from "@/lib/clipboard";
import { diffSnapshots } from "@/lib/diff";
import {
  downloadFile,
  exportFilename,
  mimeFor,
  RELATIONSHIP_LABEL,
  serialize,
  type ExportFormat,
} from "@/lib/export";
import { formatDateTime, formatNumber, pluralize } from "@/lib/format";
import type {
  AccountResult,
  ComparisonResult,
  DatasetMeta,
  SnapshotDiff,
} from "@/lib/types";

type TabKey = "notFollowingBack" | "mutual" | "notFollowedBack";
type SavedState = "saved" | "saving" | "not-saved" | "error" | undefined;

const PAGE_SIZE = 200;

const STATUS_CLASS: Record<AccountResult["status"], string> = {
  mutual: "bg-accent-soft text-accent-ink",
  not_following_back: "bg-warning-soft text-warning",
  not_followed_back: "bg-surface-2 text-muted",
};

const TAB_META: Record<TabKey, { label: string; description: string; empty: string }> = {
  notFollowingBack: {
    label: "Not following back",
    description: "Accounts you follow that don't follow you back.",
    empty: "Nobody in this list. Everyone you follow follows you back.",
  },
  mutual: {
    label: "Mutual",
    description: "Accounts you follow that follow you back.",
    empty: "No mutual connections were found in these datasets.",
  },
  notFollowedBack: {
    label: "Follows you",
    description: "Accounts that follow you but that you don't follow back.",
    empty: "No accounts follow you without a follow back in these datasets.",
  },
};

export interface ResultsDashboardProps {
  result: ComparisonResult;
  previous?: ComparisonResult | null;
  diff?: SnapshotDiff | null;
  onNewCheck?: () => void;
  savedState?: SavedState;
  saveError?: string;
  initialTab?: TabKey;
  showHistoryLink?: boolean;
}

function DatasetSummary({ title, meta, accounts }: { title: string; meta: DatasetMeta; accounts: number }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{title}</p>
        <CompletenessBadge status={meta.completeness} />
      </div>
      <p className="mt-1 truncate text-xs text-muted" title={meta.sourceLabel}>
        {meta.sourceLabel}
      </p>
      <p className="mt-1 text-xs text-muted">
        {pluralize(accounts, "account")} · imported {formatDateTime(meta.retrievedAt)}
        {meta.duplicateRecords > 0
          ? ` · ${pluralize(meta.duplicateRecords, "duplicate")} removed`
          : ""}
        {meta.invalidRecords > 0 ? ` · ${formatNumber(meta.invalidRecords)} unreadable` : ""}
      </p>
    </div>
  );
}

export function ResultsDashboard({
  result,
  previous,
  diff,
  onNewCheck,
  savedState,
  saveError,
  initialTab = "notFollowingBack",
  showHistoryLink = true,
}: ResultsDashboardProps) {
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"az" | "za">("az");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  const changes = useMemo<SnapshotDiff | null>(() => {
    if (diff) return diff;
    if (previous) return diffSnapshots(previous, result);
    return null;
  }, [diff, previous, result]);

  const changeSets = useMemo(() => {
    if (!changes) return null;
    return {
      newlyFollowed: new Set(changes.newlyFollowed.map((account) => account.key)),
      followedBack: new Set(changes.followedBack.map((account) => account.key)),
      stoppedFollowingYou: new Set(changes.stoppedFollowingYou.map((account) => account.key)),
    };
  }, [changes]);

  const tabs = useMemo(
    () => [
      { key: "notFollowingBack" as const, accounts: result.notFollowingBack },
      { key: "mutual" as const, accounts: result.mutual },
      { key: "notFollowedBack" as const, accounts: result.notFollowedBack },
    ],
    [result],
  );

  const activeAccounts = useMemo(
    () => tabs.find((entry) => entry.key === tab)?.accounts ?? [],
    [tabs, tab],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const base = needle
      ? activeAccounts.filter((account) => account.key.includes(needle))
      : activeAccounts;
    const sorted = [...base];
    if (sort === "za") sorted.reverse();
    return sorted;
  }, [activeAccounts, query, sort]);

  const visible = filtered.slice(0, limit);
  const uniqueWarnings = useMemo(() => [...new Set(result.warnings)], [result.warnings]);

  function changeTag(account: AccountResult) {
    if (!changeSets) return null;
    if (tab === "notFollowingBack" && changeSets.newlyFollowed.has(account.key)) {
      return { label: "Newly followed", className: "bg-surface-2 text-muted" };
    }
    if (tab === "mutual" && changeSets.followedBack.has(account.key)) {
      return { label: "Followed back", className: "bg-accent-soft text-accent-ink" };
    }
    if (tab === "notFollowedBack" && changeSets.stoppedFollowingYou.has(account.key)) {
      return { label: "Stopped following you", className: "bg-danger-soft text-danger" };
    }
    return null;
  }

  async function handleCopy() {
    const ok = await copyText(filtered.map((account) => account.username).join("\n"));
    setCopied(ok);
    setAnnouncement(
      ok
        ? `Copied ${formatNumber(filtered.length)} usernames to the clipboard.`
        : "Copy failed. Your browser blocked clipboard access.",
    );
  }

  function handleExport(format: ExportFormat) {
    downloadFile(
      exportFilename(result, tab, format),
      serialize(result, tab, format),
      mimeFor(format),
    );
    setAnnouncement(
      `${format.toUpperCase()} file exported for ${TAB_META[tab].label.toLowerCase()}.`,
    );
  }

  const delta = (previousValue: number | undefined, currentValue: number) =>
    typeof previousValue === "number" ? currentValue - previousValue : null;

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Comparison result</p>
          <h2
            id="results-heading"
            className="mt-1 truncate font-display text-3xl tracking-tight sm:text-4xl"
          >
            {result.profile ? `@${result.displayProfile}` : "Your account"}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span>{formatDateTime(result.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <CompletenessBadge status={result.status} />
            {savedState === "saved" ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-accent-ink">
                  <CheckIcon className="h-3.5 w-3.5" /> Saved on this device
                </span>
              </>
            ) : null}
            {savedState === "saving" ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Saving…</span>
              </>
            ) : null}
            {savedState === "not-saved" ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Not saved to history</span>
              </>
            ) : null}
            {savedState === "error" ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-danger">{saveError ?? "Could not save to history"}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {showHistoryLink ? (
            <Link href="/history" className="btn-secondary">
              View history
            </Link>
          ) : null}
          {onNewCheck ? (
            <button type="button" className="btn-primary" onClick={onNewCheck}>
              New check
            </button>
          ) : null}
        </div>
      </div>

      {result.status !== "complete" ? (
        <div className="rounded-2xl border border-warning/30 bg-warning-soft p-4 text-sm">
          <div className="flex items-start gap-2.5">
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div>
              <p className="font-medium text-warning">
                These results are {result.status}. Don&apos;t treat them as a full picture.
              </p>
              {uniqueWarnings.length > 0 ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-warning/90">
                  {uniqueWarnings.slice(0, 5).map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-2 text-warning/90">
                Missing accounts are reported separately from real comparison results.
                Re-import a complete export before drawing conclusions.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Followers"
          value={result.stats.followers}
          delta={delta(previous?.stats.followers, result.stats.followers)}
        />
        <StatCard
          label="Following"
          value={result.stats.following}
          delta={delta(previous?.stats.following, result.stats.following)}
        />
        <StatCard label="Mutual" value={result.stats.mutual} />
        <StatCard
          label="Not following back"
          value={result.stats.notFollowingBack}
          tone="accent"
          delta={delta(previous?.stats.notFollowingBack, result.stats.notFollowingBack)}
        />
        <StatCard
          label="Not followed back"
          value={result.stats.notFollowedBack}
          hint="They follow you"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <DatasetSummary
          title="Followers data"
          meta={result.datasets.followers}
          accounts={result.stats.followers}
        />
        <DatasetSummary
          title="Following data"
          meta={result.datasets.following}
          accounts={result.stats.following}
        />
      </div>

      <div className="card overflow-hidden">
        <div
          role="tablist"
          aria-label="Result categories"
          className="flex gap-1 overflow-x-auto border-b border-line px-2 pt-2"
        >
          {tabs.map((entry) => {
            const selected = entry.key === tab;
            return (
              <button
                key={entry.key}
                type="button"
                role="tab"
                id={`tab-${entry.key}`}
                aria-selected={selected}
                aria-controls={`panel-${entry.key}`}
                onClick={() => {
                  setTab(entry.key);
                  setLimit(PAGE_SIZE);
                }}
                className={`flex shrink-0 items-center gap-2 rounded-t-lg px-3.5 py-2.5 text-sm transition-colors ${
                  selected
                    ? "border-b-2 border-accent font-medium text-ink"
                    : "border-b-2 border-transparent text-muted hover:text-ink"
                }`}
              >
                {TAB_META[entry.key].label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                    selected ? "bg-accent-soft text-accent-ink" : "bg-surface-2 text-muted"
                  }`}
                >
                  {formatNumber(entry.accounts.length)}
                </span>
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          className="p-3 sm:p-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setLimit(PAGE_SIZE);
                }}
                placeholder="Search usernames"
                aria-label="Search usernames"
                className="input !pl-9"
              />
            </div>

            <label className="sr-only" htmlFor="result-sort">
              Sort accounts
            </label>
            <select
              id="result-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as "az" | "za");
                setLimit(PAGE_SIZE);
              }}
              className="input !w-auto !py-2.5"
            >
              <option value="az">A to Z</option>
              <option value="za">Z to A</option>
            </select>

            <button type="button" onClick={handleCopy} className="btn-secondary !py-2.5">
              {copied ? (
                <CheckIcon className="h-4 w-4" />
              ) : (
                <CopyIcon className="h-4 w-4" />
              )}
              {copied ? "Copied" : "Copy"}
            </button>

            <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1">
              <DownloadIcon className="ml-1.5 h-3.5 w-3.5 text-muted" aria-hidden="true" />
              {(["csv", "txt", "json"] as const).map((format) => (
                <button
                  key={format}
                  type="button"
                  onClick={() => handleExport(format)}
                  className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  aria-label={`Export ${TAB_META[tab].label} as ${format.toUpperCase()}`}
                >
                  {format}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-3 text-xs text-muted">{TAB_META[tab].description}</p>

          {activeAccounts.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-line px-6 py-12 text-center">
              <SparkIcon className="mx-auto h-6 w-6 text-muted" />
              <p className="mt-3 text-sm font-medium">Nothing here</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                {TAB_META[tab].empty}
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-line px-6 py-12 text-center">
              <p className="text-sm font-medium">No usernames match “{query}”</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-3 text-sm text-accent-ink underline underline-offset-4"
              >
                Clear search
              </button>
            </div>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-line">
                {visible.map((account) => {
                  const tag = changeTag(account);
                  return (
                    <li
                      key={account.key}
                      className="flex items-center gap-3 py-2.5 transition-colors hover:bg-surface-2/50"
                    >
                      <AccountAvatar username={account.username} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <a
                            href={`https://www.instagram.com/${encodeURIComponent(account.username)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate text-sm font-medium hover:text-accent-ink"
                          >
                            {account.username}
                          </a>
                          {tag ? <span className={`badge ${tag.className}`}>{tag.label}</span> : null}
                        </div>
                        <p className="mt-0.5 text-xs text-muted">
                          {RELATIONSHIP_LABEL[account.status]}
                        </p>
                      </div>
                      <span className={`badge hidden sm:inline-flex ${STATUS_CLASS[account.status]}`}>
                        {RELATIONSHIP_LABEL[account.status]}
                      </span>
                      <a
                        href={`https://www.instagram.com/${encodeURIComponent(account.username)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-icon !h-8 !w-8 shrink-0"
                        aria-label={`Open ${account.username} on Instagram`}
                      >
                        <ExternalLinkIcon className="h-3.5 w-3.5" />
                      </a>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
                <span>
                  Showing {formatNumber(visible.length)} of{" "}
                  {query
                    ? pluralize(filtered.length, "matching account")
                    : pluralize(filtered.length, "account")}
                </span>
                {visible.length < filtered.length ? (
                  <button
                    type="button"
                    onClick={() => setLimit((current) => current + PAGE_SIZE)}
                    className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 font-medium text-ink transition-colors hover:border-accent/40 hover:bg-accent-soft"
                  >
                    Show {formatNumber(Math.min(PAGE_SIZE, filtered.length - visible.length))} more
                    <ChevronDownIcon className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </>
          )}

          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-line bg-surface-2/50 p-3 text-xs text-muted">
        <InfoIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p>
          EasyCheck never unfollows, follows, or messages anyone. Open an account on
          Instagram to act on it yourself. Results reflect the imported files and the
          time they were exported.
        </p>
      </div>
    </section>
  );
}

export type { TabKey };
