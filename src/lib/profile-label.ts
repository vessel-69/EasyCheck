/**
 * The profile label is kept in local storage so a handle entered on the
 * landing page follows the user into the check page, including new browser
 * sessions. It is a convenience label only; nothing is fetched with it.
 *
 * The label is read through useSyncExternalStore so the server-rendered HTML
 * stays empty while the saved value appears after hydration, without a
 * setState-in-effect pass.
 */

const STORAGE_KEY = "easycheck:profile-label:v1";
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function loadProfileLabel(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(STORAGE_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

/** Snapshot used during server rendering and hydration. */
export function getServerProfileLabel(): string {
  return "";
}

export function subscribeProfileLabel(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveProfileLabel(value: string): void {
  if (typeof window === "undefined") return;
  const trimmed = value.trim();
  if (!trimmed) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, trimmed);
    notify();
  } catch {
    // The label is a convenience; ignore storage failures (private mode, quota).
  }
}

export function clearProfileLabel(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    notify();
  } catch {
    // Nothing to clean up when storage is unavailable.
  }
}
