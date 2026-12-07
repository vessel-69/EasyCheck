export type ThemePreference = "light" | "dark" | "system";

export interface Settings {
  theme: ThemePreference;
  autoSave: boolean;
}

const STORAGE_KEY = "easycheck:settings:v1";

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  autoSave: true,
};

let cached: Settings | null = null;
const listeners = new Set<() => void>();

function readStoredSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      theme:
        parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "system"
          ? parsed.theme
          : DEFAULT_SETTINGS.theme,
      autoSave:
        typeof parsed.autoSave === "boolean" ? parsed.autoSave : DEFAULT_SETTINGS.autoSave,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Cached so useSyncExternalStore gets a stable snapshot between writes. */
export function loadSettings(): Settings {
  if (!cached) cached = readStoredSettings();
  return cached;
}

export function saveSettings(settings: Settings): void {
  cached = settings;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Preferences are non-critical; ignore storage failures (private mode, quota).
    }
  }
  applyTheme(settings.theme);
  listeners.forEach((listener) => listener());
}

export function resetSettings(): void {
  saveSettings({ ...DEFAULT_SETTINGS });
}

export function subscribeSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSettingsSnapshot(): Settings {
  return loadSettings();
}

export function getServerSettingsSnapshot(): Settings {
  return DEFAULT_SETTINGS;
}

export function resolveTheme(theme: ThemePreference): "light" | "dark" {
  if (theme !== "system") return theme;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: ThemePreference): void {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(theme);
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) =>
      meta.setAttribute("content", resolved === "dark" ? "#0a100e" : "#f7f7f4"),
    );
}

/** Run a callback when the OS colour scheme changes. */
export function watchSystemTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

// Keep multiple tabs in sync when preferences change elsewhere.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    cached = readStoredSettings();
    applyTheme(cached.theme);
    listeners.forEach((listener) => listener());
  });
}
