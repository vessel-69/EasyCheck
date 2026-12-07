import type {
  DataSourceKind,
  DatasetKind,
  ImportedFile,
  ParsedDataset,
} from "../types";
import { pluralize } from "../format";
import { parseUsername } from "../username";
import { detectKind } from "./detect";
import { parseHtmlExport } from "./html";
import { parseJsonExport } from "./json";
import { parseManualList } from "./manual";
import { fileNameOnly, ParseError, type ParseOutcome } from "./shared";

export { ParseError } from "./shared";
export { detectKind } from "./detect";
export { parseHtmlExport } from "./html";
export { parseJsonExport } from "./json";
export { parseManualList } from "./manual";

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export interface FileLike {
  name: string;
  size: number;
  text(): Promise<string>;
}

type FileFormat = "json" | "html" | "manual";

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `file_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sniffFormat(name: string, text: string): FileFormat {
  const lower = name.toLowerCase();
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return "html";

  const trimmed = text.trimStart();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return "json";
  if (/<a\b/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) return "html";
  return "manual";
}

function formatSource(format: FileFormat): DataSourceKind {
  if (format === "json") return "json-export";
  if (format === "html") return "html-export";
  return "manual";
}

function parseByFormat(format: FileFormat, text: string): ParseOutcome {
  if (format === "json") return parseJsonExport(text);
  if (format === "html") return parseHtmlExport(text);
  return parseManualList(text);
}

/** Read and parse one uploaded file. Parse failures are returned, not thrown. */
export async function importFile(file: FileLike): Promise<ImportedFile> {
  const base: ImportedFile = {
    id: makeId(),
    name: fileNameOnly(file.name),
    size: file.size,
    kind: "unknown",
    detectedBy: "none",
    source: "manual",
    usernames: [],
    totalRecords: 0,
    invalidRecords: 0,
    warnings: [],
  };

  if (file.size > MAX_FILE_BYTES) {
    return {
      ...base,
      error: `This file is larger than ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB. Choose a smaller export file.`,
    };
  }

  if (/\.zip$/i.test(file.name)) {
    return {
      ...base,
      error:
        "This is the ZIP archive itself. Unzip it first, then choose followers_1.json and following.json from the followers_and_following folder.",
    };
  }

  try {
    const text = await file.text();
    if (!text.trim()) {
      return { ...base, error: "This file is empty." };
    }

    const format = sniffFormat(file.name, text);
    const outcome = parseByFormat(format, text);
    const detection = detectKind(file.name, outcome);

    return {
      ...base,
      kind: detection.kind,
      detectedBy: detection.detectedBy,
      source: formatSource(format),
      usernames: outcome.usernames,
      totalRecords: outcome.totalRecords,
      invalidRecords: outcome.invalidRecords,
      warnings: outcome.warnings,
    };
  } catch (error) {
    const message =
      error instanceof ParseError || error instanceof Error
        ? error.message
        : "This file could not be read.";
    return { ...base, error: message };
  }
}

/** Build a synthetic import from a pasted username list. */
export function createManualFile(kind: DatasetKind, text: string): ImportedFile {
  const base: ImportedFile = {
    id: makeId(),
    name: kind === "followers" ? "Pasted followers" : "Pasted following",
    size: text.length,
    kind,
    detectedBy: "manual",
    source: "manual",
    usernames: [],
    totalRecords: 0,
    invalidRecords: 0,
    warnings: [],
  };

  try {
    const outcome = parseManualList(text);
    return {
      ...base,
      usernames: outcome.usernames,
      totalRecords: outcome.totalRecords,
      invalidRecords: outcome.invalidRecords,
      warnings: outcome.warnings,
    };
  } catch (error) {
    return {
      ...base,
      error: error instanceof Error ? error.message : "The pasted list could not be read.",
    };
  }
}

function describeSources(files: ImportedFile[]): DataSourceKind {
  const sources = new Set(files.map((file) => file.source));
  if (sources.size === 0) return "manual";
  if (sources.size === 1) return [...sources][0];
  return "mixed";
}

function describeLabel(files: ImportedFile[]): string {
  if (files.length === 0) return "No file";
  const names = files.map((file) => file.name);
  if (names.length <= 3) return names.join(", ");
  return `${names.slice(0, 3).join(", ")} +${names.length - 3} more`;
}

/**
 * Merge every file assigned to one side into a single ParsedDataset.
 * Duplicates are removed here, across files, so paged exports
 * (followers_1.json, followers_2.json, ...) combine correctly.
 */
export function buildDataset(
  kind: DatasetKind,
  files: ImportedFile[],
  retrievedAt: string = new Date().toISOString(),
): ParsedDataset {
  const relevant = files.filter((file) => file.kind === kind && !file.error);

  const seen = new Map<string, string>();
  let duplicates = 0;
  let invalid = 0;
  let totalRecords = 0;

  for (const file of relevant) {
    totalRecords += file.totalRecords;
    invalid += file.invalidRecords;
    for (const raw of file.usernames) {
      const parsed = parseUsername(raw);
      if (!parsed) {
        invalid += 1;
        continue;
      }
      if (seen.has(parsed.key)) {
        duplicates += 1;
        continue;
      }
      seen.set(parsed.key, parsed.display);
    }
  }

  const warnings: string[] = [];
  for (const file of relevant) {
    for (const warning of file.warnings) {
      if (!warnings.includes(warning)) warnings.push(warning);
    }
  }
  if (duplicates > 0) {
    warnings.push(`${pluralize(duplicates, "duplicate username")} removed.`);
  }

  return {
    kind,
    usernames: [...seen.values()],
    source: describeSources(relevant),
    sourceLabel: describeLabel(relevant),
    retrievedAt,
    totalRecords,
    invalidRecords: invalid,
    duplicateRecords: duplicates,
    warnings,
  };
}
