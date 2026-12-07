"use client";

import { useEffect } from "react";
import { MoonIcon, SunIcon } from "@/components/icons";
import { applyTheme, saveSettings } from "@/lib/settings";
import { useSettings, useSystemPrefersDark } from "@/lib/use-settings";

export function ThemeToggle() {
  const settings = useSettings();
  const systemDark = useSystemPrefersDark();
  const isDark =
    settings.theme === "dark" || (settings.theme === "system" && systemDark);

  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme, systemDark]);

  function toggle() {
    saveSettings({ ...settings, theme: isDark ? "light" : "dark" });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn-icon"
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
    >
      {isDark ? (
        <SunIcon className="h-[18px] w-[18px]" />
      ) : (
        <MoonIcon className="h-[18px] w-[18px]" />
      )}
    </button>
  );
}
