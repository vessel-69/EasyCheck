"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckIcon,
  DownloadIcon,
  HistoryIcon,
  MonitorIcon,
  MoonIcon,
  ShieldIcon,
  SunIcon,
  TrashIcon,
} from "@/components/icons";
import { clearComparisons, isHistoryAvailable, listComparisons } from "@/lib/db";
import { downloadFile } from "@/lib/export";
import { formatNumber, pluralize } from "@/lib/format";
import { clearProfileLabel } from "@/lib/profile-label";
import {
  resetSettings,
  saveSettings,
  type Settings,
  type ThemePreference,
} from "@/lib/settings";
import { useSettings } from "@/lib/use-settings";

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof SunIcon;
}[] = [
  { value: "system", label: "System", description: "Match your device", icon: MonitorIcon },
  { value: "light", label: "Light", description: "Always light", icon: SunIcon },
  { value: "dark", label: "Dark", description: "Always dark", icon: MoonIcon },
];

export function SettingsClient() {
  const settings = useSettings();
  const [count, setCount] = useState<number | null>(null);
  const [profileCount, setProfileCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = isHistoryAvailable() ? await listComparisons() : [];
        if (cancelled) return;
        setCount(rows.length);
        setProfileCount(new Set(rows.map((row) => row.profile)).size);
      } catch {
        if (!cancelled) setCount(0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function update(patch: Partial<Settings>) {
    saveSettings({ ...settings, ...patch });
  }

  async function exportHistory() {
    setError(null);
    setBusy(true);
    try {
      const rows = await listComparisons();
      if (rows.length === 0) {
        setNotice("There is no saved history to export.");
        return;
      }
      downloadFile(
        `easycheck_history_${new Date().toISOString().slice(0, 10)}.json`,
        `${JSON.stringify(
          {
            app: "EasyCheck",
            exportedAt: new Date().toISOString(),
            comparisons: rows,
          },
          null,
          2,
        )}\n`,
        "application/json",
      );
      setNotice(`Exported ${pluralize(rows.length, "saved comparison")} as JSON.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "History could not be exported.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteHistory() {
    if (
      !window.confirm(
        "Delete all saved comparisons from this browser? This cannot be undone. Exported files are not affected.",
      )
    ) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await clearComparisons();
      setCount(0);
      setProfileCount(0);
      setNotice("All saved comparisons were deleted from this browser.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "History could not be deleted.");
    } finally {
      setBusy(false);
    }
  }

  async function clearEverything() {
    if (
      !window.confirm(
        "Delete saved comparisons and reset your preferences? Imported files are never stored, so there is nothing else to remove.",
      )
    ) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      if (isHistoryAvailable()) await clearComparisons();
      resetSettings();
      clearProfileLabel();
      setCount(0);
      setProfileCount(0);
      setNotice("Local data cleared. Preferences are back to their defaults.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Local data could not be cleared.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <header>
        <p className="eyebrow">Settings</p>
        <h1 className="mt-2 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
          Preferences &amp; your data.
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
          EasyCheck is local-first. Your imported files are never stored, and saved
          results live only in this browser. You are in control of both.
        </p>
      </header>

      {notice ? (
        <div
          role="status"
          className="mt-6 flex items-start gap-2 rounded-xl border border-accent/30 bg-accent-soft p-3.5 text-sm text-accent-ink"
        >
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{notice}</p>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-soft p-3.5 text-sm text-danger"
        >
          <p>{error}</p>
        </div>
      ) : null}

      <div className="mt-8 space-y-5">
        <section className="card p-5 sm:p-6" aria-labelledby="appearance-heading">
          <h2 id="appearance-heading" className="text-base font-semibold">
            Appearance
          </h2>
          <p className="mt-1 text-sm text-muted">Choose how EasyCheck looks on this device.</p>

          <div role="radiogroup" aria-labelledby="appearance-heading" className="mt-4 grid gap-2 sm:grid-cols-3">
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const checked = settings.theme === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${
                    checked
                      ? "border-accent/50 bg-accent-soft"
                      : "border-line bg-surface hover:border-accent/30"
                  }`}
                >
                  <input
                    type="radio"
                    name="theme"
                    value={option.value}
                    checked={checked}
                    onChange={() => update({ theme: option.value })}
                    className="sr-only"
                  />
                  <Icon className={`h-5 w-5 ${checked ? "text-accent-ink" : "text-muted"}`} />
                  <span>
                    <span className="block text-sm font-medium">{option.label}</span>
                    <span className="block text-xs text-muted">{option.description}</span>
                  </span>
                </label>
              );
            })}
          </div>

          <label className="mt-5 flex cursor-pointer items-start gap-2.5 border-t border-line pt-4 text-sm">
            <input
              type="checkbox"
              checked={settings.autoSave}
              onChange={(event) => update({ autoSave: event.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-line accent-[var(--accent)]"
            />
            <span>
              Save new comparisons to local history by default
              <span className="block text-xs text-muted">
                You can still turn this off for an individual check.
              </span>
            </span>
          </label>
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="storage-heading">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="storage-heading" className="text-base font-semibold">
                Local history
              </h2>
              <p className="mt-1 text-sm text-muted">
                Saved results are stored in IndexedDB on this device.
              </p>
            </div>
            <span className="chip">
              <HistoryIcon className="h-3.5 w-3.5" />
              {count === null ? "Checking…" : pluralize(count, "comparison")}
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-surface-2/60 p-3">
              <dt className="text-xs text-muted">Saved comparisons</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {count === null ? "…" : formatNumber(count)}
              </dd>
            </div>
            <div className="rounded-xl bg-surface-2/60 p-3">
              <dt className="text-xs text-muted">Profiles represented</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {formatNumber(profileCount)}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void exportHistory()}
              disabled={busy || count === 0}
              className="btn-secondary"
            >
              <DownloadIcon className="h-4 w-4" />
              Export history as JSON
            </button>
            <button
              type="button"
              onClick={() => void deleteHistory()}
              disabled={busy || count === 0}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-danger/30 px-4 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger-soft disabled:pointer-events-none disabled:opacity-50"
            >
              <TrashIcon className="h-4 w-4" />
              Delete all history
            </button>
          </div>

          <p className="mt-3 text-xs text-muted">
            Imported follower files are never stored. Deleting history removes only the
            saved result lists and their timestamps.
          </p>
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="privacy-heading">
          <h2 id="privacy-heading" className="flex items-center gap-2 text-base font-semibold">
            <ShieldIcon className="h-4 w-4 text-accent-ink" />
            Privacy model
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li className="flex gap-2">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" />
              Files are read with the browser&apos;s File API and compared in memory. No
              follower list is uploaded.
            </li>
            <li className="flex gap-2">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" />
              EasyCheck never asks for an Instagram password, session cookie, or token.
            </li>
            <li className="flex gap-2">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" />
              No analytics, advertising, or third-party tracking scripts are included.
            </li>
            <li className="flex gap-2">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" />
              Saved history contains usernames, relationship status, counts, and
              timestamps, not the raw export files.
            </li>
            <li className="flex gap-2">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-ink" />
              You can delete a single comparison from History, or everything from here.
            </li>
          </ul>
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="account-heading">
          <h2 id="account-heading" className="text-base font-semibold">
            EasyCheck accounts
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            This local-first release does not require or offer EasyCheck accounts. Synced
            history across devices is a planned opt-in feature; until then, use{" "}
            <Link href="/history" className="link">
              local history
            </Link>{" "}
            and the JSON export to move results between devices yourself.
          </p>
        </section>

        <section className="card border-danger/30 p-5 sm:p-6" aria-labelledby="danger-heading">
          <h2 id="danger-heading" className="text-base font-semibold text-danger">
            Delete local data
          </h2>
          <p className="mt-1 text-sm text-muted">
            Removes all saved comparisons and resets appearance and auto-save preferences.
            This cannot be undone.
          </p>
          <button
            type="button"
            onClick={() => void clearEverything()}
            disabled={busy}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-danger px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
          >
            <TrashIcon className="h-4 w-4" />
            Clear all local data
          </button>
        </section>
      </div>

      <p className="mt-8 text-center text-xs text-muted">
        EasyCheck MVP · local-first by design · not affiliated with Instagram or Meta
      </p>
    </div>
  );
}
