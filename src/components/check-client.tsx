"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CompletenessBadge } from "@/components/completeness-badge";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  FileIcon,
  ShieldIcon,
  SparkIcon,
  UploadIcon,
  UsersIcon,
  XIcon,
} from "@/components/icons";
import { ResultsDashboard } from "@/components/results-dashboard";
import { createDemoDatasets } from "@/lib/demo";
import { datasetCompleteness, compareDatasets } from "@/lib/engine";
import { formatBytes, formatNumber, pluralize } from "@/lib/format";
import { getPreviousComparison, isHistoryAvailable, saveComparison } from "@/lib/db";
import { buildDataset, createManualFile, importFile } from "@/lib/parsers";
import {
  clearProfileLabel,
  getServerProfileLabel,
  loadProfileLabel,
  saveProfileLabel,
  subscribeProfileLabel,
} from "@/lib/profile-label";
import { saveSettings } from "@/lib/settings";
import { useSettings } from "@/lib/use-settings";
import type {
  ComparisonResult,
  DatasetKind,
  ImportedFile,
} from "@/lib/types";
import { parseProfileInput } from "@/lib/username";

type SavedState = "saved" | "saving" | "not-saved" | "error" | undefined;

const DETECTED_LABEL: Record<ImportedFile["detectedBy"], string> = {
  filename: "detected from filename",
  content: "detected from contents",
  manual: "added manually",
  none: "unassigned",
};

