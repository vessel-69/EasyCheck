import { pluralize } from "../format";
import { parseUsername } from "../username";
import { emptyOutcome, type ParseOutcome } from "./shared";

/**
 * Parse a plain-text list of usernames (one per line, or comma/space separated).
 * Used for the manual import path so the tool is usable without an export.
 */
export function parseManualList(text: string): ParseOutcome {
  const outcome = emptyOutcome();
  outcome.structure = "array";

  const tokens = text
    .split(/[\s,;]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  for (const token of tokens) {
    outcome.totalRecords += 1;
    const parsed = parseUsername(token);
    if (!parsed) {
      outcome.invalidRecords += 1;
      continue;
    }
    outcome.usernames.push(parsed.display);
  }

  if (outcome.totalRecords === 0) {
    throw new Error("No usernames were found in the pasted text.");
  }

  if (outcome.invalidRecords > 0) {
    outcome.warnings.push(
      `${pluralize(outcome.invalidRecords, "entry", "entries")} could not be read as an Instagram username.`,
    );
  }

  return outcome;
}
