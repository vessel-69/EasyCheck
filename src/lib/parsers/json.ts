import { pluralize } from "../format";
import type { DatasetKind } from "../types";
import { parseUsername } from "../username";
import {
  emptyOutcome,
  isObject,
  ParseError,
  stripBom,
  type ParseOutcome,
} from "./shared";

/**
 * Parse an Instagram "Download your information" JSON file.
 *
 * Two shapes are common:
 *   followers_1.json  -> [ { title, string_list_data: [ { value, href } ] } ]
 *   following.json    -> { relationships_following: [ ...same items... ] }
 *
 * Older and partial exports vary, so the walker also accepts plain arrays of
 * usernames and user-like objects under common container keys. Anything it
 * does not recognise is ignored rather than guessed at.
 */

const MAX_DEPTH = 64;

function candidateFromRecord(record: Record<string, unknown>): unknown {
  for (const key of ["value", "username", "handle", "href"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return undefined;
}

export function parseJsonExport(text: string): ParseOutcome {
  let data: unknown;
  try {
    data = JSON.parse(stripBom(text));
  } catch (error) {
    const detail = error instanceof Error ? error.message : "invalid JSON";
    throw new ParseError(`This file is not valid JSON (${detail}).`);
  }

  const outcome = emptyOutcome();
  outcome.structure = Array.isArray(data) ? "array" : isObject(data) ? "object" : "unknown";

  const pushCandidate = (raw: unknown, hint: DatasetKind | null) => {
    outcome.totalRecords += 1;
    if (hint && !outcome.kindHint) outcome.kindHint = hint;

    if (typeof raw !== "string") {
      outcome.invalidRecords += 1;
      return;
    }
    const parsed = parseUsername(raw);
    if (!parsed) {
      outcome.invalidRecords += 1;
      return;
    }
    outcome.usernames.push(parsed.display);
  };

  const walk = (node: unknown, hint: DatasetKind | null, depth: number) => {
    if (depth > MAX_DEPTH) {
      outcome.warnings.push("Part of the file was too deeply nested to read.");
      return;
    }

    if (Array.isArray(node)) {
      for (const item of node) {
        if (typeof item === "string") pushCandidate(item, hint);
        else walk(item, hint, depth + 1);
      }
      return;
    }

    if (!isObject(node)) return;

    let handled = false;

    if (Array.isArray(node.relationships_following)) {
      outcome.kindHint = "following";
      walk(node.relationships_following, "following", depth + 1);
      handled = true;
    }
    if (Array.isArray(node.relationships_followers)) {
      outcome.kindHint = "followers";
      walk(node.relationships_followers, "followers", depth + 1);
      handled = true;
    }
    if (Array.isArray(node.followers)) {
      outcome.kindHint = "followers";
      walk(node.followers, "followers", depth + 1);
      handled = true;
    }
    if (Array.isArray(node.following)) {
      outcome.kindHint = "following";
      walk(node.following, "following", depth + 1);
      handled = true;
    }

    if (Array.isArray(node.string_list_data)) {
      for (const entry of node.string_list_data) {
        if (isObject(entry)) pushCandidate(candidateFromRecord(entry), hint);
        else pushCandidate(entry, hint);
      }
      handled = true;
    }

    if (handled) return;

    for (const key of ["data", "items", "users", "relationships", "list"]) {
      if (Array.isArray(node[key])) {
        walk(node[key], hint, depth + 1);
        handled = true;
      }
    }
    if (handled) return;

    const direct = candidateFromRecord(node);
    if (direct !== undefined) {
      pushCandidate(direct, hint);
      return;
    }
  };

  walk(data, null, 0);

  // A bare top-level array is how Instagram writes followers exports.
  if (!outcome.kindHint && outcome.structure === "array" && outcome.usernames.length > 0) {
    outcome.kindHint = "followers";
  }

  if (outcome.totalRecords === 0) {
    throw new ParseError(
      "No follower or following records were found in this JSON file. Make sure you selected a file from the followers_and_following folder of your Instagram export.",
    );
  }

  if (outcome.invalidRecords > 0) {
    outcome.warnings.push(
      `${pluralize(outcome.invalidRecords, "record")} in this file did not contain a valid username.`,
    );
  }

  return outcome;
}
