"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AlertIcon, ArrowRightIcon } from "@/components/icons";
import {
  getServerProfileLabel,
  loadProfileLabel,
  saveProfileLabel,
  subscribeProfileLabel,
} from "@/lib/profile-label";
import { parseProfileInput } from "@/lib/username";

export function ProfileChecker() {
  const router = useRouter();
  const saved = useSyncExternalStore(
    subscribeProfileLabel,
    loadProfileLabel,
    getServerProfileLabel,
  );
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const value = draft ?? saved;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!value.trim()) {
      setError("Paste an Instagram profile link or handle first.");
      return;
    }
    const handle = parseProfileInput(value);
    if (!handle) {
      setError("That doesn't look like an Instagram profile. Try instagram.com/yourhandle.");
      return;
    }
    setError(null);
    saveProfileLabel(value);
    router.push(`/check?profile=${encodeURIComponent(value.trim())}`);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6" noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <label className="sr-only" htmlFor="hero-profile">
            Instagram profile URL or handle
          </label>
          <input
            id="hero-profile"
            type="text"
            value={value}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError(null);
            }}
            placeholder="instagram.com/yourhandle"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "hero-profile-error" : "hero-profile-hint"}
            className="input !py-3"
          />
        </div>
        <button type="submit" className="btn-primary shrink-0 !py-3">
          Check profile
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>

      {error ? (
        <p id="hero-profile-error" className="mt-2 flex items-start gap-1.5 text-xs text-danger">
          <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : (
        <p id="hero-profile-hint" className="mt-2 text-xs leading-relaxed text-muted">
          No login needed. Instagram&apos;s API doesn&apos;t expose full public follower
          lists, so a profile link is used as a label while you import your own export.
        </p>
      )}
    </form>
  );
}
