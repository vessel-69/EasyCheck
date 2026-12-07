import type { DatasetKind, ImportedFile } from "../types";
import { fileNameOnly, type ParseOutcome } from "./shared";

export interface KindDetection {
  kind: DatasetKind | "unknown";
  detectedBy: "filename" | "content" | "none";
}

/**
 * Decide whether a file holds followers or following.
 *
 * Filename wins because Instagram's export names are reliable, then the
 * document's own structure (e.g. `relationships_following`), then a weak shape
 * heuristic. Anything else is left for the user to assign in the UI.
 */
export function detectKind(fileName: string, outcome: ParseOutcome): KindDetection {
  const stem = fileNameOnly(fileName)
    .toLowerCase()
    .replace(/\.(json|html?|txt|csv)$/, "");

  const mentionsFollowers = /followers?/.test(stem);
  const mentionsFollowing = /following/.test(stem);

  if (mentionsFollowers !== mentionsFollowing) {
    return {
      kind: mentionsFollowing ? "following" : "followers",
      detectedBy: "filename",
    };
  }

  if (outcome.kindHint) {
    return { kind: outcome.kindHint, detectedBy: "content" };
  }

  if (outcome.structure === "array" && outcome.usernames.length > 0) {
    return { kind: "followers", detectedBy: "content" };
  }

  return { kind: "unknown", detectedBy: "none" };
}

export function mergeWarnings(files: ImportedFile[]): string[] {
  const warnings: string[] = [];
  for (const file of files) {
    for (const warning of file.warnings) {
      if (!warnings.includes(warning)) warnings.push(warning);
    }
  }
  return warnings;
}
