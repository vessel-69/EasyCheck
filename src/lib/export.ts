import type { AccountResult, ComparisonResult } from "./types";

export type ExportScope = "notFollowingBack" | "mutual" | "notFollowedBack" | "all";
export type ExportFormat = "csv" | "txt" | "json";

export const RELATIONSHIP_LABEL: Record<AccountResult["status"], string> = {
  mutual: "Mutual",
  not_following_back: "Doesn't follow back",
  not_followed_back: "Follows you",
};

export const SCOPE_LABEL: Record<ExportScope, string> = {
  notFollowingBack: "Not following back",
  mutual: "Mutual",
  notFollowedBack: "Followers not followed back",
  all: "All accounts",
};

export function accountsForScope(
  result: ComparisonResult,
  scope: ExportScope,
): AccountResult[] {
  switch (scope) {
    case "mutual":
      return result.mutual;
    case "notFollowedBack":
      return result.notFollowedBack;
    case "all":
      return [...result.notFollowingBack, ...result.mutual, ...result.notFollowedBack];
    case "notFollowingBack":
    default:
      return result.notFollowingBack;
  }
}

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function toCsv(result: ComparisonResult, scope: ExportScope): string {
  const rows = accountsForScope(result, scope);
  const lines = ["username,relationship,profile_url"];
  for (const account of rows) {
    lines.push(
      [
        csvCell(account.username),
        csvCell(RELATIONSHIP_LABEL[account.status]),
        csvCell(`https://www.instagram.com/${account.username}`),
      ].join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function toTxt(result: ComparisonResult, scope: ExportScope): string {
  const rows = accountsForScope(result, scope);
  return `${rows.map((account) => account.username).join("\n")}\n`;
}

export function toJson(result: ComparisonResult, scope: ExportScope): string {
  const rows = accountsForScope(result, scope);
  const payload = {
    app: "EasyCheck",
    exportedAt: new Date().toISOString(),
    comparison: {
      id: result.id,
      profile: result.profile || null,
      createdAt: result.createdAt,
      status: result.status,
      stats: result.stats,
      datasets: result.datasets,
      warnings: result.warnings,
    },
    scope,
    scopeLabel: SCOPE_LABEL[scope],
    accounts: rows.map((account) => ({
      username: account.username,
      relationship: account.status,
      relationshipLabel: RELATIONSHIP_LABEL[account.status],
      profileUrl: `https://www.instagram.com/${account.username}`,
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function serialize(
  result: ComparisonResult,
  scope: ExportScope,
  format: ExportFormat,
): string {
  if (format === "csv") return toCsv(result, scope);
  if (format === "txt") return toTxt(result, scope);
  return toJson(result, scope);
}

export function exportFilename(
  result: ComparisonResult,
  scope: ExportScope,
  format: ExportFormat,
): string {
  const profile = (result.profile || "account").replace(/[^a-z0-9._-]/gi, "");
  const date = result.createdAt.slice(0, 10);
  return `easycheck_${profile}_${scope}_${date}.${format}`;
}

/** Trigger a client-side download. No data leaves the browser. */
export function downloadFile(filename: string, content: string, mime: string): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mimeFor(format: ExportFormat): string {
  if (format === "csv") return "text/csv";
  if (format === "txt") return "text/plain";
  return "application/json";
}