function DatasetStatus({
  kind,
  dataset,
  fileCount,
}: {
  kind: DatasetKind;
  dataset: ReturnType<typeof buildDataset>;
  fileCount: number;
}) {
  const hasData = dataset.usernames.length > 0;
  return (
    <div
      className={`rounded-xl border p-4 ${
        hasData ? "border-line bg-surface" : "border-dashed border-line bg-surface-2/30"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <UsersIcon className="h-4 w-4 text-muted" />
          {kind === "followers" ? "Followers" : "Following"}
        </div>
        {hasData ? <CompletenessBadge status={datasetCompleteness(dataset)} /> : null}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums">
        {formatNumber(dataset.usernames.length)}
        <span className="ml-1.5 text-xs font-normal text-muted">
          {dataset.usernames.length === 1 ? " account" : " accounts"}
        </span>
      </p>
      <p className="mt-1 text-xs text-muted">
        {fileCount === 0
          ? "No file assigned yet"
          : `From ${pluralize(fileCount, "file")}`}
        {dataset.duplicateRecords > 0
          ? ` · ${pluralize(dataset.duplicateRecords, "duplicate")} removed`
          : ""}
        {dataset.invalidRecords > 0
          ? ` · ${formatNumber(dataset.invalidRecords)} unreadable`
          : ""}
      </p>
    </div>
  );
}

export function CheckClient() {
  const searchParams = useSearchParams();
  const settings = useSettings();
  const profileParam = searchParams.get("profile") ?? "";
  const savedProfile = useSyncExternalStore(
    subscribeProfileLabel,
    loadProfileLabel,
    getServerProfileLabel,
  );
  const [profileDraft, setProfileDraft] = useState<string | null>(null);
  const profile = profileDraft ?? (profileParam || savedProfile);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [files, setFiles] = useState<ImportedFile[]>([]);
  const [parsing, setParsing] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualFollowers, setManualFollowers] = useState("");
  const [manualFollowing, setManualFollowing] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dropError, setDropError] = useState<string | null>(null);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [previous, setPrevious] = useState<ComparisonResult | null>(null);
  const [savedState, setSavedState] = useState<SavedState>(undefined);
  const [saveError, setSaveError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const autoSave = settings.autoSave;
  const resultRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // A profile passed in the URL wins and is remembered for later sessions.
  useEffect(() => {
    if (profileParam && parseProfileInput(profileParam)) {
      saveProfileLabel(profileParam);
    }
  }, [profileParam]);

  const followersPreview = useMemo(() => buildDataset("followers", files, ""), [files]);
  const followingPreview = useMemo(() => buildDataset("following", files, ""), [files]);

  const followerFiles = files.filter((file) => file.kind === "followers" && !file.error);
  const followingFiles = files.filter((file) => file.kind === "following" && !file.error);
  const unassignedFiles = files.filter((file) => file.kind === "unknown" && !file.error);
  const canCompare =
    followersPreview.usernames.length > 0 && followingPreview.usernames.length > 0;

  function validateProfile(value: string): boolean {
    if (!value.trim()) {
      setProfileError(null);
      return true;
    }
    if (!parseProfileInput(value)) {
      setProfileError(
        "Use an Instagram profile URL like instagram.com/yourhandle, or a bare @handle.",
      );
      return false;
    }
    setProfileError(null);
    return true;
  }

  /** Keep the label for future visits; clearing it removes the saved value. */
  function rememberProfile(value: string): void {
    const trimmed = value.trim();
    if (!trimmed) {
      clearProfileLabel();
      return;
    }
    if (parseProfileInput(trimmed)) saveProfileLabel(trimmed);
  }

  async function handleFiles(list: FileList | File[]) {
    const incoming = Array.from(list);
    if (incoming.length === 0) return;

    setError(null);
    setDropError(null);
    setParsing((count) => count + incoming.length);
    try {
      const imported = await Promise.all(incoming.map((file) => importFile(file)));
      setFiles((current) => [...current, ...imported]);
    } finally {
      setParsing((count) => Math.max(0, count - incoming.length));
    }
  }

  function openFilePicker() {
    setDropError(null);
    fileInputRef.current?.click();
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    setError(null);
    setDropError(null);

    const transfer = event.dataTransfer;
    const items = Array.from(transfer.items ?? []);
    if (items.some((item) => item.webkitGetAsEntry?.()?.isDirectory)) {
      setDropError(
        "That looks like a folder. Open it and drop the JSON or HTML files inside, or use Choose files.",
      );
      return;
    }
    if (transfer.files.length > 0) {
      void handleFiles(transfer.files);
      return;
    }
    setDropError("No files were detected in that drop. Use Choose files instead.");
  }

  function updateKind(id: string, kind: DatasetKind | "unknown") {
    setFiles((current) =>
      current.map((file) =>
        file.id === id
          ? {
              ...file,
              kind,
              detectedBy: kind === "unknown" ? "none" : "manual",
            }
          : file,
      ),
    );
  }

  function removeFile(id: string) {
    setFiles((current) => current.filter((file) => file.id !== id));
  }

  function addManualLists() {
    setManualError(null);
    const additions: ImportedFile[] = [];
    if (manualFollowers.trim()) additions.push(createManualFile("followers", manualFollowers));
    if (manualFollowing.trim()) additions.push(createManualFile("following", manualFollowing));

    if (additions.length === 0) {
      setManualError("Paste at least one username list first.");
      return;
    }

    const failed = additions.find((file) => file.error);
    if (failed) {
      setManualError(failed.error ?? "The pasted list could not be read.");
      return;
    }

    const kinds = new Set(additions.map((file) => file.kind));
    setFiles((current) => [
      ...current.filter(
        (file) => !(file.source === "manual" && kinds.has(file.kind)),
      ),
      ...additions,
    ]);
    setManualOpen(false);
  }

  function toggleAutoSave(next: boolean) {
    saveSettings({ ...settings, autoSave: next });
  }

  async function handleCompare() {
    setError(null);
    if (!validateProfile(profile)) return;
    rememberProfile(profile);

    const retrievedAt = new Date().toISOString();
    const followers = buildDataset("followers", files, retrievedAt);
    const following = buildDataset("following", files, retrievedAt);

    if (followers.usernames.length === 0) {
      setError(
        "No followers were found. Add a followers file (or paste your followers) before comparing.",
      );
      return;
    }
    if (following.usernames.length === 0) {
      setError(
        "No following accounts were found. Add a following file (or paste the accounts you follow) before comparing.",
      );
      return;
    }

    setBusy(true);
    try {
      // Let the busy state paint before the (synchronous) comparison.
      await new Promise((resolve) => setTimeout(resolve, 40));

      const comparison = compareDatasets({
        followers,
        following,
        profile: profile.trim() || null,
      });

      let prior: ComparisonResult | null = null;
      if (comparison.profile) {
        try {
          prior = await getPreviousComparison(comparison.profile, comparison.id);
        } catch {
          prior = null;
        }
      }

      setResult(comparison);
      setPrevious(prior);

      if (autoSave && isHistoryAvailable()) {
        setSavedState("saving");
        try {
          await saveComparison(comparison);
          setSavedState("saved");
          setSaveError(undefined);
        } catch (saveFailure) {
          setSavedState("error");
          setSaveError(
            saveFailure instanceof Error
              ? saveFailure.message
              : "This comparison could not be saved.",
          );
        }
      } else {
        setSavedState("not-saved");
      }

      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "The comparison could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  }

  function loadSample() {
    const demo = createDemoDatasets();
    const comparison = compareDatasets({
      followers: demo.followers,
      following: demo.following,
      profile: profile.trim() || "sample.account",
    });
    setResult(comparison);
    setPrevious(null);
    setSavedState("not-saved");
    setError(null);
    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  function startOver() {
    setResult(null);
    setPrevious(null);
    setFiles([]);
    setSavedState(undefined);
    setSaveError(undefined);
    setError(null);
    setDropError(null);
    setManualFollowers("");
    setManualFollowing("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <div ref={resultRef} className="scroll-mt-24">
          <ResultsDashboard
            result={result}
            previous={previous}
            onNewCheck={startOver}
            savedState={savedState}
            saveError={saveError}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">My account checker</p>
        <h1 className="mt-2 font-display text-4xl leading-[1.05] tracking-tight sm:text-5xl">
          See who doesn&apos;t follow you back.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Import the followers and following files from your own Instagram export.
          Everything is compared on this device. No password, no upload, no EasyCheck
          account.
        </p>
      </header>

      <div className="mt-8 space-y-5">
        <section className="card p-5 sm:p-6" aria-labelledby="profile-step">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-ink">
              1
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="profile-step" className="text-base font-semibold">
                Label this check <span className="font-normal text-muted">(optional)</span>
              </h2>
              <p className="mt-1 text-sm text-muted">
                Add your handle so this comparison is grouped with your history.
              </p>

              <div className="mt-4">
                <label className="label" htmlFor="profile-input">
                  Instagram profile URL or handle
                </label>
                <input
                  id="profile-input"
                  type="text"
                  value={profile}
                  onChange={(event) => setProfileDraft(event.target.value)}
                  onBlur={(event) => {
                    validateProfile(event.target.value);
                    rememberProfile(event.target.value);
                  }}
                  placeholder="https://instagram.com/yourhandle"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(profileError)}
                  aria-describedby={profileError ? "profile-error" : "profile-hint"}
                  className="input"
                />
                {profileError ? (
                  <p
                    id="profile-error"
                    role="alert"
                    className="mt-2 flex items-start gap-1.5 text-xs text-danger"
                  >
                    <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {profileError}
                  </p>
                ) : (
                  <p id="profile-hint" className="mt-2 text-xs text-muted">
                    A profile link is only used as a label. EasyCheck does not fetch
                    public follower lists. Instagram&apos;s official API doesn&apos;t
                    expose them. Your own export is the reliable source.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="import-step">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-ink">
              2
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="import-step" className="text-base font-semibold">
                Add your followers and following data
              </h2>
              <p className="mt-1 text-sm text-muted">
                Use the files from Instagram&apos;s Accounts Center export. Files are
                parsed in your browser and never uploaded.
              </p>

              <details className="mt-3 rounded-xl border border-line bg-surface-2/40 p-3 text-sm">
                <summary className="cursor-pointer font-medium text-ink">
                  How to download your export
                </summary>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-muted">
                  <li>Open Instagram, then Accounts Center, then Your information and permissions.</li>
                  <li>Choose Download your information, then Download or transfer information.</li>
                  <li>Select your account, then &ldquo;Some of your information&rdquo;.</li>
                  <li>Select Followers and following, then export as JSON (HTML also works).</li>
                  <li>Download the archive, unzip it, and open the followers_and_following folder.</li>
                  <li>Upload followers_1.json and following.json below. Paged follower files can all be added.</li>
                </ol>
              </details>

              <div
                role="button"
                tabIndex={0}
                aria-label="Choose export files"
                onClick={openFilePicker}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openFilePicker();
                  }
                }}
                className={`mt-4 cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                  dragActive
                    ? "border-accent bg-accent-soft"
                    : "border-line bg-surface-2/30 hover:border-accent/40"
                }`}
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  if (event.currentTarget === event.target) setDragActive(false);
                }}
                onDrop={handleDrop}
              >
                <UploadIcon className="mx-auto h-7 w-7 text-muted" />
                <p className="mt-3 text-sm font-medium">Click or drop your export files here</p>
                <p className="mt-1 text-xs text-muted">
                  JSON or HTML · multiple files welcome · up to 25 MB each
                </p>
                <span className="btn-secondary pointer-events-none mt-4 inline-flex">
                  Choose files
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                tabIndex={-1}
                accept=".json,.html,.htm,.txt,application/json,text/html,text/plain"
                className="hidden"
                onChange={(event) => {
                  if (event.target.files) void handleFiles(event.target.files);
                  event.target.value = "";
                }}
              />

              {dropError ? (
                <p role="alert" className="mt-3 flex items-start gap-1.5 text-xs text-warning">
                  <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {dropError}
                </p>
              ) : null}

              {parsing > 0 ? (
                <p className="mt-3 flex items-center gap-2 text-xs text-muted" role="status">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-line border-t-accent" />
                  Reading {formatNumber(parsing)} file{parsing === 1 ? "" : "s"}…
                </p>
              ) : null}

              {files.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {files.map((file) => (
                    <li
                      key={file.id}
                      className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${
                        file.error ? "border-danger/30 bg-danger-soft/40" : "border-line bg-surface"
                      }`}
                    >
                      <FileIcon
                        type={file.source === "html-export" ? "html" : file.source === "manual" ? "text" : "json"}
                        className="h-5 w-5 shrink-0 text-muted"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{file.name}</p>
                        {file.error ? (
                          <p role="alert" className="mt-0.5 text-xs text-danger">
                            {file.error}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-muted">
                            {formatBytes(file.size)} · {pluralize(file.totalRecords, "record")} ·{" "}
                            {formatNumber(file.usernames.length)} unique ·{" "}
                            {DETECTED_LABEL[file.detectedBy]}
                          </p>
                        )}
                        {!file.error && file.kind === "unknown" ? (
                          <p className="mt-1 text-xs text-warning">
                            Couldn&apos;t detect this file. Choose Followers or Following.
                          </p>
                        ) : null}
                        {file.warnings.map((warning) => (
                          <p key={warning} className="mt-1 text-xs text-warning">
                            {warning}
                          </p>
                        ))}
                      </div>
                      <label className="sr-only" htmlFor={`kind-${file.id}`}>
                        Dataset type for {file.name}
                      </label>
                      <select
                        id={`kind-${file.id}`}
                        value={file.kind}
                        onChange={(event) =>
                          updateKind(file.id, event.target.value as DatasetKind | "unknown")
                        }
                        className="input !w-auto !py-1.5 !text-xs"
                      >
                        <option value="unknown">Ignore</option>
                        <option value="followers">Followers</option>
                        <option value="following">Following</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeFile(file.id)}
                        className="btn-icon !h-8 !w-8"
                        aria-label={`Remove ${file.name}`}
                      >
                        <XIcon className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {unassignedFiles.length > 0 ? (
                <p className="mt-3 flex items-start gap-1.5 text-xs text-warning">
                  <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {formatNumber(unassignedFiles.length)} file
                  {unassignedFiles.length === 1 ? "" : "s"} still need to be assigned to
                  Followers or Following.
                </p>
              ) : null}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <DatasetStatus
                  kind="followers"
                  dataset={followersPreview}
                  fileCount={followerFiles.length}
                />
                <DatasetStatus
                  kind="following"
                  dataset={followingPreview}
                  fileCount={followingFiles.length}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <button
                  type="button"
                  onClick={() => setManualOpen((open) => !open)}
                  className="inline-flex items-center gap-1.5 font-medium text-accent-ink hover:underline"
                  aria-expanded={manualOpen}
                >
                  {manualOpen ? "Hide manual paste" : "Paste usernames instead"}
                </button>
                <span className="text-line" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={loadSample}
                  className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
                >
                  <SparkIcon className="h-3.5 w-3.5" />
                  Try sample data
                </button>
              </div>

              {manualOpen ? (
                <div className="mt-4 rounded-xl border border-line bg-surface-2/30 p-4">
                  <p className="text-xs text-muted">
                    One username per line. @handles and profile URLs are accepted too.
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label !text-xs" htmlFor="manual-followers">
                        Followers
                      </label>
                      <textarea
                        id="manual-followers"
                        value={manualFollowers}
                        onChange={(event) => setManualFollowers(event.target.value)}
                        rows={5}
                        placeholder={"alice\nbob\ncharlie"}
                        className="input !font-mono !text-xs"
                      />
                    </div>
                    <div>
                      <label className="label !text-xs" htmlFor="manual-following">
                        Following
                      </label>
                      <textarea
                        id="manual-following"
                        value={manualFollowing}
                        onChange={(event) => setManualFollowing(event.target.value)}
                        rows={5}
                        placeholder={"alice\nbob\ndavid"}
                        className="input !font-mono !text-xs"
                      />
                    </div>
                  </div>
                  {manualError ? (
                    <p role="alert" className="mt-2 text-xs text-danger">
                      {manualError}
                    </p>
                  ) : null}
                  <div className="mt-3 flex items-center gap-2">
                    <button type="button" className="btn-secondary !py-2" onClick={addManualLists}>
                      Use pasted lists
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        setManualOpen(false);
                        setManualError(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="compare-step">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-ink">
              3
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="compare-step" className="text-base font-semibold">
                Compare
              </h2>
              <p className="mt-1 text-sm text-muted">
                The comparison is a set calculation: following minus followers.
              </p>

              {error ? (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger"
                >
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{error}</p>
                </div>
              ) : null}

              <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={autoSave}
                  onChange={(event) => toggleAutoSave(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-line accent-[var(--accent)]"
                />
                <span>
                  Save this comparison to local history
                  <span className="block text-xs text-muted">
                    Stored in this browser only. You can delete it at any time.
                  </span>
                </span>
              </label>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCompare}
                  disabled={!canCompare || busy || parsing > 0}
                  className="btn-primary"
                  aria-busy={busy}
                >
                  {busy ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent-contrast/40 border-t-accent-contrast" />
                      Comparing…
                    </>
                  ) : (
                    <>
                      Compare followers
                      <ArrowRightIcon className="h-4 w-4" />
                    </>
                  )}
                </button>
                <Link href="/" className="btn-ghost">
                  Back to home
                </Link>
              </div>

              {!canCompare ? (
                <p className="mt-2 text-xs text-muted">
                  Add at least one followers file and one following file to enable the
                  comparison.
                </p>
              ) : null}

              <p className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-xs text-muted">
                <ShieldIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-ink" />
                Your files are read with the browser&apos;s File API and compared in
                memory. They are never sent to a server. Only the result can be saved
                locally, and only if you leave the checkbox on.
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted">
        <CheckIcon className="h-3.5 w-3.5 text-accent-ink" />
        No EasyCheck account required
        <span aria-hidden="true">·</span>
        <Link href="/#accuracy" className="link">
          Why a public profile URL isn&apos;t enough
        </Link>
      </div>
    </div>
  );
}
